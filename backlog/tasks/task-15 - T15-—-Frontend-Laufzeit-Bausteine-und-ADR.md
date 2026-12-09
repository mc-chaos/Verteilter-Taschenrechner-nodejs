---
id: TASK-15
title: T15 — Frontend-Laufzeit-Bausteine und ADR
status: In Progress
assignee: []
created_date: '2026-12-09 22:33'
updated_date: '2026-12-09 22:51'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 15000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Der Judge zu TASK-5 urteilte pass mit zwei Auflagen. Auflage 1 verlangt die ausdrueckliche Zuordnung der drei fehlenden Laufzeit-Bausteine zu einem benannten Folge-Task; Auflage 2 verlangt eine ADR fuer die PROVISIONAL-Anteile. Der Mensch hat entschieden: Folge-Task mit ADR. Dieser Task ist dieser Folge-Task und das Gegenstueck zu TASK-13 auf der Frontend-Seite.

Befund: Der Frontend-Kern ist auf Handler- und Fabrik-Ebene vollstaendig und geprueft (74 von 74 Tests gruen), aber drei Bausteine fehlen, ohne die kein Aufruf die andere Seite erreicht. (1) Produktives History-Repository: src/frontend/src/history-repository.ts exportiert nur die Typen HistoryQuery und HistoryRepository (fetchPage). Die von AC #3 geforderte Semantik (maximal zehn Eintraege, absteigend nach seq, ohne das aktuelle Ergebnis) liegt ausschliesslich im Testdouble tests/unit/frontend/helpers.ts (fakeHistory: Filter seq < beforeSeq, Sortierung b.seq - a.seq, slice(0, limit)). docs/specs/database.md §4 beschreibt die SQL-Semantik (WHERE seq < :beforeSeq, ORDER BY seq DESC, LIMIT :limit). (2) Konkreter SOAP-Client: src/frontend/src/soap-calculator.ts exportiert das Interface und einen generischen withTimeout-Wrapper mit SOAP_TIMEOUT_MS = 5000; ein Client, der tatsaechlich einen SOAP-Aufruf macht, existiert nicht. soap 1.14.2 ist in src/frontend/package.json deklariert. (3) Start-Verdrahtung: src/frontend/src/index.ts ist ein Stub (export {}): kein listen(), kein createApp-Aufruf, kein MQTT-Client, keine pg-Verbindung. Zusaetzlich fehlen die statischen WebUI-Routen /, /app.js und /style.css aus docs/specs/rest.yaml Zeilen 87-123; app.ts definiert nur /api/calculation, /api/result und /api/history, kein express.static.

Abgrenzung: TASK-9 schreibt ausschliesslich src/frontend/public (Assets) und hat kein AC fuer Express-Routen; die statischen Routen sind damit NICHT durch TASK-9 abgedeckt. TASK-7 ist nur Test, TASK-6 nur Doku. Der Judge hat das geprueft.

PROVISIONAL-Anteile: docs/specs/database.md markiert das physische Schema als PROVISIONAL und delegiert es an eine ADR (Zeile 11 und Zeile 46); docs/specs/rest.yaml Zeilen 72 und 75 delegieren Polling-Verhalten und provisorische Parameter an eine ADR; docs/specs/result.schema.json Zeile 18 nennt den physischen Mechanismus der seq-Vergabe als ADR-Gegenstand; Reconnect- und Retry-Verhalten des MQTT-Subscribers ist laut Vertrag ebenfalls delegiert. Die ADR entscheidet diese Anteile und haelt fest, dass der Vertragstext unveraendert bleibt.

Hinweis: Die in der Spezifikation zitierten REQUIREMENTS-Abschnitte §11 und §8.2 existieren in docs/requirements/REQUIREMENTS.md nicht; die Datei hat sieben benannte Kapitel statt nummerierter Abschnitte. Dieser Befund ist in TASK-14 erfasst und wird dort behandelt; dieser Task nennt die Verweise nur, er loest sie nicht auf.

Zusammenhang mit TASK-13: TASK-13 ist die Backend-Seite (erreichbarer SOAP-Endpoint plus ADR zur Library- und Endpoint-Form), dieser Task die Frontend-Seite. Beide gehoeren zusammen, weil ein Aufruf die andere Seite erreichen muss; AC #4 von TASK-13 verlangt genau das.

Rollen fuer die Umsetzung: ADR unter docs/adr/ (governance), Verdrahtung in src/** (smith), Tests in tests/** (prover).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Eine ADR unter docs/adr/ entscheidet die PROVISIONAL-Anteile (physisches DB-Schema, seq-Vergabe, Reconnect- und Retry-Verhalten des MQTT-Subscribers) und haelt fest, dass der Vertragstext unveraendert bleibt
- [ ] #2 Das produktive History-Repository setzt die Semantik aus docs/specs/database.md §4 um: maximal zehn Eintraege, absteigend nach seq, Ausschluss des aktuellen Ergebnisses ueber beforeSeq
- [ ] #3 Ein konkreter SOAP-Client ruft das Backend auf, und die 5000-ms-Zeitueberschreitung greift auf einem echten Transport
- [ ] #4 src/frontend/src/index.ts verdrahtet den Dienst: listen(), createApp, MQTT-Client und Datenbankverbindung
- [ ] #5 Die statischen WebUI-Routen /, /app.js und /style.css aus docs/specs/rest.yaml Zeilen 87-123 werden ausgeliefert
- [ ] #6 Die bestehenden Unit-Tests bleiben gruen, und die Schnittstellen bleiben kompatibel zu den injizierten Doubles
<!-- AC:END -->
