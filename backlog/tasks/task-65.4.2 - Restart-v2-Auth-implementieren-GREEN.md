---
id: TASK-65.4.2
title: 'Restart v2: Auth implementieren (GREEN)'
status: To Do
assignee:
  - smith
created_date: '2026-12-28T20:00:27Z'
updated_date: '2026-12-28T22:15:52Z'
field_updated_at:
  content: '2026-12-28T22:15:52.125Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.4.1
  - TASK-65.2.2
  - TASK-65.3.2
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
ordinal: 87000
workflow_history:
  - at: '2026-12-28T20:00:27Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implementiert die Authentifizierung in Frontend/Backend: Login/Logout/Session mit CSRF, JWT-Pruefung, scrypt-Passwoerter, Rate-Limit, Per-User-History, HTTPS/Port 8150.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Alle Auth- und Betriebstests sind gruen (GREEN-Beleg im Task)
- [ ] #2 Auth-Pflicht ist erzwungen; Login/Logout/Session/CSRF, JWT, scrypt, Rate-Limit und Per-User-History entsprechen docs/auth.md und ADR-014/ADR-018/ADR-017
- [ ] #3 WebUI und REST laufen ueber HTTPS auf Port 8150; HTTP wird nicht akzeptiert/umgeleitet gemaess ADR-018
- [ ] #4 Lint, Typecheck und Build sind gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:13:10Z

---

Hinweis aus TASK-65.1.2: 10 Auth-Vertragsfaelle liegen in tests/contract/rest-auth.test.ts als it.todo (Login/Logout/Session-Cookies, CSRF, 401/403/429, JWKS, Discovery) — vor GREEN in echte Tests/Implementierung ueberfuehren. Erweiterte FrontendDeps.authMode/HistoryReaderOptions sind in tests/helpers/contracts.ts typisiert.

---
<!-- COMMENTS:END -->
