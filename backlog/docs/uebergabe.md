# Übergabe — Verteilter-Taschenrechner-nodejs

Stand: 9. Dezember 2026, Runde beendet. Diese Datei ersetzt eine Übergabe im Chat.
Sie liegt im Schreibbereich der Rolle backlog, weil die Dokumentationsrollen keine
Sitzungsübergaben schreiben dürfen.

## Stand des Projekts

- Repository: /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs
- Branch main, HEAD ab4c51a, kein Remote. Integriert wird lokal mit `git merge --no-ff`.
- Hooks sind installiert: `pre-commit` → `../../.githooks/autohook.sh` als relativer
  Symlink aus dem Haupt-Checkout; `core.hooksPath` ist nicht gesetzt. Hook-Änderungen
  im Worktree wirken deshalb erst nach dem Merge nach main.
- Meilenstein M1 "Walking Skeleton" mit zehn Tasks (TASK-1 bis TASK-10) plus den
  Nachziehtasks TASK-11 bis TASK-15.
- main enthält: Template-Initialimport, verbindliche AGENTS.md, Backlog, Spezifikation
  und Projektdoku (TASK-1), Toolchain (TASK-2), Betrieb (TASK-3), Backend (TASK-4),
  Frontend-Kern (TASK-5), Lint- und Format-Befunde (TASK-11) sowie WSDL-Ausnahme und
  MegaLinter-Hook (TASK-12).

## Stand je Task

- TASK-1 (Spezifikation und Projektdoku): gemerged, Status Done, Merge-Commit a8bc1b2.
- TASK-2 (Toolchain): gemerged, Status Done, Merge-Commit 579054b. Nach dem Merge in
  main geprüft: npm ci, lint, typecheck, build und format:check grün.
- TASK-3 (Betrieb): gemerged, Status Done, Merge-Commit 61c0cb2.
- TASK-4 (Backend): abgeschlossen, Status Done, Merges 3b8f232 (Backend-Kern) und
  ab4c51a (Abschluss). Drei Module unter src/backend/src/ (calculator.ts, faults.ts,
  service.ts) plus src/backend/wsdl/calculator.wsdl, byte-identisch mit
  docs/specs/calculator.wsdl. 54 von 54 Tests grün. Der Judge urteilte "pass mit zwei
  Auflagen"; beide sind durch TASK-13 erfüllt.
- TASK-5 (Frontend-Kern): abgeschlossen, Status Done, Merges 264f80b (Frontend-Kern)
  und c04bfab (Abschluss). Fünf Module unter src/frontend/src/ (app.ts,
  history-repository.ts, mqtt-subscriber.ts, result-store.ts, soap-calculator.ts),
  sieben Testdateien unter tests/unit/frontend/. 74 von 74 Tests grün. Der Judge
  urteilte "pass mit zwei Auflagen"; beide sind durch TASK-15 erfüllt.
- TASK-9 (WebUI): nicht begonnen. Der Prover-Vorlauf ist blockiert, siehe nächste
  Schritte.
- TASK-11 (Lint- und Format-Befunde): abgeschlossen, Status Done, nach main gemergt.
  Vier inhaltliche Commits adb7157 (warden, ShellCheck/shfmt), 45737e1 (governance,
  EditorConfig), b375167 (orchestrator, AGENTS.md-Einrückung) und 79562ff (warden,
  Hook-Fix); alle fünf Abnahmekriterien sind erfüllt und im Task kommentiert. Der
  Hook-Fix (`git -c core.quotePath=false` in den Hooks 010, 040, 050 und 060) ist in
  main aktiv und end-to-end an einem echten Index mit gestagter Em-Dash-Datei
  bewiesen (backlog-Commit 994b7d8).
- TASK-12 (WSDL-Ausnahme und MegaLinter-Hook): abgeschlossen, Status Done, Merges
  8776aaf und 5a9b5c2. Zwei Änderungen: (a) `.megalinter.yaml` nimmt jetzt auch
  src/backend/wsdl/calculator\.wsdl per `FILTER_REGEX_EXCLUDE` aus — die
  byte-identische Kopie der Vertragsvorlage erbt deren EditorConfig-Abweichungen, und
  ein Formatieren bräche TASK-4-AC #1. (b) Der Hook
  `.githooks/hooks/pre-commit/010-lint-and-format` findet MegaLinter über einen
  Pfad-Fallback (`MEGALINTER_BIN` überschreibbar, sonst `command -v megalinter`, sonst
  `$HOME/.local/bin/megalinter`). Fehlt MegaLinter ganz, wird weiterhin mit sichtbarem
  Hinweis übersprungen (Exit 0) — keine Regression für Umgebungen ohne MegaLinter. Ein
  fehlschlagender Lauf schlägt weiterhin durch. End-to-End belegt: MegaLinter läuft
  jetzt bei jedem Commit im Hook.
- TASK-13, TASK-14, TASK-15: Status To Do. Die Task-Dateien liegen untracked im
  Haupt-Checkout, siehe nächsten Abschnitt.
- TASK-8 (Betriebssicherheit und Rollen-Hook): offen für den restlichen Teil. Der
  Hook-Fix aus TASK-11 ist in main aktiv, der Hook-Fix aus TASK-12 ebenfalls. Die
  konkreten offenen Punkte stehen unten.
- TASK-6, TASK-7, TASK-10: nicht begonnen.

## Angelegte, noch nicht umgesetzte Tasks

Drei Task-Dateien liegen untracked im Haupt-Checkout und kommen erst mit ihrer
jeweiligen Umsetzung nach main:

- TASK-13 "T13 — SOAP-Endpoint und SOAP-Library-ADR anlegen", Status To Do, sechs
  Abnahmekriterien. Erfüllt Auflage 1 des Judge zu TASK-4. Der SOAP-Endpoint fehlt,
  weil die Endpoint-Form laut docs/specs/calculator.wsdl Zeilen 19–26 ausdrücklich
  PROVISIONAL und an eine ADR delegiert ist. Rollen: ADR docs/adr/ (governance),
  Verdrahtung `src/**` (smith), Tests `tests/**` (prover).
- TASK-14 "T14 — Verweise in der Spezifikation aufloesen", Status To Do, sechs
  Abnahmekriterien. Befund: docs/specs/ verweist auf Task-Nummern (TASK-5.1, TASK-5.2,
  TASK-53, TASK-6) und REQUIREMENTS-Abschnitte (§11, §8.2, §2.4, §2.2, §2.3, §6.5),
  die es in diesem Projekt nicht gibt. docs/requirements/REQUIREMENTS.md hat keine
  nummerierten §-Abschnitte, sondern sieben benannte Kapitel; nur Requirement-IDs wie
  FR-01 und NFR-06 existieren. Rolle: governance.
- TASK-15 "T15 — Frontend-Laufzeit-Bausteine und ADR", Status To Do, sechs
  Abnahmekriterien. Erfüllt beide Auflagen des Judge zu TASK-5. Drei fehlende
  Bausteine: produktives History-Repository (die Semantik liegt bisher nur im
  Testdouble), konkreter SOAP-Client, Start-Verdrahtung in index.ts inklusive der
  statischen WebUI-Routen /, /app.js und /style.css. Dazu die ADR für die
  PROVISIONAL-Anteile (DB-Schema, seq-Vergabe, Reconnect/Retry).

Diese drei Dateien blockieren einen Merge, der genau ihren Pfad nach main bringt —
dieselbe Lage wie bei TASK-12 und TASK-5 in dieser Runde. Der Mensch hat in beiden
Fällen die Freigabe erteilt, die uncommittete Datei im Haupt-Checkout zu entfernen,
nachdem ihr Inhalt im Branch gesichert war.

## Offene Punkte für TASK-8

- (a) Die Hooks 010, 040, 050 und 060 lesen gestagte Pfade zeilenweise mit
  `mapfile -t` statt NUL-getrennt wie `020-hygiene`. Dateinamen mit Tab, Zeilenumbruch,
  Anführungszeichen oder Backslash werden dadurch übersehen.
- (b) Die vier `FILTER_REGEX_EXCLUDE`-Ausnahmen in `.megalinter.yaml` sind an den
  aktuellen Linter-Satz gekoppelt. Bei Aktivierung eines YAML-, XML- oder
  Markdown-Linters sind sie zu prüfen; besser ein linter-spezifischer Filter.
- (c) Die frühere Merge-Nachrichten-Konvention `merge: TASK-N …` wird vom
  `commit-msg`-Hook abgelehnt; hook-konform ist `Merge …` in Großschreibung.
- (d) Der Befund F1 bleibt offen: Ein Commit ohne `Role:`-Trailer erbt die Rolle des
  Vorgänger-Commits.

## Bekannte Fallen

- Die Schreibmuster der Rollen sind in der Host-Konfiguration auf worktrees/** verankert
  und greifen nur, wenn die Sitzung in der Projektwurzel läuft. Die letzte Sitzung lief
  im Workspace-Wurzelverzeichnis; dort hat der Host das Schreibwerkzeug verweigert, und
  zwei Prover-Lanes haben ihre Testdateien über die Shell angelegt. Das umgeht die
  Schreibschranke und ist ein Befund dieses Tests.
- Zu Sitzungsbeginn ist das Arbeitsverzeichnis die Projektwurzel, nicht der Workroot
  (Regel in AGENTS.md).
- Die `backlog`-CLI schreibt dorthin, wo die Lane arbeitet — in einem Worktree also in
  die Worktree-Datei, im Haupt-Checkout in die Haupt-Checkout-Datei. Das Verhalten war
  in dieser Runde nicht deterministisch: Ein Judge-Lauf schrieb in den Haupt-Checkout
  statt in seinen Worktree, ein späterer korrekt in den Worktree. Nach jedem Kommentar
  prüfen, wohin geschrieben wurde.
- Ein Merge verweigert, wenn der Index oder der Arbeitsbaum eine geänderte Datei
  enthält, die der Merge anfassen würde — auch wenn das Merge-Ergebnis inhaltlich
  identisch zu HEAD ist. Bei gestagter Änderung hilft `git restore --staged` (die
  Änderung bleibt im Arbeitsbaum), bei uncommitteter Änderung an einer getrackten
  Datei `git checkout --`. Beides ist nicht destruktiv, wenn der Inhalt vorher im
  Branch gesichert ist.
- Die Rollen-Signatur in Task-Kommentaren muss stimmen. In dieser Runde hat eine Lane
  einen Kommentar mit `--comment-author orchestrator` signiert, obwohl sie Rolle
  `backlog` war. Der Orchestrator darf nach AGENTS.md keine Task-Inhalte schreiben.
  Korrektur in Commit 9d0009f.
- MegaLinter prüft den ganzen Baum (`VALIDATE_ALL_CODEBASE: true`), nicht die
  gestagten Dateien. Ein Lint-Befund in einer beliebigen Datei blockiert jeden Commit
  jeder Rolle.
- Der einzige verbleibende MegaLinter-Befund ist non-blocking: JSON_PRETTIER an
  docs/specs/result.schema.json, vorbestehend aus main, in TASK-11 als bewusst
  dokumentierte Ausnahme.
- Die Spezifikation legt keine DOM-IDs fest. Die WebUI verwendet die IDs des
  Referenzprojekts: operand-a, operand-b, operator, submit, result-text, history-list,
  history-message.
- Der Timeout-Text lautet byte-genau: Keine Antwort vom Backend — bitte erneut
  versuchen. (Gedankenstrich U+2014, ohne Anführungszeichen.)
- Für die WebUI gilt: keine DOM-Testumgebung (kein jsdom), die Wurzel-Manifeste sind
  für die Umsetzungs-Lanes gesperrt.
- Der Pfad eines Unix-Sockets darf 107 Byte nicht überschreiten; das Socket-Verzeichnis
  liegt unter der Git-Wurzel des Haupt-Checkouts.
- Container-Mounts brauchen ein SELinux-Label.
- Der Sicherheitsagent blockiert Aufträge mit wörtlichen IP-Adressen in URLs. Die
  Endpoint-URL aus calculator.wsdl darf nicht wörtlich in einen Auftrag oder Task-Text
  übernommen werden — über Port und Pfad beschreiben stattdessen.
- Es gibt kein Git-Remote; integriert wird lokal mit git merge --no-ff.
- Die Hooks sind installiert und prüfen jeden Commit: Lint und Format, Hygiene,
  Secret-Scan, Typos, Markdown-Links und Rollen-Scope. Ein Commit kann daran scheitern.
- Die Hooks laufen über einen relativen Symlink aus dem Haupt-Checkout. Eine Änderung
  an .githooks/ im Worktree wirkt erst nach dem Merge nach main.
- Der Host verweigert für manche Rollen `rm` — Kratzverzeichnisse konnten in dieser
  Runde von Prover, Warden und Judge nicht gelöscht werden und mussten über
  `fast-generic` abgeräumt werden.
- Die Selbstgeschlossenheits-Regel gilt auch für Hilfsdateien: Eine Lane hat in dieser
  Runde zwei Dateien unter /tmp angelegt statt unter der Git-Wurzel (danach gelöscht,
  nichts verblieben).

## Umgebung

- Host: Fedora 45, kein Root, kein passwortloses sudo.
- Node: System-Node v22.23.1 und über nvm v24.23.0 als Default. Prüfläufe liefen
  zuletzt unter Node 24.23.0.
- PostgreSQL und Mosquitto laufen als rootless Podman-Container, beide Images per
  Digest gepinnt und lokal vorhanden.
- npm-Registry ist erreichbar.

## Nächste Schritte

1. Sitzung in der Projektwurzel starten:
  cd /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs
2. TASK-9 (WebUI): Der Prover-Vorlauf ist blockiert; es liegt keine Testdatei im
  Worktree worktrees/M1/task-9-webui (HEAD 9354d42). Der Prover hat die Schnittstelle
  entworfen; die WebUI verwendet die IDs des Referenzprojekts (operand-a, operand-b,
  operator, submit, result-text, history-list, history-message), keine
  DOM-Testumgebung (kein jsdom). Der Timeout-Text lautet byte-genau: „Keine Antwort
  vom Backend — bitte erneut versuchen." (Gedankenstrich U+2014).
3. TASK-13, TASK-14 und TASK-15 umsetzen — jeder mit eigenem Worktree und eigener
  Gate-Kette. Vor dem Merge die untracked Task-Datei im Haupt-Checkout entfernen,
  nachdem ihr Inhalt im Branch gesichert ist.
4. TASK-8 (Betriebssicherheit und Rollen-Hook): Die Punkte (a) bis (d) oben abarbeiten.
5. TASK-7 (Vertrags- und Abnahmetests AC-1 bis AC-8), TASK-6 (Doku-Abgleich inklusive
  ADR-001-Update), TASK-10 (Abhängigkeitsprüfung).

## Prüfbefehle

- git log --oneline
- git worktree list
- backlog task list --plain
- git status --short --branch
