// SOAP-Kontrakt I-2 des Frontends: reicht die Berechnungsanfrage an das
// Backend weiter und wartet ausschließlich auf die Annahmebestätigung.
// Die Antwort trägt niemals das Ergebnis (REQUIREMENTS §2.3, R3).
// Jeder SOAP-Fault, Timeout oder Transportfehler wird als Ablehnung der
// Promise sichtbar; app.ts bildet ihn auf 502 BACKEND_UNAVAILABLE ab.

export interface CalculationRequest {
  requestId: string;
  operandA: number;
  operandB: number;
  operator: string;
}

export interface SoapCalculator {
  calculate(request: CalculationRequest): Promise<void>;
}

// SOAP-Client-Timeout aus rest.yaml (I-2): 5000 ms.
export const SOAP_TIMEOUT_MS = 5000;

// Lässt eine Promise nach timeoutMs ablehnen, falls sie nicht vorher
// settled. Die innere Promise bleibt behandelt (keine unhandled rejection),
// egal ob sie nach dem Timeout noch auflöst oder ablehnt.
export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`SOAP-Zeitüberschreitung nach ${timeoutMs} ms`));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}
