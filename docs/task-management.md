# Task-Management

[README](../README.md) → [docs/index.md](index.md) → **task-management.md**

Das Projekt verwaltet Aufgaben mit backlog.md. Jeder Branch und Worktree
gehört ab Projektstart zu genau einem Task. Backlog-Task-Dateien werden im
Haupt-Checkout gepflegt und nie in einem Worktree angelegt oder committet;
Worktrees dienen der Arbeit am Code, nicht der Verwaltung des Backlogs.

## 1. Werkzeug

Aufgaben werden mit backlog.md verwaltet. Tasks liegen unter
`backlog/tasks/`. Der Wrapper `scripts/backlog.sh` führt die CLI immer im
Haupt-Checkout aus und reicht die Argumente weiter. Arbeitsabläufe stehen im
[Workflow](workflow.md).

## 2. Definition of Ready

Ein Task ist startbar, wenn:

1. das Ergebnis eindeutig beschrieben ist,
2. jedes Abnahmekriterium einzeln prüfbar ist,
3. genau eine ausführende Rolle zuständig ist,
4. Schreibbereich und betroffene Quellen bekannt sind,
5. Testart und Nachweis benannt sind,
6. Abhängigkeiten abgeschlossen oder ausdrücklich als Voraussetzung markiert
    sind,
7. keine offene Entscheidung eine sichere Bearbeitung verhindert.

Tasks, die mehrere Rollenbereiche umfassen, werden aufgeteilt.

## 3. Task-Inhalt

Ein Task enthält Kontext, Ergebnis, Abnahmekriterien, Referenzen, Schreibbereich,
Testart und Nachweis. Felder werden nur ausgefüllt, wenn die Information
bestätigt ist. Nicht belegte Details werden als offen markiert und nicht
erfunden.

## 4. Task-Typen und Hierarchie

Fachliche Ebenen: **Epic → Story → Task → Subtask**. Epics, Stories und
Entscheidungen werden im Titel kenntlich gemacht. Das Backlog-CLI akzeptiert
die Typen `bug`, `feature`, `enhancement`, `task`, `chore`, `docs` und
`spike`. Diese Liste ist die einzige Deklaration der zulässigen Task-Typen.

| Ebene | Titelpräfix | CLI-Typ |
|---|---|---|
| Epic | `[epic]` | `task` |
| Story | `[story]` | `task` |
| Entscheidung | `[decision]` | `task` |
| Task oder Subtask | keines | einer der oben genannten Typen |

Die Hierarchie wird über die Parent-Beziehung des Backlogs abgebildet.

Ein Entscheidungstask verlinkt den zugehörigen ADR oder PDR über das
Dokumentationsfeld. Der Record nennt die auslösende Task-ID zurück.

## 5. Nachweise und Abschluss

Gate-Voten und abgehakte Abnahmekriterien werden im Backlog-Task festgehalten.
Lange, dauerhafte Nachweise liegen unter `docs/nachweise/<task-id>.md` und sind
im Task verlinkt. Nachweise nennen ausgeführte Befehle und tatsächliche
Ergebnisse. Der Orchestrator darf das Backlog pflegen und den Task-Status
setzen; die Lane, die die Arbeit beendet, dokumentiert weiterhin ihren
Abschluss.

Details zu Gates stehen in [project-start.md](project-start.md); Tasks folgen
dem [Workflow](workflow.md).
