// gRPC-Server des Backends (TASK-44, ADR-015): ersetzt den SOAP-Transport für
// den Aufruf Frontend → Backend durch gRPC mit dem Proto-Vertrag aus
// docs/specs/calculator.proto. Die fachliche Semantik bleibt in service.ts:
// Validierung → DB-Write → MQTT-Publish → Ack. Die Antwort ist ausschließlich
// die Bestätigung "accepted", niemals das Ergebnis (FR-06/FR-08).
//
// Der Server bindet ausschließlich an Loopback (NFR-06) und bedient den
// Service taschenrechner.calculator.v1.Calculator mit der unären Operation
// Calculate. Fehlerabbildung: ungültige Eingaben (ClientFault) →
// INVALID_ARGUMENT, alles andere (u. a. ServerFault aus dem DB-Write) →
// INTERNAL. Die weiteren Status (UNAVAILABLE, DEADLINE_EXCEEDED, Auth) sind
// offene Entscheidungen aus ADR-015 und werden hier nicht vorweggenommen.
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { ClientFault } from "./faults.js";
import {
  createCalculateHandler,
  type CalculateHandlerDeps,
} from "./service.js";

const HOST = "127.0.0.1";

export interface GrpcServerOptions {
  port: number;
  deps: CalculateHandlerDeps;
  protoPath?: string;
}

export interface GrpcServerHandle {
  host: string;
  port: number;
  close: () => Promise<void>;
}

interface CalculateRequest {
  requestId?: unknown;
  operandA?: unknown;
  operandB?: unknown;
  operator?: unknown;
}

interface CalculateResponse {
  status: string;
}

interface CalculatorServiceDefinition {
  Calculator: grpc.ServiceClientConstructor;
}

// Standard-Vertrag: docs/specs/calculator.proto unterhalb der Projektwurzel.
// PROTO_PATH überschreibt den Pfad (wie in den Tests und in der Umgebung).
function defaultProtoPath(): string {
  const fromEnv = process.env["PROTO_PATH"];
  if (fromEnv !== undefined && fromEnv !== "") {
    return fromEnv;
  }
  return path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "..",
    "docs",
    "specs",
    "calculator.proto"
  );
}

// Ein ClientFault ist ein Eingabefehler des Aufrufers; jeder andere Fehler ist
// ein Serverfehler. Nach außen trägt INTERNAL nur eine allgemeine Meldung, die
// konkrete Ursache bleibt im Server-Log (keine internen Details an den Client).
function toGrpcError(
  error: unknown
): grpc.ServiceError | Partial<grpc.ServiceError> {
  const message = error instanceof Error ? error.message : String(error);
  if (error instanceof ClientFault) {
    return { code: grpc.status.INVALID_ARGUMENT, details: message };
  }
  console.error("gRPC-Serverfehler:", error);
  return { code: grpc.status.INTERNAL, details: "Interner Serverfehler" };
}

export async function createGrpcServer(
  options: GrpcServerOptions
): Promise<GrpcServerHandle> {
  const protoPath = options.protoPath ?? defaultProtoPath();
  const definition = protoLoader.loadSync(protoPath, {
    keepCase: false,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const loaded = grpc.loadPackageDefinition(definition) as unknown as {
    taschenrechner: {
      calculator: { v1: CalculatorServiceDefinition };
    };
  };
  const Calculator = loaded.taschenrechner.calculator.v1.Calculator;

  const handler = createCalculateHandler(options.deps);
  const server = new grpc.Server();
  server.addService(Calculator.service, {
    Calculate: ((
      call: grpc.ServerUnaryCall<CalculateRequest, CalculateResponse>,
      callback: grpc.sendUnaryData<CalculateResponse>
    ): void => {
      void handler(call.request).then(
        (ack) => callback(null, ack),
        (error: unknown) => callback(toGrpcError(error))
      );
    }) satisfies grpc.handleUnaryCall<CalculateRequest, CalculateResponse>,
  });

  const port = await new Promise<number>((resolve, reject) => {
    server.bindAsync(
      `${HOST}:${options.port}`,
      grpc.ServerCredentials.createInsecure(),
      (error, boundPort) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(boundPort);
      }
    );
  });

  return {
    host: HOST,
    port,
    close: () =>
      new Promise<void>((resolve) => {
        server.tryShutdown(() => resolve());
      }),
  };
}
