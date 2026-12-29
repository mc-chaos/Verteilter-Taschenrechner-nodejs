---
id: TASK-65.3.2
title: 'Restart v2: Frontend und WebUI implementieren (GREEN)'
status: Done
assignee:
  - smith
created_date: '2026-12-28T20:00:12Z'
updated_date: '2026-12-28T23:28:36Z'
field_updated_at:
  status: '2026-12-28T23:28:36.219Z'
  content: '2026-12-28T23:28:36.219Z'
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
  - at: '2026-12-28T23:28:36Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implementiert src/frontend: Express-HTTPS auf Port 8150, WebUI (statische Dateien, DOM-IDs/Texte), REST-Endpunkte, gRPC-Client zum Backend, MQTT-Subscriber, Verlauf aus PostgreSQL, Polling mit Timeout.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Alle Frontend-/WebUI- und Vertragstests sind gruen (GREEN-Beleg im Task)
- [x] #2 REST erfuellt docs/specs/rest.yaml; Ergebnis ausschliesslich ueber MQTT->Polling, kein Ergebnis in der REST-Berechnung-Antwort
- [x] #3 WebUI-IDs und Texte stimmen byte-genau mit ADR-007 ueberein
- [x] #4 Lint, Typecheck und Build sind gruen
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

author: validator
created: 2026-12-28T23:18:31Z

---

Gate: Test — PASS. Beleg: Commit 4e1f88e (PR #39, Basis 3062982) 9 Dateien nur src/frontend/** (A src/frontend/public/{app.js,index.html,style.css}, src/frontend/src/{app,history,mqtt-subscribe,result-store,types}.ts; M src/frontend/src/index.ts); Trailer Role: smith, Task: TASK-65.3.2; keine dist-Dateien, keine Test-Schwaechung. GREEN-Beleg: npm test Exit 0, 20 Dateien, 233 passed, 10 todo (nur rest-auth.test.ts Auth), keine .skip/.only; merge-task 9/9. Stichproben AC2: statische Routen, POST /api/calculation 400 VALIDATION_FAILED / 202 {status,requestId,baselineSeq} ohne Ergebnis / 502 BACKEND_UNAVAILABLE, GET /api/result 204/200 aus Store, GET /api/history beforeSeq exklusiv LIMIT 10, 400 INVALID_QUERY/not_integer fuer -1/abc/1.5, 503 HISTORY_UNAVAILABLE, AUTH_MODE=off Auth-Routen 404; Polling t0=POST-Dispatch, 10000ms Frist, 500ms setTimeout-Kette, AbortController, Anzeige nur 202+requestId+seq groesser baselineSeq, 400 ohne Polling; MQTT Topic taschenrechner/result QoS1, Dedup seq groesser lastSeq, Schema-Validierung, volatiler Store; History SELECT DB-only, Sichtbarkeitsmaske, ISO-UTC-Normalisierung; F1 createFrontendApp HTTP listen(0) getrennt von createFrontendHttpsApp HTTPS/8150. AC3: 8 IDs inkl. project-name=nodejs, U+2026/U+2014, Validierungstexte, ASCII-Operatoren; app.js Plain-Script/VM-Vertrag, replaceChildren+createElement. AC4: build/typecheck/lint/format:check/prettier/bats 52/52/check-docs 391 Exit 0.

---

author: judge
created: 2026-12-28T23:19:43Z

---

Gate: Judge — PASS (Merge-Empfehlung merge). AC1 erfuellt (npm test 20 passed, 233 passed, 10 todo nur Auth rest-auth.test.ts bis TASK-65.4.2). AC2 erfuellt (POST /api/calculation 202 {status,requestId,baselineSeq} nie Ergebnis, baselineSeq vor Dispatch; GET /api/result 200/204; GET /api/history 200/400/503; Fehlercodes deckungsgleich rest.yaml). AC3 erfuellt (8 IDs inkl. project-name=nodejs, U+2026/U+2014, Validierungstexte, ASCII-Operatoren). AC4 erfuellt (build/typecheck/lint/format/bats 52/52/check-docs 391/merge-task 9/9). F1 (HTTP-Testmodus listen(0) getrennt von createFrontendHttpsApp HTTPS/8150), F2 (app.js VM-Vertrag), F3 (beforeSeq=-1 not_integer), AUTH_MODE=off 404, keine neuen Deps, keine Test-Schwaechung, Scope nur src/frontend/**. Offener Punkt D-1 (Governance): README/CHANGELOG fuer TASK-65.3.2 separat nachziehen (nicht blockierend).

---

author: paladin
created: 2026-12-28T23:21:34Z

---

Gate: Devil+Review (paladin) — PASS. REST/rest.yaml vollstaendig erfuellt (statische Routen byte-identisch, beforeSeq -1/abc/1.5 ergibt INVALID_QUERY/not_integer, 202 ohne Ergebnis, 502 ohne Acceptance, fremde requestId nie angezeigt, nur seq groesser baselineSeq, off-Auth-Routen 404); Polling t0=POST-Dispatch, 10s-Frist, 500ms-Raster, Abort, Timeout-Text byte-genau; MQTT QoS1/Dedup; History DB-only ISO-UTC; WebUI 8 IDs inkl. project-name=nodejs, ASCII-Operatoren, app.js nach VM-Vertrag (textContent-only, kein DOMContentLoaded, replaceChildren+appendChild); F1 createFrontendHttpsApp cert+key ohne Insecure-Fallback getrennt vom HTTP-Testmodus; Sicherheit keine Secrets/kein XSS/parametrisierte SQL; Scope nur src/frontend/**, keine neuen Deps/dist. F1 (low): Feldname pem in FrontendTlsOptions irrefuehrend (ist privater Schluessel) — Umbenennung zu key oder Doku, als Folgenotiz fuer 65.4.2/65.4.3 (TLS-Verdrahtung). F2 (informational): history-message unbefuellt, kein Pflichtverstoss. Folgebefunde: Produktionsverdrahtung muss createFrontendHttpsApp nutzen, kein rejectUnauthorized:false; Auth-Routen in 65.4.2; echte mqtt/pg/gRPC-Adapter in 65.5.1. Merge empfohlen.

---

author: validator
created: 2026-12-28T23:25:56Z

---

Gate: Test Doku-PR #40 — PASS. Commit 501e099 (Basis acc12e0) aendert nur 10 Doku-Dateien; Trailer Role: governance, Task: TASK-65.3.2; keine Specs/ADR-Einzeldateien/Code/Tests/Backlog. check-docs --strict Exit 0 (391 Links). Stichproben gegen acc12e0: Statusangaben konsistent (Backend+Frontend/WebUI implementiert, Auth/TLS/Startpfad offen, kein Startpfad behauptet); npm test Exit 0 20 Dateien 233 passed/10 todo (nur rest-auth.test.ts); CHANGELOG-Eintrag TASK-65.3.2 sachlich korrekt. Prettier: 6 Warnungen identisch auf Basis acc12e0, nur Tabellen-Alignment, 0 neue Verstoesse.

---

author: judge
created: 2026-12-28T23:26:16Z

---

Gate: Judge Doku-PR #40 — PASS. Doku-Nachfuehrung D-1 erfuellt; Scope nur 10 Doku-Dateien, Trailer Role: governance, Task: TASK-65.3.2; keine Specs/ADR-Einzeldateien/Code/Tests/Backlog. README/CHANGELOG/Statuskette konsistent mit acc12e0 (Backend+Frontend/WebUI implementiert, Auth/TLS/Startpfad offen; npm test 233/20 Dateien, 10 Auth-it.todo); CHANGELOG-Eintrag TASK-65.3.2 sachlich korrekt; check-docs 391 Exit 0; Prettier-Tabellenbefund vorbestehend bestaetigt. D-1 geschlossen; Merge-Empfehlung merge.

---

author: paladin
created: 2026-12-28T23:27:39Z

---

Gate: Devil+Review Doku-PR #40 (paladin) — PASS. Statusangaben gegen acc12e0 verifiziert (Backend+Frontend/WebUI implementiert, Auth/TLS/Startpfad offen, 20 Testdateien/233 passed/10 Auth-todo, tests/webui vorhanden, keine neuen npm-Deps); CHANGELOG TASK-65.3.2 sachlich korrekt ohne Ueberhoehung; TASK-65.2.2-Eintrag auf FR-01..FR-05 korrigiert; keine Spec-/ADR-Inhaltsaenderung; Scope governance sauber; 8-Docs-Umfang gerechtfertigt. F1 (Folgebefund, low, vorbestehend): Publish-/Discard-Logs nutzen console.error (stderr) statt stdout (mqtt.md 4.3) in service.ts und mqtt-subscribe.ts — als Follow-up fuer 65.4.3/65.5.1. F2: check-docs/Prettier-Baseline ueber Validator. Merge empfohlen.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Frontend und WebUI nach Restart v2 implementiert und gemergt. Commit 4e1f88e, PR #39, Merge-Commit acc12e0; Doku-Nachfuehrung Commit 501e099, PR #40, Merge-Commit 82cf515. main synchron 0\t0. Implementierung: src/frontend/src/{types,result-store,mqtt-subscribe,history,app}.ts + index.ts Re-Export; src/frontend/public/{index.html,app.js,style.css}. REST nach rest.yaml (statische Routen; POST /api/calculation 202 {status,requestId,baselineSeq} nie Ergebnis; GET /api/result 200/204; GET /api/history beforeSeq exklusiv LIMIT 10, 400 INVALID_QUERY/not_integer fuer -1/abc/1.5, 503; AUTH_MODE=off Auth-Routen 404). Polling t0=POST-Dispatch, absolute 10s-Frist, 500ms-Raster, AbortController, 502 ohne Acceptance, fremde requestId nie anzeigen, seq nur groesser baselineSeq, Timeout-Text byte-genau. MQTT Topic taschenrechner/result QoS1, Dedup seq groesser lastSeq inkl. Luecken. History DB-only, ISO-UTC. WebUI 8 IDs inkl. project-name=nodejs, ADR-007-Texte U+2026/U+2014, ASCII-Operatoren; app.js Plain-Script nach VM-Vertrag (ADR-010). F1: createFrontendApp HTTP-Testmodus listen(0) getrennt von createFrontendHttpsApp HTTPS/8150 (TLS-Verdrahtung in 65.4.3/65.5.1). Checks: npm test 20 Dateien 233 passed/10 Auth-it.todo, merge-task 9/9, build/typecheck/lint/format:check/prettier/bats 52/52/check-docs 391 Exit 0. Gates PASS (Test/Judge/Devil+Review fuer Code-PR #39 und Doku-PR #40). Hinweise: FrontendTlsOptions-Feldname pem zu key umbenennen (Folgenotiz 65.4.3); console.error stderr statt stdout (Folgenotiz 65.4.3).
<!-- SECTION:FINAL_SUMMARY:END -->
