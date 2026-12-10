# Verteilter-Taschenrechner-nodejs — Projektübersicht

[README](../README.md) → [docs/index.md](index.md) → **PROJECT.md**

## Kurzbeschreibung

Lokale, verteilte Demo-Anwendung für die vier Grundrechenarten auf ganzen
Zahlen. Sie besteht aus Frontend, Backend, PostgreSQL und Mosquitto.

| Feld | Wert |
|---|---|
| Projektname | `Verteilter-Taschenrechner-nodejs` |
| Version | `0.1.0` |
| Status | Schnittstellenkerne, WebUI-Assets und Betriebsskripte sind vorhanden; der Gesamtdienst ist über den derzeitigen Startpfad noch nicht startbar |
| Repository | Lokales Repository ohne Git-Remote |
| Laufzeitentscheidung | Node.js `>=22.23.1 <25` auf dem Host; Node.js `v24.23.0` getestet |
| Startdatum / Zieltermin | Nicht festgelegt |

## Zweck, Ziele und Abgrenzung

Das Projekt demonstriert verteilte Verarbeitung und asynchrone Ergebniszustellung
über REST, SOAP, PostgreSQL und MQTT.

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
Browser ──REST──> Frontend ──SOAP──> Backend
                     │                 ├──SQL──> PostgreSQL
                     │                 └──MQTT─> Mosquitto
                     ├──── SQL ────────────────> PostgreSQL
                     └<── MQTT-Ergebnis ────────┘
```

Die Oberfläche wird durch das Frontend ausgeliefert. Das Frontend liest den
Verlauf direkt aus PostgreSQL. Die SOAP-Antwort ist eine Bestätigung und enthält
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
gebunden. Die Anwendungen laufen als Host-Prozesse. Frontend-HTTP verwendet
Port 8080; der SOAP-Endpoint verwendet Port 8081 und den Pfad
`/soap/calculator`. Begründungen siehe [ADRs](adr/README.md).

Die Betriebswerkzeuge sind `scripts/doctor.sh`, `scripts/setup.sh`,
`scripts/db-migrate.sh`, `scripts/run.sh` und `scripts/smoke-runtime.sh`.
`setup.sh` richtet die Container ein und wendet Migrationen an. `run.sh`
startet PostgreSQL und Mosquitto und führt anschließend die beiden
`index.ts`-Module aus. Diese Module exportieren in diesem Quellstand
Dienstfabriken, starten aber selbst keine HTTP-Dienste; produktive
Bootstrap-Dateien sind hier nicht vorhanden. Der Gesamtdienst ist damit über
den dokumentierten Startpfad nicht startbar.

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
