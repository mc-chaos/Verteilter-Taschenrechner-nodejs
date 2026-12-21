// gRPC-Client des Frontends (TASK-45, ADR-015): Der einzige Weg vom Frontend
// zum Backend führt über gRPC mit dem Proto-Vertrag aus
// docs/specs/calculator.proto. Die fachliche Semantik bleibt unverändert: Der
// Aufruf wartet ausschließlich auf die Annahmebestätigung "accepted"; das
// Ergebnis erreicht den Browser weiterhin nur über MQTT (FR-06/FR-08).
//
// Jeder Nicht-OK-Status, Transportfehler oder Timeout lehnt calculate ab;
// app.ts bildet ihn auf 502 BACKEND_UNAVAILABLE ab. Der Standard-Endpunkt ist
// das Backend auf 127.0.0.1:8151 (ADR-015), der Proto-Pfad ist über
// PROTO_PATH bzw. die Option protoPath überschreibbar.

import path from "node:path";
import { fileURLToPath } from "node:url";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";

export interface CalculationRequest {
  requestId: string;
  operandA: number;
  operandB: number;
  operator: string;
}

// Der Aufruf braucht nur calculate; der konkrete gRPC-Client kann zusätzlich
// seine Verbindung schließen.
export interface Calculator {
  calculate(request: CalculationRequest, accessToken?: string): Promise<void>;
}

export interface GrpcCalculator extends Calculator {
  close(): void;
}

// Timeout aus rest.yaml (I-2): 5000 ms. Er begrenzt den Aufruf zusätzlich zur
// gRPC-Deadline.
export const GRPC_TIMEOUT_MS = 5000;

// Lässt eine Promise nach timeoutMs ablehnen, falls sie nicht vorher settled.
// Die innere Promise bleibt behandelt (keine unhandled rejection), egal ob sie
// nach dem Timeout noch auflöst oder ablehnt.
export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Zeitüberschreitung nach ${timeoutMs} ms`));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

const DEFAULT_GRPC_ADDRESS = "127.0.0.1:8151";

export interface CreateGrpcCalculatorOptions {
  protoPath?: string;
  address?: string;
}

interface CalculateResponse {
  status: string;
}

interface CalculatorClient extends grpc.Client {
  Calculate(
    request: CalculationRequest,
    metadata: grpc.Metadata,
    options: grpc.CallOptions,
    callback: (
      error: grpc.ServiceError | null,
      response: CalculateResponse
    ) => void
  ): grpc.ClientUnaryCall;
}

type CalculatorClientCtor = new (
  address: string,
  credentials: grpc.ChannelCredentials
) => CalculatorClient;

interface CalculatorDefinition {
  Calculator: CalculatorClientCtor;
}

// Standard-Vertrag: docs/specs/calculator.proto unterhalb der Projektwurzel,
// wie im Backend. PROTO_PATH überschreibt den Pfad.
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

function defaultAddress(): string {
  const fromEnv = process.env["BACKEND_GRPC_ADDRESS"];
  if (fromEnv !== undefined && fromEnv !== "") {
    return fromEnv;
  }
  return DEFAULT_GRPC_ADDRESS;
}

export async function createGrpcCalculator(
  options: CreateGrpcCalculatorOptions = {}
): Promise<GrpcCalculator> {
  const protoPath = options.protoPath ?? defaultProtoPath();
  const address = options.address ?? defaultAddress();
  const definition = protoLoader.loadSync(protoPath, {
    keepCase: false,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const loaded = grpc.loadPackageDefinition(definition) as unknown as {
    taschenrechner: {
      calculator: { v1: CalculatorDefinition };
    };
  };
  const Calculator = loaded.taschenrechner.calculator.v1.Calculator;
  const client = new Calculator(address, grpc.credentials.createInsecure());

  return {
    calculate(
      request: CalculationRequest,
      accessToken?: string
    ): Promise<void> {
      return new Promise<void>((resolve, reject) => {
        const metadata = new grpc.Metadata();
        if (accessToken !== undefined) {
          metadata.set("authorization", `Bearer ${accessToken}`);
        }
        client.Calculate(
          request,
          metadata,
          { deadline: Date.now() + GRPC_TIMEOUT_MS },
          (error) => {
            if (error !== null) {
              reject(error);
              return;
            }
            resolve();
          }
        );
      });
    },
    close(): void {
      client.close();
    },
  };
}
