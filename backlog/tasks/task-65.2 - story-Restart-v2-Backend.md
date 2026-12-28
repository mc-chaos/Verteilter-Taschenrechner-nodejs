---
id: TASK-65.2
title: '[story] Restart v2: Backend'
status: In Progress
assignee:
  - smith
created_date: '2026-12-28T19:59:48Z'
updated_date: '2026-12-28T22:32:22Z'
field_updated_at:
  status: '2026-12-28T22:32:22.750Z'
  content: '2026-12-28T22:32:22.751Z'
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
  - at: '2026-12-28T22:32:22Z'
    from: To Do
    status: In Progress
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

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:32:22Z

---

Start: Backend-GREEN (TASK-65.2.2) und Story-Fortschritt; TASK-65.2.1 Done (PR #32, 96ccaf7).

---
<!-- COMMENTS:END -->
