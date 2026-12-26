// TASK-7, Phasen 2–4: Cross-Test (TASK-13 AC #4), Abnahmetests AC-1 bis
// AC-8 und Ausfallisolierung nach FR-16 — gegen den ECHTEN Vier-Prozess-
// Stack (PostgreSQL, Mosquitto, Backend, Frontend), gesteuert über die
// Projekt-Skripte (scripts/run.sh, scripts/db-migrate.sh, scripts/lib.sh).
//
// Öffentliche Schnittstellen only: HTTPS gegen den Frontend-Dienst
// (TASK-52, ADR-018 — die WebUI ist nur über HTTPS erreichbar), die echte
// WebUI (public/app.js) mit echtem fetch und echten Timern, MQTT gegen den
// Broker, gRPC gegen den Backend-Port 8151 (ADR-015). SQL gegen die
// Datenbank nur, wo ein AC es verlangt (AC-3: kein Eintrag, AC-8: Eintrag
// trotz Broker-Ausfall) und für das Cleanup der eigenen Testdaten.
//
// Reproduzierbarkeit (AC #4): beforeAll startet den Stack frisch,
// afterAll entfernt NUR die eigenen Zeilen (seq > baseline) und räumt
// Container und Prozesse ab. Zwei Läufe hintereinander liefern dasselbe
// Ergebnis. Alle Adressen sind Loopback, alle Images lokal gepinnt —
// kein Internetzugriff.
//
// TASK-47: Der Produktions-Default ist AUTH_MODE=session. AC-1 bis AC-8
// bleiben anonym prüfbar: stack-control.ts startet Supervisor und Dienste
// explizit mit AUTH_MODE=off (siehe stackEnv dort). Die Auth-Flüsse prüfen
// TASK-49 (Robot) und die Auth-Unit-Tests.
import { randomUUID } from "node:crypto";
import net from "node:net";
import type { AddressInfo } from "node:net";
import type { ChildProcess } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mqtt from "mqtt";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { createGrpcCalculator } from "../../src/frontend/src/grpc-calculator.js";
import type { CalculationResult } from "../../src/frontend/src/result-store.js";
import { GRPC_PROTO_PATH } from "../unit/backend/grpc-config.js";
import { expectSchemaValid, loadResultSchema } from "./result-schema.js";
import {
  BACKEND_ENTRY,
  BACKEND_GRPC_ADDRESS,
  BACKEND_GRPC_PORT,
  FRONTEND_ENTRY,
  FRONTEND_PORT,
  FRONTEND_URL,
  LOOPBACK,
  MQTT_CONTAINER,
  MQTT_PORT,
  MQTT_URL,
  PG_CONTAINER,
  RESULT_TOPIC,
  containerExists,
  killOwned,
  killService,
  libCall,
  psql,
  requireImages,
  requirePodman,
  sleep,
  startService,
  startSupervisor,
  stopSupervisor,
  tcpUp,
  waitFor,
  waitHttpStatus,
  waitStackReady,
} from "./stack-control.js";
import { loadLiveWebUi } from "./live-webui.js";

// Byte-genauer Timeout-Text aus FR-10 (REQUIREMENTS, Akzeptanzkriterien).
const TEXT_TIMEOUT = "Keine Antwort vom Backend \u2014 bitte erneut versuchen.";
const TEXT_WAITING = "Rechnet \u2026";

const schema = loadResultSchema();

let supervisor: ChildProcess | null = null;
const owned: ChildProcess[] = [];
let baselineSeq = 0;

beforeAll(async function () {
  await requirePodman();
  await requireImages();
  // Fremden Zustand weder ersetzen noch entfernen: ist schon etwas
  // unterwegs, bricht der Lauf kontrolliert ab, statt zu zerstören.
  for (const port of [FRONTEND_PORT, BACKEND_GRPC_PORT, MQTT_PORT]) {
    if (await tcpUp(port)) {
      throw new Error(`Port ${port} ist belegt — fremder Stack? Abbruch.`);
    }
  }
  for (const name of [PG_CONTAINER, MQTT_CONTAINER]) {
    if (await containerExists(name)) {
      throw new Error(`Container ${name} existiert bereits — Abbruch.`);
    }
  }
  supervisor = startSupervisor();
  await waitStackReady();
  baselineSeq = Number(
    await psql("SELECT COALESCE(MAX(seq), 0) FROM calculation")
  );
}, 240000);

afterAll(async function () {
  const problems: string[] = [];
  // Nur die eigenen Testzeilen entfernen (seq > baseline): der nächste
  // Lauf findet identische Bedingungen vor (Reproduzierbarkeit, AC #4).
  try {
    if (await containerExists(PG_CONTAINER)) {
      await psql(`DELETE FROM calculation WHERE seq > ${baselineSeq}`);
    }
  } catch (err) {
    problems.push(`DB-Cleanup fehlgeschlagen: ${String(err)}`);
  }
  for (const child of owned.splice(0)) {
    try {
      await killOwned(child);
    } catch (err) {
      problems.push(`Dienst-Cleanup fehlgeschlagen: ${String(err)}`);
    }
  }
  if (supervisor !== null) {
    try {
      await stopSupervisor(supervisor);
    } catch (err) {
      problems.push(`Stack-Stop fehlgeschlagen: ${String(err)}`);
    }
    supervisor = null;
  }
  // Sicherheitsnetz: sollte run.sh hart beendet worden sein, räumen die
  // lib.sh-Helfer die Container ab (nur die eigenen, s. beforeAll).
  for (const name of [PG_CONTAINER, MQTT_CONTAINER]) {
    if (await containerExists(name)) {
      try {
        await libCall(name === PG_CONTAINER ? "stop_pg" : "stop_mqtt");
      } catch (err) {
        problems.push(`Container ${name} nicht abgeräumt: ${String(err)}`);
      }
    }
  }
  for (const port of [FRONTEND_PORT, BACKEND_GRPC_PORT, MQTT_PORT]) {
    if (await tcpUp(port)) {
      problems.push(`Port ${port} ist nach dem Lauf noch belegt`);
    }
  }
  if (problems.length > 0) {
    throw new Error(problems.join("\n"));
  }
}, 120000);

// --- Hilfsfunktionen über die öffentlichen Schnittstellen -----------------
interface HistoryPage {
  entries: CalculationResult[];
}

async function getHistory(): Promise<HistoryPage> {
  const res = await fetch(`${FRONTEND_URL}/api/history`);
  expect(res.status).toBe(200);
  const body = (await res.json()) as HistoryPage;
  for (const entry of body.entries) {
    expectSchemaValid(entry, schema);
  }
  return body;
}

function formatEntry(entry: CalculationResult): string {
  return `${entry.operandA} ${entry.operator} ${entry.operandB} = ${entry.result}`;
}

async function postCalculation(
  body: Record<string, unknown>
): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${FRONTEND_URL}/api/calculation`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text === "" ? null : JSON.parse(text) };
}

async function pollResult(
  requestId: string,
  timeoutMs: number
): Promise<CalculationResult> {
  let latest: CalculationResult | null = null;
  await waitFor(
    async function () {
      const res = await fetch(`${FRONTEND_URL}/api/result`);
      if (res.status !== 200) return false;
      latest = (await res.json()) as CalculationResult;
      return latest.requestId === requestId;
    },
    timeoutMs,
    `Ergebnis für ${requestId} kommt nicht über MQTT beim Frontend an`
  );
  return latest as CalculationResult;
}

// Vollständiger Request-Weg über REST: 202 (Annahme) → MQTT → Polling.
async function submitViaRest(
  a: number,
  b: number,
  op: string
): Promise<{ requestId: string; payload: CalculationResult }> {
  const requestId = randomUUID();
  const { status, body } = await postCalculation({
    requestId,
    operandA: a,
    operandB: b,
    operator: op,
  });
  expect(status).toBe(202);
  const accepted = body as {
    status: string;
    requestId: string;
    baselineSeq: number;
  };
  expect(accepted.status).toBe("accepted");
  expect(accepted.requestId).toBe(requestId);
  expect(Number.isInteger(accepted.baselineSeq)).toBe(true);
  const payload = await pollResult(requestId, 5000);
  expectSchemaValid(payload, schema);
  expect(payload.seq).toBeGreaterThan(accepted.baselineSeq);
  return { requestId, payload };
}

// SQL nur für AC-Nachweise und Cleanup; Pfad wie scripts/lib.sh.
async function dbRowJson(
  requestId: string
): Promise<Record<string, unknown> | null> {
  const out = await psql(
    `SELECT row_to_json(t) FROM (SELECT seq, request_id, operand_a, operand_b, operator, result, created_at FROM calculation WHERE request_id = '${requestId}') t`
  );
  return out === "" ? null : (JSON.parse(out) as Record<string, unknown>);
}

// Roher gRPC-Aufruf mit dem Proto-Client gegen die echten Stack-Adresse:
// beobachtet die Antwort auf dem Draht, ohne den Frontend-Client.
interface CalculatorClient extends grpc.Client {
  Calculate(
    request: Record<string, unknown>,
    options: grpc.CallOptions,
    callback: (
      error: grpc.ServiceError | null,
      response: Record<string, unknown>
    ) => void
  ): void;
}

type CalculatorClientCtor = new (
  address: string,
  credentials: grpc.ChannelCredentials
) => CalculatorClient;

function rawGrpcCall(
  request: Record<string, unknown>,
  address = BACKEND_GRPC_ADDRESS
): Promise<{
  error: grpc.ServiceError | null;
  response: Record<string, unknown> | undefined;
}> {
  const definition = protoLoader.loadSync(GRPC_PROTO_PATH, {
    keepCase: false,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const loaded = grpc.loadPackageDefinition(definition) as unknown as {
    taschenrechner: {
      calculator: { v1: { Calculator: CalculatorClientCtor } };
    };
  };
  const client = new loaded.taschenrechner.calculator.v1.Calculator(
    address,
    grpc.credentials.createInsecure()
  );
  return new Promise((resolve) => {
    client.Calculate(
      request,
      { deadline: Date.now() + 5000 },
      (error, response) => {
        client.close();
        resolve({ error, response });
      }
    );
  });
}

interface ObservedMessage {
  topic: string;
  payload: string;
  qos: number;
  retain: boolean;
}

interface MqttObserver {
  isConnected(): boolean;
  waitForMessage(
    requestId: string,
    timeoutMs: number
  ): Promise<ObservedMessage>;
  close(): Promise<void>;
}

function observeMqtt(): MqttObserver {
  const client = mqtt.connect(MQTT_URL);
  const messages: ObservedMessage[] = [];
  let connected = false;
  client.on("connect", function () {
    connected = true;
    client.subscribe(RESULT_TOPIC, { qos: 1 });
  });
  client.on(
    "message",
    function (
      topic: string,
      buf: Buffer,
      packet: { qos: number; retain: boolean }
    ) {
      messages.push({
        topic,
        payload: buf.toString("utf8"),
        qos: packet.qos,
        retain: packet.retain,
      });
    }
  );
  client.on("error", function () {
    // Der Client reconnectet selbst; Fehler hier sind kein Testabbruch.
  });
  return {
    isConnected(): boolean {
      return connected;
    },
    async waitForMessage(
      requestId: string,
      timeoutMs: number
    ): Promise<ObservedMessage> {
      let found: ObservedMessage | undefined;
      await waitFor(
        function () {
          found = messages.find(function (message) {
            try {
              return (
                (JSON.parse(message.payload) as CalculationResult).requestId ===
                requestId
              );
            } catch {
              return false;
            }
          });
          return found !== undefined;
        },
        timeoutMs,
        `MQTT-Payload für ${requestId} bleibt aus`
      );
      return found as ObservedMessage;
    },
    async close(): Promise<void> {
      await client.endAsync(true);
    },
  };
}

// --- Phase 2: Cross-Test gegen das echte Backend (gRPC) --------------------
describe("Cross-Test: Frontend-gRPC-Client gegen das echte Backend (TASK-13 AC #4, ADR-015)", function () {
  it("createGrpcCalculator erreicht den echten Endpoint: Ack-only, DB-Record und MQTT-Payload stimmen überein", async function () {
    const observer = observeMqtt();
    let calculator:
      Awaited<ReturnType<typeof createGrpcCalculator>> | undefined;
    try {
      await waitFor(
        function () {
          return observer.isConnected();
        },
        10000,
        "MQTT-Beobachter verbindet sich nicht"
      );
      calculator = await createGrpcCalculator({
        protoPath: GRPC_PROTO_PATH,
        address: BACKEND_GRPC_ADDRESS,
      });
      const requestId = randomUUID();
      await expect(
        calculator.calculate({
          requestId,
          operandA: 3,
          operandB: 4,
          operator: "+",
        })
      ).resolves.toBeUndefined();

      // Der DB-Record trägt die unveränderten Werte (FR-07, I-3).
      const row = await dbRowJson(requestId);
      expect(row).not.toBeNull();
      expect(row?.request_id).toBe(requestId);
      expect(row?.operand_a).toBe(3);
      expect(row?.operand_b).toBe(4);
      expect(row?.operator).toBe("+");
      expect(Number(row?.result)).toBe(7);

      // Die MQTT-Payload (I-5) kommt auf dem Vertragstopic mit QoS 1,
      // retain false — und ist schema-konform (result.schema.json).
      const observed = await observer.waitForMessage(requestId, 5000);
      expect(observed.topic).toBe(RESULT_TOPIC);
      expect(observed.qos).toBe(1);
      expect(observed.retain).toBe(false);
      const payload = JSON.parse(observed.payload) as CalculationResult;
      expectSchemaValid(payload, schema);
      expect(payload.requestId).toBe(requestId);
      expect(payload.result).toBe(7);
      expect(payload.seq).toBe(Number(row?.seq));
      // Zeitstempel einmal vergeben, in beiden Senken identisch (I-3/I-5).
      expect(Date.parse(payload.timestamp)).toBe(
        Date.parse(String(row?.created_at))
      );

      // Ack-only auf dem Draht: roher gRPC-Aufruf mit dem Proto-Client,
      // zweiter Request. Die Antwort trägt genau status=accepted — kein
      // Ergebnis, keine seq, keinen Zeitstempel, keine requestId (R3).
      const raw = await rawGrpcCall({
        requestId: randomUUID(),
        operandA: 3,
        operandB: 4,
        operator: "+",
      });
      expect(raw.error).toBeNull();
      expect(raw.response).toEqual({ status: "accepted" });
      expect(Object.keys(raw.response ?? {})).toEqual(["status"]);
    } finally {
      calculator?.close();
      await observer.close();
    }
  }, 30000);

  it.each([
    ["operandA = 0", 0, 4, "+"],
    ["operandB = 10000", 3, 10000, "+"],
    ["operator unbekannt", 3, 4, "%"],
  ])(
    "ungültige Eingabe (%s) → gRPC INVALID_ARGUMENT, kein DB-Record",
    async function (_name, a, b, op) {
      const calculator = await createGrpcCalculator({
        protoPath: GRPC_PROTO_PATH,
        address: BACKEND_GRPC_ADDRESS,
      });
      try {
        const requestId = randomUUID();
        await expect(
          calculator.calculate({
            requestId,
            operandA: a,
            operandB: b,
            operator: op,
          })
        ).rejects.toThrow();
        // Auf dem Draht: gRPC INVALID_ARGUMENT (ADR-015).
        const raw = await rawGrpcCall({
          requestId: randomUUID(),
          operandA: a,
          operandB: b,
          operator: op,
        });
        expect(raw.response).toBeUndefined();
        expect((raw.error as grpc.ServiceError).code).toBe(
          grpc.status.INVALID_ARGUMENT
        );
        expect(await dbRowJson(requestId)).toBeNull();
      } finally {
        calculator.close();
      }
    },
    30000
  );

  it("die 5000-ms-Zeitüberschreitung greift auf echtem Transport (Endpoint antwortet nicht)", async function () {
    // Ein TCP-Peer, der die Verbindung annimmt und dann schweigt: gRPC kann
    // den HTTP/2-Handshake nicht abschließen, der Aufruf läuft in seine
    // Deadline (echte Timer, echte I/O). Ein HTTP/1-Server würde die
    // Präambel sofort mit 400 beantworten und wäre kein Hänger.
    const sockets = new Set<net.Socket>();
    const hang = net.createServer(function (socket) {
      sockets.add(socket);
      socket.on("close", function () {
        sockets.delete(socket);
      });
      socket.on("error", function () {
        sockets.delete(socket);
      });
    });
    await new Promise<void>(function (resolve) {
      hang.listen(0, LOOPBACK, resolve);
    });
    const port = (hang.address() as AddressInfo).port;
    const calculator = await createGrpcCalculator({
      protoPath: GRPC_PROTO_PATH,
      address: `${LOOPBACK}:${port}`,
    });
    try {
      const started = Date.now();
      await expect(
        calculator.calculate({
          requestId: randomUUID(),
          operandA: 3,
          operandB: 4,
          operator: "+",
        })
      ).rejects.toThrow();
      const elapsed = Date.now() - started;
      expect(elapsed).toBeGreaterThanOrEqual(4900);
      expect(elapsed).toBeLessThan(9000);
    } finally {
      calculator.close();
      for (const socket of sockets) socket.destroy();
      await new Promise<void>(function (resolve, reject) {
        hang.close(function (err) {
          if (err) reject(err);
          else resolve();
        });
      });
    }
  }, 20000);
});

// --- Phase 3: Abnahmetests AC-1 bis AC-8 ------------------------------------
describe("Abnahmetests AC-1 bis AC-8 gegen den echten Stack", function () {
  it("AC-1: Eingabe 3, 4, + zeigt 7 unter den Eingaben innerhalb einer Sekunde", async function () {
    const ui = await loadLiveWebUi(FRONTEND_URL);
    try {
      ui.setInputs("3", "4", "+");
      const t0 = Date.now();
      await ui.submit();
      const text = await ui.waitForResult(function (t) {
        return t.includes("= 7");
      }, 3000);
      expect(Date.now() - t0).toBeLessThanOrEqual(1000);
      expect(text).toBe("3 + 4 = 7");
      // Der Weg war REST 202 → MQTT → Polling (FR-06/08/09).
      const post = ui.calls.find(function (call) {
        return call.method === "POST" && call.path === "/api/calculation";
      });
      expect(post?.status).toBe(202);
      expect(
        ui.calls.some(function (call) {
          return call.path === "/api/result";
        })
      ).toBe(true);
    } finally {
      ui.dispose();
    }
  }, 15000);

  it("AC-2: Verlauf zeigt die zehn jüngsten Ergebnisse, neueste zuerst, als a op b = c, ohne das aktuelle Ergebnis", async function () {
    const submitted: CalculationResult[] = [];
    for (let i = 1; i <= 12; i++) {
      const { payload } = await submitViaRest(i, 2, "+");
      submitted.push(payload);
    }
    const ui = await loadLiveWebUi(FRONTEND_URL);
    try {
      // Seitenstart: die neuesten 10, neueste zuerst (FR-12).
      await ui.waitFor(function () {
        return ui.historyTexts().length === 10;
      }, 5000);
      const expected = submitted.slice(2).reverse().map(formatEntry);
      expect(ui.historyTexts()).toEqual(expected);

      // Neues aktuelles Ergebnis über die WebUI: der Verlauf schließt es
      // aus (FR-13, beforeSeq = seq des angezeigten Ergebnisses).
      ui.setInputs("5", "6", "*");
      await ui.submit();
      await ui.waitForResult(function (t) {
        return t === "5 * 6 = 30";
      }, 3000);
      await ui.waitFor(function () {
        return (
          ui.historyTexts().length === 10 &&
          ui.historyTexts()[0] === "12 + 2 = 14"
        );
      }, 5000);
      expect(ui.historyTexts()).not.toContain("5 * 6 = 30");
      expect(ui.historyTexts()).toEqual(expected);

      // REST-Ebene: beforeSeq filtert exklusiv, maximal 10, absteigend.
      const currentRes = await fetch(`${FRONTEND_URL}/api/result`);
      expect(currentRes.status).toBe(200);
      const current = (await currentRes.json()) as CalculationResult;
      expect(current.result).toBe(30);
      const histRes = await fetch(
        `${FRONTEND_URL}/api/history?beforeSeq=${current.seq}`
      );
      expect(histRes.status).toBe(200);
      const page = (await histRes.json()) as HistoryPage;
      expect(page.entries).toHaveLength(10);
      for (const entry of page.entries) {
        expect(entry.seq).toBeLessThan(current.seq);
        expectSchemaValid(entry, schema);
      }
      expect(page.entries[0].seq).toBe(submitted[11].seq);
    } finally {
      ui.dispose();
    }
  }, 90000);

  it("AC-3: 0, 10000, abc und leere Felder werden mit Meldung abgewiesen — kein Datenbankeintrag", async function () {
    const countBefore = await psql("SELECT COUNT(*) FROM calculation");
    const ui = await loadLiveWebUi(FRONTEND_URL);
    try {
      const cases: Array<[string, string, string, string]> = [
        ["0", "4", "+", "Operand A muss zwischen 1 und 9999 liegen."],
        ["10000", "4", "+", "Operand A muss zwischen 1 und 9999 liegen."],
        ["abc", "4", "+", "Operand A muss eine ganze Zahl sein."],
        ["", "4", "+", "Bitte geben Sie Operand A ein."],
        ["3", "0", "+", "Operand B muss zwischen 1 und 9999 liegen."],
        ["3", "abc", "+", "Operand B muss eine ganze Zahl sein."],
        ["3", "", "+", "Bitte geben Sie Operand B ein."],
        ["3", "4", "", "Bitte wählen Sie einen Operator aus."],
        ["3", "4", "%", "Bitte wählen Sie einen gültigen Operator aus."],
      ];
      for (const [a, b, op, message] of cases) {
        ui.setInputs(a, b, op);
        await ui.submit();
        expect(ui.resultText()).toBe(message);
      }
      // FR-03: die WebUI weist ab, BEVOR das Backend gerufen wird.
      expect(
        ui.calls.filter(function (call) {
          return call.method === "POST";
        })
      ).toHaveLength(0);
      expect(await psql("SELECT COUNT(*) FROM calculation")).toBe(countBefore);

      // Defense in depth: der Frontend-Dienst weist dieselben Eingaben
      // selbst mit 400 ab — ebenfalls ohne Datenbankeintrag.
      for (const override of [
        { operandA: 0 },
        { operandA: 10000 },
        { operandA: "abc" },
        { operandA: "" },
      ]) {
        const { status } = await postCalculation({
          requestId: randomUUID(),
          operandA: 3,
          operandB: 4,
          operator: "+",
          ...override,
        });
        expect(status).toBe(400);
      }
      expect(await psql("SELECT COUNT(*) FROM calculation")).toBe(countBefore);
    } finally {
      ui.dispose();
    }
  }, 30000);

  it("AC-4: 7 / 2 ergibt 3 (Ganzzahldivision, FR-04)", async function () {
    const { payload } = await submitViaRest(7, 2, "/");
    expect(payload.result).toBe(3);
    const row = await dbRowJson(payload.requestId);
    expect(Number(row?.result)).toBe(3);
    const ui = await loadLiveWebUi(FRONTEND_URL);
    try {
      ui.setInputs("7", "2", "/");
      await ui.submit();
      expect(
        await ui.waitForResult(function (t) {
          return t === "7 / 2 = 3";
        }, 3000)
      ).toBe("7 / 2 = 3");
    } finally {
      ui.dispose();
    }
  }, 20000);

  it("AC-5: 3 - 7 ergibt -4 (negative Ergebnisse, FR-05)", async function () {
    const { payload } = await submitViaRest(3, 7, "-");
    expect(payload.result).toBe(-4);
    const row = await dbRowJson(payload.requestId);
    expect(Number(row?.result)).toBe(-4);
    const ui = await loadLiveWebUi(FRONTEND_URL);
    try {
      ui.setInputs("3", "7", "-");
      await ui.submit();
      expect(
        await ui.waitForResult(function (t) {
          return t === "3 - 7 = -4";
        }, 3000)
      ).toBe("3 - 7 = -4");
    } finally {
      ui.dispose();
    }
  }, 20000);

  it("AC-6 + FR-16: gestopptes Backend → Timeout-Meldung nach 10 s, Verlauf unverändert; Frontend startet und liefert den Verlauf trotzdem", async function () {
    const before = await getHistory();
    const countBefore = await psql("SELECT COUNT(*) FROM calculation");
    await killService(BACKEND_ENTRY, BACKEND_GRPC_PORT);

    // FR-16: Der Frontend-Start darf nicht am fehlenden Backend scheitern.
    await killService(FRONTEND_ENTRY, FRONTEND_PORT);
    const frontend = startService(FRONTEND_ENTRY, "frontend-backend-down");
    owned.push(frontend);
    await waitHttpStatus(`${FRONTEND_URL}/api/history`, 200, 30000);
    expect(await getHistory()).toEqual(before);

    const ui = await loadLiveWebUi(FRONTEND_URL);
    try {
      ui.setInputs("3", "4", "+");
      const t0 = Date.now();
      await ui.submit();
      await ui.waitFor(function () {
        return ui.resultText() === TEXT_WAITING;
      }, 3000);
      // Der POST muss zuerst abschließen (502), bevor sein Status in
      // ui.calls sichtbar ist — sonst liest die Assertion zu früh.
      await ui.waitFor(function () {
        return ui.calls.some(function (call) {
          return call.method === "POST";
        });
      }, 5000);
      const post = ui.calls.find(function (call) {
        return call.method === "POST";
      });
      expect(post?.status).toBe(502);
      const text = await ui.waitForResult(function (t) {
        return t === TEXT_TIMEOUT;
      }, 12000);
      const elapsed = Date.now() - t0;
      expect(elapsed).toBeGreaterThanOrEqual(9500);
      expect(elapsed).toBeLessThanOrEqual(11500);
      expect(text).toBe(TEXT_TIMEOUT);
      // FR-10/AC-6: kein Datensatz, Verlauf unverändert sichtbar.
      expect(await psql("SELECT COUNT(*) FROM calculation")).toBe(countBefore);
      expect(ui.historyTexts()).toEqual(before.entries.map(formatEntry));
      expect(await getHistory()).toEqual(before);
    } finally {
      ui.dispose();
    }

    // Wiederanlauf: danach funktioniert der Request-Weg wieder.
    const backend = startService(BACKEND_ENTRY, "backend-restart");
    owned.push(backend);
    await waitFor(
      function () {
        return tcpUp(BACKEND_GRPC_PORT);
      },
      30000,
      "Backend-gRPC nach dem Neustart nicht bereit"
    );
    // Der gRPC-Kanal des (ebenfalls neu gestarteten) Frontends baut die
    // Verbindung nach dem Backend-Neustart selbst wieder auf; ein sofortiger
    // Aufruf kann noch im Backoff des Kanals landen. Deshalb bis zum
    // Deadline-Erfolg wiederholen statt sofort zu scheitern.
    const deadline = Date.now() + 30000;
    let recovered: CalculationResult | null = null;
    let lastError: unknown = null;
    while (Date.now() < deadline && recovered === null) {
      try {
        recovered = (await submitViaRest(2, 2, "+")).payload;
      } catch (err) {
        lastError = err;
      }
    }
    expect(
      recovered,
      `Request-Weg kehrt nach dem Backend-Neustart nicht zurück: ${String(lastError)}`
    ).not.toBeNull();
    expect(recovered?.result).toBe(4);
    for (const entry of before.entries) {
      expect(await dbRowJson(entry.requestId)).not.toBeNull();
    }
  }, 90000);

  it("AC-8 + FR-16: gestoppter Broker → kein Ergebnis, aber DB-Write und Ack; Frontend startet trotzdem; nach Wiederanlauf fließen Ergebnisse und der Verlauf ist vollständig", async function () {
    const before = await getHistory();
    const countBefore = Number(await psql("SELECT COUNT(*) FROM calculation"));
    await libCall("stop_mqtt");
    await waitFor(
      async function () {
        return !(await tcpUp(MQTT_PORT));
      },
      15000,
      "Broker-Port bleibt offen"
    );
    // Den MQTT-Clients Zeit geben, den Verbindungsabbruch zu bemerken.
    await sleep(1500);

    // FR-16: Frontend-Start trotz fehlendem Broker; Verlauf bleibt lesbar.
    await killService(FRONTEND_ENTRY, FRONTEND_PORT);
    const frontend = startService(FRONTEND_ENTRY, "frontend-broker-down");
    owned.push(frontend);
    await waitHttpStatus(`${FRONTEND_URL}/api/history`, 200, 30000);
    expect(await getHistory()).toEqual(before);

    const ui = await loadLiveWebUi(FRONTEND_URL);
    let outageRequestId = "";
    try {
      ui.setInputs("6", "7", "*");
      await ui.submit();
      await ui.waitFor(function () {
        return ui.calls.some(function (call) {
          return call.method === "POST";
        });
      }, 5000);
      const post = ui.calls.find(function (call) {
        return call.method === "POST";
      });
      // AC-8: das Ack kommt trotzdem (Publish-Fehler ist nicht fatal).
      expect(post?.status).toBe(202);
      // Aber kein Ergebnis erreicht die WebUI: Timeout nach 10 s.
      expect(
        await ui.waitForResult(function (t) {
          return t === TEXT_TIMEOUT;
        }, 12000)
      ).toBe(TEXT_TIMEOUT);
      // Der DB-Record wurde trotzdem geschrieben (AC-8, I-3).
      expect(Number(await psql("SELECT COUNT(*) FROM calculation"))).toBe(
        countBefore + 1
      );
      outageRequestId = await psql(
        "SELECT request_id FROM calculation ORDER BY seq DESC LIMIT 1"
      );
      // Frisches Frontend ohne Broker: kein aktuelles Ergebnis (204).
      const resultRes = await fetch(`${FRONTEND_URL}/api/result`);
      expect(resultRes.status).toBe(204);
    } finally {
      ui.dispose();
    }

    // Broker-Wiederanlauf über das Projekt-Skript; Frontend und Backend
    // reconnecten automatisch. Der Ergebnisfluss muss zurückkehren.
    await libCall("start_mqtt");
    await waitFor(
      function () {
        return tcpUp(MQTT_PORT);
      },
      30000,
      "Broker nicht wieder bereit"
    );
    const deadline = Date.now() + 30000;
    let recovered: CalculationResult | null = null;
    let lastError: unknown = null;
    while (Date.now() < deadline && recovered === null) {
      try {
        recovered = (await submitViaRest(9, 9, "+")).payload;
      } catch (err) {
        lastError = err;
      }
    }
    expect(
      recovered,
      `Ergebnisfluss kehrt nicht zurück: ${String(lastError)}`
    ).not.toBeNull();
    expect(recovered?.result).toBe(18);

    // History unverändert und vollständig: alle alten Zeilen existieren
    // weiter, die Zeile aus dem Ausfall ist im Verlauf sichtbar.
    for (const entry of before.entries) {
      expect(await dbRowJson(entry.requestId)).not.toBeNull();
    }
    const after = await getHistory();
    expect(
      after.entries.some(function (entry) {
        return entry.requestId === outageRequestId;
      })
    ).toBe(true);
    expect(
      after.entries.some(function (entry) {
        return entry.requestId === recovered?.requestId;
      })
    ).toBe(true);
  }, 120000);

  it("AC-7: vollständiger Neustart — Verlauf unverändert, kein aktuelles Ergebnis", async function () {
    // Ein aktuelles Ergebnis wird gehalten, bevor neu gestartet wird.
    await submitViaRest(8, 8, "+");
    const heldRes = await fetch(`${FRONTEND_URL}/api/result`);
    expect(heldRes.status).toBe(200);
    const before = await getHistory();
    expect(before.entries.length).toBeGreaterThan(0);

    // Vollständiger Neustart über die Projekt-Skripte: erst die selbst
    // gestarteten Dienste beenden, dann den Supervisor (räumt Container
    // ab), dann alles frisch starten.
    for (const child of owned.splice(0)) {
      await killOwned(child);
    }
    if (supervisor !== null) {
      await stopSupervisor(supervisor);
      supervisor = null;
    }
    supervisor = startSupervisor();
    await waitStackReady();

    // FR-15/AC-7: Verlauf unverändert (persistente DB), kein aktuelles
    // Ergebnis (flüchtiger Store, retain=false).
    expect(await getHistory()).toEqual(before);
    const resultRes = await fetch(`${FRONTEND_URL}/api/result`);
    expect(resultRes.status).toBe(204);
    const ui = await loadLiveWebUi(FRONTEND_URL);
    try {
      await ui.waitFor(function () {
        return ui.historyTexts().length === before.entries.length;
      }, 5000);
      expect(ui.historyTexts()).toEqual(before.entries.map(formatEntry));
      expect(ui.resultText()).toBe("");
    } finally {
      ui.dispose();
    }
  }, 180000);
});

// --- TASK-52: WebUI ausschließlich über HTTPS erreichbar (ADR-018) ---------
describe("TASK-52: WebUI nur über HTTPS erreichbar", function () {
  it("GET /api/history liefert über HTTPS 200; derselbe Aufruf über HTTP scheitert", async function () {
    // Ein Klartext-HTTP-Dienst könnte den TLS-Handshake nicht beantworten:
    // Dieser Aufruf kann nur gegen einen echten HTTPS-Dienst erfolgreich
    // sein (selbstsigniertes Zertifikat; die Prüfung ist nur im Testprozess
    // deaktiviert, siehe stack-control.ts).
    const res = await fetch(`${FRONTEND_URL}/api/history`, {
      signal: AbortSignal.timeout(5000),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as HistoryPage;
    expect(Array.isArray(body.entries)).toBe(true);

    // Gegenprobe: derselbe Pfad über Klartext-HTTP darf keinen Erfolg
    // liefern — Verbindungsfehler oder kein HTTP-200.
    let plainStatus: number | null = null;
    let plainError: unknown = null;
    try {
      const plain = await fetch(
        `http://${LOOPBACK}:${FRONTEND_PORT}/api/history`,
        { signal: AbortSignal.timeout(5000) }
      );
      plainStatus = plain.status;
    } catch (err) {
      plainError = err;
    }
    expect(
      plainError !== null || plainStatus !== 200,
      `HTTP-Aufruf hätte scheitern müssen (Status: ${String(plainStatus)}, Fehler: ${String(plainError)})`
    ).toBe(true);
  }, 15000);
});
