---
id: TASK-2
title: T2 — Toolchain und Manifeste
status: Done
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 18:18'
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
- [x] #1 package.json im Wurzelverzeichnis definiert Workspaces fuer src/frontend und src/backend sowie engines fuer Node 22
- [x] #2 tsconfig.json erzwingt strict und beide Workspaces kompilieren fehlerfrei
- [x] #3 eslint und prettier sind projektlokal installiert und konfiguriert
- [x] #4 npm install laeuft fehlerfrei und erzeugt package-lock.json
- [x] #5 Es gibt Skripte fuer lint typecheck test und build
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: judge
created: 2026-12-09 18:14
---
**Votum Judge-Gate: PASS**

AC1 (Workspaces + engines Node 22): erfuellt. package.json:10-13 definiert Workspaces `src/frontend` und `src/backend`; package.json:8 setzt `engines.node` auf `>=22.23.1 <25` (Node 22 ist als Untergrenze 22.23.1 abgedeckt).

AC2 (strict + fehlerfreie Kompilierung): erfuellt. tsconfig.json:6 `strict: true`; beide Workspace-tsconfigs (src/backend/tsconfig.json, src/frontend/tsconfig.json) extenden die Wurzel und geben nach `dist` aus. Eigener Prueflauf `npm run typecheck` Exit 0.

AC3 (ESLint + Prettier projektlokal): erfuellt. eslint.config.js und .prettierrc.json vorhanden; devDependencies eslint ^9.39.5, prettier ^3.10.2 (package.json:27-28); Binaries liegen in node_modules/.bin (eslint, prettier, tsc, tsx, vitest) — projektlokal, keine globalen Pfade.

AC4 (npm install + lockfile): erfuellt. package-lock.json vorhanden (172 KB, engines-Eintrag `>=22.23.1 <25`); `npm ci --dry-run` Exit 0 laut Validator.

AC5 (Skripte lint/typecheck/test/build): erfuellt. package.json:15-20 definiert build, typecheck, lint, format, format:check, test. `npm run typecheck` und `npm run lint` jeweils Exit 0. `npm test` Exit 1 („No test files found") ist erwartet, da Tests erst in TASK-4/TASK-5 entstehen.

Einordnung der Validator-Hinweise: (1) Die engines-Spanne `>=22.23.1 <25` blockiert den Merge nicht — Node 22 ist als Minimum erfuellt; die zusaetzlich erlaubten Node 23/24 sind eine Obermenge. ADR-001 begruendet Node 22.23.1, der Host laeuft inzwischen auf Node 24.23.0; ADR-001 ist dadurch veraltet und sollte von Governance nachgezogen werden, ist aber kein Mangel dieses Tasks. (2) `pg` im Frontend-Workspace ist durch die Spezifikation gedeckt: docs/specs/database.md §4 (I-4, Frontend-Service → DB read) verlangt, dass das Frontend die History direkt aus PostgreSQL liest.

Keine benannten Mängel. Merge-Freigabe: TASK-2 darf gemerged werden.
---

author: paladin
created: 2026-12-09 18:18
---
Devil und Review (paladin): Freigabe zum Merge JA. Keine ausnutzbare Schwachstelle. Laufzeitabhaengigkeiten exakt gepinnt, strict in allen drei tsconfig-Dateien wirksam, keine deaktivierten Lint-Regeln, keine Secrets, erzeugte Artefakte korrekt ignoriert. Befunde: (1) express im Backend-Workspace ist fachlich noch nicht begruendet, Klaerung oder Entfernung in TASK-4; (2) Entwicklungsabhaengigkeiten mit Caret-Range, das Lockfile pinnt den Ist-Zustand; (3) esbuild installiert beim Install plattformabhaengige Binaries, etabliertes Build-Werkzeug, kein Blocker.
---

author: orchestrator
created: 2026-12-09 18:18
---
TASK-2 ist nach main gemerged. Der Zustand nach dem Merge wurde mit npm ci, lint, typecheck, build und format:check geprueft.
---
<!-- COMMENTS:END -->
