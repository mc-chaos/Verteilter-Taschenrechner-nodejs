# Verteilter-Taschenrechner-nodejs — Projektübersicht

[README](../README.md) → [docs/index.md](index.md) → **PROJECT.md**

## Kurzbeschreibung

Lokale, verteilte Demo-Anwendung für die vier Grundrechenarten auf ganzen
Zahlen. Sie besteht aus Frontend, Backend, PostgreSQL und Mosquitto.

| Feld | Wert |
|---|---|
| Projektname | `Verteilter-Taschenrechner-nodejs` |
| Status | Spezifikation und Schnittstellenverträge werden übernommen; Implementierung steht noch aus |
| Repository | Lokales Repository ohne Git-Remote |
| Laufzeitentscheidung | Node.js `v22.23.1` auf dem Host |
| Startdatum / Zieltermin | Nicht festgelegt |

## Zweck, Ziele und Abgrenzung

Das Projekt demonstriert verteilte Verarbeitung und asynchrone Ergebniszustellung
über REST, SOAP, PostgreSQL und MQTT.

Ziele:

- Die fachlichen Anforderungen und Protokollverträge aus
  [REQUIREMENTS](requirements/REQUIREMENTS.md) und
  [SPECS](SPECS.md) erfüllen.
- Den Verlauf dauerhaft in PostgreSQL halten und das aktuelle Ergebnis
  ausschließlich über MQTT zum Browser liefern.
- Host-Prozesse und rootless Podman-Dienste mit den beschriebenen
  Betriebsbedingungen verwenden.

Nicht-Ziele: weitere Rechenoperationen, Gleitkommawerte, Mehrbenutzerbetrieb,
Cloudbetrieb, zusätzliche UI-Sprachen, Nutzerkonten oder Auditlogging.

## Komponenten und Datenfluss

```text
Browser ──REST──> Frontend ──SOAP──> Backend
                     │                 ├──SQL──> PostgreSQL
                     │                 └──MQTT─> Mosquitto
                     ├──── SQL ────────────────> PostgreSQL
                     └<── MQTT-Ergebnis ────────┘
```

Die Oberfläche wird durch das Frontend ausgeliefert. Das Frontend liest den
Verlauf direkt aus PostgreSQL. Die SOAP-Antwort ist eine Bestätigung und enthält
kein Ergebnis. Details stehen in [architecture.md](architecture.md).

## Struktur

| Pfad | Inhalt |
|---|---|
| `src/frontend/` | Frontend-Workspace |
| `src/backend/` | Backend-Workspace |
| `config/` | Datenbankmigrationen und Mosquitto-Konfiguration |
| `tests/` | Sämtliche Tests |
| `scripts/` | Betriebs- und Startskripte |
| `docs/` | Anforderungen, Verträge und Projektdokumentation |

## Stack und Betrieb

| Bereich | Festlegung |
|---|---|
| Sprache | TypeScript mit `strict` |
| Laufzeit | Node.js `v22.23.1` auf dem Host |
| Paketverwaltung | npm; keine globalen Installationen |
| HTTP-Framework | Express; konkrete Version nicht festgelegt |
| Qualität | ESLint und Prettier |
| Tests | Vitest; Ablage ausschließlich unter `tests/` |
| Datenbank | PostgreSQL, rootless Podman |
| MQTT-Broker | Mosquitto, rootless Podman |

Die konkrete Version der übrigen npm-Abhängigkeiten wird durch die Projektmanifeste
und den Lockfile festgelegt. Diese Dateien sind im Dokumentationsstand noch
nicht vorhanden.

PostgreSQL wird über den Unix-Socket mit Trust-Authentifizierung ohne Passwort
erreicht. Mosquitto lauscht auf `127.0.0.1:1883`. Die Anwendungen laufen als
Host-Prozesse. Begründungen siehe [ADRs](adr/README.md).

## Qualität

Die Tests liegen unter `tests/`; TypeScript wird im strikten Modus geprüft.
Linting und Formatierung erfolgen mit ESLint und Prettier. Konkrete
Ausführungsbefehle folgen mit den npm-Manifests. Die erforderlichen
Projektentscheidungen sind in ADR-001 bis ADR-004 dokumentiert.

## Offene Angaben

Nicht aus der Spezifikation ableitbar sind Projektverantwortliche, Termine,
organisatorische Stakeholder, eine CI-Plattform und konkrete Versionen der
Anwendungsbibliotheken. Diese Angaben bleiben offen, bis sie bestätigt sind.

## Referenzen

- [Fachliche Anforderungen](requirements/REQUIREMENTS.md)
- [Spezifikationsübersicht](SPECS.md)
- [Architektur](architecture.md)
- [Dokumentationsindex](index.md)
