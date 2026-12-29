-- V002: Berechnungshistorie (docs/specs/database.md §2, ADR-006).
-- seq: dauerhafte, streng steigende Identitaet (Identity-Spalte, RETURNING seq).
-- request_id: UUID v4, eindeutig (at-most-once). Keine UPDATE-/DELETE-Operationen.

CREATE TABLE calculation (
  seq BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id UUID NOT NULL UNIQUE,
  operand_a INTEGER NOT NULL CHECK (operand_a BETWEEN 1 AND 9999),
  operand_b INTEGER NOT NULL CHECK (operand_b BETWEEN 1 AND 9999),
  operator TEXT NOT NULL CHECK (operator IN ('+', '-', '*', '/')),
  result BIGINT NOT NULL CHECK (result BETWEEN -9998 AND 99980001),
  created_at TIMESTAMPTZ NOT NULL,
  user_id BIGINT REFERENCES users(id)
);

CREATE INDEX calculation_user_id_seq_idx ON calculation(user_id, seq DESC);
