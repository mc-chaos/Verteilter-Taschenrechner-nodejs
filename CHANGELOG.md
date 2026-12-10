# Changelog

Änderungen dieses Projekts werden nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/)
dokumentiert. Versionierung folgt [Semantic Versioning](https://semver.org/lang/de/).

## [Unreleased]

### Added

- Fachliche Anforderungen einschließlich AC-1 bis AC-8 und die REST-, SOAP,
  MQTT-, Ergebnis-Payload- und Datenbankverträge aus der Referenz übernommen.
- Projektbezogene ADRs für Node.js 22 auf dem Host, rootless Podman,
  zentralisierte Tests und lokale Merge-Integration ergänzt.
- Erreichbaren SOAP-Endpoint `Calculate` unter `/soap/calculator` ergänzt;
  er bindet an Loopback, verwendet den bestehenden Handler und antwortet
  ausschließlich mit `accepted`.
- SOAP-Library `soap` 1.14.2 und Endpoint-Form in ADR-005 festgelegt;
  Vertragssemantik und WSDL bleiben unverändert.
- 14 Tests für den SOAP-Endpoint über SOAP- und HTTP-Transport ergänzt;
  der Backend-Testbestand wächst von 54 auf 68, der Gesamtbestand auf 142.
- Produktives History-Repository mit paginierten SQL-Abfragen ergänzt; die
  Abfrage sortiert nach `seq` absteigend und schließt bei `beforeSeq` die
  aktuelle `seq` aus.
- Konkreten SOAP-Client mit 5000-ms-Timeout und die Frontend-Startverdrahtung
  mit HTTP-Server, MQTT-Subscriber und injiziertem PostgreSQL-Client ergänzt.
- Konfigurierbare statische WebUI-Auslieferung für `/`, `/app.js` und
  `/style.css` ergänzt; JavaScript erhält den Content-Type
  `application/javascript`. Die Assets selbst folgen mit TASK-9.
- ADR-006 zu physischem Datenbankschema, DB-Identity für `seq` und
  MQTT-Reconnect ergänzt; die Vertragstexte bleiben unverändert.
- 26 Frontend-Tests ergänzt; der Testbestand wächst von 74 auf 100 Tests.

### Changed

- Projektdokumentation und Einstieg auf den Node.js-/TypeScript-Stack sowie
  `src/frontend`, `src/backend`, `config/`, `tests/` und `scripts/` ausgerichtet.

### Removed

- Nicht übertragbare Referenz-Tooling-Deltas und Robot-Framework-ATDD-Dokumentation
  entfernt.
