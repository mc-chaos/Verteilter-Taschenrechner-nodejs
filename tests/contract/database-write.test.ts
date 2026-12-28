// TASK-65.1.2: DB-Write-Vertrag I-3 (docs/specs/database.md §3).
// Genau ein INSERT pro angenommener Berechnung, seq aus RETURNING,
// request_id unveraendert, kein UPDATE/DELETE. pg liefert BIGINT als String;
// der Writer muss seq als Zahl zurueckgeben. Der Pool wird durch einen Fake
// ersetzt, der SQL und Parameter aufzeichnet.
// RED: src/backend/src/db.ts fehlt (TASK-65.2.2).
import { beforeAll, describe, expect, it } from "vitest";
import type {
  CalculationWriter,
  DbWriteModule,
  SqlClient,
} from "../helpers/contracts.js";
import { CALC_RECORD, REQUEST_ID, TIMESTAMP } from "../helpers/fixtures.js";
import { futureImport } from "../helpers/future.js";

interface QueryLog {
  text: string;
  values: readonly unknown[];
}

function poolFake(
  rows: Record<string, unknown>[],
  impl?: (
    text: string,
    values: readonly unknown[]
  ) => Promise<{ rows: Record<string, unknown>[] }>
): { pool: SqlClient; queries: QueryLog[] } {
  const queries: QueryLog[] = [];
  const pool: SqlClient = {
    query: async (text, values = []) => {
      queries.push({ text, values });
      if (impl) {
        return impl(text, values);
      }
      return { rows };
    },
  };
  return { pool, queries };
}

describe("DB-Write I-3 (database.md, RED)", function () {
  let createWriter: DbWriteModule["createCalculationWriter"];

  beforeAll(async () => {
    const mod = await futureImport<DbWriteModule>("src/backend/src/db.ts");
    createWriter = mod.createCalculationWriter;
  });

  it("INSERT ... RETURNING seq; seq kommt als Zahl zurueck (BIGINT-String von pg)", async () => {
    const { pool, queries } = poolFake([{ seq: "42" }]);
    const writer: CalculationWriter = createWriter(pool);
    await expect(writer.insertCalculation(CALC_RECORD)).resolves.toEqual({
      seq: 42,
    });
    expect(queries).toHaveLength(1);
    // Tabellenname ist PROVISIONAL (database.md §2, ADR-Entscheidung; Paladin
    // D2). Gepinnt wird die FIXED-Form "INSERT INTO <tabelle> ... RETURNING
    // seq", nicht der konkrete Name — ein ADR darf ihn ersetzen.
    expect(queries[0].text).toMatch(/insert\s+into\s+[a-z_][a-z0-9_.]*/i);
    expect(queries[0].text).toMatch(/returning\s+seq/i);
  });

  it("genau ein Statement, kein UPDATE/DELETE (Daten- und Betriebsgrenzen)", async () => {
    const { pool, queries } = poolFake([{ seq: "42" }]);
    await createWriter(pool).insertCalculation(CALC_RECORD);
    expect(queries).toHaveLength(1);
    expect(queries[0].text).not.toMatch(/\b(update|delete)\b/i);
  });

  it("Parameter tragen requestId unveraendert, Operanden, Operator und Ergebnis", async () => {
    const { pool, queries } = poolFake([{ seq: "42" }]);
    await createWriter(pool).insertCalculation(CALC_RECORD);
    const values = queries[0].values;
    expect(values).toContain(REQUEST_ID);
    expect(values).toContain(3);
    expect(values).toContain(4);
    expect(values).toContain("+");
    expect(values).toContain(7);
    const hasTimestamp = values.some(
      (v) =>
        v === TIMESTAMP ||
        (v instanceof Date && v.getTime() === new Date(TIMESTAMP).getTime())
    );
    expect(hasTimestamp).toBe(true);
  });

  it("request_id UNIQUE-Verletzung (23505) wird als Fehler gemeldet", async () => {
    const { pool } = poolFake([], async () => {
      throw Object.assign(new Error("duplicate key value"), { code: "23505" });
    });
    await expect(
      createWriter(pool).insertCalculation(CALC_RECORD)
    ).rejects.toThrow();
  });
});
