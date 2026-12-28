---
id: TASK-64.4
title: '[story] Restart v2: Doku nach Abbau bereinigen'
status: To Do
assignee:
  - governance
created_date: '2026-12-28T19:59:21Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Bereinigt Doku-Referenzen auf geloeschte Artefakte und markiert den Restart-Stand, damit der Abbau-PR keine toten Links hinterlaesst.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 check-docs.sh --strict ist gruen
- [ ] #2 README, PROJECT, architecture, SPECS, testing, auth, quality, robotframework-atdd, specs/database und ADR-Index verweisen nicht mehr auf geloeschte Dateien
- [ ] #3 CHANGELOG enthaelt die Abbau-Aenderungen; historische Nachweise/ADRs bleiben als Historie gekennzeichnet
<!-- AC:END -->
