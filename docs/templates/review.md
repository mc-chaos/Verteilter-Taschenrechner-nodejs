# Review-Auftrag

## Auftrag und Umfang

Prüfe die Task-ID und den zugehörigen lokalen Branch beziehungsweise Diff.
Lies die betroffenen Quellen, Tests und Dokumentation und verfolge den
tatsächlichen Datenfluss.

## Prüfkategorien

- **Fehler:** falsches Ergebnis, Absturz oder übersehener Randfall.
- **Risiko:** Sicherheitsproblem, Datenverlust oder unzuverlässiges
  Fehlerverhalten.
- **Skalierung:** Fehler unter der spezifizierten Nutzung.
- **Fehlender Test:** risikoreiche Änderung ohne passenden Test.
- **Leistung:** belegbare relevante Verlangsamung.
- **Umfang:** unnötige Komplexität oder unbegründete Abstraktion.

## Prüfregeln

- Jeder Befund nennt konkreten Fall, Auswirkung und kleinsten sinnvollen Fix.
- Zeilenangaben und Belege werden gegen den tatsächlichen Stand geprüft.
- Schnittstellenverträge werden nicht still geändert.
- Nicht geprüfte Bereiche werden ausdrücklich genannt.

## Ergebnis und Ablage

Lege das Votum im Backlog-Task unter dem zuständigen Gate ab. Zulässige
Ergebnisse sind `pass`, `fail` und `fail-mit-Auflagen`. Jeder Befund enthält
Datei und Zeile sowie eine prüfbare Auflage oder Begründung.
