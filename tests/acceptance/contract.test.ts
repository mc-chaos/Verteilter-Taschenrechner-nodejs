// TASK-7, Phase 1 (AC #1): Vertragstests ohne laufenden Stack.
// Geprüft wird der Vertrag aus docs/specs gegen die Implementierung:
// - REST-Schema (rest.yaml): Endpunkte, Methoden, Statuscodes, Felder,
//   Fehlercodes — über die echte HTTP-Schnittstelle von createApp.
// - Ergebnis-Payload (result.schema.json): die tatsächlich ausgelieferten
//   Antworten von GET /api/result und GET /api/history werden gegen die
//   zur Laufzeit gelesene Vertragsdatei geprüft (Mini-Interpreter ohne
//   neue Abhängigkeit, siehe result-schema.ts).
// - WSDL-Form (calculator.wsdl): Namespace, Port, Pfad, Operation,
//   ack-only-Semantik — und Byte-Identität beider Kopien.
// Die externen Systeme (SOAP, DB) sind hier kontrolliert ersetzt; der
// echte Vier-Prozess-Stack wird in stack.test.ts geprüft.
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/frontend/src/app.js";
import { createResultStore } from "../../src/frontend/src/result-store.js";
import type { CalculationResult } from "../../src/frontend/src/result-store.js";
import type {
  HistoryQuery,
  HistoryRepository,
} from "../../src/frontend/src/history-repository.js";
import type {
  CalculationRequest,
  SoapCalculator,
} from "../../src/frontend/src/soap-calculator.js";
import { readSpec, repoRoot } from "../unit/backend/spec-source.js";
import {
  expectSchemaValid,
  loadResultSchema,
  schemaViolations,
} from "./result-schema.js";

// Loopback-Adresse als Konstante (NFR-06); URLs werden daraus gebaut.
const LOOPBACK = "127.0.0.1";
const REQUEST_ID = "3f2b8c1e-9d4a-4f6b-8c2e-1a5d7e9f0b3c";
const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function payload(
  seq: number,
  overrides: Partial<CalculationResult> = {}
): CalculationResult {
  return {
    seq,
    requestId: REQUEST_ID,
    operandA: 3,
    operandB: 4,
    operator: "+",
    result: 7,
    timestamp: "2026-11-30T19:40:00.123Z",
    ...overrides,
  };
}

// --- App mit kontrolliert ersetzt Externen, aber echtem REST-Kern --------
const store = createResultStore();
let soapMode: "ack" | "fail" | "mutate" = "ack";
const soapCalls: CalculationRequest[] = [];
const soap: SoapCalculator = {
  async calculate(request: CalculationRequest): Promise<void> {
    soapCalls.push(request);
    if (soapMode === "fail") {
      throw new Error("internes Transportdetail, das nie nach außen darf");
    }
    if (soapMode === "mutate") {
      // Während des SOAP-Aufrufs trifft ein neueres Ergebnis ein:
      // baselineSeq muss trotzdem den Stand VOR dem Dispatch zeigen.
      store.update(payload(99));
    }
  },
};

let historyRows: CalculationResult[] = [];
let historyFails = false;
// Das Double bildet die SQL-Semantik aus database.md §4 ab (WHERE seq <
// beforeSeq, ORDER BY seq DESC, LIMIT). Übergibt die App falsche Parameter,
// weicht die Ausgabe ab — der Test schlägt fehl.
const historyRepo: HistoryRepository = {
  fetchPage(query: HistoryQuery): Promise<CalculationResult[]> {
    if (historyFails) {
      return Promise.reject(new Error("interne DB-Details"));
    }
    const filtered =
      query.beforeSeq === undefined
        ? [...historyRows]
        : historyRows.filter(function (row) {
            return row.seq < (query.beforeSeq as number);
          });
    filtered.sort(function (a, b) {
      return b.seq - a.seq;
    });
    return Promise.resolve(filtered.slice(0, query.limit));
  },
};

const app = createApp({
  soap,
  history: historyRepo,
  store,
  publicDir: path.join(repoRoot, "src", "frontend", "public"),
});

let server: Server;
let baseUrl = "";

beforeAll(async function () {
  server = app.listen(0, LOOPBACK);
  await new Promise<void>(function (resolve) {
    server.once("listening", resolve);
  });
  baseUrl = `http://${LOOPBACK}:${(server.address() as AddressInfo).port}`;
});

afterAll(async function () {
  server.closeAllConnections();
  await new Promise<void>(function (resolve, reject) {
    server.close(function (err) {
      if (err) reject(err);
      else resolve();
    });
  });
});

async function postCalculation(body: unknown): Promise<Response> {
  return fetch(`${baseUrl}/api/calculation`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function validRequest(
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    requestId: REQUEST_ID,
    operandA: 3,
    operandB: 4,
    operator: "+",
    ...overrides,
  };
}

// --- REST-Schema gegen rest.yaml ------------------------------------------
describe("REST-Vertrag (rest.yaml) gegen die Implementierung", function () {
  it("die Vertragsdatei deklariert die Endpunkte und Fehlerkonstanten, die die Tests prüfen", function () {
    const restYaml = readSpec("rest.yaml").toString("utf8");
    for (const p of [
      "/api/calculation:",
      "/api/result:",
      "/api/history:",
      "/api/login:",
      "/api/logout:",
      "/api/session:",
      "/auth/jwks:",
      "/.well-known/openid-configuration:",
    ]) {
      expect(restYaml).toContain(p);
    }
    // Drift-Wächter: ändern sich die Konstanten im Vertrag, schlagen diese
    // Assertions fehl, statt dass die Tests still gegen einen alten Vertrag
    // prüfen. Die Extraktion muss die Zeile finden (kein Vakuums-Check).
    const enumLine = function (marker: string): string[] {
      const line = restYaml.split("\n").find(function (l) {
        return l.includes("enum: [") && l.includes(marker);
      });
      expect(
        line,
        `enum-Zeile mit "${marker}" fehlt in rest.yaml`
      ).toBeDefined();
      const match = (line as string).match(/enum: \[([^\]]*)\]/);
      expect(match).not.toBeNull();
      return (match as RegExpMatchArray)[1].split(",").map(function (entry) {
        return entry.trim();
      });
    };
    expect(enumLine("VALIDATION_FAILED")).toEqual([
      "VALIDATION_FAILED",
      "BACKEND_UNAVAILABLE",
      "HISTORY_UNAVAILABLE",
      "INVALID_QUERY",
      "UNAUTHORIZED",
      "CSRF_INVALID",
      "TOO_MANY_REQUESTS",
      "INVALID_CREDENTIALS",
      "ORIGIN_FORBIDDEN",
    ]);
    expect(enumLine("malformed_json")).toEqual([
      "missing",
      "not_integer",
      "out_of_range",
      "unknown_operator",
      "malformed_json",
      "unexpected_property",
      "not_uuid",
    ]);
    expect(enumLine("beforeSeq")).toEqual([
      "requestId",
      "operandA",
      "operandB",
      "operator",
      "body",
      "beforeSeq",
    ]);
  });

  it("GET / liefert die WebUI als text/html mit Eingaben, Ergebnisbereich unter den Eingaben und Verlaufsblock", async function () {
    const res = await fetch(`${baseUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    for (const id of [
      'id="operand-a"',
      'id="operand-b"',
      'id="operator"',
      'id="submit"',
      'id="result-area"',
      'id="history-area"',
    ]) {
      expect(html).toContain(id);
    }
    // Ergebnisbereich unter den Eingaben (REQUIREMENTS, Daten und
    // Betriebsgrenzen): result-area folgt auf das Formular.
    expect(html.indexOf('id="result-area"')).toBeGreaterThan(
      html.indexOf("</form>")
    );
  });

  it("GET /app.js und GET /style.css liefern die Assets mit den Vertrags-Content-Types", async function () {
    const js = await fetch(`${baseUrl}/app.js`);
    expect(js.status).toBe(200);
    expect(js.headers.get("content-type")).toContain("application/javascript");
    const css = await fetch(`${baseUrl}/style.css`);
    expect(css.status).toBe(200);
    expect(css.headers.get("content-type")).toContain("text/css");
  });

  it("POST /api/calculation (gültig) → 202 mit exakt status/requestId/baselineSeq, niemals Ergebnisfelder", async function () {
    soapMode = "ack";
    const res = await postCalculation(validRequest());
    expect(res.status).toBe(202);
    const body = await res.json();
    expect(body).toEqual({
      status: "accepted",
      requestId: REQUEST_ID,
      baselineSeq: store.getLastSeq(),
    });
    expect(Object.keys(body).sort()).toEqual([
      "baselineSeq",
      "requestId",
      "status",
    ]);
    expect(UUID_V4.test(body.requestId)).toBe(true);
    expect(Number.isInteger(body.baselineSeq)).toBe(true);
    expect(body.baselineSeq).toBeGreaterThanOrEqual(0);
    // SOAP wurde genau einmal mit den unveränderten Werten gerufen.
    expect(soapCalls.at(-1)).toEqual({
      requestId: REQUEST_ID,
      operandA: 3,
      operandB: 4,
      operator: "+",
    });
  });

  it("baselineSeq ist der Stand VOR dem SOAP-Dispatch", async function () {
    // Erst ein gehaltenes Ergebnis seq=41, dann ein Aufruf, während dessen
    // ein neueres Ergebnis (seq=99) eintrifft. baselineSeq muss 41 bleiben.
    store.update(payload(41));
    soapMode = "mutate";
    const res = await postCalculation(validRequest());
    expect(res.status).toBe(202);
    const body = await res.json();
    expect(body.baselineSeq).toBe(41);
    soapMode = "ack";
  });

  it.each([
    ["operandA = 0", { operandA: 0 }, "operandA", "out_of_range"],
    ["operandA = 10000", { operandA: 10000 }, "operandA", "out_of_range"],
    ["operandB = 0", { operandB: 0 }, "operandB", "out_of_range"],
    ["operandA = abc", { operandA: "abc" }, "operandA", "not_integer"],
    ["operandA = 1.5", { operandA: 1.5 }, "operandA", "not_integer"],
    ["operandA leer", { operandA: "" }, "operandA", "missing"],
    ["operandB fehlt", { operandB: undefined }, "operandB", "missing"],
    ["operator fehlt", { operator: undefined }, "operator", "missing"],
    ["operator unbekannt", { operator: "%" }, "operator", "unknown_operator"],
    [
      "requestId keine UUID v4",
      { requestId: "nicht-die-uuid" },
      "requestId",
      "not_uuid",
    ],
    ["requestId fehlt", { requestId: undefined }, "requestId", "not_uuid"],
    ["zusätzliche Eigenschaft", { extra: 1 }, "body", "unexpected_property"],
  ] as Array<[string, Record<string, unknown>, string, string]>)(
    "POST /api/calculation: %s → 400 mit exaktem ErrorBody",
    async function (_name, overrides, field, reason) {
      soapMode = "ack";
      const callsBefore = soapCalls.length;
      const res = await postCalculation(validRequest(overrides));
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({
        error: { code: "VALIDATION_FAILED", field, reason },
      });
      // FR-03/defense in depth: kein SOAP-Aufruf bei ungültiger Eingabe.
      expect(soapCalls.length).toBe(callsBefore);
    }
  );

  it("POST /api/calculation mit unparsbarem JSON → 400 malformed_json", async function () {
    const res = await fetch(`${baseUrl}/api/calculation`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{kaputt",
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: {
        code: "VALIDATION_FAILED",
        field: "body",
        reason: "malformed_json",
      },
    });
  });

  it("SOAP-Fault/Transportfehler → 502 BACKEND_UNAVAILABLE ohne interne Details", async function () {
    soapMode = "fail";
    const res = await postCalculation(validRequest());
    expect(res.status).toBe(502);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({
      error: { code: "BACKEND_UNAVAILABLE" },
    });
    expect(text).not.toContain("internes Transportdetail");
    expect(text).not.toContain("stack");
    soapMode = "ack";
  });

  it("GET /api/result → 204 ohne Körper, solange kein Ergebnis gehalten wird", async function () {
    // Der modulweite Store ist bereits befüllt; der Leerzustand wird über
    // eine eigene App-Instanz mit frischem Store geprüft.
    const freshStore = createResultStore();
    const freshApp = createApp({
      soap,
      history: historyRepo,
      store: freshStore,
    });
    const freshServer = freshApp.listen(0, LOOPBACK);
    await new Promise<void>(function (resolve) {
      freshServer.once("listening", resolve);
    });
    const url = `http://${LOOPBACK}:${(freshServer.address() as AddressInfo).port}`;
    try {
      const res = await fetch(`${url}/api/result`);
      expect(res.status).toBe(204);
      expect(await res.text()).toBe("");
    } finally {
      freshServer.closeAllConnections();
      await new Promise<void>(function (resolve, reject) {
        freshServer.close(function (err) {
          if (err) reject(err);
          else resolve();
        });
      });
    }
  });

  it("GET /api/result → 200 mit Payload, die result.schema.json erfüllt", async function () {
    const schema = loadResultSchema();
    const held = payload(120, {
      requestId: "7c1d9e2f-3a5b-4c7d-9e8f-0a1b2c3d4e5f",
      operandA: 7,
      operandB: 2,
      operator: "/",
      result: 3,
    });
    store.update(held);
    const res = await fetch(`${baseUrl}/api/result`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    const body = await res.json();
    expectSchemaValid(body, schema);
    expect(body).toEqual(held);
  });

  it("GET /api/history liefert höchstens 10 Einträge, neueste zuerst, schema-konform", async function () {
    const schema = loadResultSchema();
    historyRows = Array.from({ length: 12 }, function (_, i) {
      return payload(i + 1, { result: i + 1 });
    });
    const res = await fetch(`${baseUrl}/api/history`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Object.keys(body)).toEqual(["entries"]);
    expect(body.entries).toHaveLength(10);
    const seqs = body.entries.map(function (entry: CalculationResult) {
      return entry.seq;
    });
    expect(seqs).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    for (const entry of body.entries) {
      expectSchemaValid(entry, schema);
    }
  });

  it("GET /api/history?beforeSeq schließt das aktuelle Ergebnis aus (seq kleiner beforeSeq)", async function () {
    historyRows = Array.from({ length: 12 }, function (_, i) {
      return payload(i + 1, { result: i + 1 });
    });
    const res = await fetch(`${baseUrl}/api/history?beforeSeq=12`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.entries).toHaveLength(10);
    for (const entry of body.entries) {
      expect(entry.seq).toBeLessThan(12);
    }
    expect(body.entries[0].seq).toBe(11);
  });

  it.each(["abc", "-1", "1.5", ""])(
    "GET /api/history?beforeSeq=%s → 400 INVALID_QUERY/not_integer",
    async function (value) {
      const res = await fetch(
        `${baseUrl}/api/history?beforeSeq=${encodeURIComponent(value)}`
      );
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({
        error: {
          code: "INVALID_QUERY",
          field: "beforeSeq",
          reason: "not_integer",
        },
      });
    }
  );

  it("Datenbankausfall → 503 HISTORY_UNAVAILABLE ohne interne Details", async function () {
    historyFails = true;
    try {
      const res = await fetch(`${baseUrl}/api/history`);
      expect(res.status).toBe(503);
      const text = await res.text();
      expect(JSON.parse(text)).toEqual({
        error: { code: "HISTORY_UNAVAILABLE" },
      });
      expect(text).not.toContain("interne DB-Details");
    } finally {
      historyFails = false;
    }
  });
});

// --- Ergebnis-Schema: Gegenproben für den Mini-Interpreter -----------------
describe("result.schema.json-Interpreter: Gegenproben (nicht vakuös)", function () {
  const schema = loadResultSchema();

  it("akzeptiert die Beispiel-Payload aus mqtt.md §3", function () {
    expect(
      schemaViolations(
        {
          seq: 42,
          requestId: "3f2b8c1e-9d4a-4f6b-8c2e-1a5d7e9f0b3c",
          operandA: 3,
          operandB: 4,
          operator: "+",
          result: 7,
          timestamp: "2026-11-30T19:40:00.123Z",
        },
        schema
      )
    ).toEqual([]);
  });

  it.each([
    ["seq fehlt", { seq: undefined }],
    ["requestId fehlt", { requestId: undefined }],
    ["operandA fehlt", { operandA: undefined }],
    ["operandB fehlt", { operandB: undefined }],
    ["operator fehlt", { operator: undefined }],
    ["result fehlt", { result: undefined }],
    ["timestamp fehlt", { timestamp: undefined }],
    ["seq = 0", { seq: 0 }],
    ["seq nicht ganzzahlig", { seq: 1.5 }],
    ["operandA = 0", { operandA: 0 }],
    ["operandB = 10000", { operandB: 10000 }],
    ["operator unbekannt", { operator: "%" }],
    ["result unter Minimum", { result: -9999 }],
    ["result über Maximum", { result: 99980002 }],
    ["requestId großgeschrieben", { requestId: REQUEST_ID.toUpperCase() }],
    [
      "requestId keine v4",
      { requestId: "3f2b8c1e-9d4a-1f6b-8c2e-1a5d7e9f0b3c" },
    ],
    ["timestamp ohne Millisekunden", { timestamp: "2026-11-30T19:40:00Z" }],
    [
      "timestamp keine UTC-Zulu-Zeit",
      { timestamp: "2026-11-30T19:40:00.123+01:00" },
    ],
    ["zusätzliche Eigenschaft", { extra: "darf nicht sein" }],
    ["result als String", { result: "7" }],
  ] as Array<[string, Record<string, unknown>]>)(
    "verwirft: %s",
    function (_name, overrides) {
      const broken: Record<string, unknown> = {
        ...payload(42),
        ...overrides,
      };
      for (const [key, value] of Object.entries(overrides)) {
        if (value === undefined) delete broken[key];
      }
      expect(schemaViolations(broken, schema).length).toBeGreaterThan(0);
    }
  );

  it("verwirft Nicht-Objekte", function () {
    for (const input of [null, 42, "text", [], [payload(42)]]) {
      expect(schemaViolations(input, schema).length).toBeGreaterThan(0);
    }
  });
});

// --- WSDL-Form und Byte-Identität ------------------------------------------
describe("WSDL-Vertrag (calculator.wsdl): Form und Byte-Identität", function () {
  const spec = readSpec("calculator.wsdl");
  const copyPath = path.join(
    repoRoot,
    "src",
    "backend",
    "wsdl",
    "calculator.wsdl"
  );
  const copy = readFileSync(copyPath);
  const wsdl = spec.toString("utf8");

  it("beide Kopien sind byte-identisch (AC #1; ergänzt tests/unit/backend/wsdl.test.ts um die Formprüfung)", function () {
    expect(copy.length).toBe(spec.length);
    expect(copy.equals(spec)).toBe(true);
  });

  it("Namespace, Service, Port und Endpoint-Pfad entsprechen dem Vertrag", function () {
    expect(wsdl).toContain(
      'targetNamespace="urn:taschenrechner:calculator:v1"'
    );
    expect(wsdl).toContain('<service name="CalculatorService">');
    expect(wsdl).toContain('<port name="CalculatorPort"');
    expect(wsdl).toContain(
      `<soap:address location="http://${LOOPBACK}:8081/soap/calculator"/>`
    );
  });

  it("genau eine Operation Calculate mit document/literal und vertragsgemäßer SOAPAction", function () {
    expect(wsdl).toContain('<operation name="Calculate">');
    expect(wsdl).toContain('style="document"');
    expect(wsdl).toContain('use="literal"');
    expect(wsdl).toContain(
      'soapAction="urn:taschenrechner:calculator:v1#Calculate"'
    );
    expect(wsdl).toContain('transport="http://schemas.xmlsoap.org/soap/http"');
  });

  it("CalculateResponse ist ack-only: nur status=accepted, kein result/seq/timestamp", function () {
    const start = wsdl.indexOf('name="CalculateResponse"');
    expect(start).toBeGreaterThan(-1);
    const responseBlock = wsdl.slice(start, wsdl.indexOf("</xsd:schema>"));
    expect(responseBlock).toContain('<xsd:element name="status">');
    expect(responseBlock).toContain('value="accepted"');
    expect(responseBlock).not.toMatch(/name="(result|seq|timestamp)"/);
  });

  it("Operanden 1..9999, Operatoren + - * /, requestId-Muster identisch zu rest.yaml", function () {
    expect(wsdl).toContain('<xsd:minInclusive value="1"/>');
    expect(wsdl).toContain('<xsd:maxInclusive value="9999"/>');
    for (const op of ["+", "-", "*", "/"]) {
      expect(wsdl).toContain(`<xsd:enumeration value="${op}"/>`);
    }
    const wsdlPattern = wsdl.match(/<xsd:pattern value="([^"]+)"/);
    expect(wsdlPattern).not.toBeNull();
    const restYaml = readSpec("rest.yaml").toString("utf8");
    const restPattern = restYaml.match(/pattern: "(\^\[0-9a-f\]\{8\}[^"]+)"/);
    expect(restPattern).not.toBeNull();
    // rest.yaml verankert das Muster mit ^...$, die WSDL schreibt es ohne
    // Anker (xsd:pattern ist immer verankert). Inhaltlich identisch:
    expect((restPattern as RegExpMatchArray)[1]).toBe(
      `^${(wsdlPattern as RegExpMatchArray)[1]}$`
    );
  });
});
