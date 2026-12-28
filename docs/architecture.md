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

Die WebUI-Assets liegen unter `src/frontend/public`. Der produktive
Frontend-Bootstrap übergibt dieses Verzeichnis als `publicDir`, sodass die
WebUI vom Frontend-Dienst über HTTPS auf Port 8150 ausgeliefert wird. Für
die Entwicklung wird ein selbstsigniertes Zertifikat unter `config/tls/`
verwendet; im Betrieb werden Zertifikat und Schlüssel über `TLS_CERT_PATH`
und `TLS_KEY_PATH` angegeben (siehe
[ADR-018](adr/ADR-018-https-tls-webui.md)).

## Datenmodell und Verträge

Ein Datensatz enthält Operanden, Operator, Ergebnis und Zeitstempel. Die
gemeinsame Ergebnis-Payload enthält außerdem Sequenznummer und `requestId`;
siehe [result.schema.json](specs/result.schema.json).

| Schnittstelle | Vertrag |
|---|---|
| Browser ↔ Frontend | [REST](specs/rest.yaml) |
| Frontend → Backend | WSDL |
| Backend → Mosquitto → Frontend | [MQTT](specs/mqtt.md) |
| Backend schreibt, Frontend liest | [Datenbank](specs/database.md) |

## Betrieb

Frontend und Backend sind für Node.js-Prozesse auf dem Host vorgesehen.
PostgreSQL und Mosquitto laufen als rootless Podman-Container. Migrationen und
die Broker-Konfiguration befinden sich unter `config/`; die Betriebsabläufe
liegen unter `scripts/`.

PostgreSQL bleibt über Unix-Socket mit Trust-Authentifizierung ohne Passwort
angebunden. Mosquitto wird ausschließlich an IPv4-Loopback auf Port 1883
gebunden. Der Frontend-Dienst verwendet HTTPS auf Port 8150; der
SOAP-Endpoint lauscht auf Port 8081 unter `/soap/calculator`. Die
Containerisierung der Infrastrukturdienste verändert keine
Schnittstellenverträge.

Der Laufzeit-Supervisor in `scripts/run.sh` startet PostgreSQL und Mosquitto
sowie die beiden `index.ts`-Einstiegspunkte. Bei direkter Ausführung rufen
diese ihre Bootstrap-Module auf: Das Backend startet SOAP auf Port 8081 unter
`/soap/calculator`; das Frontend startet REST und die WebUI über HTTPS auf
Port 8150.
PostgreSQL wird über den Unix-Socket mit Trust-Authentifizierung angesprochen.
Der MQTT-Broker und die ausgehende SOAP-Verbindung sind auf Loopback begrenzt.
Die Bootstraps lesen `BACKEND_PORT`, `FRONTEND_PORT`, `PGHOST`, `PGPORT`,
`PGUSER`, `PGDATABASE`, `MQTT_URL` und frontendseitig `BACKEND_SOAP_URL`.
Die Konfigurationsprüfungen und Tests gegen den echten Stack sind im
[TASK-7-Nachweis](nachweise/TASK-7.md) dokumentiert.

## Laufzeitverzeichnisse

Unter der Git-Wurzel liegen Laufzeit- und Arbeitsverzeichnisse:

| Verzeichnis | Zweck |
|---|---|
| `tmp/` | PostgreSQL-Daten und -Socket sowie temporäre Laufzeitdateien |
| `.tools/` | Projektlokale Werkzeuge |
| `worktrees/` | Taskbezogene Git-Worktrees |

Diese Laufzeit- und Arbeitsverzeichnisse werden durch die Projektregeln von
Git ausgeschlossen. Der Socket-Pfad bleibt unter der Git-Wurzel, damit die
Grenze für Unix-Socket-Pfade eingehalten werden kann.

## Fehlerverhalten und Sicherheitsgrenzen

Ein Backend-Ausfall führt nach dem festgelegten Zeitfenster zur Timeout-Meldung.
Ein Broker-Ausfall darf den Start des Frontends und die Anzeige des vorhandenen
Verlaufs nicht verhindern. Ein Datenbankausfall darf keine erfundenen
Verlaufseinträge erzeugen.

Das System ist für lokalen Mehrbenutzerbetrieb mit verpflichtender
Authentifizierung spezifiziert. Nutzerkonten, Sitzungen und die Zuordnung
von Berechnungen zu Nutzern sind vorgesehen. Speicherung von IP-Adressen und
Audit-Logs sind nicht vorgesehen.

## Architekturentscheidungen

- [ADR-001 — Node.js-Version auf dem Host](adr/ADR-001-node22-host.md)
- [ADR-002 — Rootless Podman für PostgreSQL und Mosquitto](adr/ADR-002-rootless-infrastructure.md)
- [ADR-003 — Tests unter `tests/`](adr/ADR-003-centralized-tests.md)
- [ADR-004 — lokale Merge-Integration ohne Remote (abgelöst durch ADR-019)](adr/ADR-004-local-merge.md)
- [ADR-019 — PR-Workflow, Remote-Synchronisation und lokaler main-Schutz](adr/ADR-019-pr-workflow-und-remote-sync.md)
