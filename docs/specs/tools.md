# Werkzeug- und Laufzeitentscheidungen

Diese Datei beschreibt die für dieses Projekt bestätigte Werkzeugbasis. Die
Referenz enthielt einen umfangreichen, versionsgebundenen Katalog für eine
andere Laufzeitumgebung; diese Einträge sind nicht auf dieses Projekt
übertragbar.

| Bereich | Entscheidung |
|---|---|
| Laufzeit | Node.js `>=22.23.1 <25` auf dem Host; Node.js `v24.23.0` getestet; siehe [ADR-001](../adr/ADR-001-node22-host.md) |
| Paketverwaltung | npm, projektlokal |
| Sprache | TypeScript mit `strict` |
| Linting | ESLint |
| Formatierung | Prettier |
| Tests | Vitest; ausschließlich unter `tests/` |
| PostgreSQL und Mosquitto | Rootless Podman; siehe [ADR-002](../adr/ADR-002-rootless-infrastructure.md) |

Konkrete Paketversionen werden nicht vorweggenommen. Sie sind nach ihrer
Bestätigung in npm-Manifests und Lockfile festzuhalten. Globale Installationen
sind ausgeschlossen.
