---
id: TASK-5
title: T5 — Frontend-Kern mit REST Ergebnis-Speicher MQTT-Subscriber und History
status: To Do
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 22:38'
labels: []
milestone: m-0
dependencies: []
type: feature
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Frontend-Dienst mit REST-Schnittstelle statischer WebUI Ergebnis-Speicher MQTT-Subscriber und History.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 POST /api/calculation antwortet 202 mit status requestId und baselineSeq und validiert vor dem Backend-Kontakt
- [ ] #2 GET /api/result liefert 200 mit Payload oder 204 ohne Body
- [ ] #3 GET /api/history liefert maximal zehn Eintraege absteigend nach seq und ohne das aktuelle Ergebnis
- [ ] #4 Das Fehlerformat entspricht exakt der Spezifikation mit code field und reason
- [ ] #5 Die Unit-Tests des Frontends laufen gruen
- [ ] #6 Der Ergebnis-Speicher und der MQTT-Subscriber des Frontends arbeiten gemaess Spezifikation
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: judge
created: 2026-12-09 22:30
---
## Votum Judge (TASK-5)

**Gesamturteil: pass mit Auflagen.**

**AC #1 — POST /api/calculation (202 + Validierung vor Backend-Kontakt): erfüllt.**
`app.ts:38-64`: `validateCalculationRequest` zuerst (`:39`), 400-Fehlerformat bei Ablehnung (`:40-49`), dann `baselineSeq` gelesen (`:51`), dann SOAP-Aufruf (`:53`), dann 202 `{status:"accepted", requestId, baselineSeq}` (`:59-63`) ohne `result`-Feld. Nachweise: `calculation.test.ts` — 202-Tests (`:57-130`, inkl. baselineSeq VOR SOAP-Aufruf `:93-112`), 20 Validierungs-Cases (`:257-270`) je mit `soap.calculate` nicht aufgerufen (`:268`), malformed_json ohne SOAP (`:272-288`).

**AC #2 — GET /api/result (200/204): erfüllt.**
`app.ts:66-73`: 204 ohne Body bei leerem Speicher, sonst 200 mit Payload. Nachweis: `result.test.ts` (4 Tests, inkl. Neustart-204 `:61-71`).

**AC #3 — GET /api/history: erfüllt (mit Vorbehalt).**
`app.ts:75-104`: `limit: 10` (`:90`, `:99`), `beforeSeq` exklusiv durchgereicht (`:90`), 400 `INVALID_QUERY/not_integer` (`:80-86`), 503 `HISTORY_UNAVAILABLE` (`:93`, `:102`), Antwort `{entries}`. Nachweis: `history.test.ts` (9 Tests: max 10 absteigend `:43-54`, aktuelles Ergebnis ausgeschlossen `:56-70`, `beforeSeq=0` `:72-78`, <10 `:80-88`, ungültig `:90-108`, DB-Fehler `:110-121`, FR-14 frisch `:123-133`). Vorbehalt: Sortierung `seq DESC` und Ausschluss liegen nicht in Produktionscode, sondern nur im Testdouble `fakeHistory` (`helpers.ts:76-83`) und im I-4-Vertrag (`database.md:96-122`); das produktive History-Repository fehlt. → Auflage 1a.

**AC #4 — Fehlerformat exakt: erfüllt.**
`app.ts`: 400 `{error:{code:"VALIDATION_FAILED",field,reason}}` (`:40-46`), malformed_json über Error-Handler (`:106-123`), 502 `{code:"BACKEND_UNAVAILABLE"}` (`:55`), 503 `{code:"HISTORY_UNAVAILABLE"}` (`:93`,`:102`), 400 `{code:"INVALID_QUERY",field:"beforeSeq",reason:"not_integer"}` (`:80-86`). Alle Codes/Felder/Reasons liegen im ErrorBody-Enum (`rest.yaml:370-397`). Nachweis: die 20 Validierungs-Cases und die 502/503/INVALID_QUERY-Tests prüfen `toEqual` gegen das exakte Objekt.

**AC #5 — Unit-Tests des Frontends grün: erfüllt.**
Eigener Lauf `npx vitest run tests/unit/frontend`: 6 Dateien, 74 Tests, 74 bestanden, 0 fehlgeschlagen, 0 übersprungen. Kein `.skip`/`.todo`/`.only` (grep leer). `npx tsc --noEmit` (Wurzel) und `npx tsc -p src/frontend/tsconfig.json --noEmit` je Exit 0 (selbst verifiziert).

**AC #6 — Ergebnis-Speicher und MQTT-Subscriber gemäß Spezifikation: erfüllt.**
`result-store.ts:21-36` ({latest:null,lastSeq:0}, update setzt beides) ↔ `mqtt.md:81-83`. `mqtt-subscriber.ts`: Topic `taschenrechner/result` (`:8`), QoS 1 (`:37`), ungültig → verwerfen + Log (`:42-45`), Dedup `seq > lastSeq` (`:47-49`), Validierung gemäß `result.schema.json` (`:63-138`; handgeschriebene Validierung, die die Schema-Constraints vollständig spiegelt). Nachweis: `result-store.test.ts` (4) und `mqtt-subscriber.test.ts` (22) grün.

**Punkt A — AC #3-Semantik:** Die Endpunkt-Pflicht (limit 10, beforeSeq durchreichen, {entries}, Fehlerfälle) ist erfüllt und getestet. Die DB-seitige Semantik (ORDER BY seq DESC, WHERE seq<:beforeSeq, LIMIT 10) existiert nur im Testdouble; der Prover hat damit den I-4-Vertrag als Testdouble fixiert. TASK-7 (Abnahmetests AC-1..AC-8) deckt die Semantik end-to-end ab (REQUIREMENTS AC-2: „bis zu zehn jüngste, neueste zuerst, schließt aktuelles aus"), setzt aber das produktive Repository voraus. Das AC ist für den TASK-5-Endpunkt erfüllt; die produktive Realisierung ist ein Folge-Task.

**Punkt B — drei Scope-Punkte:**
1. `history-repository.ts` nur Interface, keine pg-Implementierung: verletzt kein AC (AC #3 delegiert an das injizierte Repository), verlässt aber die in Beschreibung/„History" angelegte Lauffähigkeit. → Folge-Task.
2. `index.ts` Stub (`export {}`), kein `listen`/`createApp`/MQTT-Client/`pg`: der Dienst ist nicht lauffähig verdrahtet. Kein AC verlangt Lauffähigkeit; die Tests erzeugen die Express-App direkt. → Folge-Task (Verdrahtung).
3. Statische WebUI-Routen `/`, `/app.js`, `/style.css` (`rest.yaml:87-123`) fehlen (kein `express.static`). **TASK-9 deckt sie NICHT ab:** TASK-9 schreibt ausschließlich unter `src/frontend/public` (nur die Assets) und hat kein AC für die express-Routen; die Routen sind Servercode unter `src/frontend/src` (Rolle smith). → Folge-Task oder ausdrückliche Scope-Entscheidung. Analog TASK-4 ist die ausdrückliche Zuordnung zu einem benannten Folge-Task nötig.

**Punkt C — SOAP-Client nur Interface:** AC #1 wird nicht berührt: Validierung und Reihenfolge sind im Code (`app.ts:39` vor `:53`), der Backend-Kontakt läuft über das injizierte `SoapCalculator`-Double. Die 5000-ms-Überschreitung ist als generische `withTimeout`-Hülle (`soap-calculator.ts:24-43`) vorhanden und am injizierten Promise angewendet (`app.ts:53`); `SOAP_TIMEOUT_MS=5000` ist separat gepinnt (`soap-timeout.test.ts:19-21`). Als Teil eines konkreten SOAP-Clients ist sie erst mit der Verdrahtung realisiert — ein Folge-Task-Thema, kein AC-Verstoß.

**Punkt D — Timeout-Text:** Die Zuordnung trägt. `rest.yaml:65-67` und FR-10 (`REQUIREMENTS.md:62-64`) schreiben den Text der WebUI nach 10 s vor („die Oberfläche zeigt"), nicht dem SOAP-Client nach 5 s. Am Backend-Kontakt (`rest.yaml:184-205`) ist kein Text vorgeschrieben, nur 502 `BACKEND_UNAVAILABLE`; der 5000-ms-SOAP-Timeout (`rest.yaml:134`) ist maschinenlesbar und korrekt auf 502 abgebildet. Der Text gehört zu TASK-9 AC #2 („Nach zehn Sekunden erscheint exakt der spezifizierte Timeout-Text"). Kein Mangel.

**Punkt E — Testabdeckung:** Für die ACs ausreichend. Grenzprüfungen an `SOAP_TIMEOUT_MS` gekoppelt, aber die separate Konstantenprüfung pinnt 5000; der Unhandled-Rejection-Nachweis (Prozess-Event + zwei `nextTick`) ist fragil, aber aussagekräftig und grün. Die drei Scope-Punkte aus B sind Scope-Lücken, keine Testlücken.

**Vollständigkeit der Nachweise:** Für die ACs vollständig; 74/74 grün und tsc grün selbst verifiziert, kein abgeschwächter/übersprungener Test. Keine für ein AC nötige Prüfung fehlt; Integration/E2E gegen den echten Stack ist TASK-7.

**Auflagen (vor Merge nach main):**
1. Ausdrückliche Zuordnung der drei fehlenden Laufzeit-Bausteine zu einem benannten Folge-Task (analog TASK-4): (a) produktives History-Repository I-4 (pg, ORDER BY seq DESC LIMIT 10, WHERE seq<:beforeSeq), (b) konkreter SOAP-Client I-2 (WSDL-Aufruf, 5000-ms-Timeout), (c) Start-Verdrahtung `index.ts` (listen/createApp/mqtt.connect/pg.Pool) inklusive statischer WebUI-Routen `/`, `/app.js`, `/style.css`. **Ein neuer Task ist nötig:** weder TASK-9 (nur Assets) noch TASK-7 (nur Tests) noch TASK-6 (nur Doku) deckt diese ab.
2. PROVISIONAL-Anteile (physisches DB-Schema `database.md §2`, Reconnect/Retry `mqtt.md §5.5`) brauchen eine ADR-Entscheidung; sie gehört in denselben Folge-Task (AGENTS.md „Die Spezifikation ist verbindlich").
---

author: backlog
created: 2026-12-09 22:33
---
Auflagen zu TASK-5 erfuellt (Folge-Task TASK-15)

Das Judge-Votum lautet pass mit zwei Auflagen. Beide Auflagen sind mit diesem Kommentar erfuellt.

Auflage 1 - erfuellt: Die drei fehlenden Laufzeit-Bausteine sind ausdruecklich dem Folge-Task TASK-15 zugeordnet ("T15 — Frontend-Laufzeit-Bausteine und ADR", Status To Do, 6 Abnahmekriterien). Zuordnung: (a) produktives History-Repository, (b) konkreter SOAP-Client, (c) Start-Verdrahtung index.ts inklusive der statischen WebUI-Routen /, /app.js und /style.css. Begruendung: TASK-9 deckt die statischen WebUI-Routen nicht ab (er schreibt ausschliesslich src/frontend/public und hat kein AC fuer Express-Routen), TASK-7 ist nur Test, TASK-6 nur Doku. Der Judge hat das geprueft; damit ist ein benannter Folge-Task notwendig.

Auflage 2 - erfuellt: Die PROVISIONAL-Anteile (physisches DB-Schema, seq-Vergabe, Reconnect- und Retry-Verhalten des MQTT-Subscribers) sind der ADR im selben Folge-Task TASK-15 zugeordnet (AC #1 von TASK-15).

Abgrenzung zu TASK-13: TASK-13 ist die Backend-Seite (erreichbarer SOAP-Endpoint plus ADR zur Library- und Endpoint-Form), TASK-15 die Frontend-Seite. Beide gehoeren zusammen, weil ein Aufruf die andere Seite erreichen muss (AC #4 von TASK-13).

Hinweis: TASK-15 liegt zum Zeitpunkt dieses Kommentars als Task-Datei im Haupt-Checkout und kommt mit seiner Umsetzung nach main.
---

author: judge
created: 2026-12-09 22:38
---
## Votum Judge (TASK-5) — Abschluss der Auflagenpruefung

**Auflage 1 (Zuordnung der drei Laufzeit-Bausteine zu einem benannten Folge-Task): erfuellt.**
Der Kommentar (author: backlog) benennt TASK-15 ausdruecklich mit Titel („T15 — Frontend-Laufzeit-Bausteine und ADR"), Status (To Do) und sechs Abnahmekriterien. Er ordnet alle drei Bausteine zu: (a) produktives History-Repository, (b) konkreter SOAP-Client, (c) Start-Verdrahtung index.ts inklusive der statischen WebUI-Routen /, /app.js, /style.css. Er begruendet, warum kein bestehender Task die Luecken deckt (TASK-9 nur Assets unter src/frontend/public, TASK-7 nur Test, TASK-6 nur Doku). Die Abgrenzung zu TASK-13 ist benannt (Backend- vs. Frontend-Seite).

**Auflage 2 (ADR fuer die PROVISIONAL-Anteile im selben Folge-Task): erfuellt.**
Der Kommentar ordnet die PROVISIONAL-Anteile der ADR in TASK-15 zu (AC #1). TASK-15 AC #1 deckt physisches DB-Schema, seq-Vergabe sowie Reconnect-/Retry-Verhalten ab und haelt fest, dass der Vertragstext unveraendert bleibt.

**Beurteilung der sechs TASK-15-ACs:** Alle decken die drei Bausteine und die ADR ab und sind pruefbar formuliert. AC #2 (History-Repository: max 10, absteigend nach seq, Ausschluss ueber beforeSeq) schliesst exakt den Vorbehalt zu AC #3 von TASK-5 — die Sortier-/Ausschluss-Semantik lag bisher nur im Testdouble. AC #5 (statische Routen) schliesst den Befund, dass TASK-9 die Routen nicht abdeckt. AC #1 deckt Auflage 2. AC #3 (SOAP-Client auf echtem Transport) und AC #4 (index.ts-Verdrahtung) decken die Bausteine (b) und (c). AC #6 sichert Regression und Double-Kompatibilitaet.

**Abgrenzung TASK-13/TASK-15: tragfaehig, keine Luecke.** TASK-13 AC #4 („Ein Aufruf vom Frontend erreicht das Backend ueber einen echten Transport, sodass die 5000-ms-Zeitueberschreitung greift") und TASK-15 AC #3 („Ein konkreter SOAP-Client ruft das Backend auf, und die 5000-ms-Zeitueberschreitung greift auf einem echten Transport") decken gemeinsam ab, dass ein Aufruf die andere Seite erreicht — einmal von der Empfaenger-Seite (Backend, TASK-13) und einmal von der Sender-Seite (Frontend, TASK-15). Es entsteht kein Zwischenraum, den keiner der beiden schliesst.

**Verweis auf einen noch nicht in main liegenden Task: unproblematisch.** Auflage 1 verlangte die ausdrueckliche Zuordnung zu einem benannten Folge-Task, nicht dessen Fertigstellung vor dem Merge. TASK-15 ist benannt, im committeten Kommentar a057278 referenziert und als Task-Datei vorhanden; die Umsetzung laeuft ueber dessen eigene Gate-Kette (gleiches Muster wie TASK-4 → TASK-13). Die Benennung genuegt.

**Produktcode unveraendert:** `git show --stat a057278` beruehrt genau eine Datei (backlog/tasks/task-5); `git diff --stat ab5df18..HEAD -- src/ tests/` zeigt nur die vier urspruenglichen Commits, keine neue Aenderung an src/ oder tests/. Kein AC abgehakt, Status bleibt To Do.

**Gesamtverdikt: bereit fuer den Merge nach main — ja.** Beide Auflagen sind erfuellt; TASK-15 schliesst die drei Laufzeit-Luecken und die ADR-Auflage, und die Abgrenzung zu TASK-13 ist lueckenlos.
---
<!-- COMMENTS:END -->
