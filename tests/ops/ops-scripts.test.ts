// TASK-65.4.1: Betriebsskript-Vertragstests (TASK-65.4.3, warden).
// Skriptnamen aus TASK-65.4.3; Ports und Betriebsform aus ADR-002/ADR-015/
// ADR-016/ADR-018 und docs/architecture.md; Seed-Policy aus docs/auth.md §8.
// Sandbox-Tests laufen in Wegwerf-Verzeichnissen unter tmp/ (gitignored),
// nie im echten config/ oder scripts/ (Schreibhoheit prover: nur tests/**).
// RED: die Betriebsskripte fehlen noch (TASK-65.4.3).
import { spawnSync } from "node:child_process";
import { createPublicKey } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const TMP_ROOT = join(ROOT, "tmp");

/** Skriptliste aus TASK-65.4.3 (Beschreibung). */
const EXPECTED_SCRIPTS = [
  "lib.sh",
  "setup.sh",
  "run.sh",
  "db-migrate.sh",
  "seed-users.sh",
  "seed-robot-users.sh",
  "run-robot.sh",
  "smoke-runtime.sh",
  "gen-jwt-keys.sh",
  "gen-tls-cert.sh",
];

const cleanup: string[] = [];

afterEach(() => {
  for (const dir of cleanup.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function scriptPath(name: string): string {
  return join(ROOT, "scripts", name);
}

/** Liest das Skript (ENOENT = RED) und liefert den Inhalt. */
function readScript(name: string): string {
  return readFileSync(scriptPath(name), "utf8");
}

interface RunResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function run(
  command: string,
  args: string[],
  cwd: string,
  env?: NodeJS.ProcessEnv
): RunResult {
  const result = spawnSync(command, args, {
    cwd,
    env: env ?? process.env,
    encoding: "utf8",
    timeout: 30000,
  });
  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

/**
 * Wegwerf-Checkout: scripts/ wird kopiert, git init ermoeglicht
 * Skripten die Root-Erkennung ueber git rev-parse. Alles unter tmp/.
 */
function makeSandbox(prefix: string): string {
  const dir = mkdtempSync(join(TMP_ROOT, prefix));
  cleanup.push(dir);
  run("git", ["init", "-q", dir], dir);
  cpSync(join(ROOT, "scripts"), join(dir, "scripts"), { recursive: true });
  return dir;
}

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

describe("Betriebsskripte: Existenz und Lint (TASK-65.4.3, RED)", function () {
  it.each(EXPECTED_SCRIPTS)(
    "scripts/%s existiert, ist ausfuehrbar, bash -n und shellcheck sauber",
    function (name) {
      const content = readScript(name);
      expect(content.length).toBeGreaterThan(0);
      const mode = statSync(scriptPath(name)).mode;
      expect(mode & 0o111).toBeGreaterThan(0);
      const syntax = run("bash", ["-n", scriptPath(name)], ROOT);
      expect(syntax.status).toBe(0);
      const lint = run("shellcheck", ["-x", scriptPath(name)], ROOT);
      expect(lint.status, lint.stdout + lint.stderr).toBe(0);
    },
    30000
  );
});

describe("Stack-Start und Ports (ADR-002/015/016/018, architecture.md, RED)", function () {
  it("run.sh: Vier-Prozess-Stack — Apps auf dem Host, Infra in Podman, Ports 8150/8151", function () {
    const content = readScript("run.sh");
    expect(content).toMatch(/8150/);
    expect(content).toMatch(/8151/);
    expect(content).toMatch(/podman/);
    expect(content).toMatch(/mosquitto/i);
    expect(content).toMatch(/postgres/i);
    expect(content).toMatch(/\b(node|npm|tsx)\b/);
  });

  it("setup.sh: erzeugt das Entwicklungszertifikat und bereitet die DB vor (ADR-018)", function () {
    const content = readScript("setup.sh");
    expect(content).toMatch(/gen-tls-cert|config\/tls/);
    expect(content).toMatch(/db-migrate|migration/i);
  });

  it("db-migrate.sh: wendet die Migrationen aus config/ an (database.md §5)", function () {
    const content = readScript("db-migrate.sh");
    expect(content).toMatch(/migration/i);
    expect(content).toMatch(/psql|postgres/i);
  });

  it("smoke-runtime.sh: prueft HTTPS/8150, MQTT und PostgreSQL", function () {
    const content = readScript("smoke-runtime.sh");
    expect(content).toMatch(/https/);
    expect(content).toMatch(/8150/);
    expect(content).toMatch(/1883|mosquitto/i);
    expect(content).toMatch(/postgres|psql|socket/i);
  });
});

describe("seed-users.sh: Passwort-Policy (auth.md §8, RED)", function () {
  /** Fake-Werkzeuge: jeder Aufruf schreibt eine Marker-Datei. */
  function fakeBin(sandbox: string, marker: string): string {
    const bin = join(sandbox, "fake-bin");
    mkdirSync(bin, { recursive: true });
    for (const tool of ["psql", "node"]) {
      const file = join(bin, tool);
      writeFileSync(
        file,
        `#!/bin/sh\necho "${tool} aufgerufen" >> "${marker}"\nexit 97\n`
      );
      run("chmod", ["+x", file], sandbox);
    }
    return bin;
  }

  function sandboxPath(bin: string): string {
    const inherited = process.env["PATH"] ?? "";
    return `${bin}:${inherited}`;
  }

  it("Passwort unter 12 Zeichen: Abbruch mit Meldung, bevor DB/node erreicht wird", function () {
    readScript("seed-users.sh");
    const sandbox = makeSandbox("ops-seed-kurz-");
    const marker = join(sandbox, "marker.log");
    const bin = fakeBin(sandbox, marker);
    const result = run(
      "bash",
      [join(sandbox, "scripts", "seed-users.sh")],
      sandbox,
      {
        ...process.env,
        PATH: sandboxPath(bin),
        SEED_ADMIN_USERNAME: "admin",
        SEED_ADMIN_PASSWORD: "kurz",
      }
    );
    expect(result.status).not.toBe(0);
    expect(result.stdout + result.stderr).toMatch(/12|passwort|password/i);
    expect(existsSync(marker)).toBe(false);
  }, 30000);

  it("ohne SEED-Variablen: kein Admin, Erfolg, kein DB-Zugriff", function () {
    readScript("seed-users.sh");
    const sandbox = makeSandbox("ops-seed-leer-");
    const marker = join(sandbox, "marker.log");
    const bin = fakeBin(sandbox, marker);
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      PATH: sandboxPath(bin),
    };
    delete env.SEED_ADMIN_USERNAME;
    delete env.SEED_ADMIN_PASSWORD;
    const result = run(
      "bash",
      [join(sandbox, "scripts", "seed-users.sh")],
      sandbox,
      env
    );
    expect(result.status).toBe(0);
    expect(existsSync(marker)).toBe(false);
  }, 30000);
});

describe("Schluessel- und Zertifikatserzeugung (auth.md §7, ADR-018, RED)", function () {
  it("gen-tls-cert.sh: selbstsigniertes Zertifikat mit passendem Schluessel unter config/tls", function () {
    readScript("gen-tls-cert.sh");
    const sandbox = makeSandbox("ops-tls-");
    const result = run(
      "bash",
      [join(sandbox, "scripts", "gen-tls-cert.sh")],
      sandbox
    );
    expect(result.status, result.stdout + result.stderr).toBe(0);
    const tlsDir = join(sandbox, "config", "tls");
    const files = listFiles(tlsDir);
    const certFile = files.find((f) =>
      /BEGIN CERTIFICATE/.test(readFileSync(f, "utf8"))
    );
    const keyFile = files.find((f) =>
      /BEGIN [A-Z ]*PRIVATE KEY/.test(readFileSync(f, "utf8"))
    );
    expect(certFile, "Zertifikat fehlt unter config/tls").toBeDefined();
    expect(keyFile, "Schluessel fehlt unter config/tls").toBeDefined();
    const issuer = run(
      "openssl",
      ["x509", "-in", certFile as string, "-noout", "-issuer"],
      sandbox
    );
    const subject = run(
      "openssl",
      ["x509", "-in", certFile as string, "-noout", "-subject"],
      sandbox
    );
    expect(issuer.status).toBe(0);
    expect(subject.status).toBe(0);
    // selbstsigniert: issuer == subject
    expect(issuer.stdout.replace(/^issuer=/, "")).toBe(
      subject.stdout.replace(/^subject=/, "")
    );
    const certPub = run(
      "openssl",
      ["x509", "-in", certFile as string, "-noout", "-pubkey"],
      sandbox
    );
    const keyPub = run(
      "openssl",
      ["pkey", "-in", keyFile as string, "-pubout"],
      sandbox
    );
    expect(certPub.status).toBe(0);
    expect(keyPub.status).toBe(0);
    expect(certPub.stdout.trim()).toBe(keyPub.stdout.trim());
  }, 60000);

  it("gen-jwt-keys.sh: RS256-Paar unter config/jwt-keys, oeffentlicher Teil passt", function () {
    readScript("gen-jwt-keys.sh");
    const sandbox = makeSandbox("ops-jwt-");
    const result = run(
      "bash",
      [join(sandbox, "scripts", "gen-jwt-keys.sh")],
      sandbox
    );
    expect(result.status, result.stdout + result.stderr).toBe(0);
    const keyDir = join(sandbox, "config", "jwt-keys");
    const files = listFiles(keyDir);
    const signingFile = files.find((f) =>
      /BEGIN [A-Z ]*PRIVATE KEY/.test(readFileSync(f, "utf8"))
    );
    const publicFile = files.find((f) =>
      /BEGIN PUBLIC KEY/.test(readFileSync(f, "utf8"))
    );
    expect(
      signingFile,
      "Signaturschluessel fehlt unter config/jwt-keys"
    ).toBeDefined();
    expect(publicFile, "Public-Key fehlt unter config/jwt-keys").toBeDefined();
    const check = run(
      "openssl",
      ["pkey", "-in", signingFile as string, "-noout", "-check"],
      sandbox
    );
    expect(check.status).toBe(0);
    // RSA-Eigenschaft versions- und sprachunabhaengig pruefen: OpenSSL 4
    // liefert bei -check nur "Key is valid". Typ und Laenge (RS256, 2048 Bit,
    // auth.md §7) kommen aus node:crypto, nicht aus der Werkzeug-Ausgabe.
    const publicKey = createPublicKey(readFileSync(publicFile as string));
    expect(publicKey.asymmetricKeyType).toBe("rsa");
    expect(publicKey.asymmetricKeyDetails?.modulusLength).toBe(2048);
    const derived = run(
      "openssl",
      ["pkey", "-in", signingFile as string, "-pubout"],
      sandbox
    );
    expect(derived.status).toBe(0);
    expect(derived.stdout.trim()).toBe(
      readFileSync(publicFile as string, "utf8").trim()
    );
  }, 60000);
});

describe("doctor.sh (Regression, Auslieferungszustand)", function () {
  it("doctor.sh bleibt Exit 0 (Warnungen sind kein Fehler)", function () {
    // Bestehendes Verhalten (Skriptkopf): regressionssichernd, kein RED-Ziel.
    const result = run("bash", [scriptPath("doctor.sh")], ROOT);
    expect(result.status, result.stdout + result.stderr).toBe(0);
  }, 120000);
});
