# Uebergabe - Verteilter-Taschenrechner-nodejs

Stand: 22. Dezember 2026. Diese Datei ersetzt eine Uebergabe im Chat. Sie liegt im Schreibbereich der Rolle backlog.

## Stand des Projekts
- Branch main, letzter Merge de9080a (TASK-46). Integration lokal mit git merge --no-ff.
- M1 Walking Skeleton abgeschlossen (TASK-1..35, 38, 40, 41 Done).
- M2 "gRPC statt SOAP" abgeschlossen: TASK-42 (ADR-015, Proto-Vertrag), 43 (Vertrags-/Integrationstests), 44 (Backend gRPC auf Port 8151), 45 (Frontend gRPC-Client), 46 (SOAP vollstaendig entfernt, Doku nachgezogen).
- Volle Suite nach dem Merge: 460 passed, 1 skipped, 5 todo (Exit 0). Version 0.1.0.

## Direktive des Menschen (2026-12-21)
1. gRPC statt SOAP (eigener Meilenstein, SOAP-ADRs per Supersede).
2. Auth verpflichtend, kein anonymer Zugriff; Robot-Framework-Tests fuer Login, Sperre, Logout, Userwechsel, getrennte History pro User.
3. WebUI-Kopf zeigt immer den Projektnamen.
4. Einheitliche Ports: unser Block 8150-8159 bestaetigt, WebUI kuenftig 8150 (bisher 8080).
5. HTTPS/TLS fuer die WebUI.
Umsetzung autonom, offene Fragen per Council-Mehrheit, nicht an den Menschen.

## Stand je Milestone
- m-0 M1: abgeschlossen.
- m-1 M2 gRPC: TASK-42..46 Done.
- m-2 M3 Auth-Pflicht, WebUI-Kopf, Port 8150, TLS: TASK-47..52 offen.
- Ausserdem offen: TASK-36 (lokalen Arbeitsstand versionieren), TASK-37 (ADR nach docs/adr migrieren), TASK-39 (Council-Voten autonom - teilweise schon in AGENTS.md umgesetzt).

## Naechste Schritte (empfohlene Reihenfolge)
1. TASK-51 Portumstellung 8080 -> 8150 (entschaerft Portkonflikte in stack.test.ts).
2. TASK-47 Auth verpflichtend (PDR/ADR per Supersede nachziehen, Default an).
3. TASK-48 History pro User (user_id, Migration, Filterung).
4. TASK-49 Robot-Framework-Tests fuer die Auth-Fluesse.
5. TASK-50 Projektname im WebUI-Kopf.
6. TASK-52 HTTPS/TLS fuer die WebUI.

## Offene Entscheidungen (Council)
- Proto-Fehlerabbildung: INVALID_ARGUMENT fuer ungueltige Eingaben, INTERNAL fuer Serverfehler, clientseitig UNAVAILABLE/DEADLINE_EXCEEDED.
- Streaming: unaer empfohlen (nur eine Bestaetigung).
- Auth-Transport: gRPC-Metadaten `authorization: Bearer <token>` statt SOAP-Header (ADR-012..014 nachgezogen).
- M3-Details (TLS-Zertifikatsquelle Dev/Betrieb, genauer Kopftext, Portdetails) gehoeren per Direktive ins Council.

## Bekannte Fallen
- Viele Rollen haben auf diesem Host keine Shell oder kein Git (documenter, prover, smith). Sie schreiben im Haupt-Checkout; eine fast-generic-Lane uebernimmt in einen Worktree und committet mit ROLE=<rolle>.
- MegaLinter prueft den ganzen Baum. Bekannte non-blocking-Befunde: shfmt scripts/clean-tmp.sh, prettier .opencode/oh-my-opencode-slim.json und docs/specs/result.schema.json. Blockierende Befunde in Dateien fremder Rollen blockieren jeden Commit (WSDL-Deadlock, geloest durch temporaeres mv unter tmp/).
- Hook 060 liest die Rolle ausschliesslich aus ROLE.
- Der Conventional-Commits-Hook lehnt Komma-Scopes ab (z. B. refactor(frontend,backend)).
- Unversionierte Fremdaenderungen im Haupt-Checkout: backlog/tasks/task-41 ... und .opencode/oh-my-opencode-slim.json (gitignoriert, lokale Preset-Korrektur: tidepool-alpha-free deprecated -> muse-ember-1.1-free).
- Das free-Preset veraltet schnell; vor jeder Runde validate_config.py --preset free pruefen.
- Port 8080 kann von anderen Stacks belegt sein; TASK-51 loest das.
- Die backlog-CLI scannt alle Worktrees; aktuell ist kein Worktree offen, aber der Branch M1/task-36-lokale-aenderungen existiert noch ohne Worktree.

## Umgebung
Fedora 45, kein Root. Node v22.23.1 (System) und v24.23.0 (nvm). PostgreSQL und Mosquitto als rootless Podman-Container, Images per Digest gepinnt.

## Pruefbefehle
npm test
npm run lint
npm run typecheck
npm run build
npm run format:check
npm audit
bash scripts/doctor.sh
backlog task list --plain
git log --oneline -8
git worktree list
