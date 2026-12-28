---
id: TASK-65.3.1
title: 'Restart v2: Frontend- und WebUI-Tests (RED) schreiben'
status: Done
assignee:
  - prover
created_date: '2026-12-28T20:00:06Z'
updated_date: '2026-12-28T22:51:24Z'
field_updated_at:
  status: '2026-12-28T22:51:24.831Z'
  content: '2026-12-28T22:51:24.831Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.1.2
references:
  - docs/specs/rest.yaml
  - docs/specs/mqtt.md
  - docs/specs/result.schema.json
  - docs/requirements/REQUIREMENTS.md
  - docs/adr/ADR-007-webui-doma-ids-und-texte.md
parent_task_id: TASK-65.3
type: task
ordinal: 83000
workflow_history:
  - at: '2026-12-28T20:00:07Z'
    status: To Do
  - at: '2026-12-28T22:32:33Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T22:51:24Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Schreibt die Frontend-/WebUI-Tests vor der Implementierung: REST-Vertrag, asynchrones Ergebnis-Polling mit Timeout, MQTT-Dedup, DOM-IDs/texte, History-Scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Tests decken REST-Vertrag, Polling/Timeout, MQTT-Empfang/Dedup und History ab
- [x] #2 WebUI-IDs und Texte werden byte-genau gegen die Spezifikation geprueft
- [x] #3 Tests laufen rot gegen den leeren Stand (RED-Beleg im Task)
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:32:33Z

---

Start: Frontend-/WebUI-Tests RED (REST-Vertrag, Polling/Timeout, MQTT-Dedup, WebUI-IDs/Texte nach ADR-007, History-Scope) auf Basis der Vertragstests aus TASK-65.1.2 (Rolle prover).

---

author: validator
created: 2026-12-28T22:45:02Z

---

Gate: Test — PASS. Beleg: Commit b5a4cd5 (PR #34) 8 Dateien nur tests/** (A helpers/webui.ts, webui/polling|validation|history.test.ts, contract/rest-webui.test.ts; M contract/mqtt-subscribe.test.ts, rest-history.test.ts, helpers/README.md); Trailer Role: prover, Task: TASK-65.3.1; prettier-clean. RED-Beleg npm test Exit 1: 19 failed/1 passed Dateien, 104 failed/43 passed/86 skipped/10 todo (243), 0 AssertionError, Ursachen nur ENOENT src/frontend/public/app.js (18x) und Cannot find module der Zukunftsmodule; neue WebUI-Tests sichtbar (polling 11, validation 18, history 5, rest-webui 11, rest-history 9, mqtt-subscribe 5). Weitere Checks Exit 0: merge-task 9/9, lint, typecheck, format:check, prettier-check 8 Dateien, bats 52/52, check-docs 391 Links. Stichproben: ADR-007 8 IDs inkl. project-name=nodejs, Texte U+2026/U+2014, Validierungstexte, ASCII-Operatoren; rest.yaml Polling t0/10s/500ms/19 Polls/Abort/502 ohne Acceptance/seq groesser baselineSeq/fremde requestId/400 kein Polling/beforeSeq; mqtt Dedup; ADR-010 Node-VM mit DOM-Double ohne jsdom/neue Deps. Keine leeren Assertions, keine .skip/.only (10 it.todo Auth).

---

author: judge
created: 2026-12-28T22:48:12Z

---

Gate: Judge — PASS. AC1 erfuellt (REST-Vertrag rest-webui.test.ts + rest-history.test.ts; Polling/Timeout polling.test.ts t0=POST-Dispatch, absolute 10s-Frist, 500ms-Raster, 19 Polls, Abort, 502 ohne Acceptance, fremde requestId, seq==baselineSeq; MQTT-Dedup mqtt-subscribe.test.ts seq<=lastSeq verworfen; Verlaufs-Tests history.test.ts inkl. 503 unveraendert). AC2 erfuellt (8 IDs inkl. project-name=nodejs byte-genau, U+2026/U+2014, Validierungstexte, ASCII-Operatoren + - * / ohne Typografie-Zeichen). AC3 erfuellt (npm test Exit 1: 19 failed/1 passed Dateien, 104 failed/43 passed/86 skipped/10 todo, 0 AssertionError, nur ENOENT app.js + Cannot find module; Node-VM mit DOM-Double ADR-010, kein jsdom/neue Deps; merge-task 9/9, lint/typecheck/format/bats 52/52/check-docs 391 gruen; keine .skip/.only, 10 it.todo vorbestehend Auth TASK-65.4.2). Keine Auflagen. Merge-Empfehlung: PASS.

---

author: paladin
created: 2026-12-28T22:50:08Z

---

Gate: Devil+Review (paladin) — PASS. Diff 69863cc..b5a4cd5 (8 Dateien tests/**) gegen rest.yaml, mqtt.md, result.schema.json, ADR-007/010/003, REQUIREMENTS, testing.md geprueft: keine Spezifikationswidersprueche; Polling/Gate/requestId/seq-baseline/MQTT-Dedup/History-DB-only echt geprueft; WebUI-IDs/Texte/Operatoren byte-genau; D1 beforeSeq=-1 not_integer sanktionierte Lesart. RED ehrlich (nur ENOENT app.js/Cannot find module, 0 AssertionError); keine leeren/tautologischen Asserts, kein skip/only (10 it.todo vorbestehend); Scope sauber, keine Secrets, keine neuen Deps. Folgeauflagen fuer GREEN (nicht blockierend): F1 createFrontendApp muss HTTP-Testmodus (listen 0) sauber von Produktion-HTTPS/8150 trennen; F2 app.js exakt nach dokumentiertem VM-Vertrag (Plain-Script, kein DOMContentLoaded, eingeschraenkte Globals); F3 D1 beforeSeq=-1 vor GREEN klaeren (bereits in TASK-65.3.2 notiert). Merge freigegeben.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Frontend-/WebUI-Tests RED erstellt und gemergt. Commit b5a4cd5 (8 Dateien nur tests/**: helpers/webui.ts, webui/{polling,validation,history}.test.ts, contract/rest-webui.test.ts; geaendert contract/mqtt-subscribe.test.ts, rest-history.test.ts, helpers/README.md), PR #34, Merge-Commit 8a07a14, main synchron 0\t0. RED-Beleg: npm test Exit 1, 19 failed/1 passed Dateien, 104 failed/43 passed/86 skipped/10 todo, 0 AssertionError, nur ENOENT src/frontend/public/app.js und Cannot find module der Zukunftsmodule. Weitere Checks gruen: merge-task 9/9, lint, typecheck, format:check, prettier, bats 52/52, check-docs 391 Links. Gates PASS: Test (validator), Judge, Devil+Review (paladin). Folgeauflagen fuer GREEN in TASK-65.3.2: F1 HTTP-Testmodus vs. Produktion-HTTPS/8150 in createFrontendApp trennen; F2 app.js exakt nach VM-Vertrag (Plain-Script, kein DOMContentLoaded, eingeschraenkte Globals); F3 D1 beforeSeq=-1 not_integer vor GREEN klaeren.
<!-- SECTION:FINAL_SUMMARY:END -->
