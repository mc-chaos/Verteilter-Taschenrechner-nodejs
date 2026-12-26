---
id: TASK-50
title: WebUI-Kopf zeigt den Projektnamen
status: Done
assignee: []
created_date: '2026-12-21T21:45:00Z'
updated_date: '2026-12-26T02:12:10Z'
field_updated_at:
  status: '2026-12-26T02:12:10.139Z'
  content: '2026-12-26T02:12:10.139Z'
labels: []
milestone: m-2
dependencies: []
type: feature
ordinal: 50000
workflow_history:
  - at: '2026-12-26T02:12:10Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aufgabe M3: Kopf zeigt nodejs; Test und Doku angepasst.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Kopf zeigt "nodejs"
- [x] #2 Test und Doku angepasst
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: fast-generic
created: 2026-12-26T02:12:10Z

---

Beleg: AC #1 src/frontend/public/index.html:10-13 (<header> mit <h1>Taschen-Rechner</h1>, <p id="project-name">nodejs</p>), Commit 683b278; Test tests/unit/frontend/webui-assets.test.ts:133 ff. prueft GET / auf 200 text/html, #project-name mit exaktem Text nodejs im <header>, Commit 630f8d1. AC #2 Test und Doku: npx vitest run tests/unit/frontend/webui-assets.test.ts tests/unit/frontend/static-routes.test.ts --exclude "worktrees/**" -> Exit 0, 2 Dateien, 20 Tests passed; ADR-007 Nachtrag (TASK-50) docs/adr/ADR-007-webui-doma-ids-und-texte.md:177 und CHANGELOG.md:10, Commit a43af16.

---
<!-- COMMENTS:END -->
