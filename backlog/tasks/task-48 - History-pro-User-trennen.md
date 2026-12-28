---
id: TASK-48
title: History pro User trennen
status: Done
assignee: []
created_date: '2026-12-21T21:44:00Z'
updated_date: '2026-12-26T02:08:51Z'
field_updated_at:
  status: '2026-12-26T02:08:51.873Z'
  content: '2026-12-26T02:08:51.873Z'
labels: []
milestone: m-2
dependencies: []
type: feature
ordinal: 48000
workflow_history:
  - at: '2026-12-26T02:08:51Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aufgabe M3: calculations.user_id plus Migration; jeder Nutzer liest nur seine History; Test beweist die Trennung.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 calculations.user_id plus Migration
- [x] #2 jeder Nutzer liest nur seine History
- [x] #3 Test beweist die Trennung
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: fast-generic
created: 2026-12-26T02:08:51Z

---

Beleg: AC #1 Migration config/migrations/V002__auth.sql:17 ALTER TABLE calculation ADD COLUMN user_id BIGINT REFERENCES users(id), Index :21; Backend-Write src/backend/src/bootstrap.ts:29, Session-Bindung src/frontend/src/bootstrap.ts:223-248. AC #2 GET /api/history filtert per Session-user_id (src/frontend/src/app.ts:433-445, src/frontend/src/history-repository.ts:50-57). AC #3 npx vitest run tests/unit/frontend/auth-history-filter.test.ts tests/unit/frontend/history-scope.test.ts tests/unit/frontend/history-repository.test.ts --reporter=verbose: Exit 0, 3 Dateien, 21 Tests passed; Trennung zweier Nutzer belegt durch 'trennt zwei Nutzer: derselbe Endpunkt liefert je Session andere Eintraege' (auth-history-filter.test.ts) und 'session: liefert nur die eigenen Zeilen (Regression)' (history-scope.test.ts: session-1 liefert [31], session-2 liefert [32]).

---
<!-- COMMENTS:END -->
