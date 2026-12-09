---
id: TASK-12
title: T12 — WSDL-Ausnahme und MegaLinter-Hook nachziehen
status: In Progress
assignee: []
created_date: '2026-12-09 21:53'
updated_date: '2026-12-09 21:53'
labels: []
milestone: m-0
dependencies: []
type: task
ordinal: 12000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Zwei Befunde aus dem MegaLinter-Lauf zur Pruefung von TASK-4, beide in der Lint-Infrastruktur der Rolle warden.

Punkt 1: Der MegaLinter-Lauf ueber den Worktree von TASK-4 meldet genau einen blockierenden Befund, und zwar an src/backend/wsdl/calculator.wsdl (EditorConfig: falsche Zeilenenden bzw. fehlender abschliessender Zeilenumbruch, Zeilen 36-40 und 63 falsche Einrueckung). Die Vorlage docs/specs/calculator.wsdl ist in .megalinter.yaml per FILTER_REGEX_EXCLUDE ausgenommen; die byte-identische Kopie erbt dieselben Abweichungen, ist aber nicht ausgenommen. Ein Umformatieren der Kopie wuerde Abnahmekriterium #1 von TASK-4 brechen (Byte-Identitaet, geprueft durch tests/unit/backend/wsdl.test.ts). Die Ausnahme wird deshalb auf die Kopie erweitert.

Punkt 2: MegaLinter 10.2.0 liegt unter ~/.local/bin/megalinter, dieses Verzeichnis fehlt aber im PATH der Umgebung, in der Git die Hooks startet. command -v megalinter schlaegt fehl, und .githooks/hooks/pre-commit/010-lint-and-format nimmt den else-Zweig (MegaLinter nicht installiert, Pruefung uebersprungen) und endet mit Exit 0. Der Linter-Schutz war beim Commit des Smith fuer TASK-4 (98733bd) damit nicht wirksam; tsc, ESLint und Prettier wurden vom Validator separat geprueft (gruen). Der Hook soll MegaLinter ueber einen Pfad-Fallback finden oder bei Nichtverfuegbarkeit nicht stillschweigend ueberspringen.

Hinweis: Die Hooks laufen ueber einen relativen Symlink aus dem Haupt-Checkout; eine Aenderung an .githooks/ im Worktree wirkt erst nach dem Merge nach main. Der Filter-Fix wird gebraucht, bevor TASK-4 nach main gemergt werden kann.

Weitere Befunde des Laufs: shellcheck 0, shfmt 0, JS-ESLint 0, TS-ESLint 0 ueber 13 Dateien (inklusive der drei neuen TypeScript-Dateien); JSON-Prettier 1 non-blocking an docs/specs/result.schema.json, vorbestehend aus main und in TASK-11 als bewusst non-blocking dokumentiert.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Die Ausnahme in .megalinter.yaml umfasst src/backend/wsdl/calculator.wsdl; ein MegaLinter-Lauf ueber den Worktree von TASK-4 meldet fuer diese Datei keinen EditorConfig-Befund
- [ ] #2 src/backend/wsdl/calculator.wsdl bleibt byte-identisch mit docs/specs/calculator.wsdl; tests/unit/backend/wsdl.test.ts bleibt gruen
- [ ] #3 .githooks/hooks/pre-commit/010-lint-and-format findet MegaLinter in dieser Umgebung ueber einen Pfad-Fallback oder bricht bei Nichtverfuegbarkeit mit einem Fehler ab, statt stillschweigend zu ueberspringen
- [ ] #4 Die bestehenden Ausnahmen in .megalinter.yaml bleiben unveraendert wirksam
- [ ] #5 Die uebrigen Pruefungen im Hook 010 (ShellCheck, shfmt, ESLint, MarkdownLint) bleiben unveraendert wirksam
<!-- AC:END -->
