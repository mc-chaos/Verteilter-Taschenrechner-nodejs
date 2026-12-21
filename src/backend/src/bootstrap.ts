// Produktiver Einstiegspunkt des Backends (TASK-7, Schritt 1): verdrahtet die
// Fabrik createSoapServer mit einem echten pg-Client über den Unix-Socket
// (Trust-Auth, ohne Passwort) und einem echten MQTT-Publisher gegen die
// Loopback-Adresse des Brokers. SIGINT/SIGTERM schließen alle Verbindungen
// und beenden den Prozess, damit keine hängenden Verbindungen zurückbleiben.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import mqtt from "mqtt";
import { createSoapServer } from "./index.js";
import type { BackendAuthOptions } from "./index.js";
import { createGrpcServer } from "./grpc-server.js";
import type {
  CalculateHandlerDeps,
  CalculationRecord,
  DbWriter,
  MqttPublisher,
} from "./service.js";

const { Client } = pg;

// INSERT inkl. RETURNING seq (database.md §3, ADR-006): die Identity-Spalte
// seq wird von der Datenbank vergeben und zurückgelesen. Als verketteter
// String statt Mehrzeilen-Template, damit die Einrückung editorconfig-konform
// bleibt (editorconfig-checker prüft führenden Whitespace in Template-Inhalten).
const INSERT_CALCULATION_SQL =
  "INSERT INTO calculation (request_id, operand_a, operand_b, operator, result, created_at) " +
  "VALUES ($1, $2, $3, $4, $5, $6) RETURNING seq";

const INSERT_CALCULATION_USER_SQL =
  "INSERT INTO calculation (request_id, operand_a, operand_b, operator, result, created_at, user_id) " +
  "VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING seq";

const LOOPBACK = "127.0.0.1";
const DEFAULT_BACKEND_PORT = 8081;
// gRPC-Port des Backends (ADR-015, Projektblock 8150-8159).
const DEFAULT_BACKEND_GRPC_PORT = 8151;
const DEFAULT_PGPORT = 55432;
const DEFAULT_PGUSER = "postgres";
const DEFAULT_PGDATABASE = "taschenrechner";
const DEFAULT_MQTT_URL = `mqtt://${LOOPBACK}:1883`;

// PGHOST-Default wie scripts/lib.sh (MAIN_ROOT): <Git-Wurzel des
// Haupt-Checkouts>/tmp/pg. Der Unix-Socket muss unter der Haupt-Git-Wurzel
// liegen, weil Worktree-Pfade die 107-Byte-Grenze des AF_UNIX-Pfads sprengen
// können (ADR-002). git rev-parse --git-common-dir liefert den gemeinsamen
// .git-Pfad; dessen Elternverzeichnis ist die Haupt-Git-Wurzel.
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

// AUTH_MODE=session aktiviert die Token-Prüfung am SOAP-Endpoint. Der
// öffentliche Schlüssel kommt aus JWT_PUBLIC_KEY_PATH (config/jwt-keys/ ist
// gitignored); Issuer und Audience müssen zum Frontend passen.
//
// Ist das Frontend im Session-Modus (Signal: JWT_PUBLIC_KEY_PATH gesetzt),
// das Backend aber off, bricht der Start ab: Sonst würde das Backend jede
// Rechnung ablehnen, die das Frontend mit einem Token schickt.
export function resolveBackendAuth(
  env: NodeJS.ProcessEnv
): BackendAuthOptions | undefined {
  const mode = env["AUTH_MODE"] ?? "off";
  const publicKeyPath = env["JWT_PUBLIC_KEY_PATH"];
  if (mode !== "session") {
    if (publicKeyPath !== undefined && publicKeyPath !== "") {
      throw new Error(
        `AUTH_MODE=${mode}, aber JWT_PUBLIC_KEY_PATH ist gesetzt: Das ` +
          "Frontend läuft vermutlich im Session-Modus. Frontend und Backend " +
          "müssen denselben AUTH_MODE nutzen (docs/auth.md)."
      );
    }
    return undefined;
  }
  if (publicKeyPath === undefined || publicKeyPath === "") {
    throw new Error(
      "JWT_PUBLIC_KEY_PATH fehlt (AUTH_MODE=session). Schlüssel: scripts/gen-jwt-keys.sh."
    );
  }
  return {
    publicKey: readFileSync(publicKeyPath, "utf8"),
    issuer: env["JWT_ISSUER"] ?? "http://localhost:8080",
    audience: env["JWT_AUDIENCE"] ?? "backend",
    ...(env["JWT_KID"] === undefined ? {} : { kid: env["JWT_KID"] }),
    maxLifetimeSeconds: Number(env["JWT_TTL_SECONDS"] ?? "60") + 2,
  };
}

export async function bootstrap(): Promise<void> {
  rejectPgPasswordEnv();

  const host = LOOPBACK;
  const port = envInt("BACKEND_PORT", DEFAULT_BACKEND_PORT);
  const grpcPort = envInt("BACKEND_GRPC_PORT", DEFAULT_BACKEND_GRPC_PORT);
  const pgHost = requireSocketPath(process.env["PGHOST"] ?? defaultPgHost());
  const pgPort = envInt("PGPORT", DEFAULT_PGPORT);
  const pgUser = process.env["PGUSER"] ?? DEFAULT_PGUSER;
  const pgDatabase = process.env["PGDATABASE"] ?? DEFAULT_PGDATABASE;
  const mqttUrl = requireLoopbackUrl(
    process.env["MQTT_URL"] ?? DEFAULT_MQTT_URL
  );

  const pgClient = new Client({
    host: pgHost,
    port: pgPort,
    user: pgUser,
    database: pgDatabase,
  });
  await pgClient.connect();

  const mqttClient = mqtt.connect(mqttUrl);

  const db: DbWriter = {
    async insert(record: CalculationRecord): Promise<{ seq: number }> {
      const values: unknown[] = [
        record.requestId,
        record.operandA,
        record.operandB,
        record.operator,
        record.result,
        record.timestamp,
      ];
      let text = INSERT_CALCULATION_SQL;
      if (record.userId !== undefined) {
        text = INSERT_CALCULATION_USER_SQL;
        values.push(record.userId);
      }
      const result = await pgClient.query(text, values);
      const seq = result.rows[0]?.seq;
      return { seq: Number(seq) };
    },
  };

  const publisher: MqttPublisher = {
    publish(topic, payload, options): Promise<void> {
      return new Promise<void>((resolve, reject) => {
        // AC-8: Ist der Broker nicht verbunden, schlägt der Publish sofort
        // fehl statt zu hängen; der DB-Record bleibt bestehen und das Ack
        // wird trotzdem gesendet (service.ts behandelt die Ablehnung).
        if (!mqttClient.connected) {
          reject(new Error("MQTT-Broker nicht verbunden"));
          return;
        }
        mqttClient.publish(topic, payload, options, (error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    },
  };

  const deps: CalculateHandlerDeps = {
    db,
    mqtt: publisher,
    now: () => new Date(),
  };

  const auth = resolveBackendAuth(process.env);
  const handle = await createSoapServer({
    port,
    deps,
    ...(auth === undefined ? {} : { auth }),
  });
  // Übergang (TASK-44): SOAP bleibt bis TASK-46 bestehen, weil das Frontend
  // den Altvertrag noch bis TASK-45 nutzt; der gRPC-Server läuft parallel.
  const grpcHandle = await createGrpcServer({ port: grpcPort, deps });

  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    void (async () => {
      console.log(`Backend beendet sich (${signal}) ...`);
      try {
        await handle.close();
      } catch (error) {
        console.error(
          "SOAP-Server konnte nicht sauber geschlossen werden:",
          error
        );
      }
      try {
        await grpcHandle.close();
      } catch (error) {
        console.error(
          "gRPC-Server konnte nicht sauber geschlossen werden:",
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

  console.log(`Backend lauscht auf http://${host}:${port}/soap/calculator`);
  console.log(`Backend gRPC lauscht auf ${host}:${grpcPort}`);
}
