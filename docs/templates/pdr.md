# Vorlage für Product Decision Records

[README](../../README.md) → [docs/index.md](../index.md) →
**templates/pdr.md**

Ein PDR dokumentiert eine Produkt- oder Scope-Entscheidung. Prozess und
Index stehen in [docs/pdr/README.md](../pdr/README.md). Dateiname und Nummer
werden gemäß dem Index gewählt.

```markdown
# PDR-NNN: {{titel}}

- **Status:** `proposed`
- **Datum:** {{JJJJ-MM-TT}}
- **Autor/Rolle:** {{name-oder-rolle}}
- **Auslösender Task:** `{{task-id}}`

## Produktkontext

{{problem-ziele-scope-und-entscheidungsfrage}}

## Betroffene Nutzer und Nutzung

{{bedarf-und-nutzungssituation-oder-nicht-zutreffend}}

## Entscheidung

{{entscheidung}}

## Begründung

{{begruendung}}

## Konsequenzen

- **Positiv:** {{positive-auswirkungen}}
- **Negativ:** {{negative-auswirkungen-oder-keine}}
- **Risiken:** {{risiken-und-umgang-damit-oder-keine}}

## Alternativen

- **{{alternative}}:** verworfen, weil {{begruendung}}.

## Referenzen

- {{task-spezifikation-oder-zugehoeriger-record}}
```

Nur belegte Entscheidungen und Daten eintragen. Eine spätere Änderung wird
als neuer Record dokumentiert; der bestehende Eintrag bleibt nachvollziehbar.
