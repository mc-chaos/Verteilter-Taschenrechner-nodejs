---
id: TASK-65.5.1
title: 'Restart v2: Abnahmetests AC-1 bis AC-8 gegen echten Stack'
status: To Do
assignee:
  - prover
created_date: '2026-12-28T20:00:43Z'
updated_date: '2026-12-29T00:46:14Z'
field_updated_at:
  content: '2026-12-29T00:46:14.694Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.4.2
  - TASK-65.4.3
references:
  - docs/requirements/REQUIREMENTS.md
  - docs/abnahme.md
  - docs/testing.md
parent_task_id: TASK-65.5
type: task
ordinal: 90000
workflow_history:
  - at: '2026-12-28T20:00:44Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Fuehrt die Abnahmetests AC-1..AC-8 aus docs/requirements/REQUIREMENTS.md gegen den echten Vier-Deployable-Stack (Frontend, Backend, PostgreSQL, Mosquitto) aus und dokumentiert sie als Nachweis.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Abnahmetests fuer AC-1..AC-8 laufen gegen den echten Stack gruen
- [ ] #2 Ergebnisweg ist belegt: REST -> gRPC -> DB -> MQTT -> Frontend -> Polling (kein synchroner Ergebnisweg)
- [ ] #3 Nachweis liegt unter docs/nachweise/<task-id>.md und ist im Task verlinkt
- [ ] #4 Testbefehle und Reproduktion sind in docs/testing.md beschrieben
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:13:10Z

---

Hinweis aus TASK-65.1.2: Vertragstests nutzen Fake-Infrastruktur; echte Stack-Tests muessen retain=false, QoS1-Dedup ueber echten Broker, DB-Persistenz ueber Neustart, Socket-Trust ohne Passwort und Per-User-Maske gegen echtes PostgreSQL pruefen. Zusaetzlich NFR-06 localhost-only pruefen; stale src/**/dist-Artefakte vor Abnahme aufraeumen.

---

created: 2026-12-29T00:46:14Z

---

Uebernahme der Gate-Auflagen aus TASK-65.4.2/65.4.3/65.4.5/65.4.6 (alle implementierten Tasks gemergt): (1) J-TASK-65.4.2-2: betrieblicher Nachweis HTTPS auf Port 8150 und Runtime-Wiring (AUTH_MODE-Default session, TLS-Zertifikat-/Schluesselpfade, JWT-Signatur-/Public-Key-Pfade) durch echten Stack-Start. (2) J-TASK-65.4.3-1: Socket-/Datenpfad unter tmp/RUNTIME_DIR beachten (PostgreSQL-Unix-Socket-Pfadlaenge begrenzen, ADR-002). (3) J-TASK-65.4.3-2: vollstaendiger App-Startpfad (src/frontend/src/start.ts und src/backend/src/start.ts, von run.sh referenziert) existiert noch nicht und muss fuer den echten Stack-Start geschaffen/verdrahtet werden. (4) Paladin-Hinweis F1 TASK-65.4.3: db-migrate.sh/setup.sh nicht idempotent (CREATE TABLE ohne IF NOT EXISTS bzw. keine Migration-Tracking-Tabelle) — beim Stack-Start/Wiederholung pruefen und ggf. haerten. (5) Paladin-Hinweis F2 TASK-65.4.3: run.sh mountet pg_hba.conf auf /etc/postgresql/pg_hba.conf statt in PGDATA; effektives hba_file (podman exec psql show hba_file bzw. pg_hba_file_rules) verifizieren oder Mount-Pfad korrigieren. (6) Paladin-Hinweise TASK-65.4.2 nicht blockierend: F1 Username-Timing-Enumeration (optional Dummy-scrypt), F2 resultOwners-Map-Wachstum, F3 Discovery-jwks_uri Host-Header. (7) Hinweis TASK-65.4.5: check-ignore-Test prueft zwei Pfade in einem Aufruf (Exit 0 = mindestens einer ignoriert) — optional pro Pfad haerten. (8) Echte Stack-Tests gemaess TASK-65.1.2: retain=false, QoS1-Dedup ueber echten Broker, DB-Persistenz ueber Neustart, Socket-Trust ohne Passwort, Per-User-Maske gegen echtes PostgreSQL, NFR-06 localhost-only, stale dist-Artefakte vor Abnahme pruefen.

---
<!-- COMMENTS:END -->
