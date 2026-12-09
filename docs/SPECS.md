# Spezifikation — Verteilter-Taschenrechner-nodejs

[README](../README.md) → [docs/index.md](index.md) → **SPECS.md**

## Zweck und Geltungsbereich

Diese Spezifikation bündelt fachliches Verhalten, Schnittstellen und
Akzeptanzkriterien für das lokale Taschenrechner-System.

- **Version:** 1.0
- **Status:** übernommen; technische Umsetzung ist noch nicht dokumentiert
- **Geltungsbereich:** Frontend, Backend, PostgreSQL, Mosquitto und deren
  Schnittstellen

## Anforderungen und Abnahme

Die vollständigen fachlichen Anforderungen und AC-1 bis AC-8 sind in
[REQUIREMENTS.md](requirements/REQUIREMENTS.md) beschrieben. Verträge sind in
[`specs/`](specs/) festgehalten:

| Vertrag | Datei |
|---|---|
| Browser ↔ Frontend REST | [rest.yaml](specs/rest.yaml) |
| Frontend → Backend SOAP | [calculator.wsdl](specs/calculator.wsdl) |
| Backend ↔ Frontend MQTT | [mqtt.md](specs/mqtt.md) |
| Ergebnis-JSON | [result.schema.json](specs/result.schema.json) |
| PostgreSQL Lesen/Schreiben | [database.md](specs/database.md) |

Die Schnittstellenverträge sind nicht durch die in den ADRs beschriebenen
Laufzeit- und Betriebsabweichungen verändert.

## Technische Randbedingungen

- Node.js `v22.23.1` auf dem Host, TypeScript `strict`, npm.
- Express für die Anwendungsdienste; die konkrete Version ist nicht
  festgelegt.
- ESLint, Prettier und Vitest werden projektlokal verwendet.
- Workspaces: `src/frontend` und `src/backend`.
- Migrationen und Mosquitto-Konfiguration liegen in `config/`.
- Alle Tests liegen ausschließlich unter `tests/`.
- Die Anwendungsprozesse laufen auf dem Host; PostgreSQL und Mosquitto laufen
  in rootless Podman-Containern.
- PostgreSQL-Vertrag: Unix-Socket, Trust-Authentifizierung, kein Passwort.
- MQTT-Vertrag: `127.0.0.1:1883`.

## Explizite Unklarheiten

Die Verträge legen keine konkreten Bibliotheksversionen, Bedienoberflächen-
Details jenseits der beschriebenen Anforderungen oder organisatorischen
Release-Termine fest. Solche Werte werden nicht ergänzt.

## Änderungshistorie

| Version | Änderung |
|---|---|
| 1.0 | Übernahme der fachlichen Anforderungen und Schnittstellenverträge für dieses Projekt |
