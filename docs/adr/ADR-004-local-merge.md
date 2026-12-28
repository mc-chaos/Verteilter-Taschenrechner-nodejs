# ADR-004: Lokale Merge-Integration ohne Git-Remote

## Datum und Autor

- **Datum:** 2026-12-09
- **Autor:** Governance

## Task-ID

`TASK-1`

## Status

`superseded` durch [ADR-019](ADR-019-pr-workflow-und-remote-sync.md). Der
folgende Text bleibt als historischer Stand erhalten.

## Kontext

Das Repository hat kein Git-Remote. Ein Pull Request kann daher nicht erstellt
oder als Integrationsweg verwendet werden. Die Änderungen werden lokal in
Task-Branches und Worktrees erarbeitet.

## Entscheidung

Nach den vorgesehenen Prüfungen werden Task-Branches lokal mit
`git merge --no-ff` integriert. Ein Pull Request entfällt. Review- und
Gate-Nachweise bleiben verpflichtend und werden im Backlog-Task dokumentiert.

## Konsequenzen

- Positiv: Integration bleibt möglich, ohne ein Remote oder eine Hosting-
  Plattform einzurichten.
- Negativ: Plattformseitige PR-Prüfungen und Merge-Metadaten stehen nicht zur
  Verfügung; Prüfungen müssen lokal nachvollziehbar sein.
- Risiken: Ein lokaler Merge erfolgt nur nach bestandenen Gates; fehlende
  Remote-Reviews dürfen nicht als Begründung dienen, Review auszulassen.

## Alternativen

- Remote einrichten und Pull Requests verwenden — verworfen, weil das
  Repository ausdrücklich ohne Remote geführt wird.
- Änderungen direkt auf `main` übernehmen — verworfen, weil die
  Branch- und Worktree-Regeln Änderungen aufgabenbezogen isolieren.

## Referenzen

- [AGENTS.md, Branch-Regeln](../../AGENTS.md#1-goldene-regel-änderungen-nur-über-feature-branch-im-worktree)
- [Workflow](../workflow.md)
