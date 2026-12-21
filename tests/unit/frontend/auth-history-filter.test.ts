// TASK-26 — Rote Tests für die nutzergebundene Historie.
// In session muss GET /api/history ausschließlich Einträge des angemeldeten
// Nutzers liefern. Der Vertrag: die History-Abfrage trägt die user_id des
// Nutzers aus der Session (HistoryQuery.userId), und das Repository filtert
// danach. Der Test doublet das Repository und prüft beides: den Aufruf mit
// user_id und die getrennten Antworten für zwei Nutzer.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../../src/frontend/src/app.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import type { CalculationResult } from "../../../src/frontend/src/result-store.js";
import type { HistoryRepository } from "../../../src/frontend/src/history-repository.js";
import type { SessionStore } from "../../../src/frontend/src/auth-session-store.js";
import { makeResult, startServer, type TestServer } from "./helpers.js";

const servers: TestServer[] = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
  vi.restoreAllMocks();
});

type OwnedResult = CalculationResult & { userId: number };
type Query = { limit: number; beforeSeq?: number; userId?: number };

function ownedRows(): OwnedResult[] {
  return [
    { ...makeResult(11), userId: 1 },
    { ...makeResult(22), userId: 2 },
    { ...makeResult(12), userId: 1 },
  ];
}

async function boot() {
  const calls: Query[] = [];
  const rows = ownedRows();
  const history = {
    async fetchPage(query: Query): Promise<CalculationResult[]> {
      calls.push(query);
      const filtered =
        query.userId === undefined
          ? rows
          : rows.filter((row) => row.userId === query.userId);
      return filtered
        .filter(
          (row) => query.beforeSeq === undefined || row.seq < query.beforeSeq
        )
        .sort((a, b) => b.seq - a.seq)
        .slice(0, query.limit)
        .map((row) => {
          const result: Record<string, unknown> = { ...row };
          delete result.userId;
          return result as unknown as CalculationResult;
        });
    },
  } as unknown as HistoryRepository;

  const sessions: SessionStore = {
    async create() {
      return "token-1";
    },
    async find(sessionValue) {
      if (sessionValue === "session-1") return { userId: 1 };
      if (sessionValue === "session-2") return { userId: 2 };
      return null;
    },
    async delete() {},
  };

  const app = createApp({
    calculator: { calculate: vi.fn(async () => {}) },
    history,
    store: createResultStore(),
    auth: {
      mode: "session",
      users: { findByUsername: vi.fn(async () => null) },
      sessions,
      rateLimiter: {
        check: () => ({ allowed: true }),
        recordFailure: () => {},
        recordSuccess: () => {},
      },
      issuer: "http://frontend.test",
      publicKey: "public-key",
      kid: "kid-1",
    },
  });
  const server = await startServer(app);
  servers.push(server);
  return { baseUrl: server.baseUrl, calls };
}

describe("GET /api/history in session", () => {
  it("fragt mit der user_id der Session ab", async () => {
    const { baseUrl, calls } = await boot();
    await fetch(`${baseUrl}/api/history`, {
      headers: { cookie: "session=session-1" },
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].userId).toBe(1);
  });

  it("liefert nur die Einträge des angemeldeten Nutzers", async () => {
    const { baseUrl } = await boot();
    const res = await fetch(`${baseUrl}/api/history`, {
      headers: { cookie: "session=session-1" },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      entries: [makeResult(12), makeResult(11)],
    });
  });

  it("trennt zwei Nutzer: derselbe Endpunkt liefert je Session andere Einträge", async () => {
    const { baseUrl } = await boot();
    const first = await fetch(`${baseUrl}/api/history`, {
      headers: { cookie: "session=session-1" },
    });
    const second = await fetch(`${baseUrl}/api/history`, {
      headers: { cookie: "session=session-2" },
    });
    expect(await first.json()).toEqual({
      entries: [makeResult(12), makeResult(11)],
    });
    expect(await second.json()).toEqual({ entries: [makeResult(22)] });
  });

  it("reicht beforeSeq zusammen mit der user_id durch", async () => {
    const { baseUrl, calls } = await boot();
    await fetch(`${baseUrl}/api/history?beforeSeq=12`, {
      headers: { cookie: "session=session-1" },
    });
    expect(calls[0]).toMatchObject({ beforeSeq: 12, userId: 1 });
  });
});
