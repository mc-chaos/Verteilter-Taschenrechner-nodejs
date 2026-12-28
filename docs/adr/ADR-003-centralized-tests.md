# ADR-003: Tests ausschließlich unter `tests/`

> Die Regel zur Testablage bleibt gültig. Der frühere App-Testbestand wurde
> mit Restart v2 abgebaut; aktuell vorhandene Tests betreffen Prozesswerkzeuge
> und Hooks. Die App-Teststruktur ist für den Neuaufbau in TASK-65 festzulegen.

## Datum und Autor

- **Datum:** 2026-12-09
- **Autor:** Governance

## Task-ID

`TASK-1`

## Status

`accepted`

## Kontext

Das Template teilt Schreibrechte nach Zuständigkeit: Implementierung und Tests
liegen bei getrennten Rollen. Co-located Tests neben Anwendungscode würden
diese Grenze verletzen und Tests in Quellcodebereichen ablegen.

## Entscheidung

Sämtliche Unit-, Integrations- und End-to-End-Tests liegen unter `tests/`.
Der Testbestand verwendet TypeScript und Vitest. Testdateien folgen der
Projektnamenskonvention, sobald diese durch die Testkonfiguration festgelegt
ist; die Tests verbleiben in jedem Fall innerhalb dieses Verzeichnisses.

## Konsequenzen

- Positiv: Der Schreibbereich für Tests bleibt vom Quellcode getrennt und
  entspricht dem Rollenmodell.
- Negativ: Tests müssen den zu prüfenden Code aus `src/` importieren; die
  Verzeichnisstruktur kann zusätzliche Benennungskonventionen erfordern.
- Risiken: Globale Testbefehle müssen sicherstellen, dass alle Testebenen unter
  `tests/` entdeckt werden.

## Alternativen

- Tests co-located in `src/frontend` und `src/backend` — verworfen, weil dies
  der Trennung der Schreibhoheit zwischen Implementierung und Tests
  widerspricht.
- Nur Integrationstests in `tests/` — verworfen, weil damit die vereinbarte
  Ablage aller Tests nicht erfüllt wäre.

## Referenzen

- [Testkonzept](../testing.md)
- [Workflow und Rollen](../workflow.md)
