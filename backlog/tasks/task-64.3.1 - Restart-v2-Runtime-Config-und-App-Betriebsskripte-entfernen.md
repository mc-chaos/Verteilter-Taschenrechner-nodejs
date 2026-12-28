---
id: TASK-64.3.1
title: 'Restart v2: Runtime-Config und App-Betriebsskripte entfernen'
status: Done
assignee:
  - warden
created_date: '2026-12-28T19:59:16Z'
updated_date: '2026-12-28T21:12:20Z'
field_updated_at:
  status: '2026-12-28T21:12:20.331Z'
  content: '2026-12-28T21:12:20.331Z'
labels: []
milestone: m-3
dependencies:
  - TASK-64.2.1
references:
  - docs/security.md
  - docs/quality.md
  - docs/adr/ADR-002-podman-rootless.md
parent_task_id: TASK-64.3
type: task
ordinal: 72000
workflow_history:
  - at: '2026-12-28T19:59:17Z'
    status: To Do
  - at: '2026-12-28T20:47:14Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T21:12:20Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Loescht config/migrations (V001, V002), mosquitto.conf, mosquitto-container.conf, pg_hba.conf sowie lib.sh, setup.sh, run.sh, db-migrate.sh, seed-users.sh, seed-robot-users.sh, run-robot.sh, smoke-runtime.sh, gen-jwt-keys.sh, gen-tls-cert.sh; passt doctor.sh und die app-nahe Beispiel-Umgebungsdatei an.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 config/ und die 10 App-Betriebsskripte sind aus dem Repo entfernt; 9 Prozess-Skripte sind unveraendert erhalten
- [x] #2 doctor.sh und die Prozess-Skripte laufen weiter gruen (Exit 0 oder nur vorbestehende Warnungen getrennt ausgewiesen)
- [x] #3 Die Beispiel-Umgebungsdatei enthaelt keine App-Variablen (AUTH_MODE, JWT, TLS, Seed) mehr
- [x] #4 Hook-/Skript-Tests (tests/hooks, tests/scripts, autohook.bats) bleiben gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T20:47:14Z

---

Start: config/ (5 Dateien), 10 App-Betriebsskripte und App-Variablen der Beispiel-Umgebungsdatei entfernen; 9 Prozess-Skripte erhalten; doctor.sh anpassen (Worktree M4/task-64.3.1-runtime-config-entfernen).

---

author: validator
created: 2026-12-28T21:03:46Z

---

Gate: Test — PASS. Beleg: Commit 8f28d01 (PR #24) loescht config/ (5), 10 App-Betriebsskripte und die Beispiel-Umgebungsdatei, aendert doctor.sh und .gitignore; keine docs/tests/backlog-Pfade. git ls-files config = 0, scripts = 9 Prozess-Skripte, Beispiel-Umgebungsdatei = 0. doctor.sh Exit 0 (0 Fehler, 42 vorbestehende + 1 vorbestehende Branch-Muster-Warnung); bats 52/52; npm test 9/9; lint/typecheck/format:check/shellcheck Exit 0; keine Verweise in .githooks/.github/scripts auf entfernte Artefakte. Trailer Role: warden, Task: TASK-64.3.1. Hinweise nicht blockierend: F1 Branch-Muster-RegEx in doctor.sh vorbestehend (TASK-59, ausserhalb Scope); verwaiste Beispiel-Umgebungsdatei-Negation in .gitignore; check-docs --strict rot durch vorbestehenden ADR-010-Link (TASK-64.4.1).

---

author: paladin
created: 2026-12-28T21:08:08Z

---

Gate: Devil+Review (Paladin) — PASS. R1-R6 bestaetigt: Diff genau 18 Pfade (config/ 5, 10 App-Skripte, Beispiel-Umgebungsdatei geloescht; doctor.sh/.gitignore geaendert), 9 Prozess-Skripte self-contained, doctor.sh nur app-spezifische Pruefbloecke entfernt, keine kaputten Verweise in Hooks/CI, keine Secrets/Berechtigungsaenderung. Hinweise: D1 .gitignore-Eintraege fuer generierte Keys/Zertifikate entfernt -> beim Sync kein config/ adden, Wiederherstellung in TASK-65; D2 verwaiste Negation; D3 AC3 via Loeschung erfuellt. Keine blockierenden Auflagen, Merge-Empfehlung: merge.

---

author: judge
created: 2026-12-28T21:11:44Z

---

Gate: Judge — PASS. AC1-AC4 erfuellt: config/ (5 Dateien), 10 App-Betriebsskripte und Beispiel-Umgebungsdatei entfernt; 9 Prozess-Skripte erhalten (git ls-files scripts = 9); doctor.sh Exit 0 (0 Fehler), bash -n/shellcheck gruen; bats 52/52; npm test 9/9; Trailer Role: warden, Task: TASK-64.3.1; Tests unveraendert. Hinweise nicht blockierend: F1 Branch-Muster-RegEx in doctor.sh vorbestehend (TASK-59), F2 verwaiste Negation in .gitignore (TASK-64.4.1), F3 check-docs ADR-010 (TASK-64.4.1). Keine Auflagen, Merge-Empfehlung: merge.

---

author: orchestrator
created: 2026-12-28T21:12:20Z

---

Abschluss: PR #24 gemergt als 66935a1; Sync 0 0; Worktree/Branch aufgeraeumt. config/-Schluessel lokal untracked und nicht gestaged.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
config/ (5 Dateien), 10 App-Betriebsskripte und die Beispiel-Umgebungsdatei entfernt; 9 Prozess-Skripte erhalten; doctor.sh um App-Pruefungen bereinigt, .gitignore angepasst (Commit 8f28d01, Role: warden). PR #24 gemergt als 66935a1; Gates Test/Judge/Devil+Review PASS; doctor.sh Exit 0 (0 Fehler), bats 52/52, npm test 9/9, lint/typecheck/format:check/shellcheck Exit 0. Sync 0 0; Worktree und Branch M4/task-64.3-runtime-config-entfernen aufgeraeumt. Hinweis: lokal erzeugte Schluessel/Zertifikate unter config/ sind jetzt untracked (nicht committet); .gitignore-Wiederherstellung in TASK-65; Branch-Muster-RegEx-Warnung in doctor.sh vorbestehend.
<!-- SECTION:FINAL_SUMMARY:END -->
