// TASK-65.1.2: Deterministische, synthetische Testdaten (docs/testing.md).
// Die Werte stammen aus den Beispielen der Vertraege (rest.yaml, mqtt.md);
// sie sind frei erfunden und enthalten keine personenbezogenen Daten.
import type {
  CalculationInput,
  CalculationRecord,
  ResultPayload,
} from "./contracts.js";

export const REQUEST_ID = "3f2b8c1e-9d4a-4f6b-8c2e-1a5d7e9f0b3c";
export const REQUEST_ID_2 = "7c1d9e2f-3a5b-4c7d-9e8f-0a1b2c3d4e5f";
export const REQUEST_ID_3 = "5e8f0a1b-2c3d-4e5f-8a9b-0c1d2e3f4a5b";

export const TIMESTAMP = "2026-11-30T19:40:00.123Z";
export const TIMESTAMP_2 = "2026-11-30T19:39:10.001Z";
export const TIMESTAMP_3 = "2026-11-30T19:38:55.500Z";
export const FIXED_NOW = new Date(TIMESTAMP);

export const RESULT_TOPIC = "taschenrechner/result";

/** Gueltiges Payload: 3 + 4 = 7, seq 42 (Beispiel aus mqtt.md §3). */
export const RESULT_42: ResultPayload = {
  seq: 42,
  requestId: REQUEST_ID,
  operandA: 3,
  operandB: 4,
  operator: "+",
  result: 7,
  timestamp: TIMESTAMP,
};

/** Gueltiges Payload: 7 / 2 = 3 (Ganzzahldivision, FR-04), seq 41. */
export const RESULT_41: ResultPayload = {
  seq: 41,
  requestId: REQUEST_ID_2,
  operandA: 7,
  operandB: 2,
  operator: "/",
  result: 3,
  timestamp: TIMESTAMP_2,
};

/** Gueltiges Payload: 3 - 7 = -4 (negativ, FR-05), seq 40. */
export const RESULT_40: ResultPayload = {
  seq: 40,
  requestId: REQUEST_ID_3,
  operandA: 3,
  operandB: 7,
  operator: "-",
  result: -4,
  timestamp: TIMESTAMP_3,
};

export const CALC_INPUT: CalculationInput = {
  requestId: REQUEST_ID,
  operandA: 3,
  operandB: 4,
  operator: "+",
};

export const CALC_RECORD: CalculationRecord = {
  requestId: REQUEST_ID,
  operandA: 3,
  operandB: 4,
  operator: "+",
  result: 7,
  timestamp: TIMESTAMP,
};

/** DB-Zeile in der provisorischen Spaltenform (database.md §2); pg liefert BIGINT als String. */
export function dbRow(payload: ResultPayload): Record<string, unknown> {
  return {
    seq: String(payload.seq),
    request_id: payload.requestId,
    operand_a: payload.operandA,
    operand_b: payload.operandB,
    operator: payload.operator,
    result: String(payload.result),
    created_at: new Date(payload.timestamp),
  };
}
