---
id: TASK-7
title: T7 — Vertrags- und Abnahmetests AC-1 bis AC-8
status: Done
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-10 16:52'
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
- [x] #1 Vertragstests pruefen REST-Schema Ergebnis-Payload und WSDL-Form inklusive Byte-Identitaet beider WSDL-Kopien
- [x] #2 Die Abnahmetests AC-1 bis AC-8 laufen gruen gegen den echten Stack
- [x] #3 Ein Ausfall von Backend oder Broker wird gemaess FR-16 isoliert und die History bleibt erhalten
- [x] #4 Die Testlaeufe sind reproduzierbar und ohne Internetzugriff ausfuehrbar
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-10 16:52
---
Test-Gate grün auf Branch M1/task-7-vertrags-und-abnahmetests (HEAD 452f83e): 275 von 275 Tests in 22 Dateien — 55 Vertragstests, 13 Abnahmetests gegen den echten Vier-Prozess-Stack, die 207 bestehenden unverändert. lint, typecheck, build und format:check je Exit 0. doctor.sh Exit 0. Der Bootstrap hält die Socket- und Loopback-Regeln jetzt gegen Umgebungsvariablen ein.
---

author: judge
created: 2026-12-10 16:52
---
Judge: pass mit Auflagen. AC #1 erfüllt (Vertragstests prüfen REST-Schema, Ergebnis-Payload gegen die zur Laufzeit gelesene result.schema.json, WSDL-Form und Byte-Identität beider Kopien). AC #2 erfüllt (AC-1 bis AC-8 grün gegen den echten Stack). AC #3 erfüllt (Backend- und Broker-Ausfall isoliert, History bleibt erhalten). AC #4 erfüllt (zweiter Lauf identisch, nur Loopback, gepinnte Images lokal). TASK-13 AC #4 ist geschlossen: Der Cross-Test führt createSoapCalculator gegen den echten Backend-Endpoint aus. Auflage: CHANGELOG-Eintrag für Bootstrap und Abnahmetests — wird mit TASK-6 nachgeholt. Der Judge hatte keinen Shell-Zugriff; sein Urteil stützt sich auf den Quelltext, die Läufe selbst stammen von der Lane.
---

author: paladin
created: 2026-12-10 16:52
---
Review (paladin): pass mit Auflagen. Kein blockierender Befund. Befund N1 — der Bootstrap konnte die Socket- und Loopback-Regeln über PGHOST, MQTT_URL und BACKEND_SOAP_URL aushebeln und entfernte PGPASSWORD und PGPASSFILE nicht — ist in 452f83e behoben. Bekannte Grenze: Die Test-Harness beendet beim Aufräumen womöglich nur den npx-Wrapper; der afterAll-Port-Check macht einen solchen Lauf rot statt still zu lecken. Der veraltete Kommentar in scripts/run.sh:97-98 ist noch nicht korrigiert.
---
<!-- COMMENTS:END -->
