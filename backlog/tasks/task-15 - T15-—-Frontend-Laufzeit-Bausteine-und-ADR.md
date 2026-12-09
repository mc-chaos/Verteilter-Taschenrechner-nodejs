---
id: TASK-15
title: T15 — Frontend-Laufzeit-Bausteine und ADR
status: In Progress
assignee: []
created_date: '2026-12-09 22:33'
updated_date: '2026-12-09 23:44'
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

## Comments

<!-- COMMENTS:BEGIN -->
author: judge
created: 2026-12-09 23:44
---
Judge-Votum TASK-15 (Revision c4ffdae, HEAD c4ffdae, Basis d04ca82)

Urteil je AC:

AC #1 - ERFUELLT. ADR-006 (docs/adr/ADR-006-frontend-runtime-decisions.md) entscheidet die drei PROVISIONAL-Anteile: physisches DB-Schema (Z. 32-50, Tabelle calculation, seq BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, request_id UUID UNIQUE, CHECKs), seq-Vergabe ueber Identity beim INSERT mit RETURNING seq (Z. 52-61), MQTT-Reconnect/Retry (Z. 63-81: reconnectPeriod 1000, unbegrenzt, reconnectOnConnackError, resubscribe, clean, QoS 1; expliziter Verzicht auf applikative Retry-Schleife Z. 141-142). Haelt fest, dass der Vertragstext unveraendert bleibt (Z. 125-128, 83-101). Verlinkt in docs/adr/README.md:34. Keine docs/specs/*-Datei im Diff d04ca82..c4ffdae.

AC #2 - ERFUELLT. history-repository.ts traegt die §4-Semantik in der SQL (Z. 47-52: ORDER BY seq DESC LIMIT $1 bzw. WHERE seq < $1 ORDER BY seq DESC LIMIT $2), Mapping seq/result zu Number, created_at zu ISO (Z. 58-67). Tests decken mehr als zehn, genau zehn, weniger als zehn, beforeSeq gleich aktueller seq, beforeSeq kleiner als alle, beforeSeq 0, beforeSeq gleich kleinster seq, Mapping, read-only, frisch, DB-Fehler (history-repository.test.ts, 13 Tests). Nachweis selbst gefuehrt: npx vitest run tests/unit/frontend, 10 Dateien, 100 von 100 bestanden.

AC #3 - ERFUELLT. soap-calculator.ts Z. 35 createClientAsync(options.wsdl, {}, options.endpoint), Z. 38 withTimeout(client.CalculateAsync(request), SOAP_TIMEOUT_MS), Z. 21 SOAP_TIMEOUT_MS ist 5000; Fault/Transportfehler weitergereicht (Z. 59-62). Test laeuft gegen echten lokalen HTTP-Server mit echter WSDL (soap-client.test.ts Z. 19-21 WSDL_PATH, Z. 66 http.createServer) und prueft die 5000-ms-Grenze scharf (Z. 196-204: 4999 ms noch pending, plus eine Millisekunde rejected). 4 Tests bestanden (selbst gefuehrt).

AC #4 - ERFUELLT (auf Verdrahtungsebene). index.ts createFrontendService fuehrt createHistoryRepository (Z. 35), createApp (Z. 36), startResultSubscriber (Z. 37) und listen() (Z. 43-51) zusammen; Abhaengigkeiten injizierbar (Z. 17-22). Siehe Punkt A.

AC #5 - ERFUELLT. app.ts Z. 119-129 aktiviert express.static bei gesetztem publicDir, setHeaders ueberschreibt .js auf application/javascript; rest.yaml Z. 87-123 fordert /, /app.js, /style.css. static-routes.test.ts prueft ausgelieferte Bytes gegen Fixture-Inhalt und Content-Type (4 Tests bestanden). Siehe Punkt D.

AC #6 - ERFUELLT. npx vitest run tests/unit, 16 Dateien, 154 von 154 bestanden (selbst gefuehrt). Kein .skip/.todo/.only (grep leer). Schnittstellen HistoryQuery, HistoryRepository, SoapCalculator, ResultStore, MqttClientLike unveraendert; createApp hat nur einen optionalen publicDir-Parameter dazubekommen (bestehende Aufrufer bleiben kompatibel).

Punkte A-F:

Punkt A (AC #4 nur als Fabrik): Die Fabrik traegt AC #4. Das AC verlangt "verdrahtet den Dienst" (Zusammenfuehrung von listen(), createApp, MQTT-Client und Datenbankverbindung), nicht einen produktiven Bootstrap mit realen Clients. Alle vier Stuecke sind verdrahtet. Der produktive Bootstrap (echtes mqtt.connect, echter pg-Client ueber den Unix-Socket gemaess ADR-006 Z. 99-101, main()-Start) ist in src/frontend nicht vorhanden (grep nach mqtt.connect/new Pool/new Client/main( liefert nichts). Das ist kein AC-#4-Verstoss, aber eine reale Restluecke: der Dienst ist damit noch nicht real startbar. Diese Luecke ist pruefbar TASK-7 (Vertrags-/Abnahmetests gegen den echten Stack) oder einem benannten Folge-Task zuzuordnen (siehe Auflage 2). Konsistent mit TASK-4/TASK-5, die den Dienst bewusst nicht hochfahren.

Punkt B (limit nicht geklemmt): Kein Mangel. Das Repository parameterisiert LIMIT treu (history-repository.ts Z. 47-52); die Garantie "maximal zehn" wird an der REST-Grenze erzwungen (app.ts Z. 97/106 limit 10; rest.yaml HistoryPage maxItems 10). database.md §4 gibt LIMIT als Form vor; die 10 ist die REST-Antwortgarantie. Defense-in-depth (Klemmen im Repository) waere wuenschenswert, ist aber kein AC-Verstoss; kein Test bricht. Nicht blockierender Hinweis.

Punkt C (doppelte Timeout-Huelle): Kein Mangel. Innere Huelle schuetzt den Client (soap-calculator.ts Z. 38), aeussere die App-Grenze (app.ts Z. 60); effektiv min(5000,5000) gleich 5000 ms. Die aeussere Huelle bestand bereits in der Basis d04ca82 und bleibt fuer injizierte Doubles ohne eigene Huelle sinnvoll.

Punkt D (statische Routen und TASK-9): AC #5 erfuellt. Die Routen-Implementierung steht und ist getestet; die echten Assets folgen mit TASK-9 (TASK-9 schreibt ausschliesslich src/frontend/public, kein Express-Routen-AC, bestaetigt in TASK-9-Taskdatei und TASK-5-Judge). src/frontend/public existiert noch nicht, was erwartungsgemaess ist.

Punkt E (Zusammenhang mit TASK-13): TASK-15 liefert die Frontend-Seite des TASK-13-AC-#4-Nachweises (echter SOAP-Transport plus scharf gepruefte 5000-ms-Zeitueberschreitung), aber NICHT den geforderten Cross-Test "Frontend-Client gegen den Backend-Endpoint": soap-client.test.ts ruft einen selbst gehosteten Testserver, nicht den TASK-13-Endpoint. Die Auflage 1 des TASK-13-Judges verlangt ausdruecklich einen solchen Test ("einen Test in tests/, der den Frontend-Client gegen den Backend-Endpoint ueber echten Transport inklusive Timeout ausfuehrt"). Dieser Test kann innerhalb von TASK-15 nicht entstehen, weil der TASK-13-Endpoint nicht in diesem Branch liegt (Basis d04ca82 enthaelt ihn nicht; er liegt im TASK-13-Branch 3ee77bc). Damit bleibt ein Zwischenraum; er ist pruefbar TASK-7 zu ueberlassen (siehe Auflage 1).

Punkt F (Testzahl 25 vs. 26): Kein Committed-Dokument nennt "25". CHANGELOG.md Z. 24 nennt korrekt "26 Frontend-Tests" (13 plus 4 plus 4 plus 5 gleich 26; 74 plus 26 gleich 100). Kein Korrekturbedarf; die Diskrepanz besteht nur in einer fluechtigen Notiz, nicht im Repo.

Vollstaendigkeit der Test-Gate-Nachweise: Vollstaendig fuer AC 1-6. Kein abgeschwaechter, uebersprungener oder aussageloser Test. Die Korrektur 8283269 ist nicht abgeschwaecht: soap-client.test.ts Z. 134-136 prueft toBeDefined, strippt genau die umschliessenden Quotes und vergleicht strikt gegen den WSDL-Wert (calculator.wsdl Z. 116: urn:taschenrechner:calculator:v1#Calculate). Die einzig sachliche Luecke ist der Cross-Stack-Nachweis aus Punkt E.

Gesamtverdikt: PASS MIT AUFLAGEN.

Auflagen (vor Abschluss der Feature-Integration nach main zu erfuellen):

1. TASK-13 AC #4 (Cross-Test): Der geforderte Test "Frontend-Client gegen den Backend-Endpoint ueber echten Transport inklusive 5000-ms-Timeout" wird von TASK-15 nicht geliefert und ist pruefbar TASK-7 (Vertrags-/Abnahmetests) zuzuordnen. TASK-13 AC #4 bleibt unabgehakt, bis ein Test createSoapCalculator gegen den echten Backend-SOAP-Endpoint (TASK-13) ueber echten Transport ausfuehrt und die 5000-ms-Zeitueberschreitung nachweist. Die Merge-Auflage des TASK-13-Judges (Reihenfolge TASK-15 vor TASK-13) bleibt bestehen.

2. Produktiver Bootstrap (Punkt A): Der reale Start (mqtt.connect, pg-Client ueber Unix-Socket, main()-Aufruf von listen()) ist nicht implementiert. Vor der Real-Stack-Abnahme ist dieser Anteil TASK-7 oder einem benannten Folge-Task zuzuordnen; AC #4 ist auf Verdrahtungsebene erfuellt, aber der Dienst wird erst damit real startbar.

Kein Abnahmekriterium wurde abgehakt; der Status wurde nicht geaendert.
---
<!-- COMMENTS:END -->
