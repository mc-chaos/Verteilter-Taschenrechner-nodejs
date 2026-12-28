---
id: TASK-62
title: >-
  Abgleich _tpl_Project: Template-Permission-Regeln bei Bestandsagenten
  ergaenzen
status: Done
assignee: []
created_date: '2026-12-28T18:08:58Z'
updated_date: '2026-12-28T18:30:55Z'
field_updated_at:
  content: '2026-12-28T18:30:55.604Z'
  status: '2026-12-28T18:30:55.604Z'
labels: []
dependencies: []
modified_files:
  - opencode.jsonc
  - CHANGELOG.md
priority: high
type: chore
ordinal: 62000
workflow_history:
  - at: '2026-12-28T18:08:59Z'
    status: To Do
  - at: '2026-12-28T18:30:55Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Workroot TASK-4: Im Projekt fehlen bei fuenf Bestandsagenten (judge, orchestrator, smith, prover, warden) die vier Template-Permission-Regeln am Ende ihrer permissions-Liste in opencode.jsonc, die documenter und chronicler aus TASK-60 bereits tragen: external_directory allow fuer ~/opencode/opencode-slim-test/_tpl_Project/* sowie edit, write und apply_patch deny fuer denselben Pfad. Die Regeln verweigern Schreibzugriffe auf die Template-Vorlage und erlauben lesenden Zugriff. documenter/chronicler duerfen nicht doppelt erhalten. Freigabe: menschliche Direktive aus dem Workroot-Auftrag TASK-4 liegt vor der Umsetzung vor (Regel AGENTS.md Abschnitt 0). Hinweis: Laufzeitwirkung der geaenderten Host-Berechtigungen erst nach Host-Reload.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 judge, orchestrator, smith, prover und warden tragen am Ende ihrer permissions-Liste in opencode.jsonc die vier Regeln (external_directory allow, edit/write/apply_patch deny fuer ~/opencode/opencode-slim-test/_tpl_Project/*); documenter und chronicler bleiben unveraendert ohne Duplikate
- [x] #2 opencode.jsonc ist gueltiges JSONC und Prettier-konform; alle uebrigen Regeln sind semantisch unveraendert
- [x] #3 Gate-Kette Test, Judge und Devil+Review ist gruen durchlaufen und im Task dokumentiert
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Workroot TASK-4 umgesetzt: In opencode.jsonc tragen judge, orchestrator, smith, prover und warden am Ende ihrer permissions-Liste nun die vier Template-Regeln (external_directory allow, edit/write/apply_patch deny fuer ~/opencode/opencode-slim-test/_tpl_Project/*); documenter und chronicler unveraendert ohne Duplikate. Regelzahlen: judge 66, orchestrator 131, smith 150, prover 98, warden 180, documenter 71, chronicler 81; reine Insertion +100 Zeilen. CHANGELOG-Eintrag TASK-62 ergaenzt. Commits a196e07 (governance) und f30e23e (warden); PR #15 gemergt als e810f6d; Sync origin/main...main 0/0; Worktree/Branch M3/task-62-template-permissions lokal und remote aufgeraeumt. Gates: Validator PASS (ohne Befunde), Judge PASS (Auflagen A1/A2 durch Task-Kommentare erfuellt), Paladin PASS (Devil+Review, Risiko R1 akzeptiert). Laufzeitwirkung der geaenderten Host-Berechtigungen erst nach Host-Reload. Freigabe: menschliche Direktive Workroot TASK-4 vor Umsetzung dokumentiert.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: paladin
created: 2026-12-28T18:29:04Z

---

PASS (Devil + Review) an HEAD f30e23e: die vier Regeln (external_directory allow, edit/write/apply_patch deny fuer ~/opencode/opencode-slim-test/_tpl_Project/*) sind bei judge, orchestrator, smith, prover und warden am Ende der permissions-Liste eingefuegt, byte-identisch zu documenter/chronicler, keine Tippfehler, keine Duplikate, keine Secrets; reine Insertion (+100 Zeilen), keine bestehende Regel veraendert; Schreibschutz bleibt intakt, external_directory-Allow betrifft nur Lesezugriff und ist durch menschliche Direktive (Workroot TASK-4) als Vorab-Freigabe gedeckt; JSONC/Prettier gueltig, CHANGELOG korrekt, Commit-Trennung governance a196e07 / warden f30e23e mit Trailern belegt. Risiko R1: Template kuenftig ohne Rueckfrage lesbar (beabsichtigt, identisch zu documenter/chronicler). Keine blockierenden Befunde, Laufzeitwirkung erst nach Host-Reload.

---

author: validator
created: 2026-12-28T18:29:04Z

---

PASS - Test-Gate TASK-62 an HEAD f30e23e (Basis 5423214): 2 Dateien (CHANGELOG.md governance a196e07, opencode.jsonc warden f30e23e), 105 Insertions/0 Deletions, Trailer Role:/Task: korrekt, keine Secrets; Prettier Exit 0, JSONC-Parse Exit 0, 7 Agenten, Regelzahlen judge 66, orchestrator 131, smith 150, prover 98, warden 180, documenter 71, chronicler 81; letzte 4 Regeln je Agent identisch (external_directory allow, edit/write/apply_patch deny fuer ~/opencode/opencode-slim-test/_tpl_Project/*); documenter/chronicler im Diff unveraendert, keine Duplikate; Semantikvergleich gegen Basis nur Insertions; npm test Exit 0 (47 passed/1 skipped Dateien, 479 passed/1 skipped/5 todo Tests), lint/typecheck/build/format:check Exit 0; check-docs --strict Exit 0 (403 Links), skills-review-check --strict Exit 0 (73); PR #15 headRefOid=f30e23e. Keine Befunde.

---

author: judge
created: 2026-12-28T18:29:45Z

---

pass - Judge-TASK-62 an HEAD f30e23e (Basis 5423214): AC1 erfuellt (vier Regeln external_directory allow + edit/write/apply_patch deny fuer ~/opencode/opencode-slim-test/_tpl_Project/* am Ende der permissions-Listen von judge Z. 354-373, orchestrator Z. 1013-1032, smith Z. 1767-1786, prover Z. 2261-2280, warden Z. 3165-3184; documenter Z. 3524-3543 und chronicler Z. 3933-3952 byte-identisch zur Basis, keine Duplikate, Grep _tpl_Project 8->28 = +20). AC2 erfuellt (reine Insertion +100 Zeilen opencode.jsonc + 5 Zeilen CHANGELOG, 105 Insertions/0 Deletions; Prettier Exit 0, JSONC-Parse Exit 0, check-docs Exit 0 mit 403 Links, npm test Exit 0 im Validator-Kommentar belegt). AC3 erfuellt (Test-Gate validator PASS und Devil+Review paladin PASS als Task-Kommentare dokumentiert; Trailer Role:/Task: fuer a196e07 governance und f30e23e warden geprueft). Auflagen A1 und A2 erledigt, keine offenen Befunde. Merge-Empfehlung: merge.

---
<!-- COMMENTS:END -->
