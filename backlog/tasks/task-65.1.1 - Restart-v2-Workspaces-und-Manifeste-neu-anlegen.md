---
id: TASK-65.1.1
title: 'Restart v2: Workspaces und Manifeste neu anlegen'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T19:59:39Z'
labels: []
milestone: m-3
dependencies:
  - TASK-64.2.1
references:
  - docs/specs/tools.md
  - docs/adr/ADR-001-node22-host.md
  - docs/adr/ADR-003-zentrale-tests.md
parent_task_id: TASK-65.1
type: task
ordinal: 77000
workflow_history:
  - at: '2026-12-28T19:59:40Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Legt src/frontend und src/backend als npm-Workspaces mit den Abhaengigkeiten aus docs/specs/tools.md an (ohne Produktlogik), plus tsconfig/eslint/prettier-Einstellungen nach ADR-001/ADR-003.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 package.json definiert Workspaces src/frontend und src/backend; npm ci ist gruen und package-lock.json konsistent
- [ ] #2 npm run build, npm run typecheck, npm run lint und npm run format:check liefern Exit 0
- [ ] #3 Abhaengigkeiten entsprechen docs/specs/tools.md (gRPC, Express, MQTT, pg; TypeScript strict)
<!-- AC:END -->
