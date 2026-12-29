// TASK-65.4.1: Betriebs-Vertragstests fuer die Runtime-Konfiguration
// (TASK-65.4.3, warden). Quellen: docs/specs/database.md §2/§2.1/§5,
// docs/specs/mqtt.md §1, ADR-002, ADR-018, docs/auth.md §7/§9,
// docs/security.md. Vertragsbasiert: FIXED-Semantik wird gepinnt,
// provisorische Details (TCP-Port 55432 nur Vorschlag) nicht.
// RED: config/ und die Beispiel-Umgebungsdatei fehlen noch (TASK-65.4.3).
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

/**
 * Versionierte Dateien unter config/ (git ls-files, TASK-65.4.5). Lokale
 * Laufzeit-Schluessel in gitignorierten Verzeichnissen (config/tls,
 * config/jwt-keys; .gitignore, ADR-018, auth.md §7) sind nicht versioniert
 * und werden nicht gescannt. Fehlt config/ im Index, ist die Liste leer;
 * die Erwartungen der Tests melden dann das fehlende Artefakt (RED).
 */
function configFiles(): { path: string; content: string }[] {
  const result = spawnSync("git", ["ls-files", "-z", "--", "config"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(
      `git ls-files -- config fehlgeschlagen (Exit ${result.status}): ${result.stderr}`
    );
  }
  return (result.stdout ?? "")
    .split("\0")
    .filter((rel) => rel.length > 0)
    .map((rel) => {
      const full = join(ROOT, rel);
      return { path: full, content: readFileSync(full, "utf8") };
    });
}

/**
 * Die versionierte Beispiel-Umgebungsdatei (Endung env.example, durch
 * .gitignore negiert; AGENTS.md Rolle warden). Sie enthaelt per Definition
 * keine echten Zugangsdaten (auth.md §9, security.md).
 */
function exampleEnvContent(): string {
  const name = readdirSync(ROOT).find((f) => f.endsWith("env.example"));
  if (!name) {
    throw new Error(
      "Beispiel-Umgebungsdatei (Endung env.example) fehlt unter der Projektwurzel (TASK-65.4.3)"
    );
  }
  return readFileSync(join(ROOT, name), "utf8");
}

function migrationsSql(): string {
  const dir = join(ROOT, "config", "migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql"));
  expect(files.length).toBeGreaterThan(0);
  return files.map((f) => readFileSync(join(dir, f), "utf8")).join("\n");
}

function createTableBlock(sql: string, table: string): string {
  const pattern = new RegExp(
    `create\\s+table\\s+(?:if\\s+not\\s+exists\\s+)?(?:\\w+\\.)?${table}\\s*\\(([\\s\\S]*?)\\)\\s*;`,
    "i"
  );
  const match = pattern.exec(sql);
  expect(
    match,
    `CREATE TABLE ${table} fehlt in den Migrationen`
  ).not.toBeNull();
  return (match as RegExpExecArray)[1];
}

describe("config/Migrationen (database.md §2/§2.1, RED)", function () {
  it("calculation: seq-Identity PK, request_id UNIQUE, Operanden-Checks, user_id nullable", function () {
    const block = createTableBlock(migrationsSql(), "calculation");
    expect(block).toMatch(/seq\s+bigint\s+generated\s+always\s+as\s+identity/i);
    expect(block).toMatch(/primary\s+key/i);
    expect(block).toMatch(/request_id\s+uuid/i);
    expect(block).toMatch(/unique/i);
    expect(block).toMatch(/operand_a/i);
    expect(block).toMatch(/operand_b/i);
    expect(block).toMatch(/between\s+1\s+and\s+9999/i);
    expect(block).toMatch(/'\+'/);
    expect(block).toMatch(/'-'/);
    expect(block).toMatch(/'\*'/);
    expect(block).toMatch(/'\/'/);
    expect(block).toMatch(/result\s+bigint/i);
    expect(block).toMatch(/created_at\s+timestamptz/i);
    expect(block).toMatch(/user_id\s+bigint\s+references\s+users/i);
    const userIdLine = block.split("\n").find((line) => /user_id/i.test(line));
    expect(userIdLine).toBeDefined();
    expect(userIdLine).not.toMatch(/not\s+null/i);
  });

  it("users: username UNIQUE, password_hash (nur Hash), Rolle user/admin (database.md §2.1)", function () {
    const block = createTableBlock(migrationsSql(), "users");
    expect(block).toMatch(/username\s+text\s+not\s+null\s+unique/i);
    expect(block).toMatch(/password_hash\s+text\s+not\s+null/i);
    expect(block).toMatch(/role\s+text/i);
    expect(block).toMatch(/'user'/);
    expect(block).toMatch(/'admin'/);
  });

  it("sessions: token_hash UNIQUE, user_id FK, expires_at (database.md §2.1)", function () {
    const block = createTableBlock(migrationsSql(), "sessions");
    expect(block).toMatch(/token_hash\s+text\s+not\s+null\s+unique/i);
    expect(block).toMatch(
      /user_id\s+bigint\s+not\s+null\s+references\s+users/i
    );
    expect(block).toMatch(/on\s+delete\s+cascade/i);
    expect(block).toMatch(/expires_at\s+timestamptz\s+not\s+null/i);
  });
});

describe("config/Infrastruktur (ADR-002, mqtt.md §1, database.md §5, RED)", function () {
  it("Mosquitto: listener 1883 auf 127.0.0.1, anonym (mqtt.md §1)", function () {
    const files = configFiles();
    const broker = files.find((f) => /^\s*listener\s+1883\b/m.test(f.content));
    expect(
      broker,
      "Mosquitto-Konfiguration mit listener 1883 fehlt"
    ).toBeDefined();
    expect(broker?.content).toMatch(/127\.0\.0\.1/);
    expect(broker?.content).toMatch(/allow_anonymous\s+true/);
  });

  it("pg_hba: trust ohne Passwort-Methoden (Unix-Socket-Vertrag, database.md §5)", function () {
    const files = configFiles();
    const hba = files.find((f) => /pg_hba/.test(f.path));
    expect(hba, "pg_hba-Konfiguration fehlt unter config/").toBeDefined();
    const active = (hba?.content ?? "")
      .split("\n")
      .filter((line) => !/^\s*#/.test(line))
      .join("\n");
    expect(active).toMatch(/\btrust\b/);
    expect(active).not.toMatch(/\b(password|md5|scram-sha-256)\b/);
  });

  it("config/tls und config/jwt-keys sind nicht versioniert (ADR-018, auth.md §7)", function () {
    const result = spawnSync(
      "git",
      ["check-ignore", "config/tls/dev.crt", "config/jwt-keys/signing.pem"],
      { cwd: ROOT, encoding: "utf8" }
    );
    if (result.status !== 0) {
      throw new Error(
        "config/tls und config/jwt-keys sind nicht gitignored (TASK-65.4.3, ADR-018/auth.md §7)"
      );
    }
  });
});

describe("Beispiel-Umgebung und Secrets (auth.md §9, security.md, RED)", function () {
  it("Beispiel-Umgebungsdatei: vorhanden, nennt AUTH_MODE, keine echten Zugangsdaten", function () {
    const content = exampleEnvContent();
    expect(content).toMatch(/AUTH_MODE/);
    const secretAssignments = content
      .split("\n")
      .filter((line) =>
        /^\s*(SEED_ADMIN_PASSWORD|PGPASSWORD|PGPASSFILE)\s*=\s*\S/.test(line)
      );
    expect(secretAssignments).toEqual([]);
  });

  it("keine Secrets in Betriebsartefakten (scripts/, config/, Beispiel-Umgebung)", function () {
    // RED zuerst ueber die fehlenden Artefakte, dann die Inhaltspruefung.
    exampleEnvContent();
    const files = configFiles();
    const scripts = readdirSync(join(ROOT, "scripts"))
      .filter((f) => f.endsWith(".sh"))
      .map((f) => ({
        path: join(ROOT, "scripts", f),
        content: readFileSync(join(ROOT, "scripts", f), "utf8"),
      }));
    const all = [...files, ...scripts];
    const pem = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;
    const credentialUrl =
      /[A-Za-z][A-Za-z0-9+.-]*:\/\/[^/:@\s]+:[^/@\s]+@[^\s]+/;
    const assignment =
      /(password|passwd|api_key|apikey|secret|token)\s*[=:]\s*["']?[^"'\s]{8,}/i;
    const placeholder =
      /replace-me|changeme|example|dummy|placeholder|your-|xxx|\{\{|</i;
    const hits: string[] = [];
    for (const file of all) {
      for (const line of file.content.split("\n")) {
        if (placeholder.test(line)) {
          continue;
        }
        if (
          pem.test(line) ||
          credentialUrl.test(line) ||
          assignment.test(line)
        ) {
          hits.push(file.path);
          break;
        }
      }
    }
    expect(hits).toEqual([]);
  });
});
