---
id: TASK-20
title: >-
  T21 — OpenCode-Hostkonfiguration auf Live-Katalog umstellen und versioniert
  halten
status: Done
assignee: []
created_date: '2026-12-11 07:01'
updated_date: '2026-12-11 07:27'
labels: []
dependencies: []
type: task
ordinal: 20000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Die OpenCode-Konfiguration in .opencode/oh-my-opencode-slim.json enthielt zwei deprecated Modelle (opencode/flint-40b-free bei explorer und fast-generic, opencode/tinsel-alpha-free bei oracle) und nannte im Feld preset das Preset opencode-go, obwohl die Sitzung auf free lief. Die Mensch hat entschieden, die Datei versioniert zu halten und nur diese eine Datei zu committen. Warden setzt die Aenderung im Worktree um; der Rollen-Hook weist .opencode/* bereits warden zu.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 .opencode/oh-my-opencode-slim.json nennt preset free und enthaelt kein deprecated Modell mehr
- [x] #2 validate_config.py meldet fuer das Preset free 0 Fehler
- [x] #3 Der Commit enthaelt ausschliesslich .opencode/oh-my-opencode-slim.json
- [x] #4 Der Haupt-Checkout ist nach dem Merge sauber bis auf tmp/ und die untracked scripts/clean-tmp.sh
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-11 07:27
---
Test-Gate gruen: validate_config.py meldet fuer das Preset free 0 Fehler, die deprecated IDs flint-40b-free und tinsel-alpha-free sind aus der Datei verschwunden, preset steht auf free. Der Commit 9909438 enthaelt ausschliesslich .opencode/oh-my-opencode-slim.json. Die Datei im Haupt-Checkout war vor dem Merge byte-identisch zu diesem Commit (cmp_exit=0).
---
<!-- COMMENTS:END -->
