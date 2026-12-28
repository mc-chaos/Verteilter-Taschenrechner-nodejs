---
id: TASK-64.4
title: '[story] Restart v2: Doku nach Abbau bereinigen'
status: Done
assignee:
  - governance
created_date: '2026-12-28T19:59:21Z'
updated_date: '2026-12-28T21:25:42Z'
field_updated_at:
  status: '2026-12-28T21:25:42.072Z'
  content: '2026-12-28T21:25:42.072Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/SPECS.md
  - docs/architecture.md
  - docs/testing.md
  - docs/auth.md
parent_task_id: TASK-64
type: task
ordinal: 73000
workflow_history:
  - at: '2026-12-28T19:59:21Z'
    status: To Do
  - at: '2026-12-28T21:25:42Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Bereinigt Doku-Referenzen auf geloeschte Artefakte und markiert den Restart-Stand, damit der Abbau-PR keine toten Links hinterlaesst.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 check-docs.sh --strict ist gruen
- [x] #2 README, PROJECT, architecture, SPECS, testing, auth, quality, robotframework-atdd, specs/database und ADR-Index verweisen nicht mehr auf geloeschte Dateien
- [x] #3 CHANGELOG enthaelt die Abbau-Aenderungen; historische Nachweise/ADRs bleiben als Historie gekennzeichnet
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T21:25:42Z

---

Story abgeschlossen: Task TASK-64.4.1 Done (PR #25, de6abec); check-docs --strict auf main Exit 0.

---
<!-- COMMENTS:END -->
