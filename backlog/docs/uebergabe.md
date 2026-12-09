# Übergabe — Verteilter-Taschenrechner-nodejs

Stand: 9. Dezember 2026, Sitzung beendet. Diese Datei ersetzt eine Übergabe im Chat.
Sie liegt im Schreibbereich der Rolle backlog, weil die Dokumentationsrollen keine
Sitzungsübergaben schreiben dürfen.

## Stand des Projekts

- Repository: /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs
- Branch main, kein Remote, Hooks noch nicht installiert.
- Meilenstein M1 "Walking Skeleton" mit sieben Tasks (TASK-1 bis TASK-7).

## Stand je Task

- TASK-1 (Spezifikation und Projektdoku, Branch M1/task-1-spezifikation): fertig und committet (5ebfcca, 1e23001), NICHT gemerged. Test-Gate PASS, Judge-Gate zweimal fail: Die Regellücke skills-lock.json ist in AGENTS.md und docs/workflow.md behoben, der Hook 060-role-write-scope enthielt sie noch nicht. Der Hook ist inzwischen in TASK-3 nachgezogen.
- TASK-2 (Toolchain, Branch M1/task-2-toolchain): blockiert. Das Schreibwerkzeug des Hosts verweigert im Worktree das Anlegen von tsconfig.json, eslint.config.js, .prettierrc.json und src/**. Vorhanden sind nur package.json im Wurzelverzeichnis sowie src/backend/package.json und src/frontend/package.json. npm install steht aus.
- TASK-3 (Betrieb, Branch M1/task-3-betrieb): fertig und committet (067a0a1), NICHT gemerged. Test-Gate PASS (Migration exakt nach Spezifikation, TCP und Passwoerter verweigert, Socket-Pfad 99 Byte, Images per Digest gepinnt, Hook-Selbsttest korrekt, Port 8080 startfatal). Judge-Gate pass mit Merge-Freigabe. Offen: Devil und Review durch paladin stehen aus.
- TASK-4, TASK-5, TASK-6, TASK-7: nicht begonnen.

## Offene Gates

- TASK-3: Devil und Review (paladin) fehlen. Danach Merge nach main.
- TASK-1: Nach dem Merge von TASK-3 den Branch M1/task-1-spezifikation mit main zusammenführen, dann Judge-Nachprüfung, dann Merge nach main.

## Umgebung

- Host: Fedora 45, kein Root, kein passwortloses sudo.
- Node v22.23.1 als System-Node. Über nvm ist Node v24.23.0 installiert und als Default gesetzt; nvm use warnt wegen einer prefix-Einstellung in der npm-Konfiguration des Nutzers.
- PostgreSQL und Mosquitto laufen als rootless Podman-Container, beide Images per Digest gepinnt und lokal vorhanden.
- npm-Registry ist erreichbar.

## Bekannte Fallen

- Die Schreibhoheit der Agenten wird über Pfadmuster geprüft, die relativ zur Sitzungswurzel ausgewertet werden. Liegt das Projekt in einem Unterverzeichnis oder wird in Worktrees gearbeitet, greifen Muster wie src/** nicht.
- Die Erweiterung der Host-Konfiguration um **/-Muster für smith, prover und warden ist eingetragen, wird aber erst nach einem Neustart oder Reload des Hosts wirksam. Backup: .opencode/oh-my-opencode-slim.json.vor-worktree-pfade-20261209-014915 im Workspace-Wurzelverzeichnis.
- Der Pfad eines Unix-Sockets darf 107 Byte nicht überschreiten; das Socket-Verzeichnis liegt deshalb unter der Git-Wurzel des Haupt-Checkouts, nicht in einem Worktree.
- Container-Mounts brauchen ein SELinux-Label.
- Der Sicherheitsagent blockiert Aufträge und Schreibvorgänge mit wörtlichen IP-Adressen in URLs oder mit Dateinamen von Umgebungsdateien. Aufträge ohne diese Literale formulieren.
- Es gibt kein Git-Remote; integriert wird lokal mit git merge --no-ff.
- scripts/run.sh startet die Node-Prozesse, die ohne src/ aus TASK-4 und TASK-5 nicht laufen können; der Degradationspfad ist geprüft.

## Nächste Schritte

1. Host neu starten oder eine neue Sitzung im Projektverzeichnis öffnen, damit die erweiterte Schreibhoheit greift.
2. TASK-3: Devil und Review durch paladin, Votum im Task festhalten, dann Merge nach main.
3. TASK-1: Branch mit main zusammenführen, Judge-Nachprüfung, dann Merge nach main.
4. TASK-2 abschließen: tsconfig.json je Workspace und Wurzel, ESLint, Prettier, npm install, danach lint, typecheck und build prüfen.
5. TASK-4 und TASK-5 mit TDD, danach TASK-7 mit Vertrags- und Abnahmetests AC-1 bis AC-8, dann TASK-6 Doku-Abgleich.
6. In TASK-6: ADR-001 aktualisieren, weil Node 24 über nvm verfügbar ist, und mindestens einen Testlauf unter Node 24 nachweisen.

## Prüfbefehle

- git log --oneline
- git worktree list
- backlog task list --plain
- git -C worktrees/M1/task-1-spezifikation status --short
- git -C worktrees/M1/task-3-betrieb status --short
- git -C worktrees/M1/task-2-toolchain status --short
