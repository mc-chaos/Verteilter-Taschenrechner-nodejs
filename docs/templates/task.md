# Vorlage für einen Task

[README](../../README.md) → [docs/index.md](../index.md) →
**templates/task.md**

Ein Task liefert ein eigenständig prüfbares Ergebnis. Die Regeln zu
Task-Inhalt, Hierarchie und Nachweisen stehen in
[Task-Management](../task-management.md).

## Felder

- **Titel:** `{{task-titel}}`
- **Typ:** `{{bestaetigter-task-typ}}`
- **Assignee:** `{{rolle}}`
- **Parent:** `{{story-oder-epic-id-oder-keiner}}`
- **Schreibbereich:** `{{betroffene-pfade}}`
- **Spezifikation/Quellen:** `{{referenzen}}`
- **Abhängigkeiten:** `{{task-ids-oder-keine}}`

## Ergebnis und Kontext

`{{konkretes-ergebnis-und-belegter-kontext}}`

## Abnahmekriterien

- `{{einzeln-pruefbares-kriterium-1}}`
- `{{einzeln-pruefbares-kriterium-2}}`

## Prüfung und Nachweis

- **Testart/Befehl:** `{{bestaetigte-pruefung}}`
- **Erwarteter Nachweis:** `{{task-kommentar-oder-docs-nachweis}}`
- **Risiken/offene Fragen:** `{{risiken-oder-keine}}`

Alle Felder werden nur mit bestätigten Informationen ausgefüllt. Unbekannte
Angaben bleiben offen und werden nicht als Tatsachen formuliert.
