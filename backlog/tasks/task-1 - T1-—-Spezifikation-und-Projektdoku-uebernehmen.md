---
id: TASK-1
title: T1 — Spezifikation und Projektdoku uebernehmen
status: Done
assignee: []
created_date: '2026-12-09 00:31'
updated_date: '2026-12-09 18:27'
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

author: judge
created: 2026-12-09 18:21
---
Judge-Nachprüfung TASK-1 — Ergebnis: fail (Merge weiterhin blockiert).

Abnahmekriterien (einzeln im Worktree M1/task-1-spezifikation geprüft):
AC-1 erfüllt: docs/requirements/REQUIREMENTS.md existiert; FR-01 bis FR-16 (Z.39–78) und AC-1 bis AC-8 (Z.121–135) vollständig.
AC-2 erfüllt: docs/specs enthält rest.yaml, calculator.wsdl, mqtt.md, result.schema.json und database.md (Verzeichnisliste).
AC-3 erfüllt: docs/adr/ADR-001-node22-host.md (Node 22 auf Host) und ADR-002-rootless-infrastructure.md (PostgreSQL+Mosquitto rootless Podman) vorhanden.
AC-4 erfüllt: docs/index.md verlinkt REQUIREMENTS (Z.15), ADR-001 bis ADR-004 (Z.17–20), alle Specs (Z.26–31) und den Nachweis (Z.62); Anker-Kette README → index → Themendokumente stimmig.
AC-5 erfüllt: kein Platzhalter in doppelten geschweiften Klammern in docs, README.md und CHANGELOG.md (grep ohne Treffer).

Frühere Mängel:
(a) Rollenzuordnung skills-lock.json: behoben — AGENTS.md Rollentabelle (Z.106) und Abschnitt 3 (Z.234–236) ordnen skills-lock.json der governance zu; docs/workflow.md Schreibhoheit (Z.55) ebenso.
(b) Durchsetzung im Hook: behoben — .githooks/hooks/pre-commit/060-role-write-scope Z.81 listet skills-lock.json im governance-Fall.

Rollenzuordnung aller geänderten Pfade (git diff --name-only 6537e28..HEAD): jeder Pfad einer Rolle zugeordnet — AGENTS.md zu orchestrator; docs/, README.md, CHANGELOG.md, .agents/, skills-lock.json zu governance; .githooks/, .gitignore, .editorconfig, .megalinter.yaml, opencode.jsonc, config/, scripts/ zu warden; backlog/ zu backlog. Kein Pfad ohne Rolle.

Benannter Mangel (Merge-Blocker): Widerspruch in AGENTS.md. Die neue Regel („Die Uebergabe ist eine Datei backlog/docs/uebergabe.md … Sie liegt im Schreibbereich der Rolle backlog", Z.153–155) widerspricht dem unveränderten Satz „Der Orchestrator … schreibt die Uebergabe" (Z.151–152) und der Vorrangregel 0 („Der Orchestrator darf genau eine Datei ändern: AGENTS.md", Z.89; vgl. Z.116–117). Der Orchestrator kann eine Datei der Rolle backlog nicht schreiben; Regel 0 erlaubt ihm ausschließlich AGENTS.md. Entweder Z.151–152 auf Delegation an die Rolle backlog umformulieren oder die Zuständigkeit eindeutig festlegen.

Merge-Freigabe: Nein. TASK-1 darf erst gemerged werden, wenn dieser Widerspruch aufgelöst ist.
---

author: judge
created: 2026-12-09 18:26
---
Judge-Nachprüfung TASK-1 — Ergebnis: pass (Merge freigegeben).

Abnahmekriterien (einzeln im Worktree M1/task-1-spezifikation geprüft):
AC-1 erfüllt: docs/requirements/REQUIREMENTS.md existiert; FR-01 bis FR-16 (Z.39–78) und AC-1 bis AC-8 (Z.121–135) vollständig.
AC-2 erfüllt: docs/specs enthält rest.yaml, calculator.wsdl, mqtt.md, result.schema.json und database.md (alle vorhanden und nicht leer).
AC-3 erfüllt: docs/adr/ADR-001-node22-host.md (Node.js 22 statt 24 auf dem Host, Z.18–28) und docs/adr/ADR-002-rootless-infrastructure.md (PostgreSQL+Mosquitto rootless Podman, Z.18–31) vorhanden.
AC-4 erfüllt: docs/index.md verlinkt REQUIREMENTS (Z.15), ADR-001 bis ADR-004 (Z.17–20), alle Specs (Z.26–31) und den Nachweis (Z.62); Anker-Kette README → index → Themendokumente (Z.66–70) stimmig.
AC-5 erfüllt: grep auf doppelte geschweifte Klammern in docs, README.md, CHANGELOG.md ohne Treffer.

Früherer Widerspruch: aufgelöst. AGENTS.md Projekt-Übergabe (Z.151–159) lautet jetzt „leitet die Uebergabe ein" und „Der Orchestrator schreibt die Uebergabe nicht selbst — er darf ausschliesslich AGENTS.md schreiben … und beauftragt die Rolle backlog (fast-generic) damit, ihn zu schreiben und zu committen". Das ist widerspruchsfrei zu Abschnitt 0 (Z.15–17, nur AGENTS.md) und zu „Was der Orchestrator nicht darf" (Z.123, Übergabe nicht selbst schreiben).

Rollenzuordnung: git diff --name-only 6537e28..HEAD plus uncommittete Änderung AGENTS.md — jeder Pfad einer Rolle zugeordnet (AGENTS.md→orchestrator; docs/, README.md, CHANGELOG.md, .agents/, skills-lock.json→governance; .githooks/, .gitignore, .editorconfig, .megalinter.yaml, opencode.jsonc, config/, scripts/→warden; backlog/→backlog). Kein Pfad ohne Rolle.

Merge-Freigabe: Ja. TASK-1 darf gemerged werden.
---

author: orchestrator
created: 2026-12-09 18:27
---
TASK-1 ist nach main gemerged. Die Spezifikationsdateien liegen jetzt in main und stehen den Umsetzungs-Lanes zur Verfuegung.
---
<!-- COMMENTS:END -->
