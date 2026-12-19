// MQTT-Publish (AC-4, mqtt.md §2/§3/§4, result.schema.json): Topic, QoS, retain,
// schema-konformer Payload, seq aus dem DB-Insert, identischer Zeitstempel,
// Broker-Ausfall nicht fatal (AC-8). DB und Broker sind Testdoubles.
import { describe, it, expect, vi } from "vitest";
import { createCalculateHandler } from "../../../src/backend/src/service";
import {
  validRequest,
  recordingDb,
  recordingMqtt,
  fixedNow,
  REQUEST_ID,
  TIMESTAMP,
} from "./doubles";
import { readSpec } from "./spec-source";

const schema = JSON.parse(readSpec("result.schema.json").toString("utf8"));
const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ISO_MS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

async function publishOnce(overrides: Record<string, unknown> = {}, seq = 42) {
  const db = recordingDb(seq);
  const mqtt = recordingMqtt();
  const handler = createCalculateHandler({ db, mqtt, now: fixedNow });
  await handler(validRequest(overrides));
  expect(mqtt.messages).toHaveLength(1);
  return { db, mqtt, msg: mqtt.messages[0] };
}

describe("MQTT-Publish (I-5)", () => {
  it("publiziert auf Topic taschenrechner/result mit QoS 1 und retain=false", async () => {
    const { msg } = await publishOnce();
    expect(msg.topic).toBe("taschenrechner/result");
    expect(msg.options.qos).toBe(1);
    expect(msg.options.retain).toBe(false);
  });

  it("Payload ist JSON und erfüllt result.schema.json (alle Pflichtfelder, keine zusätzlichen)", async () => {
    const { msg } = await publishOnce(
      { operandA: 3, operandB: 4, operator: "+" },
      42
    );
    const payload = JSON.parse(msg.payload);

    expect(payload).toEqual({
      seq: 42,
      requestId: REQUEST_ID,
      operandA: 3,
      operandB: 4,
      operator: "+",
      result: 7,
      timestamp: TIMESTAMP,
    });

    // Pflichtfelder exakt gemäß Schema; additionalProperties:false verbietet weitere.
    expect(schema.additionalProperties).toBe(false);
    expect(Object.keys(payload).sort()).toEqual([...schema.required].sort());

    // Wertebereiche und Formate gemäß Schema.
    expect(payload.seq).toBeGreaterThanOrEqual(schema.properties.seq.minimum);
    expect(payload.operandA).toBeGreaterThanOrEqual(
      schema.properties.operandA.minimum
    );
    expect(payload.operandA).toBeLessThanOrEqual(
      schema.properties.operandA.maximum
    );
    expect(payload.operandB).toBeGreaterThanOrEqual(
      schema.properties.operandB.minimum
    );
    expect(payload.operandB).toBeLessThanOrEqual(
      schema.properties.operandB.maximum
    );
    expect(payload.result).toBeGreaterThanOrEqual(
      schema.properties.result.minimum
    );
    expect(payload.result).toBeLessThanOrEqual(
      schema.properties.result.maximum
    );
    expect(schema.properties.operator.enum).toContain(payload.operator);
    expect(payload.requestId).toMatch(UUID_V4);
    expect(payload.timestamp).toMatch(ISO_MS);
  });

  it("seq stammt aus dem DB-Insert (RETURNING seq), nicht aus einem Prozesszähler", async () => {
    const { msg } = await publishOnce({}, 1234);
    expect(JSON.parse(msg.payload).seq).toBe(1234);
  });

  it("requestId unverändert und Zeitstempel identisch in DB-Record und Payload", async () => {
    const { db, msg } = await publishOnce();
    const payload = JSON.parse(msg.payload);
    expect(db.records).toHaveLength(1);
    expect(db.records[0].requestId).toBe(REQUEST_ID);
    expect(payload.requestId).toBe(REQUEST_ID);
    expect(db.records[0].timestamp).toBe(TIMESTAMP);
    expect(payload.timestamp).toBe(TIMESTAMP);
    expect(payload.timestamp).toBe(db.records[0].timestamp);
  });

  it("Payload trägt das berechnete Ergebnis (Ganzzahldivision 7/2 = 3)", async () => {
    const { msg } = await publishOnce({
      operandA: 7,
      operandB: 2,
      operator: "/",
    });
    expect(JSON.parse(msg.payload).result).toBe(3);
  });

  it("Broker-Ausfall ist nicht fatal: DB-Write bleibt, Ack wird trotzdem gesendet (AC-8)", async () => {
    const db = recordingDb(42);
    const mqtt = {
      publish: vi.fn(async () => {
        throw new Error("Broker nicht erreichbar");
      }),
    };
    const handler = createCalculateHandler({ db, mqtt, now: fixedNow });

    await expect(handler(validRequest())).resolves.toEqual({
      status: "accepted",
    });
    expect(db.records).toHaveLength(1);
  });
});
