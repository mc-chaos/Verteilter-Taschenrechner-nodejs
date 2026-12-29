---
id: TASK-65.4.6
title: 'Restart v2: npm-test-Skript schliesst tmp-Verzeichnis aus'
status: Done
assignee:
  - smith
created_date: '2026-12-29T00:33:59Z'
updated_date: '2026-12-29T00:43:38Z'
field_updated_at:
  status: '2026-12-29T00:43:38.589Z'
  content: '2026-12-29T00:43:38.589Z'
labels: []
milestone: m-3
dependencies: []
references:
  - package.json
parent_task_id: TASK-65.4
priority: high
type: chore
ordinal: 99000
workflow_history:
  - at: '2026-12-29T00:34:00Z'
    status: To Do
  - at: '2026-12-29T00:34:05Z'
    from: To Do
    status: In Progress
  - at: '2026-12-29T00:43:38Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
npm test im Haupt-Checkout schlaegt fehl, weil vitest Testdateien unter tmp/ einsammelt (tmp/tpl-ref-abea742/.opencode/plugins/bus-watcher/logic.test.mjs aus einem fremden Template-Lauf: No test suite found). tmp/ ist das gitignorierte Scratch-Verzeichnis des Projekts (AGENTS.md Selbstgeschlossenheit); das npm-test-Skript schliesst bisher nur worktrees/** und .opencode/** aus.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 package.json test-Skript schliesst tmp/** zusaetzlich zu worktrees/** und .opencode/** aus (z. B. --exclude "tmp/**"); nur package.json geaendert.
- [x] #2 npm test laeuft im Worktree gruen (330/330, 26 Dateien), auch wenn unter tmp/ eine fremde Datei mit Endung logic.test.mjs liegt (kurzzeitig angelegt und wieder entfernt); npm run lint/typecheck/format:check Exit 0.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-29T00:34:05Z

---

Start Testkonfig-Fix (Rolle smith) auf main d917385. Branch M4/task-65.4-vitest-tmp-exclude, Worktree worktrees/M4/task-65.4.6-vitest-tmp-exclude. Anlass: vitest sammelt tmp/tpl-ref-abea742/.opencode/plugins/bus-watcher/logic.test.mjs ein (No test suite found) — Script test in package.json um --exclude tmp/** ergaenzen; lokale tmp-Reste nicht loeschen.

---

author: validator
created: 2026-12-29T00:38:37Z

---

Test-Gate (validator): PASS. Worktree M4/task-65.4.6-vitest-tmp-exclude, Commit babf8ff, PR #45. Diff nur package.json (test-Skript um --exclude tmp/** ergaenzt). npm test Exit 0, 26 Dateien 330/330 passed, 0 skipped/todo; mit tmp-Attrappe logic.test.mjs ebenfalls 330/330 (Attrappe entfernt). build/typecheck/lint/format:check Exit 0, prettier package.json Exit 0, JSON gueltig, bats 52/52, check-docs 391 Exit 0. Logs tmp/gate-65.4.6/.

---

author: judge
created: 2026-12-29T00:40:32Z

---

Judge-Gate: PASS. AC1 erfuellt (package.json test-Skript --exclude tmp/**; git diff d917385..HEAD nur package.json, eine Zeile). AC2 erfuellt (npm test 26 Dateien 330/330 mit und ohne tmp-Attrappe, lint/typecheck/format:check Exit 0). tmp/ ist gitignoriert und Scratch; tests/ bleibt vollstaendig erfasst, keine Verhaltensaenderung. Keine Auflagen. Merge-Empfehlung: merge.

---

author: paladin
created: 2026-12-29T00:42:02Z

---

Devil+Review (paladin): PASS. Diff nur package.json Zeile 20 (--exclude tmp/**), devDependencies/Lockfile unveraendert, keine Secrets/Injection/Hook- oder Rechte-Bypass. tmp/ ist gitignoriert (Zeile 68) und Scratch; Exclude matcht nur tmp/, tests/ bleibt vollstaendig erfasst (330 Tests unveraendert mit/ohne Fixture). Keine Befunde. Merge freigegeben.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
npm-test-Skript schliesst tmp/** aus. Commit babf8ff, PR #45, Merge 4c92a99, main synchron 0/0, Worktree/Branch aufgeraeumt. package.json Zeile 20: vitest run --exclude worktrees/** --exclude .opencode/** --exclude tmp/**. Gates Test/Judge/Paladin PASS; npm test 26 Dateien 330/330 mit und ohne tmp-Attrappe, build/typecheck/lint/format Exit 0, bats 52/52, check-docs 391. Keine Befunde.
<!-- SECTION:FINAL_SUMMARY:END -->
