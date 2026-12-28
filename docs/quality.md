# Qualität

[README](../README.md) → [docs/index.md](index.md) → **quality.md**

## Qualitätswerkzeuge

Der Anwendungscode verwendet TypeScript mit `strict`. ESLint prüft den Code,
Prettier formatiert ihn und Vitest führt die Tests aus. Werkzeuge werden
projektlokal über npm verwaltet; globale Installationen sind nicht zulässig.
Konkrete Befehle werden durch die npm-Skripte festgelegt.

## Git-Hooks

Hooks liegen unter `.githooks/hooks/<hook-typ>/`. Die Dateien unter
`.githooks/` steuern Hook-Verhalten und werden von der zuständigen
Betriebsrolle gepflegt. Vor einem Commit sind gestagte Änderungen und
Rollen-Schreibrechte zu prüfen. Ein Hook darf nicht umgangen werden, um
Prüfungen zu umgehen.

Der pre-commit-Hook
`.githooks/hooks/pre-commit/070-prevent-main-commit` verhindert direkte
Commits auf `main`; Merge-Commits aus `git merge` bleiben erlaubt. Der
pre-push-Hook `.githooks/hooks/pre-push/010-prevent-main-push` verhindert
direkte Pushes auf `main`. Die zugehörigen bats-Tests liegen unter
`tests/hooks/` und können mit folgendem Befehl ausgeführt werden:

```bash
TMPDIR="$PWD/tmp" bats tests/hooks/070-prevent-main-commit.bats
```

Bricht ein Commit-Hook wegen eines MegaLinter-Cache-Fehlers ab, wird der
Commit genau einmal unverändert wiederholt. Scheitert er erneut, ist es ein
echter Befund: Er wird gemeldet und nicht umgangen (kein `--no-verify`).

## Dokumentationsqualität

- Dokumentation beschreibt bestätigtes Verhalten, nicht eine Absicht.
- Vertragsänderungen werden nicht still vorgenommen.
- Interne Links und Referenzen werden bei Änderungen geprüft.
- Dateien und Nachweise bleiben innerhalb der projektspezifischen
  Schreibhoheit.

## Prüfstatus

Die Projektmanifeste und Skripte legen `npm test`, `npm run lint`,
`npm run typecheck`, `npm run build` und `npm run format:check` fest. Ein
Prüfergebnis wird nur mit dem dazugehörigen Laufnachweis behauptet. Der
Node-24-Testlauf ist in [ADR-001](adr/ADR-001-node22-host.md) dokumentiert.
