---
id: TASK-65.1.2
title: 'Restart v2: Testgeruest und Vertragstests (RED) anlegen'
status: Done
assignee:
  - prover
created_date: '2026-12-28T19:59:44Z'
updated_date: '2026-12-28T22:15:58Z'
field_updated_at:
  status: '2026-12-28T22:13:24.355Z'
  content: '2026-12-28T22:15:58.034Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.1.1
references:
  - docs/specs/rest.yaml
  - docs/specs/calculator.proto
  - docs/specs/mqtt.md
  - docs/specs/result.schema.json
  - docs/specs/database.md
  - docs/testing.md
  - docs/adr/ADR-003-centralized-tests.md
parent_task_id: TASK-65.1
type: task
ordinal: 78000
workflow_history:
  - at: '2026-12-28T19:59:44Z'
    status: To Do
  - at: '2026-12-28T21:50:21Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T22:13:24Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Legt unter tests/ das neue Testgeruest an und schreibt zuerst die Vertragstests aus docs/specs (REST, calculator.proto, MQTT, result.schema.json, DB-Schema) sowie die Basis-Testkonfiguration; die Tests sind vor der Implementierung rot.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 tests/ enthaelt neue Teststruktur nach ADR-003/docs/testing.md und laeuft ueber npm test
- [x] #2 Vertragstests decken docs/specs/rest.yaml, calculator.proto, mqtt.md, result.schema.json und database.md ab
- [x] #3 Die neuen Tests schlagen vor der Implementierung fehl (RED-Beleg im Task dokumentiert)
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T21:50:21Z

---

Start: Testgeruest und Vertragstests (RED) nach docs/specs und ADR-003/docs/testing.md anlegen (Rolle prover).

---

author: validator
created: 2026-12-28T22:07:27Z

---

Gate: Test — PASS. Beleg: Commit bf83ed2 (PR #30) 18 Dateien nur tests/** (12 Vertragstests tests/contract/, 6 Helper/README tests/helpers/); keine Produktlogik; Trailer Role: prover, Task: TASK-65.1.2. RED-Beleg npm test Exit 1: 59 failed/43 passed/30 skipped/10 todo, alle Fehlschlaege ausschliesslich Cannot find module der 8 Zukunftsmodule (backend service/grpc-server/mqtt-publish/db; frontend app/result-store/mqtt-subscribe/history); 9 merge-task-Tests gruen. Weitere Checks Exit 0: npx vitest merge-task 9/9, lint, typecheck, format:check, bats 52/52, check-docs --strict 391 Links. Abdeckung rest.yaml/proto/mqtt/result.schema/database stichprobenartig ohne Widerspruch; Auth-Session-Faelle als 10 it.todo fuer TASK-65.4.2. Hinweise nicht blockierend: format:check prueft tests/ nicht (Skriptdefinition); database-write pinnt provisorischen Tabellennamen calculation; rest-history erwartet fuer beforeSeq=-1 reason not_integer (Auslegungsspielraum zu out_of_range).

---

author: judge
created: 2026-12-28T22:10:52Z

---

Gate: Judge — PASS. AC1-AC3 erfuellt: 18 neue Dateien nur tests/** (12 Vertragstests + Helper/README), ADR-003/docs/testing.md-konform, Vitest ohne Globals, npm test entdeckt sie; alle fuenf Vertraege mit echten Assertions abgedeckt (REST 4 Dateien, Proto-Pins+Client/Server, MQTT publish/subscribe/store, Schema-Pins+Gegenproben+Validierer liest normative Datei, DB write/read); RED-Beleg: npm test 12 failed/1 passed Dateien, 59 failed/43 passed/30 skipped/10 todo, alle Fehlschlaege nur Cannot find module der 8 Zukunftsmodule, 9 merge-task-Tests gruen, lint/typecheck/format/bats 52/check-docs Exit 0. Hinweise nicht blockierend: format:check erfasst tests/ nicht (package.json, Folge-Task); beforeSeq=-1 reason not_integer ist vertragsgemaess (rest.yaml:306/313); Tabellenname calculation gemaess database.md:66; 10 Auth-todos TASK-65.4.1/65.4.2 zugeordnet. Keine Auflagen, Merge-Empfehlung: merge.

---

author: paladin
created: 2026-12-28T22:12:51Z

---

Gate: Devil+Review (Paladin) — PASS. RED ehrlich (nur Cannot find module der 8 Zukunftsmodule), Scope sauber nur tests/**, keine Secrets, keine Produktlogik; 202-ohne-Ergebnis, 502-ohne-Acceptance, retain=false/QoS1/Dedup, Proto-nur-status, Visibility-Mask und Parametrisierung spec-konform gepinnt; keine .skip/.only (10 it.todo Auth). Nicht blockierend, Folgeauflagen: F1 NFR-06 localhost-only durch keinen Test gepinnt (Luecke fuer 65.2.2/65.5.1); D1 beforeSeq=-1 reason not_integer vs out_of_range vor 65.3.2 klaeren (Judge: rest.yaml:306/313 vertragsgemaess); D2 provisorischer Tabellenname calculation gepinnt (Regex entschaerfen oder ADR-Annahme dokumentieren); D3 Modulsignaturen/DI aus tests/helpers/ sind bindend fuer smith in 65.2.2/65.3.2/65.4.2; D4 protobufjs als devDependency deklarieren (smith); D5 format:check deckt tests/ nicht; D6 Schema-Validierer manuell nachziehen bei Schema-Erweiterung. Merge freigegeben.

---

author: orchestrator
created: 2026-12-28T22:13:24Z

---

Abschluss: PR #30 gemergt als ce8db9e; Sync 0 0; Worktree und Branch M4/task-65.1-testgeruest-red aufgeraeumt.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Testgeruest und Vertragstests (RED) angelegt (Commit bf83ed2, Role: prover, 18 Dateien nur tests/**): 12 Vertragstests tests/contract/ + 6 Helper/README tests/helpers/ (contracts.ts, fixtures.ts, future.ts, harness.ts, result-schema.ts, README.md mit erwarteten Einstiegspunkten). Abdeckung aller fuenf Vertraege (rest.yaml, calculator.proto, mqtt.md, result.schema.json, database.md); RED-Beleg npm test Exit 1: 12 failed/1 passed Dateien, 59 failed/43 passed/30 skipped/10 todo, alle Fehlschlaege nur Cannot find module der 8 Zukunftsmodule; 9 merge-task-Tests gruen; lint/typecheck/format:check/bats 52/52/check-docs 391 Links Exit 0. Gates Test/Judge/Devil+Review PASS; PR #30 gemergt als ce8db9e; Sync 0 0; Worktree/Branch aufgeraeumt. Folgeauflagen an 65.2.2/65.3.2/65.4.2/65.5.1 kommentiert (Modulsignaturen bindend, D1 beforeSeq, D2 calculation, F1 NFR-06, D4 protobufjs, D5 format:check tests).
<!-- SECTION:FINAL_SUMMARY:END -->
