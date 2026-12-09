# ADR-001: Node.js 22 auf dem Host

## Datum und Autor

- **Datum:** 2026-12-09
- **Autor:** Governance

## Task-ID

`TASK-1`

## Status

`accepted`

## Kontext

Die Referenzlösung verlangt Node.js 24 in einem Container. Für dieses Projekt
steht auf dem Host nur Node.js `v22.23.1` zur Verfügung. Es gibt weder Root-
Rechte noch einen installierten Versionsmanager. Die Anwendungen sollen als
Host-Prozesse laufen.

## Entscheidung

Die Anwendung verwendet Node.js `v22.23.1` auf dem Host. npm-Pakete und
Werkzeuge werden projektlokal verwaltet; globale Installationen sind nicht
zulässig. Die Wahl begründet eine Abweichung von der Referenzlaufzeit, nicht
von einem Schnittstellenvertrag.

## Konsequenzen

- Positiv: Die Anwendung läuft mit der bereitgestellten Host-Laufzeit, ohne
  privilegierte Installation oder externen Versionsmanager.
- Negativ: Laufzeitkompatibilität und APIs unterscheiden sich gegebenenfalls
  von Node.js 24; Abhängigkeiten müssen Node 22 unterstützen.
- Risiken: Fehlt einer später benötigten Abhängigkeit Node-22-Kompatibilität,
  ist eine neue, dokumentierte Entscheidung erforderlich.

## Alternativen

- Node.js 24 im Container — verworfen, weil die Applikationsprozesse als
  Host-Prozesse festgelegt sind und die erforderlichen Host-Voraussetzungen
  (Root-Rechte oder Versionsmanager) fehlen.
- Node.js 24 systemweit installieren — verworfen, weil kein Root-Zugriff und
  kein Versionsmanager vorhanden sind.

## Referenzen

- [AGENTS.md, technische Leitplanken](../../AGENTS.md#7-technische-leitplanken)
- [Projektübersicht](../PROJECT.md)
