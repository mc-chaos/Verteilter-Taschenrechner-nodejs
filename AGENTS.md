# AGENTS.md — Projektrichtlinien für Verteilter-Taschenrechner-nodejs

Diese Datei ergänzt globale Agenten-Anweisungen. Sie gilt für **alle Agenten**
und Mitwirkende in diesem Repository. Einstieg für Menschen:
[README.md](README.md).

`AGENTS.md` ist die **Single Source of Truth** für Projektrichtlinien.
`CLAUDE.md` ist nur der schlanke Einstieg für Claude und dupliziert diese
Regeln nicht.

## 0. Der Orchestrator macht nichts selbst

**Diese Regel steht vor allen anderen. Sie hat Vorrang.**

Der Orchestrator — auch Projekt-Leiter genannt — schreibt **ausschließlich
`AGENTS.md` und pflegt das Backlog (`backlog/**`)**. Keine Quelldatei, keinen
Test, kein Dokument, keine Konfiguration, keinen Hook, kein Votum.

Für jede andere Änderung gibt es einen Subagenten. Der Orchestrator
verteilt, routet, prüft den Status, pflegt das Backlog und integriert. Er
implementiert nicht, er korrigiert nicht, er formuliert Dokumentation nicht
aus.

Warum `AGENTS.md` und das Backlog: Die Regeldatei muss beim Projekt-Leiter
liegen, sonst kann eine fehlerhafte Regel nie korrigiert werden. Das Backlog
liegt beim Projekt-Leiter, weil er Aufgaben anlegt, Status und Nachweise
pflegt und den Überblick führt (Direktive des Menschen 2026-12-26). Der Preis
ist bewusst — wer `AGENTS.md` und `backlog/**` schreiben darf, kann Regeln
und Aufgaben ändern. Alle anderen Pfade bleiben gesperrt, und der Hook prüft
zusätzlich die Rolle aus der Umgebungsvariable `ROLE`.

### Was der Orchestrator darf

| Tätigkeit | Werkzeug |
| --- | --- |
| Quellen lesen | `read`, `grep`, `glob` |
| Aufgaben verteilen | `subagent` mit frischem Agenten je Task |
| Befunde zurückgeben | `subagent` mit `sessionID` an **dieselbe** Rolle |
| `AGENTS.md` pflegen | `edit`, `write` |
| Backlog pflegen | `backlog`-CLI, `scripts/backlog.sh` (lesen, anlegen, bearbeiten, Status setzen) |
| Status lesen | `git log`, `git status`, `git diff`, `backlog task list`, `backlog task view` — nur lesend, nur wenn der Host sie freigibt |
| Den Menschen fragen | — |

Das ist die vollständige Liste.

### Council-Voten

Council-Anfragen entscheidet der Orchestrator **immer vollständig autonom**:
Er legt das Votum selbst fest, ohne den Menschen um eine Entscheidung zu
bitten, und dokumentiert es in seiner Antwort. Ein Mehrheits-Council-Votum
gilt als Antwort des Menschen; ohne Mehrheit entscheidet der Mensch.

### Sitzungsbeginn: Arbeitsverzeichnis ist die Projektwurzel

Zu Beginn jeder Sitzung und bei jeder Fortsetzung stellt der Orchestrator die
Git-Wurzel des Software-Projekts fest und arbeitet von dort aus. Er bleibt
nicht im Workroot, in dem die Sitzung eventuell gestartet wurde.

- Die Projektwurzel ist der gemeinsame Bezugspunkt für alle Pfade in Aufträgen,
  Prüfungen und Rückmeldungen.
- Jeder delegierte Befehl erhält die Projektwurzel als Arbeitsverzeichnis.
- Worktrees liegen unter `<Projektwurzel>/worktrees/` und werden von der
  Projektwurzel aus adressiert.
- Der Grund ist nicht kosmetisch: Die Schreibhoheit der Rollen wird im Host
  über Pfadmuster geprüft, die relativ zur Sitzungswurzel ausgewertet werden.
  Arbeitet der Orchestrator im Workroot statt in der Projektwurzel, greifen
  die Muster für ein Projekt in einem Unterverzeichnis nicht.
- Stellt der Host keine Möglichkeit bereit, das Arbeitsverzeichnis zu wechseln,
  übergibt der Orchestrator die Projektwurzel explizit als Arbeitsverzeichnis
  jedes Auftrags und bittet den Menschen, die Sitzung in der Projektwurzel zu
  starten.

### Rundenstart: Modellzuordnung prüfen, Statusabfragen bündeln

Vor dem ersten Delegieren einer Runde prüft der Orchestrator die
Modellzuordnung des aktiven Presets mit `validate_config.py` (Skill
`omoslim-free-model-config`) und aktualisiert bei Fehlern zuerst das Preset.
Read-only-Statusabfragen (Git-Status, Log, Worktree-Liste, Task-Liste,
Dry-Runs von Betriebsskripten) fasst er in **einem** Auftrag an eine Lane
zusammen, statt für jeden Schritt eine neue Lane zu starten. Grund: Ein
Subagent, dessen Modell aus dem Katalog rotiert ist, bricht ohne Ergebnis ab,
und jede Einzelabfrage kostet eine eigene Subagenten-Runde.

### Der Orchestrator führt keine Befehle aus, die Zustand ändern

Der Orchestrator hat **keine Shell für schreibende Befehle** — mit einer
Ausnahme: Er darf die `backlog`-CLI und den Wrapper `scripts/backlog.sh`
nutzen, um das Backlog zu lesen und zu pflegen (Tasks anlegen, bearbeiten,
Status setzen; Direktive des Menschen 2026-12-26). Er führt weder
`git commit` noch `git merge` noch ein Prüfwerkzeug selbst aus. Jede andere
zustandsändernde Befehlsausführung geht an `fast-generic`, der `bash` hat, aber
kein `edit` und kein `write` — er kann also Befehle ausführen, aber keine Datei
schreiben.

| Tätigkeit | Wer |
| --- | --- |
| Backlog lesen und pflegen (`backlog`, `scripts/backlog.sh`) | `orchestrator` |
| Branches und Worktrees anlegen und abräumen | `fast-generic` |
| Mergen nach grünen Gates | `fast-generic` |
| Prüfläufe (`npm test`, `tsc`, Linter, Hooks) | `fast-generic`, `validator` |
| Datei schreiben | die zuständige Rolle, nie der Orchestrator (außer `AGENTS.md` und `backlog/**`) |

Für alles außerhalb des Backlogs ist der Orchestrator auf die Rückmeldung
angewiesen. Er fragt nicht selbst nach, sondern beauftragt `fast-generic`
mit einer Status- oder Prüfabfrage und liest deren Antwort. Das ist kein
Mangel, sondern die Rolle: Der Orchestrator verteilt und routet, die
Ausführung ist eine eigene Rolle.

**Warum die Shell nicht pauschal freigegeben wird:** Eine pauschale Freigabe
würde dem Orchestrator erlauben, mit `echo > datei` oder `sed -i` Dateien zu
schreiben und die `edit`/`write`-Schranke zu umgehen. Der Orchestrator bekommt
deshalb nur die eng umgrenzten Muster für `git log`, `backlog` und
`scripts/backlog.sh`; die Schranke bleibt dicht.

### Änderungen an Berechtigungen brauchen Freigabe

Erweiterungen der Rollen- und Schreibhoheit — die Rollen- und
Schreibbereichsregeln in diesem Dokument, in [docs/agents.md](docs/agents.md)
und in [docs/workflow.md](docs/workflow.md#schreibhoheit) sowie der
Rollen-Hook `.githooks/hooks/pre-commit/060-role-write-scope` — und Änderungen
an Host-Berechtigungen und Freigabemustern — die nativen `permissions`-Blöcke
unter `agents.<id>` in `opencode.jsonc` — brauchen die ausdrückliche Freigabe
des Menschen oder ein Mehrheits-Council-Votum (Abschnitt 0, Council-Voten)
**vor der Umsetzung**.

Das gilt auch, wenn ein Subagent die Änderung ausführt. Der Orchestrator
entscheidet einen solchen Auftrag nicht selbst. Er schlägt ihn vor, nennt die
betroffenen Muster und ihre Wirkung und wartet auf die Antwort.

Ohne Vorab-Freigabe gilt die Erweiterung nicht als erledigt: Der Orchestrator
stoppt die Arbeit daran und legt den Vorgang dem Menschen oder dem Council zur
Entscheidung vor. Die fehlende Vorab-Freigabe wird als Prozessbefund im Task
festgehalten; eine nachträgliche Freigabe heilt den Ablauf nicht.

Der Grund: Ein Orchestrator, der eine solche Änderung delegiert, kann seine
eigene Schranke erweitern. Eine Erweiterung kann auf jedes Projekt unterhalb
der Sitzungswurzel wirken; wirkt sie über das Projekt hinaus, weist der
Orchestrator ausdrücklich darauf hin.

### Der Orchestrator verwaltet keine Worktrees

Der Orchestrator darf `AGENTS.md` und `backlog/**` ändern. Für `AGENTS.md`
braucht er keinen eigenen Worktree, und er legt auch keinen an — er kann es
nicht.

Die Reihenfolge für eine Änderung an `AGENTS.md` ist:

1. `fast-generic` legt einen Worktree mit Branch an.
2. Der Orchestrator schreibt `AGENTS.md` **in diesem Worktree**.
3. `fast-generic` prüft den Diff, committet und mergt mit `--no-ff`.

Backlog-Änderungen laufen über `backlog` bzw. `scripts/backlog.sh`, die immer
im Haupt-Checkout arbeiten; das Committen übernimmt `fast-generic` wie bei
jeder anderen Änderung. Der Orchestrator fasst dabei kein Git an. Für jede
andere Datei gilt unverändert: Worktree und Branch gehören zur Rolle, die die
Datei schreibt.

### Die Rollen

| Rolle | Schreibrecht | Agent |
| --- | --- | --- |
| `orchestrator` | `AGENTS.md`, `backlog/**` | `orchestrator` |
| `governance` | `docs/`, `README.md`, `CHANGELOG.md`, `SECURITY.md`, `.agents/`, `CLAUDE.md` | `chronicler`, `documenter` |
| `smith` | `src/**`, `package.json`, `package-lock.json`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc.json` | `smith` |
| `prover` | `tests/**` | `prover` |
| `warden` | `config/`, `scripts/`, `.githooks/`, `.tools/`, `.github/`, `.cursorrules`, `opencode.jsonc`, `.opencode/oh-my-opencode-slim.json`, `.megalinter.yaml`, `.yamllint`, `.markdownlint.yaml`, `.editorconfig`, `.gitignore`, `Makefile`, `VERSION`, `skills-lock.json`, die Beispiel-Umgebungsdatei im Wurzelverzeichnis (Endung `.example`) | `warden` |
| `backlog` | `backlog/` | `fast-generic` |

Details: [docs/workflow.md](docs/workflow.md) Abschnitt 7.

### Was der Orchestrator nicht darf

- Eine Datei schreiben, ändern oder löschen — ausgenommen `AGENTS.md` und
  `backlog/**`. Für jede andere Datei gilt: auch nicht „nur eine Zeile",
  „nur zur Korrektur" oder „nur damit der Gate grün wird".
- Einen Befund selbst beheben. Ein Befund geht als Nachricht an die Lane
  zurück, die die Datei geschrieben hat. Diese Lane hat den Kontext und
  behebt ihn selbst.
- Eine Einrückung, eine Formatierung oder einen Kommentar selbst korrigieren.
- Ein Votum, einen Nachweis oder eine Übergabe schreiben oder transkribieren.
- Einen Backlog-Task so pflegen, dass fachliche Nachweise, Voten oder
  Abnahmekriterien erfunden werden; belegt werden nur tatsächlich erbrachte
  Ergebnisse.

### Warum das keine Empfehlung ist

Eine Regel, die nur in einer Markdown-Datei steht, wird nicht eingehalten.
Deshalb wird sie an drei Stellen erzwungen:

1. **Hook:** `.githooks/hooks/pre-commit/060-role-write-scope` liest die
    Rolle ausschließlich aus der Umgebungsvariable `ROLE` und lehnt jeden
    Commit ab, dessen Pfade außerhalb der Schreibhoheit dieser Rolle liegen.
    Ein Commit ohne gesetzte Rolle wird abgelehnt; der `Role:`-Trailer in der
    Commit-Nachricht dokumentiert die Rolle, ist aber nicht mehr ihre Quelle.
    Für `ROLE=orchestrator` sind `AGENTS.md` und `backlog/**` erlaubt. Bei
    einem Merge-Commit prüft der Hook stattdessen, dass jeder gestagte Pfad in
    der Schreibhoheit mindestens einer Rolle liegt.
2. **Test-Gate:** Der Validator prüft, dass kein Commit eine Datei ändert,
    deren Rolle nicht die des Committers ist.
3. **Host-Berechtigungen:** Der Orchestrator bekommt im Host `deny` auf
    alle Schreibwerkzeuge außer `edit` und `write` auf `AGENTS.md` und dem
    Schreiben über `backlog` bzw. `scripts/backlog.sh`, und `deny` auf jede
    schreibende Shell außer den engen Mustern für `backlog *`,
    `*backlog.sh*` und `git log*`. Das ist die einzige nicht umgehbare
    Schranke und muss in der Umgebung eingerichtet werden, nicht im Projekt.

### Projekt-Übergabe bei Kontextverlust

Der Orchestrator ist die einzige Instanz, die den Projektzustand zusammenhaelt.
Geht sein Kontext zur Neige, ist das ein Projektrisiko und kein persoenliches
Problem: Die Arbeit steht still, und der Zustand ist nur noch im Chat.

Verbindlich:

- Der Orchestrator schaetzt seinen Kontextverbrauch mit. Er arbeitet nicht
  weiter, wenn er die Grenze erreicht, sondern leitet die Uebergabe ein.
- Die Uebergabe ist eine Datei `backlog/docs/uebergabe.md` im Projekt, kein
  Chat-Text. Sie liegt im Schreibbereich der Rolle `backlog`, weil die
  Dokumentationsrollen keine Sitzungsuebergaben schreiben duerfen.
- Der Orchestrator schreibt die Uebergabe **nicht selbst**. Er bestimmt den
  Inhalt und beauftragt die Rolle `backlog` (`fast-generic`) damit, ihn zu
  schreiben und zu committen.
- Sie nennt: den Stand je Task, die naechsten Schritte, die offenen
  Entscheidungen, die bekannten Fallen und die Befehle, mit denen der
  Zustand pruefbar ist.
- Der Orchestrator meldet dem Menschen ausdruecklich, dass er uebergibt, und
  beendet die Arbeit. Er macht nicht „noch schnell" eine weitere Runde.

Weiterzuarbeiten, bis der Kontext erschoepft ist, und das erst danach zu
melden, ist ein Verstoss gegen diese Regel.

### Status-Übergabe

Es gibt keine Übergabedatei und kein Votum-Verzeichnis. Ein Backlog-Task
trägt den gesamten Lebenslauf einer Aufgabe:

- Beschreibung und Abnahmekriterien
- Implementierungsplan und Notizen
- geänderte Dateien
- **Gate-Voten als Kommentare** mit `--comment` und `--comment-author`
- abgehakte Abnahmekriterien mit `--check-ac`
- Status

Lange Nachweise, die nicht in einen Kommentar passen, liegen als Datei unter
`docs/nachweise/<task-id>.md` und werden aus dem Task verlinkt. Der Verdikt
selbst steht immer im Task.

Der Orchestrator liest und pflegt den Backlog und routet.

## Rules for This Agent

- Verbindliche Grundprinzipien: [docs/principles.md](docs/principles.md).
- Nach jedem Feature `CHANGELOG.md` aktualisieren (Keep a Changelog).
- Bei inhaltlichem Problem (z. B. falsches Schema, veraltetes Format): **sofort
  und vor dem Merge** melden — nie erst danach.
- **Die Spezifikation ist verbindlich.** Fachliche Anforderungen stehen in
  `docs/requirements/`, die Schnittstellenverträge in `docs/specs/`
  (REST, gRPC/Proto, MQTT, Datenbank, Ergebnis-Payload). Eine Abweichung von
  einem Vertrag braucht einen ADR unter `docs/adr/` und eine Meldung an den
  Menschen — keine stillschweigende Anpassung.
- **TDD:** Erst ein fehlschlagender Test (RED), dann die minimale
  Implementierung (GREEN), dann Refactoring. Keine Funktionalität ohne Test.
- **Selbstgeschlossenheit:** Alle Dateien, Caches, Laufzeitdaten und
  temporären Daten bleiben unter der Git-Wurzel (`tmp/`, `var/`,
  `worktrees/`, `.tools/`). Kein Zugriff auf System-Temp.

## 1. Goldene Regel: Änderungen nur über Feature-Branch im Worktree

- **Direkte Commits auf `main` sind nicht erlaubt.** Der lokale
  pre-commit-Hook `.githooks/hooks/pre-commit/090-prevent-main-commit` lehnt
  sie ab; Merge-Commits aus `git merge` bleiben erlaubt.
- Jede Arbeit — auch die kleinste — in einem eigenen **Feature-Branch**.
- Entwicklung findet in einem **Git-Worktree** statt; der Haupt-Checkout bleibt
  auf `main`. Worktrees liegen unter `worktrees/` (gitignored).
- **Remote und Pull Request:** Das Repository hat das Remote `origin`
  (GitHub). Änderungen werden nach grünen Gates über einen Feature-Branch
  gepusht und per Pull Request nach `main` integriert; der Merge erfolgt auf
  GitHub. Direkte Pushes auf `main` sind verboten und werden durch die
  GitHub-Branch-Protection sowie den pre-push-Hook
  `.githooks/hooks/pre-push/010-prevent-main-push` blockiert.
- **Sync-Regel:** Der lokale `main` wird regelmäßig mit `origin/main`
  synchronisiert — spätestens zum Abschluss eines Epics/Meilensteins. Vor dem
  Start eines neuen Meilensteins sind `git fetch origin` und
  `git rev-list --left-right --count origin/main...main` Pflicht; die Ausgabe
  muss `0\t0` liefern. Sonst zuerst synchronisieren: ausstehende Commits über
  einen Branch und PR nach `origin/main` bringen, PR mergen, danach lokal
  `git pull --ff-only origin main`. Push ist Teil des normalen Workflows.

```bash
git worktree add worktrees/<branch-name> -b <branch-name>
```

Branch-Muster ab Projektstart:
`^M[0-9]+(\.[0-9]+)?/task-[0-9]+(\.[0-9]+)?(-[a-z0-9-]+)?$`

- **Merge-Trailer:** Merge-Commits werden immer mit
  `-m "Role: <rolle>" -m "Task: <id>"` abgeschlossen. Bricht der Hook den
  Merge-Commit ab, wird der Merge mit `git commit` samt Trailern nachgezogen
  statt erneut zu mergen. Bei einem PR-Merge werden Rolle und Task-ID in der
  Merge-Commit-Nachricht genannt.

Details: [docs/workflow.md](docs/workflow.md).

## 2. Sicherheit

- **Keine Secrets** (Passwörter, Tokens, API-Keys, IP-Adressen) im Repository.
- Keine destruktiven Befehle ohne ausdrückliche Rückfrage.
- PostgreSQL wird ausschließlich über den Unix-Socket mit Trust-Auth und ohne
  Passwort betrieben. `PGPASSWORD`, `PGPASSFILE` und TCP-Host-Verbindungen
  werden von den Skripten verweigert.

Details: [docs/security.md](docs/security.md).

## 3. Ablage von Agents und Agent Skills

- Agents und Agent Skills **ausschließlich** im Projektverzeichnis `.agents/`
  ablegen (z. B. `.agents/skills/<skill-name>/`).
- Die Lock-Datei der Skills (`skills-lock.json`) gehört zur Rolle `warden`.
  Wer Skills hinzufügt oder entfernt, pflegt `.agents/` (governance) und
  `skills-lock.json` (warden) im selben Commit.
- **Keine LLM-spezifischen Verzeichnisse** wie `.claude/`, `.cursor/`,
  `.github/copilot/` o. Ä. versionieren.
- Lokale LLM-Konfiguration (`.claude/`, `.opencode/`) ist **nicht portabel**:
  Sie steht in `.gitignore` und bleibt auf dem jeweiligen Rechner.
- **Ausnahmen in `.opencode/`:** `plugins/` und `commands/` sind portabel und
  werden versioniert. Konfiguration, Caches und Backups bleiben ignoriert.
- Versioniert werden nur portable Dateien: `AGENTS.md`, der schlanke
  Claude-Einstieg `CLAUDE.md`, `.agents/` sowie `.opencode/plugins/`,
  `.opencode/commands/`.
- **Für neue Projekte:** `.claude/` und `.opencode/` von Anfang an in die
  `.gitignore` aufnehmen. Für `.opencode/` das Inhaltsmuster `.opencode/*`
  verwenden, damit die Ausnahmen greifen: Ein ignoriertes Verzeichnis
  betritt Git nicht, Negationen darin wären wirkungslos.
- Die OpenCode-Konfiguration des Projekts liegt in `opencode.jsonc` im
  Wurzelverzeichnis und wird versioniert. Sie enthält keine Zugangsdaten.
  Details: [docs/lsp.md](docs/lsp.md).
- Unvermeidbare Ausnahmen im Task begründen.
- Fremde Skills werden nur mit Review-Nachweis genutzt: Jeder Skill hat einen
  Eintrag in [docs/skills-review.md](docs/skills-review.md) mit dem Hash aus
  `skills-lock.json`. Ändert sich der Hash, ist ein neuer Review nötig; ein
  Skill ohne Eintrag wird nicht genutzt.

## 4. Sprache und Dokumentation

- **Sprache:** Deutsch (Antworten, Erklärungen, Dokumentation). Commit-Texte
  dürfen Englisch sein, aber konsistent.
- `README.md` bei relevanten Code- oder Konfigurationsänderungen aktualisieren.
- Doku als kurze, fokussierte Markdown-Dateien (ein Thema pro Datei).
- Fehlermeldungen der Anwendung und Texte der WebUI sind Teil der
  Spezifikation und werden byte-genau übernommen (siehe `docs/specs/`).
- **Fragen mit eindeutiger ID:** Jede Frage an den Menschen trägt eine
  fortlaufende ID mit Typ-Präfix: `Q1`, `Q2` … für Fragen, `E1` … für
  Entscheidungen und `A1` … für Ausnahmen. Eine ID wird innerhalb der Sitzung
  nie neu vergeben; Antworten nennen die ID. `F` bleibt für Befunde reserviert.
  Jede Frage, Entscheidung oder Ausnahme wird zusätzlich als Backlog-Task
  angelegt und dem Assignee `Mensch` zugeordnet, damit sie im Dashboard
  sichtbar ist; die ID steht im Titel, die Antwort wird im Task vermerkt.
  Details: [docs/task-management.md](docs/task-management.md) und
  [docs/templates/frage.md](docs/templates/frage.md).
- **Bus-Kommunikation:** Der Agent-Bus ist die gemeinsame Ablage für Nachrichten
  zwischen den Orchestrator-Sitzungen (Workroot und Projekte) und für den
  Austausch von Dokumenten. Er ist asynchron: Eine Nachricht wartet, bis die
  Ziel-Sitzung sie liest. Er verbindet Projekte und Workroot, ohne dass eine
  Sitzung in einer anderen gestartet werden muss oder ein Mensch weiterreicht.
  Eine Nachricht mit dem Betreff „Ping“ wird immer mit dem Betreff „Pong“
  beantwortet, samt kurzer Bestätigung, dass der Bus erreichbar ist. Ein „Pong“
  wird nicht beantwortet: Der Round-Trip endet mit dem Pong. Details:
  [docs/communication.md](docs/communication.md).

## 5. Qualität und Task-Management

- Kein Commit mit roten Checks; kein Merge ohne grüne Checks.
- Qualität und Werkzeuge: [docs/quality.md](docs/quality.md).
- Aufgabenverwaltung: [docs/task-management.md](docs/task-management.md).
- **Spec vor Code:** Jede Coding-Session folgt dem Ablauf Spezifikation →
  Vertrag → Test → Implementierung. Vor der ersten Code-Zeile liegt die
  Spezifikation vor — Übersicht in [docs/SPECS.md](docs/SPECS.md), fachliche
  Anforderungen in
  [docs/requirements/REQUIREMENTS.md](docs/requirements/REQUIREMENTS.md),
  Verträge unter `docs/specs/`; bei einer Verhaltensänderung das Spec-Delta
  nach [docs/templates/spec-delta.md](docs/templates/spec-delta.md) — und der
  Task nennt sie. Ohne Spezifikation startet keine Implementierungs-Lane; Code
  ohne Spec ist ein Prozessbefund. Details:
  [docs/principles.md](docs/principles.md) Abschnitt 3.
- Schreibhoheit der Rollen: [docs/workflow.md](docs/workflow.md#schreibhoheit).
  Der Orchestrator steht dort mit `AGENTS.md` und `backlog/**`.
- Ab Projektstart hat jede Änderung einen Task; jeder Branch und Worktree
  gehört genau zu einem Task.
- Einen Task zuerst anlegen und die vergebene ID ablesen, dann Branch und
  Worktree benennen. Eine ID wird nie vorhergesagt: Die höchste vorhandene ID
  stammt aus `backlog task list --plain`, in Briefings steht `<id>` als
  Platzhalter.
- Berichte in mehreren Listen tragen eindeutige Präfixe (`F1`, `R3`) statt
  mehrfacher Nummerierung `1.`/`2.`; sonst ist eine Antwort wie „1. ok" nicht
  eindeutig zuzuordnen.
- Die Hierarchie lautet Epic → Story → Task → Subtask. Die zulässigen
  Task-Typen sind **ausschließlich** in
  [docs/task-management.md](docs/task-management.md) Abschnitt 4 deklariert.
  Diese Datei wiederholt sie nicht; eine zweite Liste wäre eine zweite
  Wahrheit.
- SemVer ist verbindlich. Die Versionsquelle ist die erste vorhandene Datei
  aus `pyproject.toml`, `package.json` und `VERSION`, in dieser Reihenfolge.
  In diesem Projekt ist das `package.json`.
- Die Gate-Kette lautet Test → Judge → Devil → Review → Merge. Der
  Validator-Agent führt Testprüfungen aus; der Judge-Agent prüft
  Abnahmekriterien und Nachweise. Devil ist vor der Umsetzung der Agent
  `skeptic`, danach übernimmt `paladin`; ohne `skeptic` übernimmt der
  Orchestrator die Gegenposition. Review führt `paladin` aus. Der
  Orchestrator merged erst nach grünen Gates.
- Werkzeuge wie Language Server werden **projektlokal** installiert.
  Globale Installationen (`npm install -g`, `pip install --user`) sind nicht
  zulässig. Details: [docs/lsp.md](docs/lsp.md).

## 6. Definition of Done

Eine Aufgabe ist erst abgeschlossen, wenn:

- [ ] ein Feature-Branch existiert,
- [ ] die Änderungen mit der Commit-Konvention des Projekts committed sind,
- [ ] alle lokalen Checks und Hooks grün sind,
- [ ] die Dokumentation (README/AGENTS.md) bei Bedarf aktualisiert ist,
- [ ] die Gate-Kette Test → Judge → Devil → Review durchlaufen und im Task
      dokumentiert ist,
- [ ] der Branch über einen Pull Request nach `main` integriert und der PR
      gemergt ist,
- [ ] der lokale `main` mit `origin/main` synchronisiert ist
      (`git pull --ff-only origin main`, Prüfstand `0\t0`),
- [ ] der Feature-Branch und der Worktree aufgeräumt sind.

## 7. Technische Leitplanken

- **Laufzeit:** Node.js auf dem Host, TypeScript mit `strict`. Die
  Versionsannahme steht in `package.json` (`engines`) und wird in
  `docs/adr/` begründet.
- **Vier Deployables:** Frontend (HTTP, statische WebUI, REST, gRPC-Client,
  MQTT-Subscriber), Backend (gRPC-Endpoint, Arithmetik, DB-Write,
  MQTT-Publish), PostgreSQL, Mosquitto. Die WebUI ist kein eigener Dienst.
- **Kein synchroner Ergebnisweg:** Das Ergebnis erreicht den Browser
  ausschließlich über MQTT → Frontend → Polling. Die gRPC-Antwort trägt nie
  das Ergebnis.
- **Betrieb:** Die Applikationsprozesse laufen als Host-Prozesse. PostgreSQL
  und Mosquitto werden über rootless Podman bereitgestellt; die Begründung
  und die Abweichung vom Referenzprojekt stehen in `docs/adr/`.

## Referenzen

- [docs/index.md](docs/index.md) — Dokumentations-Index
- [docs/principles.md](docs/principles.md) — verbindliche Grundprinzipien
- [docs/workflow.md](docs/workflow.md) — Branches, Commits, Worktrees und Workflow
- [docs/quality.md](docs/quality.md) — Hooks und Qualitätssicherung
- [docs/security.md](docs/security.md) — Sicherheitsregeln
- [docs/task-management.md](docs/task-management.md) — Aufgabenverwaltung
- [docs/communication.md](docs/communication.md) — Agent-Bus, Council und Übergabe
- [docs/project-start.md](docs/project-start.md) — Projektstart und Gates
- [docs/testing.md](docs/testing.md) — Teststrategie und Nachweise
- [docs/observability.md](docs/observability.md) — Observability
- [docs/adr/README.md](docs/adr/README.md) — Architekturentscheidungen
- [docs/lsp.md](docs/lsp.md) — Language Server und OpenCode-Konfiguration
- [docs/tools.md](docs/tools.md) — Bezugsquellen und projektlokale Beschaffung

---

*Diese Datei enthält die verbindlichen Regeln; Details leben in den verlinkten
Docs und werden bei Bedarf gepflegt.*
