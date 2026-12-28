// TASK-65.2.1: Arithmetik FR-01..FR-05 (Unit, RED).
// Getrieben ueber die vertragliche Dienstschnittstelle calculate(req) mit
// kontrolliert ersetzter DB/MQTT/Zeitquelle (tests/helpers/backend.ts).
// Geprueft werden Ergebnis, Operanden/Operator im Datensatz, Uebereinstimmung
// DB<->MQTT, Schema-Gueltigkeit und exakte Ganzzahligkeit (>=64-Bit, FR-05).
// RED: src/backend/src/service.ts fehlt (TASK-65.2.2).
import { beforeAll, describe, expect, it } from "vitest";
import type { BackendServiceModule, Operator } from "../helpers/contracts.js";
import {
  backendHarness,
  calcRequest,
  loadCreateService,
} from "../helpers/backend.js";
import { validateResultPayload } from "../helpers/result-schema.js";

// [operandA, operandB, operator, erwartetes Ergebnis]
// Randwerte 1..9999 (FR-02), Ganzzahldivision mit Restverwerfung (FR-04),
// negatives Ergebnis (FR-05), Maximum 9999*9999=99980001 (FR-05).
const CASES: [number, number, Operator, number][] = [
  [3, 4, "+", 7],
  [1, 1, "+", 2],
  [9999, 9999, "+", 19998],
  [7, 3, "-", 4],
  [3, 7, "-", -4],
  [1, 9999, "-", -9998],
  [9999, 1, "-", 9998],
  [6, 7, "*", 42],
  [1, 1, "*", 1],
  [9999, 9999, "*", 99980001],
  [7, 2, "/", 3],
  [1, 2, "/", 0],
  [1, 9999, "/", 0],
  [9999, 2, "/", 4999],
  [9999, 1, "/", 9999],
  [9999, 9999, "/", 1],
];

describe("Arithmetik FR-01..FR-05 (Unit, RED)", function () {
  let createService: BackendServiceModule["createCalculatorService"];

  beforeAll(async () => {
    createService = await loadCreateService();
  });

  for (const [a, b, op, expected] of CASES) {
    it(`${a} ${op} ${b} = ${expected}: Ergebnis in DB-Datensatz und MQTT-Payload`, async () => {
      const h = backendHarness();
      const response = await createService(h.deps).calculate(
        calcRequest({ operand_a: a, operand_b: b, operator: op })
      );
      expect(response).toEqual({ status: "accepted" });
      expect(h.records).toHaveLength(1);
      expect(h.payloads).toHaveLength(1);
      expect(h.records[0].result).toBe(expected);
      expect(h.payloads[0].result).toBe(expected);
      expect(h.records[0].operandA).toBe(a);
      expect(h.records[0].operandB).toBe(b);
      expect(h.records[0].operator).toBe(op);
      // Ergebnis ist eine exakte, sichere Ganzzahl (kein Gleitkomma-Fehler).
      expect(Number.isInteger(expected)).toBe(true);
      expect(Number.isSafeInteger(h.payloads[0].result)).toBe(true);
      // Payload schema-gueltig (Ergebnisbereich -9998..99980001).
      expect(validateResultPayload(h.payloads[0])).toEqual([]);
      // Zeitstempel einmal vergeben und identisch in beiden Senken.
      expect(h.nowCalls).toHaveLength(1);
      expect(h.payloads[0].timestamp).toBe(h.records[0].timestamp);
    });
  }

  it("FR-05: 9999*9999=99980001 ist exakt und sicher (>=64-Bit, kein Überlauf)", async () => {
    const h = backendHarness();
    await createService(h.deps).calculate(
      calcRequest({ operand_a: 9999, operand_b: 9999, operator: "*" })
    );
    expect(h.records[0].result).toBe(99980001);
    expect(Number.isSafeInteger(h.records[0].result)).toBe(true);
    expect(h.records[0].result).toBe(9999 * 9999);
  });

  it("FR-04: Ganzzahldivision verwirft den Rest (7/2=3, 9999/2=4999, 1/9999=0)", async () => {
    for (const [a, b, expected] of [
      [7, 2, 3],
      [9999, 2, 4999],
      [1, 9999, 0],
    ] as [number, number, number][]) {
      const h = backendHarness();
      await createService(h.deps).calculate(
        calcRequest({ operand_a: a, operand_b: b, operator: "/" })
      );
      expect(h.records[0].result).toBe(expected);
      expect(Number.isInteger(h.records[0].result)).toBe(true);
    }
  });

  it("Division durch 0 ist ungültige Eingabe (0 ist kein Operand, FR-02) — kein Infinity, kein Insert/Publish", async () => {
    const h = backendHarness();
    await expect(
      createService(h.deps).calculate(
        calcRequest({ operand_a: 7, operand_b: 0, operator: "/" })
      )
    ).rejects.toThrow();
    expect(h.events).toEqual([]);
    expect(h.records).toHaveLength(0);
    expect(h.payloads).toHaveLength(0);
  });
});
