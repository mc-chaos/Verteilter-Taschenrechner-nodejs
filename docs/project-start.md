# Projektstart und Gates

[README](../README.md) → [docs/index.md](index.md) → **project-start.md**

Verbindliche Rollen und Definition of Done stehen in
[AGENTS.md](../AGENTS.md).

## Startpunkt

Dieses Projekt ist ab TASK-1 im aufgabenbezogenen Workflow. Jeder Branch und
Worktree gehört zu genau einem Task und folgt dem Muster in
[workflow.md](workflow.md#branch-und-worktree).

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
