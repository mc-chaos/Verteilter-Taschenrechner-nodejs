// TASK-65.3.2: Frontend-Service (rest.yaml I-1, ADR-016/ADR-018).
// Express-App mit den statischen WebUI-Routen, POST /api/calculation,
// GET /api/result und dem Verlaufs-Endpunkt. Ergebnis ausschliesslich ueber
// MQTT -> Polling; die REST-Berechnung-Antwort traegt nie ein Ergebnis
// (FR-06). AUTH_MODE=off: Auth-Routen sind nicht montiert (404).
//
// F1 (Paladin-Review): createFrontendApp trennt den Test-HTTP-Modus
// (listen(0) -> http://localhost:<port>) sauber vom Produktionsmodus.
// Der Produktionsmodus (Express-HTTPS auf Port 8150, ADR-016/ADR-018) ist
// eine eigene Fabrik createFrontendHttpsApp, die denselben Routen-Baum nutzt,
// aber einen TLS-Server startet. Kein Testpfad faellt auf HTTPS zurueck.
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { fileURLToPath } from "node:url";
import express, { type Express } from "express";
import type {
  CalculationInput,
  FrontendApp,
  FrontendDeps,
  Operator,
} from "./types.js";

const PUBLIC_DIR = fileURLToPath(new URL("../public", import.meta.url));

// UUID v4, Kleinbuchstaben (Muster aus rest.yaml CalculationRequest).
const UUID_V4_LOWER =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
// beforeSeq muss eine nicht-negative ganze Zahl sein (rest.yaml:306 + 313).
const NON_NEGATIVE_INTEGER = /^\d+$/;

const OPERATORS: ReadonlySet<string> = new Set(["+", "-", "*", "/"]);

interface ErrorDetail {
  code: string;
  field?: string;
  reason?: string;
}

interface ValidationResult {
  ok: true;
  input: CalculationInput;
}
interface ValidationFailure {
  ok: false;
  error: ErrorDetail;
}

function errorBody(error: ErrorDetail): { error: ErrorDetail } {
  return { error };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidOperand(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 9999
  );
}

function validateCalculation(
  body: unknown
): ValidationResult | ValidationFailure {
  if (!isPlainObject(body)) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "body",
        reason: "malformed_json",
      },
    };
  }

  // additionalProperties: false (rest.yaml CalculationRequest).
  for (const key of Object.keys(body)) {
    if (!["requestId", "operandA", "operandB", "operator"].includes(key)) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_FAILED",
          field: "body",
          reason: "unexpected_property",
        },
      };
    }
  }

  const requestId = body.requestId;
  if (typeof requestId !== "string" || !UUID_V4_LOWER.test(requestId)) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "requestId",
        reason: "not_uuid",
      },
    };
  }

  const operandA = body.operandA;
  if (operandA === undefined) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operandA",
        reason: "missing",
      },
    };
  }
  if (!isValidOperand(operandA)) {
    if (typeof operandA !== "number" || !Number.isInteger(operandA)) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_FAILED",
          field: "operandA",
          reason: "not_integer",
        },
      };
    }
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operandA",
        reason: "out_of_range",
      },
    };
  }

  const operandB = body.operandB;
  if (operandB === undefined) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operandB",
        reason: "missing",
      },
    };
  }
  if (!isValidOperand(operandB)) {
    if (typeof operandB !== "number" || !Number.isInteger(operandB)) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_FAILED",
          field: "operandB",
          reason: "not_integer",
        },
      };
    }
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operandB",
        reason: "out_of_range",
      },
    };
  }

  const operator = body.operator;
  if (operator === undefined) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operator",
        reason: "missing",
      },
    };
  }
  if (typeof operator !== "string" || !OPERATORS.has(operator)) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        field: "operator",
        reason: "unknown_operator",
      },
    };
  }

  return {
    ok: true,
    input: {
      requestId,
      operandA,
      operandB,
      operator: operator as Operator,
    },
  };
}

function buildApp(deps: FrontendDeps): Express {
  const app = express();

  // Roh-Body als Text, damit malformed_json kontrolliert gemeldet wird
  // (statt des Express-Default-Fehlers).
  app.use(express.text({ type: "application/json" }));

  const indexHtml = readFileSync(`${PUBLIC_DIR}/index.html`, "utf8");
  const appJs = readFileSync(`${PUBLIC_DIR}/app.js`, "utf8");
  const styleCss = readFileSync(`${PUBLIC_DIR}/style.css`, "utf8");

  app.get("/", (_req, res) => {
    res.type("html").send(indexHtml);
  });
  app.get("/app.js", (_req, res) => {
    res.type("application/javascript").send(appJs);
  });
  app.get("/style.css", (_req, res) => {
    res.type("css").send(styleCss);
  });

  app.post("/api/calculation", async (req, res) => {
    const raw = typeof req.body === "string" ? req.body : "";
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      res.status(400).json(
        errorBody({
          code: "VALIDATION_FAILED",
          field: "body",
          reason: "malformed_json",
        })
      );
      return;
    }

    const validated = validateCalculation(parsed);
    if (!validated.ok) {
      res.status(400).json(errorBody(validated.error));
      return;
    }

    // baselineSeq wird VOR dem Dispatch erfasst (Devil D-01 case A).
    const baselineSeq = deps.resultStore.lastSeq();
    try {
      await deps.calculate(validated.input);
    } catch {
      res.status(502).json(errorBody({ code: "BACKEND_UNAVAILABLE" }));
      return;
    }
    res.status(202).json({
      status: "accepted",
      requestId: validated.input.requestId,
      baselineSeq,
    });
  });

  app.get("/api/result", (_req, res) => {
    const latest = deps.resultStore.latest();
    if (latest === null) {
      res.status(204).end();
      return;
    }
    res.status(200).json(latest);
  });

  app.get("/api/history", async function (req, res) {
    const raw = req.query.beforeSeq;
    let beforeSeq: number | undefined;
    if (raw !== undefined) {
      if (typeof raw !== "string" || !NON_NEGATIVE_INTEGER.test(raw)) {
        res.status(400).json(
          errorBody({
            code: "INVALID_QUERY",
            field: "beforeSeq",
            reason: "not_integer",
          })
        );
        return;
      }
      beforeSeq = Number(raw);
    }
    try {
      const entries = await deps.readHistory(beforeSeq);
      res.status(200).json({ entries });
    } catch {
      res.status(503).json(errorBody({ code: "HISTORY_UNAVAILABLE" }));
    }
  });

  // AUTH_MODE=off: Auth-Routen sind nicht montiert. Express antwortet 404.
  return app;
}

/** Test-/Entwicklungsmodus: bindet einen HTTP-Server an 127.0.0.1. */
export function createFrontendApp(deps: FrontendDeps): FrontendApp {
  const app = buildApp(deps);
  let server: Server | undefined;

  function listen(port: number): Promise<number> {
    return new Promise<number>((resolve, reject) => {
      const srv = createServer(app);
      server = srv;
      srv.once("error", reject);
      srv.listen(port, "127.0.0.1", () => {
        const address = srv.address();
        resolve(address && typeof address === "object" ? address.port : port);
      });
    });
  }

  return {
    listen,
    close(): Promise<void> {
      return new Promise<void>((resolve) => {
        if (!server) {
          resolve();
          return;
        }
        const srv = server;
        server = undefined;
        srv.close(() => resolve());
        srv.closeAllConnections();
      });
    },
  };
}

export interface FrontendTlsOptions {
  cert: string | Buffer;
  pem: string | Buffer;
}

/**
 * Produktionsmodus (ADR-016/ADR-018): Express-HTTPS. Der Aufrufer uebergibt
 * Zertifikat und privaten Schluessel (im Betrieb aus den TLS-Pfadvariablen
 * gelesen). Nutzt denselben Routen-Baum wie createFrontendApp, startet aber
 * einen TLS-Server — kein HTTP-Testpfad.
 */
export function createFrontendHttpsApp(
  deps: FrontendDeps,
  tls: FrontendTlsOptions
): FrontendApp {
  const app = buildApp(deps);
  const { cert, pem } = tls;
  let server: Server | undefined;

  function listen(port: number): Promise<number> {
    return new Promise<number>((resolve, reject) => {
      const srv = createHttpsServer({ cert, key: pem }, app);
      server = srv;
      srv.once("error", reject);
      srv.listen(port, "127.0.0.1", () => {
        const address = srv.address();
        resolve(address && typeof address === "object" ? address.port : port);
      });
    });
  }

  return {
    listen,
    close(): Promise<void> {
      return new Promise<void>((resolve) => {
        if (!server) {
          resolve();
          return;
        }
        const srv = server;
        server = undefined;
        srv.close(() => resolve());
        srv.closeAllConnections();
      });
    },
  };
}
