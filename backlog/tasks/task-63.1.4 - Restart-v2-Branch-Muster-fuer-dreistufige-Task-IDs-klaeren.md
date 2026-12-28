---
id: TASK-63.1.4
title: 'Restart v2: Branch-Muster fuer dreistufige Task-IDs klaeren'
status: To Do
assignee:
  - warden
created_date: '2026-12-28T20:13:14Z'
labels: []
milestone: m-3
dependencies: []
references:
  - .githooks/hooks/pre-push/010-prevent-main-push
  - docs/workflow.md
  - tests/hooks/
  - AGENTS.md
parent_task_id: TASK-63.1
type: chore
ordinal: 95000
workflow_history:
  - at: '2026-12-28T20:13:14Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Befund aus TASK-64.1.1 (Paladin F1): Das pre-push-Branch-Muster erlaubt task-N oder task-N.M, nicht aber dreistufige Subtask-IDs wie 64.1.1; Branches mussten auf task-64.1 umbenannt werden. Entscheiden und umsetzen: Muster auf task-[0-9]+(\.[0-9]+)* erweitern (mit Tests) oder Konvention (Branches nutzen Story-ID, Task-ID im Trailer) in docs/workflow.md festschreiben.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Muster und Konvention sind geklaert; davon abhaengige Dokumente (AGENTS.md/docs/workflow.md) und ggf. 010-prevent-main-push sowie Tests sind konsistent
- [ ] #2 Tests der Hooks laufen gruen; keine bestehende Branch-Pruefung wird geschwaecht
<!-- AC:END -->
