---
id: TASK-2
title: T2 — Toolchain und Manifeste
status: To Do
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 00:31'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Node.js-Workspaces mit TypeScript im Strict-Modus sowie Lint- und Formatierwerkzeuge projektlokal einrichten.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 package.json im Wurzelverzeichnis definiert Workspaces fuer src/frontend und src/backend sowie engines fuer Node 22
- [ ] #2 tsconfig.json erzwingt strict und beide Workspaces kompilieren fehlerfrei
- [ ] #3 eslint und prettier sind projektlokal installiert und konfiguriert
- [ ] #4 npm install laeuft fehlerfrei und erzeugt package-lock.json
- [ ] #5 Es gibt Skripte fuer lint typecheck test und build
<!-- AC:END -->
