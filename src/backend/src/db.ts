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
      const result = await pool.query(
        "INSERT INTO calculation (request_id, operand_a, operand_b, operator, result, created_at) VALUES ($1, $2, $3, $4, $5, $6) RETURNING seq",
        [
          record.requestId,
          record.operandA,
          record.operandB,
          record.operator,
          record.result,
          new Date(record.timestamp),
        ]
      );
      return { seq: Number(result.rows[0]?.seq) };
    },
  };
}
