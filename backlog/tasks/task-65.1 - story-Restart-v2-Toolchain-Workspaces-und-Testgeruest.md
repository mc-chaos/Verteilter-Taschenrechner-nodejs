---
id: TASK-65.1
title: '[story] Restart v2: Toolchain, Workspaces und Testgeruest'
status: Done
assignee:
  - smith
created_date: '2026-12-28T19:59:36Z'
updated_date: '2026-12-28T22:15:55Z'
field_updated_at:
  status: '2026-12-28T22:13:24.468Z'
  content: '2026-12-28T22:15:55.538Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/architecture.md
  - docs/specs/tools.md
  - docs/testing.md
  - docs/adr/ADR-003-centralized-tests.md
parent_task_id: TASK-65
type: task
ordinal: 76000
workflow_history:
  - at: '2026-12-28T19:59:36Z'
    status: To Do
  - at: '2026-12-28T22:13:24Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Stellt die neue Workspace-Basis und das Testgeruest/Vertragstests (RED) aus der Spezifikation bereit.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Workspaces src/frontend und src/backend sind neu angelegt; Build/Lint/Typecheck/Test laufen gruen
- [x] #2 Vertragstests aus docs/specs (REST, Proto, MQTT, Result-Schema, DB) existieren und sind zunaechst rot (RED)
- [x] #3 Testbefehle und Verzeichnisstruktur folgen ADR-003 und docs/testing.md
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:13:24Z

---

Story abgeschlossen: Tasks 65.1.1 und 65.1.2 Done.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Story Restart v2 Toolchain/Workspaces/Testgeruest abgeschlossen: TASK-65.1.1 (Workspaces/Manifeste, PR #27, 2c08ba4) und TASK-65.1.2 (Testgeruest/Vertragstests RED, PR #30, ce8db9e) Done; Gates PASS.
<!-- SECTION:FINAL_SUMMARY:END -->
