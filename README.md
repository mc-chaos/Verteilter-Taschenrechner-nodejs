# Verteilter-Taschenrechner-nodejs

Dokumentation und Prozesswerkzeuge für den verteilten Taschenrechner.
Anforderungen und Schnittstellenverträge beschreiben das vorgesehene System.

## Status

Version `0.1.0`.

**Restart v2:** Das Backend des Rechners ist im Rahmen von TASK-65 wieder
implementiert: gRPC-Endpunkt, Arithmetik, Datenbank-Schreiben und
MQTT-Publikation. Das Ergebnis wird ausschließlich über MQTT übermittelt, nie
in der gRPC-Antwort. Die Frontend/WebUI-Implementierung, Authentifizierung und
Betriebsskripte folgen in TASK-65.3/65.4; ein vollständiger App-Startpfad ist
noch nicht vorhanden. Anforderungen, Verträge und ADRs bleiben die gültige
Grundlage.
Anforderungen und Akzeptanzkriterien:
[docs/requirements/REQUIREMENTS.md](docs/requirements/REQUIREMENTS.md).

## Voraussetzungen und Entscheidungen

- Node.js `>=22.23.1 <25` auf dem Host und npm; Node.js `v24.23.0` wurde
  zusätzlich getestet. Details: [ADR-001](docs/adr/ADR-001-node22-host.md).
- Die übrigen Laufzeit- und Betriebsentscheidungen beschreiben den
  vorgesehenen Zielstand, nicht eine derzeit vorhandene Anwendung.

Die Gründe für Abweichungen zur Referenz sind in
[docs/adr/](docs/adr/README.md) dokumentiert.

## Repository-Inhalt

| Pfad | Inhalt |
|---|---|
| `docs/` | Anforderungen, Verträge und Projektdokumentation |
| `src/` | npm-Workspaces Frontend/Backend; Backend implementiert |
| `tests/` | REST-/gRPC-/MQTT-/DB-/WebUI-Vertragstests, Unit-/WebUI- sowie Prozess- und Hook-Tests |
| `scripts/` | Verbliebene Prozesswerkzeuge |
| `.githooks/`, `.github/` | Hooks und CI-Konfiguration |

## Verbliebene Prüfungen

Ein vollständiger Startpfad für die Anwendungsdienste ist noch nicht vorhanden.
Die Prüfungen umfassen:

```bash
npm test
npm run build
npm run lint
npm run typecheck
npm run format:check
```

`npm test` führt Backend-, Prozess-, Vertrags- und WebUI-Tests aus. Der Lauf
ist bis zur Frontend-Implementierung in TASK-65.3.2 nur wegen fehlender
Frontend-Module rot. Die zehn Auth-Fälle sind bis TASK-65.4.2 `it.todo` und
verursachen keinen Fehlschlag. Details stehen in
[testing.md](docs/testing.md).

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
