// Abonnement-Vertrag I-6 des Frontends (mqtt.md §5): abonniert
// taschenrechner/result mit QoS 1, validiert jeden Payload gegen
// result.schema.json und dedupliziert über seq > lastSeq.

import type { CalculationResult } from "./result-store.js";
import type { ResultStore } from "./result-store.js";
import type { UserResultStore } from "./result-ownership.js";

const RESULT_TOPIC = "taschenrechner/result";

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const RESULT_FIELDS = [
  "seq",
  "requestId",
  "operandA",
  "operandB",
  "operator",
  "result",
  "timestamp",
] as const;

export interface MqttClientLike {
  subscribe(topic: string, opts: { qos: 1 }): void;
  on(
    event: "message",
    listener: (topic: string, payload: Buffer) => void
  ): void;
}

export function startResultSubscriber(
  client: MqttClientLike,
  store: ResultStore,
  userStore?: UserResultStore
): void {
  client.subscribe(RESULT_TOPIC, { qos: 1 });
  client.on("message", (topic: string, payload: Buffer) => {
    if (topic !== RESULT_TOPIC) {
      return;
    }
    const result = parseResult(payload);
    if (result === null) {
      console.log("MQTT-Ergebnis verworfen: ungültiger Payload");
      return;
    }
    if (result.seq > store.getLastSeq()) {
      store.update(result);
      userStore?.update(result);
    }
  });
}

function parseResult(payload: Buffer): CalculationResult | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload.toString("utf8"));
  } catch {
    return null;
  }
  return validateResult(parsed);
}

function validateResult(input: unknown): CalculationResult | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return null;
  }
  const record = input as Record<string, unknown>;

  for (const key of Object.keys(record)) {
    if (!(RESULT_FIELDS as readonly string[]).includes(key)) {
      return null;
    }
  }
  for (const key of RESULT_FIELDS) {
    if (!(key in record)) {
      return null;
    }
  }

  const seq = record.seq;
  if (typeof seq !== "number" || !Number.isInteger(seq) || seq < 1) {
    return null;
  }

  const requestId = record.requestId;
  if (typeof requestId !== "string" || !UUID_V4_PATTERN.test(requestId)) {
    return null;
  }

  const operandA = record.operandA;
  if (
    typeof operandA !== "number" ||
    !Number.isInteger(operandA) ||
    operandA < 1 ||
    operandA > 9999
  ) {
    return null;
  }

  const operandB = record.operandB;
  if (
    typeof operandB !== "number" ||
    !Number.isInteger(operandB) ||
    operandB < 1 ||
    operandB > 9999
  ) {
    return null;
  }

  const operator = record.operator;
  if (typeof operator !== "string") {
    return null;
  }
  if (
    operator !== "+" &&
    operator !== "-" &&
    operator !== "*" &&
    operator !== "/"
  ) {
    return null;
  }

  const result = record.result;
  if (
    typeof result !== "number" ||
    !Number.isInteger(result) ||
    result < -9998 ||
    result > 99980001
  ) {
    return null;
  }

  const timestamp = record.timestamp;
  if (typeof timestamp !== "string" || !TIMESTAMP_PATTERN.test(timestamp)) {
    return null;
  }

  return { seq, requestId, operandA, operandB, operator, result, timestamp };
}
