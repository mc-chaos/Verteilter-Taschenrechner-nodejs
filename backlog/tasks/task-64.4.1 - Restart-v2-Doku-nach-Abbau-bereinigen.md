---
id: TASK-64.4.1
title: 'Restart v2: Doku nach Abbau bereinigen'
status: To Do
assignee:
  - governance
created_date: '2026-12-28T19:59:25Z'
labels: []
milestone: m-3
dependencies:
  - TASK-64.1.1
  - TASK-64.2.1
  - TASK-64.3.1
references:
  - docs/index.md
  - docs/SPECS.md
  - docs/architecture.md
  - docs/testing.md
  - docs/auth.md
  - docs/quality.md
  - CHANGELOG.md
parent_task_id: TASK-64.4
type: docs
ordinal: 74000
workflow_history:
  - at: '2026-12-28T19:59:26Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Entfernt/aktualisiert Verweise auf geloeschte src-, tests-, config- und Skript-Pfade in README.md und docs/ (PROJECT, architecture, SPECS, testing, auth, quality, robotframework-atdd, specs/database, ADR-Index, ADRs, Nachweise, Projektstart-Marker), markiert historische Nachweise und ADRs als Historie und ergaenzt CHANGELOG.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 scripts/check-docs.sh --strict liefert Exit 0
- [ ] #2 Keine verlinkten oder genannten Pfade in README.md und docs/ zeigen auf geloeschte Dateien (src/**, App-Tests, config/**, App-Skripte)
- [ ] #3 Historische Dokumente (alte Nachweise, superseded ADRs) sind als Historie gekennzeichnet statt geloescht
- [ ] #4 CHANGELOG.md ist um den Doku-/Abbau-Stand ergaenzt; skills-review-check.sh --strict bleibt gruen
- [ ] #5 Branch/PR nur mit Rolle governance (ROLE=governance) committet
<!-- AC:END -->
