# Robot Framework für Akzeptanztests

[README](../README.md) → [docs/index.md](index.md) →
**robotframework-atdd.md**

Das Projekt verwendet Robot Framework für eine Authentifizierungs-Suite gegen
den echten Stack. Die Suite liegt unter `tests/robot/`; Details zu
Voraussetzungen, Zugangsdaten und Ausführung stehen in
[testing.md](testing.md#robot-auth-suite). Diese Datei beschreibt das
ATDD-Vorgehen, nicht einen zusätzlichen Demo-Stack.

## Vorgehen

1. Akzeptanzkriterium aus den Anforderungen oder dem Task bestimmen.
2. Ein lesbares Akzeptanzszenario unter `tests/robot/` formulieren.
3. Das Szenario vor der Umsetzung ausführen und den tatsächlichen Befund dokumentieren.
4. Die kleinstmögliche Änderung vornehmen, bis das Szenario das erwartete Verhalten prüft.
5. Relevante Tests und Projekt-Gates erneut ausführen.

Bestehende Tests prüfen Auth-Flüsse gegen den lokalen Stack. Neue Szenarien
müssen sich an bestätigte Anforderungen und vorhandene Suite-Struktur halten;
zusätzliche Bibliotheken oder Laufzeitabhängigkeiten werden nicht durch diese
Anleitung vorausgesetzt.

## Nachweis

Der Task hält das Szenario, den ausgeführten Befehl, Exit-Code und das
Ergebnis fest. Laufzeitberichte bleiben in den im Test-Setup vorgesehenen
projektlokalen Verzeichnissen. Secrets und echte Zugangsdaten gehören weder
in Testdateien noch in Berichte oder Dokumentation.
