---
id: TASK-8
title: T8 — Betriebssicherheit und Rollen-Hook nachziehen
status: To Do
assignee: []
created_date: '2026-12-09 17:57'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Behebung der Review-Befunde F1 F2 und F3 aus dem Review zu TASK-3. Muss erledigt sein bevor die Git-Hooks installiert werden.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Der Hook 060-role-write-scope lehnt einen Commit ohne Role-Trailer und ohne Rolle in der Umgebungsvariable ab
- [ ] #2 Die Rolle im Hook stammt nur aus der Umgebungsvariable oder aus dem Role-Trailer der aktuellen Commit-Nachricht
- [ ] #3 Die Bind-Adresse des Brokers wird validiert und bricht bei einer Nicht-Loopback-Adresse ab
- [ ] #4 scripts/run.sh verhindert einen Doppelstart ueber eine Sperre und raeumt nur eigene Container ab
- [ ] #5 doctor.sh und smoke-runtime.sh laufen nach der Aenderung weiterhin gruen
<!-- AC:END -->
