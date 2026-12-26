// TASK-29 (Review-Befund 9), fortgeschrieben für den gRPC-Pfad (TASK-46)
// und TASK-47 (Auth verpflichtend): harte AUTH_MODE-Kopplung zwischen
// Frontend und Backend. Ein Mismatch darf nicht nur warnen, sondern muss
// den Start mit einer eindeutigen Fehlkonfiguration abbrechen (docs/auth.md,
// Abschnitt "AUTH_MODE-Kopplung"). Seit TASK-47 ist der Default ohne
// AUTH_MODE "session": Ohne JWT_PUBLIC_KEY_PATH bricht der Start ab, mit
// gesetztem Public Key läuft er an (endet hier erst am fehlenden PG-Socket).
//
// Geprüft wird der Start des echten Backend-Einstiegs (npx tsx
// src/backend/src/index.ts) als Verhalten, nicht mehr die entfernte interne
// Funktion resolveBackendAuth. Die Konfigurationsprüfung muss VOR dem
// Aufbau der Verbindungen greifen; PGHOST zeigt deshalb auf einen nicht
// existierenden Socket, damit ein späterer DB-Fehler den AUTH_MODE-Fehler
// nicht verdeckt.
import { spawn } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { repoRoot } from "./spec-source.js";

interface BackendRun {
  exitCode: number | null;
  stderr: string;
  stdout: string;
}

// Startet den Backend-Einstieg mit exakt der übergebenen Umgebung und
// wartet auf das Ende des Prozesses. Der Prozess kann nicht hängen bleiben:
// die Konfigurationsprüfung greift vor jedem Listener, und die DB-Verbindung
// scheitert an einem nicht vorhandenen Socket.
function runBackend(overrides: Record<string, string>): Promise<BackendRun> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value === undefined) continue;
    if (key.startsWith("JWT_")) continue;
    if (key === "AUTH_MODE" || key === "PGPASSWORD" || key === "PGPASSFILE") {
      continue;
    }
    env[key] = value;
  }
  Object.assign(env, {
    PGHOST: path.join(repoRoot, "tmp", "kein-pg-socket"),
    PGPORT: "1",
    ...overrides,
  });

  return new Promise((resolve, reject) => {
    const child = spawn("npx", ["tsx", "src/backend/src/index.ts"], {
      cwd: repoRoot,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (exitCode) => {
      resolve({ exitCode, stderr, stdout });
    });
  });
}

const AUTH_ERROR = /AUTH_MODE|JWT_PUBLIC_KEY_PATH/;
// Wortlaut laut Spezifikation (TASK-47, docs/auth.md): der Default-Start
// ohne Schlüssel bricht mit genau dieser Meldung ab.
const MISSING_KEY_ERROR =
  "JWT_PUBLIC_KEY_PATH fehlt (AUTH_MODE=session). Schlüssel: scripts/gen-jwt-keys.sh.";

describe("AUTH_MODE-Kopplung Backend (gRPC-Pfad)", () => {
  it("bricht ab, wenn das Frontend session nutzt (Public Key gesetzt), das Backend aber off ist", async () => {
    const run = await runBackend({
      AUTH_MODE: "off",
      JWT_PUBLIC_KEY_PATH: path.join(repoRoot, "tmp", "nicht-gelesen.pem"),
    });
    expect(run.exitCode).not.toBe(0);
    expect(run.stderr).toMatch(AUTH_ERROR);
  }, 30000);

  it("bricht ohne AUTH_MODE (Default session) ohne JWT_PUBLIC_KEY_PATH mit der spezifizierten Meldung ab", async () => {
    const run = await runBackend({});
    expect(run.exitCode).not.toBe(0);
    expect(run.stderr).toContain(MISSING_KEY_ERROR);
  }, 30000);

  it("startet ohne AUTH_MODE (Default session) mit gesetztem Public Key ohne AUTH_MODE-Fehler", async () => {
    // Der Default mit Schlüssel ist konsistent: kein Kopplungs-Abbruch.
    // Der Prozess endet hier am nicht vorhandenen PG-Socket — aber eben
    // nicht mit einer AUTH_MODE-Meldung.
    const run = await runBackend({
      JWT_PUBLIC_KEY_PATH: path.join(repoRoot, "tmp", "nicht-gelesen.pem"),
    });
    expect(run.exitCode).not.toBe(0);
    expect(run.stderr).not.toMatch(AUTH_ERROR);
  }, 30000);

  it("bricht ab, wenn AUTH_MODE=session ohne JWT_PUBLIC_KEY_PATH läuft", async () => {
    const run = await runBackend({ AUTH_MODE: "session" });
    expect(run.exitCode).not.toBe(0);
    expect(run.stderr).toMatch(AUTH_ERROR);
  }, 30000);

  it("bricht im Off-Modus ohne Schlüsselvariablen nicht mit einem AUTH_MODE-Fehler ab", async () => {
    // Der Default-Start darf nicht an der Auth-Kopplung scheitern. Der
    // Prozess endet hier am nicht vorhandenen PG-Socket — aber eben
    // nicht mit einer AUTH_MODE-Meldung.
    const run = await runBackend({ AUTH_MODE: "off" });
    expect(run.exitCode).not.toBe(0);
    expect(run.stderr).not.toMatch(AUTH_ERROR);
  }, 30000);
});
