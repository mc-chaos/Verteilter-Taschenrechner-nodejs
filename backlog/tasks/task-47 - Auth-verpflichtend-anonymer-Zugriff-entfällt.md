---
id: TASK-47
title: 'Auth verpflichtend: anonymer Zugriff entfällt'
status: Done
assignee: []
created_date: '2026-12-21T21:44:00Z'
updated_date: '2026-12-26T02:07:40Z'
field_updated_at:
  status: '2026-12-26T02:07:40.186Z'
  content: '2026-12-26T02:07:40.186Z'
labels: []
milestone: m-2
dependencies: []
type: feature
ordinal: 47000
workflow_history:
  - at: '2026-12-26T02:07:40Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aufgabe M3: ohne Login kein Rechnerzugriff; AUTH_MODE-Default an; betroffene PDR/ADR per Supersede; Doku aktualisiert.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 ohne Login kein Rechnerzugriff
- [x] #2 AUTH_MODE-Default an
- [x] #3 betroffene PDR/ADR per Supersede nachgezogen
- [x] #4 Doku aktualisiert
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: fast-generic
created: 2026-12-26T02:07:40Z

---

Beleg: AUTH_MODE-Default session in src/backend/src/bootstrap.ts und src/frontend/src/bootstrap.ts (Commit 941b01c); Beispielumgebung AUTH_MODE=session (2481e60); Tests auf Default session umgestellt, inkl. 401-Verhalten ohne Login (Commit d96d4ad); ADR-017 neu, ADR-012 auf superseded, Doku/CHANGELOG nachgezogen (e792177). npx vitest run --exclude "worktrees/**" Exit 0: 46 passed, 1 skipped, 462 Tests passed, 1 skipped, 5 todo. AC #1-#4 belegt.

---
<!-- COMMENTS:END -->
