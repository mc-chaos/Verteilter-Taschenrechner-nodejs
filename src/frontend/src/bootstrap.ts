// Produktiver Einstiegspunkt des Frontends (TASK-7, Schritt 1): verdrahtet die
// Fabrik createFrontendService mit einem echten pg-Client für die History
// (Unix-Socket, Trust-Auth, ohne Passwort), einem echten MQTT-Subscriber
// gegen die Loopback-Adresse des Brokers, einem SOAP-Client gegen den
// Backend-Endpoint und dem publicDir src/frontend/public. SIGINT/SIGTERM
// schließen alle Verbindungen und beenden den Prozess.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import mqtt from "mqtt";
import { createFrontendService } from "./index.js";
import { createSoapCalculator } from "./soap-calculator.js";
import type { HistoryPgClient, HistoryRow } from "./history-repository.js";

const { Client } = pg;

const LOOPBACK = "127.0.0.1";
const DEFAULT_FRONTEND_PORT = 8080;
const DEFAULT_BACKEND_PORT = 8081;
const DEFAULT_PGPORT = 55432;
const DEFAULT_PGUSER = "postgres";
const DEFAULT_PGDATABASE = "taschenrechner";
const DEFAULT_MQTT_URL = `mqtt://${LOOPBACK}:1883`;
const DEFAULT_BACKEND_SOAP_URL = `http://${LOOPBACK}:${DEFAULT_BACKEND_PORT}/soap/calculator`;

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

// Byte-identische Backend-Kopie der WSDL (ADR-005). Der Pfad wird relativ zum
// Modul aufgelöst und funktioniert sowohl im Quell- als auch im dist-Layout
// (src/backend/wsdl/calculator.wsdl).
const WSDL_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "backend",
  "wsdl",
  "calculator.wsdl"
);

const PUBLIC_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "public"
);

export async function bootstrap(): Promise<void> {
  rejectPgPasswordEnv();

  const host = LOOPBACK;
  const port = envInt("FRONTEND_PORT", DEFAULT_FRONTEND_PORT);
  const pgHost = requireSocketPath(process.env["PGHOST"] ?? defaultPgHost());
  const pgPort = envInt("PGPORT", DEFAULT_PGPORT);
  const pgUser = process.env["PGUSER"] ?? DEFAULT_PGUSER;
  const pgDatabase = process.env["PGDATABASE"] ?? DEFAULT_PGDATABASE;
  const mqttUrl = requireLoopbackUrl(
    process.env["MQTT_URL"] ?? DEFAULT_MQTT_URL
  );
  const soapEndpoint = requireLoopbackUrl(
    process.env["BACKEND_SOAP_URL"] ?? DEFAULT_BACKEND_SOAP_URL
  );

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

  const soap = await createSoapCalculator({
    wsdl: WSDL_PATH,
    endpoint: soapEndpoint,
  });

  const service = createFrontendService({
    soap,
    pgClient: historyClient,
    mqttClient,
    publicDir: PUBLIC_DIR,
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

  console.log(`Frontend lauscht auf http://${host}:${port}`);
}
