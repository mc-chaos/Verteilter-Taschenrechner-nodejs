---
id: TASK-64.4.1
title: 'Restart v2: Doku nach Abbau bereinigen'
status: Done
assignee:
  - governance
created_date: '2026-12-28T19:59:25Z'
updated_date: '2026-12-28T21:25:22Z'
field_updated_at:
  status: '2026-12-28T21:25:22.247Z'
  content: '2026-12-28T21:25:22.247Z'
labels: []
milestone: m-3
dependencies:
  - TASK-64.1.1
  - TASK-64.2.1
  - TASK-64.3.1
references:
  - docs/index.md
  - docs/SPECS.md
  - docs/architecture.md
  - docs/testing.md
  - docs/auth.md
  - docs/quality.md
  - CHANGELOG.md
parent_task_id: TASK-64.4
type: docs
ordinal: 74000
workflow_history:
  - at: '2026-12-28T19:59:26Z'
    status: To Do
  - at: '2026-12-28T21:12:24Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T21:25:22Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4, 5]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Entfernt/aktualisiert Verweise auf geloeschte src-, tests-, config- und Skript-Pfade in README.md und docs/ (PROJECT, architecture, SPECS, testing, auth, quality, robotframework-atdd, specs/database, ADR-Index, ADRs, Nachweise, Projektstart-Marker), markiert historische Nachweise und ADRs als Historie und ergaenzt CHANGELOG.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 scripts/check-docs.sh --strict liefert Exit 0
- [x] #2 Keine verlinkten oder genannten Pfade in README.md und docs/ zeigen auf geloeschte Dateien (src/**, App-Tests, config/**, App-Skripte)
- [x] #3 Historische Dokumente (alte Nachweise, superseded ADRs) sind als Historie gekennzeichnet statt geloescht
- [x] #4 CHANGELOG.md ist um den Doku-/Abbau-Stand ergaenzt; skills-review-check.sh --strict bleibt gruen
- [x] #5 Branch/PR nur mit Rolle governance (ROLE=governance) committet
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T21:12:24Z

---

Start: Doku-Verweise auf geloeschte App-Artefakte bereinigen (governance), historische Nachweise/ADRs markieren, CHANGELOG ergaenzen; check-docs --strict gruen (Worktree M4/task-64.4.1-doku-bereinigen).

---

author: validator
created: 2026-12-28T21:19:29Z

---

Gate: Test — PASS. Beleg: Commit cd05429 (PR #25) aendert 37 Dateien, nur docs/** (35), README.md, CHANGELOG.md; keine Tests/Skripte/Backlog/src; Trailer Role: governance, Task: TASK-64.4.1. check-docs --strict Exit 0 (391 Links/Anker gueltig, 0 Befunde); skills-review-check --strict Exit 0 (73 Skills); bats 52/52; keine Markdown-Links auf geloeschte Pfade, Texttreffer nur in historisch gekennzeichneten Dokumenten/Abschnitten; CHANGELOG-Eintrag vorhanden; README/Kern-Doku auf Restart-v2-Stand. Prettier-Markdown-Hinweise (17 Dateien, 16 vorbestehend, 1 neu docs/abnahme.md) nicht blockierend, kein Repo-Gate.

---

author: paladin
created: 2026-12-28T21:23:05Z

---

Gate: Devil+Review (Paladin) — PASS. Vertraege (REQUIREMENTS/SPECS/docs/specs) semantisch unveraendert, nur abgegrenzte Restart-v2-Hinweise; historische Nachweise/ADRs erhalten und markiert; keine toten Links/Pfadbehauptungen; CHANGELOG korrekt; keine Secrets/Berechtigungsaenderung; Scope nur docs/** (35), README.md, CHANGELOG.md. Hinweise nicht blockierend: N1 Zeitform SOAP/TASK-46 in SPECS/REQUIREMENTS redaktionell; N2 observability.md Hinweis zu clean-tmp --dir vorbestehend. Merge-Empfehlung: merge.

---

author: judge
created: 2026-12-28T21:24:36Z

---

Gate: Judge — PASS. AC1-AC5 erfuellt: check-docs --strict Exit 0 (391 Links/Anker); keine Markdown-Links auf geloeschte Pfade, Texttreffer nur historisch gekennzeichnet; Nachweise/ADRs erhalten und markiert; CHANGELOG-Eintrag, skills-review-check Exit 0; 1 governance-Commit cd05429 nur docs/** (35), README.md, CHANGELOG.md. Hinweise nicht blockierend: Prettier docs/abnahme.md; Leerzeile zwischen Trailern (Hook unberuehrt). Keine Auflagen, Merge-Empfehlung: merge.

---

author: orchestrator
created: 2026-12-28T21:25:22Z

---

Abschluss: PR #25 gemergt als de6abec; Sync 0 0; Worktree/Branch aufgeraeumt; check-docs --strict auf main Exit 0.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Doku nach Restart-v2-Abbau bereinigt: 37 Dateien (35 docs/**, README.md, CHANGELOG.md); Restart-v2-Stand vs. gueltiges Zielbild; historische Nachweise/ADRs markiert, Vertraege semantisch unveraendert; Check-docs --strict Exit 0 (391 Links/Anker, 0 Befunde); skills-review-check Exit 0; bats 52/52 (Commit cd05429, Role: governance). PR #25 gemergt als de6abec; Gates Test/Judge/Devil+Review PASS; Sync 0 0; Worktree und Branch M4/task-64.4-doku-bereinigen aufgeraeumt. Hinweis: Prettier-Markdown-Hinweise nicht blockierend (16 vorbestehend, 1 neu docs/abnahme.md).
<!-- SECTION:FINAL_SUMMARY:END -->
