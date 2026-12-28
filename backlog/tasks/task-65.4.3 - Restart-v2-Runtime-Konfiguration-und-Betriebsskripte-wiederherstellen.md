---
id: TASK-65.4.3
title: 'Restart v2: Runtime-Konfiguration und Betriebsskripte wiederherstellen'
status: To Do
assignee:
  - warden
created_date: '2026-12-28T20:00:33Z'
updated_date: '2026-12-28T22:15:32Z'
field_updated_at:
  content: '2026-12-28T22:15:32.609Z'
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Legt config/ (DB-Migrationen, Mosquitto, pg_hba), die App-Betriebsskripte (lib.sh, setup.sh, run.sh, db-migrate.sh, seed-users.sh, seed-robot-users.sh, run-robot.sh, smoke-runtime.sh, gen-jwt-keys.sh, gen-tls-cert.sh), die Beispiel-Umgebungsdatei und doctor.sh-Anpassungen fuer den neuen Stack an.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 config/ enthaelt Migrationen nach docs/specs/database.md sowie Mosquitto-/pg_hba-Konfiguration nach ADR-002
- [ ] #2 setup.sh, run.sh, db-migrate.sh, Seed- und Zertifikatsskripte starten den Vier-Prozess-Stack gemaess README; smoke-runtime.sh prueft ihn
- [ ] #3 Beispiel-Umgebungsdatei und doctor.sh sind konsistent; keine Secrets im Repo
- [ ] #4 Betriebs-/Hook-Tests und Skript-Lints sind gruen
<!-- AC:END -->
