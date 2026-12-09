# Verteilter-Taschenrechner-nodejs

Lokale Demo-Anwendung für die vier Grundrechenarten auf ganzen Zahlen. Das
Frontend kommuniziert per REST mit dem Browser, ruft das Backend per SOAP auf
und empfängt Ergebnisse asynchron über MQTT. PostgreSQL speichert den
Berechnungsverlauf.

## Status

Die fachliche Spezifikation und die Schnittstellenverträge sind dokumentiert.
Die Workspaces und Betriebsimplementierung sind noch nicht bereitgestellt;
deshalb ist die Anwendung derzeit noch nicht startbar. Anforderungen und
Akzeptanzkriterien: [docs/requirements/REQUIREMENTS.md](docs/requirements/REQUIREMENTS.md).

## Voraussetzungen und Entscheidungen

- Node.js `v22.23.1` auf dem Host und npm.
- TypeScript mit `strict`; Projektwerkzeuge werden lokal installiert, nicht
  global.
- Rootless Podman für PostgreSQL und Mosquitto.
- PostgreSQL-Verbindung über Unix-Socket mit Trust-Authentifizierung und ohne
  Passwort.
- MQTT über `127.0.0.1:1883`.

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

## Start und Prüfungen

Start- und Testbefehle werden mit den npm-Manifests und Betriebsskripten
festgelegt. Diese Implementierungsdateien liegen noch nicht vor. Bis dahin
keine nicht vorhandenen Befehle als funktionierende Projektkommandos verwenden.

Für den Dokumentationsstand lassen sich Platzhalter und Index-Links prüfen:

```bash
grep -rn "$(printf '\173\173')" docs README.md CHANGELOG.md
```

Bei leerer Ausgabe sind in diesen Dokumenten keine doppelten
geschweiften Platzhalter verblieben. Die Linkprüfung des Index ist in
`docs/nachweise/TASK-1.md` beschrieben.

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
