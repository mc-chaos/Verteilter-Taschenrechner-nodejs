---
id: TASK-64
title: '[epic] Restart v2: Alt-Artefakte abbauen'
status: Done
assignee:
  - orchestrator
created_date: '2026-12-28T19:58:49Z'
updated_date: '2026-12-28T21:25:49Z'
field_updated_at:
  status: '2026-12-28T21:25:49.804Z'
  content: '2026-12-28T21:25:49.804Z'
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
  - at: '2026-12-28T21:25:49Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Entfernt die bisherige Taschenrechner-Implementierung (Quellen, App-Tests, Runtime-Konfiguration, App-Betriebsskripte, App-Tooling) in rollengetrennten PRs, erhalten bleiben Doku, ADRs/PDRs, README, Backlog, Workflow, Hooks, CI und Prozess-Skripte.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Alte App-Artefakte sind auf main entfernt (src/**, App-Tests, config/, App-Betriebsskripte, App-Workspaces)
- [x] #2 Doku, ADRs/PDRs, README, Workflow, Hooks, CI und 9 Prozess-Skripte samt 9 Infra-Tests sind erhalten und gruen
- [x] #3 Keine Doku-Links verweisen auf geloeschte Dateien (check-docs.sh --strict Exit 0)
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T21:25:49Z

---

Epic abgeschlossen: alle vier Stories Done, main = de6abec, Sync 0 0.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Alt-Artefakte in vier Rollen-PRs abgebaut: TASK-64.1.1 (prover, PR #18/2aa9eb7: 58 App-Tests entfernt, 9 Infra-Tests erhalten), TASK-64.2.1 (smith, PR #22/9a5c0ec: 29 src-Dateien entfernt, Manifeste geleert), TASK-64.3.1 (warden, PR #24/66935a1: config/, 10 App-Skripte, Beispiel-Umgebungsdatei entfernt, doctor.sh bereinigt), TASK-64.4.1 (governance, PR #25/de6abec: Doku bereinigt, historische Nachweise markiert, CHANGELOG). Alle Gates PASS; check-docs --strict Exit 0 (391 Links); bats 52/52; npm test 9/9; main sync 0 0; keine Worktrees/Branches offen. Doku, ADRs, Workflow, Hooks, CI, 9 Prozess-Skripte erhalten.
<!-- SECTION:FINAL_SUMMARY:END -->
