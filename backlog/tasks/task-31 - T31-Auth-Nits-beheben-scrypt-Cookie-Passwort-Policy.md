---
id: TASK-31
title: 'T31 - Auth: Nits beheben (scrypt, Cookie, Passwort-Policy)'
status: Done
assignee: []
created_date: '2026-12-18 07:40'
updated_date: '2026-12-18 18:15'
labels: []
dependencies: []
type: chore
ordinal: 31000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aus Review-Nits 13-15. scrypt-Parameter an die aktuelle OWASP-Empfehlung anpassen oder begründen; Cookie optional mit __Host--Präfix und Secure bei HTTPS-Betrieb; Mindestlänge/Policy für Seed-Passwörter.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Je Punkt Entscheidung mit Begründung, Tests grün.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-18 18:15
---
Test-Gate: final PASS auf 1485545 - 419/419 Tests, 0 skipped; tsc/eslint/prettier/build Exit 0; Rollen-Grenze je Commit ok; Nits-Tests 3x stabil (19/19).
---

author: paladin
created: 2026-12-18 18:15
---
Review: approve mit Auflagen F1 (Dummy-Hash-Timing), F2 (Seed-Parameter), F3 (Kosten-Doku); alle umgesetzt. Re-Review: approve; Restpunkte N-b1..N-b3 nicht blockierend.
---

author: judge
created: 2026-12-18 18:15
---
Judge: pass, AC #1 erfuellt (Votum review/judge/TASK-31.md).
---

author: orchestrator
created: 2026-12-18 18:15
---
Merge nach gruenen Gates.
---
<!-- COMMENTS:END -->
