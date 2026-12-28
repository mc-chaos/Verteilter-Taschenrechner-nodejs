---
id: TASK-65.3.2
title: 'Restart v2: Frontend und WebUI implementieren (GREEN)'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T20:00:12Z'
updated_date: '2026-12-28T22:15:45Z'
field_updated_at:
  content: '2026-12-28T22:15:45.219Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.3.1
references:
  - docs/specs/rest.yaml
  - docs/specs/mqtt.md
  - docs/specs/result.schema.json
  - docs/requirements/REQUIREMENTS.md
  - docs/adr/ADR-007-webui-doma-ids-und-texte.md
parent_task_id: TASK-65.3
type: task
ordinal: 84000
workflow_history:
  - at: '2026-12-28T20:00:12Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implementiert src/frontend: Express-HTTPS auf Port 8150, WebUI (statische Dateien, DOM-IDs/Texte), REST-Endpunkte, gRPC-Client zum Backend, MQTT-Subscriber, Verlauf aus PostgreSQL, Polling mit Timeout.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Alle Frontend-/WebUI- und Vertragstests sind gruen (GREEN-Beleg im Task)
- [ ] #2 REST erfuellt docs/specs/rest.yaml; Ergebnis ausschliesslich ueber MQTT->Polling, kein Ergebnis in der REST-Berechnung-Antwort
- [ ] #3 WebUI-IDs und Texte stimmen byte-genau mit ADR-007 ueberein
- [ ] #4 Lint, Typecheck und Build sind gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:13:10Z

---

Hinweis aus TASK-65.1.2 (Vertragstests): Erwartete Module/Exporte sind in tests/helpers/README.md + contracts.ts bindend (app.ts, result-store.ts, mqtt-subscribe.ts, history.ts; createFrontendApp(deps mit calculate/readHistory/resultStore/authMode), createResultStore, subscribeToResults, createHistoryReader). Offene Folgeauflagen: D1 beforeSeq=-1 reason klaeren (rest.yaml:306/313 not_integer vs out_of_range) vor GREEN-Implementierung; NFR-06 localhost-only Bind-Test ergaenzen (F1); format:check erfasst tests/ nicht; WebUI-Texte/IDs byte-genau nach ADR-010 + docs/specs.

---
<!-- COMMENTS:END -->
