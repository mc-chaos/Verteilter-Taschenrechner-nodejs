// TASK-5 — Rote Tests für GET /api/history (rest.yaml I-1, database.md I-4).
// Maximal 10 Einträge, absteigend nach seq; beforeSeq filtert exklusiv;
// ungültiges beforeSeq ergibt 400 INVALID_QUERY; DB-Fehler ergibt 503
// HISTORY_UNAVAILABLE; jeder Aufruf liest frisch (FR-14).
// Die DB ist ein Testdouble (fakeHistory), kein laufender Stack nötig.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import type { Calculator } from "../../../src/frontend/src/grpc-calculator.js";
import type { CalculationResult } from "../../../src/frontend/src/result-store.js";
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

async function boot(rows: CalculationResult[], failure?: Error) {
  const calculator: Calculator = { calculate: vi.fn(async () => {}) };
  const repo = fakeHistory(rows, failure);
  const store = createResultStore();
  const server = await startServer(
    createApp({ calculator, history: repo, store })
  );
  servers.push(server);
  return { server, repo, store };
}

// Zwölf deterministische Datensätze seq 31..42.
function twelveRows(): CalculationResult[] {
  return Array.from({ length: 12 }, (_, i) =>
    makeResult(31 + i, { requestId: OTHER_REQUEST_ID })
  );
}

describe("GET /api/history", () => {
  it("liefert maximal zehn Einträge, absteigend nach seq, und fragt die DB mit limit 10", async () => {
    const { server, repo } = await boot(twelveRows());
    const res = await fetch(`${server.baseUrl}/api/history`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    const expected = Array.from({ length: 10 }, (_, i) =>
      makeResult(42 - i, { requestId: OTHER_REQUEST_ID })
    );
    expect(await res.json()).toEqual({ entries: expected });
    expect(repo.calls.length).toBe(1);
    expect(repo.calls[0]).toEqual({ limit: 10, userId: null });
  });

  it("filtert mit beforeSeq exklusiv: das aktuelle Ergebnis (seq 42) ist nicht enthalten", async () => {
    const { server, repo, store } = await boot(twelveRows());
    store.update(makeResult(42));
    const res = await fetch(`${server.baseUrl}/api/history?beforeSeq=42`);
    expect(res.status).toBe(200);
    const expected = Array.from({ length: 10 }, (_, i) =>
      makeResult(41 - i, { requestId: OTHER_REQUEST_ID })
    );
    const body = await res.json();
    expect(body).toEqual({ entries: expected });
    expect(
      body.entries.some((entry: CalculationResult) => entry.seq === 42)
    ).toBe(false);
    expect(repo.calls[0]).toEqual({ beforeSeq: 42, limit: 10, userId: null });
  });

  it("akzeptiert beforeSeq=0 und liefert dann eine leere Seite", async () => {
    const { server, repo } = await boot(twelveRows());
    const res = await fetch(`${server.baseUrl}/api/history?beforeSeq=0`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ entries: [] });
    expect(repo.calls[0]).toEqual({ beforeSeq: 0, limit: 10, userId: null });
  });

  it("liefert weniger als zehn Einträge vollständig, wenn die DB weniger hält", async () => {
    const rows = [makeResult(5), makeResult(6), makeResult(7)];
    const { server } = await boot(rows);
    const res = await fetch(`${server.baseUrl}/api/history`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      entries: [makeResult(7), makeResult(6), makeResult(5)],
    });
  });

  it.each(["abc", "-1", "1.5"])(
    "lehnt ungültiges beforeSeq=%s mit 400 INVALID_QUERY ab, ohne DB-Kontakt",
    async (value) => {
      const { server, repo } = await boot(twelveRows());
      const res = await fetch(
        `${server.baseUrl}/api/history?beforeSeq=${encodeURIComponent(value)}`
      );
      expect(res.status).toBe(400);
      expect(res.headers.get("content-type")).toMatch(/application\/json/);
      expect(await res.json()).toEqual({
        error: {
          code: "INVALID_QUERY",
          field: "beforeSeq",
          reason: "not_integer",
        },
      });
      expect(repo.calls.length).toBe(0);
    }
  );

  it("liefert bei Datenbankfehler 503 HISTORY_UNAVAILABLE ohne erfundene Einträge", async () => {
    const { server } = await boot(
      twelveRows(),
      new Error("connection terminated")
    );
    const res = await fetch(`${server.baseUrl}/api/history`);
    expect(res.status).toBe(503);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    expect(await res.json()).toEqual({
      error: { code: "HISTORY_UNAVAILABLE" },
    });
  });

  it("liest bei jedem Aufruf frisch aus der DB (FR-14, kein Cache)", async () => {
    const rows = twelveRows();
    const { server, repo } = await boot(rows);
    const first = await fetch(`${server.baseUrl}/api/history`);
    expect((await first.json()).entries[0].seq).toBe(42);
    // Ein neuer Datensatz erscheint sofort im nächsten Abruf.
    rows.push(makeResult(43));
    const second = await fetch(`${server.baseUrl}/api/history`);
    expect((await second.json()).entries[0].seq).toBe(43);
    expect(repo.calls.length).toBe(2);
  });
});
