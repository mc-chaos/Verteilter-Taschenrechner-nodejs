// SOAP-Kontrakt I-2 des Frontends: reicht die Berechnungsanfrage an das
// Backend weiter und wartet ausschließlich auf die Annahmebestätigung.
// Die Antwort trägt niemals das Ergebnis (REQUIREMENTS §2.3, R3).

export interface CalculationRequest {
  requestId: string;
  operandA: number;
  operandB: number;
  operator: string;
}

export interface SoapCalculator {
  calculate(request: CalculationRequest): Promise<void>;
}
