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
- `tests/webui/` — WebUI-Verhaltenstests in der Node-VM mit DOM-Double
  (ADR-010): Polling/Timeout, Anzeige-Gate, Validierungstexte, Verlauf
  (TASK-65.3.1). Harness: `tests/helpers/webui.ts`.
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

### WebUI-Assets und VM-Vertrag (TASK-65.3.1, bindend fuer TASK-65.3.2)

Die WebUI-Tests (`tests/webui/`, `tests/contract/rest-webui.test.ts`) pinnen
folgende Pfade und Schnittstellen. ADR-010 bleibt verbindlich: Node-VM mit
minimalem DOM-Double, kein jsdom, keine neue npm-Abhaengigkeit.

**Assets (neu, unter `src/frontend/public/`):**

| Datei        | Auslieferung                                                 |
| ------------ | ------------------------------------------------------------ |
| `index.html` | `GET /` — 200 `text/html`, byte-identisch mit der Datei      |
| `app.js`     | `GET /app.js` — 200 `application/javascript`, byte-identisch |
| `style.css`  | `GET /style.css` — 200 `text/css`, byte-identisch            |

HTML-Pins (ADR-007): alle acht IDs als `id="..."` (`operand-a`, `operand-b`,
`operator`, `submit`, `result-text`, `history-list`, `history-message`,
`project-name`); byte-genau `<p id="project-name">nodejs</p>` im Header;
Einbindung ueber `src="app.js"` und `href="style.css"` (fuehrender `/` erlaubt);
je ein `<option value="X">X</option>` fuer `+ - * /` (ASCII, doppelte
Anfuehrungszeichen, Whitespace zwischen Tags erlaubt); keine typografischen
Zeichen `×`, `÷`, `−` (U+2212).

**app.js in der VM (`tests/helpers/webui.ts`):**

- Plain-Script (kein ES-Modul, keine Imports); Initialisierung sofort bei
  Auswertung, kein `DOMContentLoaded`-Warten. Das DOM-Double ist vorher
  vollstaendig bereitgestellt.
- Globals in der VM: `document`, `fetch`, `crypto.randomUUID`, `setTimeout`,
  `clearTimeout`, `AbortController`, `URL`, `URLSearchParams`, `Date`
  (`Date.now()` = Fake-Uhr), `console`. **Kein `setInterval`**: Polling-Raster
  und Frist laufen ueber verkettete `setTimeout`.
- DOM-Double-API: `document.getElementById(id)` (nur die acht IDs),
  `document.createElement(tag)`; Elemente mit `.value` (Eingaben als String),
  `.textContent` (Ausgaben), `.disabled`, `.children`, `.appendChild(el)`,
  `.replaceChildren(...els)`, `.addEventListener("click", fn)`. Submit wird
  als Klick-Listener auf `#submit` registriert; ein Klick auf ein
  deaktiviertes Element loest nichts aus.
- Verlauf-Rendering: `#history-list` wird mit `replaceChildren()` geleert und
  mit genau einem `li` je Eintrag (newest first) gefuellt. Das Textformat der
  Eintraege und `history-message` sind nicht gepinnt.
- Ergebnis-Anzeige: Format delegiert; gepinnt ist, dass der Ergebniswert als
  Dezimalzahl im `textContent` von `#result-text` erscheint.
- `fetch` mit relativen URLs (`/api/calculation`, `/api/result`,
  `/api/history?beforeSeq=N`); der POST traegt ein `AbortSignal` und wird an
  der Frist abgebrochen. Response-Double: `{ status, ok, json(), text() }`.
- `requestId` je Einsendung frisch aus `crypto.randomUUID()` (Fake liefert
  deterministische Fixture-UUIDs).

**Timing-Pins (rest.yaml Zeilen 32-73, ADR-007):**

- `t0` = POST-Dispatch; absolute Frist `t0 + 10000 ms`, unabhaengig von der
  POST-Latenz; eine spaete 202/502 verlaengert nichts.
- Erster Poll 500 ms nach POST-Abschluss, dann 500-ms-Raster; kein Poll ab
  der Frist (bei sofortiger 202 genau 19 Polls: 500..9500 ms).
- Ist der POST an der Frist offen: abbrechen (`signal.aborted`) und direkt
  Timeout-Zustand. Timeout-Text byte-genau (U+2014), Wartend-Text `Rechnet …`
  (U+2026) nach 202 und nach 502.
- Anzeige nur bei eigener 202 UND exakter requestId-Gleichheit UND
  `seq > baselineSeq`; 502/Transport haelt keine Acceptance (auch nicht bei
  gleicher requestId); eine spaete 202 einer abgebrochenen/vergangenen POST
  wird nie adoptiert.
- `#submit` ab Dispatch deaktiviert (NFR-01), wieder frei nach Anzeige,
  Timeout oder 400; 400 zeigt den gemappten Text und pollt nicht.
- Nach Anzeige Verlauf-Refresh mit `beforeSeq` = seq des angezeigten
  Ergebnisses; beim Seitenstart ohne `beforeSeq`; 503 laesst den gerenderten
  Block unveraendert; die UI schreibt keine Daten (nur der eine POST).

**D1-Lesart `beforeSeq=-1` (TASK-65.3.1):** rest.yaml:306 ("integer >= 0")
und die Beispielantwort rest.yaml:313 (`not_integer`) werden zusammen gelesen:
nicht-ganze und negative Werte ergeben `INVALID_QUERY` / `not_integer`
(kein `out_of_range`). Gepinnt in `rest-history.test.ts` seit TASK-65.1.2.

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
