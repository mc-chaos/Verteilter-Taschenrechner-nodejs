# Übergabe — Verteilter-Taschenrechner-nodejs

Stand: 9. Dezember 2026, Sitzung beendet. Diese Datei ersetzt eine Übergabe im Chat.
Sie liegt im Schreibbereich der Rolle backlog, weil die Dokumentationsrollen keine
Sitzungsübergaben schreiben dürfen.

## Stand des Projekts

- Repository: /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs
- Branch main, kein Remote, Hooks sind installiert (autohook hat Symlinks in .git/hooks gesetzt; core.hooksPath ist nicht gesetzt).
- Meilenstein M1 "Walking Skeleton" mit zehn Tasks (TASK-1 bis TASK-10).
- main enthält: Template-Initialimport, verbindliche AGENTS.md, Backlog, Spezifikation und Projektdoku (TASK-1), Toolchain (TASK-2), Betrieb (TASK-3).
- TASK-11 (Lint- und Format-Befunde) ist inhaltlich fertig: vier Commits auf Branch M1/task-11-lint-format, Gates der Teststufe grün. Kommentar und diese Übergabe liegen uncommittet im Worktree; TASK-11 wartet auf den zweiten Merge.

## Stand je Task

- TASK-1 (Spezifikation und Projektdoku): gemerged, Status Done, Merge-Commit a8bc1b2.
- TASK-2 (Toolchain): gemerged, Status Done, Merge-Commit 579054b. Nach dem Merge in main geprüft: npm ci, lint, typecheck, build und format:check grün.
- TASK-3 (Betrieb): gemerged, Status Done, Merge-Commit 61c0cb2.
- TASK-4 (Backend, Branch M1/task-4-backend): Prover hat rote Tests geliefert und im Worktree committet. Sechs Testdateien unter tests/unit/backend. Der rote Lauf ist belegt: fünf Suiten scheitern an fehlenden Modulen, die WSDL-Prüfung an fehlender Datei. Der Smith muss implementieren.
- TASK-5 (Frontend-Kern, Branch M1/task-5-frontend): Prover hat rote Tests geliefert und im Worktree committet. Fünf Testdateien unter tests/unit/frontend. Der rote Lauf ist belegt. Der Smith muss implementieren.
- TASK-9 (WebUI, Branch M1/task-9-webui): Der Prover-Vorlauf ist blockiert, es liegt keine Testdatei vor. Der Prover hat die Schnittstelle entworfen und die Texte geprüft; die Ergebnisse stehen in dieser Übergabe.
- TASK-11 (Lint- und Format-Befunde, Branch M1/task-11-lint-format): inhaltlich abgeschlossen, Status In Progress. Vier Commits: adb7157 (warden, ShellCheck/shfmt), 45737e1 (governance, EditorConfig), b375167 (orchestrator, AGENTS.md-Einrückung), 79562ff (warden, Hook-Fix). Abnahmekriterien im Task kommentiert. Offen sind nur der backlog-Commit (Doku) und der zweite Merge.
- TASK-8 (Betriebssicherheit und Rollen-Hook): offen für den restlichen Teil. Der Hook-Fix 79562ff aus TASK-11 deckt die Nicht-ASCII-Pfade ab; der Rollen-Hook-Befund F1 und die Betriebssicherheits-Kriterien bleiben.
- TASK-6, TASK-7, TASK-10: nicht begonnen.

## Schnittstellen, die der Smith umsetzen muss

Backend (aus den roten Tests):
- src/backend/src/calculator.ts: calculate(a, b, op) mit BigInt, Ganzzahldivision mit Restverwerfung, RangeError bei unbekanntem Operator.
- src/backend/src/faults.ts: ClientFault und ServerFault mit faultCode soap:Client beziehungsweise soap:Server.
- src/backend/src/service.ts: createCalculateHandler(deps) liefert eine Funktion, die ausschliesslich {status: accepted} zurückgibt. Reihenfolge: Validierung, dann Datenbank-Write, dann MQTT-Publish, dann Ack. Bei Validierungsfehler ClientFault ohne Write und ohne Publish; bei Datenbankfehler ServerFault ohne Publish; ein Ausfall des Brokers ist nicht fatal.
- src/backend/wsdl/calculator.wsdl: byte-identisch mit docs/specs/calculator.wsdl.

Frontend-Kern (aus den roten Tests):
- src/frontend/src/result-store.ts: createResultStore() mit getLatest(), getLastSeq(), update().
- src/frontend/src/soap-calculator.ts: calculate() mit Zeitüberschreitung von 5000 ms.
- src/frontend/src/history-repository.ts: fetchPage() mit beforeSeq und limit.
- src/frontend/src/mqtt-subscriber.ts: startResultSubscriber(client, store) mit Topic taschenrechner/result, QoS 1 und Verwerfung von Duplikaten und ungültigen Payloads.
- src/frontend/src/app.ts: createApp() mit den REST-Endpunkten der Spezifikation.

WebUI (vom Prover entworfen, noch ohne Test):
- Die Polling- und Anzeigelogik als reines Modul ohne DOM-Zugriffe, damit sie ohne DOM-Testumgebung prüfbar ist.
- Die Texte der Oberfläche in genau einer Datei.

## Bekannte Fallen

- Die Schreibmuster der Rollen sind in der Host-Konfiguration auf worktrees/** verankert und greifen nur, wenn die Sitzung in der Projektwurzel läuft. Die letzte Sitzung lief im Workspace-Wurzelverzeichnis; dort hat der Host das Schreibwerkzeug verweigert, und zwei Prover-Lanes haben ihre Testdateien über die Shell angelegt. Das umgeht die Schreibschranke und ist ein Befund dieses Tests.
- Zu Sitzungsbeginn ist das Arbeitsverzeichnis die Projektwurzel, nicht der Workroot (Regel in AGENTS.md).
- Die Worktrees von TASK-4 und TASK-5 stehen auf dem Stand vor dem Merge von TASK-1 und enthalten deshalb noch nicht docs/specs. Vor der Smith-Arbeit ist main in beide Worktrees zu mergen.
- Die Testhilfe tests/unit/backend/spec-source.ts liest die Spezifikation aus dem Haupt-Checkout. Nach dem Merge von main in den Worktree ist sie auf den lokalen Pfad docs/specs umzustellen.
- Die Spezifikation legt keine DOM-IDs fest. Die WebUI verwendet die IDs des Referenzprojekts: operand-a, operand-b, operator, submit, result-text, history-list, history-message.
- Der Timeout-Text lautet byte-genau: Keine Antwort vom Backend — bitte erneut versuchen. (Gedankenstrich U+2014, ohne Anführungszeichen.)
- Für die WebUI gilt: keine DOM-Testumgebung (kein jsdom), die Wurzel-Manifeste sind für die Umsetzungs-Lanes gesperrt.
- Der Pfad eines Unix-Sockets darf 107 Byte nicht überschreiten; das Socket-Verzeichnis liegt unter der Git-Wurzel des Haupt-Checkouts.
- Container-Mounts brauchen ein SELinux-Label.
- Der Sicherheitsagent blockiert Aufträge und Schreibvorgänge mit wörtlichen IP-Adressen in URLs oder mit Dateinamen von Umgebungsdateien.
- Es gibt kein Git-Remote; integriert wird lokal mit git merge --no-ff.
- Die Hooks sind installiert und prüfen jeden Commit: Lint und Format, Hygiene, Secret-Scan, Typos, Markdown-Links und Rollen-Scope. Ein Commit kann daran scheitern.
- Die Hooks laufen über einen relativen Symlink aus dem Haupt-Checkout. Eine Änderung an .githooks/ im Worktree wirkt erst nach dem Merge nach main.

## Umgebung

- Host: Fedora 45, kein Root, kein passwortloses sudo.
- Node: System-Node v22.23.1 und über nvm v24.23.0 als Default. Prüfläufe liefen zuletzt unter Node 24.23.0.
- PostgreSQL und Mosquitto laufen als rootless Podman-Container, beide Images per Digest gepinnt und lokal vorhanden.
- npm-Registry ist erreichbar.

## Nächste Schritte

1. Sitzung in der Projektwurzel starten: cd /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs
2. Merge 1: Branch M1/task-11-lint-format mit den vier Commits nach main mergen (git merge --no-ff). Damit liegt der Hook-Fix 79562ff in main; vorher wirkt er nicht.
3. backlog-Commit im Worktree setzen (TASK-11-Kommentar und diese Übergabe). Dieser Commit ist zugleich der end-to-end-Nachweis für den Hook-Fix an einem echten Index mit Em-Dash-Dateinamen.
4. Merge 2: den backlog-Commit nach main mergen.
5. main in die Worktrees von TASK-4 und TASK-5 mergen, danach tests/unit/backend/spec-source.ts auf den lokalen Pfad umstellen.
6. Smith-Lanes für TASK-4 und TASK-5 parallel starten; Prover-Vorlauf für TASK-9 wiederholen.
7. Gates je Task: Validator, Judge, Review, dann Merge nach main.
8. TASK-8 restlicher Teil durch warden: Rollen-Hook-Befund F1 und Betriebssicherheit (Broker-Bind-Adresse, Doppelstart-Sperre).
9. TASK-7 mit Vertrags- und Abnahmetests AC-1 bis AC-8, dann TASK-6 Doku-Abgleich inklusive ADR-001-Update und Testlauf unter Node 24, dann TASK-10 Abhängigkeitsprüfung.

## Prüfbefehle

- git log --oneline
- git worktree list
- backlog task list --plain
- git -C worktrees/M1/task-4-backend status --short
- git -C worktrees/M1/task-5-frontend status --short
- git -C worktrees/M1/task-9-webui status --short
