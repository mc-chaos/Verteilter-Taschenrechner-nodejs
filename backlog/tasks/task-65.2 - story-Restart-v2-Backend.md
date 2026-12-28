---
id: TASK-65.2
title: '[story] Restart v2: Backend'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T19:59:48Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/specs/calculator.proto
  - docs/specs/mqtt.md
  - docs/specs/database.md
  - docs/requirements/REQUIREMENTS.md
parent_task_id: TASK-65
type: task
ordinal: 79000
workflow_history:
  - at: '2026-12-28T19:59:49Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implementiert das Backend (gRPC-Endpoint 8151, Arithmetik, DB-Write, MQTT-Publish) TDD-basiert.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Backend-Tests sind zuerst rot (RED) und nach der Implementierung gruen (GREEN)
- [ ] #2 gRPC-Server auf 8151 erfuellt calculator.proto; Ergebnis wird nur ueber MQTT veroeffentlicht
- [ ] #3 DB-Write und MQTT-Publish entsprechen docs/specs/mqtt.md und database.md
<!-- AC:END -->
