# Agent Skills

Die verfügbaren Skills liegen unter `.agents/skills/`; ihre Herkunft und
gepinnten Revisionen sind in `skills-lock.json` verzeichnet.

## Projektbezogene Skills

| Skill | Zweck |
|---|---|
| `typescript-advanced-types` | TypeScript-Typmodellierung |
| `modern-javascript-patterns` | Moderne JavaScript-Muster |
| `javascript-testing-patterns` | JavaScript-Testdesign |
| `vitest` | Tests mit Vitest |
| `playwright-best-practices` | Browser-End-to-End-Tests |
| `project-manager-backlog` | Backlog-Aufgaben pflegen |
| `judge` | Abnahmekriterien und Nachweise prüfen |
| `tdd` | Test-first-Arbeitsweise |
| `api-design-principles` | Schnittstellenentwurf |
| `postgresql-code-review` | PostgreSQL-Änderungen prüfen |
| `sql-code-review` | SQL-Änderungen prüfen |

Weitere portable Skills im Lockfile unterstützen allgemeine Dokumentation,
Review, Sicherheit, Frontend und Containerbetrieb. Nicht mehr zum Node.js-/
TypeScript-Stack passende Skills werden entfernt.

## Governance

- Skills werden projektlokal unter `.agents/skills/` verwaltet.
- Neue Skills werden vor Verwendung auf Quelle, Lizenz, Inhalt und
  Schreibhoheit geprüft.
- `skills-lock.json` muss zu den vorhandenen Skills passen.
- Skills dürfen keine Tests, Hooks, Gates oder Rollenregeln umgehen.
- Globale Skill-Installationen sind nicht Bestandteil des Projekts.
