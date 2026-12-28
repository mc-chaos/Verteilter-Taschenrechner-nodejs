---
id: TASK-63
title: '[epic] Restart v2: Planung und Steuerung'
status: In Progress
assignee:
  - orchestrator
created_date: '2026-12-28T19:58:35Z'
updated_date: '2026-12-28T20:01:10Z'
field_updated_at:
  content: '2026-12-28T20:01:10.154Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/requirements/REQUIREMENTS.md
  - docs/SPECS.md
  - docs/workflow.md
  - docs/task-management.md
type: task
ordinal: 63000
workflow_history:
  - at: '2026-12-28T19:58:36Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Steuert den Restart v2 (Workroot TASK-2, menschlich freigegeben 2026-12-28): Backlog-Plan mit Epics, Stories und Tasks, Planungs-Gate und Scope-Entscheidung. Grundlage: docs/requirements/REQUIREMENTS.md, docs/SPECS.md, docs/specs/*, docs/adr/*, docs/workflow.md.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Milestone m-3 (M4 Restart v2) enthaelt einen [epic]-Task mit Marker 'Planning-Gate: PASS' und Kind-Tasks ueber parent
- [ ] #2 Alle Restart-Tasks sind in Epic/Story/Task gegliedert, mit Assignee, Spezifikations-Referenzen, Abhaengigkeiten und messbaren ACs
- [ ] #3 Scope-ADR zu Restart v2 (Abbau- und Behalten-Liste) ist beschlossen und verlinkt
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T20:01:10Z

---

Planning-Gate: PASS. Beleg: Milestone m-3 (M4 Restart v2) mit 3 Epics (TASK-63 Planung, TASK-64 Abbau, TASK-65 Neuaufbau), 10 Stories und 19 Task-/Subtask-Eintraegen (TASK-63.1, 63.1.1, 63.1.2, 64.1-64.4 mit je Unter-Task, 65.1-65.5 mit Unter-Tasks), alle mit Assignee, Spec-Referenzen, Abhaengigkeiten und messbaren ACs. Menschliche Freigabe: Workroot TASK-2 (Restart v2) vom 2026-12-28. Branch-Namensabweichung: 'Restart v2' ist als Git-Ref ungueltig (Leerzeichen) und der Branch-Hook verlangt M<id>/task-<id>-...; Arbeit laeuft in M4/task-<id>-<slug>.

---
<!-- COMMENTS:END -->
