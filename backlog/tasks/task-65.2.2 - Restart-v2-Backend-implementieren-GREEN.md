---
id: TASK-65.2.2
title: 'Restart v2: Backend implementieren (GREEN)'
status: Done
assignee:
  - smith
created_date: '2026-12-28T19:59:57Z'
updated_date: '2026-12-28T23:00:37Z'
field_updated_at:
  status: '2026-12-28T23:00:37.232Z'
  content: '2026-12-28T23:00:37.232Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.2.1
references:
  - docs/specs/calculator.proto
  - docs/specs/mqtt.md
  - docs/specs/database.md
  - docs/requirements/REQUIREMENTS.md
parent_task_id: TASK-65.2
type: task
ordinal: 81000
workflow_history:
  - at: '2026-12-28T19:59:57Z'
    status: To Do
  - at: '2026-12-28T22:32:25Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T23:00:37Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implementiert src/backend so, dass die Backend- und Vertragstests gruen werden: gRPC-Server auf Port 8151, Arithmetik, Validierung, DB-Write, MQTT-Publish; gRPC-Antwort traegt nie das Ergebnis.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Alle Backend-Tests und Vertragstests sind gruen (GREEN-Beleg im Task)
- [x] #2 gRPC-Server erfuellt calculator.proto; Fehlerabbildung/Validierung nach docs/specs und ADRs
- [x] #3 Kein synchroner Ergebnisweg: gRPC-Antwort enthaelt kein Ergebnis, Ergebnis nur per MQTT
- [x] #4 Lint, Typecheck und Build sind gruen; README/CHANGELOG nachgefuehrt
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:13:09Z

---

Hinweis aus TASK-65.1.2 (Vertragstests): Erwartete Module/Exporte sind in tests/helpers/README.md + contracts.ts bindend (service.ts, grpc-server.ts, mqtt-publish.ts, db.ts; createCalculatorService(deps mit insertCalculation/publishResult/now), startGrpcServer(service, port)->{port,close}, RESULT_TOPIC/publishResult, createCalculationWriter(pool)). Kein Produktcode in index.ts noetig, aber Vertragstests GREEN bekommen. Zusatz: NFR-06 localhost-only Bind-Test ergaenzen (F1); protobufjs als devDependency deklarieren (D4); Publish-Fehler nicht fatal (AC-8), Insert-Fehler inkl. 23505 -> Reject ohne Publish.

---

author: orchestrator
created: 2026-12-28T22:31:54Z

---

Hinweise aus TASK-65.2.1-Gates: Tests durch 8e25792 erweitert (unit/arithmetic, unit/validation, contract/grpc-backend, helpers/backend, helpers/grpc; README/contracts aktualisiert). Bindung: createCalculatorService(deps{insertCalculation,publishResult,now}) mit Validierung und Arithmetik im Dienst, startGrpcServer(service, port) bindet NUR 127.0.0.1; Div/0 und ungueltige Eingaben -> Reject ohne Insert/Publish; Insert->Publish->Ack; Publish-Fehler nicht fatal (AC-8); 23505 -> Reject ohne Publish/Ack. Folgenoten: R1 arithmetic.test.ts:60 tautologisch (optional entfernen); R2 @grpc/grpc-js/@grpc/proto-loader/protobufjs als Root-devDeps deklarieren (Smith-Scope, package.json); R3 payloads[0].seq === Insert-Return (42) im Test/Implementierung pinnen; D4 aus 65.1.2 ebenso protobufjs devDependency.

---

author: orchestrator
created: 2026-12-28T22:32:25Z

---

Start: Backend implementieren (GREEN) gemaess docs/specs und tests/ (Rolle smith).

---

author: validator
created: 2026-12-28T22:45:16Z

---

Gate: Test — PASS. Beleg: Commit 3b5608a (PR #35) nur smith-Bereich (package.json, package-lock.json, src/backend/src/types|service|db|mqtt-publish|grpc-server.ts), Trailer Role: smith, Task: TASK-65.2.2. Implementierung: Validierung/UUID v4 lowercase, Operanden 1..9999, Div/0 und 0-Operand abgelehnt vor Insert/Publish, Ganzzahldivision, 9999*9999 exakt, now() einmalig/identischer Zeitstempel, Insert-Publish-Ack, Ack nur status=accepted, Publish-Fehler nicht fatal, Insert-Fehler inkl. 23505 ohne Publish/Ack; grpc-server bindet nur 127.0.0.1, Port 0 ephemeral, Fehler != OK; MQTT Topic/QoS1/retain=false; DB ein INSERT RETURNING seq, seq als Zahl, kein UPDATE/DELETE. package.json: Root-devDeps @grpc/grpc-js 1.14.7, @grpc/proto-loader 0.8.1, protobufjs ^7.5.5; Prettier-Glob src/**/*.ts. Checks: 7 Backend-Testdateien 75/75 gruen, merge-task 9/9, npm ci/build/typecheck/lint/format:check/bats 52/52/check-docs 391 Exit 0; keine dist-Dateien getrackt; npm test rot nur durch 8 Frontend-Testdateien (fehlende Frontend-Module bis TASK-65.3.2), kein Backend-Test rot. Hinweis Review: Publish-Fehler werden stumm abgefangen, mqtt.md 4.3 nennt stdout-Log (kein Test).

---

author: paladin
created: 2026-12-28T22:48:21Z

---

Gate: Devil+Review (paladin) — PASS mit Auflage F1/A1 (low). Fachlich geprueft und korrekt gegen calculator.proto/mqtt.md/database.md/result.schema.json: Validierung (UUID v4 lowercase, Operanden 1..9999, Operator-enum, 0 ungueltig), Ganzzahldivision Math.trunc, 64-bit-sicher (max 99980001), Div/0 per Bereichsvalidierung ausgeschlossen, Zeitstempel once/identisch, Insert-Publish-Ack, Ack nur accepted, Publish-Fehler nicht fatal (AC-8), Insert-Fehler inkl. 23505 ohne Publish/Ack, Bind nur 127.0.0.1 (NFR-06), Fehlerstatus != OK, ein INSERT RETURNING seq, seq als Zahl, kein UPDATE/DELETE, MQTT Topic/QoS1/retain=false/schema-konform. Sicherheit: keine Secrets, parametrisierte SQL, keine unvalidierten Eingaben, Scope Smith-only, Lockfile konsistent, keine dist-Dateien, types.ts ohne Frontend-Vorwegnahme. F1 (low, Spec-Abweichung): Publish-Fehler stumm abgefangen; mqtt.md 4.3 verlangt stdout-Log (not fatal erfuellt, Log-Helfte nicht). A1: console.error im catch ergaenzen (im selben PR) oder Abweichung per ADR dokumentieren. F2 (informational): seq-Normalisierung defensiv auf !Number.isFinite haerten (optional). Folgebefunde: types.ts-Duplikat zu contracts.ts (Drift-Risiko), History-Reader created_at ISO-UTC-Normalisierung (65.4.3), echte mqtt@5/pg-Adapter QoS1-Promise-AC8 (65.5.1). Merge nach F1-Klaerung empfohlen.

---

author: judge
created: 2026-12-28T22:49:30Z

---

Gate: Judge — PASS (Merge-Empfehlung merge). AC1 erfuellt (7 Dateien 75/75, merge-task 9/9). AC2 erfuellt (gRPC-Server laedt calculator.proto, Service taschenrechner.calculator.v1.Calculator/Calculate, Validierung UUID v4 lowercase/Operanden 1..9999/Operator, Fehlermapping INVALID_ARGUMENT bzw. INTERNAL nach ADR-015). AC3 erfuellt (CalculateResponse nur status; Ergebnis ausschliesslich per MQTT). AC4 Checks erfuellt (lint/typecheck/build/format/check-docs 391/bats 52/52), Doku-Teil README/CHANGELOG separat via Governance-PR M4/task-65.2-doku nachzuziehen (F-B2). Fruehere Auflagen R2/D4/R3/F1 erledigt; R1 optional offen. F-B1 (low): Publish-Fehler stumm, stdout-Log oder ADR noetig — wird parallel in PR #35 nachgezogen. F-B2: Governance-Doku vor Task-Abschluss. Keine dist-Dateien getrackt, Scope nur smith.

---

author: validator
created: 2026-12-28T22:49:57Z

---

Gate: Test Nachpruefung nach F1-Fix — PASS. Commit bcf098d (Delta 3b5608a..bcf098d nur src/backend/src/service.ts, Trailer Role: smith, Task: TASK-65.2.2): catch-Block loggt console.error(MQTT publish failed, error), return status accepted unveraendert (Publish-Fehler nicht fatal). Checks Exit 0: 7 Backend-Testdateien 75/75, lint, typecheck, prettier --check service.ts. Hinweis: console.error schreibt stderr, mqtt.md 4.3 formuliert stdout; kein Test prueft Kanal (Beobachtung fuer Review).

---

author: paladin
created: 2026-12-28T22:50:04Z

---

Gate: Devil+Review Nachpruefung F1 — PASS. Commit bcf098d erfuellt F1: catch loggt console.error(MQTT publish failed, error) nur im Fehlerfall; Publish bleibt nicht fatal (AC-8/FR-16), Ack status accepted weiterhin gesendet; kein Secret-Leak (nur lokales mqtt.js-Fehlerobjekt, anonymer Broker); F2 korrekt weggelassen; Scope nur service.ts. Merge empfohlen.

---

author: validator
created: 2026-12-28T22:57:07Z

---

Gate: Test Doku-PR #37 — PASS. Commit 6ca203a (Basis 8a07a14) aendert ausschliesslich 10 Doku-Dateien (README.md, CHANGELOG.md, docs/PROJECT.md, docs/SPECS.md, docs/adr/README.md, docs/architecture.md, docs/index.md, docs/observability.md, docs/testing.md, docs/threat-model.md); Trailer Role: governance, Task: TASK-65.2.2; keine Specs/ADR-Einzeldateien/Code/Tests/Backlog. check-docs --strict Exit 0 (391 Links). Inhaltliche Stichprobe gegen 8a07a14: Statusangaben korrekt (Backend implementiert, Frontend/WebUI/Auth/Betrieb offen, kein vollstaendiger Startpfad; npm test Exit 1 12 failed/8 passed Dateien, 104 failed/115 passed/14 skipped/10 todo; 10 Auth it.todo in rest-auth.test.ts; tests/webui Node-VM/DOM-Double); CHANGELOG-Eintrag TASK-65.2.2 sachlich korrekt; keine falschen Behauptungen. Prettier: 6 Warnungen exakt identisch auf Basis 8a07a14, nur vorbestehendes Tabellen-Alignment, 0 neue Verstoesse. Redaktioneller Hinweis: docs/testing.md doppeltes 'sind' (Grammar, nicht Gate-relevant).

---

author: paladin
created: 2026-12-28T22:58:20Z

---

Gate: Devil+Review Doku-PR #37 (paladin) — PASS. Alle Statusangaben gegen Ist-Stand 8a07a14 verifiziert (Backend implementiert, Frontend/WebUI/Auth/Betrieb fehlen, kein App-Startpfad, npm test rot bis TASK-65.3.2, 10 Auth it.todo bis TASK-65.4.2, tests/webui vorhanden). CHANGELOG-Eintrag sachlich korrekt (gRPC 127.0.0.1, RETURNING seq, MQTT QoS1 retain=false, Publish protokolliert/nicht fatal, ACK accepted, Root-devDeps, 75/75); keine Secrets/erfundenen Nachweise; keine Vertrags-/ADR-Inhaltsaenderung (nur Status/Index); Scope governance sauber, 8-Docs-Umfang gerechtfertigt. F1 (low, optional): CHANGELOG Arithmetik/Validierung besser FR-01..FR-05 statt FR-01..FR-08. F2 informational: check-docs Beleg ueber Validator. Folgerisiko R1: format:check prueft kein Markdown; Prettier-Tabellen-Baseline fuer TASK-65.5.2 notieren.

---

author: validator
created: 2026-12-28T22:59:13Z

---

Gate: Test Nachpruefung Doku-PR #37 nach Review-Korrekturen — PASS. Commit df4b96c (Delta 6ca203a..df4b96c nur CHANGELOG.md FR-01..FR-05 und docs/testing.md Grammatik; Trailer Role: governance, Task: TASK-65.2.2); Gesamtdiff 8a07a14..df4b96c weiterhin nur die 10 Doku-Dateien; check-docs --strict Exit 0 (391 Links); Working Tree sauber.

---

author: judge
created: 2026-12-28T22:59:36Z

---

Gate: Judge Doku-PR #37 — PASS. AC4 vollstaendig erfuellt; F-B2 (README/CHANGELOG) geschlossen. Scope nur 10 Governance-Dateien (CHANGELOG.md, README.md, docs/{PROJECT,SPECS,architecture,index,observability,testing,threat-model}.md, docs/adr/README.md), keine Specs/ADR-Einzeldateien/Code/Tests/Backlog; Trailer Role: governance, Task: TASK-65.2.2. CHANGELOG-Eintrag belegt (75/75 Backend-Tests, Publish-Log bcf098d, Root-devDeps); README Status/Repository-Inhalt/Pruefungen korrekt (npm test rot bis TASK-65.3.2, 10 it.todo Auth bis TASK-65.4.2); check-docs 391 Exit 0; Prettier-Tabellenbefund vorbestehend. H-D1 Grammatik testing.md und Paladin-F1 (FR-01..FR-05) wurden in df4b96c nachgezogen; Validator-Nachpruefung PASS. Merge-Empfehlung merge.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Backend nach Restart v2 implementiert und gemergt. Commits 3b5608a (Implementierung) und bcf098d (F1: Publish-Fehler-Log), PR #35, Merge-Commit aeb6b16; Doku-Nachfuehrung AC4: Commit 6ca203a + df4b96c, PR #37, Merge-Commit 6488a38. main synchron 0\t0. Implementierung: src/backend/src/{types,service,db,mqtt-publish,grpc-server}.ts — Validierung UUID v4 lowercase/Operanden 1..9999/Operator, Ganzzahldivision, 64-bit-sicher, Div/0 ausgeschlossen, Zeitstempel once/identisch, Insert-Publish-Ack, Ack nur status=accepted, Publish-Fehler geloggt (console.error) und nicht fatal, Insert-Fehler inkl. 23505 ohne Publish/Ack, gRPC nur 127.0.0.1 (NFR-06), Fehler INVALID_ARGUMENT/INTERNAL, ein INSERT RETURNING seq, seq als Zahl, MQTT QoS1 retain=false Topic taschenrechner/result; Root-devDeps @grpc/grpc-js/@grpc/proto-loader/protobufjs. Checks: 7 Backend-Testdateien 75/75, merge-task 9/9, build/typecheck/lint/format:check/bats 52/52/check-docs 391 Exit 0; npm test rot nur durch Frontend-Module bis TASK-65.3.2. Gates PASS: Test (validator), Judge, Devil+Review (paladin) fuer Backend und Doku-PR. README/CHANGELOG/Statuskette docs/* aktualisiert. Hinweis: Bind-Port 8151 wird in TASK-65.4.3 (run.sh) verdrahtet.
<!-- SECTION:FINAL_SUMMARY:END -->
