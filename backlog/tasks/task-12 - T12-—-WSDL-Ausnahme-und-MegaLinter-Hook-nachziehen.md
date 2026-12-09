---
id: TASK-12
title: T12 — WSDL-Ausnahme und MegaLinter-Hook nachziehen
status: In Progress
assignee: []
created_date: '2026-12-09 21:53'
updated_date: '2026-12-09 22:14'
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

## Comments

<!-- COMMENTS:BEGIN -->
author: judge
created: 2026-12-09 22:14
---
Judge-Votum TASK-12 (Gate: Judge, Revision 1a736df, Basis 77dca99 = main)

Urteil je Abnahmekriterium:

AC #1 - ERFUELLT.
Nachweis: .megalinter.yaml Zeile 74 enthaelt neu "| src/backend/wsdl/calculator\.wsdl" (git show 1a736df). Eigenstaendige Regex-Gegenprobe (Python, re.VERBOSE entsprechend (?x)): Treffer 5/5 inkl. src/backend/wsdl/calculator.wsdl, Nichttreffer 10/10. Praemisse verifiziert: die Kopie hat tatsaechlich einen EditorConfig-Verstoss (fehlender finaler Zeilenumbruch, letztes Byte 0x3e statt 0x0a; .editorconfig verlangt insert_final_newline=true). Der Lauf ueber den TASK-4-Worktree (0 EditorConfig-Fehler, Exit 0) plus Negativkontrolle (alte Config -> Exit 1, genau 3 Befunde an der Kopie) belegen die Wirksamkeit als kontrollierter A/B-Test.

AC #2 - ERFUELLT.
Nachweis: Branch fasst keine WSDL- und keine Test-Datei an (git diff --name-only 77dca99..HEAD -- '*.wsdl' leer, 'tests/**' leer). Byte-Identitaet unabhängig verifiziert im TASK-4-Worktree: cmp Exit 0, md5 a23cea048b33ece07bd1c3a49364618c (beide Dateien). Der Test wsdl.test.ts bleibt gruen, weil er von dieser Aenderung unberuehrt ist und in TASK-4s Gate gruen war (54/54). Siehe Punkt A.

AC #3 - ERFUELLT.
Nachweis: Hook Zeilen 118-128. Pfad-Fallback auf $HOME/.local/bin/megalinter. Eigenstaendig verifiziert: ohne megalinter im PATH loest der Fallback auf /home/sbrechmann/.local/bin/megalinter auf (blockierend); MEGALINTER_BIN-Override greift; bash -n Exit 0; shellcheck 0.11.0 Exit 0. Siehe Punkt B.

AC #4 - ERFUELLT.
Nachweis: git show 1a736df zeigt ausschliesslich +4 Kommentarzeilen und +1 Regex-Zeile; die vier bestehenden Ausnahmen (docs/specs/rest.yaml, docs/specs/calculator.wsdl, docs/PROJECT.md, docs/architecture.md) sind byte-identisch. Regex-Gegenprobe: alle vier matchen weiterhin.

AC #5 - ERFUELLT.
Nachweis: git show 1a736df hat genau einen Hunk, der ausschliesslich den MegaLinter-Block betrifft (ab Zeile 109). Die Bloecke ESLint/Prettier, tsc, yamllint, JSON, MarkdownLint sind byte-identisch unveraendert; ShellCheck/shfmt laufen ueber .megalinter.yaml NATIVE_LINTERS (unveraendert).

Punkt A - AC #2 ist nur zur Haelfte belegt: Der vitest-Lauf wurde vom Validator bewusst nicht ausgefuehrt, um keine TASK-4-Artefakte zu schreiben. Das ist korrekt. Der Testlauf muss vor dem Merge von TASK-12 NICHT nachgeholt werden: Der Branch fasst weder WSDL noch Test an, die Byte-Identitaet ist jetzt verifiziert, und der Test laeuft bei TASK-4s eigenem Merge ohnehin erneut. Kein Mangel.

Punkt B - Der Fallback erfuellt AC #3 ueber den ersten Zweig ("findet MegaLinter in dieser Umgebung ueber einen Pfad-Fallback"). Der Hinweis bei echter Nichtverfuegbarkeit erscheint weiterhin (else-Zweig, Zeile 127), ist also nicht stillschweigend. Der Mensch hat den Fallback ausdruecklich als zulaessig benannt. Traegt.

Punkt C - Der Hook wirkt ueber den gemeinsamen Symlink (.git/hooks/pre-commit -> ../../.githooks/autohook.sh, core.hooksPath nicht gesetzt) erst nach dem Merge. Kein Mangel, sondern eine Ordnungs-Anforderung: TASK-12 muss vor TASK-4 gemergt werden (im Task Zeile 24 bereits dokumentiert). Der Commit des Wardens lief korrekt unter der alten Hook-Version. Keine Auflage fuer TASK-12s Merge; die Wirksamkeit wird bei TASK-4s Merge selbsttaetig erneut ausgeuebt.

Punkt D - Der Nachweis traegt. MEGALINTER_CONFIG ersetzt nur den Ort, aus dem MegaLinter die Config liest; FILTER_REGEX_EXCLUDE wird relativ zur Workspace-Wurzel ausgewertet, die im TASK-4-Worktree liegt. Die Negativkontrolle (gleiche Umgebung, alte Config -> 3 Befunde) beweist, dass die Config die kausale Variable ist. Aequivalent zum Lauf mit der in main liegenden Config.

Vollstaendigkeit der Nachweise: vollstaendig. YAML gueltig (neu/alt), bash -n, shellcheck, Regex-Gegenprobe, Fallback-Aufloesung, Negativkontrolle. Keine fehlende Pruefung, die fuer ein AC noetig waere. Keine TODO/FIXME im Diff. CHANGELOG/README nicht angefasst (bewusst: Lint-Infra-Fix der Rolle warden, Inline-Kommentare dokumentieren).

GESAMTVERDIKT: pass (keine Auflagen).

Hinweis: Kein AC abgehakt, Status nicht geaendert.
---
<!-- COMMENTS:END -->
