// TASK-5 — Rote Tests für den Ergebnis-Speicher des Frontends (mqtt.md §5.2).
// Der Speicher ist flüchtig: bei jedem Prozessstart { latest: null, lastSeq: 0 }.
import { describe, expect, it } from "vitest";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import { makeResult, OTHER_REQUEST_ID } from "./helpers.js";

describe("Ergebnis-Speicher (createResultStore)", () => {
  it("startet leer: latest ist null und lastSeq ist 0", () => {
    const store = createResultStore();
    expect(store.getLatest()).toBeNull();
    expect(store.getLastSeq()).toBe(0);
  });

  it("übernimmt einen gültigen Payload und merkt sich dessen seq", () => {
    const store = createResultStore();
    const payload = makeResult(42);
    store.update(payload);
    expect(store.getLatest()).toEqual(payload);
    expect(store.getLastSeq()).toBe(42);
  });

  it("ersetzt den gehaltenen Payload durch einen neueren", () => {
    const store = createResultStore();
    store.update(makeResult(42));
    const newer = makeResult(43, { requestId: OTHER_REQUEST_ID, result: 8 });
    store.update(newer);
    expect(store.getLatest()).toEqual(newer);
    expect(store.getLastSeq()).toBe(43);
  });

  it("ist flüchtig und pro Instanz isoliert: eine neue Instanz startet leer", () => {
    const first = createResultStore();
    first.update(makeResult(42));
    // Simulierter Neustart: neue Instanz, kein gemeinsamer Zustand.
    const afterRestart = createResultStore();
    expect(afterRestart.getLatest()).toBeNull();
    expect(afterRestart.getLastSeq()).toBe(0);
  });
});
