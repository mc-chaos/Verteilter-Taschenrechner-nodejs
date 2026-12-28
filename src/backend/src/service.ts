// Verarbeitungskern des Backends (FR-06/07/08): validiert die
// Berechnungsanfrage, berechnet das Ergebnis, schreibt den Datensatz in die DB
// und veröffentlicht das Ergebnis über MQTT. Die Antwort ist ausschließlich
// eine Bestätigung; sie trägt nie ein Ergebnis (R3, §2.3). Reihenfolge
// zwingend: Validierung → DB-Write → MQTT-Publish → Ack (system-spec §6.2).
import { calculate } from "./calculator.js";
import { ClientFault, ServerFault } from "./faults.js";

const TOPIC = "taschenrechner/result";
const OPERATORS = new Set(["+", "-", "*", "/"]);
const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export interface CalculationRecord {
  requestId: string;
  operandA: number;
  operandB: number;
  operator: string;
  result: number;
  timestamp: string;
  userId?: number;
}

export interface CalculateContext {
  userId?: number;
}

export interface DbWriter {
  insert(record: CalculationRecord): Promise<{ seq: number }>;
}

export interface MqttPublisher {
  publish(
    topic: string,
    payload: string,
    options: { qos: 0 | 1 | 2; retain: boolean }
  ): Promise<void>;
}

export interface CalculateHandlerDeps {
  db: DbWriter;
  mqtt: MqttPublisher;
  now: () => Date;
}

interface ValidatedRequest {
  requestId: string;
  operandA: number;
  operandB: number;
  operator: string;
}

function isOperand(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 9999
  );
}

function validate(request: unknown): ValidatedRequest {
  if (
    typeof request !== "object" ||
    request === null ||
    Array.isArray(request)
  ) {
    throw new ClientFault("Ungültige Anfrage");
  }

  const { requestId, operandA, operandB, operator } = request as Record<
    string,
    unknown
  >;

  if (typeof requestId !== "string" || !UUID_V4.test(requestId)) {
    throw new ClientFault("Ungültige requestId");
  }
  if (!isOperand(operandA)) {
    throw new ClientFault("Ungültiger operandA");
  }
  if (!isOperand(operandB)) {
    throw new ClientFault("Ungültiger operandB");
  }
  if (typeof operator !== "string" || !OPERATORS.has(operator)) {
    throw new ClientFault("Ungültiger operator");
  }

  return { requestId, operandA, operandB, operator };
}

export function createCalculateHandler(
  deps: CalculateHandlerDeps
): (
  request: unknown,
  context?: CalculateContext
) => Promise<{ status: "accepted" }> {
  const { db, mqtt, now } = deps;

  return async (request: unknown, context?: CalculateContext) => {
    const valid = validate(request);

    const result = calculate(valid.operandA, valid.operandB, valid.operator);
    const timestamp = now().toISOString();

    const record: CalculationRecord = {
      requestId: valid.requestId,
      operandA: valid.operandA,
      operandB: valid.operandB,
      operator: valid.operator,
      result,
      timestamp,
      ...(context?.userId === undefined ? {} : { userId: context.userId }),
    };

    let seq: number;
    try {
      const inserted = await db.insert(record);
      seq = inserted.seq;
    } catch {
      throw new ServerFault("Datenbank-Write fehlgeschlagen");
    }

    // Der MQTT-Payload folgt exakt result.schema.json
    // (additionalProperties: false): nur seq, requestId, operandA, operandB,
    // operator, result und timestamp. userId gehört ausschließlich in den
    // DB-Record (calculation.user_id, ADR-013); ein zusätzliches Feld ließe
    // den Frontend-Subscriber das Ergebnis verwerfen.
    const payload = JSON.stringify({
      seq,
      requestId: record.requestId,
      operandA: record.operandA,
      operandB: record.operandB,
      operator: record.operator,
      result: record.result,
      timestamp: record.timestamp,
    });
    try {
      await mqtt.publish(TOPIC, payload, { qos: 1, retain: false });
    } catch {
      // Broker-Ausfall ist nicht fatal (AC-8): der DB-Record bleibt
      // bestehen, das Ack wird trotzdem gesendet.
      console.log("MQTT-Publish fehlgeschlagen; Ergebnis bleibt persistiert.");
    }

    return { status: "accepted" };
  };
}
