# Architektur — Verteilter-Taschenrechner-nodejs

[README](../README.md) → [docs/index.md](index.md) → **architecture.md**

> **Zielarchitektur, kein vollständiger Laufzeitstand:** Die frühere
> Anwendungsimplementierung wurde mit Restart v2 (Epic TASK-64) abgebaut. Im
> Neuaufbau TASK-65 sind Backend und Frontend/WebUI implementiert;
> Authentifizierung und vollständige Laufzeitverdrahtung folgen noch.

## Überblick

Das System trennt Browserzugriff, Berechnung, dauerhafte Speicherung und
asynchrone Nachrichtenübermittlung. Die Browseroberfläche wird vom Frontend
bereitgestellt; sie ist kein eigener Dienst.

## Kontext und Komponenten

| Akteur/Komponente | Verantwortung | Verbindung |
|---|---|---|
| Browser | Eingabe, REST-Anfrage, Ergebnis-Polling und Verlauf | REST mit Frontend |
| Frontend | WebUI, REST, gRPC-Client, SQL-Lesezugriff, MQTT-Abonnement | Backend, PostgreSQL, Mosquitto |
| Backend | Implementierter gRPC-Endpunkt, Arithmetik, SQL-Schreiben, MQTT-Publikation | PostgreSQL, Mosquitto |
| PostgreSQL | Dauerhafte Berechnungshistorie | Unix-Socket |
| Mosquitto | MQTT-Nachrichtenvermittlung | MQTT auf `127.0.0.1:1883` |

```text
Browser ──REST──> Frontend ──gRPC──> Backend
                     │                 ├──SQL──> PostgreSQL
                     │                 └──MQTT─> Mosquitto
                     ├──── SQL ────────────────> PostgreSQL
                     └<── MQTT-Ergebnis ────────┘
```

Im Zielsystem erreicht das Ergebnis den Browser nur über MQTT → Frontend →
REST-Polling. Die gRPC-Antwort trägt nur eine Annahmebestätigung. Das Frontend
liest den Verlauf direkt aus PostgreSQL.

Die WebUI ist als Teil des Frontends implementiert. Der Zielvertrag legt HTTPS
auf Port 8150 fest; die TLS-Entscheidung ist in
[ADR-018](adr/ADR-018-https-tls-webui.md) dokumentiert. Die frühere
Zertifikatserzeugung und Laufzeitverdrahtung wurden mit Restart v2 entfernt.

## Datenmodell und Verträge

Ein Datensatz enthält Operanden, Operator, Ergebnis und Zeitstempel. Die
gemeinsame Ergebnis-Payload enthält außerdem Sequenznummer und `requestId`;
siehe [result.schema.json](specs/result.schema.json).

| Schnittstelle | Vertrag |
|---|---|
| Browser ↔ Frontend | [REST](specs/rest.yaml) |
| Frontend → Backend | [gRPC/Protocol Buffers](specs/calculator.proto) |
| Backend → Mosquitto → Frontend | [MQTT](specs/mqtt.md) |
| Backend schreibt, Frontend liest | [Datenbank](specs/database.md) |

## Betrieb

Die Zielarchitektur sieht Frontend und Backend als Node.js-Prozesse auf dem
Host sowie PostgreSQL und Mosquitto als rootless Podman-Container vor. Backend
und Frontend sind implementiert; Authentifizierung, TLS-Betriebsverdrahtung,
Betriebsskripte und vollständiger Startpfad sind noch nicht wiederhergestellt.

Die Zielentscheidungen sehen PostgreSQL über Unix-Socket/Trust, Mosquitto auf
IPv4-Loopback, HTTPS auf Port 8150 und gRPC auf Port 8151 vor. Sie ändern die
Schnittstellenverträge nicht. Es gibt im Restart-v2-Stand keinen Supervisor,
keine Anwendungs-Bootstraps und keinen vollständigen App-Stack. Der
[TASK-7-Nachweis](nachweise/TASK-7.md) dokumentiert ausschließlich einen
früheren Implementierungsstand.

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
