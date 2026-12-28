---
id: TASK-64.1
title: '[story] Restart v2: App-Tests entfernen'
status: To Do
assignee:
  - prover
created_date: '2026-12-28T19:58:54Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Entfernt die alten anwendungsbezogenen Tests, behaelt die Infrastruktur- und Prozess-Tests (Hooks, Skripte, autohook).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 58 App-Test-/Helferdateien unter tests/unit/backend, tests/unit/frontend, tests/acceptance, tests/robot und tests/scripts/seed-users.test.ts sind geloescht
- [ ] #2 9 Infrastruktur-/Prozess-Testdateien bleiben unveraendert erhalten
- [ ] #3 Die erhaltenen Infra-Tests laufen gruen
<!-- AC:END -->
