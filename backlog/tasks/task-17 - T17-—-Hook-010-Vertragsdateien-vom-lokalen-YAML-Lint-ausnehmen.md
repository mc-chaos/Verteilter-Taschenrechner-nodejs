---
id: TASK-17
title: 'T17 — Hook 010: Vertragsdateien vom lokalen YAML-Lint ausnehmen'
status: To Do
assignee: []
created_date: '2026-12-10 14:44'
updated_date: '2026-12-10 14:44'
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
- [ ] #1 Der pre-commit-Hook 010 laesst docs/specs/rest.yaml beim lokalen YAML-Lint aus, ohne die Pruefung fuer andere YAML-Dateien abzuschwaechen
- [ ] #2 Die Ausnahme ist im Hook mit Verweis auf die Begruendung in .megalinter.yaml kommentiert
- [ ] #3 Ein Commit, der eine andere YAML-Datei aendert, wird weiterhin vom lokalen YAML-Lint geprueft
- [ ] #4 Die uebrigen pre-commit-Pruefungen laufen weiterhin durch
<!-- AC:END -->
