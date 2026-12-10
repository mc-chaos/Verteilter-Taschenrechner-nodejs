# ADR-008: Rollenquelle des Schreibbereich-Hooks

## Datum und Autor

- **Datum:** 2026-12-10
- **Autor:** Governance

## Task-ID

`TASK-8`

## Status

`accepted`

## Kontext

Der Pre-Commit-Hook `060-role-write-scope` muss die Rolle des Commits kennen,
um gestagte Pfade gegen die Schreibbereiche zu prüfen. Der Hook läuft vor dem
Schreiben der aktuellen Commit-Nachricht. Zu diesem Zeitpunkt enthält
`COMMIT_EDITMSG` oder der letzte Commit-Verlauf daher nicht zuverlässig den
aktuellen Rollen-Trailer; insbesondere kann dort die Vorgänger-Nachricht
stehen.

## Entscheidung

Der Hook liest die Rolle ausschließlich aus der Umgebungsvariable `ROLE`.
Fehlt sie nach Projektbeginn, wird ein Commit mit gestagten Dateien abgelehnt.
Der `Role:`-Trailer bleibt eine Dokumentation der Commit-Rolle, ist aber keine
Quelle für die Durchsetzung.

## Konsequenzen

- Positiv: Die Durchsetzung verwendet eine explizite Rollenquelle, die vor
  Beginn des Hooks verfügbar ist.
- Negativ: Der Commit-Aufruf muss `ROLE` korrekt setzen; der Trailer allein
  genügt nicht.
- Risiko: Eine fehlende oder falsche Umgebungsvariable führt zu einer
  Ablehnung oder zu einer falschen Rollenprüfung.

## Alternativen

- Rolle aus `COMMIT_EDITMSG` lesen — verworfen, weil die Datei beim
  Pre-Commit-Zeitpunkt die Vorgänger-Nachricht enthalten kann.
- Rolle aus dem letzten Commit lesen — verworfen, weil auch dieser den
  aktuellen Commit nicht beschreibt.

## Referenzen

- [Hook 060](../../.githooks/hooks/pre-commit/060-role-write-scope)
- [TASK-8](../../backlog/tasks/task-8%20-%20T8-%E2%80%94-Betriebssicherheit-und-Rollen-Hook-nachziehen.md)
- [Projektrichtlinien](../../AGENTS.md)
