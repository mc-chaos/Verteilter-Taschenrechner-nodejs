---
id: TASK-9
title: T9 — WebUI mit Polling Anzeige und History-Darstellung
status: To Do
assignee: []
created_date: '2026-12-09 18:20'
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
- [ ] #1 Die WebUI pollt alle 500 ms und zeigt ein Ergebnis nur nach eigener 202-Antwort und seq groesser baselineSeq
- [ ] #2 Nach zehn Sekunden erscheint exakt der spezifizierte Timeout-Text
- [ ] #3 Die DOM-Elemente mit den spezifizierten IDs sind vorhanden
- [ ] #4 Die Texte der WebUI entsprechen byte-genau der Spezifikation
- [ ] #5 Die Unit-Tests der WebUI laufen gruen
<!-- AC:END -->
