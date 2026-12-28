---
id: TASK-58
title: 'Abgleich _tpl_Project: Doku-Dateien und Vorlagen nachziehen'
status: Done
assignee: []
created_date: '2026-12-28T12:22:44Z'
updated_date: '2026-12-28T15:00:43Z'
field_updated_at:
  status: '2026-12-28T15:00:39.682Z'
  content: '2026-12-28T15:00:43.738Z'
labels: []
dependencies: []
modified_files:
  - CHANGELOG.md
  - docs/abnahme.md
  - docs/agents.md
  - docs/architecture.md
  - docs/best-practices-code-dokumentation.md
  - docs/communication.md
  - docs/index.md
  - docs/post-finish.md
  - docs/robotframework-atdd.md
  - docs/security.md
  - docs/skills-review.md
  - docs/templates/analyse.md
  - docs/templates/backlog-config.yml
  - docs/templates/decision.md
  - docs/templates/epic.md
  - docs/templates/frage.md
  - docs/templates/meilenstein.md
  - docs/templates/meilensteine.md
  - docs/templates/pdr.md
  - docs/templates/planung.md
  - docs/templates/release.md
  - docs/templates/spike.md
  - docs/templates/story.md
  - docs/templates/task.md
  - docs/threat-model.md
priority: high
type: docs
ordinal: 58000
workflow_history:
  - at: '2026-12-28T12:22:45Z'
    status: To Do
  - at: '2026-12-28T15:00:39Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Abgleich mit _tpl_Project (Stand 2026-12-28). Fehlende Doku-Dateien: docs/abnahme.md, docs/agents.md, docs/best-practices-code-dokumentation.md, docs/communication.md, docs/post-finish.md, docs/robotframework-atdd.md, docs/skills-review.md, docs/threat-model.md. Fehlende Vorlagen unter docs/templates/: analyse.md, backlog-config.yml, decision.md, epic.md, frage.md, meilensteine.md, meilenstein.md, pdr.md, planung.md, release.md, spike.md, story.md, task.md. Vorlagen uebernehmen und projektspezifisch (Node/TypeScript) anpassen, in docs/index.md verlinken.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fehlende Doku-Dateien aus dem Template uebernommen oder begruendet ausgelassen
- [x] #2 docs/templates um die 12 fehlenden Vorlagen ergaenzt und an Node/TypeScript angepasst
- [x] #3 docs/index.md verlinkt alle neuen Dateien; relative Links und Anker gueltig
- [x] #4 Doku-Gates gruen, CHANGELOG nachgezogen, Aenderung ueber Branch und PR
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Abgleich _tpl_Project (abea742): 8 fehlende Doku-Dateien und 13 fehlende Vorlagen uebernommen bzw. an Node/TypeScript angepasst; docs/index.md verlinkt alle; docs/architecture.md und docs/security.md bereinigt; CHANGELOG aktualisiert. Umgesetzt ueber Branch M3/task-58-docs-vorlagen, PR #6 gemergt als 6aa9387.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-28T15:00:43Z

---

PASS - 25 Dateien im Scope, Prettier neue Dateien + CHANGELOG + docs/security.md Exit 0, 184 relative Links 0 fehlend, Secrets 0 Treffer, npm run format:check Exit 0 (Log tmp/task-57-e2/validator-task-58.log).

---

author: judge
created: 2026-12-28T15:00:43Z

---

PASS - AC1-4 erfuellt; Hinweis: AC2-Text nennt 12 Vorlagen, geliefert wurden 13 (alle fehlenden); docs/skills-review.md Register-Platzhalter mit Verweis auf TASK-60 akzeptiert.

---

author: paladin
created: 2026-12-28T15:00:43Z

---

PASS (Devil+Review) - keine Secrets, keine Regelwidersprueche, docs/architecture.md und docs/security.md an gRPC/Auth angeglichen; nicht blockierender Hinweis R1: backlog-config.yml Beispiel-Statusliste (optional).

---

author: orchestrator
created: 2026-12-28T15:00:43Z

---

PR #6 gemergt als 6aa9387 (2026-12-28); Sync origin/main...main 0 0; Worktree/Branch M3/task-58-docs-vorlagen lokal und remote aufgeraeumt.

---
<!-- COMMENTS:END -->
