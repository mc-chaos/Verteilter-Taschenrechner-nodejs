---
id: TASK-22
title: >-
  T22 — Delegations- und Berichtskonventionen schärfen und markdownlint-Rauschen
  beseitigen
status: To Do
assignee: []
created_date: '2026-12-11 09:17'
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
- [ ] #1 AGENTS.md nennt eine Rundenstart-Regel, die das Preset vor dem Delegieren validiert
- [ ] #2 AGENTS.md nennt die Delegations-Regel: Task zuerst anlegen, ID ermitteln, dann Branch und Worktree benennen
- [ ] #3 AGENTS.md nennt die Label-Konvention fuer Berichte sowie das Buendeln von Statusabfragen
- [ ] #4 Der Hook 010-lint-and-format uebergibt keine Dateien unter backlog/ mehr an markdownlint
- [ ] #5 Die Testsuite und die vier Pruefungen laufen nach den Aenderungen gruen
<!-- AC:END -->
