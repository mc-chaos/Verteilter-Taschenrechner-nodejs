---
id: TASK-63.1.1
title: 'Restart v2: Backlog-Plan und Planungs-Gate nachweisen'
status: To Do
assignee:
  - orchestrator
created_date: '2026-12-28T19:58:43Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/task-management.md
  - docs/templates/planung.md
  - scripts/backlog-hygiene.sh
parent_task_id: TASK-63.1
type: task
ordinal: 65000
workflow_history:
  - at: '2026-12-28T19:58:44Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Zeigt, dass der Restart-v2-Plan vollstaendig, konsistent und durch die menschliche Freigabe (Workroot TASK-2) gedeckt ist.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Milestone m-3 (M4 Restart v2) ist aktiv und traegt genau einen aktiven Meilenstein
- [ ] #2 Epic TASK-63 traegt den Kommentar 'Planning-Gate: PASS' mit Beleg (Plan-IDs und menschliche Freigabe Workroot TASK-2)
- [ ] #3 Alle Restart-Tasks sind unter m-3 eingeordnet und haben einen Parent in der Hierarchie Epic/Story/Task
- [ ] #4 Workroot wurde per Bus ueber Plan, IDs und Branch-Namensabweichung informiert
<!-- AC:END -->
