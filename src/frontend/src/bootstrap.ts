// Produktiver Einstiegspunkt des Frontends (TASK-7, Schritt 1): verdrahtet die
// Fabrik createFrontendService mit einem echten pg-Client für die History
// (Unix-Socket, Trust-Auth, ohne Passwort), einem echten MQTT-Subscriber
// gegen die Loopback-Adresse des Brokers, einem gRPC-Client gegen den
// Backend-Endpunkt (TASK-45, ADR-015) und dem publicDir src/frontend/public.
// SIGINT/SIGTERM schließen alle Verbindungen und beenden den Prozess.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import type { Client as PgClient } from "pg";
import mqtt from "mqtt";
import { createFrontendService } from "./index.js";
import { createGrpcCalculator } from "./grpc-calculator.js";
import type { HistoryPgClient, HistoryRow } from "./history-repository.js";
import { createJwtSigner } from "./auth-jwt.js";
import { createRateLimiter } from "./auth-rate-limit.js";
import { createSessionStore } from "./auth-session-store.js";
import type { SessionDao } from "./auth-session-store.js";
import { createUserResultStore } from "./result-ownership.js";
import type { AuthDependencies, AuthUserRepository } from "./app.js";

const { Client } = pg;

const LOOPBACK = "127.0.0.1";
const DEFAULT_FRONTEND_PORT = 8150;
const DEFAULT_PGPORT = 55432;
const DEFAULT_PGUSER = "postgres";
const DEFAULT_PGDATABASE = "taschenrechner";
const DEFAULT_MQTT_URL = `mqtt://${LOOPBACK}:1883`;
// Backend-gRPC-Endpunkt (ADR-015): Port 8151 im Projektblock 8150-8159.
const DEFAULT_BACKEND_GRPC_ADDRESS = `${LOOPBACK}:8151`;

// PGHOST-Default wie scripts/lib.sh (MAIN_ROOT): <Git-Wurzel des
// Haupt-Checkouts>/tmp/pg. Siehe backend/bootstrap.ts (ADR-002, 107-Byte-Grenze).
function defaultPgHost(): string {
  try {
    const commonDir = execFileSync("git", ["rev-parse", "--git-common-dir"], {
      encoding: "utf8",
    }).trim();
    const mainRoot = commonDir.startsWith(path.sep)
      ? path.dirname(commonDir)
      : path.resolve(process.cwd(), path.dirname(commonDir));
    return path.join(mainRoot, "tmp", "pg");
  } catch {
    return path.join(process.cwd(), "tmp", "pg");
  }
}

// Schlüsselablage (gitignored): standardmäßig config/jwt-keys unter der
// Haupt-Git-Wurzel, damit Haupt-Checkout und Worktrees dieselben Schlüssel
// sehen. JWT_KEY_DIR bzw. die expliziten Pfadvariablen überschreiben das.
function defaultKeyDir(): string {
  try {
    const commonDir = execFileSync("git", ["rev-parse", "--git-common-dir"], {
      encoding: "utf8",
    }).trim();
    const mainRoot = commonDir.startsWith(path.sep)
      ? path.dirname(commonDir)
      : path.resolve(process.cwd(), path.dirname(commonDir));
    return path.join(mainRoot, "config", "jwt-keys");
  } catch {
    return path.join(process.cwd(), "config", "jwt-keys");
  }
}

// TLS-Zertifikatsablage (gitignored): standardmäßig config/tls unter der
// Haupt-Git-Wurzel, damit Haupt-Checkout und Worktrees dasselbe Zertifikat
// sehen. TLS_CERT_PATH bzw. TLS_KEY_PATH überschreiben die Defaults.
function defaultTlsDir(): string {
  try {
    const commonDir = execFileSync("git", ["rev-parse", "--git-common-dir"], {
      encoding: "utf8",
    }).trim();
    const mainRoot = commonDir.startsWith(path.sep)
      ? path.dirname(commonDir)
      : path.resolve(process.cwd(), path.dirname(commonDir));
    return path.join(mainRoot, "config", "tls");
  } catch {
    return path.join(process.cwd(), "config", "tls");
  }
}

// TASK-52: Die WebUI ist ausschließlich über HTTPS erreichbar. Zertifikat und
// Schlüssel werden aus TLS_CERT_PATH/TLS_KEY_PATH geladen (Defaults: cert-
// bzw. key-Datei unter config/tls der Haupt-Git-Wurzel). Fehlen die Dateien,
// bricht der Start mit einem Hinweis auf scripts/gen-tls-cert.sh ab — im Stil
// der JWT-Schlüssel-Fehler.
function loadTlsMaterial(): { key: Buffer; cert: Buffer } {
  const tlsDir = defaultTlsDir();
  const certPath =
    process.env["TLS_CERT_PATH"] ?? path.join(tlsDir, "cert.pem");
  const keyPath = process.env["TLS_KEY_PATH"] ?? path.join(tlsDir, "key.pem");
  let key: Buffer;
  try {
    key = readFileSync(keyPath);
  } catch {
    throw new Error(
      `TLS_KEY_PATH=${keyPath} fehlt oder ist nicht lesbar. ` +
        "Zertifikat: scripts/gen-tls-cert.sh."
    );
  }
  let cert: Buffer;
  try {
    cert = readFileSync(certPath);
  } catch {
    throw new Error(
      `TLS_CERT_PATH=${certPath} fehlt oder ist nicht lesbar. ` +
        "Zertifikat: scripts/gen-tls-cert.sh."
    );
  }
  return { key, cert };
}

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isInteger(parsed) ? parsed : fallback;
}

// --- Sicherheits-Schranken (docs/security.md, scripts/db-migrate.sh) ---------
// Diese Prüfungen greifen VOR dem Erzeugen eines Clients, damit ein Abbruch
// keinen halb gestarteten Zustand hinterlässt (kein Listener, keine offene
// Verbindung). Sie erzwingen die verbindlichen Sicherheitsregeln, die die
// Betriebsskripte für ihre eigenen Verbindungen bereits durchsetzen.

// PGHOST muss ein absoluter Pfad sein: PostgreSQL wird ausschließlich über den
// Unix-Socket mit Trust-Auth angesprochen. Ein Wert ohne führenden Schrägstrich
// ist ein Hostname oder eine TCP-Adresse und wird abgelehnt.
function requireSocketPath(host: string): string {
  if (!host.startsWith("/")) {
    throw new Error(
      `PGHOST=${host} ist kein Unix-Socket-Pfad (TCP-Host nicht erlaubt). ` +
        "PostgreSQL wird ausschließlich über den Unix-Socket mit Trust-Auth " +
        "angesprochen (docs/security.md)."
    );
  }
  return host;
}

// PGPASSWORD/PGPASSFILE widersprechen der Trust-Auth über den Unix-Socket.
// node-postgres liest beide automatisch; sie werden deshalb aus der Umgebung
// entfernt und als Konfigurationsfehler abgelehnt, nicht stillschweigend
// ignoriert.
function rejectPgPasswordEnv(): void {
  const offending =
    process.env["PGPASSWORD"] !== undefined
      ? "PGPASSWORD"
      : process.env["PGPASSFILE"] !== undefined
        ? "PGPASSFILE"
        : null;
  delete process.env["PGPASSWORD"];
  delete process.env["PGPASSFILE"];
  if (offending !== null) {
    throw new Error(
      `${offending} ist gesetzt. Trust-Auth über den Unix-Socket verbietet ` +
        "Passwörter (docs/security.md)."
    );
  }
}

// Wie validate_loopback in scripts/lib.sh (NFR-06): ausschließlich 127.0.0.1
// ist erlaubt. Eine Nicht-Loopback-Adresse würde die ausgehende Verbindung
// (Rechenergebnisse bzw. Operanden) nach außen tragen.
function requireLoopbackUrl(value: string): string {
  let hostname: string;
  try {
    hostname = new URL(value).hostname;
  } catch {
    hostname = value;
  }
  if (hostname !== LOOPBACK) {
    throw new Error(
      `Ungültige Loopback-Adresse '${hostname}': erlaubt ist nur 127.0.0.1 ` +
        "(IPv4-Loopback, NFR-06, lokale Bindung)."
    );
  }
  return value;
}

// gRPC-Adressen haben die Form host:port statt einer URL. Geprüft wird der
// Host-Teil nach derselben Regel wie oben (NFR-06).
function requireLoopbackAddress(value: string): string {
  const hostname = value.split(":")[0];
  if (hostname !== LOOPBACK) {
    throw new Error(
      `Ungültige Loopback-Adresse '${hostname}': erlaubt ist nur 127.0.0.1 ` +
        "(IPv4-Loopback, NFR-06, lokale Bindung)."
    );
  }
  return value;
}

// AUTH_MODE-Kopplung zum Backend: Ist das Backend im Session-Modus
// (Signal: Schlüsselmaterial ist konfiguriert), das Frontend aber off, würde
// das Frontend keine Tokens ausstellen und das Backend jede Rechnung
// ablehnen. Deshalb bricht der Start bei dieser Fehlkonfiguration ab.
export function resolveFrontendAuthMode(
  env: NodeJS.ProcessEnv
): "session" | "off" {
  const mode = env["AUTH_MODE"] ?? "session";
  if (mode === "session") {
    return "session";
  }
  const keySignal = [
    "JWT_KEY_DIR",
    "JWT_SIGNING_KEY_PATH",
    "JWT_PUBLIC_KEY_PATH",
  ].find((name) => {
    const value = env[name];
    return value !== undefined && value !== "";
  });
  if (keySignal !== undefined) {
    throw new Error(
      `AUTH_MODE=${mode}, aber ${keySignal} ist gesetzt: Das Backend läuft ` +
        "vermutlich im Session-Modus. Frontend und Backend müssen denselben " +
        "AUTH_MODE nutzen (docs/auth.md)."
    );
  }
  return "off";
}

const PUBLIC_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "public"
);

interface AuthUserRow {
  id: string | number;
  username: string;
  role: string;
  password_hash: string;
}

interface SessionRow {
  token_hash: string;
  user_id: string | number;
  expires_at: Date;
}

// AUTH_MODE=session: Session-DAO, Nutzer-Repository, Fehlversuchs-Zähler und
// JWT-Signer werden aus der Umgebung aufgebaut. Die Schlüssel liegen außerhalb
// des Repos (config/jwt-keys ist gitignored).
function createAuthWiring(
  pgClient: PgClient,
  port: number
): {
  auth: AuthDependencies;
  userResults: ReturnType<typeof createUserResultStore>;
} {
  const keyDir = process.env["JWT_KEY_DIR"] ?? defaultKeyDir();
  const signingKeyPath =
    process.env["JWT_SIGNING_KEY_PATH"] ?? path.join(keyDir, "jwt-signing.key");
  const publicKeyPath =
    process.env["JWT_PUBLIC_KEY_PATH"] ?? path.join(keyDir, "jwt-public.pem");
  const signingKey = readFileSync(signingKeyPath);
  const publicKey = readFileSync(publicKeyPath, "utf8");
  const kid = process.env["JWT_KID"] ?? "default";
  const issuer = process.env["JWT_ISSUER"] ?? `http://localhost:${port}`;
  const sessionTtlSeconds = envInt("SESSION_TTL_MINUTES", 480) * 60;
  const jwtTtlSeconds = envInt("JWT_TTL_SECONDS", 60);

  const sessionDao: SessionDao = {
    async insert(record) {
      await pgClient.query(
        "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
        [record.tokenHash, record.userId, record.expiresAt]
      );
    },
    async findByTokenHash(tokenHash) {
      const result = await pgClient.query(
        "SELECT token_hash, user_id, expires_at FROM sessions WHERE token_hash = $1",
        [tokenHash]
      );
      const row = result.rows[0] as SessionRow | undefined;
      if (row === undefined) {
        return null;
      }
      return {
        tokenHash: row.token_hash,
        userId: Number(row.user_id),
        expiresAt: row.expires_at,
      };
    },
    async deleteByTokenHash(tokenHash) {
      await pgClient.query("DELETE FROM sessions WHERE token_hash = $1", [
        tokenHash,
      ]);
    },
    async deleteByUserId(userId) {
      await pgClient.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
    },
  };

  const sessions = createSessionStore(sessionDao, {
    ttlSeconds: sessionTtlSeconds,
  });

  const users: AuthUserRepository = {
    async findByUsername(username) {
      const result = await pgClient.query(
        "SELECT id, username, role, password_hash FROM users WHERE username = $1",
        [username]
      );
      const row = result.rows[0] as AuthUserRow | undefined;
      if (row === undefined) {
        return null;
      }
      return {
        id: Number(row.id),
        username: row.username,
        role: row.role,
        passwordHash: row.password_hash,
      };
    },
    async findById(id) {
      const result = await pgClient.query(
        "SELECT id, username, role FROM users WHERE id = $1",
        [id]
      );
      const row = result.rows[0] as AuthUserRow | undefined;
      if (row === undefined) {
        return null;
      }
      return { id: Number(row.id), username: row.username, role: row.role };
    },
  };

  const signer = createJwtSigner({
    signingKey,
    kid,
    issuer,
    audience: "backend",
    ttlSeconds: jwtTtlSeconds,
  });

  return {
    auth: {
      mode: "session",
      users,
      sessions,
      rateLimiter: createRateLimiter(),
      issuer,
      publicKey,
      kid,
      secureCookies: process.env["SESSION_COOKIE_SECURE"] === "true",
      signToken: (input) => signer(input),
    },
    userResults: createUserResultStore(),
  };
}

export async function bootstrap(): Promise<void> {
  rejectPgPasswordEnv();
  const authMode = resolveFrontendAuthMode(process.env);

  const host = LOOPBACK;
  const port = envInt("FRONTEND_PORT", DEFAULT_FRONTEND_PORT);
  const pgHost = requireSocketPath(process.env["PGHOST"] ?? defaultPgHost());
  const pgPort = envInt("PGPORT", DEFAULT_PGPORT);
  const pgUser = process.env["PGUSER"] ?? DEFAULT_PGUSER;
  const pgDatabase = process.env["PGDATABASE"] ?? DEFAULT_PGDATABASE;
  const mqttUrl = requireLoopbackUrl(
    process.env["MQTT_URL"] ?? DEFAULT_MQTT_URL
  );
  const grpcAddress = requireLoopbackAddress(
    process.env["BACKEND_GRPC_ADDRESS"] ?? DEFAULT_BACKEND_GRPC_ADDRESS
  );

  // TASK-52: TLS-Material wird VOR dem Erzeugen eines Clients geladen, damit
  // ein Abbruch keinen halb gestarteten Zustand hinterlässt.
  const tls = loadTlsMaterial();

  const pgClient = new Client({
    host: pgHost,
    port: pgPort,
    user: pgUser,
    database: pgDatabase,
  });

  // Die DB-Verbindung darf den Frontend-Start nicht verhindern (FR-16):
  // Bei nicht erreichbarer Datenbank liefert /api/history 503 (app.ts),
  // der Dienst selbst startet trotzdem.
  let dbConnected = false;
  try {
    await pgClient.connect();
    dbConnected = true;
  } catch (error) {
    console.error("PostgreSQL nicht erreichbar (History liefert 503):", error);
  }

  const mqttClient = mqtt.connect(mqttUrl, {
    reconnectPeriod: 1000,
    reconnectOnConnackError: true,
    resubscribe: true,
    clean: true,
  });

  const historyClient: HistoryPgClient = {
    async query(
      text: string,
      values?: unknown[]
    ): Promise<{ rows: HistoryRow[] }> {
      if (!dbConnected) {
        throw new Error("PostgreSQL nicht verbunden");
      }
      const result = await pgClient.query(text, values);
      return { rows: result.rows as HistoryRow[] };
    },
  };

  // Das Frontend ruft das Backend per gRPC auf (ADR-015). Der injizierte
  // Client erfüllt die calculate-Schnittstelle aus grpc-calculator.ts.
  const calculator = await createGrpcCalculator({ address: grpcAddress });

  const authWiring =
    authMode === "session"
      ? (() => {
          if (!dbConnected) {
            throw new Error(
              "AUTH_MODE=session benötigt eine erreichbare PostgreSQL-Datenbank."
            );
          }
          return createAuthWiring(pgClient, port);
        })()
      : undefined;

  const service = createFrontendService({
    calculator,
    pgClient: historyClient,
    mqttClient,
    publicDir: PUBLIC_DIR,
    tls,
    ...(authWiring === undefined
      ? {}
      : { auth: authWiring.auth, userResults: authWiring.userResults }),
  });

  await service.listen(port, host);

  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    void (async () => {
      console.log(`Frontend beendet sich (${signal}) ...`);
      try {
        await service.close();
      } catch (error) {
        console.error(
          "HTTP-Dienst konnte nicht sauber geschlossen werden:",
          error
        );
      }
      try {
        await mqttClient.endAsync();
      } catch (error) {
        console.error(
          "MQTT-Client konnte nicht sauber geschlossen werden:",
          error
        );
      }
      try {
        await pgClient.end();
      } catch (error) {
        console.error(
          "PostgreSQL-Client konnte nicht sauber geschlossen werden:",
          error
        );
      }
      process.exit(0);
    })();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  console.log(`Frontend lauscht auf https://${host}:${port}`);
}
