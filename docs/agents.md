# Agenten und Rollen

[README](../README.md) → [docs/index.md](index.md) → **agents.md**

Diese Seite gibt einen kompakten Überblick über Rollen und Schreibbereiche.
Die verbindliche Regelquelle bleibt [AGENTS.md](../AGENTS.md); die
Prozessdetails stehen im [Workflow](workflow.md).

## Rollen und Schreibbereiche

| Rolle          | Schreibbereich                                                                               |
| -------------- | -------------------------------------------------------------------------------------------- |
| `orchestrator` | `AGENTS.md`, `backlog/**`                                                                    |
| `governance`   | `docs/`, `README.md`, `CHANGELOG.md`, `SECURITY.md`, `.agents/`, `CLAUDE.md`                 |
| `smith`        | Produktquellen unter `src/**` und die dort in `AGENTS.md` genannten Projektmanifeste         |
| `prover`       | `tests/**`                                                                                   |
| `warden`       | Konfiguration, Betriebs- und Projektwerkzeuge gemäß `AGENTS.md` (`.github/`, `.cursorrules`) |
| `backlog`      | `backlog/`                                                                                   |

Bei abweichender oder unklarer Pfadzuordnung gilt ausschließlich die Tabelle
und Detailregel in [AGENTS.md](../AGENTS.md) sowie
[workflow.md](workflow.md#schreibhoheit). Ein Task mit mehreren
Schreibbereichen wird aufgeteilt und den zuständigen Rollen zugewiesen.

## Grenzen und Zusammenarbeit

- Implementierung und Tests werden getrennt bearbeitet: `smith` ändert keine
  Tests; `prover` ändert keinen Produktcode.
- Dokumentation gehört zur Rolle `governance`.
- Betriebs- und Infrastrukturkonfiguration gehört zur Rolle `warden`.
- `.claude/` wird nicht versioniert. Die lokale Konfiguration bleibt
  rechnergebunden; auch die Projektvorlage enthält kein `.claude/`-Verzeichnis.
- Der Orchestrator verteilt und integriert Arbeit, schreibt aber außerhalb
  seines ausdrücklich erlaubten Bereichs keine Dateien.
- Rollen verwenden die Gates und Übergaberegeln aus
  [project-start.md](project-start.md) und [AGENTS.md](../AGENTS.md).

## Pflege

Diese Übersicht ersetzt weder Agenten-Konfiguration noch die verbindliche
Schreibhoheit. Änderungen an Rollen oder Rechten müssen zuerst in
`AGENTS.md` und den dort genannten Durchsetzungsquellen geprüft werden.
Rollen- und Berechtigungserweiterungen brauchen **vor der Umsetzung** die
Freigabe des Menschen oder ein Mehrheits-Council-Votum. Danach gilt die
Pflegereihenfolge Tabelle → Hook → Host-Berechtigungen (siehe
[Schreibhoheit im Workflow](workflow.md#schreibhoheit)).
