---
id: TASK-65.5
title: '[story] Restart v2: Abnahme und Abschluss'
status: To Do
assignee:
  - orchestrator
created_date: '2026-12-28T20:00:39Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/requirements/REQUIREMENTS.md
  - docs/abnahme.md
  - docs/post-finish.md
  - docs/testing.md
parent_task_id: TASK-65
type: task
ordinal: 89000
workflow_history:
  - at: '2026-12-28T20:00:40Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Weist AC-1..AC-8 gegen den echten Stack nach, zieht Doku/README/CHANGELOG nach und schliesst Meilenstein M4 ab.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Abnahmetests AC-1..AC-8 laufen gegen den echten Vier-Deployable-Stack gruen und sind in docs/nachweise/<task-id>.md belegt
- [ ] #2 README, Doku und CHANGELOG beschreiben den Ist-Stand; check-docs.sh --strict und skills-review-check.sh --strict sind gruen
- [ ] #3 Meilenstein M4 ist mit Exit-Kriterien, Sync 0 0 und Uebergabe abgeschlossen
<!-- AC:END -->
