// Eingabevalidierung (AC-5, FR-02/03): Schemaverstöße sind Aufruferfehler.
//
// Zwei Ebenen, gleiche Anforderung: Der Verarbeitungskern weist die Anfrage
// mit ClientFault ab (ohne DB-Write, ohne Publish), und der gRPC-Server
// übersetzt das auf dem Draht in INVALID_ARGUMENT (ADR-015). Geprüft wird
// Verhalten an der Schnittstelle, nicht die Fehlerklasse allein: eine
// Ablehnung ohne Write und ohne Publish.
//
// Die Fälle "abc" und 1.5 sind nur auf der Handler-Ebene prüfbar: proto3
// int32 kann sie nicht tragen, sie werden vor dem Server schon typisiert.
import { describe, it, expect } from "vitest";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { createCalculateHandler } from "../../../src/backend/src/service";
import type { CalculateHandlerDeps } from "../../../src/backend/src/service";
import { ClientFault } from "../../../src/backend/src/faults";
import { GRPC_PROTO_PATH } from "./grpc-config";
import { validRequest, recordingDb, recordingMqtt, fixedNow } from "./doubles";

function setup() {
  const db = recordingDb();
  const mqtt = recordingMqtt();
  const handler = createCalculateHandler({ db, mqtt, now: fixedNow });
  return { db, mqtt, handler };
}

describe("Eingabevalidierung → ClientFault (kein Write, kein Publish)", () => {
  it.each([
    ["operandA = 0", { operandA: 0 }],
    ["operandA = 10000", { operandA: 10000 }],
    ["operandA = -1", { operandA: -1 }],
    ["operandA = 1.5", { operandA: 1.5 }],
    ["operandB = 0", { operandB: 0 }],
    ["operandB = 10000", { operandB: 10000 }],
    ['operandB = "abc"', { operandB: "abc" }],
    ['operator = "%"', { operator: "%" }],
    ['operator = ""', { operator: "" }],
    ["operator fehlt", { operator: undefined }],
    ["requestId ungültig", { requestId: "not-a-uuid" }],
    ["requestId UUIDv1", { requestId: "3f2b8c1e-9d4a-1f6b-8c2e-1a5d7e9f0b3c" }],
    [
      "requestId großgeschrieben",
      { requestId: "3F2B8C1E-9D4A-4F6B-8C2E-1A5D7E9F0B3C" },
    ],
    ["requestId fehlt", { requestId: undefined }],
  ])("lehnt %s ab, ohne Write und ohne Publish", async (_label, overrides) => {
    const { db, mqtt, handler } = setup();
    await expect(handler(validRequest(overrides))).rejects.toBeInstanceOf(
      ClientFault
    );
    expect(db.insert).not.toHaveBeenCalled();
    expect(mqtt.publish).not.toHaveBeenCalled();
  });

  it.each([[null], ["text"], [42], [{}], [{ operandA: 3 }]])(
    "lehnt unvollständige Anfrage %j ab",
    async (req) => {
      const { db, mqtt, handler } = setup();
      await expect(handler(req)).rejects.toBeInstanceOf(ClientFault);
      expect(db.insert).not.toHaveBeenCalled();
      expect(mqtt.publish).not.toHaveBeenCalled();
    }
  );

  it("akzeptiert die gültigen Randwerte 1 und 9999", async () => {
    const { handler } = setup();
    await expect(
      handler(validRequest({ operandA: 1, operandB: 9999, operator: "-" }))
    ).resolves.toEqual({ status: "accepted" });
  });
});

// --- Dieselbe Anforderung auf dem Draht: gRPC INVALID_ARGUMENT -------------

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

async function startServer(deps: CalculateHandlerDeps): Promise<{
  client: CalculatorClient;
  close: () => Promise<void>;
}> {
  const mod = (await import("../../../src/backend/src/grpc-server")) as Record<
    string,
    unknown
  >;
  const factory = mod.createGrpcServer as GrpcServerFactory;
  const handle = await factory({
    port: 0,
    deps,
    protoPath: GRPC_PROTO_PATH,
  });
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
    `${handle.host}:${handle.port}`,
    grpc.credentials.createInsecure()
  );
  return {
    client,
    close: async () => {
      client.close();
      await handle.close();
    },
  };
}

function calculate(
  client: CalculatorClient,
  request: Record<string, unknown>
): Promise<{
  error: grpc.ServiceError | null;
  response: Record<string, unknown> | undefined;
}> {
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

describe(
  "Eingabevalidierung über den echten gRPC-Transport → INVALID_ARGUMENT",
  { timeout: 20000 },
  () => {
    it.each([
      ["operandA = 0", { operandA: 0 }],
      ["operandB = 10000", { operandB: 10000 }],
      ['operator = "%"', { operator: "%" }],
      ["requestId ungültig", { requestId: "not-a-uuid" }],
    ])(
      "lehnt %s ab, ohne Write und ohne Publish",
      async (_label, overrides) => {
        const db = recordingDb();
        const mqtt = recordingMqtt();
        const { client, close } = await startServer({
          db,
          mqtt,
          now: fixedNow,
        });
        try {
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
        } finally {
          await close();
        }
      }
    );
  }
);
