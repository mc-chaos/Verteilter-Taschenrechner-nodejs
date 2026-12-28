# Verteilter-Taschenrechner-nodejs — Projektübersicht

[README](../README.md) → [docs/index.md](index.md) → **PROJECT.md**

## Status nach Restart v2

Die frühere Anwendungsimplementierung und ihre Laufzeitkonfigurationen und
Betriebsskripte wurden in Epic TASK-64 entfernt. Im Neuaufbau TASK-65 sind
Backend und Frontend/WebUI wieder implementiert. Authentifizierung,
TLS-Betriebsverdrahtung, Betriebsskripte und ein vollständiger App-Startpfad
fehlen noch. Architektur- und Betriebsangaben beschreiben weiterhin den
bestätigten Zielstand aus Anforderungen, Verträgen und ADRs.

## Kurzbeschreibung

Vorgesehen ist eine lokale, verteilte Demo-Anwendung für die vier
Grundrechenarten auf ganzen Zahlen, mit Frontend, Backend, PostgreSQL und
Mosquitto.

| Feld | Wert |
|---|---|
| Projektname | `Verteilter-Taschenrechner-nodejs` |
| Version | `0.1.0` |
| Status | Backend und Frontend/WebUI in TASK-65 implementiert; Auth und vollständiger Startpfad offen |
| Repository | GitHub-Remote `origin`; Integration über Pull Requests nach `main` |
| Laufzeitentscheidung | Node.js `>=22.23.1 <25` auf dem Host; Node.js `v24.23.0` getestet |
| Startdatum / Zieltermin | Nicht festgelegt |

## Zweck, Ziele und Abgrenzung

Das Ziel ist verteilte Verarbeitung und asynchrone Ergebniszustellung über
REST, gRPC, PostgreSQL und MQTT.

Ziele:

- Die fachlichen Anforderungen und Protokollverträge aus
  [REQUIREMENTS](requirements/REQUIREMENTS.md) und
  [SPECS](SPECS.md) erfüllen.
- Den Verlauf dauerhaft in PostgreSQL halten und das aktuelle Ergebnis
  ausschließlich über MQTT zum Browser liefern.
- Host-Prozesse und rootless Podman-Dienste mit den beschriebenen
  Betriebsbedingungen verwenden.

Nicht-Ziele: weitere Rechenoperationen, Gleitkommawerte, Cloudbetrieb,
zusätzliche UI-Sprachen oder Auditlogging.

## Komponenten und Datenfluss

```text
Browser ──REST──> Frontend ──gRPC──> Backend
                     │                 ├──SQL──> PostgreSQL
                     │                 └──MQTT─> Mosquitto
                     ├──── SQL ────────────────> PostgreSQL
                     └<── MQTT-Ergebnis ────────┘
```

Im Zielstand liefert das Frontend die Oberfläche und liest den Verlauf direkt
aus PostgreSQL. Die gRPC-Antwort ist eine Bestätigung und enthält kein
Ergebnis. Details stehen in [architecture.md](architecture.md).

## Repository-Struktur nach Restart v2

| Pfad | Inhalt |
|---|---|
| `src/` | npm-Workspaces `src/frontend` und `src/backend`; beide implementiert |
| `tests/` | REST-/gRPC-/MQTT-/DB-/WebUI-Vertragstests, Unit-/WebUI- sowie Prozess- und Hook-Tests |
| `scripts/` | Verbliebene Prozesswerkzeuge |
| `.githooks/`, `.github/` | Hooks und CI-Konfiguration |
| `docs/` | Anforderungen, Verträge und Projektdokumentation |

## Zielentscheidungen zu Stack und Betrieb

| Bereich | Festlegung |
|---|---|
| Sprache | TypeScript mit `strict` |
| Laufzeit | Node.js `>=22.23.1 <25` auf dem Host |
| Paketverwaltung | npm; keine globalen Installationen |
| Qualität | ESLint und Prettier |
| Tests | Vitest; Ablage ausschließlich unter `tests/` |
| Datenbank | PostgreSQL, rootless Podman |
| MQTT-Broker | Mosquitto, rootless Podman |

Die Projektmanifests enthalten die Workspaces `src/frontend` und
`src/backend`. Die Abhängigkeiten sind in den Projektmanifests und im Lockfile
festgelegt.

Die Zielbetriebsentscheidungen sehen PostgreSQL und Mosquitto in
rootless Podman, Anwendungsprozesse auf dem Host, PostgreSQL über
Unix-Socket/Trust und die festgelegten WebUI- und gRPC-Ports vor. HTTPS/TLS,
Auth und Ports sind in den ADRs beschrieben. Laufzeitkonfiguration, Dienste
und vollständige Startabläufe sind noch nicht wiederhergestellt. Der
[TASK-7-Nachweis](nachweise/TASK-7.md) ist ein historischer Laufnachweis,
kein reproduzierbarer aktueller Stack.

## Qualität

Die Tests unter `tests/` umfassen Backend-, Frontend- und WebUI-Tests sowie
Prozess- und Hook-Tests. `npm test` besteht mit 233 Tests; zehn Auth-Fälle
bleiben bis TASK-65.4.2 `it.todo`. Die Projektentscheidungen stehen im
[ADR-Index](adr/README.md).

## Offene Angaben

Nicht aus der Spezifikation ableitbar sind Projektverantwortliche, Termine,
organisatorische Stakeholder und eine CI-Plattform. Diese Angaben bleiben
offen, bis sie bestätigt sind. Abhängigkeitsversionen stehen in den
Projektmanifests und im Lockfile.

## Referenzen

- [Fachliche Anforderungen](requirements/REQUIREMENTS.md)
- [Spezifikationsübersicht](SPECS.md)
- [Architektur](architecture.md)
- [Dokumentationsindex](index.md)
