// TASK-65.1.2: Erwartete Einstiegspunkte der kuenftigen Implementierung.
// Diese Typen sind der Vertrag zwischen Testgeruest (prover) und
// Implementierung (smith, TASK-65.2.2 / 65.3.2 / 65.4.2). Die Module selbst
// existieren noch nicht; die Vertragstests laden sie dynamisch (future.ts)
// und scheitern deshalb zur Laufzeit (RED), waehrend Lint und Typecheck
// gruen bleiben. Verbindliche Beschreibung: tests/helpers/README.md.

export type Operator = "+" | "-" | "*" | "/";

/** Gemeinsame Payload-Form aus docs/specs/result.schema.json. */
export interface ResultPayload {
  seq: number;
  requestId: string;
  operandA: number;
  operandB: number;
  operator: Operator;
  result: number;
  timestamp: string;
}

/** Eingabe des REST-Endpunkts POST /api/calculation (rest.yaml). */
export interface CalculationInput {
  requestId: string;
  operandA: number;
  operandB: number;
  operator: Operator;
}

/** gRPC-Request aus docs/specs/calculator.proto (snake_case, keepCase). */
export interface CalculateRequest {
  request_id: string;
  operand_a: number;
  operand_b: number;
  operator: string;
}

/** gRPC-Antwort: ausschliesslich status="accepted", nie ein Ergebnis. */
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
}

/**
 * Volatiler Ergebnis-Store des Frontend (mqtt.md I-6 §5.2/§5.3).
 * accept nimmt das rohe MQTT-Payload (UTF-8 JSON), validiert gegen
 * result.schema.json und dedupliziert mit seq > lastSeq.
 * Rueckgabe true genau dann, wenn das Payload gespeichert wurde.
 */
export interface ResultStore {
  accept(raw: string): boolean;
  latest(): ResultPayload | null;
  lastSeq(): number;
}

export interface ResultStoreModule {
  createResultStore(): ResultStore;
}

/** Abhaengigkeiten des Frontend-App-Factories (kontrolliert ersetzbar). */
export interface FrontendDeps {
  /** gRPC-Client-Aufruf; Reject (Fault/Timeout/Transport) wird zu 502. */
  calculate(req: CalculationInput): Promise<{ status: string }>;
  /** DB-Read (I-4); Reject wird zu 503 HISTORY_UNAVAILABLE. */
  readHistory(beforeSeq?: number): Promise<ResultPayload[]>;
  resultStore: ResultStore;
  authMode: "off" | "session";
}

export interface FrontendApp {
  /** Port 0 = ephemeral; liefert den tatsaechlichen Port. */
  listen(port: number): Promise<number>;
  close(): Promise<void>;
}

export interface FrontendAppModule {
  createFrontendApp(deps: FrontendDeps): FrontendApp;
}

/** Abhaengigkeiten des Backend-Calculator-Dienstes (database.md, mqtt.md). */
export interface BackendDeps {
  /** Genau ein INSERT ... RETURNING seq; Reject bei UNIQUE-Verletzung. */
  insertCalculation(record: CalculationRecord): Promise<{ seq: number }>;
  /** MQTT-Publish; Fehler darf die Annahmebestaetigung nicht verhindern. */
  publishResult(payload: ResultPayload): Promise<void>;
  /** Zeitquelle, injiziert fuer deterministische Tests. */
  now(): Date;
}

export interface CalculatorService {
  calculate(req: CalculateRequest): Promise<CalculateResponse>;
}

export interface BackendServiceModule {
  createCalculatorService(deps: BackendDeps): CalculatorService;
}

export interface GrpcServerHandle {
  port: number;
  close(): Promise<void>;
}

export interface GrpcServerModule {
  /**
   * Bindet ausschliesslich an 127.0.0.1 (NFR-06, localhost-only); Port 0 =
   * ephemeral. Ein Dienstfehler (Validierung, Insert-Fehler inkl. 23505)
   * wird als gRPC-Status != OK gemeldet; die konkrete Code-Abbildung ist an
   * den Council delegiert (ADR-015). Publish-Fehler bleiben nicht fatal (AC-8).
   */
  startGrpcServer(
    service: CalculatorService,
    port: number
  ): Promise<GrpcServerHandle>;
}

/** Minimaler MQTT-Client fuer den Publish-Vertrag (I-5). */
export interface MqttPublishClient {
  publish(
    topic: string,
    message: string,
    options: { qos: 0 | 1 | 2; retain: boolean }
  ): Promise<void>;
}

export interface MqttPublishModule {
  RESULT_TOPIC: string;
  publishResult(
    client: MqttPublishClient,
    payload: ResultPayload
  ): Promise<void>;
}

/** Minimaler MQTT-Client fuer den Subscribe-Vertrag (I-6). */
export interface MqttSubscribeClient {
  subscribe(topic: string, options: { qos: 0 | 1 | 2 }): void;
  on(event: "message", handler: (topic: string, payload: Buffer) => void): void;
}

export interface MqttSubscribeModule {
  RESULT_TOPIC: string;
  subscribeToResults(client: MqttSubscribeClient, store: ResultStore): void;
}

/** Minimaler SQL-Client (pg.Pool-kompatibel) fuer die DB-Vertraege. */
export interface SqlClient {
  query(
    text: string,
    values?: readonly unknown[]
  ): Promise<{ rows: Record<string, unknown>[] }>;
}

export interface CalculationWriter {
  insertCalculation(record: CalculationRecord): Promise<{ seq: number }>;
}

export interface DbWriteModule {
  createCalculationWriter(pool: SqlClient): CalculationWriter;
}

export type HistoryReaderOptions =
  { authMode: "off" } | { authMode: "session"; userId: number };

export interface HistoryReader {
  readHistory(beforeSeq?: number): Promise<ResultPayload[]>;
}

export interface DbReadModule {
  createHistoryReader(
    pool: SqlClient,
    options: HistoryReaderOptions
  ): HistoryReader;
}
