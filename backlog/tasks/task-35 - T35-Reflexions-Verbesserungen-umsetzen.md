---
id: TASK-35
title: T35 - Reflexions-Verbesserungen umsetzen
status: Done
assignee: []
created_date: '2026-12-18 19:46'
updated_date: '2026-12-19 00:23'
labels: []
dependencies: []
ordinal: 35000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Vier wiederkehrende Reibungspunkte aus der Reflexion beheben: Merge-Helferskript, Backlog-Worktree-Regel, fehlende Votum-Vorlage, MegaLinter-Retry-Hinweis.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Merge-Helferskript und Workflow-Abschnitt existieren.
- [x] #2 Backlog-Worktree-Regel ist dokumentiert.
- [x] #3 docs/templates/votum.md existiert und der Judge-Verweis ist gültig.
- [x] #4 MegaLinter-Retry-Hinweis ist in docs/quality.md.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-19 00:22
---
Finales Gate: PASS auf 4509c14 - 438/438 Tests, 0 skipped; tsc/eslint/build Exit 0; Rollen-Grenze je Commit ok; merge-task-Test 3x 9/9; shellcheck ok. Prettier-V4 rot nur wegen vorbestehender, von TASK-35 unberuehrter tests/unit/backend-Dateien ausserhalb des offiziellen format:check-Scopes.
---

author: orchestrator
created: 2026-12-19 00:22
---
Merge nach gruenen Gates.
---

author: paladin
created: 2026-12-19 00:23
---
Review: approve mit Auflagen -> A1-A3 umgesetzt (Doku-Exit-3-Semantik korrigiert, Merge-Plausibilisierung HEAD^2/head_before, 9 Testfaelle).
---

author: judge
created: 2026-12-19 00:23
---
Judge final: pass, alle 4 AC erfuellt (Votum review/judge/TASK-35-final.md).
---
<!-- COMMENTS:END -->
