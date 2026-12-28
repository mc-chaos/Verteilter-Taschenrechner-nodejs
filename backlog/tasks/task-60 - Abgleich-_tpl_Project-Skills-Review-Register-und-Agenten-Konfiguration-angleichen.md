---
id: TASK-60
title: >-
  Abgleich _tpl_Project: Skills, Review-Register und Agenten-Konfiguration
  angleichen
status: To Do
assignee: []
created_date: '2026-12-28T12:22:45Z'
labels: []
dependencies: []
priority: high
type: chore
ordinal: 60000
workflow_history:
  - at: '2026-12-28T12:22:46Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
In .agents/skills fehlen 41 der 74 Template-Skills: agent-bus, architecture-blueprint-generator, audit-integrity, bash-defensive-patterns, bash-linux, bash-scripting, bats-testing-patterns, breakdown-epic-pm, breakdown-feature-prd, breakdown-test, ci-cd-security, codeql, create-architectural-decision-record, create-implementation-plan, dependabot, docker-compose, editorconfig, fedora-linux-triage, gh-cli, github-actions-hardening, grilling, k8s-security-policies, multi-stage-dockerfile, omoslim-free-model-config, podman-fedora-rootless, prd, repo-standardizer, rf-browser, rf-language, rf-python-library, rf-requests, rf-restinstance, rf-setup, secret-scanning, security-review, structured-autonomy-generate, structured-autonomy-implement, structured-autonomy-plan, test-gap-audit, threat-model-analyst, verification-planning. skills-lock.json hat 15505 Bytes (Template 27799). docs/skills-review.md und scripts/skills-review-check.sh fehlen. Kein .opencode/plugins/bus-watcher (Template und andere Projekte haben ihn). Native Agenten: 5 (judge, orchestrator, prover, smith, warden); chronicler/documenter fehlen in opencode.jsonc und in den Top-Level-Agents der Slim-Konfiguration, obwohl AGENTS.md die Governance-Rolle mit chronicler/documenter beschreibt. Hinweis: Permission-Aenderungen vor Umsetzung dem Menschen zur Freigabe vorlegen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Fehlende Template-Skills geprueft und uebernommen oder projektspezifisch begruendet ausgelassen
- [ ] #2 skills-lock.json aktualisiert; Hash-Werte stimmen
- [ ] #3 docs/skills-review.md als Review-Register angelegt und mit scripts/skills-review-check.sh geprueft
- [ ] #4 .opencode/plugins/bus-watcher ergaenzt; chronicler/documenter-Konfiguration mit Freigabe des Menschen wiederhergestellt
<!-- AC:END -->
