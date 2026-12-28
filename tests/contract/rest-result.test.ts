// TASK-65.1.2: REST-Vertrag GET /api/result (docs/specs/rest.yaml, FR-08/FR-09).
// RED: src/frontend/src/app.ts und src/frontend/src/result-store.ts fehlen.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ResultStore } from "../helpers/contracts.js";
import { RESULT_40, RESULT_41, RESULT_42 } from "../helpers/fixtures.js";
import {
  backendFake,
  createResultStore,
  historyFake,
  startFrontend,
  type RunningFrontend,
} from "../helpers/harness.js";

describe("GET /api/result (rest.yaml)", () => {
  let store: ResultStore;
  let frontend: RunningFrontend;

  beforeEach(async () => {
    store = await createResultStore();
    frontend = await startFrontend({
      calculate: backendFake().calculate,
      readHistory: historyFake([]).readHistory,
      resultStore: store,
      authMode: "off",
    });
  });

  afterEach(async () => {
    if (frontend) {
      await frontend.close();
    }
  });

  it("204 ohne Body, solange seit Prozessstart kein Ergebnis gehalten wird", async () => {
    const res = await fetch(`${frontend.baseUrl}/api/result`);
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });

  it("200: liefert das zuletzt gueltig empfangene MQTT-Payload unveraendert", async () => {
    store.accept(JSON.stringify(RESULT_42));
    const res = await fetch(`${frontend.baseUrl}/api/result`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    expect(await res.json()).toEqual(RESULT_42);
  });

  it("200: neuestes Payload nach seq, ohne requestId-Filter (korrelationsagnostisch)", async () => {
    store.accept(JSON.stringify(RESULT_41));
    store.accept(JSON.stringify(RESULT_42));
    const res = await fetch(`${frontend.baseUrl}/api/result`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(RESULT_42);
  });

  it("200: ein aelteres Payload (seq <= lastSeq) verdraengt das gehaltene nicht", async () => {
    store.accept(JSON.stringify(RESULT_42));
    store.accept(JSON.stringify(RESULT_40));
    const res = await fetch(`${frontend.baseUrl}/api/result`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(RESULT_42);
  });
});
