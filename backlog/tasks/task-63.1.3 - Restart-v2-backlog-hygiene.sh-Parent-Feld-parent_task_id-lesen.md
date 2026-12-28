---
id: TASK-63.1.3
title: 'Restart v2: backlog-hygiene.sh Parent-Feld parent_task_id lesen'
status: To Do
assignee:
  - warden
created_date: '2026-12-28T20:02:21Z'
labels: []
milestone: m-3
dependencies: []
references:
  - scripts/backlog-hygiene.sh
  - tests/scripts/backlog-hygiene.bats
  - docs/task-management.md
parent_task_id: TASK-63.1
type: chore
ordinal: 94000
workflow_history:
  - at: '2026-12-28T20:02:22Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Pruefung F von scripts/backlog-hygiene.sh liest das Frontmatter-Feld 'parent', während die Backlog-CLI Kind-Tasks als 'parent_task_id' speichert. Dadurch meldet die Pruefung alle [epic]-Tasks faelschlich als 'Epic ohne Kind-Tasks'. Skript und Test (tests/scripts/backlog-hygiene.bats) auf parent_task_id ausrichten.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Pruefung F liest parent_task_id (ggf. Fallback auf parent) und erkennt TASK-63, TASK-64, TASK-65 als Epics mit Kind-Tasks
- [ ] #2 tests/scripts/backlog-hygiene.bats deckt einen [epic]-Task mit parent_task_id-Kind ab und laeuft gruen
- [ ] #3 backlog-hygiene.sh --strict meldet keine 'Epic ohne Kind-Tasks'-Fehlalarme fuer die Restart-Epics mehr
<!-- AC:END -->
