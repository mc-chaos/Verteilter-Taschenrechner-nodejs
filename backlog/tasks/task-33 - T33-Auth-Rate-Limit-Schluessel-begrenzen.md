---
id: TASK-33
title: 'T33 - Auth: Rate-Limit-Schluessel begrenzen'
status: Done
assignee: []
created_date: '2026-12-18 17:03'
updated_date: '2026-12-18 18:52'
labels: []
dependencies: []
type: enhancement
ordinal: 33000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aus Review N2 zu TASK-28. Der Username geht ungekuerzt in den Rate-Limit-Schluessel; maxKeys x grosser Username kann ~1 GB belegen. Fix: Username vor dem Keying kappen (z. B. 256) oder den Schluessel hashen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Schluesselgroesse begrenzt; Test deckt langen Username ab.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-18 18:51
---
Test-Gate: PASS auf 07eec01 - 429/429 Tests, 0 skipped; tsc/eslint/prettier/build Exit 0; Rollen-Grenze je Commit ok; Rate-Limit-Tests 3x stabil (22/22).
---

author: paladin
created: 2026-12-18 18:52
---
Review: approve ohne Auflagen - Hash-Schluessel konsistent, konstant 69 Zeichen, Sperr-Semantik und IP-Seite unveraendert, Doku korrekt.
---

author: judge
created: 2026-12-18 18:52
---
Judge: pass, AC #1 erfuellt (Votum review/judge/TASK-33.md).
---

author: orchestrator
created: 2026-12-18 18:52
---
Merge nach gruenen Gates.
---
<!-- COMMENTS:END -->
