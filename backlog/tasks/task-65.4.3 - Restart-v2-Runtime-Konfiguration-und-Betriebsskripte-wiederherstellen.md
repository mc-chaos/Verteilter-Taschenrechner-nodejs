---
id: TASK-65.4.3
title: 'Restart v2: Runtime-Konfiguration und Betriebsskripte wiederherstellen'
status: Done
assignee:
  - warden
created_date: '2026-12-28T20:00:33Z'
updated_date: '2026-12-29T00:34:24Z'
field_updated_at:
  status: '2026-12-29T00:34:24.852Z'
  content: '2026-12-29T00:34:24.852Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.2.2
  - TASK-65.3.2
  - TASK-65.4.1
references:
  - docs/specs/database.md
  - docs/specs/mqtt.md
  - docs/security.md
  - docs/auth.md
  - docs/adr/ADR-002-rootless-infrastructure.md
parent_task_id: TASK-65.4
type: task
ordinal: 88000
workflow_history:
  - at: '2026-12-28T20:00:34Z'
    status: To Do
  - at: '2026-12-28T23:40:55Z'
    from: To Do
    status: In Progress
  - at: '2026-12-29T00:34:24Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Legt config/ (DB-Migrationen, Mosquitto, pg_hba), die App-Betriebsskripte (lib.sh, setup.sh, run.sh, db-migrate.sh, seed-users.sh, seed-robot-users.sh, run-robot.sh, smoke-runtime.sh, gen-jwt-keys.sh, gen-tls-cert.sh), die Beispiel-Umgebungsdatei und doctor.sh-Anpassungen fuer den neuen Stack an.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 config/ enthaelt Migrationen nach docs/specs/database.md sowie Mosquitto-/pg_hba-Konfiguration nach ADR-002
- [x] #2 setup.sh, run.sh, db-migrate.sh, Seed- und Zertifikatsskripte starten den Vier-Prozess-Stack gemaess README; smoke-runtime.sh prueft ihn
- [x] #3 Beispiel-Umgebungsdatei und doctor.sh sind konsistent; keine Secrets im Repo
- [x] #4 Betriebs-/Hook-Tests und Skript-Lints sind gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-28T23:27:45Z

---

Hinweise aus 65.2.2/65.3.2-Gates fuer Betriebsverdrahtung/Runtime: (1) Frontend-TLS: Produktionsverdrahtung MUSS createFrontendHttpsApp nutzen (HTTPS/8150, ADR-016/018), kein Fallback auf createFrontendApp (HTTP-Testmodus) und kein rejectUnauthorized:false; Feld FrontendTlsOptions mit Namen pem (privater Schluessel) ggf. zu key umbenennen oder dokumentieren. (2) Publish-/Discard-Logging nutzt console.error (stderr), mqtt.md 4.3/REQUIREMENTS nennen stdout — auf console.log umstellen oder Abweichung per ADR dokumentieren (backend service.ts, frontend mqtt-subscribe.ts). (3) History-Reader: created_at TIMESTAMPTZ nach ISO-UTC mit Millisekunden normalisieren. (4) Echte Adapter (mqtt@5 QoS1, pg, gRPC) muessen die Minimal-Interfaces der Frontend/Backend-Module exakt erfuellen. (5) Backend-Port 8151 in run.sh verdrahten.

---

created: 2026-12-28T23:40:55Z

---

Start Runtime-Konfiguration und Betriebsskripte (Rolle warden) parallel zu TASK-65.4.2, Basis main ee99c96. Zu liefern nach TASK-65.4.1 RED-Tests (tests/ops/ops-scripts.test.ts, tests/ops/runtime-config.test.ts) und docs: config/ (Migrationen nach docs/specs/database.md Tabellen calculation/users/sessions, Mosquitto 1883/127.0.0.1/anonym, pg_hba trust Unix-Socket), 10 Skripte (lib.sh, setup.sh, run.sh, db-migrate.sh, seed-users.sh, seed-robot-users.sh, run-robot.sh, smoke-runtime.sh, gen-jwt-keys.sh, gen-tls-cert.sh) in scripts/, Beispiel-Umgebungsdatei (Endung .example, gemaess Test env.example), .gitignore fuer config/tls+jwt-keys, doctor.sh-Konsistenz; bash -n + shellcheck; keine Secrets. Hinweis: run.sh muss createFrontendHttpsApp (HTTPS/8150) und Backend-Port 8151 verdrahten, kein rejectUnauthorized:false; Seed-Policy gemaess auth.md 8 (mindestens 12 Zeichen, Abbruch vor DB/node). Warden-Schreibbereich: config/, scripts/, .gitignore, Beispiel-Umgebungsdatei, .githooks/, opencode.jsonc, Makefile; docs bleiben governance.

---

author: validator
created: 2026-12-29T00:14:19Z

---

Test-Gate (validator): PASS. Worktree M4/task-65.4.3-runtime-betrieb, Commit 98f799b, PR #44. Diff 16 Dateien +488 (warden-Schreibbereich, keine Schluessel/Zertifikate/Secrets). ops-Tests 27/27 Exit 0; unit+webui+scripts 90/90 Exit 0. npm test 262 passed/42 failed/26 skipped, Fehlschlaege ausschliesslich tests/contract/auth-jwt, auth-rate-limit, auth-password, rest-auth, rest-tls (TASK-65.4.2 fehlt auf Basis 8fcfac3), kein ops-Fehlschlag. bash -n und shellcheck je 10/10 Exit 0; typecheck/lint/format:check/build Exit 0; bats 52/52; check-docs 391 Exit 0. Logs tmp/gate-65.4.3/. Caveat: voller npm-test-Gruenstand erst nach Merge TASK-65.4.2.

---

author: paladin
created: 2026-12-29T00:19:08Z

---

Devil+Review (paladin): PASS. Keine blockierenden Sicherheitsbefunde. Verifiziert: keine echten Geheimnisse (Beispiel-Umgebungsdatei leer/Platzhalter, keine PGPASSWORD/PGPASSFILE), Schluessel/Zertifikate nur unter gitignored config/tls bzw. config/jwt-keys mit chmod 600 und idempotent, reject_pg_credentials in run/db-migrate/seed-users, keine TCP-Host-Verbindung, Seed-Policy Abbruch vor DB/node bei zu kurzem Passwort und No-op ohne Variablen, run.sh Ports 8150/8151, kein rejectUnauthorized:false, kein eval/set -x/System-Temp, Schreibbereich warden. Nicht blockierende Befunde: F1 db-migrate.sh/setup.sh nicht idempotent (CREATE TABLE ohne IF NOT EXISTS, keine Migration-Tracking-Tabelle; Zweitlauf bricht sauber mit relation exists ab). F2 run.sh mountet pg_hba.conf auf /etc/postgresql/pg_hba.conf statt in PGDATA; Regel local trust nur Unix-Socket damit nicht hart durchgesetzt, praktisch nicht ausnutzbar da kein DB-Port publiziert und Loopback-Dev-Stack. Empfehlung: Mount-Pfad korrigieren oder effektiven hba_file per podman exec verifizieren. Beide als Auflagen-Kandidaten in TASK-65.5.1 (echter Stack) pruefen.

---

author: judge
created: 2026-12-29T00:20:57Z

---

Judge-Gate: PASS. AC1 erfuellt (Migrationen users/sessions/calculation exakt database.md, Mosquitto listener 1883 127.0.0.1 allow_anonymous, pg_hba nur local all all trust ohne host/Passwort). AC2 strukturell erfuellt (run.sh 4-Prozess-Stack, Ports 8150/8151, createFrontendHttpsApp, reject_pg_credentials, kein rejectUnauthorized:false; setup/db-migrate/seed/gen-Skripte; smoke-runtime prueft HTTPS 8150, MQTT 1883, PostgreSQL-Socket; echter Startpfad folgt in TASK-65.5.1). AC3 erfuellt (Beispiel-Umgebungsdatei mit Platzhaltern, doctor.sh Exit 0, keine Secrets, .gitignore fuer config/tls+jwt-keys). AC4 erfuellt (ops 27/27, unit+webui+scripts 90/90, bash -n/shellcheck 10/10, bats 52/52, typecheck/lint/format/build Exit 0, check-docs 391; npm test nur Auth-Tests rot wegen fehlendem TASK-65.4.2). Uebergabehinweise: J-TASK-65.4.3-1 Socket-/Datenpfad unter tmp (107-Byte-Socket-Grenze beachten), J-TASK-65.4.3-2 vollstaendiger App-Startpfad in TASK-65.5.1 nachzuweisen. Merge-Empfehlung: merge.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Runtime-Konfiguration und Betriebsskripte wiederhergestellt. Commit 98f799b, PR #44, Merge 3bdb581, main synchron 0/0, Worktree/Branch aufgeraeumt. 16 Dateien +488: config/ (Migrationen V001 users/sessions und V002 calculation, Mosquitto 1883/127.0.0.1/anonym, pg_hba nur local trust), zehn Skripte (lib, setup, run, db-migrate, seed-users, seed-robot-users, run-robot, smoke-runtime, gen-jwt-keys, gen-tls-cert), Beispiel-Umgebungsdatei, .gitignore fuer config/tls und config/jwt-keys. Gates Test/Judge/Paladin PASS (ops 27/27, unit+webui+scripts 90/90, bash -n/shellcheck 10/10, build/typecheck/lint/format Exit 0, bats 52/52, check-docs 391). Uebergabehinweise fuer TASK-65.5.1: F1 db-migrate/setup nicht idempotent (keine Migration-Tracking-Tabelle), F2 pg_hba-Mount-Pfad nicht im PGDATA (effektives hba_file pruefen/korrigieren), J-1 Socket-/Datenpfad unter tmp (107-Byte-Socket-Grenze), J-2 vollstaendiger App-Startpfad (start.ts) und echter End-to-End-Lauf.
<!-- SECTION:FINAL_SUMMARY:END -->
