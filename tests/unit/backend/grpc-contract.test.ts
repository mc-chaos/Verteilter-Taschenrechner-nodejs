// TASK-43 — Vertragstests für den gRPC-Vertrag I-2 (calculator.proto, ADR-015).
//
// Strategie: echte gRPC-Transporttests gegen einen ephemeren Loopback-Port.
// DB und MQTT bleiben Testdoubles an der Systemgrenze; es läuft kein Stack.
// Der Server wird über die Fabrik createGrpcServer aus dem Backend gestartet
// (TASK-44); der Client kommt direkt aus @grpc/grpc-js/@grpc/proto-loader und
// lädt den Vertrag docs/specs/calculator.proto.
//
// Vertrag für die Implementierung (Smith, TASK-44):
//   src/backend/src/grpc-server.ts exportiert
//     createGrpcServer({ port, deps, protoPath }): Promise<GrpcServerHandle>
//   mit deps = CalculateHandlerDeps aus service.ts und
//   GrpcServerHandle = { host: "127.0.0.1", port: number, close(): Promise<void> }.
//   port = 0 wählt einen ephemeren Port; der Server bindet nur an 127.0.0.1
//   (NFR-06) und bedient den Service taschenrechner.calculator.v1.Calculator
//   mit der unären Operation Calculate (ADR-015). Der Standardport im Betrieb
//   ist 8151 (grpc-config.ts, PROTO_PATH/GRPC_PORT überschreibbar).
//
// Fehlerabbildung: Der Council hat die Proto-Fehlerdetails noch nicht
// entschieden (ADR-015, offene Entscheidung 1). Sicher festgelegt ist
// INVALID_ARGUMENT für ungültige Eingaben; die INTERNAL-Abbildung eines
// DB-Write-Fehlers prüft soap-endpoint.test.ts über den echten Transport.
// UNAVAILABLE/DEADLINE_EXCEEDED am Client, Metadaten-Auth und Streaming sind
// als test.todo mit Verweis auf ADR-015 markiert.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import type { CalculateHandlerDeps } from "../../../src/backend/src/service.js";
import { readSpec } from "./spec-source.js";
import { GRPC_PROTO_PATH } from "./grpc-config.js";
import {
  validRequest,
  recordingDb,
  recordingMqtt,
  fixedNow,
  REQUEST_ID,
  TIMESTAMP,
} from "./doubles.js";

// --- Vertragstypen der Server-Fabrik (die Schnittstelle, die TASK-44 baut)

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

interface CalculatorServiceClient extends grpc.Client {
  Calculate(
    request: Record<string, unknown>,
    options: grpc.CallOptions,
    callback: (
      error: grpc.ServiceError | null,
      response: Record<string, unknown>
    ) => void
  ): void;
}

type CalculatorServiceClientCtor = new (
  address: string,
  credentials: grpc.ChannelCredentials
) => CalculatorServiceClient;

// --- Hilfsfunktionen

function protocolClientCtor(): CalculatorServiceClientCtor {
  const definition = protoLoader.loadSync(GRPC_PROTO_PATH, {
    keepCase: false,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const loaded = grpc.loadPackageDefinition(definition) as unknown as {
    taschenrechner: {
      calculator: { v1: { Calculator: CalculatorServiceClientCtor } };
    };
  };
  return loaded.taschenrechner.calculator.v1.Calculator;
}

async function startBackendServer(
  deps: CalculateHandlerDeps
): Promise<GrpcServerHandle> {
  const mod = (await import("../../../src/backend/src/grpc-server")) as Record<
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
  expect(handle.host).toBe("127.0.0.1");
  expect(Number.isInteger(handle.port)).toBe(true);
  expect(handle.port).toBeGreaterThan(0);
  return handle;
}

function createClient(handle: GrpcServerHandle): CalculatorServiceClient {
  const Ctor = protocolClientCtor();
  return new Ctor(
    `${handle.host}:${handle.port}`,
    grpc.credentials.createInsecure()
  );
}

async function withBackend<T>(
  deps: CalculateHandlerDeps,
  run: (client: CalculatorServiceClient) => Promise<T>
): Promise<T> {
  const handle = await startBackendServer(deps);
  const client = createClient(handle);
  try {
    return await run(client);
  } finally {
    client.close();
    await handle.close();
  }
}

interface CallOutcome {
  error: grpc.ServiceError | null;
  response: Record<string, unknown> | undefined;
}

function calculate(
  client: CalculatorServiceClient,
  request: Record<string, unknown>
): Promise<CallOutcome> {
  return new Promise((resolve) => {
    client.Calculate(
      request,
      { deadline: Date.now() + 5000 },
      (error, response) => {
        resolve({ error, response });
      }
    );
  });
}

// Tatsächliche Listener-Adressen eines Ports aus den Kernel-Tabellen
// (NFR-06): nur 0100007F (Loopback) ist zulässig, nicht Wildcard oder IPv6.
// Zustand 0A = LISTEN. Spalten werden über die Kopfzeile aufgelöst.
function listenersOnPort(port: number): string[] {
  const hexPort = port.toString(16).toUpperCase().padStart(4, "0");
  const found: string[] = [];
  for (const table of ["/proc/net/tcp", "/proc/net/tcp6"]) {
    const lines = readFileSync(table, "utf8").split("\n");
    const header = lines[0].trim().split(/\s+/);
    const localIdx = header.indexOf("local_address");
    const stateIdx = header.indexOf("st");
    expect(
      localIdx,
      `Spalte local_address fehlt in der Kopfzeile von ${table}`
    ).toBeGreaterThanOrEqual(0);
    expect(
      stateIdx,
      `Spalte st fehlt in der Kopfzeile von ${table}`
    ).toBeGreaterThanOrEqual(0);
    for (const line of lines.slice(1)) {
      const cols = line.trim().split(/\s+/);
      if (cols.length <= Math.max(localIdx, stateIdx)) continue;
      const [addr, localPort] = cols[localIdx].split(":");
      if (localPort === hexPort && cols[stateIdx] === "0A") found.push(addr);
    }
  }
  return found;
}

// --- Proto-Vertrag: Form und Drift-Wächter ---------------------------------

describe("Proto-Vertrag (calculator.proto): Form", () => {
  const proto = readSpec("calculator.proto").toString("utf8");

  it("deklariert Paket, Service Calculator und die unäre Operation Calculate", () => {
    expect(proto).toContain("package taschenrechner.calculator.v1;");
    expect(proto).toContain("service Calculator {");
    expect(proto).toContain(
      "rpc Calculate(CalculateRequest) returns (CalculateResponse);"
    );
    // Der Standardport des Backends ist 8151 (ADR-015).
    expect(proto).toContain("Port 8151");
  });

  it("CalculateRequest trägt request_id, operand_a, operand_b und operator", () => {
    expect(proto).toMatch(/string request_id = 1;/);
    expect(proto).toMatch(/int32 operand_a = 2;/);
    expect(proto).toMatch(/int32 operand_b = 3;/);
    expect(proto).toMatch(/string operator = 4;/);
  });

  it("CalculateResponse ist ack-only: nur status, kein Ergebnis/seq/Zeitstempel", () => {
    const start = proto.indexOf("message CalculateResponse {");
    expect(start).toBeGreaterThan(-1);
    const block = proto
      .slice(start, proto.indexOf("}", start))
      .replace(/\/\/.*$/gm, "");
    expect(block).toContain("string status = 1;");
    expect(block).not.toMatch(
      /\b(result|seq|timestamp|request_id|operand_a)\b/
    );
  });
});

// --- Transporttests gegen den echten gRPC-Server --------------------------

describe(
  "gRPC-Vertrag Calculate über echten Transport (TASK-43)",
  { timeout: 20000 },
  () => {
    it("bindet nur an Loopback und gibt den Port beim Schließen frei (NFR-06)", async () => {
      const handle = await startBackendServer({
        db: recordingDb(),
        mqtt: recordingMqtt(),
        now: fixedNow,
      });
      try {
        expect(listenersOnPort(handle.port)).toEqual(["0100007F"]);
      } finally {
        await handle.close();
      }
      expect(listenersOnPort(handle.port)).toEqual([]);
    });

    it.each([
      ["+", 3, 4, 7],
      ["-", 3, 7, -4],
      ["*", 5, 6, 30],
      ["/", 7, 2, 3],
    ])(
      "Operator %s: %i und %i (Erwartung %i) → status accepted ohne Ergebnis",
      async (operator, operandA, operandB, expected) => {
        const db = recordingDb(42);
        const mqtt = recordingMqtt();
        await withBackend({ db, mqtt, now: fixedNow }, async (client) => {
          const { error, response } = await calculate(
            client,
            validRequest({ operandA, operandB, operator })
          );

          expect(error).toBeNull();
          expect(response).toEqual({ status: "accepted" });
          expect(Object.keys(response ?? {})).toEqual(["status"]);
          expect(response).not.toHaveProperty("result");
          expect(response).not.toHaveProperty("seq");
          expect(response).not.toHaveProperty("timestamp");
          expect(response).not.toHaveProperty("requestId");

          // Die Berechnung fand im Backend statt; das Ergebnis geht in
          // DB und MQTT, nie in die gRPC-Antwort (FR-04/06/07/08).
          expect(db.records).toEqual([
            {
              requestId: REQUEST_ID,
              operandA,
              operandB,
              operator,
              result: expected,
              timestamp: TIMESTAMP,
            },
          ]);
          expect(mqtt.messages).toHaveLength(1);
          expect(mqtt.messages[0].topic).toBe("taschenrechner/result");
          expect(mqtt.messages[0].options).toEqual({ qos: 1, retain: false });
          expect(JSON.parse(mqtt.messages[0].payload)).toMatchObject({
            seq: 42,
            requestId: REQUEST_ID,
            operandA,
            operandB,
            operator,
            result: expected,
            timestamp: TIMESTAMP,
          });
        });
      }
    );

    it.each([
      ["operandA = 0", { operandA: 0 }],
      ["operandB = 0", { operandB: 0 }],
      ["operandA = 10000", { operandA: 10000 }],
      ["operandB = 10000", { operandB: 10000 }],
      ["operandA = -1", { operandA: -1 }],
      ["operandB = -1", { operandB: -1 }],
      ["operandA fehlt (proto3-Default 0)", { operandA: undefined }],
      ["operandB fehlt (proto3-Default 0)", { operandB: undefined }],
      ['operator = "%"', { operator: "%" }],
      ["operator leer", { operator: "" }],
      ["operator fehlt", { operator: undefined }],
      ["requestId ungültig", { requestId: "not-a-uuid" }],
      [
        "requestId UUIDv1",
        { requestId: "3f2b8c1e-9d4a-1f6b-8c2e-1a5d7e9f0b3c" },
      ],
      ["requestId fehlt", { requestId: undefined }],
    ])(
      "ungültige Eingabe (%s) → INVALID_ARGUMENT, kein DB-Write, kein Publish",
      async (_label, overrides) => {
        const db = recordingDb();
        const mqtt = recordingMqtt();
        await withBackend({ db, mqtt, now: fixedNow }, async (client) => {
          const { error, response } = await calculate(
            client,
            validRequest(overrides)
          );
          expect(
            response,
            "Der Aufruf muss mit einem gRPC-Fehlerstatus abgelehnt werden"
          ).toBeUndefined();
          expect(error).not.toBeNull();
          expect((error as grpc.ServiceError).code).toBe(
            grpc.status.INVALID_ARGUMENT
          );
          expect(db.insert).not.toHaveBeenCalled();
          expect(mqtt.publish).not.toHaveBeenCalled();
          expect(mqtt.messages).toHaveLength(0);
        });
      }
    );

    // DB-Write-Fehler → INTERNAL ohne Ursache im Detail und ohne Publish
    // prüft soap-endpoint.test.ts über den echten Transport.

    it.todo(
      "Transportfehler/Timeout am Client → UNAVAILABLE/DEADLINE_EXCEEDED (Fehlerabbildung offen, ADR-015)"
    );

    it.todo(
      "Auth: Bearer-JWT als gRPC-Metadaten authorization (ADR-015, offene Entscheidung 3)"
    );

    it.todo("Streaming bleibt unär (ADR-015, offene Entscheidung 2)");
  }
);
