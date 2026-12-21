// TASK-43 — Integrationstest für den neuen Request-Weg (FR-06/FR-08):
// REST an das Frontend → echter gRPC-Aufruf ans Backend → DB-Write und
// MQTT-Publish → Ergebnis ausschließlich über MQTT-Subscriber und
// GET /api/result-Polling.
//
// Strategie: kein voller Vier-Prozess-Stack. Der Backend-gRPC-Server läuft
// echt auf einem ephemeren Loopback-Port; DB und MQTT sind Testdoubles an
// der Systemgrenze (wie in den Unit-Tests). Das Frontend ist der echte
// createFrontendService mit einem echten gRPC-Client.
//
// Vertrag für die Implementierung (Smith):
//   TASK-44: src/backend/src/grpc-server.ts exportiert createGrpcServer
//            (siehe tests/unit/backend/grpc-contract.test.ts).
//   TASK-45: src/frontend/src/grpc-calculator.ts exportiert
//            createGrpcCalculator({ protoPath, address }): Promise<GrpcCalculator>
//            mit calculate(request, accessToken?): Promise<void> und close(): void.
//            Jeder Nicht-OK-Status, Transportfehler oder Timeout lehnt calculate ab.
//
// Die Spezifikation (ADR-015, "Unveränderliche Semantik") legt fest: Die
// gRPC-Antwort ist nur das Acknowledgement; das Frontend bildet jeden Fehler
// und Timeout (5000 ms) auf REST 502 BACKEND_UNAVAILABLE ab. Die konkrete
// Abbildung der Fehlerstatus ist im Council noch offen (ADR-015, offene
// Entscheidung 1) und daher als test.todo markiert.
import type { AddressInfo } from "node:net";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createFrontendService } from "../../src/frontend/src/index.js";
import type { CalculateHandlerDeps } from "../../src/backend/src/service.js";
import { repoRoot } from "../unit/backend/spec-source.js";
import { GRPC_PROTO_PATH } from "../unit/backend/grpc-config.js";
import {
  fixedNow,
  recordingDb,
  recordingMqtt,
  REQUEST_ID,
  TIMESTAMP,
} from "../unit/backend/doubles.js";
import {
  createFakeMqtt,
  createFakePg,
  makeDbRow,
} from "../unit/frontend/runtime-doubles.js";

// Loopback-Adresse als Konstante (NFR-06); URLs werden daraus gebaut.
const LOOPBACK = "127.0.0.1";

// --- Vertragstypen der Frontend-/Backend-Fabriken -------------------------

interface GrpcServerHandle {
  host: string;
  port: number;
  close: () => Promise<void>;
}

type GrpcServerFactory = (options: {
  port: number;
  deps: CalculateHandlerDeps;
  protoPath?: string;
}) => Promise<GrpcServerHandle>;

interface CalculatorRequest {
  requestId: string;
  operandA: number;
  operandB: number;
  operator: string;
}

interface GrpcCalculator {
  calculate(request: CalculatorRequest, accessToken?: string): Promise<void>;
  close: () => void;
}

type GrpcCalculatorFactory = (options: {
  protoPath: string;
  address: string;
}) => Promise<GrpcCalculator>;

interface IntegrationStack {
  baseUrl: string;
  db: ReturnType<typeof recordingDb>;
  backendMqtt: ReturnType<typeof recordingMqtt>;
  frontendMqtt: ReturnType<typeof createFakeMqtt>;
  close: () => Promise<void>;
}

// --- Hilfsfunktionen ------------------------------------------------------

async function startBackend(
  deps: CalculateHandlerDeps
): Promise<GrpcServerHandle> {
  const mod = (await import("../../src/backend/src/grpc-server")) as Record<
    string,
    unknown
  >;
  expect(
    typeof mod.createGrpcServer,
    "src/backend/src/grpc-server.ts muss die Fabrik createGrpcServer exportieren (TASK-44)"
  ).toBe("function");
  const factory = mod.createGrpcServer as GrpcServerFactory;
  const handle = await factory({
    port: 0,
    deps,
    protoPath: GRPC_PROTO_PATH,
  });
  expect(handle.host).toBe(LOOPBACK);
  expect(handle.port).toBeGreaterThan(0);
  return handle;
}

async function createCalculator(
  handle: GrpcServerHandle
): Promise<GrpcCalculator> {
  const mod =
    (await import("../../src/frontend/src/grpc-calculator")) as Record<
      string,
      unknown
    >;
  expect(
    typeof mod.createGrpcCalculator,
    "src/frontend/src/grpc-calculator.ts muss die Fabrik createGrpcCalculator exportieren (TASK-45)"
  ).toBe("function");
  const factory = mod.createGrpcCalculator as GrpcCalculatorFactory;
  return factory({
    protoPath: GRPC_PROTO_PATH,
    address: `${handle.host}:${handle.port}`,
  });
}

async function boot(): Promise<IntegrationStack> {
  const db = recordingDb(42);
  const backendMqtt = recordingMqtt();
  const server = await startBackend({ db, mqtt: backendMqtt, now: fixedNow });
  const calculator = await createCalculator(server);
  const pg = createFakePg([makeDbRow(42)]);
  const frontendMqtt = createFakeMqtt();
  // TASK-45 kann die Rechner-Abhängigkeit von `soap` auf `calculator`
  // umbenennen. Beide Schlüssel tragen denselben echten gRPC-Client; die
  // Übergangsform wird mit TASK-46 (SOAP-Reste) aufgeräumt.
  const service = createFrontendService({
    soap: calculator,
    calculator,
    pgClient: pg,
    mqttClient: frontendMqtt,
    publicDir: path.join(repoRoot, "src", "frontend", "public"),
  } as unknown as Parameters<typeof createFrontendService>[0]);
  const httpServer = await service.listen(0, LOOPBACK);
  const port = (httpServer.address() as AddressInfo).port;
  return {
    baseUrl: `http://${LOOPBACK}:${port}`,
    db,
    backendMqtt,
    frontendMqtt,
    close: async () => {
      await service.close();
      calculator.close();
      await server.close();
    },
  };
}

async function withStack<T>(
  run: (stack: IntegrationStack) => Promise<T>
): Promise<T> {
  const stack = await boot();
  try {
    return await run(stack);
  } finally {
    await stack.close();
  }
}

function postCalculation(
  baseUrl: string,
  body: Record<string, unknown>
): Promise<Response> {
  return fetch(`${baseUrl}/api/calculation`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

// --- Tests ----------------------------------------------------------------

describe(
  "gRPC-Integration REST → Frontend → Backend → MQTT-Polling (TASK-43)",
  { timeout: 20000 },
  () => {
    it("REST-POST führt zum echten gRPC-Aufruf; Antwort ist nur Bestätigung, das Ergebnis kommt erst über MQTT-Polling", async () => {
      await withStack(async (stack) => {
        const res = await postCalculation(stack.baseUrl, {
          requestId: REQUEST_ID,
          operandA: 3,
          operandB: 4,
          operator: "+",
        });
        expect(res.status).toBe(202);
        const body = (await res.json()) as Record<string, unknown>;
        expect(body).toEqual({
          status: "accepted",
          requestId: REQUEST_ID,
          baselineSeq: 0,
        });
        expect(Object.keys(body).sort()).toEqual([
          "baselineSeq",
          "requestId",
          "status",
        ]);
        expect(body).not.toHaveProperty("result");
        expect(body).not.toHaveProperty("seq");
        expect(body).not.toHaveProperty("timestamp");

        // Der gRPC-Aufruf hat das Backend erreicht: ein DB-Write, ein Publish.
        expect(stack.db.records).toEqual([
          {
            requestId: REQUEST_ID,
            operandA: 3,
            operandB: 4,
            operator: "+",
            result: 7,
            timestamp: TIMESTAMP,
          },
        ]);
        expect(stack.backendMqtt.messages).toHaveLength(1);
        const published = stack.backendMqtt.messages[0];
        expect(published.topic).toBe("taschenrechner/result");
        expect(published.options).toEqual({ qos: 1, retain: false });
        const payload = JSON.parse(published.payload) as Record<
          string,
          unknown
        >;
        expect(payload).toMatchObject({
          seq: 42,
          requestId: REQUEST_ID,
          operandA: 3,
          operandB: 4,
          operator: "+",
          result: 7,
          timestamp: TIMESTAMP,
        });

        // Vor der MQTT-Zustellung hält das Frontend kein Ergebnis: die
        // gRPC-Antwort trug keins, der Ergebnisweg ist MQTT → Polling.
        const before = await fetch(`${stack.baseUrl}/api/result`);
        expect(before.status).toBe(204);
        expect(await before.text()).toBe("");

        // Die MQTT-Nachricht erreicht den Subscriber → Polling liefert sie.
        stack.frontendMqtt.emit(published.topic, published.payload);
        const polled = await fetch(`${stack.baseUrl}/api/result`);
        expect(polled.status).toBe(200);
        expect(await polled.json()).toEqual(payload);
      });
    });

    it.each([
      ["+", 3, 4, 7],
      ["-", 3, 7, -4],
      ["*", 5, 6, 30],
      ["/", 7, 2, 3],
    ])(
      "REST → gRPC reicht %s mit %i und %i weiter; Backend-Ergebnis ist %i (FR-01/FR-04/FR-05)",
      async (operator, operandA, operandB, expected) => {
        await withStack(async (stack) => {
          const res = await postCalculation(stack.baseUrl, {
            requestId: REQUEST_ID,
            operandA,
            operandB,
            operator,
          });
          expect(res.status).toBe(202);
          expect(stack.db.records).toHaveLength(1);
          expect(stack.db.records[0]).toMatchObject({
            requestId: REQUEST_ID,
            operandA,
            operandB,
            operator,
            result: expected,
            timestamp: TIMESTAMP,
          });
          expect(stack.backendMqtt.messages).toHaveLength(1);
          expect(
            JSON.parse(stack.backendMqtt.messages[0].payload)
          ).toMatchObject({
            requestId: REQUEST_ID,
            operandA,
            operandB,
            operator,
            result: expected,
          });
        });
      }
    );

    it.each([
      ["operandA = 0", { operandA: 0 }],
      ["operandA = 10000", { operandA: 10000 }],
      ["operandA = abc", { operandA: "abc" }],
      ["operandA leer", { operandA: "" }],
      ["operandB = 0", { operandB: 0 }],
      ["operandB = 10000", { operandB: 10000 }],
      ["operandB = abc", { operandB: "abc" }],
      ["operandB leer", { operandB: "" }],
      ['operator = "%"', { operator: "%" }],
      ["operator leer", { operator: "" }],
      ["operandA fehlt", { operandA: undefined }],
      ["operandB fehlt", { operandB: undefined }],
    ])(
      "ungültige Eingabe (%s) → 400 VALIDATION_FAILED, kein gRPC-Aufruf, kein DB-Eintrag (FR-03, AC-3)",
      async (_label, overrides) => {
        await withStack(async (stack) => {
          const res = await postCalculation(stack.baseUrl, {
            requestId: REQUEST_ID,
            operandA: 3,
            operandB: 4,
            operator: "+",
            ...overrides,
          });
          expect(res.status).toBe(400);
          const body = (await res.json()) as {
            error?: { code?: string };
          };
          expect(body.error?.code).toBe("VALIDATION_FAILED");
          // FR-03: Abweisung vor dem Backend-Aufruf.
          expect(stack.db.insert).not.toHaveBeenCalled();
          expect(stack.backendMqtt.publish).not.toHaveBeenCalled();
          expect(stack.backendMqtt.messages).toHaveLength(0);
        });
      }
    );

    it.todo(
      "Backend-Fehlerstatus über gRPC → REST 502 BACKEND_UNAVAILABLE (Abbildung der Fehlerstatus offen, ADR-015)"
    );

    it.todo(
      "gRPC-Timeout 5000 ms → REST 502 BACKEND_UNAVAILABLE (Timeout-Abbildung, ADR-015)"
    );
  }
);
