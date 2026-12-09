# Testkonzept

[README](../README.md) → [docs/index.md](index.md) → **testing.md**

## Testumfang

Tests prüfen die fachlichen Anforderungen und die Verträge in
`docs/requirements/` und `docs/specs/`. Die notwendigen Ebenen für das
verteilte System sind:

- **Unit:** Arithmetik und Eingabevalidierung.
- **Integration:** REST-, SOAP-, Datenbank- und MQTT-Verträge.
- **End-to-End:** Berechnung vom Browserweg bis zum asynchron empfangenen
  Ergebnis und zum Datenbankverlauf.

Einzelne Tests können Infrastruktur kontrolliert ersetzen; End-to-End- und
Verfügbarkeitstests prüfen die relevanten echten Komponenten.

## Test-first und Nachweis

Nichttriviale Änderungen beginnen mit einem Test, der vor der Implementierung
fehlschlägt. Der Task-Nachweis hält Befehl, Exit-Code und aussagekräftige
Ausgabe fest. Ein Lauf von einem anderen Stand gilt nicht als Nachweis.

```text
Befehl: npm test -- <Testauswahl>
Erwartung vor der Änderung: Test fehlschlägt wegen des fehlenden Verhaltens
Nach der Änderung: derselbe Test besteht
```

## Ablage und Stack

- **Ablage:** alle Tests ausschließlich unter `tests/`.
- **Sprache:** TypeScript.
- **Runner:** Vitest.
- **Assertions:** Vitest-Assertions.
- **Ausführung:** über projektlokale npm-Skripte, deren Namen und Befehle in
  den npm-Manifests festgelegt werden.
- **Globale Installation:** nicht zulässig.

Co-located Tests in `src/frontend` oder `src/backend` sind ausgeschlossen;
Begründung siehe [ADR-003](adr/ADR-003-centralized-tests.md).

## Testdaten und Coverage

Testdaten sind deterministisch und synthetisch. Tests erzeugen und entfernen
ihre benötigten Daten selbst. Secrets und personenbezogene Daten gehören weder
in Testdateien noch in Ausgaben.

Es ist keine Coverage-Mindestschwelle durch die fachliche Quelle festgelegt.
Eine Schwelle wird erst verbindlich, wenn sie in einer bestätigten
Projektentscheidung und der Testkonfiguration eingetragen wurde.

## Test-Gate

Vor Integration laufen die vom Task betroffenen Tests sowie die dazugehörigen
Projektprüfungen. Dauerhafte Nachweise gehören unter `docs/nachweise/`.
Allgemeine Gate-Regeln stehen in [project-start.md](project-start.md).
