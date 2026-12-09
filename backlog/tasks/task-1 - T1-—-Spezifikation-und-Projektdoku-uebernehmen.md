---
id: TASK-1
title: T1 — Spezifikation und Projektdoku uebernehmen
status: In Progress
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 00:52'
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
- [x] #1 docs/requirements/REQUIREMENTS.md existiert und beschreibt alle fachlichen Anforderungen und Akzeptanzkriterien AC-1 bis AC-8
- [x] #2 docs/specs enthaelt rest.yaml calculator.wsdl mqtt.md result.schema.json und database.md
- [x] #3 docs/adr enthaelt je einen ADR fuer die Node-22-Abweichung und fuer den Podman-Betrieb von DB und MQ
- [x] #4 docs/index.md verlinkt alle neuen Dokumente und die Ankerkette ist stimmig
- [x] #5 In docs README.md und CHANGELOG.md steht kein Platzhalter in doppelten geschweiften Klammern mehr
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: skeptic
created: 2026-12-09 00:34
---
Devil-Gate zum Umsetzungsplan M1 (skeptic): Bedingtes Ja. Auflagen: (1) Vor Beginn von TASK-4 und TASK-5 muss ein Smoke-Test beweisen, dass ein Host-Node-22-Prozess den Container-PostgreSQL-Socket mit Trust-Auth erreicht und ein MQTT-Roundtrip funktioniert. (2) Socket-Verzeichnis kurz halten und ausserhalb der Worktrees unter der Git-Wurzel anlegen, weil der Unix-Socket-Pfad die 107-Byte-Grenze nicht ueberschreiten darf; Container-Mounts mit SELinux-Label versehen. (3) Container-Images per Digest pinnen und lokal vorhalten, damit Testlaeufe ohne Internet reproduzierbar sind. (4) Abnahmetests mit N=10 Laeufen gegen Flakes pruefen, Subscriber vor dem Ausloesen verbinden. (5) Die Reihenfolgeregel Write vor Publish vor Ack wird als injizierbares Sequenzprotokoll nachweisbar gemacht. Hinweis des Orchestrators: Die Spezifikation liegt vor, sie wurde aus dem Referenzprojekt in den TASK-1-Worktree kopiert; der Einwand fehlender Spezifikation im Votum beruht auf einer Verwechslung mit dem neuen Projektverzeichnis.
---

author: judge
created: 2026-12-09 00:49
---
Judge-Votum TASK-1 — Ergebnis: fail (Merge blockiert).

Abnahmekriterien (einzeln geprüft):
AC-1 erfüllt: docs/requirements/REQUIREMENTS.md existiert; AC-1..AC-8 in Zeilen 121–135, FR-01..FR-16 in Zeilen 39–78.
AC-2 erfüllt: docs/specs enthält rest.yaml, calculator.wsdl, mqtt.md, result.schema.json und database.md.
AC-3 erfüllt: docs/adr/ADR-001-node22-host.md (Node 22 auf Host) und ADR-002-rootless-infrastructure.md (PostgreSQL+Mosquitto rootless Podman) vorhanden und inhaltlich korrekt.
AC-4 erfüllt: docs/index.md verlinkt REQUIREMENTS (Z.15), ADR-001..004 (Z.17–20), alle Specs (Z.26–31) und den Nachweis (Z.62); 41/41 lokale Linkziele vorhanden, Anker-Kette stimmig.
AC-5 erfüllt: kein Platzhalter in doppelten geschweiften Klammern in docs, README.md, CHANGELOG.md (grep '{{' ohne Treffer).

Benannter Mangel (Merge-Blocker):
skills-lock.json (Repo-Wurzel) ist geändert (202 gelöschte Einträge), liegt aber laut Rollentabelle (AGENTS.md §0, docs/workflow.md §7, Hook .githooks/hooks/pre-commit/060-role-write-scope Z.73–84) in keiner Rolle. Ein Commit mit skills-lock.json verletzt die Rollen-Schreibhoheit und wird vom Hook abgelehnt; damit sind die Hooks nicht grün und die Definition of Done nicht erfüllt. Zudem liegt die Skill-Reduktion (173 gelöschte Dateien unter .agents/skills/** plus docs/robotframework-atdd.md) außerhalb der Task-Beschreibung.

Nicht blockierend:
Die Ignore-Regeln var/ und tmp/ fehlen in .gitignore (nur .tmp/ in Z.58); dies ist im Nachweis (docs/nachweise/TASK-1.md Z.69–76) ausdrücklich auf TASK-3 vertagt und blockiert TASK-1 nicht. .gitignore:68 verweist als Kommentar noch auf das gelöschte docs/robotframework-atdd.md (warden-Bereich, kosmetisch).

Merge-Freigabe: Nein. TASK-1 darf erst gemerged werden, wenn skills-lock.json einer Rolle zugeordnet ist (AGENTS.md-Anpassung durch den Orchestrator) oder die Skill-Reduktion samt Lock-Änderung aus TASK-1 entfernt wird.
---

author: judge
created: 2026-12-09 00:52
---
Judge-Nachprüfung TASK-1 — Ergebnis: fail (Merge weiterhin blockiert).

Regellücke (AGENTS.md): behoben. Rollentabelle §0 (Z.86) ordnet skills-lock.json jetzt der Rolle governance zu; Abschnitt 3 (Z.212–214) bestätigt es ausdrücklich („Wer Skills hinzufügt oder entfernt, pflegt beide Dateien im selben Commit").

Rollenzuordnung aller geänderten Pfade (git status --short / git diff --name-only HEAD): AGENTS.md → orchestrator; docs/ (inkl. gelöschtes docs/robotframework-atdd.md sowie neue docs/adr, docs/requirements, docs/specs, docs/nachweise), README.md, CHANGELOG.md, .agents/skills/** → governance. Kein Pfad ohne Rollenzuordnung.

Verbleibender Mangel: Die Durchsetzung ist nicht nachgezogen. Der Hook .githooks/hooks/pre-commit/060-role-write-scope (Z.74) und docs/workflow.md §7 (Z.55) listen governance weiterhin ohne skills-lock.json. Der Hook ist die technische Durchsetzung („Setzt die Schreibhoheit aus docs/workflow.md Abschnitt 7 technisch durch") und würde den Governance-Commit mit skills-lock.json weiterhin ablehnen.

Aufteilung: Zwei Rollen-Commits sind strukturell korrekt (orchestrator: AGENTS.md; governance: docs/, README.md, CHANGELOG.md, .agents/, skills-lock.json), aber der Governance-Commit scheitert am noch nicht aktualisierten Hook. skills-lock.json muss zusätzlich in docs/workflow.md §7 (governance) und in Hook 060 (warden) ergänzt werden.

Nebenbefund: .gitignore:68 verweist als Kommentar noch auf das gelöschte docs/robotframework-atdd.md; liegt in warden-Schreibhoheit, wird in TASK-3 gepflegt, blockiert TASK-1 nicht.

Merge-Freigabe: Nein — erst wenn Hook 060 und docs/workflow.md §7 die skills-lock.json der governance zuordnen.
---
<!-- COMMENTS:END -->
