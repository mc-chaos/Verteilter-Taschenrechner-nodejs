// TASK-65.3.2: Volatiler Ergebnis-Store (mqtt.md §5.2/§5.3, FR-15).
// Initialzustand { latest: null, lastSeq: 0 }; Validierung gegen
// result.schema.json; Dedup mit seq > lastSeq (Luecken erlaubt, Duplikate
// nie); korrelationsagnostisch (neuestes gueltiges Payload nach seq).
// Ein neuer Store modelliert den Neustart: nichts wird persistiert.
import type { ResultPayload, ResultStore } from "./types.js";

// UUID v4, Kleinbuchstaben (Muster aus rest.yaml CalculationRequest).
const UUID_V4_LOWER =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
// ISO 8601 / RFC 3339, UTC, Millisekunden, Z (result.schema.json).
const ISO_MS_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const OPERATORS: ReadonlySet<string> = new Set(["+", "-", "*", "/"]);

const REQUIRED_FIELDS = [
  "seq",
  "requestId",
  "operandA",
  "operandB",
  "operator",
  "result",
  "timestamp",
] as const;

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

/** Validierung gegen result.schema.json (nur die genutzten 2020-12-Keywords). */
function isValidResultPayload(value: unknown): value is ResultPayload {
  if (!isPlainObject(value)) {
    return false;
  }
  // additionalProperties: false + required: genau die sieben Felder.
  const keys = Object.keys(value);
  if (keys.length !== REQUIRED_FIELDS.length) {
    return false;
  }
  for (const field of REQUIRED_FIELDS) {
    if (!(field in value)) {
      return false;
    }
  }
  const seq = value.seq;
  if (typeof seq !== "number" || !Number.isInteger(seq) || seq < 1) {
    return false;
  }
  const requestId = value.requestId;
  if (typeof requestId !== "string" || !UUID_V4_LOWER.test(requestId)) {
    return false;
  }
  if (!isValidOperand(value.operandA) || !isValidOperand(value.operandB)) {
    return false;
  }
  const operator = value.operator;
  if (typeof operator !== "string" || !OPERATORS.has(operator)) {
    return false;
  }
  const result = value.result;
  if (
    typeof result !== "number" ||
    !Number.isInteger(result) ||
    result < -9998 ||
    result > 99980001
  ) {
    return false;
  }
  const timestamp = value.timestamp;
  if (
    typeof timestamp !== "string" ||
    !ISO_MS_UTC.test(timestamp) ||
    Number.isNaN(Date.parse(timestamp))
  ) {
    return false;
  }
  return true;
}

export function createResultStore(): ResultStore {
  let latestPayload: ResultPayload | null = null;
  let seq = 0;

  return {
    accept(raw: string): boolean {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return false;
      }
      if (!isValidResultPayload(parsed)) {
        return false;
      }
      if (parsed.seq <= seq) {
        return false;
      }
      latestPayload = parsed;
      seq = parsed.seq;
      return true;
    },
    latest(): ResultPayload | null {
      return latestPayload;
    },
    lastSeq(): number {
      return seq;
    },
  };
}
