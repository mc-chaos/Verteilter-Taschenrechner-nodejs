---
id: TASK-1
title: T1 — Spezifikation und Projektdoku uebernehmen
status: To Do
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 00:31'
labels: []
milestone: m-0
dependencies: []
type: docs
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Uebernahme der fachlichen Spezifikation und der Schnittstellenvertraege aus dem Referenzprojekt sowie Ausfuellen aller Template-Platzhalter. Zusaetzlich ADRs fuer die Abweichungen Node 22 statt Node 24 und DB/MQ als rootless Podman.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 docs/requirements/REQUIREMENTS.md existiert und beschreibt alle fachlichen Anforderungen und Akzeptanzkriterien AC-1 bis AC-8
- [ ] #2 docs/specs enthaelt rest.yaml calculator.wsdl mqtt.md result.schema.json und database.md
- [ ] #3 docs/adr enthaelt je einen ADR fuer die Node-22-Abweichung und fuer den Podman-Betrieb von DB und MQ
- [ ] #4 docs/index.md verlinkt alle neuen Dokumente und die Ankerkette ist stimmig
- [ ] #5 In docs README.md und CHANGELOG.md steht kein Platzhalter in doppelten geschweiften Klammern mehr
<!-- AC:END -->
