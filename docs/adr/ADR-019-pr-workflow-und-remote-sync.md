# ADR-019: PR-Workflow, Remote-Synchronisation und lokaler main-Schutz

## Datum und Autor

- **Datum:** 2026-12-28
- **Autor:** Governance

## Task-ID

`TASK-57`

## Status

`accepted`

## Kontext

ADR-004 beschrieb die lokale Merge-Integration unter der Annahme, dass das
Repository kein Git-Remote hat. Inzwischen verfügt das Repository über das
Remote `origin` auf GitHub; die Pull Requests #1 und #2 wurden dort gemergt.
Die bisherige Aussage, Pull Requests seien nicht möglich, ist damit überholt.

Der lokale Branch `main` muss regelmäßig mit `origin/main` synchronisiert
werden. Vor jedem neuen Meilenstein ist zu prüfen, dass beide Branches
übereinstimmen. Gleichzeitig sollen Änderungen weiterhin ausschließlich über
taskbezogene Branches eingebracht werden.

## Entscheidung

- Der Standardweg führt über einen Feature-Branch und einen Pull Request nach
  `origin/main`. Pushes des Feature-Branches gehören zum normalen Workflow.
- Nach bestandenen Gates wird der Pull Request auf GitHub gemergt. Danach wird
  der lokale Haupt-Checkout mit `git pull --ff-only origin main` aktualisiert.
- `main` wird spätestens zum Abschluss eines Epics oder Meilensteins
  synchronisiert. Vor dem Start eines neuen Meilensteins sind folgende Befehle
  auszuführen:

  ```bash
  git fetch origin
  git rev-list --left-right --count origin/main...main
  ```

  Die zweite Ausgabe muss `0\t0` ergeben. Andernfalls werden ausstehende
  Commits über einen Branch und Pull Request nach `origin/main` gebracht, der
  Pull Request gemergt und anschließend der lokale Haupt-Checkout per
  `git pull --ff-only origin main` aktualisiert.

- Direkte Commits und Pushes auf `main` sind verboten. GitHub-Branch-Protection
  verlangt einen Pull Request; zusätzlich schützt der pre-push-Hook
  `.githooks/hooks/pre-push/010-prevent-main-push` vor direkten Pushes und der
  lokale pre-commit-Hook
  `.githooks/hooks/pre-commit/090-prevent-main-commit` vor direkten Commits
  (seit der Ergänzung der Projektstart- und Backlog-Worktree-Hooks von 070
  auf 090 verschoben).
  Merge-Commits, die durch `git merge` entstehen, bleiben erlaubt.
- Die Branch-Protection verlangt derzeit null Approvals, verwirft veraltete
  Approvals, erzwingt die Regel auch für Administratoren und verbietet Force-
  Pushes sowie das Löschen des geschützten Branches. Im Repository gibt es
  derzeit keine CI-Workflows und keine erforderlichen Statusprüfungen.
- `scripts/merge-task.sh` bleibt für lokale Zwecke erhalten; der Standardweg
  zur Integration ist der Pull Request.

## Konsequenzen

- Pull Requests sind der dokumentierte Integrationsweg; ADR-004 ist durch
  diesen Record abgelöst, bleibt aber als historischer Stand erhalten.
- Der Synchronisations-Prüfpunkt verhindert, dass ein neuer Meilenstein auf
  einem vom Remote abweichenden lokalen `main` beginnt.
- Pushes von Feature-Branches sind ein regulärer Teil des Ablaufs; direkte
  Änderungen an `main` sind durch Hosting-Regeln und lokale Hooks geschützt.
- Da keine CI-Workflows und erforderlichen Statusprüfungen eingerichtet sind,
  bleiben die projektspezifischen Gates vor dem Merge verpflichtend.

## Alternativen

- Lokale Merge-Integration als Standard beibehalten — verworfen, weil das
  Repository inzwischen ein GitHub-Remote verwendet und Pull Requests
  tatsächlich gemergt wurden.
- Lokalen `main` vor jedem einzelnen Task synchronisieren — verworfen; der
  verpflichtende Prüfpunkt liegt vor jedem Meilenstein, ergänzt um die
  regelmäßige Synchronisation spätestens zum Meilensteinabschluss.
- Direkte Commits oder Pushes auf `main` erlauben — verworfen, da Branch-
  Protection und lokale Schutz-Hooks direkte Änderungen verhindern sollen.

## Referenzen

- [AGENTS.md](../../AGENTS.md)
- [Workflow](../workflow.md)
- [ADR-004: Lokale Merge-Integration ohne Git-Remote](ADR-004-local-merge.md)
- Ticket `E2-2026-12-28-SYNC-REGEL`
