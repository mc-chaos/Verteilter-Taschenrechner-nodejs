# Best Practices für Source-Code-Dokumentation

[README](../README.md) → [docs/index.md](index.md) →
**best-practices-code-dokumentation.md**

Code-nahe Dokumentation in TypeScript soll die Nutzung und Wartung
nicht offensichtlicher Schnittstellen erleichtern. Sie ergänzt Tests und
Verträge, ersetzt sie aber nicht.

## Öffentliche Funktionen und Module

- Dokumentiere Zweck und Vertrag, nicht die bloße Signatur in Prosa.
- Nenne relevante Vorbedingungen, Rückgabewerte, Fehlerfälle und Seiteneffekte.
- Gib Einheiten und Wertebereiche an, wenn sie aus dem Vertrag nicht eindeutig
  hervorgehen.
- Schreibe ein Beispiel nur, wenn es mit der tatsächlichen API und dem
  bestätigten Verhalten übereinstimmt.
- Kennzeichne veraltete APIs mit dem vorgesehenen Migrationspfad, sofern einer
  festgelegt ist.

Für REST, gRPC, MQTT, Datenbank und Ergebnis-Payload sind die Dateien unter
[`specs/`](specs/) maßgeblich. Eine abweichende Beschreibung in einem
Kommentar ist zu korrigieren oder als Befund zu melden.

## Kommentare für Wartung

- Erkläre bei nicht offensichtlicher Logik das **Warum** und relevante
  Invarianten.
- Vermeide Kommentare, die nur den unmittelbar lesbaren Code wiederholen.
- Dokumentiere Workarounds mit Ursache und Referenz, wenn diese Informationen
  verifiziert sind.
- Entferne keine Kommentare, die weiterhin den Grund einer Einschränkung oder
  Entscheidung festhalten.

## Projektkonventionen

Der Produktcode ist TypeScript mit aktiviertem `strict`; Tests liegen unter
`tests/` und verwenden Vitest. Kommentare sollen daher typisierte Verträge
nicht durch ungenaue Aussagen ersetzen. Formatter- und Lint-Regeln sind die
konfigurierten Projektregeln; daraus wird keine zusätzliche Pflicht für
Dokumentations-Tags abgeleitet.
