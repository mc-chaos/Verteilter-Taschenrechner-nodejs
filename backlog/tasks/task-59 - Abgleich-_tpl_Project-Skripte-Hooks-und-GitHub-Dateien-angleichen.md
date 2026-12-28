---
id: TASK-59
title: 'Abgleich _tpl_Project: Skripte, Hooks und GitHub-Dateien angleichen'
status: Done
assignee: []
created_date: '2026-12-28T12:22:45Z'
updated_date: '2026-12-28T16:01:28Z'
field_updated_at:
  content: '2026-12-28T16:01:27.161Z'
  status: '2026-12-28T16:01:28.766Z'
labels: []
dependencies: []
modified_files:
  - .cursorrules
  - .githooks/autohook.sh
  - .githooks/hooks/commit-msg/010-conventional-commits
  - .githooks/hooks/pre-commit/020-hygiene
  - .githooks/hooks/pre-commit/050-markdown-links
  - .githooks/hooks/pre-commit/060-role-write-scope
  - .githooks/hooks/pre-commit/070-project-start
  - .githooks/hooks/pre-commit/080-backlog-worktree
  - .githooks/hooks/pre-commit/070-prevent-main-commit
  - .githooks/hooks/pre-commit/090-prevent-main-commit
  - .github/PULL_REQUEST_TEMPLATE.md
  - .github/copilot-instructions.md
  - .github/dependabot.yml
  - .github/workflows/codeql.yml
  - .github/workflows/dependency-review.yml
  - .yamllint
  - AGENTS.md
  - CHANGELOG.md
  - README.md
  - SECURITY.md
  - docs/adr/ADR-005-soap-library-endpoint.md
  - docs/adr/ADR-006-frontend-runtime-decisions.md
  - docs/adr/ADR-007-webui-doma-ids-und-texte.md
  - docs/adr/ADR-008-hook-role-source.md
  - docs/adr/ADR-009-merge-hook-boundary.md
  - docs/adr/ADR-010-webui-test-environment.md
  - docs/adr/ADR-011-foreign-spec-references.md
  - docs/adr/ADR-019-pr-workflow-und-remote-sync.md
  - docs/agents.md
  - docs/index.md
  - docs/project-start.md
  - docs/projekt-start/abnahmekriterien.ok
  - docs/projekt-start/datenbank.ok
  - docs/projekt-start/deployment.ok
  - docs/projekt-start/fragen.ok
  - docs/projekt-start/lsp-runtime.ok
  - docs/projekt-start/mcp-runtime.ok
  - docs/projekt-start/milestone-m1-entfaellt.ok
  - docs/projekt-start/namenskonventionen.ok
  - docs/projekt-start/paketmanager.ok
  - docs/projekt-start/runtime.ok
  - docs/projekt-start/schnittstellen.ok
  - docs/projekt-start/testframework.ok
  - docs/projekt-start/versionsmanager.ok
  - docs/projekt-start/webui.ok
  - docs/quality.md
  - docs/security.md
  - docs/workflow.md
  - opencode.jsonc
  - scripts/backlog-hygiene.sh
  - scripts/check-docs.sh
  - scripts/doctor.sh
  - scripts/lib/project-start-checks.sh
  - scripts/skills-review-check.sh
  - tests/hooks/060-role-write-scope.bats
  - tests/hooks/080-backlog-worktree.bats
  - tests/hooks/070-prevent-main-commit.bats
  - tests/hooks/090-prevent-main-commit.bats
  - tests/hooks/commit-msg-task-trailer.bats
  - tests/scripts/backlog-hygiene.bats
  - tests/scripts/check-docs.bats
  - tests/scripts/skills-review-check.bats
  - tests/unit/autohook.bats
priority: high
type: chore
ordinal: 59000
workflow_history:
  - at: '2026-12-28T12:22:45Z'
    status: To Do
  - at: '2026-12-28T16:01:11Z'
    checked: {ac: [1, 2, 3, 4]}
  - at: '2026-12-28T16:01:28Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Abgleich mit _tpl_Project (Stand 2026-12-28). Fehlende Skripte: scripts/backlog-hygiene.sh, scripts/check-docs.sh, scripts/skills-review-check.sh, scripts/lib/project-start-checks.sh. Abweichende Skripte: scripts/doctor.sh, scripts/clean-tmp.sh, scripts/normalize-markdown.sh. Hooks: pre-commit/070-project-start, 080-backlog-worktree und 090-main-commit-guard fehlen (090 laeuft in TASK-57); Inhalte weichen ab bei commit-msg/010, pre-commit/010-lint-and-format, 020-hygiene, 040-typos, 050-markdown-links, 060-role-write-scope, pre-push/010, 020, 040; post-checkout/post-merge nutzen npm-ci (projektspezifisch). Ein .github-Verzeichnis fehlt komplett (kein dependabot.yml, kein PULL_REQUEST_TEMPLATE.md, keine Workflows codeql/dependency-review). Ausserdem fehlen .cursorrules, SECURITY.md, .yamllint und .claude/.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fehlende Skripte uebernommen oder projektspezifisch begruendet ausgelassen
- [x] #2 Hooks und bats-Tests auf Template-Stand gebracht (070/080 ergaenzt, Abweichungen geprueft; 090 mit TASK-57 abgestimmt)
- [x] #3 .github-Dateien (.github/dependabot.yml, PULL_REQUEST_TEMPLATE.md, copilot-instructions.md, Workflows) ergaenzt; .cursorrules, SECURITY.md, .yamllint ergaenzt; .claude/ als nicht anwendbare Ausnahme dokumentiert
- [x] #4 Hook-Tabelle, docs/quality.md und CHANGELOG aktualisiert, Gates gruen
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Abgleich _tpl_Project (abea742): 4 fehlende Skripte uebernommen (backlog-hygiene, check-docs, skills-review-check, lib/project-start-checks), doctor.sh angepasst; Hooks 070-project-start + 080-backlog-worktree ergaenzt, 070-prevent-main-commit zu 090-prevent-main-commit umbenannt (Template-090 verworfen), commit-msg Task-Trailer/020/050/060/autohook gehaertet; .github (5 Dateien), .cursorrules, SECURITY.md (0.1.0, GitHub Advisories), .yamllint, 14 docs/projekt-start-Marker (13 Keys + milestone-m1-entfaellt.ok), 8 bats-Dateien (52/52); Docs/ADR/README/CHANGELOG/AGENTS angepasst. Freigaben: governance SECURITY.md, warden .github/ und .cursorrules, .claude/ nur als Ausnahme dokumentiert, 070-project-start Option A mit Waiver. Umgesetzt ueber Branch M3/task-59-skripte-hooks-github, PR #8 gemergt als 77ff9ba.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-28T16:01:14Z

---

PASS - 61 Dateien in 4 Rollen-Commits; 52/52 bats; Shell/YAML/JSONC/Prettier/Links/Secrets/format:check gruen; Delta-Nachpruefung nach df302c0/2054d5f PASS (52/52 bats, JSONC-Parser nutzt nur Node-Builtins, 384 Links/Anker gueltig, format:check Exit 0). Logs im entfernten TASK-59-Worktree (tmp/task-57-e2/validator-task-59.log).

---

author: judge
created: 2026-12-28T16:01:16Z

---

PASS - AC1-4 erfuellt (AC3-Wortlaut beim Abschluss auf dokumentierte .claude/-Ausnahme praezisiert); Hinweise nicht blockierend: normalize-markdown.sh/clean-tmp.sh im warden-Bericht nicht explizit als abweichend begruendet; Testanzahl 7/5 statt 6/4 im Bericht kosmetisch; 52/52 bats. Bootstrap-Hookausfuehrung via core.hooksPath mit allen Hook-Stufen als legitim bewertet.

---

author: paladin
created: 2026-12-28T16:01:18Z

---

CHANGES_REQUESTED initial wegen R1 (jsonc-parser nicht deklariert, nur ambient aus Workroot); R1 behoben in df302c0 (selbstenthaltener JSONC-Parser nur Node-Builtins), F5 behoben in 2054d5f (Kommentar 070->090); Nachpruefung PASS (merge-faehig). Nicht blockierende Hinweise F2 gh-Auth harte Voraussetzung, F3 pre-merge-commit-Pfad in 090 unter Autohook toter Code, F4 AC-Text .claude/ -> beim Backlog-Abschluss dokumentiert. Keine Secrets/Sicherheitsprobleme.

---

author: orchestrator
created: 2026-12-28T16:01:21Z

---

PR #8 gemergt als 77ff9ba (2026-12-28); Sync origin/main...main 0 0; Worktree/Branch M3/task-59-skripte-hooks-github lokal und remote aufgeraeumt. AC3 beim Abschluss praezisiert (Freigabe: .claude/ wird nicht versioniert, Ausnahme dokumentiert); Bootstrap-Transparenz: Commits mit Branch-Hooks via core.hooksPath=$PWD/tmp/hooks-59 ausgefuehrt (keine Umgehung, alle Hook-Stufen). Offene nicht blockierende Hinweise: normalize-markdown.sh/clean-tmp.sh nur Projektstand (keine explizite Abweichungsbegruendung); F2 gh-Auth harte Commit-Voraussetzung; F3 pre-merge-commit-Pfad in 090 unter Autohook implizit/toter Code.

---
<!-- COMMENTS:END -->
