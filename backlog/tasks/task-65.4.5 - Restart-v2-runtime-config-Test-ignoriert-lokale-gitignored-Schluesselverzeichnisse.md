---
id: TASK-65.4.5
title: >-
  Restart v2: runtime-config-Test ignoriert lokale gitignored
  Schluesselverzeichnisse
status: Done
assignee:
  - prover
created_date: '2026-12-29T00:33:54Z'
updated_date: '2026-12-29T00:48:02Z'
field_updated_at:
  status: '2026-12-29T00:48:02.083Z'
  content: '2026-12-29T00:48:02.084Z'
labels: []
milestone: m-3
dependencies: []
references:
  - tests/ops/runtime-config.test.ts
  - .gitignore
parent_task_id: TASK-65.4
priority: high
type: bug
ordinal: 98000
workflow_history:
  - at: '2026-12-29T00:33:55Z'
    status: To Do
  - at: '2026-12-29T00:34:10Z'
    from: To Do
    status: In Progress
  - at: '2026-12-29T00:48:02Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Beim Testlauf npm test im Haupt-Checkout schlaegt tests/ops/runtime-config.test.ts (keine Secrets in Betriebsartefakten) fehl, sobald setup.sh bzw. gen-jwt-keys.sh/gen-tls-cert.sh lokal Schluessel unter config/tls und config/jwt-keys erzeugt haben: configFiles() laeuft rekursiv ueber config/ und nimmt auch gitignorierte Laufzeit-Schluessel mit (gefunden: config/jwt-keys/jwt-signing.key, config/tls/key.pem). Diese Dateien gehoeren gemaess .gitignore und docs/auth.md 7 nicht ins Repository; der Test soll die versionierten Betriebsartefakte pruefen, nicht lokale Laufzeit-Schluessel.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 configFiles() in tests/ops/runtime-config.test.ts schliesst die lokal gitignorierten Schluesselverzeichnisse config/tls und config/jwt-keys aus (oder ermittelt versionierte Dateien ueber git ls-files config/); die Pruefung auf Secrets in versionierten Artefakten (config/migrations, config/mosquitto.conf, config/pg_hba.conf, scripts/, Beispiel-Umgebungsdatei) bleibt unveraendert streng.
- [x] #2 Mit temporaeren lokalen Schluesseldateien unter config/tls und config/jwt-keys im Worktree laeuft npx vitest run tests/ops/runtime-config.test.ts gruen (Exit 0); nach Entfernen der temporaeren Dateien ebenfalls gruen; Kontrollprobe zeigt, dass ein Secret in einer versionierten Datei weiterhin erkannt wird.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-29T00:34:10Z

---

Start Testfix (Rolle prover) auf main d917385. Branch M4/task-65.4-runtime-config-testfix, Worktree worktrees/M4/task-65.4.5-runtime-config-testfix. Anlass: npm test im Haupt-Checkout 329/330, runtime-config-Test meldet lokale gitignored Schluessel unter config/jwt-keys und config/tls als Secret. Nur tests/ops/runtime-config.test.ts aendern.

---

author: validator
created: 2026-12-29T00:44:03Z

---

Test-Gate (validator): PASS auf Endstand ea48a8a (Basis 4c92a99 nach Rebase; Testdatei identisch zu 287edcf). Diff nur tests/ops/runtime-config.test.ts (+23/-14). runtime-config-Test 8/8 Exit 0 auch mit Attrappen unter gitignored config/tls und config/jwt-keys (Attrappen entfernt, config/ unveraendert). npm test 26 Dateien 330/330 passed, 0 skipped/todo Exit 0; build/typecheck/lint/format:check Exit 0; eslint/prettier Testdatei Exit 0; bats 52/52; check-docs 391 Exit 0. Logs tmp/gate-65.4.5/after-rebase/.

---

author: paladin
created: 2026-12-29T00:46:04Z

---

Devil+Review (paladin): PASS. Diff nur tests/ops/runtime-config.test.ts (+23/-14); configFiles() nutzt git ls-files -z -- config (NUL-sicher, cwd ROOT, Fehlerfall wirft). Keine Allowlist, Secret-Regexes und scripts-Scan unveraendert; getrackte Dateien unter config/ werden weiter gescannt, auch via git add -f oder nachtraeglich ignoriert, Arbeitsbaum-Inhalt gelesen. Keine neuen Secrets, keine Fremdpfade. Nicht blockierende Hinweise: F1 check-ignore-Test (vorbestehend) prueft zwei Pfade in einem Aufruf (Exit 0 bedeutet mindestens einer ignoriert) — optional pro Pfad haerten; F2 Negativprobe (Secret in getrackter Datei) war nicht als eigenes Log abgelegt, korrekt per Inspektion belegt. Keine Merge-Blocker.

---

author: judge
created: 2026-12-29T00:46:53Z

---

Judge-Gate: PASS. AC1 erfuellt (configFiles() ueber git ls-files -z -- config; 4 versionierte Dateien: 2 Migrationen, mosquitto.conf, pg_hba.conf; Secret-Regexes und scripts-/Beispiel-Umgebungs-Scan unveraendert). AC2 erfuellt (8/8 mit/ohne Schlüsselattrappen unter gitignored config/tls und config/jwt-keys; RED vor Fix nachvollzogen; Kontrollprobe injiziertes PEM in versionierter V001 wird erkannt). git ls-files funktioniert im Worktree (.git-Datei) und CI, cwd ROOT, Fehlerfall wirft. Keine Auflagen, kein TODO, kein Spec-Delta. Merge-Empfehlung: merge.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
runtime-config-Test prueft nur versionierte Betriebsartefakte. Commit ea48a8a (nach Rebase auf 4c92a99), PR #46, Merge d7f1b36, main synchron 0/0, Worktree/Branch aufgeraeumt. configFiles() nutzt git ls-files -z -- config (NUL-sicher, cwd ROOT, wirft bei git-Fehler); Secret-Regexes, scripts-Scan und Beispiel-Umgebungs-Pruefung unveraendert. Mit/ohne lokale gitignored Schluesselattrappen 8/8 gruen; Kontrollprobe PEM in versionierter V001 erkannt. Gates Test/Judge/Paladin PASS; main npm test 26 Dateien 330/330, build/typecheck/lint/format/bats 52/52/check-docs 391. Paladin-Hinweis F1 (check-ignore prueft zwei Pfade in einem Aufruf) optional in TASK-65.5.1 vermerkt.
<!-- SECTION:FINAL_SUMMARY:END -->
