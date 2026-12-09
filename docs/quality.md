# Qualität

[README](../README.md) → [docs/index.md](index.md) → **quality.md**

Sprachneutrale Übersicht über Hook-Verträge und Qualitätsprüfungen. Rückverweis:
[AGENTS.md](../AGENTS.md).

## 1. Hooks installieren und ausführen

Hooks liegen unter `.githooks/hooks/{{hook-typ}}/{{laufnummer}}-{{name}}`.
Nach einem frischen
Klon sind sie nicht installiert. Installation ist manuell erforderlich:

```bash
bash .githooks/autohook.sh install
```

`autohook.sh` führt künftig alle Hooks des jeweiligen Typs aus und liefert den
ersten fehlgeschlagenen Exit-Code zurück. Die Hook-Typen lassen sich mit
`AUTOHOOK_HOOKS` konfigurieren; `post-index-change` und
`reference-transaction` werden nicht installiert.

## 2. Prüfungen vor dem Commit

`pre-commit` prüft ausschließlich gestagte Dateien, nicht den gesamten Baum.
Einzige Ausnahme ist MegaLinter, das den gesamten Baum prüft, weil diese
Version keine Dateiliste annehmen kann.

| Hook | Prüfung | Verhalten |
|------|---------|-----------|
| `pre-commit/010` | Python: nur bei vorhandenem `pyproject.toml` und installiertem `ruff` | Fehlt Voraussetzung oder Werkzeug: Hinweis, Exit 0; sonst Ruff-Lint und Formatprüfung |
| `pre-commit/010` | YAML: gestagte `*.yml` und `*.yaml` mit `yamllint` | Fehlt `yamllint`: Hinweis, kein Blocker |
| `pre-commit/010` | JSON: gestagte `*.json` mit `python3 -m json.tool`, ohne `tsconfig*.json` | `*.jsonc` ausgeschlossen; fehlt `python3`: Hinweis, kein Blocker |
| `pre-commit/010` | Markdown: `markdownlint` | Nur Hinweis, kein Blocker |
| `pre-commit/010` | MegaLinter über den gesamten Baum (einzige Ausnahme von der Beschränkung auf gestagte Dateien) | Nur wenn installiert; fehlt es: Hinweis |
| `pre-commit/020-hygiene` | Konfliktmarker, Case-Duplikate gegen den Index und Dateien über 1 MiB, jeweils für gestagte Dateien | Blockiert den Commit |
| `pre-commit/030-secret-scan` | Gestagter Diff | Lokales `gitleaks git --staged`, dann Podman-Image, dann Minimal-Fallback auf dem Diff |
| `pre-commit/040-typos` | Gestagte Textdateien vieler Erweiterungen | Nur Hinweis, kein Blocker |
| `pre-commit/050-markdown-links` | Markdown-Links | Lokal `lychee`, dann Podman-Image, andernfalls klare Meldung „übersprungen“ |

Der Secret-Scan verwendet als gepinnte Container-Version
`ghcr.io/gitleaks/gitleaks:v8.30.1`; die Linkprüfung verwendet
`docker.io/lycheeverse/lychee:0.24.2`. Beide Pins sind bei Bedarf anzupassen.
Im Worktree ist der Podman-Pfad für den Secret-Scan nicht nutzbar; der Hook
meldet dies ausdrücklich, statt stillschweigend Erfolg zu melden.

Ohne `gitleaks` erkennt der Fallback nur bekannte Muster (OpenAI, Stripe,
Slack-Webhooks, JWTs, Datenbank-URLs mit Zugangsdaten und generische
Zuweisungen wie `password=`), aber keine beliebigen Zugangsdaten. `gitleaks`
ist die empfohlene Voraussetzung; ohne das Werkzeug ist der Scan eine
Stichprobe und kein vollständiger Schutz.

## 3. Push- und Commit-Prüfungen

| Hook | Prüfung | Verhalten |
|------|---------|-----------|
| `pre-push/010` | Geschützte Branches und Branch-Bindung an Tasks | Blockiert `main` und den dynamisch ermittelten Default-Branch; `PROTECTED_BRANCHES` ergänzt weitere Branches, `main` bleibt immer geschützt. Mit vorhandenem `backlog/` muss jeder gepushte, nicht geschützte Branch dem Muster `^M[0-9]+(\.[0-9]+)?/task-[0-9]+(\.[0-9]+)?(-[a-z0-9-]+)?$` entsprechen; `BRANCH_PATTERN` ersetzt das Muster (POSIX-ERE), `BRANCH_CHECK=off` deaktiviert die Branch-Prüfung. Ohne `backlog/`: keine Branch-Prüfung |
| `pre-push/020` | Push von Tags gegen die Projektversion | Nur bei tatsächlich gepushten `refs/tags/v*`. Versionsquelle ist die erste vorhandene Datei in dieser Reihenfolge: `pyproject.toml` (`[project].version` mit `python3`/`tomllib`), `package.json` (`.version` mit `jq`), `VERSION` (erste nichtleere Zeile, Leerraum entfernt). Der Tag muss exakt `v` plus Version sein; fehlt die Quelle oder das nötige Werkzeug: Hinweis und Exit 0 |
| `pre-push/030` | `uv lock --check` | Wird ohne `uv.lock` oder `uv` übersprungen |
| `pre-push/040` | Tatsächlich gepushte Refs gegen `origin/<default-branch>` | Fehlt der Remote-Default-Branch oder `cz`/`uvx`: Hinweis und Exit 0 |
| `commit-msg/010` | Conventional-Commit-Format | `conventional-pre-commit`, danach `uvx` mit Version `conventional-pre-commit==4.5.0`, danach eingebaute Bash-Regel; Formatverstöße blockieren auch ohne externe Abhängigkeit |
| `post-merge/010`, `post-checkout/010` | `uv sync --frozen` | No-Op ohne `uv.lock` oder `uv` |

Für den Commit-Nachrichten-Check ist `conventional-pre-commit==4.5.0`
gepinnt und bei Bedarf anzupassen. `commitizen==4.20.1` ist ebenfalls gepinnt.
`typos` wird vom Hook als lokales Werkzeug ohne Versionsbindung aufgerufen;
eine gepinnte Version gibt es dafür nicht.

## 4. Optionale Python- und uv-Prüfungen

Die folgenden Regeln gelten nur, wenn die jeweils genannten Projektdateien
existieren:

- **Python (optional; `pyproject.toml`):** Ruff wird nur ausgeführt, wenn
  zusätzlich `ruff` installiert ist. Ohne Ruff gibt es einen Hinweis und Exit 0.
- **uv (optional; `uv.lock`):** `pre-push/030` prüft das Lockfile mit
  `uv lock --check`; `post-merge` und `post-checkout` führen `uv sync --frozen`
  nur mit vorhandenem `uv.lock` und installiertem `uv` aus.
- Der Tag-Abgleich liest die Version nur bei einem tatsächlichen Tag-Push und
  aus der ersten vorhandenen Quelle (`pyproject.toml`, `package.json`,
  `VERSION`).

## 5. Startprobe

`scripts/doctor.sh` prüft die Hooks einschließlich `core.hooksPath` und
Symlink-Ziel sowie die Ausführbarkeit der Hook-Skripte. `uv`/`python3` werden
geprüft, wenn `pyproject.toml` oder `uv.lock` vorhanden ist; die
Lockfile-Prüfung läuft nur bei vorhandenem `uv.lock`. `skills-lock.json` wird
mit `jq`, ersatzweise mit `python3`, validiert; fehlen beide Werkzeuge, gibt es
eine Warnung. Ein fehlendes `backlog/` wird ebenfalls als Warnung gemeldet.
Zusätzlich prüft die Startprobe die Versionsquelle und – bei vorhandenem
`backlog/` – den aktuellen Branch gegen das Task-Muster (Verstoß: Warnung).
Einträge in `skills-lock.json` mit `skillPathScope: "project"` werden gegen die
tatsächlich vorhandene Datei geprüft; fehlt sie, gibt es eine Warnung mit den
betroffenen Pfaden. Einträge mit `skillPathScope: "upstream"` verweisen auf das
Upstream-Repository und werden nicht geprüft.
Exit 1 wird nur bei echten Fehlern zurückgegeben.

Im Auslieferungszustand der Vorlage sind die Hooks nicht installiert. Die
Startprobe meldet dann fünf fehlende Hooks als Fehler und endet mit Exit 1.
Das ist erwartet und kein Mangel der Vorlage; nach
`bash .githooks/autohook.sh install` läuft sie fehlerfrei.

## 6. Markdown-Einrückung normalisieren

Der `EDITORCONFIG_EDITORCONFIG_CHECKER` weist jede Zeile zurück, deren
führende Leerzeichen kein Vielfaches von `indent_size` sind. Agenten, die
Voten und Nachweise schreiben, rücken Fortsetzungszeilen unter nummerierten
Listen häufig mit drei oder fünf Leerzeichen ein — bei `indent_size = 2` ist
das ein Gate-Befund.

`scripts/normalize-markdown.sh` korrigiert das vor dem Commit:

```bash
scripts/normalize-markdown.sh docs/nachweise/  # ein Verzeichnis
scripts/normalize-markdown.sh                  # alle versionierten Markdown-Dateien
```

Das Skript ändert ausschließlich die Einrückung, lässt Inhalte in
Codeblöcken unangetastet und verändert weder Text noch Struktur.

## 7. Schreibhoheit der Rollen

`.githooks/hooks/pre-commit/060-role-write-scope` setzt die Tabelle aus
[workflow.md](workflow.md) Abschnitt 7 technisch durch. Der Hook liest den
`Role:`-Trailer der Commit-Nachricht und lehnt jeden Commit ab, dessen
gestagte Pfade außerhalb der Schreibhoheit dieser Rolle liegen.

`Role: orchestrator` darf genau eine Datei schreiben: `AGENTS.md`. Ein Commit
mit dieser Rolle, der einen anderen Pfad stagt, wird abgelehnt. Siehe
[AGENTS.md, Abschnitt 0](../AGENTS.md#0-der-orchestrator-macht-nichts-selbst).

Der Hook ersetzt keine Host-Berechtigungen. Die harte Schranke ist `deny` auf
alle Schreibwerkzeuge des Orchestrators im Host, ausgenommen `edit` und
`write` auf `AGENTS.md`, und `deny` auf jede Shell; sie muss in der Umgebung
eingerichtet werden, nicht im Projekt.

## 8. Dokumentation

- Dokumentation im selben Task aktualisieren, vor dem Merge.
- Veraltete oder falsche Dokumentation löschen, nicht kommentieren.
- Dokumentation beschreibt den bestätigten Ist-Zustand, nicht eine Absicht.
- Ein Thema pro Datei; sprechende Dateinamen.
- Kommentare erklären das Warum, nicht das Was.

## 7. Weiterführende Dokumente

- [Testkonzept](testing.md)
- [Observability-Konzept](observability.md)
- [Testautomatisierung mit Robot Framework](robotframework-atdd.md) — optionales
  ATDD-Beispiel unter `examples/atdd-pricing/` mit eigener `pyproject.toml`
  und `uv.lock`; die Wurzel-`pyproject.toml` bekommt dafür keine
  Robot-Abhängigkeit.
