// TASK-65.2.1: Eingabevalidierung FR-02/FR-03 + requestId (Unit, RED).
// Ungültige Operanden (0, negativ, >9999, nicht-ganzzahlig, nichtnumerisch,
// fehlend), unbekannte/fehlende Operatoren und requestId, die keine UUID v4
// in Kleinbuchstaben ist, werden abgelehnt, BEVOR ein DB-Write oder Publish
// geschieht (AC-3: kein Datenbankeintrag; NFR-07). Positive Kontrollen zeigen,
// dass der Dienst gültige Randwerte annimmt (kein pauschales Ablehnen).
// RED: src/backend/src/service.ts fehlt (TASK-65.2.2).
import { beforeAll, describe, expect, it } from "vitest";
import type {
  BackendServiceModule,
  CalculateRequest,
} from "../helpers/contracts.js";
import {
  backendHarness,
  calcRequest,
  loadCreateService,
  rawRequest,
  requestWithout,
} from "../helpers/backend.js";
import { REQUEST_ID } from "../helpers/fixtures.js";

interface InvalidCase {
  label: string;
  req: CalculateRequest;
}

const INVALID: InvalidCase[] = [
  { label: "operand_a = 0", req: rawRequest({ operand_a: 0 }) },
  { label: "operand_b = 0", req: rawRequest({ operand_b: 0 }) },
  { label: "operand_a negativ", req: rawRequest({ operand_a: -1 }) },
  { label: "operand_b negativ", req: rawRequest({ operand_b: -5 }) },
  { label: "operand_a > 9999", req: rawRequest({ operand_a: 10000 }) },
  { label: "operand_b > 9999", req: rawRequest({ operand_b: 99999 }) },
  { label: "operand_a nicht-ganzzahlig", req: rawRequest({ operand_a: 3.5 }) },
  { label: "operand_b nicht-ganzzahlig", req: rawRequest({ operand_b: 2.5 }) },
  { label: "operand_a NaN", req: rawRequest({ operand_a: NaN }) },
  { label: "operand_b Infinity", req: rawRequest({ operand_b: Infinity }) },
  {
    label: "operand_a nichtnumerisch (String)",
    req: rawRequest({ operand_a: "3" }),
  },
  { label: "operand_b null", req: rawRequest({ operand_b: null }) },
  { label: "operand_a fehlt", req: requestWithout("operand_a") },
  { label: "operand_b fehlt", req: requestWithout("operand_b") },
  { label: "unbekannter Operator %", req: rawRequest({ operator: "%" }) },
  { label: "unbekannter Operator ^", req: rawRequest({ operator: "^" }) },
  { label: "leerer Operator", req: rawRequest({ operator: "" }) },
  {
    label: "unbekannter Operator 'plus'",
    req: rawRequest({ operator: "plus" }),
  },
  { label: "Operator null", req: rawRequest({ operator: null }) },
  { label: "Operator fehlt", req: requestWithout("operator") },
  { label: "requestId leer", req: rawRequest({ request_id: "" }) },
  {
    label: "requestId keine UUID",
    req: rawRequest({ request_id: "not-a-uuid" }),
  },
  {
    label: "requestId Großbuchstaben",
    req: rawRequest({ request_id: REQUEST_ID.toUpperCase() }),
  },
  {
    label: "requestId UUID v1 (nicht v4)",
    req: rawRequest({ request_id: "3f2b8c1e-9d4a-1f6b-8c2e-1a5d7e9f0b3c" }),
  },
  { label: "requestId null", req: rawRequest({ request_id: null }) },
  { label: "requestId fehlt", req: requestWithout("request_id") },
];

describe("Validierung FR-02/FR-03 + requestId (Unit, RED)", function () {
  let createService: BackendServiceModule["createCalculatorService"];

  beforeAll(async () => {
    createService = await loadCreateService();
  });

  for (const { label, req } of INVALID) {
    it(`lehnt ab ohne DB-Write/Publish: ${label}`, async () => {
      const h = backendHarness();
      await expect(createService(h.deps).calculate(req)).rejects.toThrow();
      expect(h.events).toEqual([]);
      expect(h.records).toHaveLength(0);
      expect(h.payloads).toHaveLength(0);
    });
  }

  it("Positive Kontrolle: gültige Randwerte 1 und 9999 werden angenommen (Insert+Publish)", async () => {
    const h = backendHarness();
    const response = await createService(h.deps).calculate(
      calcRequest({ operand_a: 1, operand_b: 9999, operator: "-" })
    );
    expect(response).toEqual({ status: "accepted" });
    expect(h.events).toEqual(["insert", "publish"]);
    expect(h.records[0].result).toBe(-9998);
  });

  it("Positive Kontrolle: Standard 3+4 wird genau einmal persistiert und publiziert", async () => {
    const h = backendHarness();
    await createService(h.deps).calculate(calcRequest());
    expect(h.events).toEqual(["insert", "publish"]);
    expect(h.records).toHaveLength(1);
    expect(h.payloads).toHaveLength(1);
  });
});
