---
id: TASK-3
title: T3 — Betrieb fuer DB MQ und Skripte
status: To Do
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 00:34'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
PostgreSQL und Mosquitto als rootless Podman bereitstellen sowie Migrationen und Betriebsskripte anlegen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 config/migrations/V001__initial_schema.sql legt die Tabelle calculation exakt nach Spezifikation an
- [ ] #2 config/mosquitto.conf laesst nur 127.0.0.1:1883 zu mit allow_anonymous und ohne Persistenz
- [ ] #3 Skripte fuer setup run db-migrate und doctor existieren und sind ausfuehrbar
- [ ] #4 PostgreSQL ist nur ueber den Unix-Socket mit Trust-Auth erreichbar und verweigert TCP sowie Passwoerter
- [ ] #5 scripts/doctor.sh laeuft im Auslieferungszustand gruen
- [ ] #6 Ein Smoke-Test beweist dass ein Host-Node-22-Prozess den Container-PostgreSQL-Socket mit Trust-Auth erreicht und ein MQTT-Roundtrip funktioniert
- [ ] #7 Container-Images sind per Digest gepinnt und lokal vorgehalten
<!-- AC:END -->
