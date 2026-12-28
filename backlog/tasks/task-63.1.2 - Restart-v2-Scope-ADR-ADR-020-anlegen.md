---
id: TASK-63.1.2
title: 'Restart v2: Scope-ADR (ADR-020) anlegen'
status: To Do
assignee:
  - governance
created_date: '2026-12-28T20:01:02Z'
labels: []
milestone: m-3
dependencies:
  - TASK-64.4.1
references:
  - docs/adr/README.md
  - docs/workflow.md
  - docs/templates/adr.md
parent_task_id: TASK-63.1
type: docs
ordinal: 93000
workflow_history:
  - at: '2026-12-28T20:01:02Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Dokumentiert den Restart v2 als Architekturentscheidung: Scope (Abbau- und Behalten-Liste), Fortgeltung der ADR-001..019 und Vertraege, Umgang mit alten Nachweisen; setzt den ADR-Index und Verweise fort.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 ADR-020 (oder naechste freie Nummer) ist unter docs/adr/ angelegt und im ADR-Index verlinkt
- [ ] #2 Abbau- und Behalten-Liste sowie Fortgeltung der bestehenden ADRs/Vertraege sind eindeutig festgehalten
- [ ] #3 check-docs.sh --strict und Prettier fuer die neue Datei sind gruen
<!-- AC:END -->
