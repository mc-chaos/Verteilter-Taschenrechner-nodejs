---
id: TASK-30
title: 'T30 - Auth: Off-Modus-History-Semantik klären'
status: Done
assignee: []
created_date: '2026-12-18 07:40'
updated_date: '2026-12-18 17:39'
labels: []
dependencies: []
type: enhancement
ordinal: 30000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aus Review-Befund 12. In AUTH_MODE=off liest /api/history ohne user_id-Filter auch Datensätze aus Session-Läufen. Entweder filtern (nur user_id IS NULL) oder die Umschalt-Semantik dokumentieren.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Entscheidung in ADR/Doku festgehalten und getestet.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-18 17:39
---
Test-Gate: final PASS auf e543276 - 407/407 Tests, 0 skipped; tsc/eslint/prettier/build Exit 0; Rollen-Grenze je Commit ok; History-Tests 3x stabil (13/13).
---

author: paladin
created: 2026-12-18 17:39
---
Review: approve mit nicht-blockierenden Auflagen F1 (beforeSeq-Test) und F2 (Doku-Konsistenz); beide umgesetzt in 3408b93/e543276.
---

author: judge
created: 2026-12-18 17:39
---
Judge: pass, AC #1 erfuellt (Votum review/judge/TASK-30.md).
---

author: orchestrator
created: 2026-12-18 17:39
---
Merge nach gruenen Gates.
---
<!-- COMMENTS:END -->
