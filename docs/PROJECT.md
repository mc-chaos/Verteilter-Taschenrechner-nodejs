# Verteilter-Taschenrechner-nodejs — Projektübersicht

[README](../README.md) → [docs/index.md](index.md) → **PROJECT.md**

## Kurzbeschreibung

Lokale, verteilte Demo-Anwendung für die vier Grundrechenarten auf ganzen
Zahlen. Sie besteht aus Frontend, Backend, PostgreSQL und Mosquitto.

| Feld | Wert |
|---|---|
| Projektname | `Verteilter-Taschenrechner-nodejs` |
| Version | `0.1.0` |
| Status | Der Startpfad startet PostgreSQL, Mosquitto sowie die Frontend- und Backend-Dienste |
| Repository | GitHub-Remote `origin`; Integration über Pull Requests nach `main` |
| Laufzeitentscheidung | Node.js `>=22.23.1 <25` auf dem Host; Node.js `v24.23.0` getestet |
| Startdatum / Zieltermin | Nicht festgelegt |

## Zweck, Ziele und Abgrenzung

Das Projekt demonstriert verteilte Verarbeitung und asynchrone Ergebniszustellung
über REST, gRPC, PostgreSQL und MQTT.

Ziele:

- Die fachlichen Anforderungen und Protokollverträge aus
  [REQUIREMENTS](requirements/REQUIREMENTS.md) und
  [SPECS](SPECS.md) erfüllen.
- Den Verlauf dauerhaft in PostgreSQL halten und das aktuelle Ergebnis
  ausschließlich über MQTT zum Browser liefern.
- Host-Prozesse und rootless Podman-Dienste mit den beschriebenen
  Betriebsbedingungen verwenden.

Nicht-Ziele: weitere Rechenoperationen, Gleitkommawerte, Mehrbenutzerbetrieb,
Cloudbetrieb, zusätzliche UI-Sprachen, Nutzerkonten oder Auditlogging.

## Komponenten und Datenfluss

```text
Browser ──REST──> Frontend ──gRPC──> Backend
                     │                 ├──SQL──> PostgreSQL
                     │                 └──MQTT─> Mosquitto
                     ├──── SQL ────────────────> PostgreSQL
                     └<── MQTT-Ergebnis ────────┘
```

Die Oberfläche wird durch das Frontend ausgeliefert. Das Frontend liest den
Verlauf direkt aus PostgreSQL. Die gRPC-Antwort ist eine Bestätigung und enthält
kein Ergebnis. Details stehen in [architecture.md](architecture.md).

## Struktur

| Pfad | Inhalt |
|---|---|
| `src/frontend/` | Frontend-Workspace |
| `src/backend/` | Backend-Workspace |
| `config/` | Datenbankmigrationen und Mosquitto-Konfiguration |
| `tests/` | Sämtliche Tests |
| `scripts/` | Betriebs- und Startskripte |
| `docs/` | Anforderungen, Verträge und Projektdokumentation |

## Stack und Betrieb

| Bereich | Festlegung |
|---|---|
| Sprache | TypeScript mit `strict` |
| Laufzeit | Node.js `>=22.23.1 <25` auf dem Host |
| Paketverwaltung | npm; keine globalen Installationen |
| HTTP-Framework | Express 5.3.0 |
| Qualität | ESLint und Prettier |
| Tests | Vitest; Ablage ausschließlich unter `tests/` |
| Datenbank | PostgreSQL, rootless Podman |
| MQTT-Broker | Mosquitto, rootless Podman |

Die konkreten npm-Abhängigkeiten sind in den Projektmanifests und im Lockfile
festgelegt.

PostgreSQL wird über den Unix-Socket mit Trust-Authentifizierung ohne Passwort
erreicht. Mosquitto wird ausschließlich an IPv4-Loopback auf Port 1883
gebunden. Die Anwendungen laufen als Host-Prozesse. Das Frontend verwendet
HTTPS auf Port 8150; der gRPC-Dienst des Backends verwendet Port 8151.
Für die Entwicklung erzeugt das Setup ein selbstsigniertes Zertifikat unter
`config/tls/`; im Betrieb werden Zertifikat und Schlüssel über
`TLS_CERT_PATH` und `TLS_KEY_PATH` angegeben
([ADR-018](adr/ADR-018-https-tls-webui.md)).
Begründungen siehe [ADRs](adr/README.md).

Die Betriebswerkzeuge sind `scripts/doctor.sh`, `scripts/setup.sh`,
`scripts/db-migrate.sh`, `scripts/run.sh`, `scripts/smoke-runtime.sh` und
`scripts/clean-tmp.sh`. `setup.sh` richtet die Container ein und wendet
Migrationen an. `run.sh` startet PostgreSQL über den Unix-Socket mit
Trust-Authentifizierung und Mosquitto auf Loopback. Anschließend startet es
die beiden Node.js-Dienste: Das Backend stellt den gRPC-Dienst auf Port 8151
bereit; das Frontend stellt REST und die WebUI über HTTPS auf Port 8150 bereit.
`clean-tmp.sh` zeigt Scratch-Einträge
älter als 60 Minuten an und löscht sie nur mit `--apply`; Einzelheiten und
Sicherheitsgrenzen stehen unter [Observability](observability.md).

Die Bootstraps lesen `BACKEND_GRPC_PORT` beziehungsweise `FRONTEND_PORT`,
`PGHOST`, `PGPORT`, `PGUSER`, `PGDATABASE` und `MQTT_URL`. Das Frontend liest
zusätzlich `BACKEND_GRPC_ADDRESS`. PostgreSQL-Verbindungen erfordern einen
absoluten Socket-Pfad; gesetzte `PGPASSWORD`- oder `PGPASSFILE`-Variablen
führen zum Abbruch. `MQTT_URL` und `BACKEND_GRPC_ADDRESS` müssen auf Loopback
zeigen. Details und Stack-Nachweise stehen in
[TASK-7-Nachweis](nachweise/TASK-7.md).

## Qualität

Die Tests liegen unter `tests/`; TypeScript wird im strikten Modus geprüft.
Linting und Formatierung erfolgen mit ESLint und Prettier. Die Befehle sind
`npm test`, `npm run lint`, `npm run typecheck`, `npm run build` und
`npm run format:check`. Die Projektentscheidungen stehen im
[ADR-Index](adr/README.md).

## Offene Angaben

Nicht aus der Spezifikation ableitbar sind Projektverantwortliche, Termine,
organisatorische Stakeholder und eine CI-Plattform. Diese Angaben bleiben
offen, bis sie bestätigt sind. Abhängigkeitsversionen stehen in den
Projektmanifests und im Lockfile.

## Referenzen

- [Fachliche Anforderungen](requirements/REQUIREMENTS.md)
- [Spezifikationsübersicht](SPECS.md)
- [Architektur](architecture.md)
- [Dokumentationsindex](index.md)
