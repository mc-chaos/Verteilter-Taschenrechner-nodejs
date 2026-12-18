---
id: TASK-28
title: 'T28 - Auth: Login-Rate-Limit härten'
status: Done
assignee: []
created_date: '2026-12-18 07:39'
updated_date: '2026-12-18 17:02'
labels: []
dependencies: []
type: enhancement
ordinal: 28000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aus Review-Befund 6. Limit pro IP UND pro Username; Zähler vor der scrypt-Verifikation reservieren (kein TOCTOU-Burst); Erfolg setzt nur den eigenen Zähler zurück.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Tests für parallele Anfragen und Username-Limit; bestehende 429-Semantik bleibt.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-18 17:01
---
Test-Gate: final PASS auf 9ea0480 - 392/392 Tests, 0 skipped; tsc/eslint/prettier/build Exit 0; Rollen-Grenze je Commit ok; TOCTOU-Test 3x stabil.
---

author: paladin
created: 2026-12-18 17:01
---
Review 1: approve mit Auflagen (F1 Speicherwachstum blockierend, F2-F4 Doku, F5 Test, F6 CHANGELOG). Review 2: approve - F1 behoben, F5/F6 erledigt, F2-F4 dokumentiert. Folgepunkte N1/N2 nicht blockierend.
---

author: judge
created: 2026-12-18 17:02
---
Judge: pass, AC #1 erfüllt (Votum review/judge/TASK-28.md).
---

author: orchestrator
created: 2026-12-18 17:02
---
Merge nach gruenen Gates. Folgepunkte N1/N2 als TASK-32/TASK-33 angelegt.
---
<!-- COMMENTS:END -->
