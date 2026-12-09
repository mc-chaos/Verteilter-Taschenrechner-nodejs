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

## Dokumentationsqualität

- Dokumentation beschreibt bestätigtes Verhalten, nicht eine Absicht.
- Vertragsänderungen werden nicht still vorgenommen.
- Interne Links und Referenzen werden bei Änderungen geprüft.
- Dateien und Nachweise bleiben innerhalb der projektspezifischen
  Schreibhoheit.

## Prüfstatus

Es wird kein erfolgreicher Lint-, Format- oder Testlauf behauptet, solange die
entsprechenden Projektmanifeste und Prüfskripte nicht vorliegen und die
Befehle nicht tatsächlich ausgeführt wurden.
