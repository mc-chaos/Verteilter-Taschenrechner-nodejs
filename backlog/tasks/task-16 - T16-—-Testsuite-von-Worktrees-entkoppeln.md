---
id: TASK-16
title: T16 — Testsuite von Worktrees entkoppeln
status: Done
assignee: []
created_date: '2026-12-10 14:36'
updated_date: '2026-12-10 15:57'
labels: []
dependencies: []
type: task
ordinal: 16000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
npm test sammelt im Haupt-Checkout die Testdateien aus worktrees/ mit ein, weil keine Vitest-Konfiguration worktrees/** ausschliesst. Statt 17 Testdateien und 168 Tests meldet der Lauf 63 Dateien und 632 Tests. Sobald ein Worktree absichtlich rote Tests enthaelt (TDD-Vorlauf), faellt npm test im Haupt-Checkout durch und damit jedes Gate, das dort laeuft. Der Task entkoppelt die Testsuite von den Worktrees.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 npm test im Haupt-Checkout erfasst ausschliesslich die Tests des Hauptbaums, auch wenn Worktrees mit roten Tests existieren
- [x] #2 Die Testzahlen im Haupt-Checkout entsprechen denen eines Worktrees ohne Worktree-Einsammlung
- [x] #3 lint, typecheck, build und format:check laufen weiterhin gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-10 15:57
---
Test-Gate grün auf Branch M1/task-16-testsuite-worktrees (HEAD 467b6d5): Vor der Änderung meldete npm test im Haupt-Checkout 67 Testdateien und 658 Tests mit einem Fehlschlag, weil die Worktrees eingesammelt wurden. Nach der Änderung: 17 Testdateien und 168 Tests, alle bestanden — auch mit einem absichtlich roten Worktree. lint, typecheck, build und format:check je Exit 0. Nach dem Merge in main erneut bestätigt.
---
<!-- COMMENTS:END -->
