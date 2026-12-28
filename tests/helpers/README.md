# Testgeruest und erwartete Einstiegspunkte (TASK-65.1.2)

Dieses Verzeichnis gehoert zur Rolle `prover`. Es definiert den Vertrag
zwischen den Vertragstests unter `tests/contract/` und der kuenftigen
Implementierung (smith: TASK-65.2.2 Backend, TASK-65.3.2 Frontend,
TASK-65.4.2 Auth). Die Typen stehen in `contracts.ts`; die Tests laden die
Module **dynamisch** (`future.ts`), damit Lint und Typecheck gruen bleiben,
waehrend die Tests zur Laufzeit rot sind (RED), solange die Module fehlen.

## Struktur

- `tests/contract/` — Vertragstests gegen `docs/specs/` (REST, gRPC, MQTT,
  result.schema.json, DB). Infrastruktur wird kontrolliert ersetzt
  (docs/testing.md); der echte Stack folgt in TASK-65.5.1.
- `tests/unit/` — Unit-Tests der Arithmetik (FR-01..FR-05) und der
  Eingabevalidierung (FR-02/FR-03, requestId), getrieben ueber die
  Dienstschnittstelle `calculate` (TASK-65.2.1).
- `tests/helpers/` — Typen, Fixtures, Harness, schema-getriebener Validierer;
  `backend.ts` (Dienst-Harness/Request-Builder) und `grpc.ts` (gRPC-Client).
- `tests/hooks/`, `tests/scripts/` — bestehende Prozess- und Hook-Tests.

Ausfuehrung: `npm test` (Vitest, entdeckt `tests/**/*.test.ts` automatisch).
Keine Vitest-Globals: jede Testdatei importiert `describe/it/expect` explizit
aus `vitest` (Root-tsconfig hat `types: ["node"]`).

## Erwartete Module und Exporte

Die Signaturen sind verbindlich in `contracts.ts` typisiert. Pfade relativ
zur Projektwurzel:

### Backend (TASK-65.2.2)

| Modul                             | Export                                                          | Vertrag                                                                                                                                                                             |
| --------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/backend/src/service.ts`      | `createCalculatorService(deps: BackendDeps): CalculatorService` | database.md I-3, mqtt.md I-5: Insert → Publish → Ack; Ack nur `{ status: "accepted" }`; Publish-Fehler nicht fatal (AC-8); Insert-Fehler (auch UNIQUE 23505) → Reject, kein Publish |
| `src/backend/src/grpc-server.ts`  | `startGrpcServer(service, port): Promise<{ port, close() }>`    | calculator.proto: unaer `/taschenrechner.calculator.v1.Calculator/Calculate`, Antwort nur `status`; Port 0 = ephemeral                                                              |
| `src/backend/src/mqtt-publish.ts` | `RESULT_TOPIC`, `publishResult(client, payload): Promise<void>` | mqtt.md §2/§4: Topic `taschenrechner/result`, QoS 1, retain=false, UTF-8-JSON nach result.schema.json                                                                               |
| `src/backend/src/db.ts`           | `createCalculationWriter(pool: SqlClient): CalculationWriter`   | database.md §3: genau ein `INSERT INTO calculation ... RETURNING seq`, kein UPDATE/DELETE; seq als Zahl (pg liefert BIGINT-String)                                                  |

`BackendDeps` injiziert `insertCalculation`, `publishResult` und `now()`
(Zeitquelle, deterministisch). Der Dienst berechnet das Ergebnis selbst
(FR-01..FR-05) und baut Datensatz und Payload mit identischem Zeitstempel
(`now()` wird genau einmal je Berechnung aufgerufen).

Festlegungen aus TASK-65.2.1 (bindend fuer smith):

- **Validierung im Dienst:** Ungueltige Operanden (0, negativ, >9999,
  nicht-ganzzahlig/nichtnumerisch, fehlend), unbekannte/fehlende Operatoren und
  `request_id`, die keine UUID v4 in Kleinbuchstaben ist, werden abgelehnt,
  bevor ein Insert oder Publish geschieht (FR-02/FR-03, AC-3, NFR-07).
  Arithmetik und Validierung werden ueber `calculate` geprueft
  (`tests/unit/arithmetic.test.ts`, `tests/unit/validation.test.ts`); separate
  Module `arithmetic.ts`/`validation.ts` sind nicht verlangt.
- **Division durch 0** ist ungueltige Eingabe (0 ist kein Operand, FR-02),
  kein Sonderfall der Arithmetik: Reject ohne Insert/Publish.
- **gRPC-Bind (NFR-06):** `startGrpcServer` bindet ausschliesslich an
  `127.0.0.1` (`tests/contract/grpc-backend.test.ts` prueft Loopback-Erreich-
  barkeit und dass `127.0.0.2` abgewiesen wird). Dienstfehler werden als
  gRPC-Status != OK gemeldet; die konkrete Code-Abbildung ist an den Council
  delegiert (ADR-015), gepinnt ist nur "nicht OK".
- **Tabellenname PROVISIONAL (Paladin D2):** `database-write.test.ts` pinnt die
  FIXED-Form `INSERT INTO <tabelle> ... RETURNING seq`, nicht den konkreten
  Namen `calculation` (database.md §2, ADR-Entscheidung).

### Frontend (TASK-65.3.2)

| Modul                                | Export                                                    | Vertrag                                                                                                                                                                             |
| ------------------------------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/frontend/src/app.ts`            | `createFrontendApp(deps: FrontendDeps): FrontendApp`      | rest.yaml: POST /api/calculation (202/400/502), GET /api/result (200/204), GET /api/history (200/400/503); AUTH_MODE=off: Auth-Routen 404, kein 401/403                             |
| `src/frontend/src/result-store.ts`   | `createResultStore(): ResultStore`                        | mqtt.md §5.2/§5.3: initial `{ latest: null, lastSeq: 0 }`; Validierung gegen result.schema.json; Dedup `seq > lastSeq`; volatil                                                     |
| `src/frontend/src/mqtt-subscribe.ts` | `RESULT_TOPIC`, `subscribeToResults(client, store): void` | mqtt.md §5.1: Subscription QoS 1 auf `taschenrechner/result`; Nachrichten in den Store                                                                                              |
| `src/frontend/src/history.ts`        | `createHistoryReader(pool, options): HistoryReader`       | database.md §4: ORDER BY seq DESC LIMIT 10; `seq < beforeSeq` nur wenn gebunden; Maske `user_id IS NULL` (off) bzw. `user_id = userId` (session); Zeilen in result.schema.json-Form |

`FrontendDeps` injiziert den gRPC-Aufruf (`calculate`, Reject → 502
BACKEND_UNAVAILABLE), den DB-Read (`readHistory`, Reject → 503
HISTORY_UNAVAILABLE), den `resultStore` und `authMode`. `baselineSeq` ist
`resultStore.lastSeq()` **vor** dem Dispatch. `listen(0)` liefert den
ephemeralen Port; die Tests sprechen HTTP gegen `localhost`.

Die MQTT-Client-Interfaces (`MqttPublishClient`, `MqttSubscribeClient`) sind
minimal und mit `mqtt@5` kompatibel (Publish async, Subscribe mit
`{ qos: 1 }`, `message`-Event mit Buffer).

### Auth (TASK-65.4.2)

Die Session-Vertragsfaelle sind in `tests/contract/rest-auth.test.ts` als
`it.todo` benannt (Login-Cookies, 401/403/429, CSRF, JWKS, Discovery).
`AUTH_MODE=session` wird ueber `FrontendDeps.authMode` bzw.
`HistoryReaderOptions` abgebildet.

## Festlegungen fuer die Implementierung

- Fehlerbodies exakt nach rest.yaml `ErrorBody` (`additionalProperties: false`);
  202 exakt `{ status, requestId, baselineSeq }` — nie ein Ergebnis.
- `requestId`: UUID v4, Kleinbuchstaben (Muster aus rest.yaml); ungueltig →
  400 `not_uuid`, nie 502.
- Zeitstempel: ISO 8601 / RFC 3339, UTC, Millisekunden, `Z`.
- pg liefert BIGINT als String: Writer/Reader normalisieren `seq`/`result`
  zu Zahlen; `created_at` (Date) wird zu ISO-UTC mit Millisekunden.
- Spaltennamen folgen dem provisorischen Vorschlag in database.md §2
  (`calculation`, `request_id`, `operand_a`, ...); die Tests pruefen die
  FIXED-Semantik (Statement-Form, Maske, Grenzen), nicht die Namen im Detail.
- Keine neuen npm-Abhaengigkeiten fuer dieses Geruest noetig: protobufjs und
  @grpc/proto-loader sind bereits vorhanden; der Schema-Validierer
  (`result-schema.ts`) liest die normative Schema-Datei und implementiert
  genau die benutzten 2020-12-Keywords (ajv@6 im Root kann kein 2020-12).

## RED-Beleg

Siehe Task TASK-65.1.2: `npm test` scheitert an den fehlenden Modulen
(dynamische Imports), waehrend `npm run lint`, `npm run typecheck` und die
bestehenden Prozess-Tests gruen bleiben.
