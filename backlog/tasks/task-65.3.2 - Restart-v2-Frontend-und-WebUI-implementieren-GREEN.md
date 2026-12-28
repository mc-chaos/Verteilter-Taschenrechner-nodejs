---
id: TASK-65.3.2
title: 'Restart v2: Frontend und WebUI implementieren (GREEN)'
status: In Progress
assignee:
  - smith
created_date: '2026-12-28T20:00:12Z'
updated_date: '2026-12-28T22:51:36Z'
field_updated_at:
  content: '2026-12-28T22:51:36.739Z'
  status: '2026-12-28T22:51:36.739Z'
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
  - at: '2026-12-28T22:51:36Z'
    from: To Do
    status: In Progress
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

created: 2026-12-28T22:51:36Z

---

Start GREEN (Rolle smith) auf Basis TASK-65.1.2/65.3.1, main 8a07a14. Bindende Schnittstelle: tests/helpers/README.md + contracts.ts (Module src/frontend/src/{app,result-store,mqtt-subscribe,history}.ts, Assets src/frontend/public/{index.html,app.js,style.css}, createFrontendApp(deps: calculate/readHistory/resultStore/authMode), createResultStore, subscribeToResults, createHistoryReader). WebUI-Tests laufen app.js in Node-VM mit DOM-Double (ADR-010): Plain-Script ohne Imports, Initialisierung ohne DOMContentLoaded, eingeschraenkte Globals, Verlaufsrendering ueber replaceChildren+appendChild(li). Folgeauflagen aus Paladin TASK-65.3.1: F1 createFrontendApp muss HTTP-Testmodus (listen 0) sauber von Produktion-HTTPS/8150 trennen; F2 app.js exakt nach VM-Vertrag; F3 D1 beforeSeq=-1/abc/1.5 ergibt INVALID_QUERY/not_integer (rest.yaml 305-313, sanktionierte Lesart rest-history.test.ts). AUTH_MODE=off: geschuetzte Routen 404 (10 it.todo Auth bleiben fuer TASK-65.4.2). WebUI-IDs/Texte byte-genau nach ADR-007 (8 IDs inkl. project-name=nodejs, U+2026/U+2014, ASCII-Operatoren + - * /). Checks: alle Frontend-/WebUI-/Vertragstests gruen ausser 10 it.todo, merge-task 9/9, build/typecheck/lint/format:check/prettier gruen; bats 52/52, check-docs 391.

---
<!-- COMMENTS:END -->
