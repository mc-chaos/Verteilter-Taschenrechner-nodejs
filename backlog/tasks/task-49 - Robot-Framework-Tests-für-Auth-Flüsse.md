---
id: TASK-49
title: Robot-Framework-Tests für Auth-Flüsse
status: Done
assignee: []
created_date: '2026-12-21T21:45:00Z'
updated_date: '2026-12-26T03:12:54Z'
field_updated_at:
  status: '2026-12-26T03:12:54.224Z'
  content: '2026-12-26T03:12:54.224Z'
labels: []
milestone: m-2
dependencies: []
type: task
ordinal: 49000
workflow_history:
  - at: '2026-12-26T03:12:54Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aufgabe M3: Robot-Suite unter tests/robot/; läuft lokal; Nachweis im Task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Robot-Suite unter tests/robot/ für a) Login, b) Sperre ohne Anmeldung, c) Logout, d) Userwechsel nach Logout, e) getrennte History
- [x] #2 läuft lokal
- [x] #3 Nachweis im Task
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: fast-generic
created: 2026-12-26T03:12:54Z

---

Robot-Suite 5/5 PASS via bash scripts/run-robot.sh Exit 0 (Logs /tmp/opencode/task49-robot3.log, /tmp/opencode/task49-robot-worktree.log); grpc-auth Unit 15/15; volle Suite 479 passed Exit 0; Fixes: gRPC-Metadaten-Auth in grpc-server/bootstrap, MQTT-Payload ohne userId; Secret-Scan-Fehlalarme in Testnamen/Skripten beseitigt

---
<!-- COMMENTS:END -->
