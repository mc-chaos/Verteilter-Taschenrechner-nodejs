// Lese-Vertrag I-4 des Frontends (database.md §4): der Verlauf wird direkt
// aus PostgreSQL gelesen und nie aus MQTT rekonstruiert (FR-14).

import type { CalculationResult } from "./result-store.js";

export interface HistoryQuery {
  beforeSeq?: number;
  limit: number;
  // Sichtbarkeit (TASK-30): eine Zahl beschränkt auf die Zeilen dieses
  // Nutzers (Session-Modus), null auf anonyme Zeilen ohne Besitz
  // (Off-Modus, user_id IS NULL). undefined lässt die Maske weg.
  userId?: number | null;
}

export interface HistoryRepository {
  fetchPage(query: HistoryQuery): Promise<CalculationResult[]>;
}

// Physische Zeilenform der Tabelle `calculation` (database.md §2, ADR-006),
// wie pg sie mit den Standard-Type-Parsern liefert: seq und result sind
// BIGINT und kommen als String, created_at ist TIMESTAMPTZ und kommt als Date.
export interface HistoryRow {
  seq: string;
  request_id: string;
  operand_a: number;
  operand_b: number;
  operator: string;
  result: string;
  created_at: Date;
}

// Minimale, injizierbare PostgreSQL-Schnittstelle: die Fabrik verlangt nur
// query(), damit ein echter pg-Client und ein Testdouble austauschbar bleiben.
export interface HistoryPgClient {
  query(text: string, values?: unknown[]): Promise<{ rows: HistoryRow[] }>;
}

const HISTORY_SELECT =
  "SELECT seq, request_id, operand_a, operand_b, operator, result, created_at FROM calculation";

// Das produktive History-Repository. Die Seitensemantik aus database.md §4
// (maximal zehn Einträge, absteigend nach seq, Ausschluss des aktuellen
// Ergebnisses über beforeSeq) trägt die SQL-Abfrage, nicht eine
// Nachbearbeitung im Code: WHERE seq < $1, ORDER BY seq DESC, LIMIT $n.
export function createHistoryRepository(
  pg: HistoryPgClient
): HistoryRepository {
  return {
    async fetchPage(query: HistoryQuery): Promise<CalculationResult[]> {
      const { beforeSeq, limit, userId } = query;
      const conditions: string[] = [];
      const values: unknown[] = [];
      if (userId === null) {
        conditions.push("user_id IS NULL");
      } else if (userId !== undefined) {
        values.push(userId);
        conditions.push(`user_id = $${values.length}`);
      }
      if (beforeSeq !== undefined) {
        values.push(beforeSeq);
        conditions.push(`seq < $${values.length}`);
      }
      values.push(limit);
      const where =
        conditions.length === 0 ? "" : ` WHERE ${conditions.join(" AND ")}`;
      const text = `${HISTORY_SELECT}${where} ORDER BY seq DESC LIMIT $${values.length}`;
      const result = await pg.query(text, values);
      return result.rows.map(toCalculationResult);
    },
  };
}

function toCalculationResult(row: HistoryRow): CalculationResult {
  return {
    seq: Number(row.seq),
    requestId: row.request_id,
    operandA: row.operand_a,
    operandB: row.operand_b,
    operator: row.operator,
    result: Number(row.result),
    timestamp: row.created_at.toISOString(),
  };
}
