---
id: TASK-65.4
title: '[story] Restart v2: Auth, TLS und Betrieb'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T20:00:18Z'
updated_date: '2026-12-28T22:15:48Z'
field_updated_at:
  content: '2026-12-28T22:15:48.349Z'
labels: []
milestone: m-3
dependencies: []
references:
  - docs/auth.md
  - docs/security.md
  - docs/adr/ADR-014-auth-design.md
  - docs/adr/ADR-016-webui-port-8150.md
  - docs/adr/ADR-018-https-tls-webui.md
  - docs/adr/ADR-017-auth-verpflichtend.md
  - docs/adr/ADR-002-rootless-infrastructure.md
parent_task_id: TASK-65
type: task
ordinal: 85000
workflow_history:
  - at: '2026-12-28T20:00:18Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ergaenzt Authentifizierung (Login/Logout, Session, CSRF, JWT, scrypt, Rate-Limit, Per-User-History), TLS und die Runtime-Konfiguration/Betriebsskripte fuer den echten Stack.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Auth-/Betriebstests sind zuerst rot (RED) und nach Implementierung gruen (GREEN)
- [ ] #2 HTTPS/Port 8150, JWT/scrypt und Rate-Limit entsprechen ADR-014/ADR-016/ADR-018/ADR-017
- [ ] #3 Setup, Migrationen, Mosquitto-/PostgreSQL-Konfiguration und Start-Skripte starten den Vier-Prozess-Stack
<!-- AC:END -->
