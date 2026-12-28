# Spezifikation — Verteilter-Taschenrechner-nodejs

[README](../README.md) → [docs/index.md](index.md) → **SPECS.md**

> Die Anforderungen und Schnittstellenverträge bleiben gültig. Die frühere
> Anwendungsimplementierung und Laufzeitkonfiguration wurden im Restart v2
> (TASK-64) abgebaut. Im Neuaufbau TASK-65 sind Backend und Frontend/WebUI
> wieder implementiert; Authentifizierung und vollständige Laufzeitverdrahtung
> folgen noch.

## Zweck und Geltungsbereich

Diese Spezifikation bündelt fachliches Verhalten, Schnittstellen und
Akzeptanzkriterien für das lokale Taschenrechner-System.

- **Version:** 1.1
- **Status:** Anforderungen und Verträge bleiben gültig; Backend und
  Frontend/WebUI im Neuaufbau TASK-65 implementiert, Auth und vollständiger
  Startpfad offen
- **Geltungsbereich:** Frontend, Backend, PostgreSQL, Mosquitto und deren
  Schnittstellen

## Anforderungen und Abnahme

Die vollständigen fachlichen Anforderungen und AC-1 bis AC-8 sind in
[REQUIREMENTS.md](requirements/REQUIREMENTS.md) beschrieben. Verträge sind in
[`specs/`](specs/) festgehalten:

| Vertrag | Datei |
|---|---|
| Browser ↔ Frontend REST | [rest.yaml](specs/rest.yaml) |
| Frontend → Backend gRPC | [calculator.proto](specs/calculator.proto) |
| Frontend → Backend SOAP (abgelöst, Altvertrag bis TASK-46) | calculator.wsdl |
| Backend ↔ Frontend MQTT | [mqtt.md](specs/mqtt.md) |
| Ergebnis-JSON | [result.schema.json](specs/result.schema.json) |
| PostgreSQL Lesen/Schreiben | [database.md](specs/database.md) |

Die Schnittstellenverträge sind nicht durch die in den ADRs beschriebenen
Laufzeit- und Betriebsabweichungen verändert. Die Ablösung von SOAP durch
gRPC ist dagegen ein Vertragswechsel und in
[ADR-015](adr/ADR-015-grpc-statt-soap.md) festgehalten.

## Technische Randbedingungen

- Als Ziel: Node.js `>=22.23.1 <25` auf dem Host, TypeScript `strict`, npm. Node.js
  `v24.23.0` wurde zusätzlich getestet; siehe
  [ADR-001](adr/ADR-001-node22-host.md).
- Projektwerkzeuge ESLint, Prettier und Vitest werden projektlokal verwendet.
- Die App-Workspaces sowie Backend- und Frontend-Implementierungen und Tests
  sind wieder vorhanden; Authentifizierung, Laufzeitverdrahtung und
  vollständiger Stacktest stehen noch aus.
- Projektprüfungen: `npm test`, `npm run build`, `npm run lint`,
  `npm run typecheck` und `npm run format:check`. `npm test` besteht mit 233
  Tests; zehn Auth-Fälle bleiben bis TASK-65.4.2 `it.todo`.
- Zielarchitektur: Anwendungsprozesse auf dem Host; PostgreSQL und Mosquitto
  in rootless Podman-Containern.
- PostgreSQL-Vertrag: Unix-Socket, Trust-Authentifizierung, kein Passwort.
- Zielbindung für Mosquitto: ausschließlich IPv4-Loopback auf Port 1883.
- Vorgesehener Frontend-HTTPS-Port: 8150. Backend-gRPC-Port: 8151 (Projektblock
  8150-8159, [ADR-015](adr/ADR-015-grpc-statt-soap.md)).

Die früheren Betriebsentscheidungen zu Diensten, Ports, Migrationen und TLS
stehen in den ADRs. Die zugehörigen Start-, Migrations- und Laufzeitskripte
wurden entfernt. `clean-tmp.sh` ist ein verbliebenes Prozesswerkzeug;
Einzelheiten stehen unter [Observability](observability.md). Der
[TASK-7-Nachweis](nachweise/TASK-7.md) belegt einen früheren Lauf, nicht den
aktuellen Repository-Stand.

## Explizite Unklarheiten

Die Verträge legen keine konkreten Bibliotheksversionen, Bedienoberflächen-
Details jenseits der beschriebenen Anforderungen oder organisatorischen
Release-Termine fest. Solche Werte werden nicht ergänzt.

## Änderungshistorie

| Version | Änderung |
|---|---|
| 1.0 | Übernahme der fachlichen Anforderungen und Schnittstellenverträge für dieses Projekt |
| 1.1 | gRPC ersetzt SOAP zwischen Frontend und Backend; Proto-Vertrag ergänzt (ADR-015, TASK-42) |
