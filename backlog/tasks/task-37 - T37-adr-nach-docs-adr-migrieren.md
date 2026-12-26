---
id: TASK-37
title: T37 - adr nach docs/adr migrieren
status: Done
assignee: []
created_date: '2026-12-18T22:28:00Z'
updated_date: '2026-12-26T01:52:51Z'
field_updated_at:
  status: '2026-12-26T01:52:51.560Z'
  content: '2026-12-26T01:52:51.560Z'
labels: []
dependencies: []
ordinal: 37000
workflow_history:
  - at: '2026-12-26T01:52:51Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Die beiden Dateien aus adr/ in docs/adr/ überführen, Duplikate zusammenführen, Index ergänzen und adr/ danach löschen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Alle Inhalte aus adr/ sind unter docs/adr/ erhalten.
- [x] #2 adr/ existiert nicht mehr.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: backlog
created: 2026-12-26T01:52:51Z

---

adr/ existiert nicht (mehr) und war nie git-getrackt; die Inhalte liegen als docs/adr/ADR-013-jwt-authentication.md und docs/adr/ADR-014-auth-design.md vor (Migrationshinweise in beiden Dateien). Keine Altdateien mehr im Repo.

---
<!-- COMMENTS:END -->
