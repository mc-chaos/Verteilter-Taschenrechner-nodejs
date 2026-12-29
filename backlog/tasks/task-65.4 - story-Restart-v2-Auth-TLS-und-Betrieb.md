---
id: TASK-65.4
title: '[story] Restart v2: Auth, TLS und Betrieb'
status: Done
assignee:
  - smith
created_date: '2026-12-28T20:00:18Z'
updated_date: '2026-12-29T00:48:01Z'
field_updated_at:
  content: '2026-12-29T00:48:01.535Z'
  status: '2026-12-29T00:48:01.535Z'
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
  - at: '2026-12-29T00:48:01Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ergaenzt Authentifizierung (Login/Logout, Session, CSRF, JWT, scrypt, Rate-Limit, Per-User-History), TLS und die Runtime-Konfiguration/Betriebsskripte fuer den echten Stack.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Auth-/Betriebstests sind zuerst rot (RED) und nach Implementierung gruen (GREEN)
- [x] #2 HTTPS/Port 8150, JWT/scrypt und Rate-Limit entsprechen ADR-014/ADR-016/ADR-018/ADR-017
- [x] #3 Setup, Migrationen, Mosquitto-/PostgreSQL-Konfiguration und Start-Skripte starten den Vier-Prozess-Stack
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Story Auth, TLS und Betrieb abgeschlossen. RED 65.4.1 (PR #41, ee99c96), GREEN Auth 65.4.2 (PR #43, d917385), Runtime-Konfiguration/Betriebsskripte 65.4.3 (PR #44, 3bdb581), Testfixes 65.4.4 (PR #42, 8fcfac3), 65.4.5 (PR #46, d7f1b36), 65.4.6 (PR #45, 4c92a99). main d7f1b36 synchron 0/0, alle Worktrees/Branches aufgeraeumt. Stand main: npm test 26 Dateien 330/330, typecheck/lint/format/build Exit 0, bats 52/52, check-docs 391. Betrieblicher End-to-End-Nachweis (HTTPS 8150, Runtime-Wiring, start.ts, Stack-Start, Socket-Laenge, Migration-Idempotenz, pg_hba-Mount) uebergeben an TASK-65.5.1.
<!-- SECTION:FINAL_SUMMARY:END -->
