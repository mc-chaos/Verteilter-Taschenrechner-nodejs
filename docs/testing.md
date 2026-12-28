# Testkonzept

[README](../README.md) → [docs/index.md](index.md) → **testing.md**

## Status nach Restart v2

Die früheren Anwendungs-, Vertrags-, Stack- und Robot-Tests wurden zusammen
mit der Implementierung in TASK-64 abgebaut. Im Neuaufbau TASK-65 sind
Backend-Unit- und Vertragstests sowie Frontend-Vertrags- und WebUI-Tests sind
wieder vorhanden; Prozess- und Hook-Tests bleiben ebenfalls enthalten. Die
Frontend-abhängigen Tests bleiben bis TASK-65.3.2 rot. Zehn Auth-Fälle sind bis
TASK-65.4.2 als `it.todo` markiert. Der vollständige Stack- und Abnahmetest
folgt in TASK-65.5.1. Frühere Testnamen und Ergebnisse sind historische
Nachweise.

## Testumfang

Der Anwendungstestbestand prüft die fachlichen Anforderungen und Verträge in
`docs/requirements/` und `docs/specs/`. Backend-Unit- und Vertragstests sind
vorhanden; die vollständigen Testebenen für das verteilte System sind:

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
npm run build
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
[ADR-003](adr/ADR-003-centralized-tests.md). Anwendungstests liegen unter
`tests/`; die Workspaces liegen unter `src/frontend` und `src/backend`.

## Vertrags- und Abnahmetests

Backend- und Frontend-Vertragstests sind vorhanden; die Frontend-abhängigen
Tests warten noch auf die Frontend-Implementierung. Abnahmetests gegen den
vollständigen Stack folgen im weiteren Neuaufbau. Der
[TASK-7-Nachweis](nachweise/TASK-7.md) beschreibt einen historischen Testlauf.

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

Die WebUI-Tests liegen unter `tests/webui/`; REST-Vertragstests für die
WebUI-Routen liegen unter `tests/contract/rest-webui.test.ts`. Sie nutzen das
in [ADR-010](adr/ADR-010-webui-test-environment.md) beschriebene Node-VM- und
DOM-Double-Verfahren. Diese Tests sind vorhanden, die Frontend-Implementierung
ist jedoch noch offen.

## Test-Gate

Vor Integration laufen die vom Task betroffenen Tests sowie die dazugehörigen
Projektprüfungen. Dauerhafte Nachweise gehören unter `docs/nachweise/`.
Allgemeine Gate-Regeln stehen in [project-start.md](project-start.md).
