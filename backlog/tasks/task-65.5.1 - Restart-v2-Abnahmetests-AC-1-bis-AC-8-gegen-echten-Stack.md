---
id: TASK-65.5.1
title: 'Restart v2: Abnahmetests AC-1 bis AC-8 gegen echten Stack'
status: To Do
assignee:
  - prover
created_date: '2026-12-28T20:00:43Z'
updated_date: '2026-12-28T22:13:10Z'
field_updated_at:
  content: '2026-12-28T22:13:10.312Z'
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
<!-- COMMENTS:END -->
