// TASK-26 — Rote Tests für die Zuordnung von MQTT-Ergebnissen zum Nutzer.
// Vertrag für die Implementierung (Smith):
//   src/frontend/src/result-ownership.ts exportiert
//     interface UserResultStore {
//       claim(requestId: string, userId: number): void;
//       update(payload: CalculationResult): void;
//       getLatest(userId: number): CalculationResult | null;
//     }
//     createUserResultStore(): UserResultStore
// Das Frontend merkt sich beim Auslösen einer Berechnung, welcher Nutzer
// die requestId besitzt. Ein eintreffendes MQTT-Ergebnis wird nur dem
// Besitzer zugeschlagen; /api/result liefert danach nur dessen letztes
// Ergebnis. Unbekannte requestIds werden ignoriert.
import { describe, expect, it } from "vitest";
import { createUserResultStore } from "../../../src/frontend/src/result-ownership.js";
import { makeResult, OTHER_REQUEST_ID, REQUEST_ID } from "./helpers.js";

describe("createUserResultStore", () => {
  it("liefert ohne Ergebnis null", () => {
    const store = createUserResultStore();
    expect(store.getLatest(1)).toBeNull();
  });

  it("ordnet ein Ergebnis dem Nutzer zu, der die requestId ausgelöst hat", () => {
    const store = createUserResultStore();
    const payload = makeResult(42);
    store.claim(REQUEST_ID, 1);
    store.update(payload);
    expect(store.getLatest(1)).toEqual(payload);
    expect(store.getLatest(2)).toBeNull();
  });

  it("hält Nutzer getrennt: ein fremdes Ergebnis überschreibt nichts", () => {
    const store = createUserResultStore();
    const first = makeResult(42);
    const second = makeResult(43, {
      requestId: OTHER_REQUEST_ID,
      result: 8,
    });
    store.claim(REQUEST_ID, 1);
    store.claim(OTHER_REQUEST_ID, 2);
    store.update(first);
    store.update(second);
    expect(store.getLatest(1)).toEqual(first);
    expect(store.getLatest(2)).toEqual(second);
  });

  it("aktualisiert nur das letzte Ergebnis des Besitzers", () => {
    const store = createUserResultStore();
    store.claim(REQUEST_ID, 1);
    store.update(makeResult(42));
    const newer = makeResult(43, { requestId: OTHER_REQUEST_ID, result: 8 });
    store.claim(OTHER_REQUEST_ID, 1);
    store.update(newer);
    expect(store.getLatest(1)).toEqual(newer);
  });

  it("ignoriert Ergebnisse zu einer unbekannten requestId", () => {
    const store = createUserResultStore();
    store.update(makeResult(42));
    expect(store.getLatest(1)).toBeNull();
    expect(store.getLatest(2)).toBeNull();
  });

  it("bleibt nach einem Nutzerwechsel beim jeweiligen Besitzer", () => {
    const store = createUserResultStore();
    const alice = makeResult(42);
    const bob = makeResult(43, { requestId: OTHER_REQUEST_ID });
    store.claim(REQUEST_ID, 1);
    store.update(alice);
    store.claim(OTHER_REQUEST_ID, 2);
    store.update(bob);
    expect(store.getLatest(1)).toEqual(alice);
    expect(store.getLatest(2)).toEqual(bob);
  });

  // Review-Befund 7: die Ownership-Map darf nicht unbegrenzt wachsen.
  it("entfernt die Zuordnung nach dem Ergebnis", () => {
    const store = createUserResultStore();
    const first = makeResult(42);
    store.claim(REQUEST_ID, 1);
    store.update(first);
    store.update(makeResult(43, { requestId: REQUEST_ID, result: 8 }));
    expect(store.getLatest(1)).toEqual(first);
  });

  it("begrenzt offene Zuordnungen auf maxPending", () => {
    const store = createUserResultStore({ maxPending: 2 });
    store.claim("request-1", 1);
    store.claim("request-2", 1);
    store.claim("request-3", 1);
    store.update(makeResult(1, { requestId: "request-1" }));
    expect(store.getLatest(1)).toBeNull();
    store.update(makeResult(3, { requestId: "request-3" }));
    expect(store.getLatest(1)?.seq).toBe(3);
  });
});
