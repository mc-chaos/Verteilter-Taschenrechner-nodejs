# Robot Framework für Akzeptanztests

[README](../README.md) → [docs/index.md](index.md) →
**robotframework-atdd.md**

> **Historisch:** Die frühere Robot-Framework-Suite und ihr Runner wurden mit
> Restart v2 abgebaut. Diese Seite beschreibt den damaligen ATDD-Ansatz, keine
> aktuell ausführbare Suite. Eine künftige Testsuite wird im Rahmen von
> TASK-65 anhand der gültigen Anforderungen festgelegt.

## Vorgehen

1. Akzeptanzkriterium aus den Anforderungen oder dem Task bestimmen.
2. Ein lesbares Akzeptanzszenario in der künftigen Teststruktur formulieren.
3. Das Szenario vor der Umsetzung ausführen und den tatsächlichen Befund dokumentieren.
4. Die kleinstmögliche Änderung vornehmen, bis das Szenario das erwartete Verhalten prüft.
5. Relevante Tests und Projekt-Gates erneut ausführen.

Frühere Szenarien prüften Auth-Flüsse gegen den lokalen Stack. Neue Szenarien
müssen sich an bestätigte Anforderungen halten; zusätzliche Bibliotheken oder
Laufzeitabhängigkeiten werden durch diese historische Anleitung nicht
vorausgesetzt.

## Nachweis

Der Task hält das Szenario, den ausgeführten Befehl, Exit-Code und das
Ergebnis fest. Laufzeitberichte bleiben in den im Test-Setup vorgesehenen
projektlokalen Verzeichnissen. Secrets und echte Zugangsdaten gehören weder
in Testdateien noch in Berichte oder Dokumentation.
