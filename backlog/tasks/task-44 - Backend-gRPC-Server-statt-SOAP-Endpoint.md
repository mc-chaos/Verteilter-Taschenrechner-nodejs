---
id: TASK-44
title: 'Backend: gRPC-Server statt SOAP-Endpoint'
status: Done
assignee: []
created_date: '2026-12-21 21:44'
updated_date: '2026-12-21 23:36'
labels: []
milestone: m-1
dependencies: []
type: feature
ordinal: 44000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aufgabe M2: SOAP-Endpoint entfernt; gRPC-Server auf Port 8151 mit denselben Operationen; DB-Write und MQTT-Publish unverändert; Tests grün.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 SOAP-Endpoint entfernt
- [x] #2 gRPC-Server auf Port 8151 mit denselben Operationen
- [x] #3 DB-Write und MQTT-Publish unverändert
- [x] #4 Tests grün
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: backlog
created: 2026-12-21 23:36
---
M2 abgeschlossen. Merge c73e060 (Backend gRPC-Server). Hinweis: AC #1 "SOAP-Endpoint entfernt" wurde erst in TASK-46 erfüllt (bewusste Reihenfolge).
---
<!-- COMMENTS:END -->
