---
id: TASK-64.1.1
title: 'Restart v2: App-Tests entfernen'
status: To Do
assignee:
  - prover
created_date: '2026-12-28T19:58:59Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Loescht die 58 alten App-Test- und Helferdateien; die 9 Infra-/Prozess-Tests bleiben als Regressionsbasis erhalten.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 tests/unit/backend, tests/unit/frontend, tests/acceptance, tests/robot und tests/scripts/seed-users.test.ts sind aus dem Repo entfernt
- [ ] #2 tests/hooks (4 bats), tests/scripts (3 bats + merge-task.test.ts) und tests/unit/autohook.bats sind unveraendert vorhanden
- [ ] #3 Die verbliebenen Infra-Tests laufen gruen (bats und vitest fuer merge-task.test.ts)
- [ ] #4 Branch/PR nur mit Rolle prover (ROLE=prover) committet, Worktree M4/task-<id>-app-tests-entfernen
<!-- AC:END -->
