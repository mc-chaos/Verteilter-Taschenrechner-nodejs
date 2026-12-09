# Architektur — Verteilter-Taschenrechner-nodejs

[README](../README.md) → [docs/index.md](index.md) → **architecture.md**

## Überblick

Das System trennt Browserzugriff, Berechnung, dauerhafte Speicherung und
asynchrone Nachrichtenübermittlung. Die Browseroberfläche wird vom Frontend
bereitgestellt; sie ist kein eigener Dienst.

## Kontext und Komponenten

| Akteur/Komponente | Verantwortung | Verbindung |
|---|---|---|
| Browser | Eingabe, REST-Anfrage, Ergebnis-Polling und Verlauf | REST mit Frontend |
| Frontend (`src/frontend`) | WebUI, REST, SOAP-Client, SQL-Lesezugriff, MQTT-Abonnement | Backend, PostgreSQL, Mosquitto |
| Backend (`src/backend`) | SOAP-Endpunkt, Arithmetik, SQL-Schreiben, MQTT-Publikation | PostgreSQL, Mosquitto |
| PostgreSQL | Dauerhafte Berechnungshistorie | Unix-Socket |
| Mosquitto | MQTT-Nachrichtenvermittlung | MQTT auf `127.0.0.1:1883` |

```text
Browser ──REST──> Frontend ──SOAP──> Backend
                     │                 ├──SQL──> PostgreSQL
                     │                 └──MQTT─> Mosquitto
                     ├──── SQL ────────────────> PostgreSQL
                     └<── MQTT-Ergebnis ────────┘
```

Das aktuelle Ergebnis erreicht den Browser nur über MQTT → Frontend →
REST-Polling. Der SOAP-Response trägt nur eine Annahmebestätigung. Das Frontend
liest den Verlauf direkt aus PostgreSQL.

## Datenmodell und Verträge

Ein Datensatz enthält Operanden, Operator, Ergebnis und Zeitstempel. Die
gemeinsame Ergebnis-Payload enthält außerdem Sequenznummer und `requestId`;
siehe [result.schema.json](specs/result.schema.json).

| Schnittstelle | Vertrag |
|---|---|
| Browser ↔ Frontend | [REST](specs/rest.yaml) |
| Frontend → Backend | [WSDL](specs/calculator.wsdl) |
| Backend → Mosquitto → Frontend | [MQTT](specs/mqtt.md) |
| Backend schreibt, Frontend liest | [Datenbank](specs/database.md) |

## Betrieb

Frontend und Backend laufen als Node.js-Prozesse auf dem Host. PostgreSQL und
Mosquitto laufen als rootless Podman-Container. Migrationen und die
Broker-Konfiguration befinden sich unter `config/`; Betriebsabläufe gehören
unter `scripts/`.

PostgreSQL bleibt über Unix-Socket mit Trust-Authentifizierung ohne Passwort
angebunden. MQTT bleibt unter `127.0.0.1:1883`. Die Containerisierung der
Infrastrukturdienste verändert keine Schnittstellenverträge.

## Laufzeitverzeichnisse

Unter der Git-Wurzel liegen Laufzeit- und Arbeitsverzeichnisse:

| Verzeichnis | Zweck |
|---|---|
| `var/` | Persistente Laufzeitdaten und PostgreSQL-Socket |
| `tmp/` | Temporäre Laufzeit- und Arbeitsdateien |
| `.tools/` | Projektlokale Werkzeuge |
| `worktrees/` | Taskbezogene Git-Worktrees |

Diese Verzeichnisse sollen durch `.gitignore` ausgeschlossen sein. TASK-3
liefert die entsprechenden Ignore-Regeln; bis dahin wird hier kein vollständiger
Ausschluss behauptet.

## Fehlerverhalten und Sicherheitsgrenzen

Ein Backend-Ausfall führt nach dem festgelegten Zeitfenster zur Timeout-Meldung.
Ein Broker-Ausfall darf den Start des Frontends und die Anzeige des vorhandenen
Verlaufs nicht verhindern. Ein Datenbankausfall darf keine erfundenen
Verlaufseinträge erzeugen.

Das System ist für lokalen Einzelbenutzerbetrieb spezifiziert. Authentifizierung,
Nutzerkonten, personenbezogene Datenspeicherung und Audit-Logs sind nicht
vorgesehen.

## Architekturentscheidungen

- [ADR-001 — Node.js-Version auf dem Host](adr/ADR-001-node22-host.md)
- [ADR-002 — Rootless Podman für PostgreSQL und Mosquitto](adr/ADR-002-rootless-infrastructure.md)
- [ADR-003 — Tests unter `tests/`](adr/ADR-003-centralized-tests.md)
- [ADR-004 — lokale Merge-Integration ohne Remote](adr/ADR-004-local-merge.md)
