---
id: TASK-65.2
title: '[story] Restart v2: Backend'
status: Done
assignee:
  - smith
created_date: '2026-12-28T19:59:48Z'
updated_date: '2026-12-28T23:00:37Z'
field_updated_at:
  status: '2026-12-28T23:00:37.631Z'
  content: '2026-12-28T23:00:37.631Z'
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
  - at: '2026-12-28T23:00:37Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implementiert das Backend (gRPC-Endpoint 8151, Arithmetik, DB-Write, MQTT-Publish) TDD-basiert.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Backend-Tests sind zuerst rot (RED) und nach der Implementierung gruen (GREEN)
- [x] #2 gRPC-Server auf 8151 erfuellt calculator.proto; Ergebnis wird nur ueber MQTT veroeffentlicht
- [x] #3 DB-Write und MQTT-Publish entsprechen docs/specs/mqtt.md und database.md
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:32:22Z

---

Start: Backend-GREEN (TASK-65.2.2) und Story-Fortschritt; TASK-65.2.1 Done (PR #32, 96ccaf7).

---

created: 2026-12-28T23:00:37Z

---

Story Backend abgeschlossen: TASK-65.2.1 (RED, PR #32, 96ccaf7) und TASK-65.2.2 (GREEN, PR #35 aeb6b16, Doku PR #37 6488a38) erledigt. AC1: RED 59 failed/43 passed/30 skipped/10 todo ueber 8 Zukunftsmodule, GREEN 75/75 in 7 Backend-Testdateien. AC2: gRPC-Server erfuellt calculator.proto, Ergebnis nur ueber MQTT, kein Ergebnis in gRPC-Antwort; Bind 127.0.0.1, Port 8151 wird in TASK-65.4.3 verdrahtet. AC3: DB ein INSERT RETURNING seq nach database.md, MQTT QoS1 retain=false nach mqtt.md. main synchron 0\t0.

---
<!-- COMMENTS:END -->
