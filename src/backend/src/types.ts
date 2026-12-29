// TASK-65.2.2: Gemeinsame Backend-Domaenentypen.
// Spiegel der verbindlichen Vertragstypen aus tests/helpers/contracts.ts;
// die Produktquellen duerfen nicht auf tests/ zurueckgreifen (Schreibhoheit).
export type Operator = "+" | "-" | "*" | "/";

/** MQTT-Payload nach docs/specs/result.schema.json (I-5). */
export interface ResultPayload {
  seq: number;
  requestId: string;
  operandA: number;
  operandB: number;
  operator: Operator;
  result: number;
  timestamp: string;
}

/** gRPC-Request aus docs/specs/calculator.proto (snake_case). */
export interface CalculateRequest {
  request_id: string;
  operand_a: number;
  operand_b: number;
  operator: string;
}

/** gRPC-Antwort: ausschliesslich status="accepted". */
export interface CalculateResponse {
  status: string;
}

/** Persistierter Datensatz vor dem DB-Insert (database.md I-3). */
export interface CalculationRecord {
  requestId: string;
  operandA: number;
  operandB: number;
  operator: Operator;
  result: number;
  timestamp: string;
  /**
   * AUTH_MODE=session: Nutzer aus dem geprueften Bearer-JWT (database.md §3,
   * ADR-013). Im Off-Modus nicht gesetzt (user_id bleibt NULL).
   */
  userId?: number;
}

/** Abhaengigkeiten des Backend-Calculator-Dienstes (kontrolliert ersetzbar). */
export interface BackendDeps {
  insertCalculation(record: CalculationRecord): Promise<{ seq: number }>;
  publishResult(payload: ResultPayload): Promise<void>;
  now(): Date;
}

export interface CalculatorService {
  calculate(
    req: CalculateRequest,
    context?: { userId: number }
  ): Promise<CalculateResponse>;
}

/** Minimaler MQTT-Client fuer den Publish-Vertrag (I-5). */
export interface MqttPublishClient {
  publish(
    topic: string,
    message: string,
    options: { qos: 0 | 1 | 2; retain: boolean }
  ): Promise<void>;
}

/** Minimaler SQL-Client (pg.Pool-kompatibel) fuer den DB-Write-Vertrag. */
export interface SqlClient {
  query(
    text: string,
    values?: readonly unknown[]
  ): Promise<{ rows: Record<string, unknown>[] }>;
}
