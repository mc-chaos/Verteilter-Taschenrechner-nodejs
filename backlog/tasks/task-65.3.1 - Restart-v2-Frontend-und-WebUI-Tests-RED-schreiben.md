---
id: TASK-65.3.1
title: 'Restart v2: Frontend- und WebUI-Tests (RED) schreiben'
status: In Progress
assignee:
  - prover
created_date: '2026-12-28T20:00:06Z'
updated_date: '2026-12-28T22:32:33Z'
field_updated_at:
  content: '2026-12-28T22:32:33.474Z'
  status: '2026-12-28T22:32:33.474Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.1.2
references:
  - docs/specs/rest.yaml
  - docs/specs/mqtt.md
  - docs/specs/result.schema.json
  - docs/requirements/REQUIREMENTS.md
  - docs/adr/ADR-007-webui-doma-ids-und-texte.md
parent_task_id: TASK-65.3
type: task
ordinal: 83000
workflow_history:
  - at: '2026-12-28T20:00:07Z'
    status: To Do
  - at: '2026-12-28T22:32:33Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Schreibt die Frontend-/WebUI-Tests vor der Implementierung: REST-Vertrag, asynchrones Ergebnis-Polling mit Timeout, MQTT-Dedup, DOM-IDs/texte, History-Scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Tests decken REST-Vertrag, Polling/Timeout, MQTT-Empfang/Dedup und History ab
- [ ] #2 WebUI-IDs und Texte werden byte-genau gegen die Spezifikation geprueft
- [ ] #3 Tests laufen rot gegen den leeren Stand (RED-Beleg im Task)
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:32:33Z

---

Start: Frontend-/WebUI-Tests RED (REST-Vertrag, Polling/Timeout, MQTT-Dedup, WebUI-IDs/Texte nach ADR-007, History-Scope) auf Basis der Vertragstests aus TASK-65.1.2 (Rolle prover).

---
<!-- COMMENTS:END -->
