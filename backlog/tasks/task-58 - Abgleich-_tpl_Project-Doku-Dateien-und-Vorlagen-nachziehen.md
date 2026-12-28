---
id: TASK-58
title: 'Abgleich _tpl_Project: Doku-Dateien und Vorlagen nachziehen'
status: To Do
assignee: []
created_date: '2026-12-28T12:22:44Z'
labels: []
dependencies: []
priority: high
type: docs
ordinal: 58000
workflow_history:
  - at: '2026-12-28T12:22:45Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Abgleich mit _tpl_Project (Stand 2026-12-28). Fehlende Doku-Dateien: docs/abnahme.md, docs/agents.md, docs/best-practices-code-dokumentation.md, docs/communication.md, docs/post-finish.md, docs/robotframework-atdd.md, docs/skills-review.md, docs/threat-model.md. Fehlende Vorlagen unter docs/templates/: analyse.md, backlog-config.yml, decision.md, epic.md, frage.md, meilensteine.md, meilenstein.md, pdr.md, planung.md, release.md, spike.md, story.md, task.md. Vorlagen uebernehmen und projektspezifisch (Node/TypeScript) anpassen, in docs/index.md verlinken.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Fehlende Doku-Dateien aus dem Template uebernommen oder begruendet ausgelassen
- [ ] #2 docs/templates um die 12 fehlenden Vorlagen ergaenzt und an Node/TypeScript angepasst
- [ ] #3 docs/index.md verlinkt alle neuen Dateien; relative Links und Anker gueltig
- [ ] #4 Doku-Gates gruen, CHANGELOG nachgezogen, Aenderung ueber Branch und PR
<!-- AC:END -->
