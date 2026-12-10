---
id: TASK-17
title: 'T17 — Hook 010: Vertragsdateien vom lokalen YAML-Lint ausnehmen'
status: Done
assignee: []
created_date: '2026-12-10 14:44'
updated_date: '2026-12-10 15:57'
labels: []
dependencies: []
type: task
ordinal: 17000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Der pre-commit-Hook 010-lint-and-format ruft fuer gestagte YAML-Dateien ein lokales yamllint mit Standardkonfiguration auf. Die Vertragsdatei docs/specs/rest.yaml verletzt diese Standardregeln (Zeilenlaenge ueber 80 Zeichen, Leerzeichen in geschweiften Klammern, kein Zeilenende am Dateiende). .megalinter.yaml schliesst docs/specs/rest.yaml bewusst von allen Lintern aus, weil ein Umformatieren den geparsten Vertragstext aendern wuerde, unter anderem den byte-genauen WebUI-Timeout-Text. Der Hook kennt diese Ausnahme nicht und blockiert deshalb jede Aenderung an rest.yaml, aktuell die Arbeit an TASK-14. Der Task zieht die Ausnahme im Hook nach.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Der pre-commit-Hook 010 laesst docs/specs/rest.yaml beim lokalen YAML-Lint aus, ohne die Pruefung fuer andere YAML-Dateien abzuschwaechen
- [x] #2 Die Ausnahme ist im Hook mit Verweis auf die Begruendung in .megalinter.yaml kommentiert
- [x] #3 Ein Commit, der eine andere YAML-Datei aendert, wird weiterhin vom lokalen YAML-Lint geprueft
- [x] #4 Die uebrigen pre-commit-Pruefungen laufen weiterhin durch
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-10 15:57
---
Test-Gate grün auf Branch M1/task-17-hook-yaml-ausnahme (HEAD c12c55b): Der Hook meldet bei einer absichtlich fehlerhaften YAML-Datei weiterhin einen yamllint-Befund mit Exit 1 — andere YAML-Dateien werden also weiterhin geprüft. Bei gestagter docs/specs/rest.yaml endet der Hook mit Exit 0. Die übrigen pre-commit-Prüfungen laufen unverändert durch. Nachgewiesen durch den erfolgreichen Commit von TASK-14, der rest.yaml ändert.
---
<!-- COMMENTS:END -->
