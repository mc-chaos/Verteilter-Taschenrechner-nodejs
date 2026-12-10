---
id: TASK-14
title: T14 — Verweise in der Spezifikation aufloesen
status: To Do
assignee: []
created_date: '2026-12-09 22:27'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Befund aus dem Lesen der Spezifikation: Die Verweise in docs/specs/ zeigen auf Task-Nummern und ADR-Bezuege, die es in diesem Projekt nicht gibt. Dieses Projekt fuehrt TASK-1 bis TASK-12; die Verweise stammen aus einem anderen Plan.

Gefundene Stellen (Stand main 5a9b5c2):
- docs/specs/calculator.wsdl Zeile 4 (Task: TASK-5.1, Branch: task/TASK-3), Zeile 5 (AGENT-TEAM-PLAN 5.4), Zeile 13 (Revision TASK-53), Zeile 17 (TASK-6, O-5), Zeile 19 (TASK-5.2) und Zeile 62 (TASK-53).
- docs/specs/rest.yaml Zeile 11 (TASK-5.1, task/TASK-3), Zeile 33 (TASK-53), Zeile 72 (ADR TASK-5.2), Zeile 75 (TASK-5.2), Zeile 85 (TASK-5.2), Zeile 397 (TASK-53).
- docs/specs/database.md Zeile 11, Zeile 46 (REQUIREMENTS §11 item 4), Zeile 130 (ADR TASK-5.2), Zeile 161 (Verweistabelle), Zeile 163 (NFR-07, TASK-53).
- docs/specs/result.schema.json Zeile 18 (ADR, TASK-5.2, REQUIREMENTS section 11 item 4), Zeile 35 (REQUIREMENTS 6.5, ADR TASK-5.2), ausserdem Zeile 5 (TASK-53).

Pruefung der REQUIREMENTS-Verweise: docs/requirements/REQUIREMENTS.md hat keine nummerierten §-Abschnitte. Es hat sieben benannte Kapitel: Zweck und Geltungsbereich; System und Datenfluss; Funktionale Anforderungen; Daten und Betriebsgrenzen; Schnittstellenvertraege; Akzeptanzkriterien; Explizit nicht festgelegt. Die zitierten Nummern §11, §8.2, §2.4, §2.2, §2.3 und §6.5 existieren dort nicht. Requirement-IDs wie FR-01, FR-02, FR-06 und NFR-06 existieren. Die REQUIREMENTS-Verweise sind daher zu pruefen und auf existierende Kapitelnamen oder Requirement-IDs umzustellen; existiert kein Ziel, wird das als Befund im Task gemeldet und nicht stillschweigend entfernt.

Konsequenz: Wer die Spezifikation liest, wird an Task-Nummern verwiesen, die er nicht aufloesen kann. Die PROVISIONAL-Marker sind inhaltlich wichtig: Sie sagen aus, dass die markierten Teile von einer ADR geaendert werden duerfen. Ein blosses Entfernen der Verweise wuerde diese Information zerstoeren. Der Task klaert deshalb, wie die Verweise aufgeloest werden, ohne die inhaltliche Aussage zu verlieren. Der Vertragstext selbst bleibt unveraendert; nur Verweise werden angepasst.

Hinweis zur Byte-Identitaet: docs/specs/calculator.wsdl ist die Vertragsvorlage, src/backend/wsdl/calculator.wsdl ihre byte-identische Kopie (Abnahmekriterium #1 von TASK-4, tests/unit/backend/wsdl.test.ts). Wird die Vorlage angefasst, muss die Kopie von der Rolle smith im selben Zug nachgezogen werden.

Rolle fuer die Umsetzung: governance (docs/, README.md, CHANGELOG.md).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Jeder Verweis auf eine nicht existierende Task-Nummer in docs/specs/ ist aufgeloest oder entfernt, ohne dass die inhaltliche Aussage der PROVISIONAL-Marker verloren geht
- [ ] #2 Die Verweise auf REQUIREMENTS-Abschnitte sind geprueft; existierende Ziele bleiben, nicht existierende werden als Befund im Task gemeldet statt stillschweigend entfernt
- [ ] #3 Der Vertragstext selbst bleibt unveraendert; nur Verweise werden angepasst
- [ ] #4 Die Aenderung ist im Task dokumentiert, sodass nachvollziehbar ist, was geaendert wurde und warum
- [ ] #5 Nach einer Aenderung an docs/specs/calculator.wsdl ist src/backend/wsdl/calculator.wsdl wieder byte-identisch (cmp) und tests/unit/backend/wsdl.test.ts bleibt gruen
- [ ] #6 docs/specs/calculator.wsdl bleibt wohlgeformt; docs/specs/rest.yaml und docs/specs/result.schema.json bleiben parsebar
<!-- AC:END -->
