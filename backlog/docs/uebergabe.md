# Übergabe — Verteilter-Taschenrechner-nodejs

Stand: 9. Dezember 2026, Sitzung fortgesetzt. Diese Datei ersetzt eine Übergabe im Chat.
Sie liegt im Schreibbereich der Rolle backlog, weil die Dokumentationsrollen keine
Sitzungsübergaben schreiben dürfen.

## Stand des Projekts

- Repository: /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs
- Branch main, kein Remote, Hooks noch nicht installiert.
- Meilenstein M1 "Walking Skeleton" mit acht Tasks (TASK-1 bis TASK-8).
- main trägt: Template-Initialimport, verbindliche AGENTS.md, Backlog, Betrieb aus TASK-3.

## Stand je Task

- TASK-1 (Spezifikation und Projektdoku, Branch M1/task-1-spezifikation): fertig und committet, Branch mit main zusammengeführt (bff3c41). Test-Gate PASS. Die beiden früheren Judge-Mängel sind behoben: skills-lock.json ist in AGENTS.md und docs/workflow.md der Rolle governance zugeordnet, und der Hook 060-role-write-scope aus TASK-3 enthält die Zuordnung. Die Judge-Nachprüfung steht aus, die Merge-Freigabe damit ebenfalls.
- TASK-2 (Toolchain, Branch M1/task-2-toolchain): fertig, Dateien liegen unversioniert im Worktree, HEAD 0504440. Test-Gate PASS: lint, typecheck, build und format:check grün, npm test erwartungsgemäß rot mangels Tests, Lockfile konsistent. Judge-Gate und Review stehen aus.
- TASK-3 (Betrieb, Branch gemerged): abgeschlossen, Status Done, Merge-Commit 61c0cb2, Worktree und Branch aufgeräumt.
- TASK-8 (Betriebssicherheit und Rollen-Hook nachziehen): angelegt, nicht begonnen. Enthält die Review-Befunde F1 (Rollen-Hook erbt bei fehlendem Trailer die Rolle des Vorgänger-Commits), F2 (kein Startschutz bei Doppelstart von run.sh) und F3 (Bind-Adresse des Brokers ungeprüft übersteuerbar). Muss erledigt sein, bevor die Hooks installiert werden.
- TASK-4, TASK-5, TASK-6, TASK-7: nicht begonnen.

## Offene Entscheidungen

- Teilung von TASK-5 in Frontend-Kern (src/frontend/src) und WebUI (src/frontend/public) für parallele Entwicklung: vom Orchestrator vorgeschlagen, die Bestätigung des Menschen steht aus. Bei Umsetzung bekommt die WebUI einen eigenen Task, eigenen Branch und eigenen Worktree; die Wurzel-Manifeste bleiben für alle drei Lanes gesperrt.
- Umgang mit dem Modellausfall: Der Mensch hat "warten und erneut versuchen" gewählt. Keine Umstellung von Modellen, keine Lockerung der Gate-Kette.

## Umgebung

- Host: Fedora 45, kein Root, kein passwortloses sudo.
- Node: System-Node v22.23.1 und über nvm zusätzlich v24.23.0 als Default. Prüfläufe liefen zuletzt unter Node 24.23.0.
- PostgreSQL und Mosquitto laufen als rootless Podman-Container, beide Images per Digest gepinnt und lokal vorhanden.
- npm-Registry ist erreichbar.

## Bekannte Fallen

- Modellausfall: judge, warden und zuletzt paladin melden "Model is unavailable". smith, validator, chronicler und fast-generic arbeiten. Lanes, die auf judge oder warden angewiesen sind, scheitern derzeit.
- Die Schreibhoheit der Agenten wird über Pfadmuster geprüft, die relativ zur Sitzungswurzel ausgewertet werden. Die Erweiterung um **/-Muster für smith, prover und warden ist eingetragen und inzwischen wirksam. Backup: .opencode/oh-my-opencode-slim.json.vor-worktree-pfade-20261209-014915 im Workspace-Wurzelverzeichnis.
- Zu Sitzungsbeginn ist das Arbeitsverzeichnis die Projektwurzel, nicht der Workroot (Regel in AGENTS.md, wirksam mit dem Merge von TASK-1).
- Der Pfad eines Unix-Sockets darf 107 Byte nicht überschreiten; das Socket-Verzeichnis liegt unter der Git-Wurzel des Haupt-Checkouts, nicht in einem Worktree.
- Container-Mounts brauchen ein SELinux-Label.
- Der Sicherheitsagent blockiert Aufträge und Schreibvorgänge mit wörtlichen IP-Adressen in URLs oder mit Dateinamen von Umgebungsdateien.
- Es gibt kein Git-Remote; integriert wird lokal mit git merge --no-ff.
- scripts/run.sh startet die Node-Prozesse, die ohne src/ aus TASK-4 und TASK-5 nicht laufen können; der Degradationspfad ist geprüft.

## Nächste Schritte

1. Judge-Gate für TASK-1 (Nachprüfung) und TASK-2 erneut versuchen.
2. Review für TASK-2 durch paladin, Votum im Task festhalten.
3. TASK-1 und TASK-2 nach main mergen, Worktrees und Branches aufräumen.
4. TASK-8 durch warden, danach Hooks installieren.
5. TASK-4 und TASK-5 mit TDD, bei Bestätigung der Teilung zusätzlich WebUI als eigener Task.
6. TASK-7 mit Vertrags- und Abnahmetests AC-1 bis AC-8, danach TASK-6 Doku-Abgleich inklusive ADR-001-Update und Testlauf unter Node 24.

## Prüfbefehle

- git log --oneline
- git worktree list
- backlog task list --plain
- git -C worktrees/M1/task-1-spezifikation status --short
- git -C worktrees/M1/task-2-toolchain status --short
