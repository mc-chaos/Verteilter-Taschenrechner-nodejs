# Changelog

Änderungen dieses Projekts werden nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/)
dokumentiert. Versionierung folgt [Semantic Versioning](https://semver.org/lang/de/).

## [0.1.0]

### Added

- **TASK-1:** Fachliche Anforderungen, Akzeptanzkriterien, REST-, SOAP-,
  MQTT-, Ergebnis-Payload- und Datenbankverträge sowie projektspezifische
  ADRs übernommen.
- **TASK-3:** Rootless-Podman-Betrieb für PostgreSQL und Mosquitto,
  Datenbankmigrationen und Betriebs- und Prüfskripte ergänzt.
- **TASK-4:** Backend-Rechenkern mit Ganzzahlarithmetik, Validierung,
  Datenbank-Schreibschnittstelle, MQTT-Publikation und Ack-only-Handler
  ergänzt.
- **TASK-5:** Frontend-REST-Kern, Ergebniszustand, MQTT-Abonnement und
  History-Schnittstelle ergänzt.
- **TASK-9:** Statische WebUI-Assets und Polling-Verhalten mit den vereinbarten
  DOM-IDs und Texten ergänzt.
- **TASK-13:** Erreichbaren SOAP-Endpoint für `Calculate` unter
  `/soap/calculator` sowie ADR-005 zur SOAP-Library und Endpoint-Form ergänzt.
  Die Antwort enthält ausschließlich `accepted`.
- **TASK-15:** Produktives History-Repository, konkreten SOAP-Client mit
  5000-ms-Timeout, Frontend-Fabrikverdrahtung und statische Routen ergänzt;
  ADR-006 dokumentiert die Laufzeitentscheidungen.

### Changed

- **TASK-2:** Node.js-/TypeScript-Workspaces, Laufzeitbereich, npm-Manifests
  sowie projektlokale Lint-, Format-, Test- und Build-Werkzeuge eingerichtet.
- **TASK-6:** README und Projektdokumentation auf Version `0.1.0`, vorhandene
  Betriebswerkzeuge, Projektprüfungen und den Node-24-Testnachweis ausgerichtet.
- **TASK-16:** Vitest-Lauf von der Dateisuche in Git-Worktrees ausgeschlossen.

### Fixed

- **TASK-10:** Verwundbare Vitest-Abhängigkeiten behoben und ESLint auf eine
  unterstützte Version aktualisiert.
- **TASK-11:** ShellCheck-, shfmt-, EditorConfig- und Hook-Befunde bereinigt
  oder mit dokumentierter Ausnahme versehen.
- **TASK-12:** MegaLinter-Ausnahme für die byte-identische WSDL-Kopie und
  MegaLinter-Erkennung im Prüf-Hook nachgezogen.
- **TASK-17:** Vertragsdatei `docs/specs/rest.yaml` vom lokalen YAML-Lint
  ausgenommen, ohne die Prüfung anderer YAML-Dateien abzuschwächen.

### Removed

- **TASK-14:** Nicht existente Task- und Branch-Verweise aus den
  Spezifikationsdateien entfernt; verbleibende nicht auflösbare Quellen als
  bekannte Abweichung dokumentiert.

### Security

- **TASK-8:** Rollenprüfung auf die Umgebungsvariable `ROLE` gestützt,
  Broker-Bindung auf Loopback begrenzt und den Supervisor gegen Doppelstart
  abgesichert.
