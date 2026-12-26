---
id: TASK-54
title: Orchestrator darf backlog, backlog.sh und git log nutzen
status: Done
assignee: []
created_date: '2026-12-26T02:29:46Z'
updated_date: '2026-12-26T02:33:53Z'
field_updated_at:
  status: '2026-12-26T02:33:53.635Z'
  content: '2026-12-26T02:33:53.635Z'
labels: []
dependencies: []
type: task
ordinal: 54000
workflow_history:
  - at: '2026-12-26T02:29:47Z'
    status: To Do
  - at: '2026-12-26T02:33:53Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Direktive des Menschen 2026-12-26 (Agent-Bus): Der Orchestrator darf backlog-CLI, scripts/backlog.sh und git log nutzen; Schreibhoheit erweitert auf backlog/** (neben AGENTS.md). Regeln in AGENTS.md, docs, Hook und Host-Berechtigungen angleichen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Host-Berechtigungen (opencode.jsonc) erlauben Orchestrator backlog *, scripts/backlog.sh und git log
- [x] #2 Rollen-Hook erlaubt orchestrator AGENTS.md und backlog/**
- [x] #3 AGENTS.md, docs/workflow.md und docs/task-management.md widerspruchsfrei angepasst
- [x] #4 Wrapper scripts/backlog.sh vorhanden und nutzbar (oder begründet, falls nicht nötig)
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: fast-generic
created: 2026-12-26T02:33:53Z

---

Beleg: Muster in opencode.jsonc; Hook-Selbsttests orchestrator AGENTS.md/backlog/** Exit 0, src/x.ts Exit 1; Wrapper scripts/backlog.sh (task list --plain Exit 0); Doku docs/workflow.md, docs/task-management.md, CHANGELOG.md angepasst; Unit-Tests 371 passed Exit 0.

---
<!-- COMMENTS:END -->
