---
id: TASK-7
title: T6 — Vertrags- und Abnahmetests AC-1 bis AC-8
status: To Do
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 00:31'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Vertragstests gegen die Spezifikationsdateien sowie Integrations- und Abnahmetests gegen den echten Vier-Prozess-Stack.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Vertragstests pruefen REST-Schema Ergebnis-Payload und WSDL-Form inklusive Byte-Identitaet beider WSDL-Kopien
- [ ] #2 Die Abnahmetests AC-1 bis AC-8 laufen gruen gegen den echten Stack
- [ ] #3 Ein Ausfall von Backend oder Broker wird gemaess FR-16 isoliert und die History bleibt erhalten
- [ ] #4 Die Testlaeufe sind reproduzierbar und ohne Internetzugriff ausfuehrbar
<!-- AC:END -->
