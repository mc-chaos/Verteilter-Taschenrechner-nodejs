---
id: TASK-52
title: HTTPS/TLS für die WebUI
status: Done
assignee: []
created_date: '2026-12-21T21:45:00Z'
updated_date: '2026-12-26T02:27:48Z'
field_updated_at:
  status: '2026-12-26T02:27:48.461Z'
  content: '2026-12-26T02:27:48.461Z'
labels: []
milestone: m-2
dependencies: []
type: feature
ordinal: 52000
workflow_history:
  - at: '2026-12-26T02:27:48Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Aufgabe M3: WebUI nur über HTTPS erreichbar; ADR zur Zertifikatsquelle (Dev self-signed, echte Zertifikate für Betrieb); Tests angepasst.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 WebUI nur über HTTPS erreichbar
- [x] #2 ADR zur Zertifikatsquelle (Dev self-signed, echte Zertifikate für Betrieb)
- [x] #3 Tests angepasst
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: fast-generic
created: 2026-12-26T02:27:48Z

---

Beleg: HTTPS-Stack-Tests 14/14 gruen (npx vitest run tests/acceptance/stack.test.ts), volle Suite npx vitest run --exclude "worktrees/**" Exit 0 (46 Dateien, 464 Tests passed, 1 skipped, 5 todo); ADR-018 unter docs/adr/ADR-018-https-tls-webui.md; Zertifikatsskript scripts/gen-tls-cert.sh; REST-Server auf https://localhost:8150.

---
<!-- COMMENTS:END -->
