---
id: TASK-65.5.2
title: 'Restart v2: Doku, README und CHANGELOG auf Ist-Stand bringen'
status: To Do
assignee:
  - governance
created_date: '2026-12-28T20:00:47Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.2.2
  - TASK-65.3.2
  - TASK-65.4.2
  - TASK-65.4.3
references:
  - docs/index.md
  - docs/PROJECT.md
  - docs/architecture.md
  - docs/testing.md
  - README.md
  - CHANGELOG.md
parent_task_id: TASK-65.5
type: docs
ordinal: 91000
workflow_history:
  - at: '2026-12-28T20:00:48Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aktualisiert README, docs/PROJECT.md, docs/architecture.md, docs/testing.md, docs/auth.md, docs/quality.md, ADR-Status und CHANGELOG mit Testzahlen, Struktur und Befehlen des neu aufgebauten Stacks.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 README beschreibt Start, Tests und Struktur des neuen Stands ohne veraltete Pfade
- [ ] #2 scripts/check-docs.sh --strict liefert Exit 0; keine Details im Widerspruch zu REQUIREMENTS/SPECS
- [ ] #3 CHANGELOG nennt den Neuaufbau und die Test-/Nachweisstaende inklusive TASK-IDs
- [ ] #4 Branch/PR nur mit Rolle governance (ROLE=governance) committet
<!-- AC:END -->
