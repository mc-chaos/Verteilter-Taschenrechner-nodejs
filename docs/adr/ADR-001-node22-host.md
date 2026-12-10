# ADR-001: Node.js 22 auf dem Host

## Datum und Autor

- **Datum:** 2026-12-09
- **Autor:** Governance

## Task-ID

`TASK-1`

## Status

`accepted`

## Kontext

Die Referenzlösung verlangt Node.js 24 in einem Container. Bei der
ursprünglichen Entscheidung am 2026-12-09 stand auf dem Host nur Node.js
`v22.23.1` zur Verfügung; die Anwendungen sollten als Host-Prozesse laufen.
Die damalige Annahme, Node.js 24 sei auf dem Host nicht verfügbar, gilt nicht
mehr: Node.js `v24.23.0` ist über nvm vorhanden.

## Entscheidung

**Nachtrag vom 2026-12-10:** Node.js 24 ist über nvm verfügbar; die bisherige
Annahme, es gebe keine Host-Version 24, wird damit korrigiert.

Die Anwendungen verwenden Node.js auf dem Host. Das Wurzelmanifest erlaubt
`>=22.23.1 <25`; damit bleiben Node.js 22 und 24 innerhalb des bestätigten
Bereichs. Die Entscheidung ist keine Festlegung auf ausschließlich
`v22.23.1`. npm-Pakete und Werkzeuge werden projektlokal verwaltet; globale
Installationen sind nicht zulässig. Die Laufzeitwahl begründet eine
Betriebsabweichung von der Container-Referenz, nicht von einem
Schnittstellenvertrag.

Node.js `v24.23.0` wurde zusätzlich verifiziert:

- Befehl: `npm test`
- Node.js: `v24.23.0`
- Ergebnis: Exit 0; 20 Testdateien und 207 Tests

Dieser Nachweis belegt den genannten Testlauf unter Node.js 24. Er ersetzt
nicht die Mindestversion und den Bereich aus `package.json`.

## Konsequenzen

- Positiv: Node.js 22 und Node.js 24 werden vom Manifestbereich abgedeckt;
  Node.js 24 ist auf dem Host verfügbar und mit dem dokumentierten Lauf
  geprüft.
- Negativ: Das Manifest erlaubt Node.js 23 ebenfalls, obwohl für diese Version
  kein Prüfnachweis in dieser ADR festgehalten ist.
- Risiken: Eine Abhängigkeit oder Laufzeitänderung außerhalb des erlaubten
  Bereichs benötigt eine neue, dokumentierte Entscheidung.

## Alternativen

- Node.js 24 im Container — verworfen, weil die Applikationsprozesse als
  Host-Prozesse festgelegt sind.
- Node.js 24 systemweit installieren — nicht erforderlich; Node.js 24 ist
  bereits über nvm verfügbar und wurde damit getestet.

## Referenzen

- [AGENTS.md, technische Leitplanken](../../AGENTS.md#7-technische-leitplanken)
- [Projektübersicht](../PROJECT.md)
- [Wurzelmanifest mit engines-Bereich](../../package.json)
