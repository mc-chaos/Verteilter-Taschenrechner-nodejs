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

Die Betriebswerkzeuge unter `scripts/` sind `doctor.sh`, `setup.sh`,
`db-migrate.sh`, `run.sh`, `smoke-runtime.sh` und `clean-tmp.sh`. `setup.sh`
startet PostgreSQL und Mosquitto und wendet Migrationen an; `run.sh` startet
die Container und die Frontend- und Backend-Dienste. Das Frontend stellt WebUI
und REST über HTTPS auf Port 8150 bereit; das Backend stellt den gRPC-Dienst
auf Port 8151 bereit. Für die Entwicklung wird ein selbstsigniertes
Zertifikat verwendet; im Betrieb kommen Zertifikat und Schlüssel über
`TLS_CERT_PATH` und `TLS_KEY_PATH` (siehe
[ADR-018](adr/ADR-018-https-tls-webui.md)).
PostgreSQL und Mosquitto werden als rootless Podman-Container betrieben.
Details und Stack-Nachweise stehen in der
[Projektübersicht](PROJECT.md) und im [TASK-7-Nachweis](nachweise/TASK-7.md).

`clean-tmp.sh` zeigt veraltete Einträge in Scratch-Verzeichnissen an. Es
berücksichtigt standardmäßig Einträge, deren Änderungszeitpunkt mehr als
60 Minuten zurückliegt; ohne `--apply` bleibt es beim Dry-Run, mit `--apply`
werden die Kandidaten gelöscht. Symbolische Links und direkt git-getrackte
Kandidatenpfade werden übersprungen. Die Standardziele liegen unterhalb der
Git-Wurzel; `--dir` erlaubt andere Zielpfade und begrenzt sie nicht auf die
Git-Wurzel. Bei Verzeichnissen prüft das Skript nicht einzeln, ob darin
git-getrackte Dateien liegen.

Tests prüfen die erwarteten Fehlerfälle anhand der Verträge. OpenTelemetry,
Collector, externe Telemetrie-Backends und SLOs sind nicht festgelegt und
werden nicht als Projektvorgabe vorausgesetzt.

## Nachweis

Ein Gate-Nachweis hält den ausgeführten Befehl, Exit-Code und relevante
Ausgabe fest. Dauerhafte Nachweise gehören unter `docs/nachweise/`; Details
stehen in [testing.md](testing.md) und [project-start.md](project-start.md).
