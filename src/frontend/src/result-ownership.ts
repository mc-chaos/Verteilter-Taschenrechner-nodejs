// Zuordnung von MQTT-Ergebnissen zu Nutzern (TASK-26): Beim Weiterleiten
// einer Berechnung merkt sich das Frontend, welcher Nutzer die requestId
// besitzt. Ein eintreffendes Ergebnis wird nur dem Besitzer zugeschlagen;
// unbekannte requestIds werden ignoriert.
import type { CalculationResult } from "./result-store.js";

export interface UserResultStore {
  claim(requestId: string, userId: number): void;
  update(payload: CalculationResult): void;
  getLatest(userId: number): CalculationResult | null;
}

export function createUserResultStore(): UserResultStore {
  const owners = new Map<string, number>();
  const latest = new Map<number, CalculationResult>();

  return {
    claim(requestId: string, userId: number): void {
      owners.set(requestId, userId);
    },
    update(payload: CalculationResult): void {
      const owner = owners.get(payload.requestId);
      if (owner === undefined) {
        return;
      }
      latest.set(owner, payload);
    },
    getLatest(userId: number): CalculationResult | null {
      return latest.get(userId) ?? null;
    },
  };
}
