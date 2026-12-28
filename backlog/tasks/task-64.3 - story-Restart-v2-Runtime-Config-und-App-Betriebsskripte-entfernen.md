---
id: TASK-64.3
title: '[story] Restart v2: Runtime-Config und App-Betriebsskripte entfernen'
status: Done
assignee:
  - warden
created_date: '2026-12-28T19:59:12Z'
updated_date: '2026-12-28T21:25:37Z'
field_updated_at:
  status: '2026-12-28T21:25:37.477Z'
  content: '2026-12-28T21:25:37.477Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/security.md
  - docs/quality.md
  - docs/adr/ADR-002-podman-rootless.md
parent_task_id: TASK-64
type: task
ordinal: 71000
workflow_history:
  - at: '2026-12-28T19:59:12Z'
    status: To Do
  - at: '2026-12-28T21:25:37Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Entfernt App-Runtime-Konfiguration (Migrationen, Mosquitto, pg_hba), App-Betriebsskripte und die app-nahe Beispiel-Umgebungsdatei; Prozess-Skripte und doctor.sh werden angepasst.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 config/ (5 Dateien) und die 10 App-Betriebsskripte sind geloescht
- [x] #2 9 Prozess-/Pipeline-Skripte bleiben erhalten; doctor.sh prueft keine entfernten App-Artefakte mehr
- [x] #3 Die app-nahe Beispiel-Umgebungsdatei ist entfernt oder auf reine Prozess-Variablen reduziert
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T21:25:37Z

---

Story abgeschlossen: Task TASK-64.3.1 Done (PR #24, 66935a1).

---
<!-- COMMENTS:END -->
