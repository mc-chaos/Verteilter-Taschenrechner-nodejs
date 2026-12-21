// TASK-5 — Rote Tests für GET /api/result (rest.yaml I-1, mqtt.md §5.4).
// 200 mit dem zuletzt gehaltenen Payload, 204 ohne Body wenn der Speicher
// leer ist (Initialzustand, Neustart — FR-15/AC-7).
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import type { ResultStore } from "../../../src/frontend/src/result-store.js";
import type { Calculator } from "../../../src/frontend/src/grpc-calculator.js";
import {
  fakeHistory,
  makeResult,
  OTHER_REQUEST_ID,
  startServer,
  type TestServer,
} from "./helpers.js";

const servers: TestServer[] = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
  vi.restoreAllMocks();
});

async function boot(store: ResultStore = createResultStore()) {
  const calculator: Calculator = { calculate: vi.fn(async () => {}) };
  const server = await startServer(
    createApp({ calculator, history: fakeHistory([]), store })
  );
  servers.push(server);
  return { server, store };
}

describe("GET /api/result", () => {
  it("antwortet 204 ohne Body, wenn der Speicher leer ist", async () => {
    const { server } = await boot();
    const res = await fetch(`${server.baseUrl}/api/result`);
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });

  it("antwortet 200 mit exakt dem zuletzt empfangenen Payload", async () => {
    const { server, store } = await boot();
    const payload = makeResult(42);
    store.update(payload);
    const res = await fetch(`${server.baseUrl}/api/result`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    expect(await res.json()).toEqual(payload);
  });

  it("liefert immer das neueste Ergebnis, wenn mehrere empfangen wurden", async () => {
    const { server, store } = await boot();
    store.update(makeResult(42));
    const newer = makeResult(43, { requestId: OTHER_REQUEST_ID, result: 8 });
    store.update(newer);
    const res = await fetch(`${server.baseUrl}/api/result`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(newer);
  });

  it("antwortet nach einem Neustart wieder 204 ohne Body (flüchtiger Speicher)", async () => {
    const before = await boot();
    before.store.update(makeResult(42));
    const old = await fetch(`${before.server.baseUrl}/api/result`);
    expect(old.status).toBe(200);
    // Neustart: neuer Speicher, neue App-Instanz, kein persistierter Zustand.
    const afterRestart = await boot(createResultStore());
    const res = await fetch(`${afterRestart.server.baseUrl}/api/result`);
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });
});
