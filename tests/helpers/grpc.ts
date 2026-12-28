// TASK-65.2.1: gRPC-Client-Harness fuer die Backend-Vertragstests.
// Laedt den Vertrag aus docs/specs/calculator.proto (keepCase, snake_case)
// und startet den kuenftigen Server (src/backend/src/grpc-server.ts) auf
// einem ephemeralen Port. RED, solange das Server-Modul fehlt. Die Typen
// CalculatorClient/CalculateRequest spiegeln den Wire-Vertrag.
import { fileURLToPath } from "node:url";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import type {
  CalculateRequest,
  CalculateResponse,
  CalculatorService,
  GrpcServerHandle,
  GrpcServerModule,
} from "./contracts.js";
import { futureImport } from "./future.js";

const PROTO_PATH = fileURLToPath(
  new URL("../../docs/specs/calculator.proto", import.meta.url)
);

export interface CalculatorClient extends grpc.Client {
  Calculate(
    request: CalculateRequest,
    callback: (
      error: grpc.ServiceError | null,
      response: CalculateResponse
    ) => void
  ): void;
  Calculate(
    request: CalculateRequest,
    metadata: grpc.Metadata,
    callback: (
      error: grpc.ServiceError | null,
      response: CalculateResponse
    ) => void
  ): void;
}

type CalculatorCtor = new (
  address: string,
  credentials: grpc.ChannelCredentials
) => CalculatorClient;

export function loadCalculatorCtor(): CalculatorCtor {
  const definition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const pkg = grpc.loadPackageDefinition(definition) as unknown as {
    taschenrechner: { calculator: { v1: { Calculator: CalculatorCtor } } };
  };
  return pkg.taschenrechner.calculator.v1.Calculator;
}

/** Startet den Backend-gRPC-Server auf Port 0 (ephemeral). */
export async function startBackendGrpc(
  service: CalculatorService
): Promise<GrpcServerHandle> {
  const mod = await futureImport<GrpcServerModule>(
    "src/backend/src/grpc-server.ts"
  );
  return mod.startGrpcServer(service, 0);
}

export function calculateOnce(
  client: CalculatorClient,
  request: CalculateRequest
): Promise<CalculateResponse> {
  return new Promise<CalculateResponse>((resolve, reject) => {
    client.Calculate(request, (error, response) => {
      if (error) {
        reject(error);
      } else {
        resolve(response);
      }
    });
  });
}

/**
 * TASK-65.4.1: Calculate mit Bearer-JWT in den gRPC-Metadaten
 * (authorization: Bearer <token>, ADR-015 Nachtrag zu ADR-013).
 */
export function calculateWithToken(
  client: CalculatorClient,
  request: CalculateRequest,
  token: string
): Promise<CalculateResponse> {
  const metadata = new grpc.Metadata();
  metadata.set("authorization", `Bearer ${token}`);
  return new Promise<CalculateResponse>((resolve, reject) => {
    client.Calculate(request, metadata, (error, response) => {
      if (error) {
        reject(error);
      } else {
        resolve(response);
      }
    });
  });
}
