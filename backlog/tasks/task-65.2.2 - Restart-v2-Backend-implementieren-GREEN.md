---
id: TASK-65.2.2
title: 'Restart v2: Backend implementieren (GREEN)'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T19:59:57Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.2.1
references:
  - docs/specs/calculator.proto
  - docs/specs/mqtt.md
  - docs/specs/database.md
  - docs/requirements/REQUIREMENTS.md
parent_task_id: TASK-65.2
type: task
ordinal: 81000
workflow_history:
  - at: '2026-12-28T19:59:57Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implementiert src/backend so, dass die Backend- und Vertragstests gruen werden: gRPC-Server auf Port 8151, Arithmetik, Validierung, DB-Write, MQTT-Publish; gRPC-Antwort traegt nie das Ergebnis.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Alle Backend-Tests und Vertragstests sind gruen (GREEN-Beleg im Task)
- [ ] #2 gRPC-Server erfuellt calculator.proto; Fehlerabbildung/Validierung nach docs/specs und ADRs
- [ ] #3 Kein synchroner Ergebnisweg: gRPC-Antwort enthaelt kein Ergebnis, Ergebnis nur per MQTT
- [ ] #4 Lint, Typecheck und Build sind gruen; README/CHANGELOG nachgefuehrt
<!-- AC:END -->
