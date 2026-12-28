// TASK-65.1.2: DB-Read-Vertrag I-4 (docs/specs/database.md §4).
// Maximal 10 Zeilen, newest first (ORDER BY seq DESC LIMIT 10), beforeSeq
// exklusiv (seq < beforeSeq), Sichtbarkeitsmaske je AUTH_MODE (off:
// user_id IS NULL; session: user_id = userId), nur lesend. Zeilen werden in
// die gemeinsame result.schema.json-Form gebracht (BIGINT-Strings als Zahl,
// created_at als ISO-UTC mit Millisekunden).
// RED: src/frontend/src/history.ts fehlt (TASK-65.3.2).
import { beforeAll, describe, expect, it } from "vitest";
import type { DbReadModule, SqlClient } from "../helpers/contracts.js";
import { dbRow, RESULT_40, RESULT_41, RESULT_42 } from "../helpers/fixtures.js";
import { futureImport } from "../helpers/future.js";
import { validateResultPayload } from "../helpers/result-schema.js";

interface QueryLog {
  text: string;
  values: readonly unknown[];
}

function poolFake(
  rows: Record<string, unknown>[],
  impl?: () => Promise<{ rows: Record<string, unknown>[] }>
): { pool: SqlClient; queries: QueryLog[] } {
  const queries: QueryLog[] = [];
  const pool: SqlClient = {
    query: async (text, values = []) => {
      queries.push({ text, values });
      if (impl) {
        return impl();
      }
      return { rows };
    },
  };
  return { pool, queries };
}

describe("DB-Read I-4 (database.md, RED)", function () {
  let createReader: DbReadModule["createHistoryReader"];

  beforeAll(async () => {
    const mod = await futureImport<DbReadModule>("src/frontend/src/history.ts");
    createReader = mod.createHistoryReader;
  });

  it("liest maximal 10 Zeilen, newest first, nur lesend", async () => {
    const { pool, queries } = poolFake([dbRow(RESULT_41), dbRow(RESULT_40)]);
    const reader = createReader(pool, { authMode: "off" });
    const entries = await reader.readHistory();
    expect(entries).toEqual([RESULT_41, RESULT_40]);
    expect(queries).toHaveLength(1);
    expect(queries[0].text).toMatch(/order\s+by\s+seq\s+desc/i);
    expect(queries[0].text).toMatch(/limit\s+10/i);
    expect(queries[0].text).not.toMatch(/\b(insert|update|delete)\b/i);
  });

  it("AUTH_MODE=off: Sichtbarkeitsmaske user_id IS NULL", async () => {
    const { pool, queries } = poolFake([dbRow(RESULT_41)]);
    await createReader(pool, { authMode: "off" }).readHistory();
    expect(queries[0].text).toMatch(/user_id\s+is\s+null/i);
  });

  it("AUTH_MODE=session: Sichtbarkeitsmaske user_id = userId", async () => {
    const { pool, queries } = poolFake([dbRow(RESULT_41)]);
    await createReader(pool, { authMode: "session", userId: 7 }).readHistory();
    expect(queries[0].text).toMatch(/user_id\s*=/i);
    expect(queries[0].text).not.toMatch(/user_id\s+is\s+null/i);
    expect(queries[0].values).toContain(7);
  });

  it("beforeSeq ist exklusiv: seq < beforeSeq, Wert gebunden", async () => {
    const { pool, queries } = poolFake([dbRow(RESULT_40)]);
    const entries = await createReader(pool, { authMode: "off" }).readHistory(
      41
    );
    expect(entries).toEqual([RESULT_40]);
    expect(queries[0].text).toMatch(/seq\s*</i);
    const bound = queries[0].values.some((v) => v === 41 || v === "41");
    expect(bound).toBe(true);
  });

  it("ohne beforeSeq: kein Sequenzfilter", async () => {
    const { pool, queries } = poolFake([dbRow(RESULT_41)]);
    await createReader(pool, { authMode: "off" }).readHistory();
    expect(queries[0].text).not.toMatch(/seq\s*</i);
  });

  it("Sichtbarkeitsmaske gilt auch zusammen mit beforeSeq", async () => {
    const { pool, queries } = poolFake([dbRow(RESULT_40)]);
    await createReader(pool, { authMode: "session", userId: 7 }).readHistory(
      41
    );
    expect(queries[0].text).toMatch(/user_id\s*=/i);
    expect(queries[0].text).toMatch(/seq\s*</i);
  });

  it("Zeilen werden zur result.schema.json-Form: requestId, seq als Zahl, ISO-UTC-Millisekunden", async () => {
    const { pool } = poolFake([dbRow(RESULT_42), dbRow(RESULT_41)]);
    const entries = await createReader(pool, { authMode: "off" }).readHistory();
    expect(entries).toEqual([RESULT_42, RESULT_41]);
    for (const entry of entries) {
      expect(validateResultPayload(entry)).toEqual([]);
    }
  });

  it("10 Zeilen: LIMIT 10 im Statement, genau 10 Eintraege", async () => {
    const ten = Array.from({ length: 10 }, (_, i) => ({
      ...RESULT_41,
      seq: 50 - i,
    }));
    const { pool, queries } = poolFake(ten.map(dbRow));
    const entries = await createReader(pool, { authMode: "off" }).readHistory();
    expect(entries).toHaveLength(10);
    expect(queries[0].text).toMatch(/limit\s+10/i);
  });

  it("DB-Ausfall wird als Fehler gemeldet (REST bildet darauf 503 ab)", async () => {
    const { pool } = poolFake([], async () => {
      throw new Error("db down");
    });
    await expect(
      createReader(pool, { authMode: "off" }).readHistory()
    ).rejects.toThrow();
  });
});
