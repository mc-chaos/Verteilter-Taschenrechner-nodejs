// TASK-65.3.2: DB-Read-Vertrag I-4 (docs/specs/database.md §4).
// Maximal 10 Zeilen, newest first (ORDER BY seq DESC LIMIT 10), beforeSeq
// exklusiv (seq < beforeSeq), Sichtbarkeitsmaske je AUTH_MODE (off:
// user_id IS NULL; session: user_id = userId), nur lesend. Zeilen werden in
// die gemeinsame result.schema.json-Form gebracht (BIGINT-Strings als Zahl,
// created_at als ISO-UTC mit Millisekunden).
import type {
  HistoryReader,
  HistoryReaderOptions,
  Operator,
  ResultPayload,
  SqlClient,
} from "./types.js";

const SELECT_COLUMNS =
  "SELECT seq, request_id, operand_a, operand_b, operator, result, created_at";

function rowToPayload(row: Record<string, unknown>): ResultPayload {
  return {
    seq: Number(row.seq),
    requestId: String(row.request_id),
    operandA: Number(row.operand_a),
    operandB: Number(row.operand_b),
    operator: String(row.operator) as Operator,
    result: Number(row.result),
    timestamp: new Date(row.created_at as string | number | Date).toISOString(),
  };
}

export function createHistoryReader(
  pool: SqlClient,
  options: HistoryReaderOptions
): HistoryReader {
  const userId = options.authMode === "session" ? options.userId : undefined;

  return {
    async readHistory(beforeSeq?: number): Promise<ResultPayload[]> {
      const conditions: string[] = [];
      const values: unknown[] = [];

      // Sichtbarkeitsmaske (ADR-012) ist in jeder Queryform gebunden.
      if (userId === undefined) {
        conditions.push("user_id IS NULL");
      } else {
        values.push(userId);
        conditions.push(`user_id = $${values.length}`);
      }
      if (beforeSeq !== undefined) {
        values.push(beforeSeq);
        conditions.push(`seq < $${values.length}`);
      }

      const text = `${SELECT_COLUMNS} FROM calculation WHERE ${conditions.join(
        " AND "
      )} ORDER BY seq DESC LIMIT 10`;
      const result = await pool.query(text, values);
      return result.rows.map(rowToPayload);
    },
  };
}
