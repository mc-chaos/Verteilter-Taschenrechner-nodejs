---
id: TASK-64.1
title: '[story] Restart v2: App-Tests entfernen'
status: Done
assignee:
  - prover
created_date: '2026-12-28T19:58:54Z'
updated_date: '2026-12-28T21:25:28Z'
field_updated_at:
  status: '2026-12-28T21:25:28.693Z'
  content: '2026-12-28T21:25:28.693Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/testing.md
  - docs/quality.md
parent_task_id: TASK-64
type: task
ordinal: 67000
workflow_history:
  - at: '2026-12-28T19:58:54Z'
    status: To Do
  - at: '2026-12-28T21:25:28Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Entfernt die alten anwendungsbezogenen Tests, behaelt die Infrastruktur- und Prozess-Tests (Hooks, Skripte, autohook).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 58 App-Test-/Helferdateien unter tests/unit/backend, tests/unit/frontend, tests/acceptance, tests/robot und tests/scripts/seed-users.test.ts sind geloescht
- [x] #2 9 Infrastruktur-/Prozess-Testdateien bleiben unveraendert erhalten
- [x] #3 Die erhaltenen Infra-Tests laufen gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T21:25:28Z

---

Story abgeschlossen: Task TASK-64.1.1 Done (PR #18, 2aa9eb7).

---
<!-- COMMENTS:END -->
