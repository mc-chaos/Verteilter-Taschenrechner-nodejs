# Vorlage für eine Frage

[README](../../README.md) → [docs/index.md](../index.md) →
**templates/frage.md**

Eine blockierende Frage wird mit Kontext, benötigter Antwort und
Auswirkung auf die Arbeit festgehalten. Für Fragen an den Menschen gelten
zusätzlich die Regeln in [AGENTS.md](../../AGENTS.md).

## Felder

- **Titel/ID:** `{{eindeutige-frage-id-und-titel}}`
- **Assignee:** `{{zustaendige-person-oder-rolle}}`
- **Frage:** `{{vollstaendige-frage}}`
- **Benötigt bis:** `{{datum-oder-offen}}`

## Kontext

`{{warum-die-antwort-benoetigt-wird-und-welche-optionen-bestehen}}`

## Abnahmekriterien

- `{{antwort-und-quelle-sind-im-task-festgehalten}}`
- `{{auswirkung-auf-den-arbeitsplan-ist-aktualisiert}}`
- `{{taskstatus-entspricht-dem-ergebnis}}`
