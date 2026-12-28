---
id: TASK-59
title: 'Abgleich _tpl_Project: Skripte, Hooks und GitHub-Dateien angleichen'
status: To Do
assignee: []
created_date: '2026-12-28T12:22:45Z'
labels: []
dependencies: []
priority: high
type: chore
ordinal: 59000
workflow_history:
  - at: '2026-12-28T12:22:45Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Abgleich mit _tpl_Project (Stand 2026-12-28). Fehlende Skripte: scripts/backlog-hygiene.sh, scripts/check-docs.sh, scripts/skills-review-check.sh, scripts/lib/project-start-checks.sh. Abweichende Skripte: scripts/doctor.sh, scripts/clean-tmp.sh, scripts/normalize-markdown.sh. Hooks: pre-commit/070-project-start, 080-backlog-worktree und 090-main-commit-guard fehlen (090 laeuft in TASK-57); Inhalte weichen ab bei commit-msg/010, pre-commit/010-lint-and-format, 020-hygiene, 040-typos, 050-markdown-links, 060-role-write-scope, pre-push/010, 020, 040; post-checkout/post-merge nutzen npm-ci (projektspezifisch). Ein .github-Verzeichnis fehlt komplett (kein dependabot.yml, kein PULL_REQUEST_TEMPLATE.md, keine Workflows codeql/dependency-review). Ausserdem fehlen .cursorrules, SECURITY.md, .yamllint und .claude/.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Fehlende Skripte uebernommen oder projektspezifisch begruendet ausgelassen
- [ ] #2 Hooks und bats-Tests auf Template-Stand gebracht (070/080 ergaenzt, Abweichungen geprueft; 090 mit TASK-57 abgestimmt)
- [ ] #3 .github-Dateien (.github/dependabot.yml, PULL_REQUEST_TEMPLATE.md, copilot-instructions.md, Workflows) ergaenzt; .cursorrules, SECURITY.md, .yamllint, .claude/ ergaenzt
- [ ] #4 Hook-Tabelle, docs/quality.md und CHANGELOG aktualisiert, Gates gruen
<!-- AC:END -->
