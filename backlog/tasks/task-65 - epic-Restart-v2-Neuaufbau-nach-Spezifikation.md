---
id: TASK-65
title: '[epic] Restart v2: Neuaufbau nach Spezifikation'
status: To Do
assignee:
  - orchestrator
created_date: '2026-12-28T19:59:30Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/requirements/REQUIREMENTS.md
  - docs/SPECS.md
  - docs/specs/rest.yaml
  - docs/specs/calculator.proto
  - docs/specs/mqtt.md
  - docs/specs/database.md
  - docs/specs/result.schema.json
type: task
ordinal: 75000
workflow_history:
  - at: '2026-12-28T19:59:31Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Baut den Taschenrechner auf Basis der vorhandenen Dokumentation (REQUIREMENTS FR-01..FR-16, AC-1..AC-8, docs/specs, ADRs) nach dem Ablauf Spec -> Vertrag -> Test (RED) -> Implementierung (GREEN) neu auf.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Toolchain, Workspaces, Backend, Frontend/WebUI, Auth/TLS und Betrieb sind vertragsgetreu implementiert
- [ ] #2 Alle Abnahmetests AC-1..AC-8 laufen gegen den echten Vier-Deployable-Stack gruen und sind unter docs/nachweise/<task-id>.md belegt
- [ ] #3 Doku, README, CHANGELOG und ADR-Status sind aktuell; Meilenstein-Abschluss ist belegt
<!-- AC:END -->
