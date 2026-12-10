// REST-Vertrag I-1 des Frontends (rest.yaml): POST /api/calculation,
// GET /api/result und GET /api/history. Der Kern validiert vor dem
// Backend-Kontakt und bildet Fehler byte-genau auf das ErrorBody-Schema ab.

import path from "node:path";
import express from "express";
import type { ErrorRequestHandler } from "express";
import type { ResultStore } from "./result-store.js";
import type { HistoryRepository } from "./history-repository.js";
import { SOAP_TIMEOUT_MS, withTimeout } from "./soap-calculator.js";
import type { CalculationRequest, SoapCalculator } from "./soap-calculator.js";

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const HISTORY_PATH = "/api/history";

const CALCULATION_FIELDS = new Set([
  "requestId",
  "operandA",
  "operandB",
  "operator",
]);

interface AppDependencies {
  soap: SoapCalculator;
  history: HistoryRepository;
  store: ResultStore;
  publicDir?: string;
}

type ValidationResult =
  | { ok: true; request: CalculationRequest }
  | { ok: false; field: string; reason: string };

export function createApp({
  soap,
  history,
  store,
  publicDir,
}: AppDependencies) {
  const app = express();
  app.use(express.json());

  app.post("/api/calculation", async (req, res) => {
    const validation = validateCalculationRequest(req.body);
    if (!validation.ok) {
      res.status(400).json({
        error: {
          code: "VALIDATION_FAILED",
          field: validation.field,
          reason: validation.reason,
        },
      });
      return;
    }

    const baselineSeq = store.getLastSeq();
    try {
      await withTimeout(soap.calculate(validation.request), SOAP_TIMEOUT_MS);
    } catch {
      res.status(502).json({ error: { code: "BACKEND_UNAVAILABLE" } });
      return;
    }

    res.status(202).json({
      status: "accepted",
      requestId: validation.request.requestId,
      baselineSeq,
    });
  });

  app.get("/api/result", (_req, res) => {
    const latest = store.getLatest();
    if (latest === null) {
      res.status(204).end();
      return;
    }
    res.status(200).json(latest);
  });

  app.get(HISTORY_PATH, async (req, res) => {
    const beforeSeqRaw = req.query.beforeSeq;
    if (beforeSeqRaw !== undefined) {
      const beforeSeq = parseBeforeSeq(beforeSeqRaw);
      if (beforeSeq === null) {
        res.status(400).json({
          error: {
            code: "INVALID_QUERY",
            field: "beforeSeq",
            reason: "not_integer",
          },
        });
        return;
      }
      try {
        const entries = await history.fetchPage({ beforeSeq, limit: 10 });
        res.status(200).json({ entries });
      } catch {
        res.status(503).json({ error: { code: "HISTORY_UNAVAILABLE" } });
      }
      return;
    }

    try {
      const entries = await history.fetchPage({ limit: 10 });
      res.status(200).json({ entries });
    } catch {
      res.status(503).json({ error: { code: "HISTORY_UNAVAILABLE" } });
    }
  });

  // Statische WebUI-Routen aus rest.yaml 87–123: GET / (text/html),
  // GET /app.js (application/javascript), GET /style.css (text/css).
  // Express liefert .js per Default als text/javascript; der Vertrag verlangt
  // application/javascript, deshalb wird der Content-Type hier überschrieben.
  // publicDir ist konfigurierbar, damit die Tests ihr Fixture injizieren
  // können und TASK-9 die echten Assets nachliefert.
  if (publicDir !== undefined) {
    app.use(
      express.static(path.resolve(publicDir), {
        setHeaders(res, filePath) {
          if (filePath.endsWith(".js")) {
            res.setHeader("Content-Type", "application/javascript");
          }
        },
      })
    );
  }

  const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
    if (
      err !== null &&
      typeof err === "object" &&
      "type" in err &&
      err.type === "entity.parse.failed"
    ) {
      res.status(400).json({
        error: {
          code: "VALIDATION_FAILED",
          field: "body",
          reason: "malformed_json",
        },
      });
      return;
    }
    next(err);
  };
  app.use(errorHandler);

  return app;
}

function validateCalculationRequest(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, field: "body", reason: "malformed_json" };
  }
  const record = body as Record<string, unknown>;

  for (const key of Object.keys(record)) {
    if (!CALCULATION_FIELDS.has(key)) {
      return { ok: false, field: "body", reason: "unexpected_property" };
    }
  }

  const requestId = record.requestId;
  if (typeof requestId !== "string" || !UUID_V4_PATTERN.test(requestId)) {
    return { ok: false, field: "requestId", reason: "not_uuid" };
  }

  const operandA = record.operandA;
  if (operandA === undefined || operandA === "") {
    return { ok: false, field: "operandA", reason: "missing" };
  }
  if (typeof operandA !== "number" || !Number.isInteger(operandA)) {
    return { ok: false, field: "operandA", reason: "not_integer" };
  }
  if (operandA < 1 || operandA > 9999) {
    return { ok: false, field: "operandA", reason: "out_of_range" };
  }

  const operandB = record.operandB;
  if (operandB === undefined || operandB === "") {
    return { ok: false, field: "operandB", reason: "missing" };
  }
  if (typeof operandB !== "number" || !Number.isInteger(operandB)) {
    return { ok: false, field: "operandB", reason: "not_integer" };
  }
  if (operandB < 1 || operandB > 9999) {
    return { ok: false, field: "operandB", reason: "out_of_range" };
  }

  const operator = record.operator;
  if (operator === undefined || operator === "") {
    return { ok: false, field: "operator", reason: "missing" };
  }
  if (typeof operator !== "string") {
    return { ok: false, field: "operator", reason: "unknown_operator" };
  }
  if (
    operator !== "+" &&
    operator !== "-" &&
    operator !== "*" &&
    operator !== "/"
  ) {
    return { ok: false, field: "operator", reason: "unknown_operator" };
  }

  return { ok: true, request: { requestId, operandA, operandB, operator } };
}

function parseBeforeSeq(value: unknown): number | null {
  if (typeof value !== "string") {
    return null;
  }
  if (!/^\d+$/.test(value)) {
    return null;
  }
  return Number(value);
}
