// gRPC-Endpoint des Backends über echten Transport (TASK-13 AC 2/3/4,
// ADR-015).
//
// Der Dateiname ist ein Rest aus der SOAP-Zeit; der Inhalt prüft seit
// TASK-46 den gRPC-Server (grpc-server.ts) auf einem ephemeren Loopback-Port.
// Die Umbenennung nach grpc-endpoint.test.ts steht noch aus (Host verweigert
// dem Prover rm/mv). Die Form des Vertrags und die INVALID_ARGUMENT-Fälle
// prüft grpc-contract.test.ts; hier stehen die Eigenschaften, die nur über
// den Draht beobachtbar sind: die Reihenfolge Write → Publish → Ack und die
// Abbildung eines internen Fehlers ohne Preisgabe der Ursache.
import { describe, it, expect, vi } from "vitest";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import type { CalculateHandlerDeps } from "../../../src/backend/src/service";
import { GRPC_PROTO_PATH } from "./grpc-config";
import { validRequest, recordingMqtt, fixedNow } from "./doubles";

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

async function withServer<T>(
  deps: CalculateHandlerDeps,
  run: (client: CalculatorClient) => Promise<T>
): Promise<T> {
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
  try {
    return await run(client);
  } finally {
    client.close();
    await handle.close();
  }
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
  "gRPC-Endpoint über echten Transport (TASK-46, AC 2/3/4)",
  { timeout: 20000 },
  () => {
    it("Reihenfolge über den echten Transport: DB-Write → MQTT-Publish → Ack (AC 3/4)", async () => {
      const events: string[] = [];
      const db = {
        insert: vi.fn(async () => {
          events.push("db:write");
          return { seq: 7 };
        }),
      };
      const mqtt = {
        publish: vi.fn(async () => {
          events.push("mqtt:publish");
        }),
      };

      await withServer({ db, mqtt, now: fixedNow }, async (client) => {
        const { error, response } = await calculate(client, validRequest());
        // Das Ack wird erst nach Empfang der Antwort über den echten
        // Transport protokolliert.
        events.push("grpc:ack");
        expect(error).toBeNull();
        expect(response).toEqual({ status: "accepted" });
        expect(events).toEqual(["db:write", "mqtt:publish", "grpc:ack"]);
      });
    });

    it("DB-Write-Fehler über den Draht: INTERNAL ohne Ursache im Detail und ohne MQTT-Publish (AC 3)", async () => {
      const db = {
        insert: vi.fn(async () => {
          throw new Error("DB nicht erreichbar");
        }),
      };
      const mqtt = recordingMqtt();

      await withServer({ db, mqtt, now: fixedNow }, async (client) => {
        const { error, response } = await calculate(client, validRequest());
        expect(response).toBeUndefined();
        expect(error).not.toBeNull();
        const serviceError = error as grpc.ServiceError;
        // Interner Fehler ist ein Serverfehler (ADR-015, Empfehlung 1).
        expect(serviceError.code).toBe(grpc.status.INTERNAL);
        // Keine internen Details nach außen (security.md).
        expect(serviceError.details).not.toContain("DB nicht erreichbar");
        // Schärfste Prüfung: der interne Fehler löst keinen Publish aus.
        expect(db.insert).toHaveBeenCalledTimes(1);
        expect(mqtt.publish).not.toHaveBeenCalled();
        expect(mqtt.messages).toHaveLength(0);
      });
    });
  }
);
