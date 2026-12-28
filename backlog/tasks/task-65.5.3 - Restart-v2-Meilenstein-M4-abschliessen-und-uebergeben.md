---
id: TASK-65.5.3
title: 'Restart v2: Meilenstein M4 abschliessen und uebergeben'
status: To Do
assignee:
  - orchestrator
created_date: '2026-12-28T20:00:52Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.5.1
  - TASK-65.5.2
references:
  - docs/post-finish.md
  - docs/workflow.md
  - docs/templates/meilenstein.md
  - backlog/docs/uebergabe.md
parent_task_id: TASK-65.5
type: task
ordinal: 92000
workflow_history:
  - at: '2026-12-28T20:00:53Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Prueft Exit-Kriterien von M4 nach docs/post-finish.md, synchronisiert main mit origin (0 0), aktualisiert backlog/docs/uebergabe.md und meldet den Abschluss an den Workroot.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Alle M4-Tasks sind Done und mit Gate-Nachweisen belegt; Exit-Kriterien sind geprueft
- [ ] #2 git fetch origin und git rev-list --left-right --count origin/main...main liefert 0 0; keine Worktrees/Task-Branches offen
- [ ] #3 backlog/docs/uebergabe.md beschreibt den aktuellen Stand; Workroot ist per Bus informiert
- [ ] #4 backlog-hygiene.sh zeigt keine neuen Verstoesse fuer M4
<!-- AC:END -->
