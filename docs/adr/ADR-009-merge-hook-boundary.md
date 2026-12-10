# ADR-009: Grenze der Merge-Plausibilisierung im Schreibbereich-Hook

## Datum und Autor

- **Datum:** 2026-12-10
- **Autor:** Governance

## Task-ID

`TASK-8`

## Status

`accepted`

## Kontext

Hook `060-role-write-scope` behandelt einen plausibilisierten Merge anders als
einen Einzelrollen-Commit: Jeder gestagte Pfad muss dann einer bekannten Rolle
zugeordnet sein. Die Plausibilisierung verlangt eine von `HEAD` verschiedene
`MERGE_HEAD`-Revision und eine gemeinsame Merge-Basis. Sie schließt einfache
vorgefälschte Merge-Metadaten aus, ist aber keine vollständige Bestätigung
dafür, dass ein Commit ausschließlich durch den normalen Merge-Abschluss
entstanden ist.

Ein echtes `git merge --no-commit` mit anschließendem Nachstagen kann die
Plausibilisierung erfüllen und wird im Merge-Modus geprüft.

## Entscheidung

Die Merge-Plausibilisierung ist eine begrenzte Plausibilitätsprüfung und keine
alleinige Sicherheitsgrenze. Der Hook kontrolliert im Merge-Modus, dass jeder
Pfad mindestens einer Rollen-Schreibhoheit angehört. Das Test-Gate des
Validators und die Host-Berechtigungen bleiben die weiteren
Durchsetzungsebenen; die Host-Berechtigungen bilden die unumgehbare Schranke.

## Konsequenzen

- Positiv: Gewöhnliche Merge-Commits mit Dateien aus mehreren Rollen können
  abgeschlossen werden, ohne Pfade außerhalb des Rollenmodells zu akzeptieren.
- Negativ: Die Plausibilisierung beweist nicht die Herkunft jedes gestagten
  Pfads und darf nicht als vollständiger Schutz vor manipuliertem Merge-Zustand
  beschrieben werden.
- Risiko: Ohne Validator-Test-Gate und Host-Berechtigungen wäre die
  Merge-Prüfung allein keine ausreichende Rollen-Durchsetzung.

## Alternativen

- Merge-Modus vollständig auf jede vorhandene `MERGE_HEAD` anwenden —
  verworfen, weil einfache oder gefälschte Metadaten dann die
  Einzelrollenprüfung umgehen könnten.
- Merge-Modus vollständig entfernen — verworfen, weil legitime Merge-Commits
  Dateien mehrerer Rollen enthalten können.

## Referenzen

- [Hook 060](../../.githooks/hooks/pre-commit/060-role-write-scope)
- [TASK-8](../../backlog/tasks/task-8%20-%20T8-%E2%80%94-Betriebssicherheit-und-Rollen-Hook-nachziehen.md)
- [Projektrichtlinien](../../AGENTS.md)
