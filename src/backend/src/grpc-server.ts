// TASK-65.2.2: gRPC-Server fuer docs/specs/calculator.proto (ADR-015).
// Unaer /taschenrechner.calculator.v1.Calculator/Calculate; Antwort nur
// status. Bindet ausschliesslich an 127.0.0.1 (NFR-06); Port 0 = ephemeral.
// Dienstfehler werden als gRPC-Status != OK gemeldet: Validierungsfehler als
// INVALID_ARGUMENT (Client-Fehler), interne Fehler (DB-Schreibfehler inkl.
// UNIQUE 23505, sonstige) als INTERNAL (Server-Fehler, ADR-015).
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { fileURLToPath } from "node:url";
import { verifyBearerToken, type TokenVerifierOptions } from "./auth-verify.js";
import { ValidationError } from "./service.js";
import type {
  CalculateRequest,
  CalculateResponse,
  CalculatorService,
} from "./types.js";

const PROTO_PATH = fileURLToPath(
  new URL("../../../docs/specs/calculator.proto", import.meta.url)
);

export interface GrpcServerHandle {
  port: number;
  close(): Promise<void>;
}

export interface GrpcServerOptions {
  /** Gesetzt = AUTH_MODE=session: Calculate braucht ein gueltiges Bearer-JWT. */
  auth?: TokenVerifierOptions;
}

function toGrpcError(error: unknown): grpc.ServiceError {
  const code =
    error instanceof ValidationError
      ? grpc.status.INVALID_ARGUMENT
      : grpc.status.INTERNAL;
  const message = error instanceof Error ? error.message : "internal error";
  return {
    code,
    message,
    details: message,
    name: error instanceof Error ? error.name : "Error",
  } as grpc.ServiceError;
}

function toUnauthenticated(): grpc.ServiceError {
  const message = "unauthenticated";
  return {
    code: grpc.status.UNAUTHENTICATED,
    message,
    details: message,
    name: "Error",
  } as grpc.ServiceError;
}

export function startGrpcServer(
  service: CalculatorService,
  port: number,
  options?: GrpcServerOptions
): Promise<GrpcServerHandle> {
  const definition = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const pkg = grpc.loadPackageDefinition(definition) as unknown as {
    taschenrechner: {
      calculator: {
        v1: {
          Calculator: grpc.ServiceClientConstructor & {
            service: grpc.ServiceDefinition<grpc.UntypedServiceImplementation>;
          };
        };
      };
    };
  };

  const server = new grpc.Server();
  const auth = options?.auth;

  const implementation: grpc.UntypedServiceImplementation = {
    Calculate: async (
      call: grpc.ServerUnaryCall<CalculateRequest, CalculateResponse>,
      callback: grpc.sendUnaryData<CalculateResponse>
    ) => {
      let userId: number | undefined;
      if (auth) {
        const raw = call.metadata.get("authorization");
        const authorization = raw.length > 0 ? String(raw[0]) : undefined;
        try {
          const claims = await verifyBearerToken(authorization, auth);
          userId = claims.userId;
        } catch {
          callback(toUnauthenticated());
          return;
        }
      }
      try {
        const response = await service.calculate(
          call.request,
          userId !== undefined ? { userId } : undefined
        );
        callback(null, response);
      } catch (error) {
        callback(toGrpcError(error));
      }
    },
  };

  server.addService(
    pkg.taschenrechner.calculator.v1.Calculator.service,
    implementation
  );

  return new Promise<GrpcServerHandle>((resolve, reject) => {
    server.bindAsync(
      `127.0.0.1:${port}`,
      grpc.ServerCredentials.createInsecure(),
      (error, boundPort) => {
        if (error) {
          reject(error);
          return;
        }
        resolve({
          port: boundPort,
          close: () =>
            new Promise<void>((resolveClose) => {
              server.tryShutdown(() => resolveClose());
            }),
        });
      }
    );
  });
}
