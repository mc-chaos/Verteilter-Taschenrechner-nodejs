---
id: TASK-6
title: T6 — Doku-Abgleich CHANGELOG und Freigabe
status: Done
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-10 16:59'
labels: []
milestone: m-0
dependencies: []
type: docs
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Dokumentation an den implementierten Stand angleichen CHANGELOG pflegen und Version setzen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 README und docs beschreiben den tatsaechlichen Stand inklusive Betrieb und Testbefehlen
- [x] #2 CHANGELOG.md enthaelt die Eintraege aller umgesetzten Tasks
- [x] #3 package.json traegt die Version 0.1.0
- [x] #4 Alle bekannten Abweichungen sind in docs/adr dokumentiert
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-09 00:45
---
Nachtrag zur Umgebung: nvm ist auf dem Host installiert und Node 24 (LTS) wurde bereitgestellt. Damit ist die Abweichung aus ADR-001 kleiner geworden: Das Projekt bleibt mit engines >=22.23.1 <25 auf Node 22 lauffaehig, weil nicht-interaktive Agenten-Shells das System-Node verwenden, kann aber zusaetzlich unter Node 24 verifiziert werden. In TASK-6 ist ADR-001 entsprechend zu aktualisieren: Node 24 ist verfuegbar, die Aussage 'kein Node 24 auf dem Host' ist nicht mehr zutreffend. Zusaetzlich ist mindestens ein Testlauf unter Node 24 nachzuweisen.
---

author: validator
created: 2026-12-10 16:59
---
Test-Gate grün auf Branch M1/task-6-doku-abgleich: Version 0.1.0 in allen drei Manifesten (4853501). Testlauf unter Node v24.23.0 mit Exit 0 und 207 Tests nachgewiesen — der Nachweis steht in ADR-001. README und docs beschreiben den tatsächlichen Stand inklusive Betrieb und Testbefehlen (fdca821 und der Nachtrag nach TASK-7). CHANGELOG.md enthält die Einträge aller umgesetzten Tasks einschließlich TASK-7 (584d172 und der Nachtrag). Vier neue ADRs dokumentieren die bekannten Abweichungen: ADR-008 Rollenquelle des Hooks, ADR-009 Grenze der Merge-Plausibilisierung, ADR-010 WebUI-Tests ohne DOM-Testumgebung, ADR-011 verbliebene Fremdplan-Verweise.
---
<!-- COMMENTS:END -->
