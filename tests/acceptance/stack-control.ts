// TASK-7: Steuerung des echten Vier-Prozess-Stacks über die Projekt-Skripte.
// Start: scripts/run.sh (Container + beide Dienste), Migration über
// scripts/db-migrate.sh. Ausfälle: Broker über die Helfer aus scripts/lib.sh
// (stop_mqtt/start_mqtt), Dienste über SIGTERM und denselben Startbefehl,
// den run.sh benutzt (npx tsx <entry>). SQL nur über psql im Container
// (Unix-Socket, Trust-Auth, wie scripts/lib.sh psql_in_container).
// Alle Laufzeitdaten und Logs bleiben unter der Git-Wurzel (tmp/).
//
// TASK-52 (ADR-018): Das Frontend lauscht ausschließlich per HTTPS. Die
// Stack-Steuerung erzeugt das selbstsignierte Zertifikat vor dem Start über
// scripts/gen-tls-cert.sh und spricht den Dienst über https:// an.
import { spawn, execFile, execFileSync } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { promisify } from "node:util";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import { repoRoot } from "../unit/backend/spec-source.js";
import { GRPC_PORT } from "../unit/backend/grpc-config.js";

const execFileAsync = promisify(execFile);

// TASK-52, NUR für die Tests: Das Stack-Zertifikat ist selbstsigniert und
// würde von Node-fetch (undici) sonst abgelehnt. Die Zertifikatsprüfung wird
// deshalb ausschließlich im Testprozess deaktiviert — Produktivcode und
// Betriebsskripte setzen diese Variable nie.
process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = "0";

export const LOOPBACK = "127.0.0.1";
export const FRONTEND_PORT = 8150;
// Das Backend spricht gRPC auf Port 8151 (ADR-015); einen HTTP-Port gibt es
// seit TASK-46 nicht mehr. Die Zahl kommt aus grpc-config.ts, damit
// Stack-Steuerung und Vertragstests dieselbe Quelle nutzen.
export const BACKEND_GRPC_PORT = GRPC_PORT;
export const BACKEND_GRPC_ADDRESS = `${LOOPBACK}:${GRPC_PORT}`;
export const MQTT_PORT = 1883;
// TASK-52 (ADR-018): Die WebUI ist ausschließlich über HTTPS erreichbar.
export const FRONTEND_URL = `https://${LOOPBACK}:${FRONTEND_PORT}`;
export const MQTT_URL = `mqtt://${LOOPBACK}:${MQTT_PORT}`;
export const PG_CONTAINER = "taschenrechner-pg";
export const MQTT_CONTAINER = "taschenrechner-mosquitto";
export const BACKEND_ENTRY = "src/backend/src/index.ts";
export const FRONTEND_ENTRY = "src/frontend/src/index.ts";
export const RESULT_TOPIC = "taschenrechner/result";

// TASK-52: Zertifikat und Schlüssel liegen unter config/tls der Git-Wurzel
// (gitignored, wird zur Laufzeit erzeugt). Die Pfade werden explizit gesetzt,
// damit Worktree- und Haupt-Checkout-Läufe dasselbe Material nutzen: der
// Bootstrap-Default nimmt die Haupt-Git-Wurzel, das Erzeugungsskript legt
// relativ zu seiner eigenen Position ab.
const TLS_DIR = path.join(repoRoot, "config", "tls");
const TLS_CERT_PATH = path.join(TLS_DIR, "cert.pem");
const TLS_KEY_PATH = path.join(TLS_DIR, "key.pem");

const LOG_DIR = path.join(repoRoot, "tmp", "acceptance");

export function openLog(name: string): number {
  fs.mkdirSync(LOG_DIR, { recursive: true });
  return fs.openSync(path.join(LOG_DIR, `${name}.log`), "a");
}

export function sleep(ms: number): Promise<void> {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

// Pollt eine Bedingung bis zum Timeout; wirft mit sprechender Meldung.
export async function waitFor(
  predicate: () => Promise<boolean> | boolean,
  timeoutMs: number,
  what: string,
  intervalMs = 250
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    if (await predicate()) return;
    if (Date.now() >= deadline) {
      throw new Error(`Timeout nach ${timeoutMs} ms: ${what}`);
    }
    await sleep(intervalMs);
  }
}

export function tcpUp(port: number): Promise<boolean> {
  return new Promise(function (resolve) {
    const socket = net.connect({ host: LOOPBACK, port });
    const done = function (up: boolean): void {
      socket.destroy();
      resolve(up);
    };
    socket.setTimeout(1000, function () {
      done(false);
    });
    socket.once("connect", function () {
      done(true);
    });
    socket.once("error", function () {
      done(false);
    });
  });
}

export async function containerExists(name: string): Promise<boolean> {
  try {
    await execFileAsync("podman", ["container", "exists", name]);
    return true;
  } catch {
    return false;
  }
}

// SQL über psql im Container — exakt der Pfad aus scripts/lib.sh
// (psql_in_container): Unix-Socket, Trust-Auth, kein Passwort, kein TCP.
export async function psql(sql: string): Promise<string> {
  const { stdout } = await execFileAsync(
    "podman",
    [
      "exec",
      PG_CONTAINER,
      "psql",
      "-h",
      "/var/run/postgresql",
      "-p",
      "55432",
      "-U",
      "postgres",
      "-d",
      "taschenrechner",
      "--no-password",
      "--no-psqlrc",
      "-v",
      "ON_ERROR_STOP=1",
      "-Atc",
      sql,
    ],
    { timeout: 30000 }
  );
  return stdout.trim();
}

export async function migrate(): Promise<void> {
  // Trust-Auth verbietet Passwörter: die Variablen dürfen nicht geerbt
  // werden (db-migrate.sh lehnt sie sonst ab).
  const env = { ...process["env"] };
  delete env["PGPASSWORD"];
  delete env["PGPASSFILE"];
  await execFileAsync("bash", ["scripts/db-migrate.sh"], {
    cwd: repoRoot,
    env,
    timeout: 60000,
  });
}

// Ruft einen Helfer aus scripts/lib.sh auf (z. B. stop_mqtt, start_mqtt).
export async function libCall(fn: string): Promise<void> {
  await execFileAsync("bash", ["-c", `source scripts/lib.sh && ${fn}`], {
    cwd: repoRoot,
    timeout: 60000,
  });
}

export async function requirePodman(): Promise<void> {
  await execFileAsync("podman", ["--version"], { timeout: 30000 });
}

// Die gepinnten Images müssen lokal vorliegen (Offline-Betrieb, AC #4);
// ein Pull wäre ein Internetzugriff und ist nicht erlaubt.
export async function requireImages(): Promise<void> {
  for (const image of await pinnedImages()) {
    await execFileAsync("podman", ["image", "inspect", image], {
      timeout: 30000,
    });
  }
}

export async function pinnedImages(): Promise<string[]> {
  const { stdout } = await execFileAsync(
    "bash",
    [
      "-c",
      'source scripts/lib.sh && printf "%s\\n%s\\n" "$POSTGRES_IMAGE" "$MOSQUITTO_IMAGE"',
    ],
    { cwd: repoRoot, timeout: 30000 }
  );
  return stdout.trim().split("\n");
}

// TASK-47: Der Produktions-Default ist AUTH_MODE=session. Die Abnahmetests
// AC-1 bis AC-8 prüfen anonym gegen den echten Stack; die Auth-Flüsse decken
// TASK-49 (Robot) und die Auth-Unit-Tests ab. Deshalb bekommt jeder vom Test
// gestartete Stack-Prozess explizit AUTH_MODE=off. Geerbte JWT_*-Variablen
// werden entfernt, damit sie die Off-Kopplung nicht zum Abbruch bringen
// (tests/unit/*/auth-mode-consistency.test.ts). Die Umgebung des Vitest-
// Prozesses selbst bleibt unverändert — nichts zu restaurieren.
function stackEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process["env"],
    AUTH_MODE: "off",
    // TASK-52: geerbte TLS_*-Werte überschreiben — Supervisor und selbst
    // gestartete Dienste nutzen genau das von ensureTlsCert() erzeugte
    // Material, unabhängig von der Umgebung des Aufrufers.
    TLS_CERT_PATH,
    TLS_KEY_PATH,
  };
  for (const key of Object.keys(env)) {
    if (key.startsWith("JWT_")) delete env[key];
  }
  return env;
}

// TASK-52: Erzeugt das selbstsignierte TLS-Zertifikat, falls es fehlt
// (scripts/gen-tls-cert.sh überschreibt Vorhandenes nie). TLS_DIR wird
// explizit gesetzt, damit ein geerbter Wert das Material nicht woanders
// ablegt. Scheitert das Skript (Exit != 0), wirft execFileSync und der
// Stack-Start bricht ab, statt ohne Zertifikat loszulaufen.
export function ensureTlsCert(): void {
  execFileSync("bash", ["scripts/gen-tls-cert.sh"], {
    cwd: repoRoot,
    env: { ...process["env"], TLS_DIR },
    timeout: 60000,
  });
}

export function startSupervisor(): ChildProcess {
  ensureTlsCert();
  const fd = openLog("run");
  const child = spawn("bash", ["scripts/run.sh"], {
    cwd: repoRoot,
    env: stackEnv(),
    stdio: ["ignore", fd, fd],
  });
  fs.closeSync(fd);
  return child;
}

export async function stopSupervisor(child: ChildProcess): Promise<void> {
  if (child.exitCode === null && child.signalCode === null) {
    child.kill("SIGTERM");
    await waitFor(
      function () {
        return child.exitCode !== null || child.signalCode !== null;
      },
      45000,
      "run.sh beendet sich nicht"
    );
  }
  await waitFor(
    async function () {
      return (
        !(await containerExists(PG_CONTAINER)) &&
        !(await containerExists(MQTT_CONTAINER))
      );
    },
    30000,
    "Container wurden nicht abgeräumt"
  );
  for (const port of [FRONTEND_PORT, BACKEND_GRPC_PORT, MQTT_PORT]) {
    await waitFor(
      async function () {
        return !(await tcpUp(port));
      },
      15000,
      `Port ${port} bleibt belegt`
    );
  }
}

// Findet die Prozesse eines Dienstes über /proc (cmdline enthält den
// Einstiegspfad, den run.sh an npx tsx übergibt).
export function servicePids(entry: string): number[] {
  const pids: number[] = [];
  for (const dir of fs.readdirSync("/proc")) {
    if (!/^\d+$/.test(dir)) continue;
    const pid = Number(dir);
    if (pid === process.pid) continue;
    let cmdline: string;
    try {
      cmdline = fs.readFileSync(`/proc/${dir}/cmdline`, "utf8");
    } catch {
      continue;
    }
    if (cmdline.split("\0").includes(entry)) pids.push(pid);
  }
  return pids;
}

export async function killService(entry: string, port: number): Promise<void> {
  for (const pid of servicePids(entry)) {
    try {
      process.kill(pid, "SIGTERM");
    } catch {
      // Prozess ist bereits beendet.
    }
  }
  await waitFor(
    async function () {
      return !(await tcpUp(port));
    },
    20000,
    `Dienst ${entry} gibt Port ${port} nicht frei`
  );
}

// Startet einen Dienst mit demselben Befehl, den scripts/run.sh benutzt —
// inklusive der anonymen Stack-Umgebung aus stackEnv() (TASK-47).
export function startService(entry: string, logName: string): ChildProcess {
  const fd = openLog(logName);
  const child = spawn("npx", ["tsx", entry], {
    cwd: repoRoot,
    env: stackEnv(),
    stdio: ["ignore", fd, fd],
    detached: true,
  });
  fs.closeSync(fd);
  return child;
}

// Signal an die Prozessgruppe, nicht nur an das direkte Kind: startService
// startet mit detached: true, das Kind ist also Gruppenführer (pgid = pid).
// Ein Signal an die negative PID trifft den npx-Wrapper UND den tsx-Prozess
// mit dem eigentlichen Server — auch wenn der Wrapper nichts weiterreicht.
// Fremde Prozesse liegen nicht in dieser Gruppe und werden nicht getroffen.
function signalGroup(child: ChildProcess, signal: NodeJS.Signals): void {
  const pid = child.pid;
  if (pid === undefined) return;
  try {
    process.kill(-pid, signal);
  } catch {
    // Gruppe existiert nicht mehr (ESRCH) — nichts zu beenden.
  }
}

export async function killOwned(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  signalGroup(child, "SIGTERM");
  await waitFor(
    function () {
      return child.exitCode !== null || child.signalCode !== null;
    },
    15000,
    "selbst gestarteter Dienst beendet sich nicht"
  ).catch(function () {
    signalGroup(child, "SIGKILL");
  });
}

export async function waitHttpStatus(
  url: string,
  status: number,
  timeoutMs: number
): Promise<void> {
  await waitFor(
    async function () {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
        return res.status === status;
      } catch {
        return false;
      }
    },
    timeoutMs,
    `HTTP ${status} von ${url}`
  );
}

// PostgreSQL bereit (Socket im Container), Migrationen angewendet,
// Frontend (History 200), Backend (gRPC-Port offen) und Broker (TCP)
// erreichbar.
export async function waitStackReady(): Promise<void> {
  await waitFor(
    async function () {
      try {
        return (await psql("SELECT 1")) === "1";
      } catch {
        return false;
      }
    },
    120000,
    "PostgreSQL nicht bereit"
  );
  await migrate();
  await waitHttpStatus(`${FRONTEND_URL}/api/history`, 200, 60000);
  await waitFor(
    function () {
      return tcpUp(BACKEND_GRPC_PORT);
    },
    60000,
    "Backend-gRPC nicht bereit"
  );
  await waitFor(
    function () {
      return tcpUp(MQTT_PORT);
    },
    30000,
    "Broker nicht bereit"
  );
}
