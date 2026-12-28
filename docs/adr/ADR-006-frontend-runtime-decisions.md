# ADR-006: Physisches Datenbankschema und Frontend-Laufzeitentscheidungen

> Die Datenbank- und MQTT-Entscheidungen bleiben Teil des Zielstands. Die
> Implementierung und zugehörigen Laufzeitartefakte wurden mit Restart v2
> entfernt; dieser akzeptierte ADR belegt keine aktuell laufenden Dienste.

## Datum und Autor

- **Datum:** 2026-12-09
- **Autor:** Governance

## Task-ID

`TASK-15`

## Status

`accepted`

## Kontext

Die Verträge delegieren an eine ADR das physische Schema der PostgreSQL-
Datenbank, den physischen Mechanismus für `seq` sowie das Reconnect- und
Wiederholungsverhalten des MQTT-Subscribers. Die Vorschläge und Grenzen stehen
in [`database.md`](../specs/database.md), [`mqtt.md`](../specs/mqtt.md) und
[`result.schema.json`](../specs/result.schema.json). PostgreSQL wird über den
Unix-Socket mit Trust-Authentifizierung und ohne Passwort angesprochen.

Der Frontend-Kern verwendet bereits `seq > lastSeq` zur Deduplizierung und
abonniert `taschenrechner/result` mit QoS 1. Diese ADR entscheidet nur die
delegierten physischen und betrieblichen Punkte; sie ändert keine festgelegte
Semantik und keinen Vertragstext.

## Entscheidung

### Physisches Datenbankschema

Das in `database.md`, Abschnitt 2, vorgeschlagene Schema wird übernommen:

- Datenbank `taschenrechner`, Tabelle `calculation`.
- `seq BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`.
- `request_id UUID NOT NULL UNIQUE`.
- `operand_a` und `operand_b` als `INTEGER NOT NULL`, jeweils mit
  `CHECK (... BETWEEN 1 AND 9999)`.
- `operator TEXT NOT NULL` mit `CHECK (operator IN ('+','-','*','/'))`.
- `result BIGINT NOT NULL` mit `CHECK (result BETWEEN -9998 AND 99980001)`.
- `created_at TIMESTAMPTZ NOT NULL`.
- Es werden keine zusätzlichen Indizes angelegt. Der Primärschlüssel auf
  `seq` unterstützt die History-Abfrage nach absteigender `seq`; die
  Eindeutigkeit von `request_id` wird durch den UNIQUE-Constraint gesichert.

Das Migration-SQL liegt wie im Datenbankvertrag vorgesehen unter `config/`
und wird durch Projektbetrieb angewendet. DDL wird nicht zur Laufzeit
ausgeführt.

### Vergabe von `seq`

Die Datenbank vergibt `seq` durch die Identity-Spalte beim INSERT. Das Backend
liest den Wert mit `RETURNING seq` aus dem eingefügten Datensatz und verwendet
diesen Wert für den MQTT-Payload. Es gibt keinen prozesslokalen Zähler und
keine vom Frontend vergebene Sequenz.

Damit bleibt `seq` eine dauerhafte Identität des gespeicherten Datensatzes und
bleibt über Backend-Neustarts hinweg streng steigend. Zurückgerollte INSERTs
können Lücken erzeugen; doppelte `seq`-Werte verhindert der Primärschlüssel.

### MQTT-Reconnect und Retry

Der Frontend-Service startet seinen MQTT-Client asynchron, ohne den Start des
HTTP-Dienstes oder den Zugriff auf den Datenbankverlauf von der
Broker-Verfügbarkeit abhängig zu machen. Der Client verwendet:

- `reconnectPeriod: 1000` Millisekunden und unbegrenzte Wiederholungen,
- `reconnectOnConnackError: true`, damit auch eine Verbindung, die mit einem
  CONNACK-Fehler abgelehnt wurde, erneut versucht wird,
- `resubscribe: true`, damit der Client nach der Wiederverbindung das Topic
  erneut abonniert,
- eine nicht persistente Sitzung (`clean: true`).

Beim Start und nach Wiederverbindungen abonniert der Dienst ausschließlich
`taschenrechner/result` mit QoS 1. Die Sitzung stellt während der
Unterbrechung verpasste Nachrichten nicht nachträglich zu. Der persistierte
Datenbankverlauf bleibt die Quelle für History; ein verpasstes MQTT-Ergebnis
wird nicht aus der Datenbank in den flüchtigen aktuellen Ergebnisspeicher
rekonstruiert.

## Unveränderliche Semantik

- Ein gespeicherter Datensatz enthält Operand A und B, Operator, Ergebnis und
  Zeitstempel. Jeder akzeptierte Request wird genau einmal persistiert; es
  gibt keine UPDATE- oder DELETE-Operationen.
- `seq` ist die dauerhafte Identität des Datensatzes: streng steigend über
  Backend-Neustarts, Lücken sind zulässig, Duplikate nicht.
- History liefert höchstens zehn Datensätze, absteigend nach `seq`. Bei
  gesetztem `beforeSeq` enthält sie nur Datensätze mit `seq < beforeSeq`;
  damit wird das gerade angezeigte Ergebnis ausgeschlossen.
- MQTT verwendet weiterhin Topic `taschenrechner/result`, QoS 1, `retain:
  false` und das bestehende Payload-Schema. Der Frontend-Service verwirft
  ungültige Nachrichten sowie Nachrichten mit `seq <= lastSeq`.
- Der Ergebniszustand bleibt flüchtig und beginnt bei jedem Frontend-Neustart
  mit `latest: null` und `lastSeq: 0`. MQTT-Ausfälle verhindern weder den
  Frontend-Start noch die Anzeige des vorhandenen DB-Verlaufs.
- Die PostgreSQL-Verbindung verwendet weiterhin ausschließlich den
  projektinternen Unix-Socket mit Trust-Authentifizierung. Es gibt kein
  Passwort und keine TCP-Host-Verbindung.

## Konsequenzen

- Positiv: Das vorgeschlagene relationale Schema passt zu den bestehenden
  Schreib- und History-Abfragen. Der Primärschlüssel stellt die
  History-Sortierung bereit; es wird kein unnötiger zusätzlicher Index
  eingeführt.
- Positiv: Eine datenbankgenerierte Identity überlebt Backend-Neustarts und
  erlaubt die im Vertrag vorgesehenen Lücken ohne Duplikate.
- Positiv: Automatischer Reconnect und erneutes Abonnieren stellen die
  Ergebnisannahme nach Broker-Ausfällen wieder her, ohne den Frontend-Start
  oder die DB-basierte History zu blockieren.
- Negativ: Während ein Subscriber getrennt ist, wird der aktuelle flüchtige
  Ergebniszustand nicht um verpasste MQTT-Nachrichten ergänzt. Die History
  bleibt verfügbar, aber der aktuelle Ergebniszustand wird nicht aus ihr
  rekonstruiert.
- Risiko: Wiederholte Verbindungsversuche im Sekundentakt erzeugen während
  eines längeren Broker-Ausfalls fortlaufend lokale Verbindungsversuche; dies
  ist auf den einzelnen lokalen Subscriber begrenzt.
- Umsetzung: Die Frontend- und Backend-Verdrahtung in `src/**` übernimmt die
  Rolle `smith`; Tests in `tests/**` übernimmt `prover`. Das Migration-SQL
  unter `config/` fällt in den Schreibbereich von `warden`; das Anwenden der
  Migration gehört zum Projektbetrieb.
- Vertragsgrenze: Diese ADR entscheidet ausschließlich die genannten
  PROVISIONAL-Anteile. Der Text von `docs/specs/database.md`,
  `docs/specs/mqtt.md`, `docs/specs/result.schema.json` und den übrigen
  Verträgen bleibt ausdrücklich unverändert.

## Alternativen

- Prozesslokaler Zähler für `seq` — verworfen, weil er bei einem
  Backend-Neustart zurückgesetzt werden könnte und damit die festgelegte
  Neustart-stabile Ordnung und Deduplizierung verletzt.
- Andere Tabellen- und Spaltennamen oder zusätzliche Indizes — verworfen,
  weil der vorgeschlagene Primärschlüssel die History-Abfrage abdeckt und die
  bestehenden Service-Verträge keine weiteren Indizes benötigen.
- Persistente MQTT-Sitzung mit Offline-Nachlieferung — verworfen, weil
  verpasste MQTT-Ergebnisse nicht als aktuelles Ergebnis wiederhergestellt
  werden sollen; die Datenbank ist die maßgebliche History-Quelle.
- Eigene Retry-Schleife in der Anwendungslogik — verworfen, weil der gewählte
  MQTT-Client automatische Wiederverbindung und erneutes Abonnieren unterstützt.

## Abgrenzung

Weitere an anderer Stelle delegierte REST-Entscheidungen, darunter die
REST-Polling- und Frontend-Parameter, werden durch diese ADR nicht geändert.
Die History-Abfrage richtet sich nach der festgelegten Semantik in
`database.md`, Abschnitt 4; der Vertragstext bleibt bestehen.

## Referenzen

- [TASK-15](../../backlog/tasks/task-15%20-%20T15-—-Frontend-Laufzeit-Bausteine-und-ADR.md)
- [Datenbankvertrag](../specs/database.md)
- [MQTT-Vertrag](../specs/mqtt.md)
- [Ergebnis-Payload](../specs/result.schema.json)
- [REST-Vertrag](../specs/rest.yaml)
- [Requirements: System und Datenfluss, FR-14 bis FR-16](../requirements/REQUIREMENTS.md)
- [MQTT.js 5.17.0 — Reconnect und resubscribe](https://github.com/mqttjs/MQTT.js/blob/v5.17.0/README.md#about-reconnection)
