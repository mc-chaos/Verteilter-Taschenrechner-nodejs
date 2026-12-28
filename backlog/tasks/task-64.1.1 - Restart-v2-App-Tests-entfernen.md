---
id: TASK-64.1.1
title: 'Restart v2: App-Tests entfernen'
status: Done
assignee:
  - prover
created_date: '2026-12-28T19:58:59Z'
updated_date: '2026-12-28T20:12:48Z'
field_updated_at:
  status: '2026-12-28T20:12:48.599Z'
  content: '2026-12-28T20:12:48.599Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/testing.md
  - docs/quality.md
  - docs/requirements/REQUIREMENTS.md
parent_task_id: TASK-64.1
type: task
ordinal: 68000
workflow_history:
  - at: '2026-12-28T19:58:59Z'
    status: To Do
  - at: '2026-12-28T20:03:54Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T20:12:48Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Loescht die 58 alten App-Test- und Helferdateien; die 9 Infra-/Prozess-Tests bleiben als Regressionsbasis erhalten.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 tests/unit/backend, tests/unit/frontend, tests/acceptance, tests/robot und tests/scripts/seed-users.test.ts sind aus dem Repo entfernt
- [x] #2 tests/hooks (4 bats), tests/scripts (3 bats + merge-task.test.ts) und tests/unit/autohook.bats sind unveraendert vorhanden
- [x] #3 Die verbliebenen Infra-Tests laufen gruen (bats und vitest fuer merge-task.test.ts)
- [x] #4 Branch/PR nur mit Rolle prover (ROLE=prover) committet, Worktree M4/task-<id>-app-tests-entfernen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T20:03:54Z

---

Start: 58 App-Test-/Helferdateien entfernen, 9 Infra-/Prozess-Tests behalten (Worktree M4/task-64.1.1-app-tests-entfernen).

---

author: validator
created: 2026-12-28T20:08:08Z

---

Gate: Test — PASS. Beleg: Commit c52839e (PR #18) loescht genau 58 App-Test-/Helferdateien unter tests/**, 9 Infra-Testdateien unveraendert (git ls-files tests = 9). npm test: Exit 0, 1 Datei/9 Tests passed. bats tests/hooks tests/scripts tests/unit/autohook.bats mit TMPDIR="$PWD/tmp": Exit 0, 52/52 ok (relativer TMPDIR=./tmp scheitert an bats-Aufrufumgebung, nicht am Commit). Trailer Role: prover, Task: TASK-64.1.1; keine Aenderung ausserhalb tests/**.

---

author: judge
created: 2026-12-28T20:11:29Z

---

Gate: Judge — PASS. AC1-AC4 erfuellt: 58 App-Testdateien entfernt (git diff 26a0fd4..c52839e: 58x D, 11002 deletions), 9 Infra-Testdateien byte-identisch erhalten, npm test 9 passed, bats 52/52 mit TMPDIR=$PWD/tmp, Commit c52839e mit Role: prover/Task: TASK-64.1.1 und nur tests/**. Branch-Name M4/task-64.1-app-tests-entfernen statt 64.1.1 ist durch das Hook-Muster bedingt und akzeptiert (Suffix disambiguiert); keine Auflagen. Merge-Empfehlung: merge.

---

author: paladin
created: 2026-12-28T20:12:08Z

---

Gate: Devil+Review (Paladin) — PASS. R1-R4 bestaetigt (58/9 Dateien, Infra-Tests unabhaengig von geloeschten Helfern, Build/Test-Konfiguration intakt, Role: prover/Task: TASK-64.1.1, nur tests/**). Befunde nicht blockierend: F1 Branch-Muster erlaubt nur task-N/task-N.M, dreistufige Subtask-IDs (64.1.1) erzwingen Umbenennung auf M4/task-64.1-app-tests-entfernen (latenter Schema-Konflikt, an warden/governance uebergeben); F2 scripts/run-robot.sh verweist auf geloeschtes tests/robot/ (wird durch TASK-64.3.1 entfernt/angepasst); F3 Doku-Verweise auf geloeschte Tests (durch TASK-64.4.1 bereinigt). Keine Aenderung an c52839e noetig.

---

author: orchestrator
created: 2026-12-28T20:12:48Z

---

Abschluss: PR #18 gemergt als 2aa9eb7; main sync zu origin/main 0/0; Worktree/Branch aufgeraeumt.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
58 App-Test-/Helferdateien unter tests/** entfernt (c52839e), 9 Infra-Testdateien unveraendert erhalten. npm test 9 passed, bats 52/52 mit TMPDIR=$PWD/tmp. PR #18 gemergt als 2aa9eb7; Gates Test/Judge/Devil+Review PASS; Sync 0 0; Worktree und Branch M4/task-64.1-app-tests-entfernen aufgeraeumt. Hinweis: Branch-ID task-64.1 (Hook-Muster erlaubt nur task-N/task-N.M), Worktree-Order task-64.1.1.
<!-- SECTION:FINAL_SUMMARY:END -->
