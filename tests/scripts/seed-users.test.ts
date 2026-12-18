// TASK-31 N3: Passwort-Policy des Seed-Skripts.
// scripts/seed-users.sh muss ein zu kurzes SEED_ADMIN_PASSWORD (Mindestlaenge
// 12 Zeichen) mit einer Meldung und Exit != 0 ablehnen, bevor es die
// Datenbank anspricht. Ohne SEED_ADMIN_* bleibt das Skript ein No-op (Exit 0).
//
// Der Test startet das echte Shell-Skript, aber ohne DB: PGHOST zeigt auf
// einen nicht existierenden absoluten Socket-Pfad und PG_CONTAINER auf einen
// nicht existierenden Container. Ein versehentlicher DB-Zugriff scheitert
// dadurch sichtbar ("Container ... laeuft nicht"), statt echte Daten zu aendern.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(
  new URL("../../scripts/seed-users.sh", import.meta.url)
);
const SHORT = "kurz1"; // 5 Zeichen
const ELEVEN = "12345678901"; // 11 Zeichen
const TWELVE = "123456789012"; // 12 Zeichen

interface SeedRun {
  status: number | null;
  output: string;
}

function baseEnvironment(): Record<string, string> {
  const environment: Record<string, string> = {};
  // Nur unkritische Variablen durchreichen; keine Passwort-Variablen.
  for (const key of ["PATH", "HOME", "LANG", "LC_ALL"]) {
    const value = process.env[key];
    if (value !== undefined) {
      environment[key] = value;
    }
  }
  environment.PGHOST = "/nonexistent/seed-users-test-socket";
  environment.PG_CONTAINER = "seed-users-test-no-such-container";
  return environment;
}

function runSeed(overrides: Record<string, string> = {}): SeedRun {
  const result = spawnSync("bash", [SCRIPT], {
    env: { ...baseEnvironment(), ...overrides },
    encoding: "utf8",
    timeout: 5000,
  });
  return {
    status: result.status,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
  };
}

describe("scripts/seed-users.sh Passwort-Policy", () => {
  it("bricht bei zu kurzem Passwort mit Mindestlaenge ab, vor dem DB-Zugriff", () => {
    const run = runSeed({
      SEED_ADMIN_USERNAME: "admin",
      SEED_ADMIN_PASSWORD: SHORT,
    });
    expect(run.status).not.toBe(0);
    expect(run.output).toMatch(/mindestens 12/);
    expect(run.output).not.toMatch(/PostgreSQL-Container/);
  });

  it("ist ohne SEED_ADMIN_USERNAME/PASSWORD ein No-op mit Exit 0", () => {
    const run = runSeed();
    expect(run.status).toBe(0);
  });

  it("bricht bei 11 Zeichen ab, laesst 12 Zeichen an der Policy vorbei", () => {
    const eleven = runSeed({
      SEED_ADMIN_USERNAME: "admin",
      SEED_ADMIN_PASSWORD: ELEVEN,
    });
    expect(eleven.status).not.toBe(0);
    expect(eleven.output).toMatch(/mindestens 12/);
    expect(eleven.output).not.toMatch(/PostgreSQL-Container/);

    const twelve = runSeed({
      SEED_ADMIN_USERNAME: "admin",
      SEED_ADMIN_PASSWORD: TWELVE,
    });
    // Kommt an der Policy vorbei und scheitert erst am fehlenden Container.
    expect(twelve.status).not.toBe(0);
    expect(twelve.output).not.toMatch(/mindestens 12/);
    expect(twelve.output).toMatch(/PostgreSQL-Container/);
  });
});
