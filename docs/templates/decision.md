# Vorlage für einen Entscheidungstask

[README](../../README.md) → [docs/index.md](../index.md) →
**templates/decision.md**

Ein Entscheidungstask verfolgt eine konkrete Architektur- oder
Produktentscheidung. Regeln und Record-Format stehen im
[ADR-Index](../adr/README.md) beziehungsweise
[PDR-Index](../pdr/README.md) sowie im
[Task-Management](../task-management.md).

## Felder

- **Titel:** `[decision] {{entscheidungs-titel}}`
- **Task-Typ:** `task`
- **Entscheidungsfrage und Kontext:** `{{frage-und-rahmenbedingungen}}`
- **Record-Pfad:** `{{docs/adr/ADR-NNN-titel.md-oder-docs/pdr/PDR-NNN-titel.md}}`
- **Assignee:** `{{rolle}}`
- **Referenzen:** `{{spezifikation-und-quellen}}`

## Abnahmekriterien

- `{{entscheidung-und-begruendung-sind-dokumentiert}}`
- `{{record-ist-im-zustaendigen-index-verlinkt}}`
- `{{record-und-task-verweisen-aufeinander}}`

## Beschreibung

### Frage und Kontext

`{{entscheidungskontext-und-betroffene-bereiche}}`

### Zu prüfende Alternativen

- `{{alternative-und-bewertung}}`

### Gewünschtes Ergebnis

`{{record-und-entscheidungsergebnis}}`
