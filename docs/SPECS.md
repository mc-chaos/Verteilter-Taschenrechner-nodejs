# Spezifikation — Verteilter-Taschenrechner-nodejs

[README](../README.md) → [docs/index.md](index.md) → **SPECS.md**

## Zweck und Geltungsbereich

Diese Spezifikation bündelt fachliches Verhalten, Schnittstellen und
Akzeptanzkriterien für das lokale Taschenrechner-System.

- **Version:** 1.1
- **Status:** Verträge übernommen; ausgewählte technische Entscheidungen und
  Umsetzungsdetails sind in den ADRs und Projektdateien dokumentiert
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

- Node.js `>=22.23.1 <25` auf dem Host, TypeScript `strict`, npm. Node.js
  `v24.23.0` wurde zusätzlich getestet; siehe
  [ADR-001](adr/ADR-001-node22-host.md).
- Express 5.3.0 für die Anwendungsdienste.
- ESLint, Prettier und Vitest werden projektlokal verwendet.
- Workspaces: `src/frontend` und `src/backend`.
- Migrationen und Mosquitto-Konfiguration liegen in `config/`.
- Alle Tests liegen ausschließlich unter `tests/`.
- Projektprüfungen: `npm test`, `npm run lint`, `npm run typecheck`,
  `npm run build` und `npm run format:check`.
- Die Anwendungsprozesse laufen auf dem Host; PostgreSQL und Mosquitto laufen
  in rootless Podman-Containern.
- PostgreSQL-Vertrag: Unix-Socket, Trust-Authentifizierung, kein Passwort.
- Mosquitto wird ausschließlich an IPv4-Loopback auf Port 1883 gebunden.
- Frontend-HTTPS-Port: 8150. Backend-gRPC-Port: 8151 (Projektblock
  8150-8159, [ADR-015](adr/ADR-015-grpc-statt-soap.md)).

Die Betriebsskripte liegen unter `scripts/`: `doctor.sh` prüft die Umgebung,
`setup.sh` bereitet Infrastruktur und Datenbank vor, `db-migrate.sh` wendet
Migrationen an, `run.sh` startet den Supervisor und `smoke-runtime.sh` prüft
den PostgreSQL- und MQTT-Laufzeitweg. `clean-tmp.sh` zeigt veraltete
Scratch-Einträge an. `run.sh` startet außerdem die beiden Anwendungsdienste:
das Backend mit dem gRPC-Dienst auf Port 8151 und das Frontend mit WebUI über
HTTPS auf Port 8150 (TLS:
[ADR-018](adr/ADR-018-https-tls-webui.md); Umstellung von SOAP auf gRPC in
M2, TASK-44/TASK-45). Das Setup erzeugt das
selbstsignierte Entwicklungszertifikat; im Betrieb werden echte Zertifikate
über `TLS_CERT_PATH` und `TLS_KEY_PATH` angegeben. Die
produktive Verdrahtung und Tests gegen den echten Stack sind im
[TASK-7-Nachweis](nachweise/TASK-7.md) belegt. Details zu `clean-tmp.sh`
stehen unter [Observability](observability.md).

## Explizite Unklarheiten

Die Verträge legen keine konkreten Bibliotheksversionen, Bedienoberflächen-
Details jenseits der beschriebenen Anforderungen oder organisatorischen
Release-Termine fest. Solche Werte werden nicht ergänzt.

## Änderungshistorie

| Version | Änderung |
|---|---|
| 1.0 | Übernahme der fachlichen Anforderungen und Schnittstellenverträge für dieses Projekt |
| 1.1 | gRPC ersetzt SOAP zwischen Frontend und Backend; Proto-Vertrag ergänzt (ADR-015, TASK-42) |
