// gRPC-Server des Backends (TASK-44, ADR-015): Der einzige Weg vom Frontend
// zum Backend ist gRPC mit dem Proto-Vertrag aus
// docs/specs/calculator.proto. Die fachliche Semantik bleibt in service.ts:
// Validierung → DB-Write → MQTT-Publish → Ack. Die Antwort ist ausschließlich
// die Bestätigung "accepted", niemals das Ergebnis (FR-06/FR-08).
//
// Der Server bindet ausschließlich an Loopback (NFR-06) und bedient den
// Service taschenrechner.calculator.v1.Calculator mit der unären Operation
// Calculate. Fehlerabbildung: ungültige Eingaben (ClientFault) →
// INVALID_ARGUMENT, alles andere (u. a. ServerFault aus dem DB-Write) →
// INTERNAL. UNAVAILABLE/DEADLINE_EXCEEDED bleiben offene Entscheidungen aus
// ADR-015.
//
// Metadaten-Auth (TASK-49, ADR-013/ADR-015 §3): Ist options.auth gesetzt,
// liest der Server das Bearer-JWT aus dem Metadatum "authorization" (Schema
// "Bearer <token>") und prüft es über options.auth.verifyToken. Die daraus
// gewonnene userId fließt als Kontext { userId } in den Handler und damit in
// calculation.user_id. Fehlender Header, falsches Schema oder eine
// abgelehnte Prüfung antworten mit UNAUTHENTICATED, ohne Handler, DB-Write
// oder Publish; interne Fehlerdetails bleiben im Server. Ohne options.auth
// bleibt das Verhalten anonym wie bisher.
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

const AUTH_HEADER = "authorization";
const BEARER_PREFIX = "Bearer ";

const UNAUTHENTICATED: Partial<grpc.StatusObject> = {
  code: grpc.status.UNAUTHENTICATED,
  details: "Nicht authentifiziert",
};

export interface GrpcAuthOptions {
  verifyToken: (token: string) => number;
}

export interface GrpcServerOptions {
  port: number;
  deps: CalculateHandlerDeps;
  protoPath?: string;
  auth?: GrpcAuthOptions;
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

// Liest den ersten Wert des Metadatums "authorization" (String oder Buffer)
// und liefert ihn als String; ohne Eintrag undefined.
function readAuthorizationHeader(metadata: grpc.Metadata): string | undefined {
  const value = metadata.get(AUTH_HEADER)[0];
  if (value === undefined) {
    return undefined;
  }
  return typeof value === "string" ? value : value.toString("utf8");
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
      let context: { userId: number } | undefined;
      if (options.auth !== undefined) {
        const headerValue = readAuthorizationHeader(call.metadata);
        if (
          headerValue === undefined ||
          !headerValue.startsWith(BEARER_PREFIX)
        ) {
          callback(UNAUTHENTICATED);
          return;
        }
        const bearerValue = headerValue.slice(BEARER_PREFIX.length);
        if (bearerValue === "") {
          callback(UNAUTHENTICATED);
          return;
        }
        try {
          context = { userId: options.auth.verifyToken(bearerValue) };
        } catch {
          callback(UNAUTHENTICATED);
          return;
        }
      }
      void handler(call.request, context).then(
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
