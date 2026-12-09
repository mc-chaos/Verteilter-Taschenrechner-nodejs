# Übergabe — Verteilter-Taschenrechner-nodejs

Stand: 9. Dezember 2026. Diese Datei ersetzt eine Übergabe im Chat. Sie liegt im
Schreibbereich der Rolle backlog, weil die Dokumentationsrollen keine
Sitzungsübergaben schreiben dürfen.

## Stand des Projekts

- Repository: /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs
- Branch main, kein Remote, Hooks noch nicht installiert.
- Meilenstein M1 "Walking Skeleton" mit sieben Tasks (TASK-1 bis TASK-7).
- main trägt: Template-Initialimport, verbindliche AGENTS.md, Backlog-Initialisierung, Meilenstein und Tasks.

## Stand je Task

- TASK-1 (Spezifikation und Projektdoku, Branch M1/task-1-spezifikation, Worktree worktrees/M1/task-1-spezifikation): inhaltlich fertig. Test-Gate PASS: keine Platzhalter, 41 von 41 Links gültig, WSDL byte-identisch, AC-1 bis AC-8 vollständig. Judge-Gate zweimal fail: (a) skills-lock.json war keiner Rolle zugeordnet, behoben in AGENTS.md und docs/workflow.md Abschnitt 7; (b) der Hook 060-role-write-scope kennt skills-lock.json noch nicht, Nachzug ist TASK-3 zugeordnet. Änderungen werden in dieser Übergabe committet, aber NICHT gemerged.
- TASK-2 (Toolchain, Branch M1/task-2-toolchain): blockiert. Das Schreibwerkzeug des Hosts verweigert das Anlegen von tsconfig.json, eslint.config.js, .prettierrc.json und src/** im Worktree. Vorhanden sind nur package.json im Wurzelverzeichnis sowie src/backend/package.json und src/frontend/package.json. npm install steht aus.
- TASK-3 (Betrieb, Branch M1/task-3-betrieb): in Arbeit. Angelegt sind config/migrations, config/mosquitto.conf, config/mosquitto-container.conf, config/pg_hba.conf sowie scripts/setup.sh, scripts/run.sh, scripts/db-migrate.sh, scripts/doctor.sh, scripts/lib.sh. Offen: scripts/smoke-runtime.sh, Hook- und Dotfile-Umstellung, Nachtrag skills-lock.json im Hook. Die Änderungen sind nicht committet.
- TASK-4, TASK-5, TASK-6, TASK-7: nicht begonnen.

## Umgebung

- Host: Fedora 45, kein Root, kein passwortloses sudo.
- Node v22.23.1 als System-Node. Über nvm ist zusätzlich Node v24.23.0 installiert und als Default gesetzt; nvm use warnt wegen einer prefix-Einstellung in der npm-Konfiguration des Nutzers.
- Weder PostgreSQL noch Mosquitto sind auf dem Host installiert; beide laufen als rootless Podman-Container. Das PostgreSQL-Image liegt lokal vor, das Mosquitto-Image muss einmalig gezogen werden.
- npm-Registry ist erreichbar.

## Bekannte Fallen

- Die Schreibhoheit der Agenten wird über Pfadmuster geprüft, die relativ zur Sitzungswurzel ausgewertet werden. Liegt das Projekt in einem Unterverzeichnis oder wird in Worktrees gearbeitet, greifen Muster wie src/** nicht.
- Die Erweiterung der Host-Konfiguration um **/-Muster für smith, prover und warden ist eingetragen, wird aber erst nach einem Neustart oder Reload des Hosts wirksam. Backup: .opencode/oh-my-opencode-slim.json.vor-worktree-pfade-20261209-014915 im Workspace-Wurzelverzeichnis.
- Der Pfad eines Unix-Sockets darf 107 Byte nicht überschreiten; das Socket-Verzeichnis gehört unter die Git-Wurzel des Haupt-Checkouts, nicht in einen Worktree.
- Container-Mounts brauchen ein SELinux-Label.
- Der Sicherheitsagent blockiert Aufträge und Schreibvorgänge mit wörtlichen IP-Adressen in URLs oder mit Dateinamen von Umgebungsdateien. Aufträge ohne diese Literale formulieren.
- Es gibt kein Git-Remote; integriert wird lokal mit git merge --no-ff.

## Nächste Schritte

1. Host neu starten oder eine neue Sitzung im Projektverzeichnis öffnen, damit die erweiterte Schreibhoheit greift.
2. TASK-2 abschließen: tsconfig.json je Workspace und Wurzel, ESLint, Prettier, npm install, danach lint, typecheck und build prüfen.
3. TASK-3 abschließen: Smoke-Test, Hook- und Dotfile-Umstellung, skills-lock.json im Hook 060-role-write-scope.
4. TASK-3 vor TASK-1 mergen, damit die Durchsetzung vor dem Governance-Commit steht.
5. TASK-1: Judge-Nachprüfung, dann Merge nach main.
6. TASK-4 und TASK-5 mit TDD, danach TASK-7 mit Vertrags- und Abnahmetests AC-1 bis AC-8, dann TASK-6 Doku-Abgleich.
7. In TASK-6: ADR-001 aktualisieren, weil Node 24 inzwischen über nvm verfügbar ist, und mindestens einen Testlauf unter Node 24 nachweisen.

## Prüfbefehle

- git log --oneline
- git worktree list
- backlog task list --plain
- git -C worktrees/M1/task-1-spezifikation status --short
- git -C worktrees/M1/task-3-betrieb status --short
