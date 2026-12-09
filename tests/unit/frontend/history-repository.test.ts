// TASK-15 — Rote Tests für das produktive History-Repository (AC #2).
// Semantik aus docs/specs/database.md §4: maximal zehn Einträge, absteigend
// nach seq, Ausschluss des aktuellen Ergebnisses über beforeSeq (seq < s).
// Der pg-Client ist ein Double, das die erzeugte SQL treu ausführt — geprüft
// wird die SQL-Semantik des Produktcodes, nicht das Double. Kein echter Stack.
import { describe, expect, it } from "vitest";
import { createHistoryRepository } from "../../../src/frontend/src/history-repository.js";
import type { CalculationResult } from "../../../src/frontend/src/result-store.js";
import { makeResult, OTHER_REQUEST_ID } from "./helpers.js";
import {
  analyzeHistorySql,
  createFakePg,
  makeDbRow,
  twelveDbRows,
  type DbRow,
} from "./runtime-doubles.js";

const HISTORY_COLUMNS = [
  "seq",
  "request_id",
  "operand_a",
  "operand_b",
  "operator",
  "result",
  "created_at",
];

function selectList(text: string): string {
  return text.replace(/\s+/g, " ").trim().toLowerCase().split(" from ")[0];
}

describe("createHistoryRepository — SQL-Form nach database.md §4", () => {
  it("liest read-only aus calculation, ORDER BY seq DESC, LIMIT 10, ohne WHERE bei fehlendem beforeSeq", async () => {
    const pg = createFakePg(twelveDbRows());
    const repo = createHistoryRepository(pg);
    await repo.fetchPage({ limit: 10 });
    expect(pg.calls.length).toBe(1);
    const shape = analyzeHistorySql(pg.calls[0].text, pg.calls[0].values);
    expect(shape.isSelect).toBe(true);
    expect(shape.table).toBe("calculation");
    expect(shape.orderDir).toBe("desc");
    expect(shape.limit).toBe(10);
    expect(shape.hasWhereSeqLess).toBe(false);
    const list = selectList(pg.calls[0].text);
    expect(
      list.includes("*") || HISTORY_COLUMNS.every((c) => list.includes(c))
    ).toBe(true);
  });

  it("bindet beforeSeq als exklusiven Filter WHERE seq < :beforeSeq", async () => {
    const pg = createFakePg(twelveDbRows());
    const repo = createHistoryRepository(pg);
    await repo.fetchPage({ beforeSeq: 42, limit: 10 });
    expect(pg.calls.length).toBe(1);
    const shape = analyzeHistorySql(pg.calls[0].text, pg.calls[0].values);
    expect(shape.isSelect).toBe(true);
    expect(shape.hasWhereSeqLess).toBe(true);
    expect(shape.whereSeqLessThan).toBe(42);
    expect(shape.orderDir).toBe("desc");
    expect(shape.limit).toBe(10);
  });
});

describe("fetchPage — Seitensemantik (maximal zehn, absteigend, beforeSeq exklusiv)", () => {
  it("liefert bei mehr als zehn Zeilen die neuesten zehn, absteigend nach seq", async () => {
    const repo = createHistoryRepository(createFakePg(twelveDbRows()));
    const entries = await repo.fetchPage({ limit: 10 });
    const expected = Array.from({ length: 10 }, (_, i) =>
      makeResult(42 - i, { requestId: OTHER_REQUEST_ID })
    );
    expect(entries).toEqual(expected);
    expect(entries.length).toBe(10);
  });

  it("liefert genau zehn Zeilen vollständig, absteigend nach seq", async () => {
    const rows: DbRow[] = Array.from({ length: 10 }, (_, i) =>
      makeDbRow(i + 1, { request_id: OTHER_REQUEST_ID })
    );
    const repo = createHistoryRepository(createFakePg(rows));
    const entries = await repo.fetchPage({ limit: 10 });
    const expected = Array.from({ length: 10 }, (_, i) =>
      makeResult(10 - i, { requestId: OTHER_REQUEST_ID })
    );
    expect(entries).toEqual(expected);
  });

  it("liefert weniger als zehn Zeilen vollständig, absteigend nach seq", async () => {
    const rows = [5, 6, 7].map((seq) =>
      makeDbRow(seq, { request_id: OTHER_REQUEST_ID })
    );
    const repo = createHistoryRepository(createFakePg(rows));
    const entries = await repo.fetchPage({ limit: 10 });
    expect(entries).toEqual([
      makeResult(7, { requestId: OTHER_REQUEST_ID }),
      makeResult(6, { requestId: OTHER_REQUEST_ID }),
      makeResult(5, { requestId: OTHER_REQUEST_ID }),
    ]);
  });

  it("schließt das aktuelle Ergebnis aus, wenn beforeSeq gleich dessen seq ist", async () => {
    const repo = createHistoryRepository(createFakePg(twelveDbRows()));
    const entries = await repo.fetchPage({ beforeSeq: 42, limit: 10 });
    const expected = Array.from({ length: 10 }, (_, i) =>
      makeResult(41 - i, { requestId: OTHER_REQUEST_ID })
    );
    expect(entries).toEqual(expected);
    expect(entries.some((e: CalculationResult) => e.seq === 42)).toBe(false);
  });

  it("liefert eine leere Seite, wenn beforeSeq kleiner als alle seq ist", async () => {
    const repo = createHistoryRepository(createFakePg(twelveDbRows()));
    const entries = await repo.fetchPage({ beforeSeq: 1, limit: 10 });
    expect(entries).toEqual([]);
  });

  it("liefert eine leere Seite für beforeSeq=0", async () => {
    const repo = createHistoryRepository(createFakePg(twelveDbRows()));
    const entries = await repo.fetchPage({ beforeSeq: 0, limit: 10 });
    expect(entries).toEqual([]);
  });

  it("liefert eine leere Seite, wenn beforeSeq gleich der kleinsten seq ist", async () => {
    const repo = createHistoryRepository(createFakePg(twelveDbRows()));
    const entries = await repo.fetchPage({ beforeSeq: 31, limit: 10 });
    expect(entries).toEqual([]);
  });
});

describe("fetchPage — Mapping der DB-Zeilen auf CalculationResult", () => {
  it("bildet snake_case auf camelCase, BIGINT-Strings auf Zahlen und Date auf ISO-Zeitstempel ab", async () => {
    const row = makeDbRow(42, {
      request_id: OTHER_REQUEST_ID,
      operand_a: 7,
      operand_b: 2,
      operator: "/",
      result: "3",
      created_at: new Date("2026-11-30T19:39:10.001Z"),
    });
    const repo = createHistoryRepository(createFakePg([row]));
    const entries = await repo.fetchPage({ limit: 10 });
    expect(entries).toEqual([
      makeResult(42, {
        requestId: OTHER_REQUEST_ID,
        operandA: 7,
        operandB: 2,
        operator: "/",
        result: 3,
        timestamp: "2026-11-30T19:39:10.001Z",
      }),
    ]);
  });
});

describe("fetchPage — read-only und frische Lesevorgänge (FR-14)", () => {
  it("stellt ausschließlich SELECT-Statements, keine Schreibzugriffe", async () => {
    const pg = createFakePg(twelveDbRows());
    const repo = createHistoryRepository(pg);
    await repo.fetchPage({ limit: 10 });
    await repo.fetchPage({ beforeSeq: 42, limit: 10 });
    expect(pg.calls.length).toBe(2);
    for (const call of pg.calls) {
      const lower = call.text.replace(/\s+/g, " ").trim().toLowerCase();
      expect(lower.startsWith("select")).toBe(true);
      expect(lower).not.toMatch(/\b(insert|update|delete|drop|alter)\b/);
    }
  });

  it("liest bei jedem Aufruf frisch aus der DB, ohne Cache", async () => {
    const rows = twelveDbRows();
    const pg = createFakePg(rows);
    const repo = createHistoryRepository(pg);
    const first = await repo.fetchPage({ limit: 10 });
    expect(first[0].seq).toBe(42);
    rows.push(makeDbRow(43, { request_id: OTHER_REQUEST_ID }));
    const second = await repo.fetchPage({ limit: 10 });
    expect(second[0].seq).toBe(43);
    expect(pg.calls.length).toBe(2);
  });
});

describe("fetchPage — Datenbankfehler", () => {
  it("reicht einen DB-Fehler als Ablehnung weiter (Grundlage für REST 503)", async () => {
    const repo = createHistoryRepository(
      createFakePg(twelveDbRows(), new Error("connection terminated"))
    );
    await expect(repo.fetchPage({ limit: 10 })).rejects.toThrow(
      "connection terminated"
    );
  });
});
