---
id: TASK-21
title: T21 — clean-tmp.sh versionieren und Scratch-Verzeichnis leeren
status: To Do
assignee: []
created_date: '2026-12-11 07:30'
labels: []
dependencies: []
type: task
ordinal: 21000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Der Mensch hat entschieden, dass scripts/clean-tmp.sh versioniert wird. Die Datei liegt bisher nur untracked im Haupt-Checkout, wurde nie committet und nie mit --apply ausgefuehrt; Herkunft und Pruefung sind offen. Aufgabe: die Datei byte-identisch versionieren, ihr tatsaechliches Verhalten belegen, sie in der Dokumentation nennen und das CHANGELOG nachziehen. Ausserdem Freigabe zum Loeschen der Scratch-Kandidaten unter tmp/ nach belegtem Dry-Run.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 scripts/clean-tmp.sh ist versioniert und stimmt byte-identisch mit der bisher untracked Datei ueberein
- [ ] #2 Das Verhalten des Skripts ist belegt: Standardmodus loescht nichts, symbolische Links und git-getrackte Pfade werden uebersprungen
- [ ] #3 Die Dokumentation nennt das Skript und seine Wirkung, und das CHANGELOG traegt den Eintrag
- [ ] #4 Der Haupt-Checkout ist nach dem Merge sauber bis auf tmp/, und die zuvor gemeldeten Scratch-Kandidaten sind geloescht
- [ ] #5 Die Testsuite und die vier Pruefungen laufen nach den Aenderungen gruen
<!-- AC:END -->
