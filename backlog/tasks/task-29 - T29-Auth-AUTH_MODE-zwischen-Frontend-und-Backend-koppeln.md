---
id: TASK-29
title: 'T29 - Auth: AUTH_MODE zwischen Frontend und Backend koppeln'
status: Done
assignee: []
created_date: '2026-12-18 07:39'
updated_date: '2026-12-18 17:20'
labels: []
dependencies: []
type: enhancement
ordinal: 29000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aus Review-Befund 9. Bei Frontend session und Backend off verarbeitet das Backend Rechnungen anonym (user_id NULL), obwohl das Frontend Tokens ausstellt. Statt best-effort-Warnung eine harte Kopplung (gemeinsame Konfiguration oder Abbruch).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Mismatch wird erkannt und führt zu Abbruch oder eindeutiger Fehlkonfiguration; Test deckt beide Richtungen ab.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-18 17:20
---
Test-Gate: final PASS auf fdbb704 - 403/403 Tests, 0 skipped; tsc/eslint/prettier/build Exit 0; Rollen-Grenze je Commit ok; Konsistenz-Tests 3x stabil (13/13).
---

author: paladin
created: 2026-12-18 17:20
---
Review: approve mit Auflagen A1 (Doku/CHANGELOG) und A2 (Testluecken); beide umgesetzt in 3e2974a/fdbb704. Restrisiko getrennte Prozess-Umgebungen dokumentiert.
---

author: judge
created: 2026-12-18 17:20
---
Judge: pass, AC #1 erfuellt (Votum review/judge/TASK-29.md).
---

author: orchestrator
created: 2026-12-18 17:20
---
Merge nach gruenen Gates.
---
<!-- COMMENTS:END -->
