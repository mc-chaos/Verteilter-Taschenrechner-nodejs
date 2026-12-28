# TASK-7 — Vertrags- und Abnahmetests (AC-1 bis AC-8)

> Historischer Laufnachweis aus dem früheren Implementierungsstand. Die
> referenzierten App-Tests, Startskripte und Anwendungsdateien wurden mit
> Restart v2 abgebaut. Befehle und Ergebnisse unten sind nicht als aktueller
> reproduzierbarer Testlauf zu verstehen.

Branch `M1/task-7-vertrags-und-abnahmetests`, HEAD `452f83e`. Drei Commits
gegenüber `8bd0044`:

- `cbda496` feat(bootstrap): produktiven Startpfad mit echten Clients verdrahten
- `4a60ca6` test(acceptance): Vertrags- und Abnahmetests gegen den echten Stack
- `452f83e` fix(bootstrap): Socket- und Loopback-Regeln gegen Umgebungsvariablen erzwingen

Der Nachweis fasst die Läufe der Lane auf diesem Branch zusammen. Die
Gate-Voten von Judge und Review stehen als Kommentare in der Task-Datei.

## Test-Gate

| Befehl | Ergebnis |
| --- | --- |
| `npm test` | Exit 0 — 275 von 275 Tests in 22 Dateien (207 bestehende plus 68 neue) |
| `npm run lint` | Exit 0 |
| `npm run typecheck` | Exit 0 |
| `npm run build` | Exit 0 |
| `npm run format:check` | Exit 0 |
| `bash scripts/doctor.sh` | Exit 0 — 13 ok, 1 Warnung, 0 Fehler; keine Container, Ports 8080, 8081 und 1883 frei |

Die 68 neuen Tests teilen sich in 55 Vertragstests und 13 Abnahmetests. Die
207 bestehenden Tests blieben unverändert.

## Vertragstests (AC #1)

Dateien: `tests/acceptance/contract.test.ts` und `tests/acceptance/result-schema.ts`.

Geprüft werden:

- **REST-Schema** (`docs/specs/rest.yaml`): Endpunkte, Methoden, Statuscodes
  202/400/502/200/204/503, exakte ErrorBodies, `baselineSeq` vor dem
  Dispatch und die vertragsgemäßen Content-Types.
- **Ergebnis-Payload** gegen die zur Laufzeit gelesene
  `docs/specs/result.schema.json` mit einem Mini-Interpreter ohne neue
  Abhängigkeit. Die Datei `result-schema.ts` liest das Schema zur Laufzeit;
  unbekannte Schlüsselwörter werfen einen Fehler. 23 Gegenproben belegen,
  dass die Prüfung nicht vakuös ist.
- **WSDL-Form** (`docs/specs/calculator.wsdl`): Namespace, Service, Port,
  Endpoint-Pfad, genau eine Operation `Calculate` (document/literal,
  vertragsgemäße SOAPAction) und ack-only in der Response.
- **Byte-Identität** beider WSDL-Kopien.

Befehl und Ergebnis:

```
npm test -- tests/acceptance/contract.test.ts
```

Exit 0, 55 von 55 Tests.

## Abnahmetests (AC #2)

Datei `tests/acceptance/stack.test.ts` gegen den echten Vier-Prozess-Stack,
gestartet über `scripts/run.sh` und `scripts/db-migrate.sh`.

```
npm test -- tests/acceptance/stack.test.ts --reporter=verbose
```

Exit 0, 13 von 13 Tests.

| Kriterium | Testinhalt |
| --- | --- |
| AC-1 | Eingabe 3, 4, + zeigt 7 unter den Eingaben innerhalb einer Sekunde. |
| AC-2 | Die zehn jüngsten Einträge erscheinen neueste zuerst als `a op b = c`; das aktuelle Ergebnis ist ausgeschlossen. |
| AC-3 | 0, 10000, `abc` und leere Felder führen zu einer Meldung — ohne Datenbankeintrag und ohne POST. |
| AC-4 | 7 / 2 ergibt 3 (Ganzzahldivision, FR-04). |
| AC-5 | 3 − 7 ergibt −4 (negative Ergebnisse, FR-05). |
| AC-6 | Backend gestoppt → Timeout-Text byte-genau nach etwa zehn Sekunden; Verlauf unverändert. |
| AC-7 | Vollständiger Neustart → Verlauf gleich, `/api/result` liefert 204. |
| AC-8 | Broker gestoppt → 202 und Datenbank-Write, kein Ergebnis; nach Wiederanlauf kehrt der Fluss zurück. |

## Ausfallisolierung (AC #3, FR-16)

- **Backend-Ausfall:** Frontend-Neustart gelingt, History liefert 200
  unverändert, die Timeout-Meldung erscheint, kein Datensatz wird
  geschrieben; nach Wiederanlauf funktioniert das Rechnen.
- **Broker-Ausfall:** Frontend-Neustart gelingt, Ack 202, der
  Datenbank-Write erfolgt, kein Ergebnis (204); nach `start_mqtt` fließen
  Ergebnisse wieder, die History ist vollständig.

Der Stack ist nach jeder Phase im Ausgangszustand.

## Reproduzierbarkeit und Offline (AC #4)

- Ein zweiter Lauf direkt danach ergibt 13 von 13 bei identischem Ergebnis.
- Das Aufräumen löscht nur eigene Zeilen (`seq > baselineSeq`).
- Offline: ausschließlich Loopback-Adressen. Gepinnte Images werden nur
  lokal inspiziert (`podman image inspect`, kein Pull). Im Testcode stehen
  keine externen URLs.

## Cross-Test (schließt TASK-13 AC #4)

`createSoapCalculator` aus `src/frontend/src/soap-calculator.ts` läuft gegen
den echten Backend-Endpoint. Nachgewiesen sind:

- ack-only auf dem Draht: kein Ergebnis, keine `seq`, kein Zeitstempel;
- Datenbank-Record mit unveränderten Werten;
- MQTT-Payload schema-konform mit identischem Zeitstempel;
- `soap:Client`-Faults ohne Datenbank-Record.

Der 5000-ms-Timeout des Clients wird gegen einen lokalen, nicht antwortenden
HTTP-Server auf echtem Transport bewiesen.

## Härtung des Bootstraps (`452f83e`)

- `PGHOST` wird abgelehnt, wenn er kein absoluter Socket-Pfad ist.
- `PGPASSWORD` und `PGPASSFILE` werden als Konfigurationsfehler abgebrochen.
- `MQTT_URL` und `BACKEND_SOAP_URL` werden gegen die Loopback-Adresse
  geprüft.

Alle Prüfungen erfolgen vor dem Erzeugen der Clients.

## Bekannte Grenze

Die Test-Harness beendet beim Aufräumen womöglich nur den `npx`-Wrapper und
nicht den `tsx`-Prozess. Der `afterAll`-Port-Check macht einen solchen Lauf
rot, statt still zu lecken. Der veraltete Kommentar in `scripts/run.sh:97-98`
ist noch nicht korrigiert; er behauptet, die Einstiegsdateien seien leere
Gerüste.

## Befunde aus Judge und Review

Die vollständigen Voten stehen als Kommentare in der Task-Datei. Der Judge
urteilte „pass mit Auflagen": alle vier Abnahmekriterien sind am Code
nachgewiesen, TASK-13 AC #4 ist geschlossen; Auflage ist der
CHANGELOG-Eintrag für Bootstrap und Abnahmetests, der mit TASK-6 kommt. Das
Review (paladin) urteilte „pass mit Auflagen" ohne blockierenden Befund; der
Befund N1 ist in `452f83e` behoben.
