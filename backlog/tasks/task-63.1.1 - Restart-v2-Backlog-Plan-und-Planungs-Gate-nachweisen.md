---
id: TASK-63.1.1
title: 'Restart v2: Backlog-Plan und Planungs-Gate nachweisen'
status: Done
assignee:
  - orchestrator
created_date: '2026-12-28T19:58:43Z'
updated_date: '2026-12-28T20:12:54Z'
field_updated_at:
  status: '2026-12-28T20:12:54.437Z'
  content: '2026-12-28T20:12:54.437Z'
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
  - at: '2026-12-28T20:12:54Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Zeigt, dass der Restart-v2-Plan vollstaendig, konsistent und durch die menschliche Freigabe (Workroot TASK-2) gedeckt ist.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Milestone m-3 (M4 Restart v2) ist aktiv und traegt genau einen aktiven Meilenstein
- [x] #2 Epic TASK-63 traegt den Kommentar 'Planning-Gate: PASS' mit Beleg (Plan-IDs und menschliche Freigabe Workroot TASK-2)
- [x] #3 Alle Restart-Tasks sind unter m-3 eingeordnet und haben einen Parent in der Hierarchie Epic/Story/Task
- [x] #4 Workroot wurde per Bus ueber Plan, IDs und Branch-Namensabweichung informiert
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T20:12:54Z

---

Planning-Gate: PASS (Backlog-PR #17, 26a0fd4) und Workroot-Bestaetigung liegen vor.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Plan fuer Restart v2 vollstaendig angelegt: Milestone m-3 (M4 Restart v2) aktiv (einziger aktiver Meilenstein), 3 Epics TASK-63/64/65, 10 Stories, 20 Tasks/Subtasks mit Assignee, Spec-Referenzen, Abhaengigkeiten und ACs. Planning-Gate: PASS als Kommentar an TASK-63. Backlog-PR #17 gemergt als 26a0fd4 (Sync 0 0); Workroot per Bus informiert und hat Plan verifiziert (Antwort 2026-12-28T20:03Z). Befund: backlog-hygiene.sh Pruefung F liest parent statt parent_task_id -> Fehlalarme, als TASK-63.1.3 geplant.
<!-- SECTION:FINAL_SUMMARY:END -->
