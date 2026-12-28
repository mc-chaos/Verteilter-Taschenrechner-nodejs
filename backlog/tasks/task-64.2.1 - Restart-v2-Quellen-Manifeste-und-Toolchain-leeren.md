---
id: TASK-64.2.1
title: 'Restart v2: Quellen, Manifeste und Toolchain leeren'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T19:59:07Z'
labels: []
milestone: m-3
dependencies:
  - TASK-64.1.1
references:
  - docs/architecture.md
  - docs/specs/tools.md
  - docs/adr/ADR-001-node22-host.md
parent_task_id: TASK-64.2
type: task
ordinal: 70000
workflow_history:
  - at: '2026-12-28T19:59:07Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Entfernt 29 Dateien unter src/frontend und src/backend und stellt package.json, package-lock.json, tsconfig.json, eslint.config.js und .prettierrc.json auf minimale Basis um (ohne alte Workspaces/App-Abhaengigkeiten), sodass alle Root-Checks gruen sind.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 git ls-files src ist leer; src/frontend und src/backend existieren nicht mehr
- [ ] #2 package.json enthaelt keine Workspaces src/frontend/src/backend und keine App-Abhaengigkeiten (grpc, express, mqtt, pg)
- [ ] #3 npm ci, npm run lint, npm run typecheck, npm test und npm run format:check liefern Exit 0 (merge-task.test.ts bleibt gruen)
- [ ] #4 package-lock.json ist konsistent (pre-push-Hook 030-npm-lock-check besteht)
- [ ] #5 Branch/PR nur mit Rolle smith (ROLE=smith) committet, Worktree M4/task-<id>-src-manifeste-leeren
<!-- AC:END -->
