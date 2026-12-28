# Planung eines Meilensteins

[README](../../README.md) → [docs/index.md](../index.md) →
**templates/planung.md**

Arbeitsblatt zur Zerlegung eines bestätigten Ziels in prüfbare Backlog-Arbeit.
Die Task-Hierarchie steht in [Task-Management](../task-management.md).

## Ausgangslage

- **Ziel:** `{{meilenstein-oder-epic-ziel}}`
- **Spezifikation/Quelle:** `{{referenz}}`
- **Exit-Kriterien:** `{{messbare-ergebnisse}}`

## Zerlegung

| Ebene                 | Titel/ID           | Ergebnis                  | Assignee    | Abhängigkeiten            |
| --------------------- | ------------------ | ------------------------- | ----------- | ------------------------- |
| `{{epic-story-task}}` | `{{titel-und-id}}` | `{{pruefbares-ergebnis}}` | `{{rolle}}` | `{{task-ids-oder-keine}}` |

## Reihenfolge

1. `{{unabhaengige-arbeit}}`
2. `{{abhaengige-arbeit-und-voraussetzung}}`

Parallele Arbeit setzt getrennte Schreibbereiche und geklärte Abhängigkeiten
voraus. Prüfe, dass keine Abhängigkeitsschleife besteht.

## Planungsprüfung

- [ ] Jede Arbeit hat ein prüfbares Ergebnis.
- [ ] Zuständigkeit und Schreibbereich sind geklärt.
- [ ] Abhängigkeiten und erforderliche Spezifikationen sind verlinkt.
- [ ] Testart und Nachweis sind benannt.
- [ ] Offene Entscheidungen sind kenntlich gemacht.
