# AGENTS.md — Projektrichtlinien für {{projekt-name}}

> **Ausfüllhinweis (nach dem Ausfüllen löschen):** Ersetze alle Platzhalter
> in doppelten geschweiften Klammern (`{{…}}`). Lösche die Abschnitte, die
> als optional markiert sind und die dieses Projekt nicht braucht. Entferne
> danach diesen Hinweis.

Diese Datei ergänzt globale Agenten-Anweisungen. Sie gilt für **alle Agenten**
und Mitwirkende in diesem Repository. Einstieg für Menschen:
[README.md](README.md).

`AGENTS.md` ist die **Single Source of Truth** für Projektrichtlinien.
`CLAUDE.md` ist nur der schlanke Einstieg für Claude und dupliziert diese
Regeln nicht.

## 0. Der Orchestrator macht nichts selbst

**Diese Regel steht vor allen anderen. Sie hat Vorrang.**

Der Orchestrator — auch Projekt-Leiter genannt — schreibt **ausschließlich
`AGENTS.md`**. Keine Quelldatei, keinen Test, kein Dokument, keine
Konfiguration, keinen Hook, keinen Task-Inhalt, kein Votum.

Für jede andere Änderung gibt es einen Subagenten. Der Orchestrator
verteilt, routet, prüft den Status und integriert. Er implementiert nicht,
er korrigiert nicht, er formuliert nicht aus.

Warum `AGENTS.md`: Die Regeldatei muss beim Projekt-Leiter liegen, sonst
kann eine fehlerhafte Regel nie korrigiert werden. Der Preis ist bewusst —
wer `AGENTS.md` schreiben darf, kann die Regeln ändern. Alle anderen Pfade
bleiben gesperrt, und der Hook prüft zusätzlich den `Role:`-Trailer.

### Was der Orchestrator darf

| Tätigkeit | Werkzeug |
| --- | --- |
| Quellen lesen | `read`, `grep`, `glob`, `list` |
| Aufgaben verteilen | `subagent` mit frischem Agenten je Task |
| Befunde zurückgeben | `subagent` mit `sessionID` an **dieselbe** Rolle |
| `AGENTS.md` pflegen | `edit`, `write` |
| Den Menschen fragen | — |

Das ist die vollständige Liste.

### Der Orchestrator führt keine Befehle aus

Der Orchestrator hat **keine Shell**. Er führt weder `git` noch `backlog`
noch ein Prüfwerkzeug selbst aus. Jede Befehlsausführung geht an
`fast-generic`, der `bash` hat, aber kein `edit` und kein `write` — er kann
also Befehle ausführen, aber keine Datei schreiben.

| Tätigkeit | Wer |
| --- | --- |
| Status abfragen (`backlog task list --plain`) | `fast-generic` |
| Branches und Worktrees anlegen und abräumen | `fast-generic` |
| Mergen nach grünen Gates | `fast-generic` |
| Prüfläufe (`cargo test`, `bats`, Linter) | `fast-generic`, `validator` |
| Datei schreiben | die zuständige Rolle, nie der Orchestrator |

Der Orchestrator ist auf die Rückmeldung angewiesen. Er fragt nicht selbst
nach, sondern beauftragt `fast-generic` mit einer Statusabfrage und liest
deren Antwort. Das ist kein Mangel, sondern die Rolle: Der Orchestrator
verteilt und routet, die Ausführung ist eine eigene Rolle.

**Warum nicht die Shell freigeben:** Eine pauschale Freigabe würde dem
Orchestrator erlauben, mit `echo > datei` oder `sed -i` Dateien zu
schreiben und die `edit`/`write`-Schranke zu umgehen. Die Schranke ist nur
dicht, wenn der Orchestrator gar keine Shell hat.

### Der Orchestrator verwaltet keine Worktrees

Der Orchestrator darf genau eine Datei ändern: `AGENTS.md`. Dafür braucht er
keinen eigenen Worktree, und er legt auch keinen an — er kann es nicht.

Die Reihenfolge für eine Änderung an `AGENTS.md` ist:

1. `fast-generic` legt einen Worktree mit Branch an.
2. Der Orchestrator schreibt `AGENTS.md` **in diesem Worktree**.
3. `fast-generic` prüft den Diff, committet und mergt mit `--no-ff`.

Der Orchestrator fasst dabei kein Git an. Für jede andere Datei gilt
unverändert: Worktree und Branch gehören zur Rolle, die die Datei schreibt.


### Die Rollen

| Rolle | Schreibrecht | Agent |
| --- | --- | --- |
| `orchestrator` | `AGENTS.md` | `orchestrator` |
| `governance` | `docs/`, `README.md`, `CHANGELOG.md`, `.agents/` | `chronicler`, `documenter` |
| `smith` | `src/`, `crates/`, `services/{backend,frontend,webui}/`, Manifeste | `smith` |
| `prover` | `tests/` | `prover` |
| `warden` | `podman-compose.yml`, `config/`, `services/{db,otel}/`, `scripts/`, `.githooks/`, `.tools/`, `opencode.jsonc` | `warden` |
| `backlog` | `backlog/` | `fast-generic` |

Details: [docs/workflow.md](docs/workflow.md) Abschnitt 7.

### Was der Orchestrator nicht darf

- Eine Datei schreiben, ändern oder löschen — ausgenommen `AGENTS.md`. Für
  jede andere Datei gilt: auch nicht „nur eine Zeile", „nur zur Korrektur"
  oder „nur damit der Gate grün wird".
- Einen Befund selbst beheben. Ein Befund geht als Nachricht an die Lane
  zurück, die die Datei geschrieben hat. Diese Lane hat den Kontext und
  behebt ihn selbst.
- Eine Einrückung, eine Formatierung oder einen Kommentar selbst korrigieren.
- Ein Votum, einen Nachweis oder eine Übergabe schreiben oder transkribieren.
- Einen Task-Inhalt lesen, um ihn zu verstehen. Er liest
  `backlog task list --plain` und routet. Die Task-Datei ist die Sache der
  Lane.
- Den Status eines Tasks setzen. Das tut die Lane, die die Arbeit beendet
  hat.

### Warum das keine Empfehlung ist

Eine Regel, die nur in einer Markdown-Datei steht, wird nicht eingehalten.
Deshalb wird sie an drei Stellen erzwungen:

1. **Hook:** `.githooks/hooks/pre-commit/060-role-write-scope` liest den
    `Role:`-Trailer der Commit-Nachricht und lehnt jeden Commit ab, dessen
    Pfade außerhalb der Schreibhoheit dieser Rolle liegen. Für
    `Role: orchestrator` ist genau eine Datei erlaubt: `AGENTS.md`.
2. **Test-Gate:** Der Validator prüft, dass kein Commit eine Datei ändert,
    deren Rolle nicht die des Committers ist.
3. **Host-Berechtigungen:** Der Orchestrator bekommt im Host `deny` auf
    alle Schreibwerkzeuge außer `edit` und `write` auf `AGENTS.md`, und
    `deny` auf jede Shell. Das ist die einzige nicht umgehbare Schranke und
    muss in der Umgebung eingerichtet werden, nicht im Projekt.

### Projekt-Übergabe bei Kontextverlust

Der Orchestrator ist die einzige Instanz, die den Projektzustand zusammenhaelt.
Geht sein Kontext zur Neige, ist das ein Projektrisiko und kein persoenliches
Problem: Die Arbeit steht still, und der Zustand ist nur noch im Chat.

Verbindlich:

- Der Orchestrator schaetzt seinen Kontextverbrauch mit. Er arbeitet nicht
  weiter, wenn er die Grenze erreicht, sondern schreibt die Uebergabe.
- Die Uebergabe ist eine Datei `docs/uebergabe.md` im Projekt, kein Chat-Text.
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

Der Orchestrator liest davon nichts. Er fragt den Status ab und routet.

## Rules for This Agent

- Verbindliche Grundprinzipien: [docs/principles.md](docs/principles.md).
- Nach jedem Feature `CHANGELOG.md` aktualisieren (Keep a Changelog).
- Bei inhaltlichem Problem (z. B. falsches Schema, veraltetes Format): **sofort
  und vor dem PR** melden — nie erst nach dem Merge.
- {{weitere Grundsätze, die für dieses Projekt gelten}}

## 1. Goldene Regel: Änderungen nur über Feature-Branch und Pull Request

- **Direkte Pushes auf `main` sind nicht erlaubt.**
- Jede Arbeit — auch die kleinste — in einem eigenen **Feature-Branch**.
- Der Weg nach `main` führt **ausschließlich** über einen **Pull Request (PR)**.
- Entwicklung findet in einem **Git-Worktree** statt; der Haupt-Checkout bleibt
  auf `main`. Worktrees liegen unter `worktrees/` (gitignored).

```bash
git worktree add worktrees/{{branch-name}} -b {{branch-name}}
```

Details: [docs/workflow.md](docs/workflow.md).

## 2. Sicherheit

- **Keine Secrets** (Passwörter, Tokens, API-Keys, IP-Adressen) im Repository.
- Keine destruktiven Befehle ohne ausdrückliche Rückfrage.

Details: [docs/security.md](docs/security.md).

## 3. Ablage von Agents und Agent Skills

- Agents und Agent Skills **ausschließlich** im Projektverzeichnis `.agents/`
  ablegen (z. B. `.agents/skills/{{skill-name}}/`).
- **Keine LLM-spezifischen Verzeichnisse** wie `.claude/`, `.cursor/`,
  `.github/copilot/` o. Ä. versionieren.
- Lokale LLM-Konfiguration (`.claude/`, `.opencode/`) ist **nicht portabel**:
  Sie steht in `.gitignore` und bleibt auf dem jeweiligen Rechner.
- **Ausnahmen in `.opencode/`:** `plugins/` und `commands/` sind portabel und
  werden versioniert. Konfiguration, Caches und Backups bleiben ignoriert.
- **Dritte Ausnahme:** `.opencode/omoslim-free-model-config/` wird ebenfalls
  versioniert. Der Skill pflegt das Free-Preset von oh-my-opencode-slim und
  ist nur für Projekte sinnvoll, die dieses Setup betreiben. Er ist bewusst
  freigegeben, damit ein Projekt ihn mitliefern kann; ein Projekt ohne dieses
  Setup entfernt ihn. Die mitgelieferte Kopie liegt unter
  `.agents/skills/omoslim-free-model-config/`; der Pfad unter `.opencode/` ist
  für Projekte reserviert, die den Skill dort installieren.
- Versioniert werden nur portable Dateien: `AGENTS.md`, der schlanke
  Claude-Einstieg `CLAUDE.md`, `.agents/` sowie `.opencode/plugins/`,
  `.opencode/commands/` und `.opencode/omoslim-free-model-config/`.
- **Für neue Projekte:** `.claude/` und `.opencode/` von Anfang an in die
  `.gitignore` aufnehmen. Für `.opencode/` das Inhaltsmuster `.opencode/*`
  verwenden, damit die Ausnahmen greifen: Ein ignoriertes Verzeichnis
  betritt Git nicht, Negationen darin wären wirkungslos.
- Die OpenCode-Konfiguration des Projekts liegt in `opencode.jsonc` im
  Wurzelverzeichnis und wird versioniert. Sie enthält keine Zugangsdaten.
  Details: [docs/lsp.md](docs/lsp.md).
- Unvermeidbare Ausnahmen im Pull Request begründen.

## 4. Sprache und Dokumentation

- **Sprache:** Deutsch (Antworten, Erklärungen, Dokumentation). Commit-Texte
  dürfen Englisch sein, aber konsistent.
- `README.md` bei relevanten Code- oder Konfigurationsänderungen aktualisieren.
- Doku als kurze, fokussierte Markdown-Dateien (ein Thema pro Datei).

## 5. Qualität und Task-Management

- Kein Commit mit roten Checks; kein Merge ohne grüne Checks.
- Qualität und Werkzeuge: [docs/quality.md](docs/quality.md).
- Aufgabenverwaltung: [docs/task-management.md](docs/task-management.md).
- Schreibhoheit der Rollen: [docs/workflow.md](docs/workflow.md)
  Abschnitt 7. Der Orchestrator steht dort mit genau einem Pfad:
  `AGENTS.md`.
- Ab Projektstart hat jede Änderung einen Task; jeder Branch und Worktree
  gehört genau zu einem Task. Solange `backlog/` nicht existiert, gilt die
  Pre-Projekt-Ausnahme ohne Task-ID.
- Die Hierarchie lautet Epic → Story → Task → Subtask. Die zulässigen
  Task-Typen sind **ausschließlich** in
  [docs/task-management.md](docs/task-management.md) Abschnitt 4 deklariert.
  Diese Datei wiederholt sie nicht; eine zweite Liste wäre eine zweite
  Wahrheit.
- SemVer ist für jedes Projekt verbindlich. Die Versionsquelle ist die erste
  vorhandene Datei aus `pyproject.toml`, `package.json` und `VERSION`, in
  dieser Reihenfolge.
- Die Gate-Kette lautet Test → Judge → Devil → Review → Merge. Der
  Validator-Agent führt Testprüfungen aus; der Judge-Skill prüft
  Abnahmekriterien und Nachweise. Devil ist vor der Umsetzung der Agent
  `skeptic` (falls verfügbar), danach übernimmt `paladin`; ohne `skeptic`
  übernimmt der Orchestrator die Gegenposition. Review führt `paladin` mit
  der Review-Methode aus. Der Orchestrator merged erst nach grünen Gates.
- **Der Orchestrator ändert genau eine Datei: `AGENTS.md`.** Für jeden
  anderen Pfad im Repository hat er kein Schreibrecht. Details:
  [Abschnitt 0](#0-der-orchestrator-macht-nichts-selbst) und
  [docs/project-start.md](docs/project-start.md).
- Werkzeuge wie Language Server werden **projektlokal** installiert. Globale
  Installationen (`npm install -g`, `pip install --user`, `go install` in ein
  globales Verzeichnis) sind nicht zulässig. Details: [docs/lsp.md](docs/lsp.md).

## 6. Definition of Done

Eine Aufgabe ist erst abgeschlossen, wenn:

- [ ] ein Feature-Branch existiert,
- [ ] die Änderungen mit der Commit-Konvention des Projekts committed sind,
- [ ] alle lokalen Checks und Hooks grün sind,
- [ ] die Dokumentation (README/AGENTS.md) bei Bedarf aktualisiert ist,
- [ ] ein Pull Request gegen `main` geöffnet ist,
- [ ] der PR gemerged ist,
- [ ] der Feature-Branch (lokal und remote) aufgeräumt ist.

## Referenzen

- [docs/index.md](docs/index.md) — Dokumentations-Index
- [docs/principles.md](docs/principles.md) — verbindliche Grundprinzipien
- [docs/workflow.md](docs/workflow.md) — Branches, Commits, Worktrees und Workflow
- [docs/quality.md](docs/quality.md) — Hooks und Qualitätssicherung
- [docs/security.md](docs/security.md) — Sicherheitsregeln
- [docs/task-management.md](docs/task-management.md) — Aufgabenverwaltung
- [docs/project-start.md](docs/project-start.md) — Projektstart und Gates
- [docs/testing.md](docs/testing.md) — Teststrategie und Nachweise
- [docs/observability.md](docs/observability.md) — Observability
- [docs/pdr/README.md](docs/pdr/README.md) — Product Decision Records
- [docs/lsp.md](docs/lsp.md) — Language Server und OpenCode-Konfiguration
- [docs/tools.md](docs/tools.md) — Bezugsquellen und projektlokale Beschaffung

---

*Diese Datei enthält die verbindlichen Regeln; Details leben in den verlinkten
Docs und werden bei Bedarf gepflegt.*
