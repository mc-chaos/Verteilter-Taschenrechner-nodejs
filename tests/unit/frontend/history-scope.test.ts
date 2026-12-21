// TASK-30 (Review-Befund 12) — Rote Tests für die Sichtbarkeits-Semantik der
// Historie zwischen den Auth-Modi. Entscheidung des Projekt-Leiters:
//
//   off     : GET /api/history liefert NUR anonyme Zeilen (user_id IS NULL).
//   session : GET /api/history liefert NUR die Zeilen des angemeldeten Nutzers.
//
// Der Test verdrahtet die echte App mit dem echten Repository und einem
// pg-Double, das die erzeugte SQL treu ausführt (inkl. user_id-Maske). Geprüft
// wird das Verhalten am REST-Endpunkt, nicht die konkrete Query-Form: Ob die
// Maske in app.ts oder im Repository entsteht, ist gleichgültig, solange die
// SQL die richtige Menge liefert. Kein echter Stack nötig.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../../src/frontend/src/app.js";
import { createHistoryRepository } from "../../../src/frontend/src/history-repository.js";
import { createResultStore } from "../../../src/frontend/src/result-store.js";
import type { SessionStore } from "../../../src/frontend/src/auth-session-store.js";
import {
  makeResult,
  OTHER_REQUEST_ID,
  startServer,
  type TestServer,
} from "./helpers.js";

const servers: TestServer[] = [];

afterEach(async function () {
  await Promise.all(
    servers.splice(0).map(function (server) {
      return server.close();
    })
  );
  vi.restoreAllMocks();
});

// Physische calculation-Zeile inkl. Besitz. user_id ist nullable
// (database.md §2): NULL = anonyme Rechnung aus dem Off-Modus.
interface ScopedRow {
  seq: number;
  user_id: number | null;
}

function scopedRow(seq: number, userId: number | null): ScopedRow {
  return { seq, user_id: userId };
}

interface PgRow {
  seq: string;
  request_id: string;
  operand_a: number;
  operand_b: number;
  operator: string;
  result: string;
  created_at: Date;
}

function toPgRow(row: ScopedRow): PgRow {
  return {
    seq: String(row.seq),
    request_id: OTHER_REQUEST_ID,
    operand_a: 3,
    operand_b: 4,
    operator: "+",
    result: "7",
    created_at: new Date("2026-11-30T19:40:00.123Z"),
  };
}

// Führt die Verlaufs-SQL gegen die In-Memory-Tabelle aus. Die SQL-Klauseln
// werden interpretiert, nicht die Testtabelle vorab gefiltert: Fehlt die
// user_id-Maske im Produktcode, sieht der Test auch die fremden Zeilen.
function createScopedPg(table: ScopedRow[]) {
  return {
    async query(text: string, values: unknown[] = []) {
      const lower = text.replace(/\s+/g, " ").trim().toLowerCase();
      let rows = table.map(function (row) {
        return { ...row };
      });

      const userEq = lower.match(/user_id\s*=\s*\$(\d+)/);
      if (userEq) {
        const bound = values[Number(userEq[1]) - 1];
        // SQL-Gleichheit: NULL = NULL ist unbekannt, matcht also nichts.
        rows = rows.filter(function (row) {
          return row.user_id !== null && row.user_id === bound;
        });
      }
      if (/user_id\s+is\s+null/.test(lower)) {
        rows = rows.filter(function (row) {
          return row.user_id === null;
        });
      }

      const seqLess = lower.match(/seq\s*<\s*\$(\d+)/);
      if (seqLess) {
        const bound = Number(values[Number(seqLess[1]) - 1]);
        rows = rows.filter(function (row) {
          return row.seq < bound;
        });
      }

      if (/order\s+by\s+seq\s+desc/.test(lower)) {
        rows.sort(function (a, b) {
          return b.seq - a.seq;
        });
      }
      const limitParam = lower.match(/limit\s+\$(\d+)/);
      const limitLiteral = lower.match(/limit\s+(\d+)/);
      let limit: number | undefined;
      if (limitParam) {
        limit = Number(values[Number(limitParam[1]) - 1]);
      } else if (limitLiteral) {
        limit = Number(limitLiteral[1]);
      }
      if (limit !== undefined) {
        rows = rows.slice(0, limit);
      }
      return { rows: rows.map(toPgRow) };
    },
  };
}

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

function authSession() {
  return {
    mode: "session" as const,
    users: {
      findByUsername: vi.fn(async function () {
        return null;
      }),
    },
    sessions,
    rateLimiter: {
      check: function () {
        return { allowed: true };
      },
      recordFailure: function () {},
      recordSuccess: function () {},
    },
    issuer: "http://frontend.test",
    publicKey: "public-key",
    kid: "kid-1",
  };
}

// Ein gemeinsamer Tabellenstand für beide Apps: anonyme Zeilen 1, 2 und je
// eine Session-Zeile für Nutzer 1 (seq 31) und Nutzer 2 (seq 32).
async function boot(
  table: ScopedRow[],
  mode: "off" | "session"
): Promise<TestServer> {
  const app = createApp({
    calculator: { calculate: vi.fn(async function () {}) },
    history: createHistoryRepository(createScopedPg(table)),
    store: createResultStore(),
    auth: mode === "session" ? authSession() : undefined,
  });
  const server = await startServer(app);
  servers.push(server);
  return server;
}

async function seqs(server: TestServer, cookie?: string): Promise<number[]> {
  const headers: Record<string, string> =
    cookie === undefined ? {} : { cookie };
  const res = await fetch(`${server.baseUrl}/api/history`, { headers });
  expect(res.status).toBe(200);
  const body = (await res.json()) as { entries: { seq: number }[] };
  return body.entries.map(function (entry) {
    return entry.seq;
  });
}

describe("GET /api/history — Sichtbarkeit je Auth-Modus", function () {
  it("off: liefert nur anonyme Zeilen (user_id IS NULL), keine Session-Zeilen", async function () {
    const table = [
      scopedRow(1, null),
      scopedRow(2, null),
      scopedRow(31, 1),
      scopedRow(32, 2),
    ];
    const server = await boot(table, "off");
    expect(await seqs(server)).toEqual([2, 1]);
  });

  it("session: liefert nur die eigenen Zeilen (Regression)", async function () {
    const table = [
      scopedRow(1, null),
      scopedRow(2, null),
      scopedRow(31, 1),
      scopedRow(32, 2),
    ];
    const server = await boot(table, "session");
    expect(await seqs(server, "session=session-1")).toEqual([31]);
    expect(await seqs(server, "session=session-2")).toEqual([32]);
  });

  it("Umschalten: eine Session-Zeile ist nach dem Wechsel in den Off-Modus nicht sichtbar", async function () {
    const table = [scopedRow(1, null), scopedRow(31, 1)];
    const sessionServer = await boot(table, "session");
    expect(await seqs(sessionServer, "session=session-1")).toEqual([31]);

    const offServer = await boot(table, "off");
    expect(await seqs(offServer)).toEqual([1]);
  });

  // Diskriminierend: Die Session-Zeile (seq 1) liegt UNTER beforeSeq 3, sie
  // fällt also nicht schon durch die seq-Bedingung. Ohne die user_id-Maske
  // liefert der Endpunkt [2, 1]; erst `user_id IS NULL` entfernt die 1.
  it("off: beforeSeq schließt weiterhin aus und lässt keine Session-Zeile durch", async function () {
    const table = [scopedRow(1, 1), scopedRow(2, null)];
    const server = await boot(table, "off");
    const res = await fetch(`${server.baseUrl}/api/history?beforeSeq=3`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      entries: [makeResult(2, { requestId: OTHER_REQUEST_ID })],
    });
  });
});
