---
id: TASK-51
title: WebUI-Port auf 8150 umstellen
status: Done
assignee: []
created_date: '2026-12-21T21:45:00Z'
updated_date: '2026-12-26T01:59:05Z'
field_updated_at:
  status: '2026-12-26T01:59:05.682Z'
  content: '2026-12-26T01:59:05.682Z'
labels: []
milestone: m-2
dependencies: []
type: chore
ordinal: 51000
workflow_history:
  - at: '2026-12-26T01:59:05Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aufgabe M3: alle WebUI-Vorkommen von 8080 auf 8150; Skripte, Config, Doku und Tests; kein relevantes 8080 mehr.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 alle WebUI-Vorkommen von 8080 auf 8150
- [x] #2 Skripte, Config, Doku und Tests
- [x] #3 kein relevantes 8080 mehr
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: fast-generic
created: 2026-12-26T01:59:05Z

---

Beleg: rest.yaml Z.82 auf 8150 korrigiert (grep rest.yaml: 76/82 = 8150, kein 8080); Rollen-Commits warden/smith/prover/governance; npx vitest run --exclude "worktrees/**" Exit 0 (46 passed, 1 skipped; 460 Tests passed); Restgrep 8080 nur historisch in docs/nachweise/TASK-7.md.

---
<!-- COMMENTS:END -->
