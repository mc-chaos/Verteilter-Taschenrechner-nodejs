---
id: TASK-22
title: >-
  T22 — Delegations- und Berichtskonventionen schärfen und markdownlint-Rauschen
  beseitigen
status: Done
assignee: []
created_date: '2026-12-11 09:17'
updated_date: '2026-12-11 09:26'
labels: []
dependencies: []
type: task
ordinal: 22000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Fuenf kleine Verbesserungen aus einer Reflexion: Rundenstart-Regel (Preset vor dem Delegieren validieren), Delegations-Regel (Task zuerst anlegen, ID ermitteln, dann Branch und Worktree benennen), markdownlint-Filter fuer backlog/ im Hook 010, Label-Konvention fuer Berichte und Buendeln von Statusabfragen. Keine Berechtigungsaenderung.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 AGENTS.md nennt eine Rundenstart-Regel, die das Preset vor dem Delegieren validiert
- [x] #2 AGENTS.md nennt die Delegations-Regel: Task zuerst anlegen, ID ermitteln, dann Branch und Worktree benennen
- [x] #3 AGENTS.md nennt die Label-Konvention fuer Berichte sowie das Buendeln von Statusabfragen
- [x] #4 Der Hook 010-lint-and-format uebergibt keine Dateien unter backlog/ mehr an markdownlint
- [x] #5 Die Testsuite und die vier Pruefungen laufen nach den Aenderungen gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-11 09:26
---
Test-Gate grün: AGENTS.md traegt die vier Regeln (Rundenstart mit validate_config.py, ID-Ableitung statt Vorhersage, Label-Praefixe, gebuendelte Statusabfragen). Hook 010 uebergibt backlog/-Dateien nicht mehr an markdownlint (de72f85); bash -n und shellcheck Exit 0. Volle Suite 22 Dateien / 275 Tests, lint, typecheck, build und format:check je Exit 0.
---
<!-- COMMENTS:END -->
