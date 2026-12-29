// TASK-65.2.2: DB-Write-Vertrag I-3 (docs/specs/database.md §3).
// Genau ein INSERT pro angenommener Berechnung, seq aus RETURNING;
// kein UPDATE/DELETE. pg liefert BIGINT als String, der Writer normalisiert
// seq zu einer Zahl.
import type { CalculationRecord, SqlClient } from "./types.js";

export interface CalculationWriter {
  insertCalculation(record: CalculationRecord): Promise<{ seq: number }>;
}

export function createCalculationWriter(pool: SqlClient): CalculationWriter {
  return {
    async insertCalculation(
      record: CalculationRecord
    ): Promise<{ seq: number }> {
      const columns = [
        "request_id",
        "operand_a",
        "operand_b",
        "operator",
        "result",
        "created_at",
      ];
      const values: unknown[] = [
        record.requestId,
        record.operandA,
        record.operandB,
        record.operator,
        record.result,
        new Date(record.timestamp),
      ];
      if (record.userId !== undefined) {
        columns.push("user_id");
        values.push(record.userId);
      }
      const placeholders = values.map((_, index) => `$${index + 1}`).join(", ");
      const result = await pool.query(
        `INSERT INTO calculation (${columns.join(", ")}) VALUES (${placeholders}) RETURNING seq`,
        values
      );
      return { seq: Number(result.rows[0]?.seq) };
    },
  };
}
