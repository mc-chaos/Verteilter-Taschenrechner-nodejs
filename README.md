# Verteilter-Taschenrechner-nodejs

Lokale Demo-Anwendung für die vier Grundrechenarten auf ganzen Zahlen. Das
Frontend kommuniziert per REST mit dem Browser, ruft das Backend per gRPC auf
und empfängt Ergebnisse asynchron über MQTT. PostgreSQL speichert den
Berechnungsverlauf.

## Status

Version `0.1.0`.

`run.sh` startet PostgreSQL und Mosquitto sowie die Backend- und
Frontend-Dienste. Das Backend stellt den gRPC-Dienst auf Port 8151 bereit;
das Frontend stellt die WebUI und REST-Schnittstelle über HTTPS auf
Port 8150 bereit. Die lokale WebUI ist unter `https://localhost:8150`
erreichbar.
Die Tests gegen den echten Stack und ihre
Ergebnisse sind im [TASK-7-Nachweis](docs/nachweise/TASK-7.md) festgehalten.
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
- Backend-gRPC: Port 8151; Frontend-HTTPS-Port: 8150.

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

Die WebUI wird vom Frontend über HTTPS bereitgestellt und ist kein eigener
Dienst. Details zu den Zertifikaten stehen in
[ADR-018](docs/adr/ADR-018-https-tls-webui.md).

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

`run.sh` startet die Anwendungsdienste über die `index.ts`-Einstiegspunkte,
die ihre Bootstrap-Verdrahtung bei direkter Ausführung aufrufen.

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
Die gesamte Suite umfasst 275 Tests in 22 Dateien. Darunter sind 55
Vertragstests und 13 Abnahmetests gegen den echten Stack; gezielte Befehle und
Ergebnisse stehen in [testing.md](docs/testing.md).
Die Robot-Auth-Suite gegen den echten Stack startet mit
`scripts/run-robot.sh`; Voraussetzungen und Ausgaben stehen ebenfalls in
[testing.md](docs/testing.md#robot-auth-suite).

## Dokumentation

Einstieg: **[docs/index.md](docs/index.md)**.

Anker-Kette: [README.md](README.md) → [docs/index.md](docs/index.md) →
[docs/PROJECT.md](docs/PROJECT.md).

Weitere Themen: [Architektur](docs/architecture.md) ·
[Tests](docs/testing.md) · [Sicherheit](docs/security.md) ·
[Schwachstellen melden](SECURITY.md) ·
[Workflow](docs/workflow.md) · [Changelog](CHANGELOG.md).

## Mitwirken

Änderungen laufen in taskbezogenen Branches und Worktrees. Dieses Repository
nutzt Branches und Pull Requests nach `origin/main`: Branch pushen, Pull
Request nach bestandenen Gates mergen und danach lokal mit
`git pull --ff-only origin main` synchronisieren. Vor dem Start eines neuen
Meilensteins müssen `git fetch origin` und
`git rev-list --left-right --count origin/main...main` ausgeführt werden; die
zweite Ausgabe muss `0\t0` sein. Details stehen im
[Workflow](docs/workflow.md). Verbindliche Regeln stehen in
[AGENTS.md](AGENTS.md).
