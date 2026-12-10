---
id: TASK-8
title: T8 — Betriebssicherheit und Rollen-Hook nachziehen
status: Done
assignee: []
created_date: '2026-12-09 17:57'
updated_date: '2026-12-10 15:57'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Behebung der Review-Befunde F1 F2 und F3 aus dem Review zu TASK-3. Muss erledigt sein bevor die Git-Hooks installiert werden.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Der Hook 060-role-write-scope lehnt einen Commit ohne Role-Trailer und ohne Rolle in der Umgebungsvariable ab
- [x] #2 Die Rolle im Hook stammt nur aus der Umgebungsvariable oder aus dem Role-Trailer der aktuellen Commit-Nachricht
- [x] #3 Die Bind-Adresse des Brokers wird validiert und bricht bei einer Nicht-Loopback-Adresse ab
- [x] #4 scripts/run.sh verhindert einen Doppelstart ueber eine Sperre und raeumt nur eigene Container ab
- [x] #5 doctor.sh und smoke-runtime.sh laufen nach der Aenderung weiterhin gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: validator
created: 2026-12-10 15:56
---
Test-Gate grün auf Branch M1/task-8-betriebssicherheit (HEAD 2d7fd70): scripts/doctor.sh Exit 0 (13 ok, 0 Fehler), scripts/smoke-runtime.sh Exit 0 (DB- und MQTT-Nachweis). Der Hook besteht bash -n und shellcheck; sieben Selbsttest-Fälle über ROLE_WRITE_SCOPE_FILES liefern die erwarteten Exit-Codes. Nach dem Merge in main: 20 Testdateien, 207 Tests grün.
---

author: judge
created: 2026-12-10 15:56
---
Judge: pass. Beide blockierenden Auflagen sind geschlossen. Auflage A (Sperre bei SIGINT/SIGTERM freigeben): Die Signal-Traps beenden den Prozess mit Exit 130 beziehungsweise 143, cleanup hängt am EXIT-Trap; die Sperre wird durch den Prozessausstieg freigegeben, unabhängig vom Erfolg von cleanup. Auflage B (kein halb gestarteter Zustand bei Fehlstart): STARTED_PG wird vor der Bereitschaftsprüfung gesetzt, der EXIT-Trap räumt bei jedem Ende auf; fremde Container bleiben unangetastet. AC #1 bis #5 erfüllt.
---

author: paladin
created: 2026-12-10 15:57
---
Review (paladin): pass mit Auflagen. Die Änderung ist im Kern eine Verschärfung — die beiden unzuverlässigen Rollenquellen verschwinden, ein Pfad außerhalb jeder Rolle wird in beiden Modi abgelehnt, die Loopback-Prüfung greift vor dem Container-Start. Umgesetzt: flock-Deskriptor in den Kindprozessen geschlossen, Merge-Modus plausibilisiert, Bash-Versionsprüfung auf 4.4 angehoben, ::1 abgelehnt (IPv4-only-Stack).
---

author: governance
created: 2026-12-10 15:57
---
Bekannte Grenze: Der Kommentar im Hook 060 beschreibt die Merge-Plausibilisierung als vollständigen Schutz gegen ein vorgetäuschtes MERGE_HEAD. Der triviale Fake (MERGE_HEAD gleich HEAD oder ohne gemeinsame Merge-Basis) ist geschlossen. Ein echter git merge --no-commit mit anschließendem Nachstagen erfüllt die Plausibilisierung dagegen und fällt in den Merge-Modus, in dem nur noch gegen die Vereinigung aller Rollen geprüft wird. Abgefangen wird das durch die beiden anderen Durchsetzungsebenen: das Test-Gate des Validators und die Host-Berechtigungen, die laut AGENTS.md die eigentliche unumgehbare Schranke sind.
---
<!-- COMMENTS:END -->
