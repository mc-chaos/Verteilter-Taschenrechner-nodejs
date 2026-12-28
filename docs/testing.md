# Testkonzept

[README](../README.md) → [docs/index.md](index.md) → **testing.md**

## Testumfang

Tests prüfen die fachlichen Anforderungen und die Verträge in
`docs/requirements/` und `docs/specs/`. Die notwendigen Ebenen für das
verteilte System sind:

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
npm run build
npm run format:check
```

## Ablage und Stack

- **Ablage:** alle Tests ausschließlich unter `tests/`.
- **Anwendungs- und Vertragstests:** TypeScript mit Vitest und
  Vitest-Assertions. `npm test` startet `vitest run`; die übrigen
  projektweiten Befehle stehen im Wurzelmanifest.
- **Hook-Tests:** Shell-Tests unter `tests/hooks/*.bats`, ausgeführt mit bats
  1.14.0. Alle Hook-Tests lassen sich mit folgendem Befehl starten:

  ```bash
  TMPDIR="$PWD/tmp" bats tests/hooks/
  ```

- **Installation:** Systemweite Installationen sind nicht erforderlich.

Co-located Tests in `src/frontend` oder `src/backend` sind ausgeschlossen;
Begründung siehe [ADR-003](adr/ADR-003-centralized-tests.md).

## Vertrags- und Abnahmetests

`tests/acceptance/contract.test.ts` prüft das REST-Schema und die
Ergebnis-Payload. `tests/acceptance/grpc-integration.test.ts` prüft den
gRPC-Vertrag. `tests/acceptance/stack.test.ts` prüft den Cross-Test zwischen
gRPC-Client und echtem Backend sowie die Abnahmekriterien AC-1 bis AC-8 und
die Ausfallisolierung nach FR-16 gegen den echten Vier-Prozess-Stack.
Stack- und Robot-Tests müssen die WebUI über HTTPS mit dem selbstsignierten
Entwicklungszertifikat prüfen. Das Setup stellt es unter `config/tls/` bereit.

```bash
npm test -- tests/acceptance/contract.test.ts
npm test -- tests/acceptance/stack.test.ts
```

Die Gesamt-Suite umfasst 275 Tests in 22 Dateien. Die Vertragstests umfassen
55 Tests; die Abnahmetests gegen den Stack umfassen 13 Tests. Der
[TASK-7-Nachweis](nachweise/TASK-7.md) hält Läufe und Prüfinhalte fest.

## Robot-Auth-Suite

Die Robot-Framework-Suite unter `tests/robot/` prüft fünf Auth-Flüsse gegen
den echten Stack: Login, Zugriffssperre ohne Anmeldung, Logout, Userwechsel
nach Logout und getrennte Historien pro Nutzer. Der Runner startet den Stack
mit `AUTH_MODE=session` und führt die Suite über HTTPS mit dem
selbstsignierten Entwicklungszertifikat aus. Das Test-Setup prüft dieses
Zertifikat nicht.

Voraussetzungen sind Node.js, Podman, OpenSSL sowie `uv` oder `python3` zum
Anlegen der projektlokalen `.venv`. Der Runner installiert darin
Robot Framework 7.5.1 und `robotframework-requests` 0.9.7; globale
Installationen sind nicht erforderlich.

```bash
scripts/run-robot.sh
```

Der Runner setzt das Ausführungs-Gate `CALC_RUN_ROBOT=1`. Ohne dieses Gate
überspringt die Suite ihre Tests. Er legt die Testnutzer `robot_a` und
`robot_b` an und erzeugt ihre Passwörter bei jedem Lauf neu. Die Suite und
das Seed-Skript beziehen die Zugangsdaten über
`SEED_USER1_USERNAME`, `SEED_USER1_PASSWORD`, `SEED_USER2_USERNAME` und
`SEED_USER2_PASSWORD`; Passwörter werden nicht in der Dokumentation oder im
Repository hinterlegt.

Robot-Berichte und Laufprotokoll liegen unter `tmp/robot/`: `log.html`,
`report.html`, `output.xml` und `run.log`.

## Testdaten und Coverage

Testdaten sind deterministisch und synthetisch. Tests erzeugen und entfernen
ihre benötigten Daten selbst. Secrets und personenbezogene Daten gehören weder
in Testdateien noch in Ausgaben.

Es ist keine Coverage-Mindestschwelle durch die fachliche Quelle festgelegt.
Eine Schwelle wird erst verbindlich, wenn sie in einer bestätigten
Projektentscheidung und der Testkonfiguration eingetragen wurde.

Die WebUI-Verhaltenstests führen `app.js` in einer Node-VM mit einem
minimalen DOM-Double aus. Eine DOM-Testumgebung wie jsdom wird nicht verwendet;
die Entscheidung ist in [ADR-010](adr/ADR-010-webui-test-environment.md)
dokumentiert.

## Test-Gate

Vor Integration laufen die vom Task betroffenen Tests sowie die dazugehörigen
Projektprüfungen. Dauerhafte Nachweise gehören unter `docs/nachweise/`.
Allgemeine Gate-Regeln stehen in [project-start.md](project-start.md).
