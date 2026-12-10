# Übergabe — Verteilter-Taschenrechner-nodejs

Stand: 10. Dezember 2026, Runde beendet. Diese Datei ersetzt eine Übergabe im Chat.
Sie liegt im Schreibbereich der Rolle backlog, weil die Dokumentationsrollen keine
Sitzungsübergaben schreiben dürfen.

## Stand des Projekts

- Repository: /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs
- Branch main, HEAD 74e83cb (Merge TASK-15 Abschluss), kein Remote. Integriert wird
  lokal mit `git merge --no-ff`.
- Hooks sind installiert: `pre-commit` → `../../.githooks/autohook.sh` als relativer
  Symlink aus dem Haupt-Checkout; `core.hooksPath` ist nicht gesetzt. Hook-Änderungen
  im Worktree wirken deshalb erst nach dem Merge nach main.
- Meilenstein M1 "Walking Skeleton" mit zehn Tasks (TASK-1 bis TASK-10) plus den
  Nachziehtasks TASK-11 bis TASK-15.
- main enthält: Template-Initialimport, verbindliche AGENTS.md, Backlog, Spezifikation
  und Projektdoku (TASK-1), Toolchain (TASK-2), Betrieb (TASK-3), Backend (TASK-4),
  Frontend-Kern (TASK-5), Lint- und Format-Befunde (TASK-11), WSDL-Ausnahme und
  MegaLinter-Hook (TASK-12) sowie die Frontend-Laufzeit-Bausteine mit ADR-006
  (TASK-15).
- Gesamter Testbestand auf main: 154 Tests (54 Backend, 100 Frontend).

## Stand je Task

- TASK-1 (Spezifikation und Projektdoku): gemerged, Status Done, Merge-Commit a8bc1b2.
- TASK-2 (Toolchain): gemerged, Status Done, Merge-Commit 579054b. Nach dem Merge in
  main geprüft: npm ci, lint, typecheck, build und format:check grün.
- TASK-3 (Betrieb): gemerged, Status Done, Merge-Commit 61c0cb2.
- TASK-4 (Backend): abgeschlossen, Status Done, Merges 3b8f232 (Backend-Kern) und
  ab4c51a (Abschluss). Drei Module unter src/backend/src/ (calculator.ts, faults.ts,
  service.ts) plus src/backend/wsdl/calculator.wsdl, byte-identisch mit
  docs/specs/calculator.wsdl. Der Judge urteilte "pass mit zwei Auflagen"; Auflage 1
  ist durch TASK-13 erfüllt.
- TASK-5 (Frontend-Kern): abgeschlossen, Status Done, Merges 264f80b (Frontend-Kern)
  und c04bfab (Abschluss). Fünf Module unter src/frontend/src/ (app.ts,
  history-repository.ts, mqtt-subscriber.ts, result-store.ts, soap-calculator.ts),
  sieben Testdateien unter tests/unit/frontend/. Der Judge urteilte "pass mit zwei
  Auflagen"; beide sind durch TASK-15 erfüllt.
- TASK-15 (Frontend-Laufzeit-Bausteine und ADR): abgeschlossen, Status Done mit sechs
  abgehakten Abnahmekriterien, Merges df43739 (Bausteine) und 74e83cb (Abschluss).
  In main: produktives History-Repository, konkreter SOAP-Client mit 5000-ms-
  Zeitüberschreitung, Start-Verdrahtung in index.ts, statische WebUI-Routen mit den
  vom Vertrag geforderten Content-Types, ADR-006 und 26 neue Tests. Der
  Frontend-Testbestand wuchs von 74 auf 100, gesamt 154.
- TASK-13 (SOAP-Endpoint und SOAP-Library-ADR): fertig implementiert, Merge nach main
  blockiert. Branch M1/task-13-soap-endpoint (HEAD 3ee77bc) enthält
  src/backend/src/index.ts mit createSoapServer (Pfad /soap/calculator,
  Loopback-Bindung, Operanden-Coercion mit Number(), Fault-Mapping), ADR-005 zur
  SOAP-Library und Endpoint-Form, 14 neue Tests in
  tests/unit/backend/soap-endpoint.test.ts und den CHANGELOG-Eintrag. Backend-Tests
  wuchsen von 54 auf 68, gesamt 142 (68 Backend + 74 Frontend, da TASK-15 noch nicht
  in diesem Branch ist).
  - Test-Gate grün: 68/68 Backend, 142/142 gesamt, tsc, ESLint, Prettier, Build,
    MegaLinter Exit 0, WSDL byte-identisch, Rollen sauber.
  - Judge: "pass mit zwei Auflagen". Auflage 1: nicht vor TASK-15 mergen (erfüllt,
    TASK-15 ist in main). Auflage 2: AC #4 bleibt offen, bis ein Cross-Test den
    Frontend-Client gegen den echten Backend-Endpoint ausführt (TASK-7 zugeordnet).
  - Merge blockiert an einer Konstruktionsschwäche der Hooks, nicht an der
    Implementierung. Ablauf:
    - Schritt 1: Der Merge von main in den Branch erzeugt zwei additive Konflikte
      in CHANGELOG.md und docs/adr/README.md — TASK-13 und TASK-15 ergänzten
      dieselben Abschnitte, ohne inhaltlichen Widerspruch.
    - Schritt 2: Ein Merge-Commit im Worktree wird von Hook 060-role-write-scope
      abgelehnt: Er prüft gestagte Pfade gegen die Rolle des Committers, ein Merge
      bringt aber Dateien aus vier Rollen mit (backlog, governance, prover, smith).
    - Schritt 3: Manuelles Zusammenführen der Dateien lässt docs/adr/README.md auf
      ADR-006-frontend-runtime-decisions.md verweisen, die im Branch fehlt; der
      Markdown-Link-Hook 050 lehnt ab. ADR-006 wurde deshalb aus main übernommen.
    - Schritt 4: ADR-006 verweist auf
      backlog/tasks/task-15 - T15-—-Frontend-Laufzeit-Bausteine-und-ADR.md, die
      ebenfalls nur in main liegt. Sie gehört zur Rolle backlog, nicht governance.
  - Letzter Worktree-Stand: CHANGELOG.md, docs/adr/README.md und
    docs/adr/ADR-006-frontend-runtime-decisions.md sind gestagt, aber nicht
    committet. Der Commit scheiterte am Link-Hook.
  - Die TASK-13-Task-Datei liegt im Branch (backlog/tasks/), nicht in main. Deshalb
    führt `backlog task list --plain` im Haupt-Checkout TASK-13 nicht auf.
- TASK-9 (WebUI): nicht begonnen. Der Prover-Vorlauf ist blockiert; der Worktree
  worktrees/M1/task-9-webui steht auf HEAD 9354d42 (alter Stand) und kennt weder die
  neuen Vertragsdateien noch die statischen Routen aus TASK-15. Er braucht zuerst
  einen Merge von main.
- TASK-11 (Lint- und Format-Befunde): abgeschlossen, Status Done, nach main gemergt.
  Vier inhaltliche Commits adb7157 (warden, ShellCheck/shfmt), 45737e1 (governance,
  EditorConfig), b375167 (orchestrator, AGENTS.md-Einrückung) und 79562ff (warden,
  Hook-Fix); alle fünf Abnahmekriterien sind erfüllt. Der Hook-Fix
  (`git -c core.quotePath=false` in den Hooks 010, 040, 050 und 060) ist in main
  aktiv und end-to-end an einem echten Index bewiesen (backlog-Commit 994b7d8).
- TASK-12 (WSDL-Ausnahme und MegaLinter-Hook): abgeschlossen, Status Done, Merges
  8776aaf und 5a9b5c2. `.megalinter.yaml` nimmt src/backend/wsdl/calculator\.wsdl
  per `FILTER_REGEX_EXCLUDE` aus; Hook 010-lint-and-format findet MegaLinter über
  einen Pfad-Fallback (`MEGALINTER_BIN`, `command -v megalinter`,
  `$HOME/.local/bin/megalinter`) und läuft seither bei jedem Commit.
- TASK-14 (Verweise in der Spezifikation auflösen): Status To Do. Die Task-Datei
  liegt untracked im Haupt-Checkout. Befund: docs/specs/ verweist auf Task-Nummern
  (TASK-5.1, TASK-5.2, TASK-53, TASK-6) und REQUIREMENTS-Abschnitte (§11, §8.2,
  §2.4, §2.2, §2.3, §6.5), die es nicht gibt. docs/requirements/REQUIREMENTS.md hat
  keine nummerierten §-Abschnitte, sondern sieben benannte Kapitel; nur
  Requirement-IDs wie FR-01 und NFR-06 existieren. Rolle: governance.
- TASK-8 (Betriebssicherheit und Rollen-Hook): offen. Die Hook-Fixes aus TASK-11 und
  TASK-12 sind in main aktiv; die Punkte (a) bis (f) stehen unten.
- TASK-6 (Doku-Abgleich), TASK-7 (Vertrags- und Abnahmetests AC-1 bis AC-8) und
  TASK-10 (Abhängigkeiten prüfen): nicht begonnen. TASK-7 trägt zwei Auflagen aus
  dieser Runde: den Cross-Test, der createSoapCalculator gegen den echten
  Backend-Endpoint ausführt und TASK-13-AC #4 abhakt, sowie den produktiven
  Bootstrap mit realem pg-Client über den Unix-Socket und realem MQTT-Client.

## Angelegte, noch nicht umgesetzte Tasks

Nur noch eine Task-Datei liegt untracked im Haupt-Checkout und kommt erst mit ihrer
Umsetzung nach main:

- TASK-14 "T14 — Verweise in der Spezifikation aufloesen", Status To Do, sechs
  Abnahmekriterien. Befund siehe oben. Rolle: governance.

Die Task-Dateien von TASK-13 und TASK-15 sind inzwischen gesichert: TASK-15 ist mit
main gemergt, TASK-13 liegt im gleichnamigen Branch. Die frühere Regel bleibt
gültig: Eine untracked Task-Datei blockiert einen Merge, der genau ihren Pfad nach
main bringt. Der Mensch hat grundsätzlich freigegeben, solche Dateien zu entfernen,
sobald ihr Inhalt im Branch gesichert ist (per `cmp` oder `git show` geprüft).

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
- (e) Der Rollen-Hook 060 prüft gestagte Pfade gegen die Rolle des Committers und
  scheitert damit an Merge-Commits. Ein Merge bringt Dateien aus mehreren Rollen mit;
  der Hook müsste MERGE_HEAD erkennen und die Prüfung für Merge-Commits anpassen.
- (f) Der Hook liest die Rolle aus COMMIT_EDITMSG; diese Datei wird bei
  `git commit -F` oder `-F -` nicht zuverlässig aktualisiert. Der Hook übernimmt dann
  die Rolle des Vorgänger-Commits und lehnt einen korrekten Commit ab. Abhilfe in der
  Zwischenzeit: bei jedem Commit `ROLE=<rolle>` explizit in die Umgebung setzen.

## Bekannte Fallen

- Parallele Lanes an denselben governance-Dateien erzeugen Merge-Konflikte. TASK-13
  und TASK-15 haben beide CHANGELOG.md und docs/adr/README.md ergänzt. Lanes, die
  diese Dateien anfassen, sollten nicht parallel laufen.
- Die Schreibmuster der Rollen sind in der Host-Konfiguration auf worktrees/\*\*
  verankert und greifen nur, wenn die Sitzung in der Projektwurzel läuft. Eine frühere
  Sitzung lief im Workspace-Wurzelverzeichnis; dort hat der Host das Schreibwerkzeug
  verweigert.
- Zu Sitzungsbeginn ist das Arbeitsverzeichnis die Projektwurzel, nicht der Workroot
  (Regel in AGENTS.md).
- Jede Task-Datei, die mit der backlog-CLI angelegt wird, landet untracked im
  Haupt-Checkout und blockiert später den Merge ihres eigenen Tasks. Der Mensch hat
  grundsätzlich freigegeben, solche Dateien zu entfernen, sobald ihr Inhalt im Branch
  gesichert ist (per cmp oder git show geprüft).
- Die `backlog`-CLI schreibt dorthin, wo die Lane arbeitet — im Worktree in die
  Worktree-Datei, im Haupt-Checkout in die Haupt-Checkout-Datei. Nach jedem Kommentar
  prüfen, wohin geschrieben wurde.
- Ein Merge verweigert, wenn der Index oder der Arbeitsbaum eine geänderte Datei
  enthält, die der Merge anfassen würde — auch wenn das Merge-Ergebnis inhaltlich
  identisch zu HEAD ist. Bei gestagter Änderung hilft `git restore --staged` (die
  Änderung bleibt im Arbeitsbaum), bei uncommitteter Änderung an einer getrackten
  Datei `git checkout --`. Beides ist nicht destruktiv, wenn der Inhalt vorher im
  Branch gesichert ist.
- Der Markdown-Link-Hook 050 prüft, ob verlinkte Dateien existieren. Ein Branch, der
  eine Datei aus main übernimmt, die auf eine weitere Datei aus main verweist, braucht
  beide.
- Die Rollen-Signatur in Task-Kommentaren muss stimmen. Eine Lane hat einmal einen
  Kommentar mit `--comment-author orchestrator` signiert, obwohl sie Rolle `backlog`
  war. Der Orchestrator darf nach AGENTS.md keine Task-Inhalte schreiben.
- MegaLinter prüft den ganzen Baum (`VALIDATE_ALL_CODEBASE: true`), nicht die
  gestagten Dateien. Ein Lint-Befund in einer beliebigen Datei blockiert jeden Commit
  jeder Rolle.
- Der einzige verbleibende MegaLinter-Befund ist non-blocking: JSON_PRETTIER an
  docs/specs/result.schema.json, vorbestehend aus main, in TASK-11 als bewusste
  Ausnahme dokumentiert.
- Die Spezifikation legt keine DOM-IDs fest. Die WebUI verwendet die IDs des
  Referenzprojekts: operand-a, operand-b, operator, submit, result-text,
  history-list, history-message.
- Der Timeout-Text lautet byte-genau: Keine Antwort vom Backend — bitte erneut
  versuchen. (Gedankenstrich U+2014, ohne Anführungszeichen.)
- Für die WebUI gilt: keine DOM-Testumgebung (kein jsdom), die Wurzel-Manifeste sind
  für die Umsetzungs-Lanes gesperrt. Die Assets gehören nach src/frontend/public; die
  Routen dazu liefert TASK-15.
- Der Pfad eines Unix-Sockets darf 107 Byte nicht überschreiten; das Socket-Verzeichnis
  liegt unter der Git-Wurzel des Haupt-Checkouts.
- Container-Mounts brauchen ein SELinux-Label.
- Der Sicherheitsagent blockiert Aufträge mit wörtlichen IP-Adressen in URLs und mit
  dem Muster "ping" gefolgt von einem Backtick. Die Endpoint-URL aus calculator.wsdl
  darf nicht wörtlich übernommen werden; über Port und Pfad beschreiben. Code-Blöcke
  mit Backticks können einen Fehlalarm auslösen.
- Es gibt kein Git-Remote; integriert wird lokal mit git merge --no-ff.
- Die Hooks sind installiert und prüfen jeden Commit: Lint und Format, Hygiene,
  Secret-Scan, Typos, Markdown-Links und Rollen-Scope. Ein Commit kann daran
  scheitern; der Hook-Output nennt den Grund.
- Die Hooks laufen über einen relativen Symlink aus dem Haupt-Checkout. Eine Änderung
  an .githooks/ im Worktree wirkt erst nach dem Merge nach main.
- Der Host verweigert für manche Rollen `rm` — Kratzverzeichnisse mussten über
  `fast-generic` abgeräumt werden.
- Alle temporären Dateien gehören unter die Git-Wurzel, nicht nach /tmp.

## Umgebung

- Host: Fedora 45, kein Root, kein passwortloses sudo.
- Node: System-Node v22.23.1 und über nvm v24.23.0 als Default. Prüfläufe liefen
  zuletzt unter Node 24.23.0.
- PostgreSQL und Mosquitto laufen als rootless Podman-Container, beide Images per
  Digest gepinnt und lokal vorhanden.
- npm-Registry ist erreichbar.

## Nächste Schritte

- **Schritt 1:** Sitzung in der Projektwurzel starten:
  `cd /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs`
- **Schritt 2:** TASK-13 fertigstellen und mergen — zweistufig über zwei Rollen:
  - Rolle backlog übernimmt die TASK-15-Task-Datei aus main in den Branch
    (`git checkout main -- "backlog/tasks/task-15 - T15-—-Frontend-Laufzeit-Bausteine-und-ADR.md"`)
    und committet sie mit `Role: backlog`.
  - Rolle governance committet danach die drei gestagten Dateien (CHANGELOG.md,
    docs/adr/README.md, docs/adr/ADR-006-frontend-runtime-decisions.md).
  - Dann ist der Merge nach main konfliktfrei, weil der Branch beide Seiten
    enthält. Der Rollen-Hook erlaubt diesen Weg, weil jede Rolle nur ihre eigenen
    Pfade schreibt. Kein `--no-verify`, kein Push.
  - Alternativ (nicht für diesen Merge): Hook 060 so ändern, dass er MERGE_HEAD
    erkennt und die Rollenprüfung bei Merge-Commits überspringt. Das ist eine
    Änderung der Rolle warden, wirkt erst nach dem Merge und gehört in TASK-8.
- **Schritt 3:** TASK-9 (WebUI): main in worktrees/M1/task-9-webui mergen, dann
  den Prover-Vorlauf nachholen. Die WebUI verwendet die IDs des Referenzprojekts
  (operand-a, operand-b, operator, submit, result-text, history-list,
  history-message), keine DOM-Testumgebung. Der Timeout-Text lautet byte-genau:
  „Keine Antwort vom Backend — bitte erneut versuchen." (Gedankenstrich U+2014).
- **Schritt 4:** TASK-7: Cross-Test createSoapCalculator gegen den echten
  Backend-Endpoint (hakt TASK-13-AC #4 ab) und produktiver Bootstrap mit realem
  pg-Client über den Unix-Socket und realem MQTT-Client.
- **Schritt 5:** TASK-14 (Spec-Verweise), TASK-8 (Punkte a bis f), TASK-6
  (Doku-Abgleich) und TASK-10 (Abhängigkeitsprüfung).

## Prüfbefehle

- git log --oneline
- git worktree list
- backlog task list --plain
- git status --short --branch
