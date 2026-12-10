---
id: TASK-19
title: T19 — Offene Punkte aus dem Projektabschluss beheben
status: To Do
assignee: []
created_date: '2026-12-10 17:07'
updated_date: '2026-12-10 17:07'
labels: []
dependencies: []
type: task
ordinal: 19000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Die Rundenendpruefung hat drei Maengel dokumentiert, die ohne Entscheidung des Menschen behebbar sind: der veraltete Kommentar in scripts/run.sh:97-98, der behauptet, die Einstiegsdateien seien leere Geraeste, obwohl sie seit cbda496 echte Dienste starten; die Test-Harness in tests/acceptance/stack-control.ts, die beim Aufraeumen womoeglich nur den npx-Wrapper statt des tsx-Prozesses beendet; und scripts/smoke-runtime.sh, das Node 22 nennt, waehrend das Manifest >=22.23.1 <25 erlaubt. Dazu kommt die veraltete Hash-Angabe in backlog/docs/uebergabe.md. scripts/clean-tmp.sh bleibt unangetastet.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Der Kommentar in scripts/run.sh beschreibt die Einstiegsdateien so, wie sie sich tatsaechlich verhalten
- [ ] #2 scripts/smoke-runtime.sh nennt eine Node-Version, die zum Manifest >=22.23.1 <25 passt
- [ ] #3 Die Test-Harness beendet beim Aufraeumen die Prozessgruppe des gestarteten Dienstes, nicht nur den npx-Wrapper, und die Abnahmetests laufen weiterhin gruen
- [ ] #4 backlog/docs/uebergabe.md nennt keinen veralteten Hash
- [ ] #5 Die Testsuite und die vier Pruefungen laufen nach den Aenderungen gruen
<!-- AC:END -->
