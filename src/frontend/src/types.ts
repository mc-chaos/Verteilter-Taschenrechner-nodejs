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

/** Traeger des Bearer-JWT fuer den gRPC-Aufruf (auth.md §4, ADR-013). */
export interface CallAuth {
  bearerToken: string;
}

/** TLS-Material der Frontend-WebUI (ADR-018). */
export interface TlsOptions {
  certPem: string;
  keyPem: string;
}

/** Nutzerdatensatz fuer die Anmeldung (auth.md §5, database.md §2.1). */
export interface AuthUser {
  id: number;
  username: string;
  role: "user" | "admin";
  /** scrypt-Hash im Format scrypt$N$r$p$<salt-base64>$<hash-base64> (auth.md §5). */
  passwordHash: string;
}

/** Sitzungs-Speicher (auth.md §5: nur der SHA-256 des Tokens, Ablauf). */
export interface SessionStore {
  create(session: {
    userId: number;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  findByTokenHash(
    tokenHash: string
  ): Promise<{ userId: number; expiresAt: Date } | null>;
  deleteByTokenHash(tokenHash: string): Promise<void>;
  deleteByUserId(userId: number): Promise<void>;
}

/** JWT-Konfiguration des Frontend (auth.md §4/§9, ADR-013). */
export interface JwtOptions {
  signingKeyPem: string;
  keyId: string;
  issuer?: string;
  ttlSeconds?: number;
}

/** Auth-Abhaengigkeiten des Frontend im AUTH_MODE=session (auth.md). */
export interface AuthDeps {
  findUser(username: string): Promise<AuthUser | null>;
  sessions: SessionStore;
  jwt: JwtOptions;
  now(): Date;
  secureCookies?: boolean;
  sessionTtlMinutes?: number;
}

/** Abhaengigkeiten des Frontend-App-Factories (kontrolliert ersetzbar). */
export interface FrontendDeps {
  calculate(
    req: CalculationInput,
    auth?: CallAuth
  ): Promise<{ status: string }>;
  readHistory(beforeSeq?: number, userId?: number): Promise<ResultPayload[]>;
  resultStore: ResultStore;
  authMode: "off" | "session";
  auth?: AuthDeps;
  tls?: TlsOptions;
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
