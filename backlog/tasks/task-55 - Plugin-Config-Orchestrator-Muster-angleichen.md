---
id: TASK-55
title: Plugin-Config Orchestrator-Muster angleichen
status: Done
assignee: []
created_date: '2026-12-26T02:56:10Z'
updated_date: '2026-12-26T02:57:59Z'
field_updated_at:
  status: '2026-12-26T02:57:59.251Z'
  content: '2026-12-26T02:57:59.251Z'
labels: []
dependencies: []
type: task
ordinal: 55000
workflow_history:
  - at: '2026-12-26T02:56:10Z'
    status: To Do
  - at: '2026-12-26T02:57:59Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Nachbesserung aus dem Agent-Bus 2026-12-26: .opencode/oh-my-opencode-slim.json beim Agenten orchestrator um backlog *, *backlog.sh* und git log* (bash/shell) angleichen wie opencode.jsonc; edit/write/apply_patch fuer backlog/ bleiben gesperrt.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 orchestrator.bash und orchestrator.shell in .opencode/oh-my-opencode-slim.json erlauben backlog *, *backlog.sh* und git log*
- [x] #2 JSON gueltig, nur orchestrator-Block geaendert, edit/write/apply_patch weiter gesperrt
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: fast-generic
created: 2026-12-26T02:57:59Z

---

Beleg: Muster backlog *, *backlog.sh* (und git log* bestand) in orchestrator.bash und orchestrator.shell ergaenzt; JSON gueltig (python3 json.load Exit 0), edit/write/apply_patch fuer backlog/ bleiben gesperrt; vitest tests/unit im Worktree 371 passed, 1 skipped.

---
<!-- COMMENTS:END -->
