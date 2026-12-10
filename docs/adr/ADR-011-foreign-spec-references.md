# ADR-011: Umgang mit verbliebenen Fremdplan-Verweisen

## Datum und Autor

- **Datum:** 2026-12-10
- **Autor:** Governance

## Task-ID

`TASK-14`

## Status

`accepted`

## Kontext

Die Vertragsdateien unter `docs/specs/` enthalten nach der Bereinigung
projektfremde Verweise auf nicht vorhandene Quellen, darunter `system-spec`,
`deviations.md`, „review 5.4“ und „plan (3.4)“. Die Verweise wurden im Rahmen
von TASK-14 als außerhalb seiner Abnahmekriterien erfasst. Sie sind keine
gültigen Dateilinks innerhalb dieses Repositories.

## Entscheidung

Die verbleibenden Verweise werden als bekannte Herkunfts- und
Scope-Abweichung dokumentiert und nicht als verfügbare Projektdokumente
ausgegeben. Die Vertragsdateien werden durch diesen Record nicht verändert:
eine Entfernung oder Umformulierung ohne fachliche Prüfung könnte die
verbleibende Herkunftsinformation oder Vertragstexte unbemerkt verändern.
Eine spätere Bereinigung erfordert eine Prüfung der jeweiligen Aussage und
eine nachvollziehbare Änderungsentscheidung.

## Konsequenzen

- Positiv: Die vorhandenen Vertragsdateien und ihre Historie werden nicht
  stillschweigend verändert; Leserinnen und Leser sehen, dass diese Quellen
  nicht im Repository vorliegen.
- Negativ: Die verbliebenen Verweise können aus diesem Repository heraus nicht
  aufgelöst werden.
- Risiko: Wird die bekannte Abweichung nicht beachtet, kann ein Verweis
  irrtümlich als bestätigte lokale Quelle verstanden werden.

## Alternativen

- Alle Verweise ohne fachliche Prüfung löschen — verworfen, weil damit
  Herkunftsinformation verloren gehen könnte.
- Nicht vorhandene Quelldokumente als vorhanden behandeln — verworfen, weil
  dies einen falschen Dokumentationsstand behaupten würde.

## Referenzen

- [TASK-14: Verweisauflösung und Scope-Erklärung](../../backlog/tasks/task-14%20-%20T14-%E2%80%94-Verweise-in-der-Spezifikation-aufloesen.md)
- [Spezifikationsdateien](../specs/)
- [ADR-Index](README.md)
