---
id: TASK-65.2.2
title: 'Restart v2: Backend implementieren (GREEN)'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T19:59:57Z'
updated_date: '2026-12-28T22:13:09Z'
field_updated_at:
  content: '2026-12-28T22:13:09.999Z'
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

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:13:09Z

---

Hinweis aus TASK-65.1.2 (Vertragstests): Erwartete Module/Exporte sind in tests/helpers/README.md + contracts.ts bindend (service.ts, grpc-server.ts, mqtt-publish.ts, db.ts; createCalculatorService(deps mit insertCalculation/publishResult/now), startGrpcServer(service, port)->{port,close}, RESULT_TOPIC/publishResult, createCalculationWriter(pool)). Kein Produktcode in index.ts noetig, aber Vertragstests GREEN bekommen. Zusatz: NFR-06 localhost-only Bind-Test ergaenzen (F1); protobufjs als devDependency deklarieren (D4); Publish-Fehler nicht fatal (AC-8), Insert-Fehler inkl. 23505 -> Reject ohne Publish.

---
<!-- COMMENTS:END -->
