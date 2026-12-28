---
id: TASK-65.1.1
title: 'Restart v2: Workspaces und Manifeste neu anlegen'
status: Done
assignee:
  - smith
created_date: '2026-12-28T19:59:39Z'
updated_date: '2026-12-28T21:49:33Z'
field_updated_at:
  status: '2026-12-28T21:49:33.029Z'
  content: '2026-12-28T21:49:33.029Z'
labels: []
milestone: m-3
dependencies:
  - TASK-64.2.1
references:
  - docs/specs/tools.md
  - docs/adr/ADR-001-node22-host.md
  - docs/adr/ADR-003-zentrale-tests.md
parent_task_id: TASK-65.1
type: task
ordinal: 77000
workflow_history:
  - at: '2026-12-28T19:59:40Z'
    status: To Do
  - at: '2026-12-28T21:27:05Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T21:49:33Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Legt src/frontend und src/backend als npm-Workspaces mit den Abhaengigkeiten aus docs/specs/tools.md an (ohne Produktlogik), plus tsconfig/eslint/prettier-Einstellungen nach ADR-001/ADR-003.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 package.json definiert Workspaces src/frontend und src/backend; npm ci ist gruen und package-lock.json konsistent
- [x] #2 npm run build, npm run typecheck, npm run lint und npm run format:check liefern Exit 0
- [x] #3 Abhaengigkeiten entsprechen docs/specs/tools.md (gRPC, Express, MQTT, pg; TypeScript strict)
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T21:27:05Z

---

Start: Workspaces src/frontend und src/backend mit Manifesten/Abhaengigkeiten nach docs/specs/tools.md und Toolchain neu anlegen (Worktree M4/task-65.1.1-workspaces-anlegen).

---

author: validator
created: 2026-12-28T21:43:50Z

---

Gate: Test — PASS. Beleg: Commit 7668a66 (PR #27) aendert package.json/package-lock.json/tsconfig.json und legt src/frontend + src/backend an (je package.json, tsconfig.json, src/index.ts mit export {}; keine Produktlogik). Workspaces src/frontend/src/backend; engines >=22.23.1 <25; deps gemaess tools.md (frontend: grpc-js 1.14.7, proto-loader 0.8.1, express 5.3.0, mqtt 5.17.0, pg 8.23.1; backend ohne express), Root-types @types/express/@types/pg; strict geerbt. Checks Exit 0: npm ci (297 Pakete), build, typecheck, lint, test (1 Datei/9 Tests), format:check, bats 52/52, check-docs --strict (391 Links). Lockfile konsistent. Trailer Role: smith, Task: TASK-65.1.1.

---

author: judge
created: 2026-12-28T21:48:10Z

---

Gate: Judge — PASS. AC1-AC3 erfuellt: workspaces src/frontend/src/backend in package.json, Lockfile konsistent (lockfileVersion 3, npm ci 297 Pakete); build/typecheck/lint/format:check Exit 0; deps gemaess docs/specs/tools.md/architecture (Frontend grpc-js/proto-loader/express/mqtt/pg, Backend ohne express, pg/mqtt/grpc), TypeScript strict geerbt; Stub index.ts export {} ohne Produktlogik. Hinweise nicht blockierend: H1 Branch task-65.1 vs Subtask 65.1.1 (Hook-Muster), H2 Trailer-Leerzeile. Keine Auflagen, Merge-Empfehlung: merge.

---

author: paladin
created: 2026-12-28T21:48:53Z

---

Gate: Devil+Review (Paladin) — PASS. R1-R5 bestaetigt: Rollenverteilung frontend/backend gemaess architecture/tools, keine Produktlogik (Stubs), strict/outDir dist gitignored, Lockfile konsistent ohne Secrets, Scope nur smith, keine Berechtigungsaenderung. Hinweise nicht blockierend: F1 Prettier durchsucht src/**/dist (Glob einengen oder .prettierignore in Folge-Task); F2 stale dist-Artefakte lokal (Haushalt TASK-65.5.1); F3 types vitest/globals ggf. fuer TASK-65.1.2; F4 vor Merge git status im Worktree pruefen. Keine Auflagen, Merge-Empfehlung: merge.

---

author: orchestrator
created: 2026-12-28T21:49:33Z

---

Abschluss: PR #27 gemergt als 2c08ba4; Sync 0 0; Worktree und Branch M4/task-65.1-workspaces-anlegen aufgeraeumt; git status nur backlog/task-65.1.1 + untracked config/.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Workspaces src/frontend und src/backend nach docs/specs/tools.md neu angelegt (Commit 7668a66, Role: smith): package.json workspaces + build-Skript, Root-devDeps @types/express/@types/pg, Frontend deps @grpc/grpc-js 1.14.7, @grpc/proto-loader 0.8.1, express 5.3.0, mqtt 5.17.0, pg 8.23.1; Backend ohne express; strict geerbt; Stub index.ts export {}. Checks Exit 0: npm ci (297 Pakete), build, typecheck, lint, test 9/9, format:check, bats 52/52, check-docs --strict 391 Links. Gates Test/Judge/Devil+Review PASS; PR #27 gemergt als 2c08ba4; Sync 0 0; Worktree/Branch aufgeraeumt. Folgebefunde: F1 Prettier-Glob src/**/dist (Folge-Task), F2 stale dist lokal (Haushalt 65.5.1), F3 types vitest/globals ggf. 65.1.2.
<!-- SECTION:FINAL_SUMMARY:END -->
