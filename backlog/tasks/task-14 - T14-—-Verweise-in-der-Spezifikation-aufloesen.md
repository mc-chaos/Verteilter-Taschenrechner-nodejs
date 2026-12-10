---
id: TASK-14
title: T14 — Verweise in der Spezifikation aufloesen
status: Done
assignee: []
created_date: '2026-12-09 22:27'
updated_date: '2026-12-10 15:15'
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
- [x] #1 Jeder Verweis auf eine nicht existierende Task-Nummer in docs/specs/ ist aufgeloest oder entfernt, ohne dass die inhaltliche Aussage der PROVISIONAL-Marker verloren geht
- [x] #2 Die Verweise auf REQUIREMENTS-Abschnitte sind geprueft; existierende Ziele bleiben, nicht existierende werden als Befund im Task gemeldet statt stillschweigend entfernt
- [x] #3 Der Vertragstext selbst bleibt unveraendert; nur Verweise werden angepasst
- [x] #4 Die Aenderung ist im Task dokumentiert, sodass nachvollziehbar ist, was geaendert wurde und warum
- [x] #5 Nach einer Aenderung an docs/specs/calculator.wsdl ist src/backend/wsdl/calculator.wsdl wieder byte-identisch (cmp) und tests/unit/backend/wsdl.test.ts bleibt gruen
- [x] #6 docs/specs/calculator.wsdl bleibt wohlgeformt; docs/specs/rest.yaml und docs/specs/result.schema.json bleiben parsebar
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: governance
created: 2026-12-10 15:01
---
Umsetzung der Verweisauflösung

Änderungsliste aus `git diff ae1c792 HEAD -- docs/specs/ src/backend/wsdl/`, gegliedert nach Datei (alte Stelle → neue Stelle, je ein Satz Begründung). Der Vertragstext blieb inhaltlich unverändert; nur Verweise wurden angepasst, die PROVISIONAL-Marker behalten ihre Aussage.

**docs/specs/calculator.wsdl**
- Kopfzeile: `(REQUIREMENTS §2.4, FR-06)` → `(REQUIREMENTS chapter "Schnittstellenvertraege", FR-06)` — nicht existierender Abschnitt durch vorhandenen Kapitelnamen ersetzt.
- Kopfzeile: `Task: TASK-5.1 | ... | Branch: task/TASK-3` entfernt — Task-Nummer und Branch existieren in diesem Projekt nicht.
- Kopfzeile: `(AGENT-TEAM-PLAN 5.4)` entfernt — das Dokument existiert nicht.
- FIXED semantics: `(§2.2 [V], §2.3, R3)` → `(REQUIREMENTS chapter "System und Datenfluss", FR-06, R3)` — Abschnittsnummern durch Kapitelname und vorhandene ID ersetzt.
- Revision: `Revision TASK-53 (2026-12-01, Devil D-01)` → `Revision dated 2026-12-01 (Devil D-01)`; `(ADR 0007 §3.6)` → `(a project architecture decision)`; `TASK-6 (O-5)` → `TASK-6` — nicht existierende Task-/ADR-/Fundstellen-Verweise entfernt, der vorhandene TASK-6-Verweis bleibt.
- PROVISIONAL: `(delegated to ADR, TASK-5.2, REQUIREMENTS §11 item 1)` → `(delegated to a project ADR, REQUIREMENTS §11 item 1)` — nur der nicht existierende Task-Verweis entfernt; `§11 item 1` bleibt als Befund stehen.
- RequestIdType-Kommentar: `(TASK-53, IN-5)` → `(IN-5)` — Task-Nummer entfernt.
- CalculateResponse-Kommentar: `(R3, §2.3)` → `(REQUIREMENTS chapter "System und Datenfluss", FR-06, R3)` — Abschnittsnummer ersetzt.
- `src/backend/wsdl/calculator.wsdl`: die Kopie wurde von der Rolle smith byte-identisch nachgezogen (cmp-gleich, `tests/unit/backend/wsdl.test.ts` grün).

**docs/specs/database.md**
- Sources-Block: `§2.1`, `§2.2`, `§2.4`, `§4`, `§9.1` → Kapitelnamen "System und Datenfluss", "Schnittstellenvertraege", "Daten und Betriebsgrenzen" — Abschnittsnummern existieren nicht.
- Feldtabelle §1: Spalte `Source` von `§4.1` befreit; `timestamp`-Zeile `§4.1, §5.5` → `REQUIREMENTS chapter "Schnittstellenvertraege"` — nicht existierende Abschnitte ersetzt.
- requestId-Zeile: `revision TASK-53, Devil D-01, ADR 0007 §3.6` → `Devil D-01, a project architecture decision`; `(§4.3, IN-5)` → `(REQUIREMENTS chapter "Daten und Betriebsgrenzen", IN-5)` — Task-/ADR-Verweise entfernt, Abschnitt durch Kapitel ersetzt.
- Interpretation notes: `(IN-5, TASK-53)` → `(IN-5)`; `§4.2`, `§4.3`, `§4.4` → Kapitelname — Task-Nummer weg, Abschnitte ersetzt.
- §2-Tabelle: `(revision TASK-53; ... ADR 0004 §3.1)` → `(at-most-once processing per request — a project ADR)` — nicht existierende ADR-/Task-Verweise entfernt.
- §3: `(TASK-53)` entfernt; `(TASK-57, Devil R2-01; ADR 0007 §3.6 case C)` → `(Devil R2-01; a project architecture decision, case C)`; `§4.2` → Kapitelname.
- §4: `(§2.2 [V], R5)` → `(REQUIREMENTS chapter "System und Datenfluss" [V], R5)`; `(TASK-53)` entfernt; `ADR TASK-5.2` → `a project ADR`; `§11 item 8` bleibt als Befund.
- §5-Überschrift und Socket-Absatz: `§9.1/§9.2` → Kapitelname "Schnittstellenvertraege".
- Mapping-Tabelle: `§2.1`/`§2.4`, `§4.1..§4.4`, `§9.1/§9.2` → Kapitelnamen; `TASK-53` aus der NFR-07-Zeile entfernt. Die Zeilen zu `§4.5/§4.6`, `§5.5`, `§11 item 4` und der `§8.2`-Portsatz bleiben als Befund stehen.

**docs/specs/mqtt.md**
- Sources-Block: `§2.1`, `§2.2`, `§2.4`, `§5`, `§9.3` → Kapitelnamen — Abschnittsnummern existieren nicht.
- Broker-Tabelle: `(§2.1 [V], §5.1; ADR-002)` → `(REQUIREMENTS chapter "System und Datenfluss" [V], §5.1; ADR-002)`; Bind address `§9.3` → Kapitelname "Daten und Betriebsgrenzen"; `§5.1`, `§5.6`, `§9.2/§9.4` bleiben als Befund.
- retain-Zeile: `(§5.4, FR-15, AC-7)` → `(FR-15, AC-7)` — nur hier entfernt; §5.4 bleibt im Rest der Datei als Befund stehen.
- §3: `ADR (REQUIREMENTS §11 item 4)` → `a project ADR (REQUIREMENTS §11 item 4)`; requestId `revision TASK-53, Devil D-01` → `Devil D-01`; `(ADR 0007 §3.6)` → `(a project architecture decision)`.
- §5.4-Absatz: `revision TASK-53, Devil D-01; TASK-57, Devil R2-01` → `Devil D-01, Devil R2-01`.
- §5.5-Reconnect: `(FR-15, §5.4)` → `(FR-15)`.
- Mapping-Tabelle: `§2.1`/`§2.4`, `§2.2` → Kapitelnamen; NFR-07-Zeile `TASK-53` und `ADR 0007 §3.6` → `a project architecture decision`; `§9.3` → Kapitelname. Die Zeilen zu `§5.1`, `§5.2/§5.3/§5.4`, `§5.5`, `§5.6`, `§11 item 7` bleiben als Befund.

**docs/specs/rest.yaml**
- `info.description`: `(REQUIREMENTS §2.4, §2.2, ...)` → `(REQUIREMENTS chapters "Schnittstellenvertraege" and "System und Datenfluss", ...)`.
- Status/Autor: `(AGENT-TEAM-PLAN 5.4)` entfernt; `TASK-5.1, ... branch task/TASK-3` → `milestone M01`; `Revision TASK-57` → `Revision dated 2026-12-01` — nicht existierende Task-/Branch-/Plan-Verweise entfernt.
- Normative rules: `§2.3` → Kapitelname; `(TASK-57, Devil R2-01 ...)` → `(Devil R2-01 ...)`; `§2.2` → Kapitelname.
- Polling-Protokoll: `revision TASK-53 after Devil D-01/D-03` → `Devil D-01/D-03`; zwei `TASK-57`-Verweise entfernt; `ADR 0007 §3.6` → `a project architecture decision`.
- Delegationssätze: `ADR TASK-5.2` → `a project ADR`; `item 6` → `REQUIREMENTS chapter "Explizit nicht festgelegt"`; `§11 item 8`, `§11`, `§8.2`, `item 3` bleiben als Befund.
- Pfad-/Schema-Beschreibungen: `§6.1`, `§6.2`, `§2.1`, `§2.3`, `§2.2`, `§4.3` → Kapitelnamen; `TASK-57`/`TASK-53` in den Beschreibungen entfernt; `ADR 0006` → `a project ADR`.
- Der Vertragstext (Felder, Codes, Abläufe) ist unverändert; geändert wurden ausschließlich Verweise.

**docs/specs/result.schema.json**
- `description`: `REQUIREMENTS section 5.5` → `REQUIREMENTS chapter "Schnittstellenvertraege"`; `Revision TASK-53 (2026-12-01)` → `Revision dated 2026-12-01`; `ADR 0007 section 3.6` → `a project architecture decision`.
- `requestId.description`: `TASK-57, Devil R2-01 case C; ADR 0007 section 3.6` → `Devil R2-01 case C; a project architecture decision`; `REQUIREMENTS section 4.3` → `chapter "Daten und Betriebsgrenzen"`.
- `seq.description`: `ADR, TASK-5.2` → `a project ADR`; `REQUIREMENTS 5.5` und `section 11 item 4` bleiben als Befund.
- `operator.description`: `REQUIREMENTS 6.5, ADR TASK-5.2` → `chapter "Explizit nicht festgelegt", a project ADR`.

Zusammenfassung: fünf Vertragsdateien; keine inhaltliche Aussage entfernt; die PROVISIONAL-Marker behalten ihre Aussage; die byte-identische WSDL-Kopie in `src/backend/wsdl/` wurde nachgezogen; nicht auflösbare REQUIREMENTS-Verweise bleiben stehen und sind als Befund erfasst.
---

author: governance
created: 2026-12-10 15:02
---
Befunde zu nicht auflösbaren REQUIREMENTS-Verweisen (AC #2)

`docs/requirements/REQUIREMENTS.md` hat keine nummerierten §-Abschnitte, sondern sieben benannte Kapitel: "Zweck und Geltungsbereich", "System und Datenfluss", "Funktionale Anforderungen", "Daten und Betriebsgrenzen", "Schnittstellenvertraege", "Akzeptanzkriterien", "Explizit nicht festgelegt". Wo ein Kapitelname als Ziel passte, wurde er eingesetzt. Für die folgenden Verweise existiert kein Ziel; sie bleiben unverändert in den Vertragsdateien stehen.

Stichprobenprüfung per `grep -n` (alle Angaben bestätigt, keine Korrektur nötig):

**docs/specs/calculator.wsdl**
- Zeile 19: `§11 item 1` — kein Ziel für die SOAP-Library-Entscheidung.
- Zeilen 24/25: `§8.2` und `§11 item 3` — kein Abschnitt zum SOAP-Portvorschlag (8081).

**docs/specs/database.md**
- Zeile 11: `§4.5` und `§11 item 4` — kein Ziel für die delegierte physische Schemaentscheidung.
- Zeile 28/38/163: `§5.5` — kein Requirement für Sequenznummer und Deduplication.
- Zeile 37: `§4.1` — das zitierte "nothing else is required" steht nicht in den Requirements (dort kein Treffer).
- Zeile 64: `§11 items 4/5` — keine entsprechenden nummerierten Entscheidungen.
- Zeile 131: `§11 item 8` — kein Ziel für die Poll-/Read-Entscheidung.
- Zeile 145: `§8.2` — kein Requirements-Ziel für den TCP-Portvorschlag 55432.
- Zeile 162: `§§4.5/4.6` — keine expliziten Requirements zum physischen Schema und Datenverzeichnis.

**docs/specs/mqtt.md**
- Zeilen 13/14/16: `§5.1`, `§§9.2/9.4` — keine passenden Detailanforderungen zu Brokerkonfiguration, Anonymzugriff und Credentials.
- Zeile 17: `§5.6` — keine Anforderung zur Anzahl der Subscriber.
- Zeilen 22/134: `§§5.2–5.4` — keine passenden Detailanforderungen zu Topic, QoS und Retain.
- Zeilen 31/49/86/135: `§5.5` — keine passende Anforderung zu Payload-Sequenznummer und Deduplication.
- Zeile 51: `§11 item 4` — kein nummeriertes Ziel für die physische Sequenzmechanik.
- Zeilen 105/124/142: `§11 item 7` — kein nummeriertes Ziel für Reconnect/Missed-Message.

**docs/specs/rest.yaml**
- Zeile 72: `§11 item 8` — kein nummeriertes Ziel für die Poll-Entscheidung.
- Zeile 75: `§11` — kein nummerierter Abschnitt für delegierte Parameter.
- Zeilen 76/84: `§8.2` — kein Ziel für den Portvorschlag 8080.
- Zeilen 76/85: `item 3` — kein nummeriertes Ziel für die Portentscheidung.

**docs/specs/result.schema.json**
- Zeile 18: `REQUIREMENTS 5.5` und `section 11 item 4` — keine passende Sequenznummer-Anforderung.

**Zusatzbefund NFR-IDs:** `REQUIREMENTS.md` enthält keine NFR-IDs (kein Treffer für "NFR"), obwohl die Vertragsdateien `NFR-01`, `NFR-06` und `NFR-07` verwenden. Fundstellen: `NFR-01` in `rest.yaml` Zeile 38; `NFR-06` in `result.schema.json` Zeile 5, `rest.yaml` Zeile 85, `mqtt.md` Zeilen 7/14/141, `database.md` Zeilen 136/147; `NFR-07` in `result.schema.json` Zeile 13, `rest.yaml` Zeilen 59/196/222/247, `mqtt.md` Zeilen 92/136, `database.md` Zeilen 7/92/134/164/167.

Diese Verweise wurden nicht stillschweigend entfernt; ihre Auflösung braucht eine Entscheidung, die nicht Teil von TASK-14 ist.
---

author: judge
created: 2026-12-10 15:15
---
Judge: pass mit Auflagen. Alle sechs Abnahmekriterien erfüllt (AC #1 Task-Nummern aufgelöst, AC #2 REQUIREMENTS-Verweise geprüft und als Befund gemeldet, AC #3 Vertragstext unverändert, AC #4 im Task dokumentiert, AC #5 WSDL-Kopie byte-identisch und Test grün, AC #6 wohlgeformt und parsebar). Auflage: Die verbleibenden, nicht auflösbaren Verweise außerhalb des AC-Scopes sind zu dokumentieren — siehe Kommentar zur Scope-Erklärung.
---

author: paladin
created: 2026-12-10 15:15
---
Review (paladin): pass mit Auflagen. Keine semantische Drift; alle §-Zuordnungen decken dieselbe Aussage ab; die UI-Wortlaut-Verweise wurden neutralisiert und nicht auf die hiesige ADR-006 umgebogen; der Timeout-Text ist unangetastet; die WSDL-Kopie ist byte-identisch. Auflagen: Die Verweise auf system-spec, deviations.md, review 5.4 und plan (3.4) sind zu erfassen.
---

author: governance
created: 2026-12-10 15:15
---
Scope-Erklärung zu den verbleibenden Verweisen

Selbst per grep -n verifiziert (Branch-Stand 011da33). Je Fundstelle Datei und Zeile:

- system-spec §6.1 — docs/specs/rest.yaml:304
- system-spec §6.2 — docs/specs/database.md:71, docs/specs/mqtt.md:67
- deviations.md IN-2/IN-5 — docs/specs/rest.yaml:24, docs/specs/result.schema.json:5
- deviations.md IN-5 — docs/specs/calculator.wsdl:16, docs/specs/result.schema.json:13
- subject to review 5.4 — docs/specs/calculator.wsdl:28, docs/specs/rest.yaml:134
- The plan (3.4) — docs/specs/mqtt.md:122

Korrektur gegenüber der Auflagenliste: calculator.wsdl:16 und result.schema.json:13 nennen nur IN-5, nicht IN-2/IN-5; die Kombination IN-2/IN-5 steht in rest.yaml:24 und result.schema.json:5. Die genannten Zeilennummern stimmen sonst.

Diese Verweise fallen nicht unter die Abnahmekriterien #1 und #2 von TASK-14: Sie sind weder Task-Nummern (AC #1) noch REQUIREMENTS-Abschnitte (AC #2). Ein Dokument system-spec und eine Datei deviations.md existieren in diesem Projekt nicht; review 5.4 und plan (3.4) verweisen auf einen fremden Plan. Die Verweise wurden nicht stillschweigend entfernt. Ihre Bereinigung wird in TASK-6 (Doku-Abgleich) aufgegriffen.
---
<!-- COMMENTS:END -->
