---
id: TASK-64.2
title: '[story] Restart v2: Quellen, Manifeste und Toolchain leeren'
status: Done
assignee:
  - smith
created_date: '2026-12-28T19:59:03Z'
updated_date: '2026-12-28T21:25:31Z'
field_updated_at:
  status: '2026-12-28T21:25:31.668Z'
  content: '2026-12-28T21:25:31.668Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/architecture.md
  - docs/specs/tools.md
  - docs/adr/ADR-001-node22-host.md
parent_task_id: TASK-64
type: task
ordinal: 69000
workflow_history:
  - at: '2026-12-28T19:59:03Z'
    status: To Do
  - at: '2026-12-28T21:25:31Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Loescht src/frontend und src/backend und bringt die Root-Manifeste und Toolchain auf eine leere, gruene Basis fuer den Neuaufbau.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 src/** ist geloescht (29 Dateien) und git ls-files src ist leer
- [x] #2 package.json/package-lock.json sind konsistent, ohne alte Workspaces und App-Abhaengigkeiten
- [x] #3 Lint, Typecheck, Test, Format-Check laufen auf der leeren Basis Exit 0
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T21:25:31Z

---

Story abgeschlossen: Task TASK-64.2.1 Done (PR #22, 9a5c0ec).

---
<!-- COMMENTS:END -->
