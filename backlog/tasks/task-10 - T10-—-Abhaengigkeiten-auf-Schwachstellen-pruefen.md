---
id: TASK-10
title: T10 — Abhaengigkeiten auf Schwachstellen pruefen
status: To Do
assignee: []
created_date: '2026-12-09 18:20'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
npm ci meldet drei Schwachstellen in den Abhaengigkeiten und eslint ist als veraltet markiert. Pruefung und Entscheidung ueber Aktualisierung oder dokumentierte Abweichung.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Die drei gemeldeten Schwachstellen sind benannt und je Paket bewertet
- [ ] #2 Fuer jede Schwachstelle ist entschieden ob sie behoben oder als Abweichung dokumentiert wird
- [ ] #3 Die veraltete eslint-Version ist bewertet und die Entscheidung ist dokumentiert
- [ ] #4 Nach einer Aktualisierung laufen lint typecheck build und format:check weiterhin gruen
<!-- AC:END -->
