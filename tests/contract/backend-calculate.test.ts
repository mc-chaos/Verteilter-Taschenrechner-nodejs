// TASK-65.1.2: Backend-Dienstvertrag (database.md I-3, mqtt.md I-5, FR-06).
// Verarbeitet eine Berechnung: genau ein INSERT (seq aus RETURNING), danach
// MQTT-Publish, danach ausschliesslich die Annahmebestaetigung. Publish-
// Fehler darf die Bestaetigung nicht verhindern (AC-8/FR-16); Insert-Fehler
// (auch request_id UNIQUE) bedeutet: kein Publish, keine Bestaetigung.
// RED: src/backend/src/service.ts fehlt (TASK-65.2.2).
import { beforeAll, describe, expect, it } from "vitest";
import type {
  BackendDeps,
  BackendServiceModule,
  CalculationRecord,
  CalculateRequest,
  ResultPayload,
} from "../helpers/contracts.js";
import {
  FIXED_NOW,
  REQUEST_ID,
  RESULT_42,
  TIMESTAMP,
} from "../helpers/fixtures.js";
import { futureImport } from "../helpers/future.js";
import { validateResultPayload } from "../helpers/result-schema.js";

const REQUEST: CalculateRequest = {
  request_id: REQUEST_ID,
  operand_a: 3,
  operand_b: 4,
  operator: "+",
};

interface Harness {
  deps: BackendDeps;
  events: string[];
  records: CalculationRecord[];
  payloads: ResultPayload[];
}

function makeHarness(): Harness {
  const events: string[] = [];
  const records: CalculationRecord[] = [];
  const payloads: ResultPayload[] = [];
  const deps: BackendDeps = {
    insertCalculation: async (record) => {
      events.push("insert");
      records.push(record);
      return { seq: 42 };
    },
    publishResult: async (payload) => {
      events.push("publish");
      payloads.push(payload);
    },
    now: () => FIXED_NOW,
  };
  return { deps, events, records, payloads };
}

describe("Backend-Calculator-Dienst (database.md/mqtt.md, RED)", function () {
  let createService: BackendServiceModule["createCalculatorService"];

  beforeAll(async () => {
    const mod = await futureImport<BackendServiceModule>(
      "src/backend/src/service.ts"
    );
    createService = mod.createCalculatorService;
  });

  it("Antwort ist ausschliesslich { status: accepted } — kein Ergebnis, seq oder Zeitstempel", async () => {
    const h = makeHarness();
    const response = await createService(h.deps).calculate(REQUEST);
    expect(response).toEqual({ status: "accepted" });
    expect(Object.keys(response)).toEqual(["status"]);
  });

  it("Insert traegt requestId unveraendert, Operanden, Operator, Ergebnis und den Zeitstempel aus now()", async () => {
    const h = makeHarness();
    await createService(h.deps).calculate(REQUEST);
    expect(h.records).toEqual([
      {
        requestId: REQUEST_ID,
        operandA: 3,
        operandB: 4,
        operator: "+",
        result: 7,
        timestamp: TIMESTAMP,
      },
    ]);
  });

  it("MQTT-Payload: seq aus RETURNING, Werte identisch zum DB-Datensatz, schema-gueltig", async () => {
    const h = makeHarness();
    await createService(h.deps).calculate(REQUEST);
    expect(h.payloads).toEqual([RESULT_42]);
    expect(validateResultPayload(h.payloads[0])).toEqual([]);
    expect(h.payloads[0].timestamp).toBe(h.records[0].timestamp);
    expect(h.payloads[0].requestId).toBe(REQUEST.request_id);
  });

  it("Reihenfolge: Insert committet, dann Publish, dann Bestaetigung (system-spec §6.2)", async () => {
    const h = makeHarness();
    await createService(h.deps).calculate(REQUEST);
    expect(h.events).toEqual(["insert", "publish"]);
  });

  it("Publish-Fehler ist nicht fatal: Bestaetigung kommt trotzdem (AC-8, FR-16)", async () => {
    const h = makeHarness();
    h.deps.publishResult = async () => {
      throw new Error("broker down");
    };
    const response = await createService(h.deps).calculate(REQUEST);
    expect(response).toEqual({ status: "accepted" });
  });

  it("Insert-Fehler (request_id UNIQUE, 23505): kein Publish, keine Bestaetigung", async () => {
    const h = makeHarness();
    h.deps.insertCalculation = async () => {
      h.events.push("insert");
      throw Object.assign(new Error("duplicate key value"), { code: "23505" });
    };
    await expect(createService(h.deps).calculate(REQUEST)).rejects.toThrow();
    expect(h.payloads).toHaveLength(0);
    expect(h.events).toEqual(["insert"]);
  });

  it("allgemeiner Insert-Fehler: kein Publish, keine Bestaetigung (NFR-07)", async () => {
    const h = makeHarness();
    h.deps.insertCalculation = async () => {
      throw new Error("db down");
    };
    await expect(createService(h.deps).calculate(REQUEST)).rejects.toThrow();
    expect(h.payloads).toHaveLength(0);
  });

  it("Ganzzahldivision: 7/2 liefert Ergebnis 3 im Datensatz und Payload (FR-04)", async () => {
    const h = makeHarness();
    await createService(h.deps).calculate({
      request_id: REQUEST_ID,
      operand_a: 7,
      operand_b: 2,
      operator: "/",
    });
    expect(h.records[0].result).toBe(3);
    expect(h.payloads[0].result).toBe(3);
  });
});
