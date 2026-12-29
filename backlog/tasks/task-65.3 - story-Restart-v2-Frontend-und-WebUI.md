---
id: TASK-65.3
title: '[story] Restart v2: Frontend und WebUI'
status: Done
assignee:
  - smith
created_date: '2026-12-28T20:00:01Z'
updated_date: '2026-12-28T23:28:31Z'
field_updated_at:
  status: '2026-12-28T23:28:31.332Z'
  content: '2026-12-28T23:28:31.332Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/specs/rest.yaml
  - docs/specs/mqtt.md
  - docs/specs/result.schema.json
  - docs/requirements/REQUIREMENTS.md
  - docs/adr/ADR-007-webui-doma-ids-und-texte.md
  - docs/adr/ADR-014-auth-design.md
parent_task_id: TASK-65
type: task
ordinal: 82000
workflow_history:
  - at: '2026-12-28T20:00:02Z'
    status: To Do
  - at: '2026-12-28T22:32:29Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T23:28:31Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implementiert das Frontend (HTTPS/WebUI/REST auf Port 8150, gRPC-Client, MQTT-Subscriber, DB-History, Polling) TDD-basiert.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Frontend-/WebUI-Tests sind zuerst rot (RED) und nach Implementierung gruen (GREEN)
- [x] #2 REST, Polling, MQTT-Dedup, WebUI-IDs/-Texte und History entsprechen Spezifikation/ADR-007/ADR-014
- [x] #3 HTTPS auf Port 8150, kein synchroner Ergebnisweg ueber REST
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:32:29Z

---

Start: Frontend-/WebUI-Tests (RED) TASK-65.3.1 (Rolle prover).

---

created: 2026-12-28T23:28:31Z

---

Story Frontend/WebUI abgeschlossen: TASK-65.3.1 (RED, PR #34, 8a07a14) und TASK-65.3.2 (GREEN, PR #39 acc12e0, Doku PR #40 82cf515) erledigt. AC1: RED 104 failed/43 passed/0 AssertionError, GREEN npm test 233 passed/10 Auth-it.todo. AC2: REST/Polling/MQTT-Dedup/WebUI-IDs/Texte/History nach rest.yaml, mqtt.md, database.md, ADR-007, ADR-014-Vorbereitung. AC3: createFrontendHttpsApp HTTPS/8150 implementiert (Laufzeitverdrahtung in TASK-65.4.3/65.5.1), kein synchroner Ergebnisweg ueber REST. main synchron 0\t0.

---
<!-- COMMENTS:END -->
