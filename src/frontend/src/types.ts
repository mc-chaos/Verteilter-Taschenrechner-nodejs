// TASK-65.3.2: Gemeinsame Frontend-Domaenentypen.
// Spiegel der verbindlichen Vertragstypen aus tests/helpers/contracts.ts;
// die Produktquellen duerfen nicht auf tests/ zurueckgreifen (Schreibhoheit).
export type Operator = "+" | "-" | "*" | "/";

/** Gemeinsame Payload-Form aus docs/specs/result.schema.json (I-5/I-6). */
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

/** Volatiler Ergebnis-Store (mqtt.md §5.2/§5.3). */
export interface ResultStore {
  accept(raw: string): boolean;
  latest(): ResultPayload | null;
  lastSeq(): number;
}

/** Abhaengigkeiten des Frontend-App-Factories (kontrolliert ersetzbar). */
export interface FrontendDeps {
  calculate(req: CalculationInput): Promise<{ status: string }>;
  readHistory(beforeSeq?: number): Promise<ResultPayload[]>;
  resultStore: ResultStore;
  authMode: "off" | "session";
}

export interface FrontendApp {
  listen(port: number): Promise<number>;
  close(): Promise<void>;
}

/** Minimaler MQTT-Client fuer den Subscribe-Vertrag (I-6). */
export interface MqttSubscribeClient {
  subscribe(topic: string, options: { qos: 0 | 1 | 2 }): void;
  on(event: "message", handler: (topic: string, payload: Buffer) => void): void;
}

/** Minimaler SQL-Client (pg.Pool-kompatibel) fuer den DB-Read-Vertrag. */
export interface SqlClient {
  query(
    text: string,
    values?: readonly unknown[]
  ): Promise<{ rows: Record<string, unknown>[] }>;
}

export type HistoryReaderOptions =
  { authMode: "off" } | { authMode: "session"; userId: number };

export interface HistoryReader {
  readHistory(beforeSeq?: number): Promise<ResultPayload[]>;
}
