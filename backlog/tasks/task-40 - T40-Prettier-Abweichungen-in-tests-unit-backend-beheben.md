---
id: TASK-40
title: T40 - Prettier-Abweichungen in tests/unit/backend beheben
status: Done
assignee: []
created_date: '2026-12-19 09:35'
updated_date: '2026-12-19 09:39'
labels: []
dependencies: []
ordinal: 40000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Acht Dateien unter tests/unit/backend verletzen die Prettier-Formatierung. Reine Formatkorrektur ohne Verhaltensaenderung.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 prettier --check tests/unit/backend meldet keine Abweichung mehr.
- [x] #2 Die Vitest-Suite des Verzeichnisses bleibt gruen.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-19 09:39
---
Fokussiertes Gate PASS auf 05de537: prettier --check tests Exit 0; 111/111 Backend-Tests; tsc und eslint Exit 0; Diff nur 8 Testdateien.
---

author: orchestrator
created: 2026-12-19 09:39
---
Formatkorrektur ist reine Formatierung; Merge via PR auf origin/main.
---
<!-- COMMENTS:END -->
