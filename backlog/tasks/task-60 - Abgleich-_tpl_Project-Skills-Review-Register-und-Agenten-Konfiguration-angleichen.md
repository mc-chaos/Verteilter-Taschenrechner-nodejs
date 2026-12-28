---
id: TASK-60
title: >-
  Abgleich _tpl_Project: Skills, Review-Register und Agenten-Konfiguration
  angleichen
status: Done
assignee: []
created_date: '2026-12-28T12:22:45Z'
updated_date: '2026-12-28T17:44:04Z'
field_updated_at:
  status: '2026-12-28T17:43:55.988Z'
  content: '2026-12-28T17:44:04.725Z'
labels: []
dependencies: []
modified_files:
  - .agents/skills/agent-bus/SKILL.md
  - .agents/skills/architecture-blueprint-generator/SKILL.md
  - .agents/skills/audit-integrity/SKILL.md
  - .agents/skills/audit-integrity/references/anti-rationalization-guard.md
  - .agents/skills/audit-integrity/references/clarification-protocol.md
  - .agents/skills/audit-integrity/references/non-negotiable-behaviors.md
  - .agents/skills/audit-integrity/references/retry-protocol.md
  - .agents/skills/audit-integrity/references/self-critique-loop.md
  - .agents/skills/audit-integrity/references/self-learning-system.md
  - .agents/skills/audit-integrity/references/self-reflection-quality-gate.md
  - .agents/skills/bash-defensive-patterns/LICENSE
  - .agents/skills/bash-defensive-patterns/SKILL.md
  - .agents/skills/bash-defensive-patterns/references/details.md
  - .agents/skills/bash-linux/SKILL.md
  - .agents/skills/bash-scripting/SKILL.md
  - .agents/skills/bats-testing-patterns/LICENSE
  - .agents/skills/bats-testing-patterns/SKILL.md
  - .agents/skills/bats-testing-patterns/references/details.md
  - .agents/skills/breakdown-epic-pm/SKILL.md
  - .agents/skills/breakdown-feature-prd/SKILL.md
  - .agents/skills/breakdown-test/SKILL.md
  - .agents/skills/ci-cd-security/SKILL.md
  - .agents/skills/ci-cd-security/references/checklist.md
  - .agents/skills/ci-cd-security/references/patterns.md
  - .agents/skills/ci-cd-security/references/triggers.md
  - .agents/skills/codeql/SKILL.md
  - .agents/skills/codeql/references/alert-management.md
  - .agents/skills/codeql/references/cli-commands.md
  - .agents/skills/codeql/references/compiled-languages.md
  - .agents/skills/codeql/references/sarif-output.md
  - .agents/skills/codeql/references/troubleshooting.md
  - .agents/skills/codeql/references/workflow-configuration.md
  - .agents/skills/create-architectural-decision-record/SKILL.md
  - .agents/skills/create-implementation-plan/SKILL.md
  - .agents/skills/dependabot/SKILL.md
  - .agents/skills/dependabot/references/dependabot-yml-reference.md
  - .agents/skills/dependabot/references/example-configs.md
  - .agents/skills/dependabot/references/pr-commands.md
  - .agents/skills/docker-compose/LICENSE
  - .agents/skills/docker-compose/SKILL.md
  - .agents/skills/docker-compose/references/compose-patterns.md
  - .agents/skills/editorconfig/SKILL.md
  - .agents/skills/fedora-linux-triage/SKILL.md
  - .agents/skills/gh-cli/LICENSE
  - .agents/skills/gh-cli/SKILL.md
  - .agents/skills/github-actions-hardening/SKILL.md
  - .agents/skills/github-actions-hardening/references/injection.md
  - .agents/skills/github-actions-hardening/references/permissions-and-tokens.md
  - .agents/skills/github-actions-hardening/references/report-format.md
  - .agents/skills/github-actions-hardening/references/supply-chain.md
  - .agents/skills/github-actions-hardening/references/triggers-and-privilege.md
  - .agents/skills/grilling/SKILL.md
  - .agents/skills/grilling/agents/openai.yaml
  - .agents/skills/k8s-security-policies/LICENSE
  - .agents/skills/k8s-security-policies/SKILL.md
  - .agents/skills/k8s-security-policies/assets/network-policy-template.yaml
  - .agents/skills/k8s-security-policies/references/rbac-patterns.md
  - .agents/skills/multi-stage-dockerfile/SKILL.md
  - .agents/skills/omoslim-free-model-config/.gitignore
  - .agents/skills/omoslim-free-model-config/LICENSE
  - .agents/skills/omoslim-free-model-config/README.md
  - .agents/skills/omoslim-free-model-config/SKILL.md
  - .agents/skills/omoslim-free-model-config/scripts/common.py
  - .agents/skills/omoslim-free-model-config/scripts/free_models.py
  - .agents/skills/omoslim-free-model-config/scripts/validate_config.py
  - .agents/skills/podman-fedora-rootless/SKILL.md
  - .agents/skills/prd/SKILL.md
  - .agents/skills/repo-standardizer/SKILL.md
  - .agents/skills/repo-standardizer/templates/AGENTS.md
  - .agents/skills/repo-standardizer/templates/CHANGELOG.md
  - .agents/skills/repo-standardizer/templates/CLAUDE.md
  - .agents/skills/repo-standardizer/templates/CODEOWNERS
  - .agents/skills/repo-standardizer/templates/CODE_OF_CONDUCT.md
  - .agents/skills/repo-standardizer/templates/CONTRIBUTING.md
  - .agents/skills/repo-standardizer/templates/LABELS.md
  - .agents/skills/repo-standardizer/templates/PR_TEMPLATE.md
  - .agents/skills/repo-standardizer/templates/README.md
  - .agents/skills/repo-standardizer/templates/README.zh.md
  - .agents/skills/repo-standardizer/templates/SECURITY.md
  - .agents/skills/repo-standardizer/templates/VISION.md
  - .agents/skills/repo-standardizer/templates/ci-go.yml
  - .agents/skills/repo-standardizer/templates/ci-node.yml
  - .agents/skills/repo-standardizer/templates/ci-python.yml
  - .agents/skills/repo-standardizer/templates/ci-rust.yml
  - .agents/skills/repo-standardizer/templates/config.yml
  - .agents/skills/repo-standardizer/templates/issue-form-bug.yml
  - .agents/skills/repo-standardizer/templates/issue-form-feature.yml
  - .agents/skills/repo-standardizer/templates/issue-form-question.yml
  - .agents/skills/repo-standardizer/templates/labels.json
  - .agents/skills/rf-browser/LICENSE
  - .agents/skills/rf-browser/SKILL.md
  - .agents/skills/rf-browser/assets/examples/authentication-flow.robot
  - .agents/skills/rf-browser/assets/examples/basic-web-test.robot
  - .agents/skills/rf-browser/assets/examples/form-handling.robot
  - .agents/skills/rf-browser/assets/examples/iframe-shadow-dom.robot
  - .agents/skills/rf-browser/references/assertion-engine.md
  - .agents/skills/rf-browser/references/authentication-storage.md
  - .agents/skills/rf-browser/references/browser-context-page.md
  - .agents/skills/rf-browser/references/downloads-uploads.md
  - .agents/skills/rf-browser/references/iframes-shadow-dom.md
  - .agents/skills/rf-browser/references/locators.md
  - .agents/skills/rf-browser/references/troubleshooting.md
  - .agents/skills/rf-language/LICENSE
  - .agents/skills/rf-language/SKILL.md
  - .agents/skills/rf-language/assets/examples/resources/api.resource
  - .agents/skills/rf-language/assets/examples/resources/calc.resource
  - .agents/skills/rf-language/assets/examples/resources/embedded.resource
  - .agents/skills/rf-language/assets/examples/resources/keywords.resource
  - .agents/skills/rf-language/assets/examples/resources/login.resource
  - .agents/skills/rf-language/assets/examples/tests/01__keyword_driven.robot
  - .agents/skills/rf-language/assets/examples/tests/02__data_driven.robot
  - .agents/skills/rf-language/assets/examples/tests/03__templates.robot
  - .agents/skills/rf-language/assets/examples/tests/04__bdd.robot
  - .agents/skills/rf-language/assets/examples/tests/05__embedded.robot
  - .agents/skills/rf-language/assets/examples/tests/__init__.robot
  - .agents/skills/rf-language/assets/examples/tests/api/__init__.robot
  - .agents/skills/rf-language/assets/examples/tests/api/users.robot
  - .agents/skills/rf-language/assets/examples/tests/env.robot
  - .agents/skills/rf-language/assets/examples/variables/common.py
  - .agents/skills/rf-language/assets/examples/variables/dev.yaml
  - .agents/skills/rf-language/assets/examples/variables/staging.yaml
  - .agents/skills/rf-language/references/arguments.md
  - .agents/skills/rf-language/references/control-structures.md
  - .agents/skills/rf-language/references/embedded-arguments.md
  - .agents/skills/rf-language/references/migration.md
  - .agents/skills/rf-language/references/resources-and-variable-files.md
  - .agents/skills/rf-language/references/styles.md
  - .agents/skills/rf-language/references/suites-and-init.md
  - .agents/skills/rf-language/references/tags-and-selection.md
  - .agents/skills/rf-language/references/templates.md
  - .agents/skills/rf-language/references/variables-and-scopes.md
  - .agents/skills/rf-language/scripts/rf_conventions.py
  - .agents/skills/rf-python-library/LICENSE
  - .agents/skills/rf-python-library/SKILL.md
  - .agents/skills/rf-python-library/assets/examples/ExampleLibrary.py
  - .agents/skills/rf-python-library/assets/examples/ResultListener.py
  - .agents/skills/rf-python-library/assets/examples/converters.py
  - .agents/skills/rf-python-library/assets/examples/converters.robot
  - .agents/skills/rf-python-library/assets/examples/example_library.robot
  - .agents/skills/rf-python-library/assets/examples/listener.robot
  - .agents/skills/rf-python-library/references/api-variants.md
  - .agents/skills/rf-python-library/references/communication.md
  - .agents/skills/rf-python-library/references/conversion.md
  - .agents/skills/rf-python-library/references/listeners.md
  - .agents/skills/rf-python-library/references/packaging-and-docs.md
  - .agents/skills/rf-python-library/scripts/check_library.py
  - .agents/skills/rf-requests/LICENSE
  - .agents/skills/rf-requests/SKILL.md
  - .agents/skills/rf-requests/assets/examples/authentication-patterns.robot
  - .agents/skills/rf-requests/assets/examples/basic-crud.robot
  - .agents/skills/rf-requests/assets/examples/file-upload.robot
  - .agents/skills/rf-requests/assets/examples/session-handling.robot
  - .agents/skills/rf-requests/references/authentication.md
  - .agents/skills/rf-requests/references/request-options.md
  - .agents/skills/rf-requests/references/response-validation.md
  - .agents/skills/rf-requests/references/troubleshooting.md
  - .agents/skills/rf-restinstance/LICENSE
  - .agents/skills/rf-restinstance/SKILL.md
  - .agents/skills/rf-restinstance/assets/examples/basic-rest.robot
  - .agents/skills/rf-restinstance/assets/examples/schema-validation.robot
  - .agents/skills/rf-restinstance/assets/examples/schemas/user.json
  - .agents/skills/rf-restinstance/references/authentication.md
  - .agents/skills/rf-restinstance/references/json-handling.md
  - .agents/skills/rf-restinstance/references/schema-validation.md
  - .agents/skills/rf-restinstance/references/troubleshooting.md
  - .agents/skills/rf-setup/LICENSE
  - .agents/skills/rf-setup/SKILL.md
  - .agents/skills/rf-setup/assets/examples/github-actions-robot.yml
  - .agents/skills/rf-setup/assets/examples/gitignore.txt
  - .agents/skills/rf-setup/assets/examples/pyproject.poetry.toml
  - .agents/skills/rf-setup/assets/examples/pyproject.uv.toml
  - .agents/skills/rf-setup/assets/examples/requirements.txt
  - .agents/skills/rf-setup/assets/examples/robot.toml
  - .agents/skills/rf-setup/assets/examples/smoke.robot
  - .agents/skills/rf-setup/references/ci.md
  - .agents/skills/rf-setup/references/cli-tools.md
  - .agents/skills/rf-setup/references/libraries.md
  - .agents/skills/rf-setup/references/poetry.md
  - .agents/skills/rf-setup/references/project-layout.md
  - .agents/skills/rf-setup/references/troubleshooting.md
  - .agents/skills/rf-setup/references/uv.md
  - .agents/skills/rf-setup/references/venv-pip.md
  - .agents/skills/secret-scanning/SKILL.md
  - .agents/skills/secret-scanning/references/alerts-and-remediation.md
  - .agents/skills/secret-scanning/references/custom-patterns.md
  - .agents/skills/secret-scanning/references/push-protection.md
  - .agents/skills/security-review/SKILL.md
  - .agents/skills/security-review/references/language-patterns.md
  - .agents/skills/security-review/references/report-format.md
  - .agents/skills/security-review/references/secret-patterns.md
  - .agents/skills/security-review/references/vuln-categories.md
  - .agents/skills/security-review/references/vulnerable-packages.md
  - .agents/skills/structured-autonomy-generate/SKILL.md
  - .agents/skills/structured-autonomy-implement/SKILL.md
  - .agents/skills/structured-autonomy-plan/SKILL.md
  - .agents/skills/test-gap-audit/SKILL.md
  - .agents/skills/test-gap-audit/scripts/coverage_map.py
  - .agents/skills/threat-model-analyst/SKILL.md
  - .agents/skills/threat-model-analyst/references/analysis-principles.md
  - .agents/skills/threat-model-analyst/references/diagram-conventions.md
  - .agents/skills/threat-model-analyst/references/incremental-orchestrator.md
  - .agents/skills/threat-model-analyst/references/orchestrator.md
  - .agents/skills/threat-model-analyst/references/output-formats.md
  - >-
    .agents/skills/threat-model-analyst/references/skeletons/skeleton-architecture.md
  - >-
    .agents/skills/threat-model-analyst/references/skeletons/skeleton-assessment.md
  - .agents/skills/threat-model-analyst/references/skeletons/skeleton-dfd.md
  - >-
    .agents/skills/threat-model-analyst/references/skeletons/skeleton-findings.md
  - >-
    .agents/skills/threat-model-analyst/references/skeletons/skeleton-incremental-html.md
  - >-
    .agents/skills/threat-model-analyst/references/skeletons/skeleton-inventory.md
  - >-
    .agents/skills/threat-model-analyst/references/skeletons/skeleton-stride-analysis.md
  - >-
    .agents/skills/threat-model-analyst/references/skeletons/skeleton-summary-dfd.md
  - >-
    .agents/skills/threat-model-analyst/references/skeletons/skeleton-threatmodel.md
  - .agents/skills/threat-model-analyst/references/tmt-element-taxonomy.md
  - .agents/skills/threat-model-analyst/references/verification-checklist.md
  - .agents/skills/verification-planning/SKILL.md
  - .opencode/oh-my-opencode-slim.json
  - .opencode/plugins/bus-watcher/index.js
  - .opencode/plugins/bus-watcher/logic.mjs
  - .opencode/plugins/bus-watcher/logic.test.mjs
  - CHANGELOG.md
  - docs/lsp.md
  - docs/skills-review.md
  - opencode.jsonc
  - package.json
  - skills-lock.json
priority: high
type: chore
ordinal: 60000
workflow_history:
  - at: '2026-12-28T12:22:46Z'
    status: To Do
  - at: '2026-12-28T17:43:13Z'
    checked: {ac: [1, 2, 3, 4]}
  - at: '2026-12-28T17:43:55Z'
    from: To Do
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
In .agents/skills fehlen 41 der 74 Template-Skills: agent-bus, architecture-blueprint-generator, audit-integrity, bash-defensive-patterns, bash-linux, bash-scripting, bats-testing-patterns, breakdown-epic-pm, breakdown-feature-prd, breakdown-test, ci-cd-security, codeql, create-architectural-decision-record, create-implementation-plan, dependabot, docker-compose, editorconfig, fedora-linux-triage, gh-cli, github-actions-hardening, grilling, k8s-security-policies, multi-stage-dockerfile, omoslim-free-model-config, podman-fedora-rootless, prd, repo-standardizer, rf-browser, rf-language, rf-python-library, rf-requests, rf-restinstance, rf-setup, secret-scanning, security-review, structured-autonomy-generate, structured-autonomy-implement, structured-autonomy-plan, test-gap-audit, threat-model-analyst, verification-planning. skills-lock.json hat 15505 Bytes (Template 27799). docs/skills-review.md und scripts/skills-review-check.sh fehlen. Kein .opencode/plugins/bus-watcher (Template und andere Projekte haben ihn). Native Agenten: 5 (judge, orchestrator, prover, smith, warden); chronicler/documenter fehlen in opencode.jsonc und in den Top-Level-Agents der Slim-Konfiguration, obwohl AGENTS.md die Governance-Rolle mit chronicler/documenter beschreibt. Hinweis: Permission-Aenderungen vor Umsetzung dem Menschen zur Freigabe vorlegen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fehlende Template-Skills geprueft und uebernommen oder projektspezifisch begruendet ausgelassen
- [x] #2 skills-lock.json aktualisiert; Hash-Werte stimmen
- [x] #3 docs/skills-review.md als Review-Register angelegt und mit scripts/skills-review-check.sh geprueft
- [x] #4 .opencode/plugins/bus-watcher ergaenzt; chronicler/documenter-Konfiguration mit Freigabe des Menschen wiederhergestellt
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Abgleich _tpl_Project (abea742): 41 fehlende Template-Skills uebernommen (77 gesamt); Register 77 Eintraege (74 bestanden aus Template-Review abea742, 3 projekt-eigene ausstehend); skills-lock 73 Eintraege (70 Template + 3 projekt-eigene; 4 computedHash:null template-inhaerent, 8 Lizenzkorrekturen unbekannt->MIT). Bus-Watcher aus Template uebernommen mit dokumentierten ESLint-/Prettier-Anpassungen. documenter/chronicler in opencode.jsonc (71/81 Regeln, Default deny, Skill-Allowlist, Secrets-Regeln, Schreibrechte auf Governance-Scope begrenzt, TASK-4-Regeln am Ende) und in .opencode/oh-my-opencode-slim.json (Modell-Overrides opencode-go/gpt-6-luna medium und opencode-go/deepseek-v4.1-flash high, 8 skills_add, keine permission-Bloecke). package.json schliesst .opencode/** aus Vitest aus. docs/skills-review.md, docs/lsp.md und CHANGELOG.md aktualisiert; .claude/ nicht angelegt/versioniert. Commits fba7182, a4fef1c, 1d4240d, 4319f46, ca88a11, 9e59b4f; PR #11 gemergt als 7242233; Sync 0/0; Worktree/Branch aufgeraeumt. Laufzeitwirkung der Agenten-Konfiguration erst nach Host-Reload. Folgepunkte aus Paladin: F2 grep/glob-Secret-Haertung, F3 4 computedHash:null/4 ungepinnte Skills, F4 skills-review-check nur Lock->Register.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-28T17:43:16Z

---

PASS - finaler Delta-Lauf an HEAD 9e59b4f: git status sauber, 6 TASK-60-Commits rollenkonform (governance/warden/smith); Prettier JSONC Exit 0; JSONC-Parse Exit 0, 7 Agenten, documenter 71 / chronicler 81 Regeln, letzte 4 Regeln je Liste TASK-4, keine breite Schreib-Allow-Regel, Deny-Checks korrekt, 5 Bestandsagenten semantisch unveraendert; skills-review-check --strict Exit 0 (73 Lock-Eintraege); check-docs Exit 0 (387 Links); Bus-Watcher logic.test.mjs Exit 0; npm test Exit 0 (47 passed/1 skipped Dateien, 479 passed/1 skipped/5 todo Tests); lint/typecheck/build/format:check Exit 0; Gesamtdiff 225 Dateien nur erlaubte Pfade, keine Secrets/Systempfade. Logs im entfernten TASK-60-Worktree (tmp/validator-t60-final2/).

---

author: judge
created: 2026-12-28T17:43:19Z

---

PASS - AC1-AC4 erfuellt an HEAD 9e59b4f: AC1 77 Skills (74 Template + 3 projekt-eigene, 0 fehlende Template-Skills); AC2 73 Lock-Eintraege, 70 Template-Eintraege byte-identisch, 8 Lizenzkorrekturen unbekannt->MIT, 4 computedHash:null begruendet, skills-review-check --strict Exit 0; AC3 Register 77 Zeilen (74 bestanden, 3 ausstehend), F5-Notiz zu project-manager-backlog korrigiert; AC4 Bus-Watcher vorhanden und logic.test.mjs Exit 0, documenter 71 / chronicler 81 Regeln mit Governance-Schreib-Scope (F1 behoben), Modell-Overrides gpt-6-luna medium und deepseek-v4.1-flash high, TASK-4-Regeln letzte 4 je Liste. Prettier-JSONC-Beobachtung durch 9e59b4f behoben (Exit 0); keine offenen Bedingungen.

---

author: paladin
created: 2026-12-28T17:43:22Z

---

PASS - Review-Nachpruefung an HEAD ca88a11/9e59b4f: F1 behoben (documenter/chronicler edit/write/apply_patch nur Governance-Scope Wurzel + worktrees, Default deny, TASK-4 letzte 4 Regeln, keine Cross-Lane-Schreibpfade); F5 behoben (Register-Notiz project-manager-backlog); 9e59b4f rein kosmetische Prettier-Formatierung (773/773 Zeilen, Semantik identisch). Keine neuen blockierenden Befunde. F2 grep/glob-Secret-Haertung, F3 4 computedHash:null/4 ungepinnte Skills, F4 skills-review-check nur Lock->Register als nicht blockierende Folgepunkte. Mergefaehig.

---
<!-- COMMENTS:END -->
