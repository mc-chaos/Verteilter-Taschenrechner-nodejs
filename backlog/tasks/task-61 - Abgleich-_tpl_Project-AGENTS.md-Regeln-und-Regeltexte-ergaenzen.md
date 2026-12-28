---
id: TASK-61
title: 'Abgleich _tpl_Project: AGENTS.md-Regeln und Regeltexte ergaenzen'
status: Done
assignee: []
created_date: '2026-12-28T12:22:46Z'
updated_date: '2026-12-28T18:07:35Z'
field_updated_at:
  status: '2026-12-28T18:07:35.562Z'
  content: '2026-12-28T18:07:35.562Z'
labels: []
dependencies: []
modified_files:
  - AGENTS.md
  - CHANGELOG.md
  - docs/agents.md
  - docs/communication.md
  - docs/index.md
  - docs/principles.md
  - docs/project-start.md
  - docs/security.md
  - docs/task-management.md
  - docs/templates/frage.md
  - docs/workflow.md
priority: high
type: docs
ordinal: 61000
workflow_history:
  - at: '2026-12-28T12:22:46Z'
    status: To Do
  - at: '2026-12-28T18:07:25Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T18:07:35Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Im Template vorhandene Regeln fehlen in nodejs: Spec vor Code (AGENTS.md Abschnitt 5, docs/principles.md Abschnitt 6), Mensch-Assignee fuer Fragen und Entscheidungen, X-Forwarded-For-Regel fuer Proxy und Client-Adresse (docs/security.md Abschnitt 7, nur falls Proxy genutzt), Freigabe von Rollen- und Berechtigungserweiterungen vor der Umsetzung (docs/workflow.md Abschnitt 7), GitHub-Repo-Einrichtung (delete_branch_on_merge, Wiki aus, Beschreibung und Topics; docs/project-start.md), Skill-Review-Regel; docs/communication.md fehlt. Vorhanden: E2-Sync (TASK-57), Council, Agent-Bus-Hinweis, Backlog-CLI-Recht.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fehlende Regeltexte ergaenzt oder abweichend begruendet dokumentiert
- [x] #2 AGENTS.md und betroffene docs/*-Dateien sind konsistent
- [x] #3 CHANGELOG aktualisiert; Doku-Gates gruen
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Abgleich _tpl_Project (abea742), Regeltexte erganzt: AGENTS.md (Council-Mehrheitsvotum; Freigabe von Rollen-/Berechtigungserweiterungen; Skill-Review; Fragen-IDs Q/E/A mit Assignee Mensch; Spec vor Code; communication.md-Verweis); docs/principles.md §3, docs/workflow.md, docs/agents.md, docs/security.md (X-Forwarded-For begruendet nicht anwendbar, Skill-Review), docs/project-start.md (GitHub-Repoeinstellungen), docs/task-management.md §6, docs/templates/frage.md, docs/communication.md (Agent-Bus, Council, Bus-Watcher, Uebergabe backlog/docs/uebergabe.md), docs/index.md, CHANGELOG.md. GitHub-Repo-Einstellungen gesetzt und geprueft: delete_branch_on_merge=true, Wiki deaktiviert, Topics calculator/grpc/mqtt/nodejs/postgresql/typescript, Beschreibung gesetzt; Branch Protection main unveraendert (required_conversation_resolution=true, 0 Approvals, keine Required Status Checks). Commits f847b5f (governance), 1003513 (orchestrator); PR #13 gemergt als fe13bbe; Sync origin/main...main 0/0; Worktree/Branch M3/task-61-agents-regeln lokal und remote aufgeraeumt. Gates: Validator PASS, Judge PASS, Paladin PASS (Devil+Review). Nicht blockierende Folgepunkte aus Paladin: F1 durch Live-Abfrage required_conversation_resolution=true belegt; F2 AGENTS.md Z. 169 verweist noch auf docs/workflow.md 'Abschnitt 7' statt #schreibhoheit; F3 Formulierung 'Review-Nachweis'; R1 Council-Mehrheit als Freigabeweg bewusst uebernommen. Prettier-Baseline-Abweichungen in 5 Dateien vorbestehend.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-28T18:07:35Z

---

PASS - Test-Gate TASK-61 an HEAD 1003513 (Basis bf5c8ec): 11 Dateien im Scope (AGENTS.md + 10 Governance-Dateien), Rollen-Commit-Trennung f847b5f governance / 1003513 orchestrator mit Trailern Role:/Task: korrekt, keine Secrets im Diff; check-docs --strict Exit 0 (403 Links/Anker gueltig); skills-review-check --strict Exit 0 (73 Lockfile-Skills konsistent); npm test Exit 0 (47 passed/1 skipped Dateien, 479 passed/1 skipped/5 todo Tests), lint/typecheck/build/format:check Exit 0; PR #13 headRefOid = 1003513. F1 Prettier-Baseline 5 Dateien (AGENTS.md, docs/index.md, docs/project-start.md, docs/task-management.md, docs/workflow.md) vorbestehend, geaenderte Zeilen sauber; F2 backlog-hygiene Exit 1/36 Warnungen vorbestehend (backlog-CLI-Symlink-Umgebung).

---

author: judge
created: 2026-12-28T18:07:35Z

---

PASS - AC1-AC3 erfuellt an HEAD 1003513: AC1 alle sieben Luecken belegt (Spec vor Code AGENTS.md/Principles §3; Fragen-IDs + Assignee Mensch AGENTS.md/task-management §6/frage.md; X-Forwarded-For docs/security.md als nicht anwendbar begruendet (kein Proxy, ADR-018); Freigabe-Regel AGENTS.md/docs/agents.md/docs/workflow.md; GitHub-Repoeinstellungen docs/project-start.md; Skill-Review AGENTS.md/docs/security.md; communication.md angepasst). AC2 Konsistenz geprueft (Q/E/A + F; Council-Mehrheit; principles §3; Anker #schreibhoheit; check-docs 403 Links Exit 0). AC3 CHANGELOG.md:10 TASK-61-Eintrag; check-docs --strict und skills-review-check --strict Exit 0; Commits f847b5f/1003513 rollenkonform. Nicht blockierender Hinweis H1: vorbestehende Prettier-Abweichungen in 5 Dateien, nicht in TASK-61-Zeilen.

---

author: paladin
created: 2026-12-28T18:07:35Z

---

PASS (Devil + Review) an HEAD 1003513: reine Regel-/Doku-Aenderung, keine Secrets/IPs, additive Freigabe-Regel ohne Berechtigungs-Aufweichung, X-Forwarded-For-Aussage korrekt zu ADR-018 (kein Proxy); communication.md-Uebergabe, Council-Mehrheit/Freigabe, Spec vor Code, Fragen-IDs/Mensch, Skill-Review, Anker #schreibhoheit und GitHub-Einstellungen konsistent; Commit-Trennung und Rollenumfang sauber. Nicht blockierende Befunde: F1 docs/project-start.md 'Require conversation resolution' war nicht in ADR-019 belegt, F2 AGENTS.md Z. 169 verweist noch auf 'docs/workflow.md Abschnitt 7' statt #schreibhoheit, F3 Formulierung 'Review-Nachweis' (Registerstatus ausstehend erlaubt Nutzung). Risiko R1: Council-Mehrheit kann Rollenerweiterung freigeben (bewusste, template-identische Policy). Mergefaehig.

---
<!-- COMMENTS:END -->
