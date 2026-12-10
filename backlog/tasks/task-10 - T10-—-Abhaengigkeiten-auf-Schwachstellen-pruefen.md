---
id: TASK-10
title: T10 — Abhaengigkeiten auf Schwachstellen pruefen
status: To Do
assignee: []
created_date: '2026-12-09 18:20'
updated_date: '2026-12-10 15:59'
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
- [ ] #1 Die drei gemeldeten Schwachstellen sind benannt und je Paket bewertet
- [ ] #2 Fuer jede Schwachstelle ist entschieden ob sie behoben oder als Abweichung dokumentiert wird
- [ ] #3 Die veraltete eslint-Version ist bewertet und die Entscheidung ist dokumentiert
- [ ] #4 Nach einer Aktualisierung laufen lint typecheck build und format:check weiterhin gruen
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
<!-- COMMENTS:END -->
