---
id: TASK-36
title: T36 - Lokalen Arbeitsstand versionieren
status: Done
assignee: []
created_date: '2026-12-18T22:13:00Z'
updated_date: '2026-12-26T01:52:51Z'
field_updated_at:
  status: '2026-12-26T01:52:51.651Z'
  content: '2026-12-26T01:52:51.651Z'
labels: []
dependencies: []
ordinal: 36000
workflow_history:
  - at: '2026-12-26T01:52:51Z'
    from: To Do
    status: Done
    checked: {ac: [1]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Die lokalen Änderungen des Haupt-Checkouts (AGENTS.md, docs, .agents, .githooks, skills-lock, backlog) in Rollen-Commits auf einem Branch sichern und nach main mergen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Alle zulässigen lokalen Änderungen sind committed und gemergt.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: backlog
created: 2026-12-26T01:52:51Z

---

Alle lokalen Änderungen des Haupt-Checkouts sind in Rollen-Commits versioniert und nach main gemergt: warden (.opencode/oh-my-opencode-slim.json), backlog (backlog/config.yml, task-41-Metadaten). Haupt-Checkout danach sauber.

---
<!-- COMMENTS:END -->
