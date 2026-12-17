// Zuordnung von MQTT-Ergebnissen zu Nutzern (TASK-26): Beim Weiterleiten
// einer Berechnung merkt sich das Frontend, welcher Nutzer die requestId
// besitzt. Ein eintreffendes Ergebnis wird nur dem Besitzer zugeschlagen;
// unbekannte requestIds werden ignoriert. Nach der Zuordnung wird der
// Eintrag entfernt, und die Zahl offener Zuordnungen ist begrenzt, damit die
// Map unter Last nicht unbegrenzt wächst.
import type { CalculationResult } from "./result-store.js";

export interface UserResultStore {
  claim(requestId: string, userId: number): void;
  update(payload: CalculationResult): void;
  getLatest(userId: number): CalculationResult | null;
}

export interface UserResultStoreOptions {
  maxPending?: number;
}

const DEFAULT_MAX_PENDING = 1000;

export function createUserResultStore(
  options: UserResultStoreOptions = {}
): UserResultStore {
  const maxPending = options.maxPending ?? DEFAULT_MAX_PENDING;
  const owners = new Map<string, number>();
  const latest = new Map<number, CalculationResult>();

  return {
    claim(requestId: string, userId: number): void {
      owners.set(requestId, userId);
      while (owners.size > maxPending) {
        const oldest = owners.keys().next().value;
        if (oldest === undefined) {
          break;
        }
        owners.delete(oldest);
      }
    },
    update(payload: CalculationResult): void {
      const owner = owners.get(payload.requestId);
      if (owner === undefined) {
        return;
      }
      owners.delete(payload.requestId);
      latest.set(owner, payload);
    },
    getLatest(userId: number): CalculationResult | null {
      return latest.get(userId) ?? null;
    },
  };
}
