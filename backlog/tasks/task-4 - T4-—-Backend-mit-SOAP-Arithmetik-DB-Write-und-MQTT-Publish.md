---
id: TASK-4
title: T4 — Backend mit SOAP Arithmetik DB-Write und MQTT-Publish
status: To Do
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 00:31'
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
