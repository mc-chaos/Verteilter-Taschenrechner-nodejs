# Gate-Votum

## Kopf

- **Task-ID:** `<task-id>`
- **Gate:** Judge
- **Datum/Bezug:** `<datum>`, Commit `<hash>`
- **Autor:** `<rolle>`

## Verdikt

`pass` | `fail` | `fail-mit-Auflagen`

## Prüfung der Abnahmekriterien

| Kriterium | Ergebnis | Beleg |
|---|---|---|
| `<kriterium>` | erfüllt / nicht erfüllt | `<datei>:<zeile>`, Kommando mit Ausgabe oder benanntes Artefakt |

## Offene Auflagen aus früheren Gates

- `<auflage>`: offen / erledigt, Beleg `<beleg>`

## Merge-Empfehlung

`merge` | `nicht mergen` mit Begründung.

## Prüfregeln

- Jeder Befund braucht einen Beleg: `Datei:Zeile`, ein Kommando mit Ausgabe
  oder ein benanntes Artefakt.
- Ein `fail` ohne benennbaren Mangel ist ungültig.
- Auflagen werden einzeln prüfbar formuliert.
- Nicht geprüfte Bereiche werden ausdrücklich genannt.
