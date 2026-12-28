// TASK-65.2.1: Harness fuer die Backend-Unit-Tests (Arithmetik/Validierung).
// Der Dienst berechnet das Ergebnis selbst und validiert die Eingabe
// (FR-01..FR-05, FR-02/FR-03); die Tests treiben ihn ueber die vertragliche
// Schnittstelle createCalculatorService(deps).calculate(req) und ersetzen
// DB/MQTT/Zeitquelle kontrolliert (docs/testing.md). Es werden keine separaten
// Arithmetik-/Validierungs-Module verlangt: die beobachtbare Schnittstelle ist
// der Dienst (tests/helpers/README.md). RED, solange service.ts fehlt.
import type {
  BackendDeps,
  BackendServiceModule,
  CalculationRecord,
  CalculateRequest,
  ResultPayload,
} from "./contracts.js";
import { FIXED_NOW, REQUEST_ID } from "./fixtures.js";
import { futureImport } from "./future.js";

export interface BackendHarness {
  deps: BackendDeps;
  /** Reihenfolge der Seiteneffekte: "insert", "publish". */
  events: string[];
  records: CalculationRecord[];
  payloads: ResultPayload[];
  /** Jeder Aufruf von now() wird protokolliert (Zeitstempel einmal vergeben). */
  nowCalls: Date[];
}

/** Dienst-Abhaengigkeiten als Fake: seq 42, Publish erfolgreich, feste Zeit. */
export function backendHarness(): BackendHarness {
  const events: string[] = [];
  const records: CalculationRecord[] = [];
  const payloads: ResultPayload[] = [];
  const nowCalls: Date[] = [];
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
    now: () => {
      nowCalls.push(FIXED_NOW);
      return FIXED_NOW;
    },
  };
  return { deps, events, records, payloads, nowCalls };
}

export async function loadCreateService(): Promise<
  BackendServiceModule["createCalculatorService"]
> {
  const mod = await futureImport<BackendServiceModule>(
    "src/backend/src/service.ts"
  );
  return mod.createCalculatorService;
}

/** Gueltiger Standard-Request (3 + 4); Overrides fuer Randwerte. */
export function calcRequest(
  overrides: Partial<CalculateRequest> = {}
): CalculateRequest {
  return {
    request_id: REQUEST_ID,
    operand_a: 3,
    operand_b: 4,
    operator: "+",
    ...overrides,
  };
}

/**
 * Request mit bewusst vertragswidrigen Feldern (Typ/Range/UUID). Die Typen
 * aus contracts.ts beschreiben den gueltigen Vertrag; ungueltige Eingaben
 * werden als rohes Objekt gebaut und castsicher uebergeben, damit der Test
 * die Ablehnung pruefen kann, ohne den Vertragstyp aufzuweichen.
 */
export function rawRequest(fields: Record<string, unknown>): CalculateRequest {
  return {
    request_id: REQUEST_ID,
    operand_a: 3,
    operand_b: 4,
    operator: "+",
    ...fields,
  } as unknown as CalculateRequest;
}

/** Gueltiger Request, dem ein Pflichtfeld fehlt (Schluessel entfernt). */
export function requestWithout(key: string): CalculateRequest {
  const base: Record<string, unknown> = {
    request_id: REQUEST_ID,
    operand_a: 3,
    operand_b: 4,
    operator: "+",
  };
  delete base[key];
  return base as unknown as CalculateRequest;
}
