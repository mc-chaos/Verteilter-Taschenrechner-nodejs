// TASK-65.1.2: Vertrag result.schema.json (docs/specs/result.schema.json).
// Ebene 1 (gruen, sichert den Vertrag): Struktur-Pins der Schema-Datei und
// Gegenproben des schema-getriebenen Test-Validierers — der Validierer muss
// known-invalid ablehnen, sonst waeren alle Schema-Assertions wertlos.
// Ebene 2 (RED): Die Implementierung muss eingehende Payloads gegen den
// Vertrag validieren (mqtt.md §5.3); geprueft am Ergebnis-Store.
import { describe, expect, it } from "vitest";
import { RESULT_42, TIMESTAMP } from "../helpers/fixtures.js";
import { createResultStore } from "../helpers/harness.js";
import {
  loadResultSchema,
  validateResultPayload,
} from "../helpers/result-schema.js";

describe("result.schema.json: Vertrags-Pins", function () {
  const schema = loadResultSchema();

  it("Dialekt 2020-12, $id und Titel wie im Vertrag", function () {
    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(schema.$id).toBe("urn:taschenrechner:result:v1");
    expect(schema.title).toBe("CalculationResult");
  });

  it("alle sieben Felder sind Pflicht, zusaetzliche Eigenschaften verboten", function () {
    expect(schema.required).toEqual([
      "seq",
      "requestId",
      "operandA",
      "operandB",
      "operator",
      "result",
      "timestamp",
    ]);
    expect(schema.additionalProperties).toBe(false);
  });

  it("Wertebereiche: seq >= 1, Operanden 1..9999, Ergebnis -9998..99980001", function () {
    const props = schema.properties ?? {};
    expect(props.seq.minimum).toBe(1);
    expect(props.operandA.minimum).toBe(1);
    expect(props.operandA.maximum).toBe(9999);
    expect(props.operandB.minimum).toBe(1);
    expect(props.operandB.maximum).toBe(9999);
    expect(props.result.minimum).toBe(-9998);
    expect(props.result.maximum).toBe(99980001);
  });

  it("Operator-Enum und Formate (UUID v4, ISO-UTC mit Millisekunden)", function () {
    const props = schema.properties ?? {};
    expect(props.operator.enum).toEqual(["+", "-", "*", "/"]);
    expect(props.requestId.format).toBe("uuid");
    expect(props.timestamp.format).toBe("date-time");
  });
});

describe("Test-Validierer: Gegenproben gegen den Vertrag", function () {
  it("akzeptiert das gueltige Referenz-Payload", function () {
    expect(validateResultPayload(RESULT_42)).toEqual([]);
  });

  const missingFields = [
    "seq",
    "requestId",
    "operandA",
    "operandB",
    "operator",
    "result",
    "timestamp",
  ];

  it.each(missingFields)("lehnt Payload ohne Pflichtfeld %s ab", (field) => {
    const payload: Record<string, unknown> = { ...RESULT_42 };
    delete payload[field];
    expect(validateResultPayload(payload).length).toBeGreaterThan(0);
  });

  const invalidCases: [string, unknown][] = [
    ["zusaetzliche Eigenschaft", { ...RESULT_42, extra: 1 }],
    ["seq 0", { ...RESULT_42, seq: 0 }],
    ["seq Dezimalzahl", { ...RESULT_42, seq: 1.5 }],
    ["operandA 0", { ...RESULT_42, operandA: 0 }],
    ["operandA 10000", { ...RESULT_42, operandA: 10000 }],
    ["operandB 0", { ...RESULT_42, operandB: 0 }],
    ["operandA als String", { ...RESULT_42, operandA: "3" }],
    ["unbekannter Operator", { ...RESULT_42, operator: "%" }],
    ["Ergebnis ueber Maximum", { ...RESULT_42, result: 99980002 }],
    ["Ergebnis unter Minimum", { ...RESULT_42, result: -9999 }],
    [
      "requestId Grossbuchstaben",
      { ...RESULT_42, requestId: RESULT_42.requestId.toUpperCase() },
    ],
    [
      "requestId UUID v1",
      { ...RESULT_42, requestId: "3f2b8c1e-9d4a-1f6b-8c2e-1a5d7e9f0b3c" },
    ],
    ["requestId kein UUID", { ...RESULT_42, requestId: "not-a-uuid" }],
    [
      "Zeitstempel ohne Millisekunden",
      { ...RESULT_42, timestamp: "2026-11-30T19:40:00Z" },
    ],
    [
      "Zeitstempel ohne Z",
      { ...RESULT_42, timestamp: "2026-11-30T19:40:00.123" },
    ],
    [
      "Zeitstempel mit Offset",
      { ...RESULT_42, timestamp: "2026-11-30T20:40:00.123+01:00" },
    ],
    ["kein Objekt", [RESULT_42]],
    ["null", null],
  ];

  it.each(invalidCases)("lehnt ab: %s", (_name, payload) => {
    expect(validateResultPayload(payload).length).toBeGreaterThan(0);
  });

  it("Grenzwerte sind gueltig: 1/9999=0 und 9999*9999=99980001", function () {
    expect(
      validateResultPayload({
        ...RESULT_42,
        operandA: 1,
        operandB: 9999,
        operator: "/",
        result: 0,
      })
    ).toEqual([]);
    expect(
      validateResultPayload({
        ...RESULT_42,
        operandA: 9999,
        operandB: 9999,
        operator: "*",
        result: 99980001,
      })
    ).toEqual([]);
    expect(
      validateResultPayload({
        ...RESULT_42,
        operandA: 1,
        operandB: 9999,
        operator: "-",
        result: -9998,
        timestamp: TIMESTAMP,
      })
    ).toEqual([]);
  });
});

describe("Implementierung validiert Payloads gegen result.schema.json (RED)", function () {
  function without(field: string): Record<string, unknown> {
    const payload: Record<string, unknown> = { ...RESULT_42 };
    delete payload[field];
    return payload;
  }

  it("gueltiges Payload wird angenommen", async () => {
    const store = await createResultStore();
    expect(store.accept(JSON.stringify(RESULT_42))).toBe(true);
    expect(store.latest()).toEqual(RESULT_42);
  });

  const invalidPayloads: [string, Record<string, unknown>][] = [
    ["Pflichtfeld result fehlt", without("result")],
    ["zusaetzliche Eigenschaft", { ...RESULT_42, extra: 1 }],
    ["seq 0", { ...RESULT_42, seq: 0 }],
    ["operandA ausserhalb 1..9999", { ...RESULT_42, operandA: 0 }],
    ["unbekannter Operator", { ...RESULT_42, operator: "%" }],
    ["Ergebnis ausserhalb des Bereichs", { ...RESULT_42, result: 99980002 }],
    ["requestId keine UUID v4", { ...RESULT_42, requestId: "not-a-uuid" }],
    [
      "Zeitstempel ohne Millisekunden",
      { ...RESULT_42, timestamp: "2026-11-30T19:40:00Z" },
    ],
  ];

  it.each(invalidPayloads)(
    "ungueltiges Payload wird verworfen: %s",
    async (_name, payload) => {
      const store = await createResultStore();
      expect(store.accept(JSON.stringify(payload))).toBe(false);
      expect(store.latest()).toBeNull();
      expect(store.lastSeq()).toBe(0);
    }
  );

  it("unparsbares JSON wird verworfen", async () => {
    const store = await createResultStore();
    expect(store.accept("{kein json")).toBe(false);
    expect(store.latest()).toBeNull();
  });
});
