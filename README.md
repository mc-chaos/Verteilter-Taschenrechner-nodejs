# Verteilter-Taschenrechner-nodejs

Lokale Demo-Anwendung für die vier Grundrechenarten auf ganzen Zahlen. Das
Frontend kommuniziert per REST mit dem Browser, ruft das Backend per SOAP auf
und empfängt Ergebnisse asynchron über MQTT. PostgreSQL speichert den
Berechnungsverlauf.

## Status

Version `0.1.0`.

Die Workspaces, Schnittstellenkerne, WebUI-Assets und Betriebsskripte sind
vorhanden. Die Betriebsskripte starten PostgreSQL und Mosquitto; `run.sh`
startet anschließend die Module `src/backend/src/index.ts` und
`src/frontend/src/index.ts`. In diesem Stand exportieren diese Module
Abhängigkeits-Fabriken, starten aber selbst keine HTTP-Dienste. Die produktiven
Bootstrap-Dateien sind in diesem Arbeitsstand nicht vorhanden. Deshalb ist die
Anwendung über `run.sh` noch nicht als startbarer Gesamtdienst belegt.
Anforderungen und Akzeptanzkriterien:
[docs/requirements/REQUIREMENTS.md](docs/requirements/REQUIREMENTS.md).

## Voraussetzungen und Entscheidungen

- Node.js `>=22.23.1 <25` auf dem Host und npm; Node.js `v24.23.0` wurde
  zusätzlich getestet. Details: [ADR-001](docs/adr/ADR-001-node22-host.md).
- TypeScript mit `strict`; Projektwerkzeuge werden lokal installiert, nicht
  global.
- Rootless Podman für PostgreSQL und Mosquitto.
- PostgreSQL-Verbindung über Unix-Socket mit Trust-Authentifizierung und ohne
  Passwort.
- Mosquitto wird ausschließlich an die IPv4-Loopback-Adresse und Port 1883
  gebunden.
- SOAP-Endpoint: Port 8081, Pfad `/soap/calculator`; Frontend-HTTP-Port: 8080.

Die Gründe für Abweichungen zur Referenz sind in
[docs/adr/](docs/adr/README.md) dokumentiert.

## Projektstruktur

| Pfad | Inhalt |
|---|---|
| `src/frontend/` | Frontend-Workspace |
| `src/backend/` | Backend-Workspace |
| `config/` | Migrationen und Mosquitto-Konfiguration |
| `tests/` | Sämtliche Tests |
| `scripts/` | Betrieb und Prozessstart |
| `docs/` | Anforderungen, Verträge und Projektdokumentation |

Die WebUI wird vom Frontend bereitgestellt und ist kein eigener Dienst.

## Vorbereitung, Start und Prüfungen

Die Skripte prüfen und bereiten die Laufzeitumgebung vor. `setup.sh` startet
PostgreSQL und Mosquitto und wendet die Migrationen an; `db-migrate.sh` kann
Migrationen separat anwenden. `doctor.sh` prüft Voraussetzungen und
Konfiguration, `smoke-runtime.sh` prüft PostgreSQL über den Unix-Socket sowie
einen MQTT-Roundtrip.

```bash
bash scripts/doctor.sh
bash scripts/setup.sh
bash scripts/run.sh
```

Wegen der fehlenden produktiven Bootstrap-Dateien startet `run.sh` im
gegenwärtigen Quellstand keine HTTP-Dienste. Die Fabriken in den beiden
`index.ts`-Dateien bleiben für die Dienstverdrahtung vorgesehen.

Die verfügbaren Projektprüfungen sind:

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run format:check
```

Die Node-24-Prüfung mit `npm test` ist in
[ADR-001](docs/adr/ADR-001-node22-host.md) festgehalten. Für eine separate
Migrationsausführung steht `bash scripts/db-migrate.sh` zur Verfügung.

## Dokumentation

Einstieg: **[docs/index.md](docs/index.md)**.

Anker-Kette: [README.md](README.md) → [docs/index.md](docs/index.md) →
[docs/PROJECT.md](docs/PROJECT.md).

Weitere Themen: [Architektur](docs/architecture.md) ·
[Tests](docs/testing.md) · [Sicherheit](docs/security.md) ·
[Workflow](docs/workflow.md) · [Changelog](CHANGELOG.md).

## Mitwirken

Änderungen laufen in taskbezogenen Branches und Worktrees. Dieses Repository
hat kein Git-Remote; die Integration erfolgt nach bestandenen Gates lokal mit
`git merge --no-ff`. Verbindliche Regeln stehen in [AGENTS.md](AGENTS.md).
