# Testkonzept

[README](../README.md) → [docs/index.md](index.md) → **testing.md**

## Status nach Restart v2

Die früheren Anwendungs-, Vertrags-, Stack- und Robot-Tests wurden zusammen
mit der Implementierung in TASK-64 abgebaut. Die derzeit vorhandenen Tests
prüfen Projektprozesse und Hooks. Die beschriebenen fachlichen Testebenen
bleiben die vorgesehene Strategie für den Neuaufbau in TASK-65; frühere
Testnamen und Ergebnisse sind historische Nachweise und keine ausführbaren
aktuellen Tests.

## Testumfang

Der künftige Anwendungstestbestand soll die fachlichen Anforderungen und die
Verträge in `docs/requirements/` und `docs/specs/` prüfen. Die vorgesehenen
Ebenen für das verteilte System sind:

- **Unit:** Arithmetik und Eingabevalidierung.
- **Integration:** REST-, gRPC-, Datenbank- und MQTT-Verträge.
- **End-to-End:** Berechnung vom Browserweg bis zum asynchron empfangenen
  Ergebnis und zum Datenbankverlauf.

Einzelne Tests können Infrastruktur kontrolliert ersetzen; End-to-End- und
Verfügbarkeitstests prüfen die relevanten echten Komponenten.

## Test-first und Nachweis

Nichttriviale Änderungen beginnen mit einem Test, der vor der Implementierung
fehlschlägt. Der Task-Nachweis hält Befehl, Exit-Code und aussagekräftige
Ausgabe fest. Ein Lauf von einem anderen Stand gilt nicht als Nachweis.

Für gezielte Läufe wird Vitest über das npm-Skript aufgerufen. Die
projektweiten Qualitätsbefehle sind:

```bash
npm test
npm run lint
npm run typecheck
npm run format:check
```

## Ablage und Stack

- **Ablage:** alle Tests ausschließlich unter `tests/`.
- **Verbliebene TypeScript-Tests:** Vitest mit Vitest-Assertions.
  `npm test` startet `vitest run`; die übrigen projektweiten Befehle stehen im
  Wurzelmanifest.
- **Hook-Tests:** Shell-Tests unter `tests/hooks/*.bats`, ausgeführt mit bats
  1.14.0. Alle Hook-Tests lassen sich mit folgendem Befehl starten:

  ```bash
  TMPDIR="$PWD/tmp" bats tests/hooks/
  ```

- **Installation:** Systemweite Installationen sind nicht erforderlich.

Die verbindliche Regel zur Testablage steht in
[ADR-003](adr/ADR-003-centralized-tests.md). Im aktuellen Stand gibt es keine
Anwendungsquellverzeichnisse oder co-located App-Tests.

## Vertrags- und Abnahmetests

Vertragstests und Abnahmetests gegen eine wiederhergestellte Anwendung sind
für den Neuaufbau erforderlich. Die früheren Ausführungsbefehle und
Testdateien wurden entfernt. Der [TASK-7-Nachweis](nachweise/TASK-7.md)
beschreibt einen historischen Testlauf.

## Robot Framework

Der frühere Robot-Framework-Ansatz für Authentifizierungs-Abnahmetests ist
historisch; Suite und Runner sind im Restart-v2-Stand nicht vorhanden. Eine
künftige Wiederaufnahme richtet sich nach den bestätigten Anforderungen und
wird in TASK-65 festgelegt.

## Testdaten und Coverage

Testdaten sind deterministisch und synthetisch. Tests erzeugen und entfernen
ihre benötigten Daten selbst. Secrets und personenbezogene Daten gehören weder
in Testdateien noch in Ausgaben.

Es ist keine Coverage-Mindestschwelle durch die fachliche Quelle festgelegt.
Eine Schwelle wird erst verbindlich, wenn sie in einer bestätigten
Projektentscheidung und der Testkonfiguration eingetragen wurde.

Die frühere WebUI-Testentscheidung ist in
[ADR-010](adr/ADR-010-webui-test-environment.md) dokumentiert. Das dort
beschriebene Test-Harness ist entfernt; ADR-010 ist kein Nachweis eines
aktuellen WebUI-Tests.

## Test-Gate

Vor Integration laufen die vom Task betroffenen Tests sowie die dazugehörigen
Projektprüfungen. Dauerhafte Nachweise gehören unter `docs/nachweise/`.
Allgemeine Gate-Regeln stehen in [project-start.md](project-start.md).
