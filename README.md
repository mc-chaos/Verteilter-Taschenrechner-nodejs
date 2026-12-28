# Verteilter-Taschenrechner-nodejs

Dokumentation und Prozesswerkzeuge für den verteilten Taschenrechner.
Anforderungen und Schnittstellenverträge beschreiben das vorgesehene System.

## Status

Version `0.1.0`.

**Restart v2:** Die Anwendungsimplementierung und die dazugehörigen
Betriebsartefakte wurden im Rahmen von Epic TASK-64 abgebaut. Das Repository
enthält derzeit keine laufende Rechner-Anwendung und keinen App-Startpfad.
Anforderungen, Verträge und ADRs bleiben als gültige Grundlage erhalten; der
Neuaufbau ist für TASK-65 vorgesehen.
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
| `tests/` | Verbliebene Prozess- und Hook-Tests |
| `scripts/` | Verbliebene Prozesswerkzeuge |
| `.githooks/`, `.github/` | Hooks und CI-Konfiguration |

## Verbliebene Prüfungen

Es gibt keinen Startbefehl für die abgebauten Anwendungsdienste. Die
verbliebenen npm-Prüfungen sind:

```bash
npm test
npm run lint
npm run typecheck
npm run format:check
```

Diese Prüfungen beziehen sich auf den im Repository verbliebenen Test- und
Prozessbestand; sie führen keine App-Vertrags- oder Stacktests aus. Details
stehen in [testing.md](docs/testing.md).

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
