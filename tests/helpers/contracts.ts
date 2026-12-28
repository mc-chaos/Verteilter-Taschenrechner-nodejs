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
  /**
   * AUTH_MODE=session: Nutzer aus dem geprueften Bearer-JWT (database.md §3,
   * ADR-013). Im Off-Modus nicht gesetzt (user_id bleibt NULL).
   */
  userId?: number;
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

/**
 * Traeger des Bearer-JWT fuer den gRPC-Aufruf (auth.md §4, ADR-013/ADR-015):
 * im Session-Modus pro Aufruf frisch erzeugt, als Metadatum
 * `authorization: Bearer <token>` an das Backend gegeben.
 */
export interface CallAuth {
  bearerToken: string;
}

/**
 * TLS-Material der Frontend-WebUI (ADR-018). Gesetzt = HTTPS (Produktionsmodus,
 * Zertifikat/Key aus TLS_CERT_PATH/TLS_KEY_PATH bzw. config/tls); fehlend =
 * HTTP auf ephemeralen Ports (Testmodus, ADR-010-Harness).
 */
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

/**
 * Sitzungs-Speicher (auth.md §5: nur der SHA-256 des Tokens, Ablauf).
 * Eine Session pro Nutzer erzwingt die Anwendung (database.md §2.1), nicht
 * der Speicher: die Anwendung entfernt beim Login die alte Session des
 * Nutzers (z. B. ueber deleteByUserId), bevor sie die neue anlegt.
 */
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
  /** RSA-Signaturschluessel (PKCS8-PEM); oeffentlicher Teil geht ins JWKS. */
  signingKeyPem: string;
  /** kid im JWT-Header und im JWKS. */
  keyId: string;
  /** iss; Default http://localhost:8150 (auth.md §9, bleibt trotz HTTPS). */
  issuer?: string;
  /** exp - iat in Sekunden; Default 60 (auth.md §4/§9). */
  ttlSeconds?: number;
}

/**
 * Auth-Abhaengigkeiten des Frontend im AUTH_MODE=session (auth.md).
 * Pflicht, wenn authMode="session"; die Zeitquelle now() treibt Session-TTL,
 * JWT-iat/exp und das Rate-Limit-Fenster deterministisch.
 */
export interface AuthDeps {
  findUser(username: string): Promise<AuthUser | null>;
  sessions: SessionStore;
  jwt: JwtOptions;
  now(): Date;
  /** SESSION_COOKIE_SECURE (auth.md §3/§9); Default false. */
  secureCookies?: boolean;
  /** SESSION_TTL_MINUTES (auth.md §9); Default 480. */
  sessionTtlMinutes?: number;
}

/** Abhaengigkeiten des Frontend-App-Factories (kontrolliert ersetzbar). */
export interface FrontendDeps {
  /**
   * gRPC-Client-Aufruf; Reject (Fault/Timeout/Transport) wird zu 502.
   * Im Session-Modus traegt der zweite Parameter das frische Bearer-JWT
   * (auth.md §4); im Off-Modus wird kein Token uebergeben.
   */
  calculate(
    req: CalculationInput,
    auth?: CallAuth
  ): Promise<{ status: string }>;
  /**
   * DB-Read (I-4); Reject wird zu 503 HISTORY_UNAVAILABLE. Im Session-Modus
   * gebunden auf die userId der Session (database.md §4: Maske user_id =
   * :userId); im Off-Modus ohne userId (Maske user_id IS NULL).
   */
  readHistory(beforeSeq?: number, userId?: number): Promise<ResultPayload[]>;
  resultStore: ResultStore;
  authMode: "off" | "session";
  /** Pflicht bei authMode="session"; im Off-Modus ohne Bedeutung. */
  auth?: AuthDeps;
  /** Gesetzt = HTTPS (ADR-018); fehlend = HTTP-Testmodus. */
  tls?: TlsOptions;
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
  /**
   * context.userId: im Session-Modus aus dem geprueften Bearer-JWT des
   * gRPC-Aufrufs (database.md §3); der Dienst schreibt ihn als user_id.
   * Ohne Auth (off) wird kein Kontext uebergeben.
   */
  calculate(
    req: CalculateRequest,
    context?: { userId: number }
  ): Promise<CalculateResponse>;
}

export interface BackendServiceModule {
  createCalculatorService(deps: BackendDeps): CalculatorService;
}

export interface GrpcServerHandle {
  port: number;
  close(): Promise<void>;
}

/**
 * Bearer-JWT-Pruefung des Backend (auth.md §4, database.md §6, ADR-013).
 * Optionen der Verifikation; audience Default "backend", Zeitquelle now()
 * fuer deterministische Tests, Toleranz fuer iat/nbf < 2 s (ADR-013).
 */
export interface TokenVerifierOptions {
  /** RSA-Public-Key (SPKI-PEM) des Frontend-Signaturschluessels. */
  publicKeyPem: string;
  /** Erwartete kid (auth.md §4: das Backend prueft kid). */
  keyId: string;
  /** Erwarteter iss. */
  issuer: string;
  /** Erwartetes aud; Default "backend" (ADR-013). */
  audience?: string;
  now?: () => Date;
}

/** Ergebnis erfolgreicher JWT-Pruefung: sub und jti (auth.md §4). */
export interface VerifiedClaims {
  userId: number;
  requestId: string;
}

/**
 * Modul src/backend/src/auth-verify.ts (ADR-014-Nachtrag): prueft Signatur
 * (RS256), alg, kid, typ (at+jwt), aud, iss, iat/nbf mit Toleranz, exp und
 * eine Lebensdauer-Obergrenze. Reject bei fehlendem/ungueltigem Token;
 * database.md §6: das Backend antwortet ohne gueltiges Token mit 401
 * (gRPC-Abbildung UNAUTHENTICATED).
 */
export interface AuthVerifyModule {
  verifyBearerToken(
    authorization: string | undefined,
    options: TokenVerifierOptions
  ): Promise<VerifiedClaims>;
}

export interface GrpcServerOptions {
  /**
   * Gesetzt = AUTH_MODE=session: jeder Calculate-Aufruf braucht ein gueltiges
   * Bearer-JWT in den Metadaten (authorization). Ohne gueltiges Token:
   * Status UNAUTHENTICATED, kein Insert/Publish (database.md §6).
   */
  auth?: TokenVerifierOptions;
}

export interface GrpcServerModule {
  /**
   * Bindet ausschliesslich an 127.0.0.1 (NFR-06, localhost-only); Port 0 =
   * ephemeral. Ein Dienstfehler (Validierung, Insert-Fehler inkl. 23505)
   * wird als gRPC-Status != OK gemeldet; die konkrete Code-Abbildung ist an
   * den Council delegiert (ADR-015). Publish-Fehler bleiben nicht fatal (AC-8).
   * options.auth aktiviert die Bearer-JWT-Pruefung (TASK-65.4.2).
   */
  startGrpcServer(
    service: CalculatorService,
    port: number,
    options?: GrpcServerOptions
  ): Promise<GrpcServerHandle>;
}

/**
 * Modul src/frontend/src/auth-password.ts (auth.md §5): scrypt mit 16-Byte-
 * Salt und 32-Byte-Digest, Format scrypt$N$r$p$<salt-base64>$<hash-base64>.
 * Neue Hashes: OWASP N=2^17, r=8, p=1 mit explizitem maxmem; verify liest
 * N, r, p aus dem gespeicherten Hash (Bestandshashes bleiben gueltig).
 */
export interface AuthPasswordModule {
  hashPassword(password: string): Promise<string>;
  verifyPassword(password: string, storedHash: string): Promise<boolean>;
}

/**
 * Modul src/frontend/src/auth-rate-limit.ts (auth.md §11): zwei getrennte
 * Zaehler je Schluessel (user:<sha256-hex> bzw. ip:<adresse>), Defaults
 * 5 Fehlversuche in 60 s, Map begrenzt auf maxKeys (Default 10000).
 * Verdraengung: zuerst abgelaufene Fenster, dann aeltester nicht gesperrter
 * Eintrag, zuletzt aeltester gesperrter Eintrag (TASK-32).
 */
export interface RateLimiterOptions {
  /** Default 5 (auth.md §11). */
  maxAttempts?: number;
  /** Fenstergroesse in ms; Default 60000. */
  windowMs?: number;
  /** Default 10000. */
  maxKeys?: number;
  now?: () => Date;
}

export interface RateLimiter {
  /** true, wenn der Schluessel im Fenster das Limit erreicht hat. */
  isBlocked(key: string): boolean;
  /** Registriert einen Fehlversuch (Username-Pfad: sofort reserviert). */
  recordFailure(key: string): void;
  /** Erfolg setzt den Zaehler zurueck (auth.md §11: nur Username). */
  reset(key: string): void;
  /** Beobachtung fuer die Speicherbegrenzung: Eintrag vorhanden? */
  has(key: string): boolean;
}

export interface RateLimiterModule {
  createRateLimiter(options?: RateLimiterOptions): RateLimiter;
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
