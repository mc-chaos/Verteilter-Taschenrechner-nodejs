---
id: TASK-56
title: 'OMO-Plugin 3.0.11: Permission-Blöcke in natives opencode.jsonc migrieren'
status: Done
assignee: []
created_date: '2026-12-27T11:26:42Z'
updated_date: '2026-12-27T11:58:20Z'
field_updated_at:
  status: '2026-12-27T11:58:20.518Z'
  content: '2026-12-27T11:58:20.518Z'
labels: []
dependencies: []
type: task
ordinal: 56000
workflow_history:
  - at: '2026-12-27T11:26:43Z'
    status: To Do
  - at: '2026-12-27T11:58:20Z'
    from: To Do
    status: Done
    checked: {ac: [1, 2, 3, 4, 5, 6]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Agent-Bus-Auftrag 2026-12-27 (Freigabe Mensch): oh-my-opencode-slim 3.0.11 lehnt pro-Agent-Permissions in .opencode/oh-my-opencode-slim.json ab. Die fuenf Agenten mit permission-Block (judge, orchestrator, smith, prover, warden) werden 1:1 in natives opencode.jsonc agents.<id>.permissions migriert (Liste aus {action, resource, effect} aus der Baseline von opencode debug agents unter Plugin 3.0.9); das alte agent.orchestrator.permission-Objekt wird entfernt; in .opencode/oh-my-opencode-slim.json wird bei diesen Agenten nur der Schluessel permission entfernt. Keine Ausweitung, keine Lockerung, keine sonstigen Permission-Aenderungen.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Baseline der effektiven permissions-Arrays fuer judge, orchestrator, smith, prover, warden vor der Aenderung mit opencode debug agents gesichert
- [x] #2 opencode.jsonc enthaelt fuer diese fuenf Agenten agents.<id>.permissions exakt als gesichertes Array (Reihenfolge unveraendert); altes agent-Objekt entfernt
- [x] #3 .opencode/oh-my-opencode-slim.json: bei diesen fuenf Agenten nur der Schluessel permission entfernt, alle anderen Felder unveraendert
- [x] #4 Regel-/Doku-/Hook-/Test-Referenzen auf die alte Permission-Struktur angepasst (soweit vorhanden); inhaltliche Schreibhoheit unveraendert
- [x] #5 Nach der Aenderung ergibt opencode debug agents (Plugin 3.0.9) fuer alle fuenf Agenten ein identisches effektives permissions-Array wie die Baseline; JSONC/JSON gueltig, eigene Gates gruen
- [x] #6 Worktree/Branch aufgeraeumt, main sauber, Rueckmeldung an opencode-slim-test gesendet
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: fast-generic
created: 2026-12-27T11:58:20Z

---

Beleg: Baseline opencode debug agents (opencode v2.6.7, Plugin 3.0.9) in tmp/task-56-baseline/permissions-before.json gesichert (judge 62, orchestrator 127, smith 146, prover 94, warden 170); 1:1 nach opencode.jsonc agents.<id>.permissions migriert, altes agent-Objekt entfernt; .opencode/oh-my-opencode-slim.json nur permission-Schluessel entfernt; Workroot-Pruefskript omo-perm-check.py im isolierten --standalone-Lauf: alle 5 OK (Block=True, Entscheidungs-Diffs=0, Exit 0); JSON gueltig; volle Suite 479 passed Exit 0 (Log tmp/task-56-baseline/vitest.log); keine Hooks/Tests referenzierten alte Struktur; docs/lsp.md + CHANGELOG ergaenzt.

---
<!-- COMMENTS:END -->
