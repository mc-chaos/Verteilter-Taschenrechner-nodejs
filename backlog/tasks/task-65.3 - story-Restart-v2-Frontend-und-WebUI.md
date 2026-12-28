---
id: TASK-65.3
title: '[story] Restart v2: Frontend und WebUI'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T20:00:01Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/specs/rest.yaml
  - docs/specs/mqtt.md
  - docs/specs/result.schema.json
  - docs/requirements/REQUIREMENTS.md
  - docs/adr/ADR-010-webui-ids-und-texte.md
  - docs/adr/ADR-014-auth-jwt-scrypt.md
parent_task_id: TASK-65
type: task
ordinal: 82000
workflow_history:
  - at: '2026-12-28T20:00:02Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implementiert das Frontend (HTTPS/WebUI/REST auf Port 8150, gRPC-Client, MQTT-Subscriber, DB-History, Polling) TDD-basiert.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Frontend-/WebUI-Tests sind zuerst rot (RED) und nach Implementierung gruen (GREEN)
- [ ] #2 REST, Polling, MQTT-Dedup, WebUI-IDs/-Texte und History entsprechen Spezifikation/ADR-010/ADR-014
- [ ] #3 HTTPS auf Port 8150, kein synchroner Ergebnisweg ueber REST
<!-- AC:END -->
