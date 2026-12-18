---
id: TASK-32
title: 'T32 - Auth: Rate-Limit-Eviction haerten'
status: Done
assignee: []
created_date: '2026-12-18 17:03'
updated_date: '2026-12-18 18:38'
labels: []
dependencies: []
type: enhancement
ordinal: 32000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aus Review N1/N4 zu TASK-28. Die Eviction der Rate-Limit-Map verdrängt nach Einfuegereihenfolge und kann aktive IP-/Username-Sperren zuruecksetzen, wenn ein Angreifer maxKeys neue Schluessel anlegt. Fix: aktive/gesperrte Eintraege nicht verdrängen (oder LRU nach Zugriff), Trade-off in docs/auth.md ergaenzen; zusaetzlich den Expiry-Zweig testen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Gesperrte Zaehler ueberleben Eviction; Test fuer Expiry-Zweig; Doku aktualisiert.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-18 18:38
---
Test-Gate: final PASS auf dd6b802 - 424/424 Tests, 0 skipped; tsc/eslint/prettier/build Exit 0; Rollen-Grenze je Commit ok; Rate-Limit-Tests 3x stabil (17/17). Ein frueherer Stack-Timeout war ein Umwelt-Flake (isolierter Lauf 13/13 gruen, final nicht reproduziert).
---

author: paladin
created: 2026-12-18 18:38
---
Review: approve mit Auflagen A1 (diskriminierender Expiry-Test) und A2 (Expiry-Begruendung in docs/auth.md); umgesetzt in 5433d78/dd6b802.
---

author: judge
created: 2026-12-18 18:38
---
Judge: pass, AC #1 erfuellt (Votum review/judge/TASK-32.md).
---

author: orchestrator
created: 2026-12-18 18:38
---
Merge nach gruenen Gates.
---
<!-- COMMENTS:END -->
