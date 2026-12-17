// SOAP-Endpoint (TASK-13): verdrahtet die Vertrags-WSDL mit dem
// Verarbeitungskern aus service.ts über die Library `soap` 1.14.2 (ADR-005).
// Der Server bindet ausschließlich an Loopback (NFR-06) und beantwortet die
// Operation Calculate unter /soap/calculator mit einer Ack-only-Antwort, die
// niemals ein Ergebnis trägt (R3, §2.3).
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { IncomingMessage } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listen } from "soap";
import type { IServices, ISoapFault11 } from "soap";
import { ClientFault } from "./faults.js";
import { verifyJwt } from "./auth-verify.js";
import {
  createCalculateHandler,
  type CalculateHandlerDeps,
} from "./service.js";

const HOST = "127.0.0.1";
const ENDPOINT_PATH = "/soap/calculator";
const SERVICE_NAME = "CalculatorService";
const PORT_NAME = "CalculatorPort";
const WSDL_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "wsdl",
  "calculator.wsdl"
);

export interface SoapEndpointHandle {
  url: string;
  host: string;
  port: number;
  close: () => Promise<void>;
}

export interface SoapServerOptions {
  port: number;
  deps: CalculateHandlerDeps;
  auth?: BackendAuthOptions;
}

export interface BackendAuthOptions {
  publicKey: import("node:crypto").KeyObject | string;
  issuer: string;
  audience: string;
  clockToleranceSeconds?: number;
  kid?: string;
  maxLifetimeSeconds?: number;
}

interface AuthedRequest extends IncomingMessage {
  userId?: number;
}

// Der sub-Claim ist eine positive Nutzer-ID. Number() allein würde "1e3",
// " 42 " und "0" akzeptieren; deshalb strikt Ziffern und > 0.
export function parseUserId(sub: unknown): number {
  if (typeof sub !== "string" || !/^\d+$/.test(sub)) {
    throw new Error("sub ist keine Nutzer-ID");
  }
  const userId = Number(sub);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error("sub ist keine Nutzer-ID");
  }
  return userId;
}

// node-soap liefert die Operanden als Strings. Ein parseInt würde 1.5 zu 1
// trunkieren und einen ungültigen Operanden als gültig durchgehen lassen.
// Number() coerct, und die Ganzzahligkeit prüft anschließend der Handler.
function coerceOperands(
  request: Record<string, unknown>
): Record<string, unknown> {
  return {
    requestId: request.requestId,
    operandA: Number(request.operandA),
    operandB: Number(request.operandB),
    operator: request.operator,
  };
}

interface FaultError extends Error {
  Fault: ISoapFault11;
}

// ClientFault → soap:Client, jeder andere Fehler (u. a. ServerFault) →
// soap:Server. Das Fault-Objekt im SOAP-1.1-Stil (faultcode/faultstring)
// lässt node-soap einen echten SOAP-1.1-Fault auf dem Draht erzeugen.
function toFaultError(error: unknown): FaultError {
  const faultCode =
    error instanceof ClientFault ? "soap:Client" : "soap:Server";
  const message = error instanceof Error ? error.message : String(error);
  return Object.assign(new Error(message), {
    Fault: { faultcode: faultCode, faultstring: message },
  });
}

export function createSoapServer(
  options: SoapServerOptions
): Promise<SoapEndpointHandle> {
  const { port, deps, auth } = options;
  const wsdl = readFileSync(WSDL_PATH, "utf8");
  const handler = createCalculateHandler(deps);
  const httpServer = createServer();

  const services: IServices = {
    [SERVICE_NAME]: {
      [PORT_NAME]: {
        Calculate: async (
          request: Record<string, unknown>,
          _callback?: unknown,
          _headers?: unknown,
          req?: IncomingMessage
        ) => {
          const userId = (req as AuthedRequest | undefined)?.userId;
          try {
            return await handler(
              coerceOperands(request),
              userId === undefined ? undefined : { userId }
            );
          } catch (error) {
            throw toFaultError(error);
          }
        },
      },
    },
  };

  return new Promise<SoapEndpointHandle>((resolve, reject) => {
    const onReady = (error: unknown) => {
      if (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      httpServer.listen(port, HOST, () => {
        const address = httpServer.address();
        const actualPort =
          typeof address === "object" && address !== null ? address.port : port;
        resolve({
          url: `http://${HOST}:${actualPort}${ENDPOINT_PATH}`,
          host: HOST,
          port: actualPort,
          close: () =>
            new Promise<void>((res, rej) => {
              httpServer.closeAllConnections();
              httpServer.close((err) => (err ? rej(err) : res()));
            }),
        });
      });
    };

    const soapServer = listen(
      httpServer,
      ENDPOINT_PATH,
      services,
      wsdl,
      onReady
    );

    // AUTH_MODE=session: Der SOAP-Pfad verlangt ein gültiges Bearer-Token.
    // authorizeConnection läuft vor dem SOAP-Handler; bei Ablehnung antwortet
    // der Endpoint mit HTTP 401 statt eines SOAP-Faults.
    if (auth !== undefined) {
      soapServer.authorizeConnection = (req, res) => {
        const header = req.headers.authorization;
        const token =
          typeof header === "string" && header.startsWith("Bearer ")
            ? header.slice("Bearer ".length)
            : undefined;
        try {
          const claims = verifyJwt(token, {
            publicKey: auth.publicKey,
            issuer: auth.issuer,
            audience: auth.audience,
            ...(auth.clockToleranceSeconds === undefined
              ? {}
              : { clockToleranceSeconds: auth.clockToleranceSeconds }),
            ...(auth.kid === undefined ? {} : { kid: auth.kid }),
            ...(auth.maxLifetimeSeconds === undefined
              ? {}
              : { maxLifetimeSeconds: auth.maxLifetimeSeconds }),
          });
          const userId = parseUserId(claims.sub);
          (req as AuthedRequest).userId = userId;
          return true;
        } catch {
          if (res !== undefined) {
            res.statusCode = 401;
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify({ error: { code: "UNAUTHORIZED" } }));
          }
          return false;
        }
      };
    }
  });
}

// Produktiver Einstiegspunkt (TASK-7, Schritt 1): startet die Verdrahtung nur,
// wenn dieses Modul direkt ausgeführt wird (npx tsx src/backend/src/index.ts).
// Beim Import aus Tests bleibt die Fabrik createSoapServer unverändert.
const isMainModule =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) ===
    path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  import("./bootstrap.js").then(({ bootstrap }) =>
    bootstrap().catch((error: unknown) => {
      console.error("Backend-Start fehlgeschlagen:", error);
      process.exit(1);
    })
  );
}
