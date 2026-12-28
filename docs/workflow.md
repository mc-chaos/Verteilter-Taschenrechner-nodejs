# Workflow

[README](../README.md) → [docs/index.md](index.md) → **workflow.md**

Branches, Worktrees, Commits, Pull Requests und Synchronisation. Verbindliche
Regeln: [AGENTS.md](../AGENTS.md).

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

## Integration per Pull Request

Der Standardweg führt über einen Pull Request nach `origin/main`:

1. Den Task-Branch zum Remote pushen.
2. Einen Pull Request nach `origin/main` erstellen.
3. Nach bestandenen Gates und abgeschlossenem Review den Pull Request auf
    GitHub mergen.
4. `main` im lokalen Haupt-Checkout aktualisieren:

    ```bash
    git pull --ff-only origin main
    ```

Pushes gehören zum normalen Workflow. Direkte Commits und Pushes auf `main`
sind verboten. GitHub-Branch-Protection, der lokale pre-push-Hook und der
pre-commit-Schutz blockieren direkte Änderungen an `main`; Merge-Commits aus
`git merge` bleiben erlaubt. Der konkrete Schutz ist in
[ADR-019](adr/ADR-019-pr-workflow-und-remote-sync.md) beschrieben.

## Synchronisation vor einem Meilenstein

`main` wird regelmäßig mit `origin/main` synchronisiert, spätestens zum
Abschluss eines Epics oder Meilensteins. Vor dem Start jedes neuen Meilensteins
ist der Synchronisations-Prüfpunkt verpflichtend:

```bash
git fetch origin
git rev-list --left-right --count origin/main...main
```

Die zweite Zeile muss `0\t0` (zwei durch einen Tab getrennte Nullen)
ausgeben. Bei einem anderen Ergebnis zuerst synchronisieren: Ausstehende
Commits über einen Branch und Pull Request nach `origin/main` bringen, den
Pull Request mergen und anschließend lokal aktualisieren:

```bash
git pull --ff-only origin main
```

Details und Begründung: [ADR-019](adr/ADR-019-pr-workflow-und-remote-sync.md).

## Merge-Helfer

Der Standardweg zur Integration ist der Pull Request. Für lokale Zwecke bleibt
`scripts/merge-task.sh <branch> <task-id>` erhalten; es kapselt eine lokale
Integration in den Haupt-Checkout (Aufruf nicht aus einem Worktree):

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

| Rolle          | Schreibbereich                                                                                                                                                                                                                   |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `orchestrator` | `AGENTS.md`, `backlog/**`                                                                                                                                                                                                        |
| `governance`   | `docs/`, `README.md`, `CHANGELOG.md`, `SECURITY.md`, `.agents/`, `CLAUDE.md`                                                                                                                                                     |
| `smith`        | `src/**`, `package.json`, `package-lock.json`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc.json`                                                                                                                          |
| `prover`       | `tests/**`                                                                                                                                                                                                                       |
| `warden`       | `config/`, `scripts/`, `.githooks/`, `.tools/`, `.github/`, `.cursorrules`, `opencode.jsonc`, `.megalinter.yaml`, `.yamllint`, `.markdownlint.yaml`, `.editorconfig`, `.gitignore`, `Makefile`, `VERSION`, `skills-lock.json` und die Beispielkonfiguration mit Endung `.example` |
| `backlog`      | `backlog/`                                                                                                                                                                                                                       |

Der Rollenbereich wird nicht eigenmächtig überschritten. Änderungen über
mehrere Bereiche werden in getrennte Tasks aufgeteilt oder an die zuständige
Rolle zurückgegeben.

Der Orchestrator pflegt das Backlog über die CLI bzw. `scripts/backlog.sh`.

Rollen- und Berechtigungserweiterungen brauchen die Freigabe des Menschen
oder ein Mehrheits-Council-Votum **vor** der Umsetzung. Erst danach folgt die
Pflegereihenfolge Tabelle → Hook → Host-Berechtigungen (siehe
[AGENTS.md](../AGENTS.md)).

## Temporäre und persistente Dateien

Laufzeitdaten, Caches und temporäre Daten verbleiben im Projektbaum. Die
früheren Datenbank- und Broker-Konfigurationen sowie die zugehörigen
Betriebsskripte wurden mit Restart v2 abgebaut. Bei einem Wiederaufbau bleiben
persistente Daten außerhalb vergänglicher Task-Temp-Verzeichnisse.
