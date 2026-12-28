---
id: TASK-64.3.1
title: 'Restart v2: Runtime-Config und App-Betriebsskripte entfernen'
status: To Do
assignee:
  - warden
created_date: '2026-12-28T19:59:16Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Loescht config/migrations (V001, V002), mosquitto.conf, mosquitto-container.conf, pg_hba.conf sowie lib.sh, setup.sh, run.sh, db-migrate.sh, seed-users.sh, seed-robot-users.sh, run-robot.sh, smoke-runtime.sh, gen-jwt-keys.sh, gen-tls-cert.sh; passt doctor.sh und die app-nahe Beispiel-Umgebungsdatei an.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 config/ und die 10 App-Betriebsskripte sind aus dem Repo entfernt; 9 Prozess-Skripte sind unveraendert erhalten
- [ ] #2 doctor.sh und die Prozess-Skripte laufen weiter gruen (Exit 0 oder nur vorbestehende Warnungen getrennt ausgewiesen)
- [ ] #3 Die Beispiel-Umgebungsdatei enthaelt keine App-Variablen (AUTH_MODE, JWT, TLS, Seed) mehr
- [ ] #4 Hook-/Skript-Tests (tests/hooks, tests/scripts, autohook.bats) bleiben gruen
<!-- AC:END -->
