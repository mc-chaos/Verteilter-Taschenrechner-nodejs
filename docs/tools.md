# Werkzeuge und Bezugsquellen

[README](../README.md) → [docs/index.md](index.md) → **tools.md**

## Beschaffungsregeln

Projektwerkzeuge werden lokal über npm-Abhängigkeiten oder die
Betriebsskripte verwaltet. Globale Installationen sind nicht zulässig. Eine
Version wird erst dokumentiert, wenn sie im Projektmanifest, Lockfile oder
einer bestätigten Entscheidung festgeschrieben ist.

## Bestätigte Werkzeugbasis

| Werkzeug | Zweck | Festlegung |
|---|---|---|
| Node.js | Laufzeit | `v22.23.1` auf dem Host; [ADR-001](adr/ADR-001-node22-host.md) |
| npm | Paketverwaltung | Projektlokal, Abhängigkeiten über Projektmanifests |
| TypeScript | Anwendungssprache und Typprüfung | `strict` |
| ESLint | Linting | Projektlokal |
| Prettier | Formatierung | Projektlokal |
| Vitest | Tests | Projektlokal; Tests unter `tests/` |
| Podman | Laufzeit für Datenbank und Broker | Rootless; [ADR-002](adr/ADR-002-rootless-infrastructure.md) |

Konkrete Paketversionen und Skriptnamen bleiben offen, solange die zugehörigen
Projektmanifests nicht vorliegen. Nichts wird aus der Referenzlösung als
installiert oder bestätigt übernommen, wenn es für dieses Projekt keinen
Beleg gibt.

## Pflege

Neue Werkzeuge erhalten einen Eintrag mit Zweck, Quelle, Lizenz und
projektlokalem Installations- beziehungsweise Aufrufweg, sobald diese Angaben
verifiziert sind. Language-Server-Integration siehe [lsp.md](lsp.md).
