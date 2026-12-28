---
id: TASK-65.2.1
title: 'Restart v2: Backend-Tests (RED) schreiben'
status: Done
assignee:
  - prover
created_date: '2026-12-28T19:59:52Z'
updated_date: '2026-12-28T22:32:18Z'
field_updated_at:
  status: '2026-12-28T22:32:18.784Z'
  content: '2026-12-28T22:32:18.784Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.1.2
references:
  - docs/requirements/REQUIREMENTS.md
  - docs/specs/calculator.proto
  - docs/specs/mqtt.md
  - docs/specs/database.md
  - docs/specs/result.schema.json
parent_task_id: TASK-65.2
type: task
ordinal: 80000
workflow_history:
  - at: '2026-12-28T19:59:53Z'
    status: To Do
  - at: '2026-12-28T22:13:37Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T22:32:18Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Schreibt die Backend-Tests vor der Implementierung: Arithmetik/Validierung (FR-01..FR-08), gRPC-Vertrag (calculate/ack ohne Ergebnis), DB-Insert und MQTT-Publish (Topic/Payload nach mqtt.md/result.schema.json).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Tests decken alle Grundrechenarten, Division durch Null, Bereichsgrenzen und Validierungsfehler ab
- [x] #2 gRPC-Vertrag, DB-Insert und MQTT-Payload werden gegen die Spezifikation geprueft
- [x] #3 Tests laufen rot gegen den leeren Stand (RED-Beleg im Task)
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:13:37Z

---

Start: Backend-Tests RED (Arithmetik/Validierung FR-01..FR-08, gRPC-Vertrag, DB-Insert, MQTT-Publish) auf Basis der Vertragstests aus TASK-65.1.2 (Rolle prover).

---

author: validator
created: 2026-12-28T22:26:10Z

---

Gate: Test — PASS. Beleg: Commit 8e25792 (PR #32) 8 Dateien nur tests/** (3 M: contract/database-write, helpers/README, helpers/contracts; 5 A: contract/grpc-backend, helpers/backend, helpers/grpc, unit/arithmetic, unit/validation); Trailer Role: prover, Task: TASK-65.2.1. RED-Beleg npm test Exit 1: 15 failed/1 passed Dateien, 59 failed/43 passed/84 skipped/10 todo (196), alle Fehlschlaege nur Cannot find module der Zukunftsmodule; neue Backend-Tests sichtbar (arithmetic 19, validation 28, grpc-backend 7, database-write 4). Weitere Checks Exit 0: merge-task 9/9, lint, typecheck, format:check, bats 52/52, check-docs 391 Links. Abdeckung AC1/AC2 stichprobenartig spec-konform (FR-01..08: 7/2=3, 1/9999=0, 9999*9999=99980001, 1-9999=-9998, Div/0 ungueltig, Validierung 0/neg/>9999/nicht-ganzzahlig/fehlend/UUID, Positivkontrollen; Insert->Publish->Ack, Ack nur status, Publish-Fehler nicht fatal AC-8, 23505 kein Publish/Ack, NFR-06 Bind 127.0.0.1; D2 Tabellenname-Regex entschaerft, INSERT+RETURNING seq weiter geprueft). Hinweis nicht blockierend: arithmetic.test.ts:60 prueft Testkonstante (redundant).

---

author: paladin
created: 2026-12-28T22:30:36Z

---

Gate: Devil+Review (Paladin) — PASS. Spec-konform: FR-01..05 (Ganzzahldivision 7/2=3, 9999/2=4999, 1/9999=0, Negativtreffer, 9999*9999=99980001 safe), Div/0 als ungueltige Eingabe ohne Insert/Publish, Grenzen 1..9999, gRPC-Fehlerabbildung nur != OK (ADR-015 delegiert), Insert->Publish->Ack + Ack exakt {status:accepted}, Publish-Fehler nicht fatal (AC-8), 23505 kein Publish/Ack, Zeitstempel once/identisch, NFR-06 Bind 127.0.0.1 vs 127.0.0.2; RED ehrlich (nur Cannot find module service/grpc-server/db), D2-RegEx entschaerft ohne Verlust (INSERT+RETURNING seq, ein Statement, kein UPDATE/DELETE), keine .skip/.only, Scope nur tests/**, keine Secrets, keine Berechtigungsaenderung. Nicht blockierend: R1 arithmetic.test.ts:60 tautologisch; Folgenoten fuer 65.2.2: R2 gRPC-Test-Deps (@grpc/grpc-js, @grpc/proto-loader, protobufjs) als Root-devDeps deklarieren; R3 payloads[0].seq === Insert-Return explizit pinnen. Keine Auflagen, Merge freigegeben.

---

author: judge
created: 2026-12-28T22:31:47Z

---

Gate: Judge — PASS. AC1-AC3 erfuellt: AC1 arithmetic (16 CASES + - * /, Rand 1/9999, 9999*9999=99980001, 1-9999=-9998, 7/2=3, 9999/2=4999, 1/9999=0, 7/0 Reject ohne Insert/Publish) und validation (28 INVALID-Faelle inkl. 0/negativ/>9999/nicht-ganzzahlig/NaN/Infinity/fehlend/unbekannter Operator, requestId leer/Nicht-UUID/Grossbuchstaben/v1/null/fehlend, Positivkontrollen); AC2 gRPC-Ack nur {status:accepted}, Fehler != OK ohne Publish/Ack (ADR-015 delegiert), Publish-Fehler nicht fatal, NFR-06 Bind 127.0.0.1, DB INSERT RETURNING seq/kein UPDATE/DELETE/23505, MQTT schema-getrieben + Werte DB<->MQTT identisch, seq 42/requestId unveraendert; AC3 RED-Beleg Exit 1 nur Cannot find module, 15 failed/1 passed Dateien, 59 failed/43 passed/84 skipped/10 todo; uebrige Checks gruen. D2-RegEx entschaerft, RETURNING seq bleibt gepinnt; Einstiegspunkte in tests/helpers/README.md dokumentiert. Auflage nicht blockierend: arithmetic.test.ts:60 tautologisch (redundant neben Z.61/Z.77), Entfernung im GREEN-Task optional. Keine Merge-Blocker.

---

author: orchestrator
created: 2026-12-28T22:32:18Z

---

RED-Beleg: npm test Exit 1 (15 failed/1 passed Dateien; 59 failed/43 passed/84 skipped/10 todo = 196; alle Fehlschlaege ausschliesslich Cannot find module src/backend/src/{service,grpc-server,db,mqtt-publish}.ts und src/frontend/src/*); neue Backend-Tests sichtbar: arithmetic 19, validation 28, grpc-backend 7, database-write 4. Logs: tmp/red-test.log, tmp/test-gate/npm-test.log. Abschluss: PR #32 gemergt als 96ccaf7; Sync 0 0; Worktree/Branch aufgeraeumt.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Backend-Tests (RED) ergaenzt (Commit 8e25792, Role: prover, 8 Dateien nur tests/**): neu tests/unit/arithmetic.test.ts, tests/unit/validation.test.ts, tests/contract/grpc-backend.test.ts, tests/helpers/backend.ts, tests/helpers/grpc.ts; angepasst helpers/README.md, contracts.ts, database-write.test.ts (D2 Tabellenname-Regex entschaerft). Abdeckung FR-01..FR-08, AC-8, NFR-06 (127.0.0.1-Bind), gRPC-Ack nur status, Insert->Publish->Ack, Publish-Fehler nicht fatal, 23505 kein Publish/Ack, DB INSERT RETURNING seq, MQTT schema. RED-Beleg: npm test Exit 1 (15 failed/1 passed Dateien, 59 failed/43 passed/84 skipped/10 todo, nur Cannot find module der Zukunftsmodule); merge-task 9/9, lint/typecheck/format:check/bats 52/52/check-docs 391 Exit 0. Gates Test/Judge/Devil+Review PASS; PR #32 gemergt als 96ccaf7; Sync 0 0; Worktree/Branch aufgeraeumt. Hinweise an 65.2.2: R1 tautologischer expect, R2 Test-Deps (gRPC/protobufjs) als Root-devDeps, R3 payload.seq aus Insert-Return pinnen.
<!-- SECTION:FINAL_SUMMARY:END -->
