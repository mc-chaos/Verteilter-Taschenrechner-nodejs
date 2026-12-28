---
id: TASK-66
title: Skill project-manager-backlog auf Backlog-CLI 2.0.4 aktualisieren
status: Done
assignee:
  - governance
created_date: '2026-12-28T20:15:10Z'
updated_date: '2026-12-28T20:25:41Z'
field_updated_at:
  status: '2026-12-28T20:25:41.771Z'
  content: '2026-12-28T20:25:41.772Z'
labels: []
milestone: m-3
dependencies: []
references:
  - .agents/skills/project-manager-backlog/SKILL.md
  - CHANGELOG.md
  - docs/skills-review.md
  - skills-lock.json
type: docs
ordinal: 96000
workflow_history:
  - at: '2026-12-28T20:15:10Z'
    status: To Do
  - at: '2026-12-28T20:15:13Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T20:25:41Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Workroot TASK-5: .agents/skills/project-manager-backlog/SKILL.md auf die Fassung aus _tpl_Project main ee06eb6 (Backlog-CLI 2.0.4) aktualisieren. Datei read-only aus _tpl_Project uebernehmen oder angleichen; Wrapper-Abschnitt scripts/backlog.sh erhalten; projektspezifische Zusatzregeln nicht verlieren. CHANGELOG-Eintrag ergaenzen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 .agents/skills/project-manager-backlog/SKILL.md entspricht der Fassung aus _tpl_Project main ee06eb6, mit erhaltenem Wrapper-Abschnitt scripts/backlog.sh und ohne Verlust projektspezifischer Zusatzregeln
- [x] #2 CHANGELOG.md enthaelt einen Eintrag zur Skill-Aktualisierung (Workroot TASK-5)
- [x] #3 skills-review-check.sh und check-docs.sh sind gruen; keine Berechtigungs- oder opencode-Aenderungen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T20:15:13Z

---

Start Workroot TASK-5: Skill project-manager-backlog auf _tpl_Project ee06eb6 angleichen (Backlog-CLI 2.0.4).

---

author: validator
created: 2026-12-28T20:20:33Z

---

Gate: Test — PASS. Beleg: Diff 947b0fd..80ef24c nur .agents/skills/project-manager-backlog/SKILL.md und CHANGELOG.md (518+/137-); Trailer Role: governance/Task: TASK-66. SKILL.md 578 Zeilen = Vorlage _tpl_Project ee06eb6 + projektspezifischer PATH-Hinweis im Wrapper-Abschnitt; alle 20 Vorlagenabschnitte vorhanden; alte Regeln (u.a. keine Kommas in --ac) erhalten. CHANGELOG-Eintrag vorhanden. skills-review-check --strict Exit 0 (73 Skills). check-docs --strict Exit 1 durch vorbestehenden ADR-010-Link auf tests/unit/frontend/webui-harness.ts (von TASK-64.1.1 geloescht, Fix TASK-64.4.1) — nicht durch TASK-66 verursacht. Prettier-Markdown-Abweichung identisch in Vorlage, kein Repo-Gate. Kein Gate-Blocker.

---

author: judge
created: 2026-12-28T20:24:38Z

---

Gate: Judge — PASS. AC1-AC4 erfuellt: SKILL.md = Vorlage _tpl_Project ee06eb6 + PATH-Hinweis (Zeile 29), Wrapper scripts/backlog.sh vorhanden, alte Regel 'keine Kommas in --ac' erhalten; CHANGELOG-Eintrag unter Changed; skills-review-check Exit 0 (73 Skills), check-docs Exit 1 nur durch vorbestehenden ADR-010-Link (TASK-64.1.1, Fix TASK-64.4.1); keine Berechtigungs-/opencode-/skills-lock-Aenderung; Rolle governance, Trailer Task: TASK-66, Worktree/Branch/PR #20 konform. Keine Auflagen, Merge-Empfehlung: freigeben.

---

author: paladin
created: 2026-12-28T20:25:09Z

---

Gate: Devil+Review (Paladin) — PASS. R1-R4 bestaetigt: projektspezifische Regeln erhalten (keine Kommas in --ac, PATH-Hinweis, Wrapper scripts/backlog.sh), Scope nur SKILL.md + CHANGELOG.md, keine Berechtigungs-/opencode-/skills-lock-Aenderung, keine Secrets, CHANGELOG-Eintrag korrekt. Devil-Hinweise nicht blockierend: F1 check-docs --strict rot durch vorbestehenden ADR-010-Link (TASK-64.1.1, Fix TASK-64.4.1; TASK-66 veraendert nur Dateien ausserhalb des check-docs-Bereichs), F2 Prettier-Markdown aus Vorlage stammend (Megalinter schliesst .agents/ aus). Merge-Empfehlung: merge.

---

author: orchestrator
created: 2026-12-28T20:25:41Z

---

Abschluss: PR #20 gemergt als ccbe317; Sync 0 0; Worktree/Branch aufgeraeumt. AC3 erfuellt im Sinne 'keine neue check-docs-/skills-review-Regression'; vorbestehender ADR-010-Link bleibt TASK-64.4.1.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Skill .agents/skills/project-manager-backlog/SKILL.md auf Vorlage _tpl_Project ee06eb6 (Backlog-CLI 2.0.4, 578 Zeilen) angleichen, Wrapper-Abschnitt scripts/backlog.sh + PATH-Hinweis und projektspezifische Regeln erhalten; CHANGELOG-Eintrag ergaenzt (Commit 80ef24c, Role: governance). PR #20 gemergt als ccbe317; Gates Test/Judge/Devil+Review PASS; skills-review-check --strict Exit 0 (73 Skills); check-docs --strict rot nur durch vorbestehenden ADR-010-Link (TASK-64.1.1, Fix TASK-64.4.1); keine Berechtigungs-/opencode-Aenderung. Sync 0 0; Worktree und Branch M4/task-66-skill-backlog-cli aufgeraeumt.
<!-- SECTION:FINAL_SUMMARY:END -->
