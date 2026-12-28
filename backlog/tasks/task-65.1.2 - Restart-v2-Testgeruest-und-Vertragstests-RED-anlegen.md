---
id: TASK-65.1.2
title: 'Restart v2: Testgeruest und Vertragstests (RED) anlegen'
status: To Do
assignee:
  - prover
created_date: '2026-12-28T19:59:44Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.1.1
references:
  - docs/specs/rest.yaml
  - docs/specs/calculator.proto
  - docs/specs/mqtt.md
  - docs/specs/result.schema.json
  - docs/specs/database.md
  - docs/adr/ADR-003-zentrale-tests.md
  - docs/testing.md
parent_task_id: TASK-65.1
type: task
ordinal: 78000
workflow_history:
  - at: '2026-12-28T19:59:44Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Legt unter tests/ das neue Testgeruest an und schreibt zuerst die Vertragstests aus docs/specs (REST, calculator.proto, MQTT, result.schema.json, DB-Schema) sowie die Basis-Testkonfiguration; die Tests sind vor der Implementierung rot.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 tests/ enthaelt neue Teststruktur nach ADR-003/docs/testing.md und laeuft ueber npm test
- [ ] #2 Vertragstests decken docs/specs/rest.yaml, calculator.proto, mqtt.md, result.schema.json und database.md ab
- [ ] #3 Die neuen Tests schlagen vor der Implementierung fehl (RED-Beleg im Task dokumentiert)
<!-- AC:END -->
