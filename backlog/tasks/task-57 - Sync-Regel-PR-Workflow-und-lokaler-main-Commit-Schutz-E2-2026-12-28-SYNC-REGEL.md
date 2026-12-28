---
id: TASK-57
title: >-
  Sync-Regel, PR-Workflow und lokaler main-Commit-Schutz
  (E2-2026-12-28-SYNC-REGEL)
status: Done
assignee: []
created_date: '2026-12-28T12:09:33Z'
updated_date: '2026-12-28T14:44:43Z'
field_updated_at:
  status: '2026-12-28T14:44:43.876Z'
  content: '2026-12-28T14:44:43.876Z'
labels: []
dependencies: []
type: chore
ordinal: 57000
workflow_history:
  - at: '2026-12-28T12:09:33Z'
    status: To Do
  - at: '2026-12-28T14:44:43Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3, 4, 5, 6]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Richtlinie des Menschen E2-2026-12-28-SYNC-REGEL: Lokaler main wird regelmaessig mit origin/main synchronisiert, spaetestens zum Abschluss eines Epics/Meilensteins. Pflichtpruefpunkt vor Start eines neuen Meilensteins: git fetch origin und git rev-list --left-right --count origin/main...main muss 0<TAB>0 liefern; sonst zuerst synchronisieren (ausstehende Commits ueber Branch + PR nach origin/main, danach lokal git pull --ff-only origin main). Push ist Teil des normalen Workflows; direkte Commits/Pushes auf main bleiben verboten (GitHub-Branch-Protection, pre-push/010-prevent-main-push, neuer lokaler pre-commit-Hook; Merge-Commits aus git merge bleiben erlaubt). AGENTS.md (Abschnitt 1/6, Zeile "Dieses Repository hat kein Remote" korrigieren), docs/workflow.md, docs/project-start.md, README.md, ADR-Index/ADR-019/ADR-004, CHANGELOG anpassen. Die 64 lokalen Commits werden ueber Branch M3/task-57-sync-regel und PR nach origin/main gebracht und main per --ff-only aktualisiert.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 AGENTS.md Abschnitt 1/6 beschreibt PR-Workflow ueber origin, regelmaessige Synchronisation mit origin/main, Pflichtpruefpunkt vor neuem Meilenstein (git fetch origin; git rev-list --left-right --count origin/main...main = 0 0, sonst Branch+PR und git pull --ff-only origin main), Push als normalen Workflow sowie Verbot direkter Commits/Pushes auf main; falsche Aussage "Dieses Repository hat kein Remote" ist korrigiert.
- [x] #2 docs/workflow.md und docs/project-start.md beschreiben Branch+PR-Integration, Sync-Befehle/Pruefpunkte und lokalen main-Schutz; README.md, ADR-019 (accepted, PR-Workflow und Remote-Synchronisation) und ADR-004 (superseded durch ADR-019) sowie docs/adr/README.md und docs/index.md sind konsistent.
- [x] #3 Neuer pre-commit-Hook .githooks/hooks/pre-commit/070-prevent-main-commit lehnt direkte Commits auf main ab und erlaubt Merge-Commits aus git merge (MERGE_HEAD plausibilisiert); pre-push-Schutz bleibt unveraendert.
- [x] #4 bats-Test unter tests/ sichert ab: direkter Commit auf main blockiert, Commit auf Feature-Branch erlaubt, Merge-Commit auf main erlaubt; bats-Lauf Exit 0.
- [x] #5 docs/quality.md und docs/testing.md sowie CHANGELOG.md nehmen Hook, bats-Test und Sync-Regel (TASK-57) auf; Markdown-Links und Prettier gruen.
- [x] #6 64 ausstehende Commits plus Aenderungen sind ueber Branch M3/task-57-sync-regel und PR nach origin/main gebracht, PR nach gruenen Gates gemergt, lokaler main per git pull --ff-only origin main aktualisiert; git rev-list --left-right --count origin/main...main liefert 0 0; Worktree/Branch aufgeraeumt; Rueckmeldung an opencode-slim-test unter E2-2026-12-28-SYNC-REGEL gesendet.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: fast-generic
created: 2026-12-28T14:44:43Z

---

Beleg: Branch M3/task-57-sync-regel (Commits 855f886 orchestrator, 7985608 governance, e9373bb prover, 07076f1 warden) mit 64 ausstehenden + 4 neuen Commits; PR #3 https://github.com/mc-chaos/Verteilter-Taschenrechner-nodejs/pull/3 gemergt als 9da96ac (Merge-Nachricht mit Role: orchestrator, Task: TASK-57). Gates: Validator PASS (Vitest 479 passed/1 skipped/5 todo, bats tests/hooks/070-prevent-main-commit.bats 4/4, bash -n + shellcheck Exit 0, Prettier-Gate + npm run format:check Exit 0); Judge PASS; Paladin/Devil+Review PASS (nicht blockierende Hinweise: Kommentar-Praezisierung pre-merge-commit-Pfad, client-seitige Hook-Grenze, Modus 100755 verifiziert). Sync vorher git rev-list --left-right --count origin/main...main = 0 64, nach git fetch origin + git pull --ff-only origin main = 0 0. Hook .githooks/hooks/pre-commit/070-prevent-main-commit (100755) neu, pre-push/010 unveraendert; Doku/ADR-019/ADR-004/CHANGELOG aktualisiert. Worktree/Branch lokal und Remote aufgeraeumt; main sauber auf 9da96ac; Bus-Rueckmeldung an opencode-slim-test unter E2-2026-12-28-SYNC-REGEL gesendet.

---
<!-- COMMENTS:END -->
