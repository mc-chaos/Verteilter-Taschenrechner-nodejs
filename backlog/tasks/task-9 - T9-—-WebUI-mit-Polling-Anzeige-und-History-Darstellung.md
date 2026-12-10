---
id: TASK-9
title: T9 — WebUI mit Polling Anzeige und History-Darstellung
status: Done
assignee: []
created_date: '2026-12-09 18:20'
updated_date: '2026-12-10 15:53'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Statische Oberflaeche des Frontends gemaess Spezifikation. Sie pollt das Ergebnis und zeigt es nur nach eigener Annahme an. Schreibt ausschliesslich unter src/frontend/public und fasst weder die Wurzel-Manifeste noch das Workspace-Manifest an.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Die WebUI pollt alle 500 ms und zeigt ein Ergebnis nur nach eigener 202-Antwort und seq groesser baselineSeq
- [x] #2 Nach zehn Sekunden erscheint exakt der spezifizierte Timeout-Text
- [x] #3 Die DOM-Elemente mit den spezifizierten IDs sind vorhanden
- [x] #4 Die Texte der WebUI entsprechen byte-genau der Spezifikation
- [x] #5 Die Unit-Tests der WebUI laufen gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-10 15:53
---
Test-Gate grün auf Branch M1/task-9-webui (HEAD c3292a7): 207 von 207 Tests (168 bestehende plus 39 neue), lint, typecheck, build und format:check je Exit 0. Die Tests führen app.js in einer Node-VM mit einem minimalen DOM-Double aus; es wurde keine DOM-Testumgebung installiert.
---

author: judge
created: 2026-12-10 15:53
---
Judge: pass, keine blockierenden Befunde. AC #1 erfüllt (500-ms-Raster, Anzeige nur bei eigener 202-Antwort, exakter requestId-Gleichheit und seq > baselineSeq; der 502-Pfad zeigt nichts). AC #2 erfüllt (absolute Frist t0 + 10 s ab POST-Dispatch, eine späte 202 verlängert nicht; Timeout-Text byte-genau mit U+2014). AC #3 erfüllt (alle sieben DOM-IDs aus ADR-007). AC #4 erfüllt (alle Texte byte-genau, Wartetext mit U+2026). AC #5 erfüllt (Tests führen das Verhalten aus, statt den Quelltext abzusuchen). Der Branch fasst weder Wurzel- noch Workspace-Manifeste an.
---

author: paladin
created: 2026-12-10 15:53
---
Review (paladin): pass mit Auflagen. Kein XSS-Sink — Ergebnis und History-Einträge laufen über textContent und erzeugte DOM-Knoten, kein innerHTML, kein eval. Keine Geheimnisse, keine externen URLs. Die Annahmebedingung ist korrekt, die requestId wird je Einsendung frisch erzeugt. Auflage: Das Polling-Intervall einer überholten Einsendung wurde nie aufgeräumt. Behoben: roter Test in aa64f2b, Korrektur in c3292a7, Test grün.
---
<!-- COMMENTS:END -->
