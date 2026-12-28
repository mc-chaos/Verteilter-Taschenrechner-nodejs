---
id: TASK-64.2
title: '[story] Restart v2: Quellen, Manifeste und Toolchain leeren'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T19:59:03Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Loescht src/frontend und src/backend und bringt die Root-Manifeste und Toolchain auf eine leere, gruene Basis fuer den Neuaufbau.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 src/** ist geloescht (29 Dateien) und git ls-files src ist leer
- [ ] #2 package.json/package-lock.json sind konsistent, ohne alte Workspaces und App-Abhaengigkeiten
- [ ] #3 Lint, Typecheck, Test, Format-Check laufen auf der leeren Basis Exit 0
<!-- AC:END -->
