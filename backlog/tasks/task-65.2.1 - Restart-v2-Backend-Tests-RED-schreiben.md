---
id: TASK-65.2.1
title: 'Restart v2: Backend-Tests (RED) schreiben'
status: In Progress
assignee:
  - prover
created_date: '2026-12-28T19:59:52Z'
updated_date: '2026-12-28T22:13:37Z'
field_updated_at:
  status: '2026-12-28T22:13:37.185Z'
  content: '2026-12-28T22:13:37.185Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.1.2
references:
  - docs/requirements/REQUIREMENTS.md
  - docs/specs/calculator.proto
  - docs/specs/mqtt.md
  - docs/specs/database.md
  - docs/specs/result.schema.json
parent_task_id: TASK-65.2
type: task
ordinal: 80000
workflow_history:
  - at: '2026-12-28T19:59:53Z'
    status: To Do
  - at: '2026-12-28T22:13:37Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Schreibt die Backend-Tests vor der Implementierung: Arithmetik/Validierung (FR-01..FR-08), gRPC-Vertrag (calculate/ack ohne Ergebnis), DB-Insert und MQTT-Publish (Topic/Payload nach mqtt.md/result.schema.json).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Tests decken alle Grundrechenarten, Division durch Null, Bereichsgrenzen und Validierungsfehler ab
- [ ] #2 gRPC-Vertrag, DB-Insert und MQTT-Payload werden gegen die Spezifikation geprueft
- [ ] #3 Tests laufen rot gegen den leeren Stand (RED-Beleg im Task)
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:13:37Z

---

Start: Backend-Tests RED (Arithmetik/Validierung FR-01..FR-08, gRPC-Vertrag, DB-Insert, MQTT-Publish) auf Basis der Vertragstests aus TASK-65.1.2 (Rolle prover).

---
<!-- COMMENTS:END -->
