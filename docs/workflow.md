# Workflow

[README](../README.md) → [docs/index.md](index.md) → **workflow.md**

Branches, Worktrees, Commits und lokale Integration. Verbindliche Regeln:
[AGENTS.md](../AGENTS.md).

## Branch und Worktree

Jede Änderung gehört zu einem Task und wird in einem eigenen Worktree auf
einem Feature-Branch bearbeitet. Das Branchmuster ab Projektstart lautet:

```text
^M[0-9]+(\.[0-9]+)?/task-[0-9]+(\.[0-9]+)?(-[a-z0-9-]+)?$
```

Beispiel: `M1/task-1-spezifikation`. Worktrees liegen innerhalb des
Repositorys unter `worktrees/`; Name und Branch sind identisch.

```bash
git worktree add worktrees/M1/task-1-spezifikation -b M1/task-1-spezifikation
```

## Commits

Commit-Nachrichten verwenden Conventional Commits:

```text
docs(specs): Anforderungen und Verträge übernehmen
```

Jeder Commit enthält die in `AGENTS.md` festgelegten `Role:`- und `Task:`
Trailer. Zulässige Typen und weitere Prozessregeln stehen in der
Projektrichtlinie.

## Integration ohne Remote

Das Repository hat kein Git-Remote; Pull Requests sind nicht möglich.
Nach bestandenen Gates wird der Task-Branch lokal mit
`git merge --no-ff <branch>` integriert. Review, Judge und sonstige Gates
bleiben verpflichtend. Details und Begründung: [ADR-004](adr/ADR-004-local-merge.md).

## Merge-Helfer

`scripts/merge-task.sh <branch> <task-id>` kapselt die Integration in den
Haupt-Checkout (Aufruf nicht aus einem Worktree):

1. Sicherung von Diffs und Status nach `tmp/merge-<task-id>/`,
2. Stash der Änderungen, nur wenn der Checkout dreckig ist,
3. `git merge --no-ff` mit `Role:`- und `Task:`-Trailern,
4. Stash-Pop,
5. Vergleich des Arbeitsbaum-Status vor und nach dem Lauf.

Exit-Codes: `0` Erfolg mit unverändertem Arbeitsstand, `1` Fehler (Merge,
Stash, Hook) – der Stash bleibt erhalten, `2` falsche Argumente, `3` Merge
erfolgreich, aber der Arbeitsstand weicht von der Sicherung ab. Exit `3`
tritt erst nach erfolgreichem Stash-Pop auf: Der Merge ist erfolgt und der
Stash weg; erhalten bleibt die Sicherung unter `tmp/merge-<task-id>/`.
Das Skript verwendet weder `--no-verify` noch `--force`.

## Abräumen nach dem Merge

Nach dem Merge wird der Worktree entfernt und der Branch gelöscht. Zwischen
beiden Schritten steht `git worktree prune`: Ein entferntes
Worktree-Verzeichnis bleibt sonst als prunable Eintrag in der
Git-Administration, und `git branch -d` verweigert dann das Löschen des
Branches.

```bash
git worktree remove worktrees/M1/task-1-spezifikation
# prunable Einträge entfernen, bevor der Branch gelöscht wird
git worktree prune
git branch -d M1/task-1-spezifikation
```

Ein Worktree mit nicht versionierten Änderungen wird nicht mit `--force`
entfernt; erst sichern, dann entfernen.

## Versionierung

SemVer ist verbindlich. In diesem Node.js-Projekt ist `package.json` die
Versionsquelle. Der Changelog folgt Keep a Changelog. Release-Tags verwenden
`v` gefolgt von der Projektversion. Release-Tooling ist nicht näher
festgelegt.

## Schreibhoheit

| Rolle | Schreibbereich |
|---|---|
| `orchestrator` | `AGENTS.md`, `backlog/**` |
| `governance` | `docs/`, `README.md`, `CHANGELOG.md`, `.agents/`, `CLAUDE.md` |
| `smith` | `src/**`, `package.json`, `package-lock.json`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc.json` |
| `prover` | `tests/**` |
| `warden` | `config/`, `scripts/`, `.githooks/`, `.tools/`, `opencode.jsonc`, `.megalinter.yaml`, `.yamllint`, `.markdownlint.yaml`, `.editorconfig`, `.gitignore`, `Makefile`, `VERSION`, `skills-lock.json` und die Beispielkonfiguration mit Endung `.example` |
| `backlog` | `backlog/` |

Der Rollenbereich wird nicht eigenmächtig überschritten. Änderungen über
mehrere Bereiche werden in getrennte Tasks aufgeteilt oder an die zuständige
Rolle zurückgegeben.

Der Orchestrator pflegt das Backlog über die CLI bzw. `scripts/backlog.sh`.

## Temporäre und persistente Dateien

Laufzeitdaten, Caches und temporäre Daten verbleiben im Projektbaum. Datenbank-
und Broker-Konfigurationen liegen unter `config/`; Betriebsaktionen erfolgen
über `scripts/`. Persistente Daten dürfen nicht in vergänglichen Task-Temp-
Verzeichnissen abgelegt werden.
