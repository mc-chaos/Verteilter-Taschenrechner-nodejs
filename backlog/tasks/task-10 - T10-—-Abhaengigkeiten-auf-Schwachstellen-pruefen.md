---
id: TASK-10
title: T10 — Abhaengigkeiten auf Schwachstellen pruefen
status: Done
assignee: []
created_date: '2026-12-09 18:20'
updated_date: '2026-12-10 16:05'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
npm ci meldet drei Schwachstellen in den Abhaengigkeiten und eslint ist als veraltet markiert. Pruefung und Entscheidung ueber Aktualisierung oder dokumentierte Abweichung.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Die drei gemeldeten Schwachstellen sind benannt und je Paket bewertet
- [x] #2 Fuer jede Schwachstelle ist entschieden ob sie behoben oder als Abweichung dokumentiert wird
- [x] #3 Die veraltete eslint-Version ist bewertet und die Entscheidung ist dokumentiert
- [x] #4 Nach einer Aktualisierung laufen lint typecheck build und format:check weiterhin gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-10 15:59
---
Bestandsaufnahme Abhaengigkeiten (Stand Branch M1/task-10-abhaengigkeiten, npm ci):

Drei gemeldete Schwachstellen, alle transitiv unter vitest, alle im devDependency-Zweig (vitest@3.2.7 ist devDependency der Workspace-Wurzel):
1) tinypool 1.1.1 (installiert), severity critical, isDirect=false, via vitest. Titel: 'Prototype Pollution gadget in worker options leads to Remote Code Execution' (GHSA-5gmw-xhrv-c9v3, range <=2.1.0) und 'Prototype Pollution Gadget to RCE in run() options' (GHSA-85c8-ppgw-ccpr, range <2.1.2). npm-Fix: vitest 5.1.2 (isSemVerMajor).
2) vitest 3.2.7 (installiert), severity critical, isDirect=true, via @vitest/mocker + tinypool + eigene Beratung 'Path Traversal / Arbitrary File Read via @vitest/mocker Redirect Mock' (GHSA-82fw-gwwq-j7x9). npm range 0.0.95 - 4.1.10. npm-Fix: vitest 5.1.2 (isSemVerMajor).
3) @vitest/mocker 3.2.7 (installiert), severity moderate, isDirect=false, via vitest. Titel: 'Path Traversal / Arbitrary File Read via Redirect Mock' (GHSA-82fw-gwwq-j7x9, range >=2.1.0 <4.1.11) und 'Code injection via unauthenticated manual mock registration' (GHSA-qxg6-89mg-rqv8, range >=2.1.0-beta.7 <4.1.12). npm-Fix: vitest 5.1.2 (isSemVerMajor).

Einordnung Runtime vs. Dev: Alle drei Pakete sind Entwicklungsabhaengigkeiten (Test-Laufzeit). Laufzeitabhaengigkeiten beider Deployables sind ausschliesslich express@5.3.0, mqtt@5.17.0, pg@8.23.1, soap@1.14.2 — keine davon ist betroffen.

Beanspruchung im Projekt: vitest wird in 21 Testdateien unter tests/ importiert und ueber 'npm test' (vitest run) ausgefuehrt. @vitest/mocker und tinypool werden in src/, tests/, scripts/, config/ nirgends direkt importiert (0 Treffer) — reine transitive vitest-Abhaengigkeiten.

eslint: installiert 9.39.5, npm meldet 'This version is no longer supported' (post-checkout-Warnung) und npm outdated fuehrt Latest 10.16.0. eslint ist devDependency.

Hinweis: npm audit --json lieferte EXIT 1 (Schwachstellen gefunden), Registry war erreichbar (npm view/outdated liefern Daten).
---

author: governance
created: 2026-12-10 16:05
---
Bewertung je Paket (AC #1):

- vitest@3.2.7 — critical, direkte devDependency. Advisories: GHSA-82fw-gwwq-j7x9 (Path Traversal / Arbitrary File Read via @vitest/mocker Redirect Mock), GHSA-qxg6-89mg-rqv8 (Code injection via unauthenticated manual mock registration). Aktiv genutzt: 21 Testdateien unter tests/ importieren vitest.
- tinypool@1.1.1 — critical, transitiv ueber vitest. Advisories: GHSA-5gmw-xhrv-c9v3 und GHSA-85c8-ppgw-ccpr (Prototype Pollution Gadget bis Remote Code Execution). Im Projekt nirgends direkt importiert.
- @vitest/mocker@3.2.7 — moderate, transitiv ueber vitest. Advisories: GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8. Im Projekt nirgends direkt importiert.
- Einordnung: Alle drei sind Entwicklungsabhaengigkeiten im Testpfad. Die Laufzeitabhaengigkeiten beider Deployables — express@5.3.0, mqtt@5.17.0, pg@8.23.1, soap@1.14.2 — sind nicht betroffen.

Entscheidung (AC #2): Alle drei Schwachstellen werden behoben, nicht als Abweichung dokumentiert. Umgesetzt in 762bf57 durch vitest 3.2.7 -> 5.1.2. tinypool ist danach nicht mehr installiert, @vitest/mocker auf 5.1.2 gehoben. npm audit meldet 0 Schwachstellen.

eslint (AC #3): Installiert war 9.39.5, von npm als nicht mehr unterstuetzt gemeldet. Bewertung: typescript-eslint@8.75.0 verlangt eslint: ^8.57.0 || ^9.0.0 || ^10.0.0, unterstuetzt also eslint 10 — ein Sprung ist ohne zweiten Major moeglich. Zusaetzlich noetig war @eslint/js von ^9.39.5 auf ^10.0.1, weil eslint.config.js dieses Paket importiert und @eslint/js@10.16.0 nicht existiert. Entscheidung: behoben, umgesetzt in 7d4ec87 auf eslint@10.16.0 und @eslint/js@10.0.1. eslint.config.js blieb unveraendert, es gab keine neuen Lint-Befunde.

Nachweis (AC #4): Nach beiden Aktualisierungen: npm run lint Exit 0, npm run typecheck Exit 0, npm run build Exit 0, npm run format:check Exit 0, npm test Exit 0 mit 20 Testdateien und 207 Tests.
---
<!-- COMMENTS:END -->
