---
id: TASK-21
title: T21 — clean-tmp.sh versionieren und Scratch-Verzeichnis leeren
status: In Progress
assignee: []
created_date: '2026-12-11 07:30'
updated_date: '2026-12-11 07:38'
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
- [x] #1 scripts/clean-tmp.sh ist versioniert und stimmt byte-identisch mit der bisher untracked Datei ueberein
- [x] #2 Das Verhalten des Skripts ist belegt: Standardmodus loescht nichts, symbolische Links und git-getrackte Pfade werden uebersprungen
- [x] #3 Die Dokumentation nennt das Skript und seine Wirkung, und das CHANGELOG traegt den Eintrag
- [ ] #4 Der Haupt-Checkout ist nach dem Merge sauber bis auf tmp/, und die zuvor gemeldeten Scratch-Kandidaten sind geloescht
- [x] #5 Die Testsuite und die vier Pruefungen laufen nach den Aenderungen gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-11 07:38
---
Test-Gate grün: scripts/clean-tmp.sh ist byte-identisch uebernommen (sha256 0a0352e9b202d0a1bac14b0fcbb75972ceb5310c58c19deba1008dd550994f90, cmp_exit=0, Index 100755). bash -n und shellcheck je Exit 0. Der Dry-Run nennt 9 Kandidaten mit 51355 B und loescht nichts. Dokumentation in docs/observability.md, docs/PROJECT.md und docs/SPECS.md, CHANGELOG unter Unreleased/Added. Bekannte Grenze: --dir erlaubt Ziele ausserhalb der Git-Wurzel, und bei Verzeichnis-Kandidaten wird der Inhalt nicht einzeln auf git-getrackte Dateien geprueft; beides ist in docs/observability.md benannt. Nicht-blockierender Befund: shfmt meldet Formatierungsdifferenzen in scripts/clean-tmp.sh; die Datei wurde bewusst unveraendert uebernommen.
---
<!-- COMMENTS:END -->
