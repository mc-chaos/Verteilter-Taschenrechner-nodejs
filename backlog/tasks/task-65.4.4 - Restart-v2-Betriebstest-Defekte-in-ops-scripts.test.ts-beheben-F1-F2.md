---
id: TASK-65.4.4
title: 'Restart v2: Betriebstest-Defekte in ops-scripts.test.ts beheben (F1/F2)'
status: Done
assignee:
  - prover
created_date: '2026-12-29T00:03:33Z'
updated_date: '2026-12-29T00:34:24Z'
field_updated_at:
  status: '2026-12-29T00:34:24.805Z'
  content: '2026-12-29T00:34:24.805Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.4.3
references:
  - tests/ops/ops-scripts.test.ts
  - docs/testing.md
parent_task_id: TASK-65.4
priority: high
type: bug
ordinal: 97000
workflow_history:
  - at: '2026-12-29T00:03:34Z'
    status: To Do
  - at: '2026-12-29T00:03:41Z'
    from: To Do
    status: In Progress
  - at: '2026-12-29T00:34:24Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Von TASK-65.4.3 (warden) gemeldete Testdefekte in tests/ops/ops-scripts.test.ts (prover-Hoheit, eingefuehrt mit TASK-65.4.1 RED): F1 fakeBin schreibt Werkzeug-Stubs in fake-bin/ ohne mkdirSync, daher ENOENT in beiden seed-users-Tests (Zeilen 157-168). F2 gen-jwt-keys-Test erwartet /RSA/i in der Ausgabe von openssl pkey -check; OpenSSL 4.0.4 liefert nur Key is valid (Zeile 297). Ursache ist der Test, nicht die Skripte. Keine Allowlist, keine Abschwaechung der Pruefziele. Fix muss in main sein, bevor TASK-65.4.3 gemergt wird, damit die ops-Tests gruen laufen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 F1 behoben: fakeBin legt fake-bin vor writeFileSync an (mkdirSync recursive); beide seed-users-Tests laufen ohne ENOENT und pruefen weiter Abbruch vor DB-/node-Zugriff bzw. No-op ohne Variablen.
- [x] #2 F2 behoben: RSA-Pruefung im gen-jwt-keys-Test ist unabhaengig von der OpenSSL-Ausgabe (z. B. Node createPublicKey mit asymmetricKeyType rsa und modulusLength 2048); Schluesselpaar-Pruefung bleibt erhalten.
- [x] #3 npx vitest run tests/ops/ops-scripts.test.ts tests/ops/runtime-config.test.ts gruen, sobald die Skripte aus TASK-65.4.3 im Stand sind; Prover-Commit aendert nur tests/ops/ops-scripts.test.ts.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-29T00:03:41Z

---

Uebernommen aus TASK-65.4.3 (warden): Testdefekte in tests/ops/ops-scripts.test.ts. Branch/Worktree: M4/task-65.4-ops-testfix / worktrees/M4/task-65.4.4-ops-testfix (Basis ee99c96; dreistufige Task-ID, Branch-Muster gilt fuer 65.4 siehe TASK-63.1.4). Prover behebt F1 fakeBin mkdirSync (Zeilen 157-168) und F2 OpenSSL-4-taugliche RSA-Pruefung (Zeile 297). Warden-Arbeit zu TASK-65.4.3 bleibt uncommitted in ihrem Worktree und wird nach Merge dieses Fixes auf neuen main rebased und erneut geprueft.

---

author: paladin
created: 2026-12-29T00:09:39Z

---

Devil+Review (paladin): PASS. Commit b204b8a aendert nur tests/ops/ops-scripts.test.ts. F1 mkdirSync in fakeBin behebt ENOENT; Pruefziele unveraendert (Kurzpasswort-Abbruch vor DB/node, No-op ohne Seed-Variablen). F2 RSA-Check ueber createPublicKey (asymmetricKeyType rsa, modulusLength 2048) statt OpenSSL-Textregex ist strenger; Paar-Pruefung bleibt. Keine Allowlist/Hook-Umgehung, keine Secrets. Auflage: GREEN-Bestaetigung der ops-Tests nach Merge TASK-65.4.3/Rebase.

---

author: validator
created: 2026-12-29T00:09:43Z

---

Test-Gate (validator): PASS. Worktree M4/task-65.4-ops-testfix, Commit b204b8a. Diff nur tests/ops/ops-scripts.test.ts (+9/-1). npm run typecheck Exit 0, eslint/prettier Exit 0, bats 52/52 Exit 0, check-docs --strict 391 Links Exit 0. npx vitest run tests/ops/ops-scripts.test.ts: 19 Tests, 18 failed/1 passed, alle Fehlschlaege ENOENT in readScript (Skripte TASK-65.4.3 fehlen auf Basis ee99c96), kein TypeError/ReferenceError. GREEN-Bestaetigung der Assertions nach Merge TASK-65.4.3 erforderlich.

---

author: judge
created: 2026-12-29T00:11:01Z

---

Judge-Gate: PASS mit Gate-Auflage J-TASK-65.4.4-1. AC1 erfuellt (mkdirSync in fakeBin, seed-users-Pruefziele unveraendert, Sandbox-Beleg). AC2 erfuellt (createPublicKey asymmetrickKeyType rsa + modulusLength 2048, Paar-Pruefung bleibt, Empirie in Sandbox). AC3 Diff-Anteil erfuellt (nur tests/ops/ops-scripts.test.ts, +9/-1); GREEN-Anteil bedingt: auf Basis ee99c96 18 failed/1 passed alle ENOENT readScript (TASK-65.4.3 fehlt). Auflage: nach Merge PR #42 und TASK-65.4.3 den ops-Test-Lauf erneut ausfuehren und GREEN im Task dokumentieren; ohne diese Bestaetigung bleibt AC3 offen. Merge-Empfehlung: merge.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Testdefekte F1/F2 behoben und gemergt. Commit b204b8a, PR #42, Merge 8fcfac3, main synchron 0/0, Worktree/Branch aufgeraeumt. Datei tests/ops/ops-scripts.test.ts (+9/-1): mkdirSync in fakeBin; RSA-Check ueber createPublicKey asymmetricKeyType rsa und modulusLength 2048, Paar-Pruefung bleibt. Gates Test/Judge/Paladin PASS. Auflage J-TASK-65.4.4-1 erfuellt: nach Merge TASK-65.4.3 ops-Tests 27/27 Exit 0; auf finalem PR-43-Stand npm test 330/330 Exit 0 (validator eef1f6c).
<!-- SECTION:FINAL_SUMMARY:END -->
