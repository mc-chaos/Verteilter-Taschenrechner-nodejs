---
id: TASK-4
title: T4 — Backend mit SOAP Arithmetik DB-Write und MQTT-Publish
status: To Do
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 22:42'
labels: []
milestone: m-0
dependencies: []
type: feature
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Backend-Dienst gemaess WSDL und Spezifikation inklusive Rechenkern und Reihenfolge Write dann Publish dann Ack.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Die WSDL-Datei unter src/backend/wsdl ist byte-identisch mit docs/specs/calculator.wsdl
- [ ] #2 Die Operation Calculate antwortet ausschliesslich mit status accepted und traegt kein Ergebnis
- [ ] #3 Der Rechenkern nutzt BigInt mit Ganzzahldivision und wirft RangeError bei unbekanntem Operator
- [ ] #4 Ein DB-Write erfolgt vor dem MQTT-Publish und der Publish vor dem SOAP-Ack
- [ ] #5 Schemaverstoesse erzeugen soap:Client und interne Fehler erzeugen soap:Server ohne Publish
- [ ] #6 Die Unit-Tests des Backends laufen gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: judge
created: 2026-12-09 22:13
---
## Votum Judge (TASK-4)

**AC #1 — WSDL byte-identisch: erfuellt.**
Selbst geprueft: `cmp src/backend/wsdl/calculator.wsdl docs/specs/calculator.wsdl` Exit 0; SHA-256 beider Dateien identisch (7f41f663…5463e42). Zusaetzlich gruen: `tests/unit/backend/wsdl.test.ts` (Buffer.equals, Byte-Vergleich, wsdl.test.ts:9-16).

**AC #2 — Calculate antwortet ausschliesslich status accepted, kein Ergebnis: erfuellt (Handler-Ebene), Auflage siehe Punkt A.**
`createCalculateHandler` (service.ts:87-126) gibt ausschliesslich `{ status: "accepted" }` zurueck (service.ts:89, 124); kein result/seq/timestamp/requestId im Ack. Test soap-contract.test.ts:10-23 prueft `toEqual({ status: "accepted" })`, `Object.keys(...).toEqual(["status"])` und das Fehlen von result/seq/timestamp/requestId.

**AC #3 — Rechenkern BigInt/Ganzzahldivision/RangeError: erfuellt.**
calculator.ts:12-13 `BigInt(a)`/`BigInt(b)`; Ganzzahldivision mit verworfenem Rest calculator.ts:28; RangeError bei unbekanntem Operator calculator.ts:8-9. Test calculator.test.ts: 22 Faelle inkl. 7/2=3 (Z.24-28), 9999*9999=99980001 (Z.34-36), RangeError fuer 7 unbekannte Operatoren (Z.38-43).

**AC #4 — Reihenfolge Write → Publish → Ack: erfuellt.**
service.ts: validate (93) → db.insert (109) → mqtt.publish (117) → return Ack (124). Test processing-order.test.ts:8-30 ueber Ereignisprotokoll ["db:write","mqtt:publish","soap:ack"]; Z.32-62 beweist, dass das Ack auf den Abschluss des Publish wartet (Publish-Gate).

**AC #5 — soap:Client bei Schemaverstoss, soap:Server bei internem Fehler, ohne Publish: erfuellt (Handler-Ebene).**
ClientFault.faultCode = "soap:Client" (faults.ts:3-10), ServerFault.faultCode = "soap:Server" (faults.ts:12-19). service.ts: validate wirft ClientFault (63/72/75/78/81); DB-Fehler → ServerFault (108-113), Publish liegt danach, findet also nicht statt. Tests: validation.test.ts (20 Faelle, je kein db.insert, kein mqtt.publish), soap-contract.test.ts:25-35 (Client) und :37-50 (Server, kein Publish).

**AC #6 — Unit-Tests gruen: erfuellt.**
Selbst ausgefuehrt: `npx vitest run tests/unit/backend` → 6 Dateien, 54 Tests bestanden, 0 fehlgeschlagen. Kein .skip/.todo/.only im Testbaum (grep leer). Ergaenzend selbst geprueft: `tsc --noEmit` (Wurzel und -p src/backend) Exit 0, `eslint src tests` Exit 0, `prettier --check src` Exit 0.

**Vollstaendigkeit der Nachweise (Test-Gate): vollstaendig.**
Jedes AC ist durch mindestens einen aussagekraeftigen Test oder einen selbst verifizierten Befehl belegt; kein Test abgeschwaecht oder uebersprungen. Rollenpruefung: Smith-Commit 98733bd traegt genau einen Role: smith-Trailer und aendert nur vier Dateien unter src/ (git show --stat 98733bd); `git diff 4c4681c..HEAD -- tests/` leer (Tests unveraendert vom Prover).

**Punkt A — Scope von AC #2 (fehlender SOAP-Endpoint).**
AC #2 ist auf Handler-Ebene erfuellt: Der Handler ist die Implementierung der WSDL-Operation Calculate (calculator.wsdl:107-110) und antwortet ausschliesslich mit `{ status: "accepted" }`. Es existiert aber kein SOAP-Endpoint: src/backend/src/index.ts:2 ist `export {};`, kein SOAP-Server, keine Bindung der Operation, keine konkrete DB-/MQTT-Implementierung. Damit ist die Task-Beschreibung „Backend-Dienst gemaess WSDL und Spezifikation" und der Task-Titel „Backend mit SOAP …" nicht vollstaendig umgesetzt, obwohl kein AC sie ausdruecklich fordert. Die WSDL erklaert die SOAP-Form selbst als PROVISIONAL und an ADR/TASK-5.2 delegiert (calculator.wsdl:19-26). Der Prover hat mit soap-contract.test.ts:1-3 bewusst den Server nicht hochgefahren und den Vertrag auf Handler-Ebene festgelegt. Urteil: AC #2 erfuellt; der fehlende SOAP-Endpoint ist kein AC-Verstoss, aber ein benennbarer Mangel gegen die Task-Beschreibung und wird als Auflage gefuehrt (unten).

**Punkt B — blockierender MegaLinter-Befund auf src/backend/wsdl/calculator.wsdl.**
Selbst nachvollzogen: Die Kopie ist byte-identisch mit docs/specs/calculator.wsdl (AC #1) und endet ohne abschliessenden Zeilenumbruch; die Vorlage ist in .megalinter.yaml per FILTER_REGEX_EXCLUDE ausgenommen (docs/specs/calculator\.wsdl), die Kopie unter src/backend/wsdl/calculator\.wsdl jedoch nicht. Ein Formatieren der Kopie wuerde AC #1 brechen. Die Behebung ist die Erweiterung der Ausnahme um die Kopie; sie ist als TASK-12 in Arbeit (Branch M1/task-12-lint-wsdl-hook, Commit 1a736df, fuegt src/backend/wsdl/calculator\.wsdl in FILTER_REGEX_EXCLUDE hinzu), noch nicht in main gemergt. Bewertung: Der Befund blockiert NICHT das Judge-Gate (kein AC betroffen, kein Produktcode-Fehler, kein stilistischer Mangel des Smith), er ist aber eine Merge-Bedingung nach main (DoD „alle Checks gruen", „kein Merge ohne gruene Checks"). Dass der Smith-Commit 98733bd ohne MegaLinter-Pruefung entstand (Hook uebersprang sie), aendert daran nichts: Der Befund ist ein Fehlalarm gegenueber der Projektsemantik (Vertragskopien werden nicht stillschweigend umformatiert) und gehoert ueber TASK-12 behoben.

**Fruehere Gates / Auflagen.**
Der Prover-Lauf (01d8f77) ist durch den Merge von main (4c4681c) ueberholt; die Tests im HEAD sind die des Provers und gruen. Dem Validator-Abschluss „bereit fuer das Judge-Gate: ja" stimme ich zu. Seine beiden Vorbehalte sind behandelt: (a) MegaLinter-Schutz unwirksam → Punkt B (Merge-Bedingung ueber TASK-12); (b) SOAP-Verdrahtung fehlt → Punkt A (Auflage).

**Gesamtverdikt: pass mit Auflagen.**

Auflagen (einzeln pruefbar, vor Merge nach main):
1. SOAP-Endpoint: Die Operation Calculate muss als erreichbarer SOAP-Endpoint existieren oder ausdruecklich einem benannten Folge-Task (inkl. SOAP-Library-ADR) zugeordnet werden, sodass die Task-Beschreibung „Backend-Dienst gemaess WSDL" erfuellt ist.
2. MegaLinter: Der Befund auf src/backend/wsdl/calculator.wsdl muss vor dem Merge behoben sein — durch Mergen von TASK-12 (FILTER_REGEX_EXCLUDE um die Kopie erweitern), sodass `megalinter run` ueber den Baum Exit 0 liefert. Ohne TASK-12 im Baum ist der TASK-4-Merge blockiert (gruene Checks Pflicht).
---

author: backlog
created: 2026-12-09 22:37
---
Auflagen des Judge-Votums zu TASK-4 erfuellt.

Das Judge-Votum lautet "pass mit Auflagen" (zwei Auflagen). Beide Auflagen sind jetzt erfuellt.

Auflage 1 (SOAP-Endpoint): Der SOAP-Endpoint ist nicht Teil von TASK-4, sondern ausdruecklich dem Folge-Task TASK-13 zugeordnet (Titel "T13 — SOAP-Endpoint und SOAP-Library-ADR anlegen", Status To Do, sechs Abnahmekriterien). Begruendung: Die Endpoint-Form ist in docs/specs/calculator.wsdl Zeilen 19-26 ausdruecklich PROVISIONAL und an eine ADR delegiert. Die ADR darf SOAP 1.1 vs. 1.2, document/literal vs. rpc/literal, Namespace, Pfad und Port anpassen, aber nicht die festgeschriebene Semantik. Ein Implementieren ohne ADR wuerde auf einer Form aufbauen, die die ADR spaeter aendern darf.

Auflage 2 (MegaLinter): Der blockierende MegaLinter-Befund an src/backend/wsdl/calculator.wsdl ist durch TASK-12 behoben (Merges 8776aaf und 5a9b5c2 in main). Die Ausnahme in .megalinter.yaml umfasst jetzt die Kopie. Beleg ist der MegaLinter-Lauf ueber den TASK-4-Worktree: Exit 0, keine blockierenden Befunde. Non-blocking meldet JSON_PRETTIER eine Formatierung an docs/specs/result.schema.json (vorbestehend aus main, auf diesem Branch unveraendert); an src/backend/wsdl/calculator.wsdl gibt es keinen EditorConfig-Befund mehr.

Hinweis: TASK-13 liegt zum Zeitpunkt dieses Kommentars als Task-Datei im Haupt-Checkout und kommt mit seiner Umsetzung nach main.
---

author: judge
created: 2026-12-09 22:42
---
## Votum Judge (TASK-4) — Abschluss

Pruefung der beiden Auflagen aus meinem Votum vom 2026-12-09 22:13 (Kommentar 1).

**Auflage 1 (SOAP-Endpoint zugeordnet): erfuellt.**
Der Folge-Task TASK-13 („T13 — SOAP-Endpoint und SOAP-Library-ADR anlegen", Status To Do, sechs Abnahmekriterien) ist angelegt und im TASK-4-Kommentar (author: backlog, Commit 52f4a76) ausdruecklich benannt. Die Begruendung, warum der Endpoint nicht ohne ADR implementiert werden darf, ist stichhaltig: Die Endpoint-Form ist in docs/specs/calculator.wsdl Zeilen 19-26 ausdruecklich PROVISIONAL und an eine ADR delegiert; die ADR darf SOAP 1.1/1.2, document/literal vs. rpc/literal, Namespace, Pfad und Port anpassen, nicht aber die festgeschriebene Semantik. Ein Implementieren ohne ADR wuerde auf einer Form aufbauen, die die ADR spaeter aendern darf. Damit ist der von mir in Auflage 1 genannte ODER-Zweig („existieren oder ausdruecklich einem benannten Folge-Task inklusive SOAP-Library-ADR zugeordnet") erfuellt; der Mensch hat diesen Zweig gewaehlt.

**Auflage 2 (MegaLinter): erfuellt.**
TASK-12 ist nach main gemergt (8776aaf, 5a9b5c2); .megalinter.yaml:74 nimmt jetzt auch src/backend/wsdl/calculator\.wsdl aus; main wurde in den Worktree gemergt (f2b1734). Eigener MegaLinter-Lauf (selbst ausgefuehrt): /home/sbrechmann/.local/bin/megalinter run --runtimes auto → Exit 0. Befundliste: BASH shellcheck 7 Dateien 0 Fehler, BASH shfmt 7 Dateien 0 Fehler, EDITORCONFIG editorconfig-checker 105 Dateien 0 Fehler, JAVASCRIPT eslint 1 Datei 0 Fehler, TYPESCRIPT eslint 13 Dateien 0 Fehler. Einziger Befund: JSON_PRETTIER an docs/specs/result.schema.json, non-blocking, vorbestehend aus main (letzte Aenderung 45737e1, auf diesem Branch unveraendert). An src/backend/wsdl/calculator.wsdl gibt es keinen EditorConfig-Befund mehr.

**TASK-13-ACs (Deckung der Luecke aus Punkt A): vollstaendig.**
AC #1: ADR unter docs/adr/ fuer SOAP-Library und Endpoint-Form, festgeschriebene Semantik bleibt — deckt die geforderte ADR ab.
AC #2: Endpoint erreichbar, Calculate antwortet ausschliesslich accepted ohne Ergebnis/seq/Zeitstempel — deckt Erreichbarkeit + Ack-only ab (die TASK-4-AC #2 auf Handler-Ebene bereits erfuellt).
AC #3: ungueltiger Request soap:Client, interner Fehler soap:Server ohne Publish — deckt die Fault-Faelle ab (TASK-4-AC #5 auf Handler-Ebene).
AC #4: Aufruf Frontend → Backend ueber echten Transport mit 5000-ms-Timeout — deckt genau die fehlende Verdrahtung ab.
AC #5: bestehende Unit-Tests bleiben gruen — Regression.
AC #6: beide WSDL-Dateien bleiben byte-identisch — schuetzt TASK-4-AC #1 bei der ADR-Anpassung.
TASK-13 schliesst damit die Luecke, die ich in Punkt A benannt hatte (Handler erfuellt den Vertrag, Operation aber nicht erreichbar), vollstaendig.

**Verweis auf noch nicht in main liegenden Task.**
Der Umstand, dass TASK-13 zum Merge-Zeitpunkt als untracked Datei im Haupt-Checkout liegt und erst mit seiner Umsetzung nach main kommt, ist kein Hindernis: Meine Auflage 1 verlangte ausdruecklich „existieren ODER einem benannten Folge-Task zugeordnet". Die Zuordnung ist benannt, im TASK-4-Kommentar dokumentiert und in der TASK-13-Datei (untracked, nur lesend geprueft) mit sechs ACs substanziell hinterlegt. Die Nachverfolgbarkeit ist damit gewahrt; der Folge-Task traegt die Restlast selbst.

**Produktcode und Task-Zustand.**
`git diff --stat 98733bd..HEAD -- src/` leer — die vier Quelldateien des Smith (calculator.ts, faults.ts, service.ts, index.ts) und die WSDL-Kopie sind unveraendert. Kein AC abgehakt (grep „^- \[x\]" = 0), Status weiterhin To Do. Arbeitsbaum sauber (nur mein Kommentar und megalinter-reports/, gitignored, kommen hinzu).

**Gesamtverdikt: bereit fuer den Merge nach main: ja.**
Beide Auflagen sind erfuellt und belegt. Der Merge von TASK-4 nach main ist damit aus Judge-Sicht freigegeben; TASK-13 bleibt der eigene Folge-Task fuer SOAP-Endpoint und ADR.
---
<!-- COMMENTS:END -->
