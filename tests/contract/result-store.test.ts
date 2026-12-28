// TASK-65.1.2: Volatiler Ergebnis-Store (docs/specs/mqtt.md §5.2/§5.3, FR-15).
// Initialzustand { latest: null, lastSeq: 0 } bei jedem Prozessstart;
// Deduplikation mit seq > lastSeq; Luecken erlaubt, Duplikate nie; der Store
// ist korrelationsagnostisch (neuestes gueltiges Payload nach seq).
// Ein neuer Store modelliert den Neustart: nichts wird persistiert.
// RED: src/frontend/src/result-store.ts fehlt (TASK-65.3.2).
import { describe, expect, it } from "vitest";
import { RESULT_40, RESULT_41, RESULT_42 } from "../helpers/fixtures.js";
import { createResultStore } from "../helpers/harness.js";

describe("Volatiler Ergebnis-Store (mqtt.md I-6, RED)", function () {
  it("Initialzustand: latest null, lastSeq 0", async () => {
    const store = await createResultStore();
    expect(store.latest()).toBeNull();
    expect(store.lastSeq()).toBe(0);
  });

  it("gueltiges Payload mit seq > lastSeq wird gespeichert", async () => {
    const store = await createResultStore();
    expect(store.accept(JSON.stringify(RESULT_42))).toBe(true);
    expect(store.latest()).toEqual(RESULT_42);
    expect(store.lastSeq()).toBe(42);
  });

  it("Duplikat (seq == lastSeq) wird verworfen (QoS 1)", async () => {
    const store = await createResultStore();
    store.accept(JSON.stringify(RESULT_42));
    expect(store.accept(JSON.stringify(RESULT_42))).toBe(false);
    expect(store.latest()).toEqual(RESULT_42);
    expect(store.lastSeq()).toBe(42);
  });

  it("aelteres Payload (seq < lastSeq) wird verworfen (Out-of-Order)", async () => {
    const store = await createResultStore();
    store.accept(JSON.stringify(RESULT_42));
    expect(store.accept(JSON.stringify(RESULT_40))).toBe(false);
    expect(store.latest()).toEqual(RESULT_42);
    expect(store.lastSeq()).toBe(42);
  });

  it("Luecken sind erlaubt: seq 50 nach 42 wird gespeichert", async () => {
    const store = await createResultStore();
    store.accept(JSON.stringify(RESULT_42));
    const gap = { ...RESULT_41, seq: 50 };
    expect(store.accept(JSON.stringify(gap))).toBe(true);
    expect(store.latest()).toEqual(gap);
    expect(store.lastSeq()).toBe(50);
  });

  it("neuestes Payload nach seq, auch bei anderer requestId (kein Korrelationsfilter)", async () => {
    const store = await createResultStore();
    store.accept(JSON.stringify(RESULT_41));
    store.accept(JSON.stringify(RESULT_42));
    expect(store.latest()).toEqual(RESULT_42);
  });

  it("ungueltiges Payload wird verworfen und aendert lastSeq nicht", async () => {
    const store = await createResultStore();
    const invalid = { ...RESULT_42, operator: "%" };
    expect(store.accept(JSON.stringify(invalid))).toBe(false);
    expect(store.latest()).toBeNull();
    expect(store.lastSeq()).toBe(0);
  });

  it("Neustart: ein neuer Store ist leer, nichts wird persistiert (FR-15/AC-7)", async () => {
    const first = await createResultStore();
    first.accept(JSON.stringify(RESULT_42));
    const restarted = await createResultStore();
    expect(restarted.latest()).toBeNull();
    expect(restarted.lastSeq()).toBe(0);
  });
});
