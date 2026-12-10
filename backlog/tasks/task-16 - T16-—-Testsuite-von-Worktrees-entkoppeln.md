---
id: TASK-16
title: T16 — Testsuite von Worktrees entkoppeln
status: To Do
assignee: []
created_date: '2026-12-10 14:36'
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
- [ ] #1 npm test im Haupt-Checkout erfasst ausschliesslich die Tests des Hauptbaums, auch wenn Worktrees mit roten Tests existieren
- [ ] #2 Die Testzahlen im Haupt-Checkout entsprechen denen eines Worktrees ohne Worktree-Einsammlung
- [ ] #3 lint, typecheck, build und format:check laufen weiterhin gruen
<!-- AC:END -->
