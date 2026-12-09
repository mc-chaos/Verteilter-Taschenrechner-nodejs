# Observability und Fehlerdiagnose

[README](../README.md) → [docs/index.md](index.md) → **observability.md**

## Geltungsbereich

Die fachliche Spezifikation verlangt keine Telemetrie, kein APM, keine
Analytics und keine Audit-Logs. Prozessausgaben dienen der lokalen
Fehlerdiagnose; sie gehen nach stdout und werden nicht als dauerhafte
Applikations-Logs gespeichert.

## Verbindliche Grenzen

- Keine Secrets, Zugangsdaten oder personenbezogenen Werte in Ausgaben.
- Die Oberfläche darf bei fehlendem Backend oder Broker keine Ergebnisse
  erfinden.
- Der Verlauf kommt aus PostgreSQL und nicht aus Logs oder MQTT.
- Fehlerzustände bleiben anhand der REST- und MQTT-Verträge nachvollziehbar.

## Betrieb und Tests

Frontend, Backend und Betriebsprozesse werden über projektlokale Skripte
gestartet. Die Befehle werden in `scripts/` bereitgestellt und dort gepflegt;
dieses Dokument erfindet keine Startkommandos, solange diese nicht feststehen.
PostgreSQL und Mosquitto werden als rootless Podman-Container betrieben.

Tests prüfen die erwarteten Fehlerfälle anhand der Verträge. OpenTelemetry,
Collector, externe Telemetrie-Backends und SLOs sind nicht festgelegt und
werden nicht als Projektvorgabe vorausgesetzt.

## Nachweis

Ein Gate-Nachweis hält den ausgeführten Befehl, Exit-Code und relevante
Ausgabe fest. Dauerhafte Nachweise gehören unter `docs/nachweise/`; Details
stehen in [testing.md](testing.md) und [project-start.md](project-start.md).
