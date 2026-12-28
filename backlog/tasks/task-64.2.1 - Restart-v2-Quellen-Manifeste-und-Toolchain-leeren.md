---
id: TASK-64.2.1
title: 'Restart v2: Quellen, Manifeste und Toolchain leeren'
status: Done
assignee:
  - smith
created_date: '2026-12-28T19:59:07Z'
updated_date: '2026-12-28T20:47:10Z'
field_updated_at:
  status: '2026-12-28T20:47:10.884Z'
  content: '2026-12-28T20:47:10.884Z'
labels: []
milestone: m-3
dependencies:
  - TASK-64.1.1
references:
  - docs/architecture.md
  - docs/specs/tools.md
  - docs/adr/ADR-001-node22-host.md
parent_task_id: TASK-64.2
type: task
ordinal: 70000
workflow_history:
  - at: '2026-12-28T19:59:07Z'
    status: To Do
  - at: '2026-12-28T20:26:38Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T20:47:10Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4, 5]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Entfernt 29 Dateien unter src/frontend und src/backend und stellt package.json, package-lock.json, tsconfig.json, eslint.config.js und .prettierrc.json auf minimale Basis um (ohne alte Workspaces/App-Abhaengigkeiten), sodass alle Root-Checks gruen sind.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 git ls-files src ist leer; src/frontend und src/backend existieren nicht mehr
- [x] #2 package.json enthaelt keine Workspaces src/frontend/src/backend und keine App-Abhaengigkeiten (grpc, express, mqtt, pg)
- [x] #3 npm ci, npm run lint, npm run typecheck, npm test und npm run format:check liefern Exit 0 (merge-task.test.ts bleibt gruen)
- [x] #4 package-lock.json ist konsistent (pre-push-Hook 030-npm-lock-check besteht)
- [x] #5 Branch/PR nur mit Rolle smith (ROLE=smith) committet, Worktree M4/task-<id>-src-manifeste-leeren
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T20:26:38Z

---

Start: src/** (29 Dateien) loeschen und package.json/package-lock.json/tsconfig.json/eslint.config.js/.prettierrc.json auf leere gruene Basis umstellen (Worktree M4/task-64.2.1-src-manifeste-leeren).

---

author: validator
created: 2026-12-28T20:38:27Z

---

Gate: Test — PASS. Beleg: Commit 8caf0c3 (PR #22) loescht 29 Dateien unter src/**, aendert nur package.json, package-lock.json, tsconfig.json; git ls-files src = 0. package.json/Lock ohne Workspaces und ohne App-Deps (gRPC/Express/MQTT/pg, @types/express/@types/pg); Tooling vollstaendig; tsconfig strict, include tests/**/*.ts. Checks Exit 0: npm ci (136 Pakete), lint, typecheck, test (1 Datei/9 Tests), format:check, bats 52/52 mit TMPDIR=$PWD/tmp. Trailer Role: smith, Task: TASK-64.2.1. Hinweise nicht blockierend: package.json description nennt noch Workspaces (kosmetisch); check-docs --strict rot durch bekannten ADR-010-Link (TASK-64.4.1).

---

author: judge
created: 2026-12-28T20:44:21Z

---

Gate: Judge — PASS. AC1-AC5 erfuellt: git ls-files src = 0 (29 Dateien geloescht); package.json ohne workspaces/App-Dependencies; npm ci/lint/typecheck/test (9 passed)/format:check Exit 0; package-lock konsistent (npm ci --dry-run Exit 0); Trailer Role: smith, Task: TASK-64.2.1; nur smith-Schreibbereich (src/**, package.json, package-lock.json, tsconfig.json). Hinweise nicht blockierend: H1 description nennt noch Workspaces (kosmetisch), H2 check-docs-Altbefund ADR-010 (TASK-64.4.1). Keine Auflagen, Merge-Empfehlung: merge.

---

author: paladin
created: 2026-12-28T20:46:39Z

---

Gate: Devil+Review (Paladin) — PASS. R1-R6 bestaetigt: nur 29 src-Dateien geloescht + package.json/package-lock.json/tsconfig.json geaendert; keine Workspaces/App-Deps, Tooling vollstaendig, build entfernt, tsconfig strict/include tests, CI/Hooks ungebrochen. Devil-Hinweise nicht blockierend: D1 description nennt noch Workspaces; D2 scripts/run.sh/seed-users.sh verweisen auf geloeschte src-Pfade (warden, TASK-64.3.1 bzw. Wiederaufbau); D3 stale Ignore src/**/dist inert; D4 check-docs ADR-010 (TASK-64.4.1). Keine Auflagen, Merge-Empfehlung: merge.

---

author: orchestrator
created: 2026-12-28T20:47:10Z

---

Abschluss: PR #22 gemergt als 9a5c0ec; Sync 0 0; Worktree/Branch aufgeraeumt.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
29 Dateien unter src/frontend und src/backend geloescht; package.json/package-lock.json ohne Workspaces und App-Dependencies, tsconfig strict/include tests/**/*.ts (Commit 8caf0c3, Role: smith). PR #22 gemergt als 9a5c0ec; Gates Test/Judge/Devil+Review PASS; npm ci/lint/typecheck/test (9 Tests)/format:check und bats 52/52 gruen; Sync 0 0; Worktree und Branch M4/task-64.2-src-manifeste-leeren aufgeraeumt. Hinweis: package.json description nennt noch Workspaces (kosmetisch); check-docs --strict rot durch ADR-010-Link (TASK-64.4.1).
<!-- SECTION:FINAL_SUMMARY:END -->
