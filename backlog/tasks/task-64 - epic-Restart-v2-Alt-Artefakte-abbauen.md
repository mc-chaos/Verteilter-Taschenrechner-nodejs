---
id: TASK-64
title: '[epic] Restart v2: Alt-Artefakte abbauen'
status: To Do
assignee:
  - orchestrator
created_date: '2026-12-28T19:58:49Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/requirements/REQUIREMENTS.md
  - docs/architecture.md
  - AGENTS.md
type: task
ordinal: 66000
workflow_history:
  - at: '2026-12-28T19:58:50Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Entfernt die bisherige Taschenrechner-Implementierung (Quellen, App-Tests, Runtime-Konfiguration, App-Betriebsskripte, App-Tooling) in rollengetrennten PRs, erhalten bleiben Doku, ADRs/PDRs, README, Backlog, Workflow, Hooks, CI und Prozess-Skripte.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Alte App-Artefakte sind auf main entfernt (src/**, App-Tests, config/, App-Betriebsskripte, App-Workspaces)
- [ ] #2 Doku, ADRs/PDRs, README, Workflow, Hooks, CI und 9 Prozess-Skripte samt 9 Infra-Tests sind erhalten und gruen
- [ ] #3 Keine Doku-Links verweisen auf geloeschte Dateien (check-docs.sh --strict Exit 0)
<!-- AC:END -->
