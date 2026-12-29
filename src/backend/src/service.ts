// TASK-65.2.2: Backend-Calculator-Dienst (database.md I-3, mqtt.md I-5).
// Verarbeitet eine Berechnung: Validierung (FR-02/FR-03, AC-3, NFR-07),
// Arithmetik (FR-01..FR-05), dann genau ein INSERT, danach MQTT-Publish,
// danach ausschliesslich die Annahmebestaetigung { status: "accepted" }.
// Kein synchroner Ergebnisweg: die Antwort traegt nie ein Ergebnis (FR-06).
import type {
  BackendDeps,
  CalculationRecord,
  CalculateRequest,
  CalculateResponse,
  CalculatorService,
  Operator,
  ResultPayload,
} from "./types.js";

const OPERATORS: ReadonlySet<string> = new Set(["+", "-", "*", "/"]);

// UUID v4, Kleinbuchstaben (Muster aus rest.yaml CalculationRequest).
const UUID_V4_LOWER =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Ungueltige Eingabe: Client-Fehler, wird zu gRPC INVALID_ARGUMENT. */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

function isValidOperand(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 9999
  );
}

function validate(req: CalculateRequest): void {
  if (
    typeof req.request_id !== "string" ||
    !UUID_V4_LOWER.test(req.request_id)
  ) {
    throw new ValidationError("request_id is not a UUID v4 in lowercase");
  }
  if (!isValidOperand(req.operand_a)) {
    throw new ValidationError("operand_a is outside the range 1..9999");
  }
  if (!isValidOperand(req.operand_b)) {
    throw new ValidationError("operand_b is outside the range 1..9999");
  }
  if (typeof req.operator !== "string" || !OPERATORS.has(req.operator)) {
    throw new ValidationError(`unknown operator '${String(req.operator)}'`);
  }
}

// FR-01..FR-05: +, -, *, /; Ganzzahldivision verwirft den Rest (FR-04);
// >=64-Bit-Kapazitaet ist durch JS-Zahlen (exakt bis 2^53) gegeben (FR-05).
function compute(a: number, b: number, op: Operator): number {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return Math.trunc(a / b);
  }
}

export function createCalculatorService(deps: BackendDeps): CalculatorService {
  return {
    async calculate(
      req: CalculateRequest,
      context?: { userId: number }
    ): Promise<CalculateResponse> {
      validate(req);

      const result = compute(
        req.operand_a,
        req.operand_b,
        req.operator as Operator
      );
      // Zeitquelle genau einmal je Berechnung (identisch in beiden Senken).
      const timestamp = deps.now().toISOString();

      const record: CalculationRecord = {
        requestId: req.request_id,
        operandA: req.operand_a,
        operandB: req.operand_b,
        operator: req.operator as Operator,
        result,
        timestamp,
      };
      if (context?.userId !== undefined) {
        record.userId = context.userId;
      }

      const { seq } = await deps.insertCalculation(record);

      const payload: ResultPayload = {
        seq,
        requestId: record.requestId,
        operandA: record.operandA,
        operandB: record.operandB,
        operator: record.operator,
        result: record.result,
        timestamp: record.timestamp,
      };

      // Publish-Fehler ist nicht fatal (AC-8/FR-16): der Datensatz bleibt
      // committet, die Bestaetigung wird trotzdem gesendet.
      try {
        await deps.publishResult(payload);
      } catch (error) {
        // Publish-Fehler ist nicht fatal (AC-8/FR-16), wird aber geloggt
        // (mqtt.md §4.3: "logged to stdout, not fatal").
        console.error("MQTT publish failed", error);
      }

      return { status: "accepted" };
    },
  };
}
