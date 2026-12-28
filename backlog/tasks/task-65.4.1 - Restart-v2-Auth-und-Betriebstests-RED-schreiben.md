---
id: TASK-65.4.1
title: 'Restart v2: Auth- und Betriebstests (RED) schreiben'
status: To Do
assignee:
  - prover
created_date: '2026-12-28T20:00:23Z'
updated_date: '2026-12-28T22:15:27Z'
field_updated_at:
  content: '2026-12-28T22:15:27.305Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.2.1
  - TASK-65.3.1
references:
  - docs/auth.md
  - docs/security.md
  - docs/requirements/REQUIREMENTS.md
  - docs/adr/ADR-014-auth-design.md
  - docs/adr/ADR-016-webui-port-8150.md
  - docs/adr/ADR-018-https-tls-webui.md
  - docs/adr/ADR-017-auth-verpflichtend.md
parent_task_id: TASK-65.4
type: task
ordinal: 86000
workflow_history:
  - at: '2026-12-28T20:00:23Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Schreibt die Auth- und Betriebstests vor der Implementierung: Login/Logout/Session, CSRF, JWT-Pruefung, scrypt, Rate-Limit, Per-User-History, HTTPS/Port 8150, HKDF/Key-Erzeugung und Stack-Start.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Tests decken Auth-Pflicht, Session/CSRF, JWT/scrypt, Rate-Limit, Per-User-History und HTTPS/8150 ab
- [ ] #2 Tests decken Stack-Start/Betrieb ab (Dienstarten, Ports, Seed-Nutzer)
- [ ] #3 Tests laufen rot gegen den leeren Stand (RED-Beleg im Task)
<!-- AC:END -->
