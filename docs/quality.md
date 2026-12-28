# Qualität

[README](../README.md) → [docs/index.md](index.md) → **quality.md**

## Qualitätswerkzeuge

Die Projektkonfiguration enthält TypeScript mit `strict`; im Restart-v2-Stand
gibt es keinen Anwendungscode. ESLint, Prettier und Vitest bleiben als
projektlokale Werkzeuge für den verbliebenen Test- und Prozessbestand
vorhanden. Globale Installationen sind nicht zulässig.

Für YAML stellt `.yamllint` die Projektregeln bereit. Der Pre-Commit-Hook
prüft außerdem gestagte Dateien mit den jeweils verfügbaren Werkzeugen. Ein
fehlendes optionales Werkzeug wird mit Hinweis übersprungen; ein echter
Befund blockiert den Commit.

## Git-Hooks

Die Hooks liegen unter `.githooks/hooks/<hook-typ>/` und werden über
`.githooks/autohook.sh` installiert. Der Installer verwendet eine feste
Aufrufliste einschließlich `pre-merge-commit`; `scripts/doctor.sh` warnt,
wenn erwartete Hooks fehlen oder nicht auf den Dispatcher verweisen.

### Commit-Nachricht

- `commit-msg/010-conventional-commits` prüft das Commit-Format lokal, ohne
  Netzwerkzugriff beim Commit. Wenn `backlog/` vorhanden ist, verlangt der
  Hook einen `Task: <id>`-Trailer; `Role: backlog` ist ausgenommen.
  Merge-Commits und Reverts sind erlaubt.

### Pre-Commit

- `pre-commit/010-lint-and-format` prüft gestagte Dateien mit verfügbaren
  Lint- und Formatwerkzeugen, darunter ESLint, Prettier, TypeScript,
  yamllint, markdownlint und MegaLinter.
- `pre-commit/020-hygiene` prüft Konfliktmarker, Case-Kollisionen und
  gestagte Dateien über 1 MiB. Benötigt Bash 4.4 oder neuer.
- `pre-commit/030-secret-scan` nutzt nach Verfügbarkeit Gitleaks lokal oder
  per Podman, andernfalls einen begrenzten Muster-Fallback.
- `pre-commit/040-typos` prüft gestagte Textdateien; Funde sind Hinweise und
  blockieren den Commit nicht.
- `pre-commit/050-markdown-links` prüft gestagte Markdown-Dateien offline,
  wenn lychee verfügbar ist. Inhalte unter `.agents/` sind ausgeschlossen.
- `pre-commit/060-role-write-scope` erzwingt Schreibbereiche anhand von
  `ROLE`; Merge-Commits werden gegen die vereinigten Rollenbereiche geprüft.
- `pre-commit/070-project-start` prüft direkte Projektstart-Voraussetzungen
  und Marker unter `docs/projekt-start/`.
  `PROJECT_START_CHECK=off` überspringt diese Prüfung.
- `pre-commit/080-backlog-worktree` verhindert Änderungen unter `backlog/`
  aus einem verknüpften Worktree.
- `pre-commit/090-prevent-main-commit` verhindert direkte Commits auf `main`;
  Merge-Commits aus `git merge` bleiben erlaubt. Die Nummer 090 folgt auf die
  neu belegten Hooks für Projektstart und Backlog-Worktree.

### Pre-Push

- `pre-push/010-prevent-main-push` schützt `main` und den ermittelten
  Remote-Standardbranch vor direkten Pushes und prüft das Branchmuster.
- `pre-push/020-tag-version-consistency` prüft die Versionskonsistenz für
  gepushte Versions-Tags.
- `pre-push/030-npm-lock-check` prüft mit
  `npm ci --dry-run --ignore-scripts`, ob das Lockfile zum Manifest passt.
- `pre-push/040-conventional-commits-range` prüft die tatsächlich gepushten
  Commit-Bereiche gegen den Remote-Standardbranch.

### Nach Checkout und Merge

- `post-checkout/010-npm-ci` und `post-merge/010-npm-ci` versuchen,
  Abhängigkeiten nach Checkout beziehungsweise Merge zu synchronisieren,
  sofern Manifest und npm vorhanden sind.

Der Projektstart-Hook nutzt
[`scripts/lib/project-start-checks.sh`](../scripts/lib/project-start-checks.sh).
Eine begründete projektspezifische Ausnahme steht zum Beispiel in
[`milestone-m1-entfaellt.ok`](projekt-start/milestone-m1-entfaellt.ok).

## Skripte und automatisierte Prüfungen

- `scripts/check-docs.sh` prüft Index-Verlinkung, relative Markdown-Links und
  – sofern Python verfügbar ist – Überschriftenanker. `--strict` macht
  Befunde zum Fehler.
- `scripts/backlog-hygiene.sh` prüft unter anderem veraltete offene Tasks,
  Pull-Request-Zuordnungen und Meilenstein-Konsistenz. `--strict` macht
  Warnungen zum Fehler.
- `scripts/skills-review-check.sh` vergleicht `skills-lock.json` mit dem
  Review-Register `docs/skills-review.md`; `--strict` macht Warnungen zum
  Fehler.
- `scripts/doctor.sh` prüft Betriebs- und Hook-Zustand und führt die drei
  obigen Skripte als beratende Prüfungen aus.
- `.github/workflows/codeql.yml` führt CodeQL für JavaScript/TypeScript aus.
  `.github/workflows/dependency-review.yml` blockiert Pull Requests bei
  Abhängigkeiten mit Schweregrad `high` oder höher. `.github/dependabot.yml`
  sieht wöchentliche Updates für npm und GitHub Actions vor.
- `.cursorrules` verweist auf die verbindlichen Projektregeln in `AGENTS.md`.
  Die Richtlinie für Sicherheitsmeldungen steht in
  [`SECURITY.md`](../SECURITY.md).

## Testbefehle für Hooks und Prüfskripte

Die Bash-Tests für die ergänzten Rollen-, Backlog-, Commit-Trailer-,
Skript- und Installer-Prüfungen liegen hier:

```bash
TMPDIR="$PWD/tmp" bats \
  tests/hooks/060-role-write-scope.bats \
  tests/hooks/080-backlog-worktree.bats \
  tests/hooks/090-prevent-main-commit.bats \
  tests/hooks/commit-msg-task-trailer.bats \
  tests/scripts/backlog-hygiene.bats \
  tests/scripts/check-docs.bats \
  tests/scripts/skills-review-check.bats \
  tests/unit/autohook.bats
```

Die bestehenden Projektprüfungen werden über die in `package.json` definierten
Skripte ausgeführt. Ein Prüfergebnis wird nur mit dem zugehörigen Laufnachweis
behauptet.

## Dokumentationsqualität

- Dokumentation beschreibt bestätigtes Verhalten, nicht eine Absicht.
- Vertragsänderungen werden nicht still vorgenommen.
- Interne Links und Referenzen werden bei Änderungen geprüft.
- Dateien und Nachweise bleiben innerhalb der projektspezifischen
  Schreibhoheit.

## Prüfstatus

Die Projektmanifeste legen `npm test`, `npm run lint`, `npm run typecheck` und
`npm run format:check` fest. Ein Build-Skript ist im aktuellen Manifest nicht
vorhanden. Der Node-24-Testlauf ist in
[ADR-001](adr/ADR-001-node22-host.md) dokumentiert.
