# Observability und Fehlerdiagnose

[README](../README.md) → [docs/index.md](index.md) → **observability.md**

## Geltungsbereich

Die frühere Anwendungsimplementierung wurde mit Restart v2 abgebaut; im
Neuaufbau sind Backend und Frontend/WebUI wieder implementiert. Es gibt noch
keinen vollständigen Startpfad. Aussagen zu Anwendungsfehlern beschreiben die
gültigen Zielgrenzen.

Die fachliche Spezifikation verlangt keine Telemetrie, kein APM, keine
Analytics und keine Audit-Logs. Prozessausgaben dienen der lokalen
Fehlerdiagnose und werden nicht als dauerhafte Applikations-Logs gespeichert.

## Verbindliche Grenzen

- Keine Secrets, Zugangsdaten oder personenbezogenen Werte in Ausgaben.
- Die Oberfläche darf bei fehlendem Backend oder Broker keine Ergebnisse
  erfinden.
- Der Verlauf kommt aus PostgreSQL und nicht aus Logs oder MQTT.
- Fehlerzustände bleiben anhand der REST- und MQTT-Verträge nachvollziehbar.

## Betrieb und Tests

Die früheren App-Betriebswerkzeuge und Laufzeitkonfigurationen wurden
abgebaut. Die Zielentscheidungen zu TLS, Ports und Infrastruktur stehen in
den [ADRs](adr/README.md). Der [TASK-7-Nachweis](nachweise/TASK-7.md) ist ein
historischer Stack-Nachweis, kein aktueller Laufzeitbeleg.

Das verbliebene `scripts/clean-tmp.sh` zeigt veraltete Einträge in
Scratch-Verzeichnissen an. Es
berücksichtigt standardmäßig Einträge, deren Änderungszeitpunkt mehr als
60 Minuten zurückliegt; ohne `--apply` bleibt es beim Dry-Run, mit `--apply`
werden die Kandidaten gelöscht. Symbolische Links und direkt git-getrackte
Kandidatenpfade werden übersprungen. Die Standardziele liegen unterhalb der
Git-Wurzel; `--dir` erlaubt andere Zielpfade und begrenzt sie nicht auf die
Git-Wurzel. Bei Verzeichnissen prüft das Skript nicht einzeln, ob darin
git-getrackte Dateien liegen.

Die Anforderungen und Verträge legen erwartete Fehlerfälle fest. Backend-,
Frontend-Vertrags- und WebUI-Tests liegen unter `tests/`; Authentifizierung,
vollständige Laufzeitverdrahtung und Stacktest stehen noch aus.
OpenTelemetry, Collector, externe Telemetrie-Backends und SLOs sind nicht
festgelegt und werden nicht als Projektvorgabe vorausgesetzt.

## Nachweis

Ein Gate-Nachweis hält den ausgeführten Befehl, Exit-Code und relevante
Ausgabe fest. Dauerhafte Nachweise gehören unter `docs/nachweise/`; Details
stehen in [testing.md](testing.md) und [project-start.md](project-start.md).
