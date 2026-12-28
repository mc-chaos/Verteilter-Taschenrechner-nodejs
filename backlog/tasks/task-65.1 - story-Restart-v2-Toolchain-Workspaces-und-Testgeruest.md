---
id: TASK-65.1
title: '[story] Restart v2: Toolchain, Workspaces und Testgeruest'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T19:59:36Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/architecture.md
  - docs/specs/tools.md
  - docs/adr/ADR-003-zentrale-tests.md
  - docs/testing.md
parent_task_id: TASK-65
type: task
ordinal: 76000
workflow_history:
  - at: '2026-12-28T19:59:36Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Stellt die neue Workspace-Basis und das Testgeruest/Vertragstests (RED) aus der Spezifikation bereit.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Workspaces src/frontend und src/backend sind neu angelegt; Build/Lint/Typecheck/Test laufen gruen
- [ ] #2 Vertragstests aus docs/specs (REST, Proto, MQTT, Result-Schema, DB) existieren und sind zunaechst rot (RED)
- [ ] #3 Testbefehle und Verzeichnisstruktur folgen ADR-003 und docs/testing.md
<!-- AC:END -->
