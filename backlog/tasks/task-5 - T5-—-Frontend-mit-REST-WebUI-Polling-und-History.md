---
id: TASK-5
title: T5 — Frontend mit REST WebUI Polling und History
status: To Do
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 00:31'
labels: []
milestone: m-0
dependencies: []
type: feature
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Frontend-Dienst mit REST-Schnittstelle statischer WebUI Ergebnis-Speicher MQTT-Subscriber und History.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 POST /api/calculation antwortet 202 mit status requestId und baselineSeq und validiert vor dem Backend-Kontakt
- [ ] #2 GET /api/result liefert 200 mit Payload oder 204 ohne Body
- [ ] #3 GET /api/history liefert maximal zehn Eintraege absteigend nach seq und ohne das aktuelle Ergebnis
- [ ] #4 Das Fehlerformat entspricht exakt der Spezifikation mit code field und reason
- [ ] #5 Die WebUI pollt alle 500 ms und zeigt ein Ergebnis nur nach eigener 202-Antwort und seq groesser baselineSeq
- [ ] #6 Nach zehn Sekunden erscheint exakt der spezifizierte Timeout-Text
- [ ] #7 Die Unit-Tests des Frontends laufen gruen
<!-- AC:END -->
