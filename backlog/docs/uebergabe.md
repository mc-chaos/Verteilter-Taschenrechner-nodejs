# Übergabe — Verteilter-Taschenrechner-nodejs

Stand: 9. Dezember 2026. Diese Datei ersetzt eine Übergabe im Chat. Sie liegt im
Schreibbereich der Rolle backlog, weil die Dokumentationsrollen keine
Sitzungsübergaben schreiben dürfen.

## Stand des Projekts

- Repository: /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs
- Branch main, kein Remote, Hooks noch nicht installiert.
- Meilenstein M1 "Walking Skeleton" mit zehn Tasks (TASK-1 bis TASK-10).
- main enthält: Template-Initialimport, verbindliche AGENTS.md, Backlog, Spezifikation und Projektdoku (TASK-1), Toolchain (TASK-2), Betrieb (TASK-3).

## Stand je Task

- TASK-1 (Spezifikation und Projektdoku): gemerged, Status Done, Merge-Commit a8bc1b2.
- TASK-2 (Toolchain): gemerged, Status Done, Merge-Commit 579054b. Nach dem Merge in main geprüft: npm ci, lint, typecheck, build und format:check grün.
- TASK-3 (Betrieb): gemerged, Status Done, Merge-Commit 61c0cb2.
- TASK-4 (Backend): Worktree und Branch M1/task-4-backend angelegt, Prover-Vorlauf gestartet.
- TASK-5 (Frontend-Kern): Worktree und Branch M1/task-5-frontend angelegt, Prover-Vorlauf gestartet. Titel und Abnahmekriterien auf den Frontend-Kern begrenzt.
- TASK-9 (WebUI): Worktree und Branch M1/task-9-webui angelegt. Der Prover-Vorlauf ist blockiert: Das Schreibwerkzeug verweigert das Anlegen von Testdateien im Worktree.
- TASK-6, TASK-7, TASK-8, TASK-10: nicht begonnen.

## Offene Entscheidungen

- Sitzungswurzel: Die Schreibmuster der Rollen sind in der Host-Konfiguration auf worktrees/** verankert und greifen nur, wenn die Sitzung in der Projektwurzel läuft. In der letzten Sitzung lief sie im Workspace-Wurzelverzeichnis, wodurch die Prover-Lane blockiert wurde. Entweder wird die Sitzung in der Projektwurzel gestartet, oder die Muster werden zusätzlich mit **/-Präfix verankert.
- Ob die drei Umsetzungs-Lanes (Backend, Frontend-Kern, WebUI) parallel weiterlaufen sollen.

## Bekannte Fallen

- Schreibhoheit der Agenten wird über Pfadmuster relativ zur Sitzungswurzel geprüft.
- Zu Sitzungsbeginn ist das Arbeitsverzeichnis die Projektwurzel, nicht der Workroot (Regel in AGENTS.md, seit dem Merge von TASK-1 in main).
- Der Pfad eines Unix-Sockets darf 107 Byte nicht überschreiten; das Socket-Verzeichnis liegt unter der Git-Wurzel des Haupt-Checkouts, nicht in einem Worktree.
- Container-Mounts brauchen ein SELinux-Label.
- Der Sicherheitsagent blockiert Aufträge und Schreibvorgänge mit wörtlichen IP-Adressen in URLs oder mit Dateinamen von Umgebungsdateien.
- Es gibt kein Git-Remote; integriert wird lokal mit git merge --no-ff.
- scripts/run.sh startet die Node-Prozesse, die ohne src/ aus TASK-4 und TASK-5 nicht laufen können; der Degradationspfad ist geprüft.
- Die Wurzel-Manifeste (package.json, package-lock.json, tsconfig*.json, eslint.config.js, .prettierrc.json) sind für die drei Umsetzungs-Lanes gesperrt. Fehlt eine Abhängigkeit, wird das ein eigener Task.
- Für die WebUI gilt: keine DOM-Testumgebung (kein jsdom). Die Polling- und Anzeigelogik muss als reines Modul ohne DOM-Zugriffe prüfbar sein; die DOM-Elemente werden über die ausgelieferte HTML-Datei geprüft.
- Die Spezifikation legt keine DOM-IDs fest. Die WebUI verwendet die IDs des Referenzprojekts: operand-a, operand-b, operator, submit, result-text, history-list, history-message.
- Der Timeout-Text lautet byte-genau: Keine Antwort vom Backend — bitte erneut versuchen. (Gedankenstrich U+2014, ohne Anführungszeichen.)

## Umgebung

- Host: Fedora 45, kein Root, kein passwortloses sudo.
- Node: System-Node v22.23.1 und über nvm v24.23.0 als Default. Prüfläufe liefen zuletzt unter Node 24.23.0.
- PostgreSQL und Mosquitto laufen als rootless Podman-Container, beide Images per Digest gepinnt und lokal vorhanden.
- npm-Registry ist erreichbar.

## Nächste Schritte

1. Sitzung in der Projektwurzel starten oder die Schreibmuster verankern.
2. Prover-Vorlauf für TASK-4, TASK-5 und TASK-9 abschließen (rote Tests mit Nachweis).
3. Smith-Lanes für TASK-4, TASK-5 und TASK-9 parallel starten, jeweils im eigenen Worktree.
4. Gates je Task: Validator, Judge, Review, dann Merge nach main.
5. TASK-8 (Betriebssicherheit und Rollen-Hook) durch warden, danach Hooks installieren.
6. TASK-7 mit Vertrags- und Abnahmetests AC-1 bis AC-8, dann TASK-6 Doku-Abgleich inklusive ADR-001-Update und Testlauf unter Node 24, dann TASK-10 Abhängigkeitsprüfung.

## Prüfbefehle

- git log --oneline
- git worktree list
- backlog task list --plain
- git -C worktrees/M1/task-4-backend status --short
- git -C worktrees/M1/task-5-frontend status --short
- git -C worktrees/M1/task-9-webui status --short
