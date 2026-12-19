// TASK-35 A3: Verhalten von scripts/merge-task.sh.
// Das Skript kapselt den Merge in den dauerhaft dirty Haupt-Checkout:
// Sicherung nach tmp/merge-<id>/, Stash, `git merge --no-ff` mit Trailern,
// `git stash pop --index`, Statusvergleich.
//
// Jeder Testfall baut ein eigenes Wegwerf-Repository unter dem Projekt-tmp/
// (gitignored) und ruft das echte Skript dort auf. Es gibt keinen Zugriff auf
// das echte Projekt-Repository und keinen Netzwerkzugriff. Git-Identitaet und
// -Konfiguration kommen aus der Umgebung, damit weder die globale noch die
// System-Konfiguration des Rechners das Ergebnis beeinflusst.
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(
  new URL("../../scripts/merge-task.sh", import.meta.url)
);
const PROJECT_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const TMP_ROOT = join(PROJECT_ROOT, "tmp");
const hostEnv = process.env;

// Die Erfolgsmeldung des Skripts; ein bereits gemergter Branch darf sie nicht
// erzeugen.
const SUCCESS = /Merge erfolgreich/;

interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

interface Sandbox {
  dir: string;
  env: NodeJS.ProcessEnv;
}

const cleanup: string[] = [];

afterEach(() => {
  for (const path of cleanup.splice(0)) {
    rmSync(path, { recursive: true, force: true });
  }
});

function makeEnv(home: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    PATH: hostEnv.PATH ?? "",
    HOME: home,
    LANG: "C",
    LC_ALL: "C",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_TERMINAL_PROMPT: "0",
    GIT_AUTHOR_NAME: "Prover Test",
    GIT_AUTHOR_EMAIL: "prover@example.invalid",
    GIT_COMMITTER_NAME: "Prover Test",
    GIT_COMMITTER_EMAIL: "prover@example.invalid",
  };
  return env;
}

function git(cwd: string, env: NodeJS.ProcessEnv, ...args: string[]): string {
  const result = spawnSync("git", args, { cwd, env, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(
      `git ${args.join(" ")} fehlgeschlagen (${String(result.status)}): ${result.stderr ?? ""}`
    );
  }
  return result.stdout ?? "";
}

function runScript(cwd: string, env: NodeJS.ProcessEnv, args: string[]): Run {
  const result = spawnSync("bash", [SCRIPT, ...args], {
    cwd,
    env,
    encoding: "utf8",
    timeout: 20000,
  });
  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function commitFile(
  sandbox: Sandbox,
  relPath: string,
  content: string,
  message: string
): void {
  writeFileSync(join(sandbox.dir, relPath), content);
  git(sandbox.dir, sandbox.env, "add", "--", relPath);
  git(sandbox.dir, sandbox.env, "commit", "-q", "-m", message);
}

// Frisches Repository mit einem ersten Commit, damit Branches und Merges
// möglich sind. tmp/ ist ignoriert, weil das Skript dort seine Sicherung ablegt.
function createRepo(): Sandbox {
  mkdirSync(TMP_ROOT, { recursive: true });
  const home = mkdtempSync(join(TMP_ROOT, "merge-task-home-"));
  const dir = mkdtempSync(join(TMP_ROOT, "merge-task-test-"));
  cleanup.push(dir, home);
  const env = makeEnv(home);

  git(dir, env, "init", "-q", "-b", "main");
  writeFileSync(join(dir, ".gitignore"), "tmp/\n");
  writeFileSync(join(dir, "base.txt"), "original\n");
  git(dir, env, "add", "--", ".gitignore", "base.txt");
  git(dir, env, "commit", "-q", "-m", "initial");
  return { dir, env };
}

function stashList(sandbox: Sandbox): string {
  return git(sandbox.dir, sandbox.env, "stash", "list").trim();
}

describe("scripts/merge-task.sh", () => {
  describe("Aufrufargumente", () => {
    it("beendet ohne Argumente mit Exit 2 und Usage auf stderr", () => {
      const sandbox = createRepo();
      const run = runScript(sandbox.dir, sandbox.env, []);
      expect(run.status).toBe(2);
      expect(run.stderr).toMatch(/Aufruf/);
      expect(run.stdout).not.toMatch(/Aufruf/);
    });

    it("beendet mit einem Argument mit Exit 2", () => {
      const sandbox = createRepo();
      const run = runScript(sandbox.dir, sandbox.env, ["main"]);
      expect(run.status).toBe(2);
      expect(run.stderr).toMatch(/Aufruf/);
    });

    it("beendet mit leeren Argumenten mit Exit 2", () => {
      const sandbox = createRepo();
      const run = runScript(sandbox.dir, sandbox.env, ["", ""]);
      expect(run.status).toBe(2);
      expect(run.stderr).toMatch(/Aufruf/);
    });

    it("zeigt bei -h/--help die Usage auf stdout und endet mit Exit 0", () => {
      const sandbox = createRepo();
      for (const flag of ["-h", "--help"]) {
        const run = runScript(sandbox.dir, sandbox.env, [flag]);
        expect(run.status, flag).toBe(0);
        expect(run.stdout, flag).toMatch(/Aufruf/);
        expect(run.stderr, flag).toBe("");
      }
    });
  });

  it("verweigert den Aufruf in einem verlinkten Worktree mit Exit 1", () => {
    const sandbox = createRepo();
    const worktree = `${sandbox.dir}-wt`;
    cleanup.push(worktree);
    git(
      sandbox.dir,
      sandbox.env,
      "worktree",
      "add",
      "-q",
      worktree,
      "-b",
      "wt-branch"
    );

    const run = runScript(worktree, sandbox.env, ["main", "35"]);
    expect(run.status).toBe(1);
    expect(run.stderr).not.toBe("");
    // Kein Merge, kein Stash im Haupt-Checkout.
    expect(stashList(sandbox)).toBe("");
  });

  it("bricht bei unbekanntem Branch mit Exit 1 ab, ohne Stash anzulegen", () => {
    const sandbox = createRepo();
    writeFileSync(join(sandbox.dir, "base.txt"), "dirty\n");
    writeFileSync(join(sandbox.dir, "untracked.txt"), "untracked\n");
    const headBefore = git(sandbox.dir, sandbox.env, "rev-parse", "HEAD");

    const run = runScript(sandbox.dir, sandbox.env, ["gibt-es-nicht", "35"]);
    expect(run.status).toBe(1);
    expect(run.stderr).not.toBe("");
    expect(stashList(sandbox)).toBe("");
    expect(git(sandbox.dir, sandbox.env, "rev-parse", "HEAD")).toBe(headBefore);
  });

  it("mergt bei dreckigem Checkout und stellt den Arbeitsstand wieder her", () => {
    const sandbox = createRepo();
    git(sandbox.dir, sandbox.env, "checkout", "-q", "-b", "feature");
    commitFile(sandbox, "feature.txt", "feature\n", "feature work");
    git(sandbox.dir, sandbox.env, "checkout", "-q", "main");
    commitFile(sandbox, "main-only.txt", "main\n", "main advance");

    // Dreckiger Checkout: getrackte Aenderung plus unversionierte Datei.
    writeFileSync(join(sandbox.dir, "base.txt"), "changed by user\n");
    writeFileSync(join(sandbox.dir, "untracked.txt"), "untracked by user\n");

    const run = runScript(sandbox.dir, sandbox.env, ["feature", "35"]);

    expect(run.status).toBe(0);
    expect(run.stdout).toMatch(SUCCESS);
    // Merge-Commit mit zwei Eltern.
    const parents = git(
      sandbox.dir,
      sandbox.env,
      "rev-list",
      "--parents",
      "-n",
      "1",
      "HEAD"
    )
      .trim()
      .split(/\s+/);
    expect(parents).toHaveLength(3);
    // Stash ist wieder leer.
    expect(stashList(sandbox)).toBe("");
    // Fremde Aenderungen und unversionierte Datei sind unveraendert.
    expect(readFileSync(join(sandbox.dir, "base.txt"), "utf8")).toBe(
      "changed by user\n"
    );
    expect(readFileSync(join(sandbox.dir, "untracked.txt"), "utf8")).toBe(
      "untracked by user\n"
    );
    const status = git(sandbox.dir, sandbox.env, "status", "--porcelain");
    expect(status).toMatch(/base\.txt/);
    expect(status).toMatch(/untracked\.txt/);
    // Sicherung liegt unter tmp/merge-<id>/.
    expect(
      existsSync(join(sandbox.dir, "tmp", "merge-35", "status-before.txt"))
    ).toBe(true);
  });

  it("scheitert mit Exit 1 ohne Erfolgsmeldung, wenn der Branch bereits gemergt ist", () => {
    const sandbox = createRepo();
    git(sandbox.dir, sandbox.env, "checkout", "-q", "-b", "feature");
    commitFile(sandbox, "feature.txt", "feature\n", "feature work");
    git(sandbox.dir, sandbox.env, "checkout", "-q", "main");
    git(
      sandbox.dir,
      sandbox.env,
      "merge",
      "--no-ff",
      "-q",
      "feature",
      "-m",
      "merge feature"
    );

    const run = runScript(sandbox.dir, sandbox.env, ["feature", "36"]);

    expect(run.status).toBe(1);
    expect(`${run.stdout}${run.stderr}`).not.toMatch(SUCCESS);
  });

  it("behält bei einem Merge-Konflikt den Stash und nennt git merge --abort", () => {
    const sandbox = createRepo();
    writeFileSync(join(sandbox.dir, "conflict.txt"), "base\n");
    git(sandbox.dir, sandbox.env, "add", "--", "conflict.txt");
    git(sandbox.dir, sandbox.env, "commit", "-q", "-m", "conflict base");

    git(sandbox.dir, sandbox.env, "checkout", "-q", "-b", "feature");
    commitFile(sandbox, "conflict.txt", "feature\n", "feature side");

    git(sandbox.dir, sandbox.env, "checkout", "-q", "main");
    commitFile(sandbox, "conflict.txt", "main\n", "main side");

    // Dreckiger Checkout, damit das Skript ueberhaupt einen Stash anlegt.
    writeFileSync(join(sandbox.dir, "base.txt"), "dirty\n");
    writeFileSync(join(sandbox.dir, "untracked.txt"), "untracked\n");

    const run = runScript(sandbox.dir, sandbox.env, ["feature", "37"]);

    expect(run.status).toBe(1);
    expect(`${run.stdout}${run.stderr}`).toMatch(/git merge --abort/);
    // Der Stash bleibt erhalten, damit die Arbeit nicht verloren geht.
    expect(stashList(sandbox)).not.toBe("");
  });
});
