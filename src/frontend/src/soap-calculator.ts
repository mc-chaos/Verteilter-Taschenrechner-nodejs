// SOAP-Kontrakt I-2 des Frontends: reicht die Berechnungsanfrage an das
// Backend weiter und wartet ausschließlich auf die Annahmebestätigung.
// Die Antwort trägt niemals das Ergebnis (REQUIREMENTS §2.3, R3).
// Jeder SOAP-Fault, Timeout oder Transportfehler wird als Ablehnung der
// Promise sichtbar; app.ts bildet ihn auf 502 BACKEND_UNAVAILABLE ab.

import { BearerSecurity, createClientAsync } from "soap";

export interface CalculationRequest {
  requestId: string;
  operandA: number;
  operandB: number;
  operator: string;
}

export interface SoapCalculator {
  calculate(request: CalculationRequest, accessToken?: string): Promise<void>;
}

// SOAP-Client-Timeout aus rest.yaml (I-2): 5000 ms.
export const SOAP_TIMEOUT_MS = 5000;

export interface CreateSoapCalculatorOptions {
  wsdl: string;
  endpoint: string;
}

// Konkreter SOAP-Client auf einem echten Transport. Die WSDL ist der Vertrag;
// nur der Endpoint wird überschrieben (Testserver statt Backend). Der Aufruf
// wird mit withTimeout auf 5000 ms begrenzt: Fault, Timeout und
// Transportfehler werden als Ablehnung der Promise sichtbar.
export async function createSoapCalculator(
  options: CreateSoapCalculatorOptions
): Promise<SoapCalculator> {
  const client = await createClientAsync(options.wsdl, {}, options.endpoint);
  return {
    async calculate(
      request: CalculationRequest,
      accessToken?: string
    ): Promise<void> {
      if (accessToken !== undefined) {
        client.setSecurity(new BearerSecurity(accessToken));
      }
      await withTimeout(client.CalculateAsync(request), SOAP_TIMEOUT_MS);
    },
  };
}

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
