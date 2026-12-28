# Projektstart und Gates

[README](../README.md) → [docs/index.md](index.md) → **project-start.md**

Verbindliche Rollen und Definition of Done stehen in
[AGENTS.md](../AGENTS.md).

## Startpunkt

Dieses Projekt ist ab TASK-1 im aufgabenbezogenen Workflow. Jeder Branch und
Worktree gehört zu genau einem Task und folgt dem Muster in
[workflow.md](workflow.md#branch-und-worktree).

## GitHub-Repoeinstellungen

Für `main` ist Branch Protection eingerichtet: Änderungen erfolgen nur per
Pull Request, Force-Pushes und direkte Pushes sind nicht erlaubt, und
„Require conversation resolution before merging“ ist aktiviert. Required
Status Checks werden erst verpflichtend gesetzt, sobald CI-Workflows
existieren (siehe [ADR-019](adr/ADR-019-pr-workflow-und-remote-sync.md)).

Weitere Repository-Einstellungen:

- `delete_branch_on_merge = true` (Branch nach dem Merge löschen).
- Wiki deaktiviert.
- Repository-Beschreibung und Topics gesetzt.

Bei privaten Repositories setzt Branch Protection mindestens GitHub Pro voraus
(alternativ Team oder Enterprise). Code Scanning einschließlich CodeQL und
Secret Scanning sind in öffentlichen Repositories kostenlos; private
Repositories benötigen dafür GitHub Advanced Security. Ohne aktiviertes Code
Scanning schlägt der Upload-Schritt des CodeQL-Workflows fehl.

## Projektstart-Marker

Nachweise für die nicht direkt prüfbaren Startpunkte liegen unter
`docs/projekt-start/`. Der Hook `070-project-start` nutzt die gemeinsame
Prüflogik in `scripts/lib/project-start-checks.sh`; dort ist
`project_start_marker_keys()` die Quelle der Marker-Schlüssel.

| Schlüssel             | Thema             |
| -------------------- | ----------------- |
| `fragen`             | Startklärung      |
| `runtime`            | Runtime           |
| `versionsmanager`    | Versionsmanager   |
| `paketmanager`       | Paketmanager      |
| `testframework`      | Tests             |
| `webui`              | WebUI             |
| `datenbank`          | Datenbank         |
| `schnittstellen`     | Verträge          |
| `deployment`         | Deployment        |
| `namenskonventionen` | Benennung/Sprache |
| `abnahmekriterien`   | Abnahme           |
| `lsp-runtime`        | LSP               |
| `mcp-runtime`        | MCP               |

Für jeden Schlüssel enthält `docs/projekt-start/<key>.ok` Datum, Prüfer und
Beleg. Ist ein Punkt nicht anwendbar, wird stattdessen
`docs/projekt-start/<key>-entfaellt.ok` mit Begründung geführt. Teilweise
belegte Punkte werden im Marker ausdrücklich als solche beschrieben.
Der direkte Check `milestone-m1` ist für dieses Projekt mit
[`milestone-m1-entfaellt.ok`](projekt-start/milestone-m1-entfaellt.ok)
begründet ausgenommen: Die IDs lauten `m-0`, `m-1` und `m-2`; keine davon ist
`M1`. Der Titel des Datensatzes `m-0` enthält allerdings `M1`. Der direkte
Check sucht nach diesem Text, nicht nach der Meilenstein-ID.
`PROJECT_START_CHECK=off` überspringt die gesamte Prüfung des Hooks; die
projektspezifische Ausnahme erfolgt stattdessen über den dokumentierten
Waiver.

## Entscheidungen und Spezifikationsdeltas

Architekturentscheidungen stehen als ADR unter `docs/adr/`. Eine Änderung an
einem Schnittstellenvertrag enthält den wortgleichen vorherigen Text, den
vollständigen neuen Text, die Begründung und die Auswirkungen auf Tests. Eine
stille Vertragsänderung ist unzulässig.

## Gate-Kette

Die Reihenfolge lautet **Test → Judge → Devil → Review → Merge**:

1. Validator führt relevante Tests und Qualitätsprüfungen aus und legt den
    Nachweis im Task ab.
2. Judge prüft Abnahmekriterien und Nachweise.
3. Devil prüft Gegenargumente und Fehlermöglichkeiten.
4. Review prüft Änderung und Sicherheitsaspekte.
5. Nach grünen Gates und abgeschlossenem Review wird der Task-Branch per Pull
    Request nach `origin/main` integriert. Danach wird der lokale Haupt-Checkout
    mit `git pull --ff-only origin main` aktualisiert. Vor dem Start eines
    neuen Meilensteins muss der Sync-Prüfpunkt aus
    [workflow.md](workflow.md#synchronisation-vor-einem-meilenstein) `0\t0`
    ergeben.

Der Orchestrator führt weder Prüfungen aus noch schreibt er außerhalb seiner
festgelegten Hoheit.

## Nachweise und Task-Abschluss

Der Task enthält die Gate-Voten und abgehakte Abnahmekriterien. Längere
Nachweise liegen unter `docs/nachweise/<task-id>.md` und werden aus dem Task
verlinkt. Ein Nachweis nennt Kommando, Exit-Code, Ergebnis und betroffene
Änderung. Nicht ausgeführte Prüfungen werden als nicht ausgeführt markiert.

Vor Merge müssen die Abnahmekriterien nachgewiesen, relevante Tests und
Projektprüfungen bestanden, Reviews abgeschlossen und Dokumentation angepasst
sein. Es werden keine Beispielausgaben als reale Ergebnisse ausgegeben.
