# Grundprinzipien

[README](../README.md) → [docs/index.md](index.md) → **principles.md**

Diese Prinzipien ergänzen die verbindlichen Regeln in
[AGENTS.md](../AGENTS.md).

## 1. Dokumentierte Fakten statt Annahmen

Fachliche Anforderungen stehen in `docs/requirements/`; Schnittstellenverträge
stehen in `docs/specs/`. Fehlende Angaben werden als offen markiert und nicht
als Anforderungen erfunden. Vertragsänderungen benötigen eine dokumentierte
Entscheidung.

## 2. Kleinste prüfbare Einheit

Jeder Task hat ein eindeutiges Ergebnis und einzeln prüfbare Abnahmekriterien.
Ein Task wird einer Rolle und einem Schreibbereich zugeordnet.

## 3. Spezifikation vor Implementierung

Verhalten und Verträge werden vor der Implementierung festgelegt. Tests
entstehen zuerst und prüfen die festgelegten Anforderungen; sie werden nicht
nachträglich an die Implementierung angepasst.

## 4. Trennung von Implementierung und Prüfung

Implementierung, Tests und Dokumentation haben getrennte Schreibbereiche.
Befunde gehen an die Rolle zurück, die den betroffenen Bereich verantwortet.

## 5. Nachvollziehbarkeit

Entscheidungen werden in ADRs dokumentiert; Änderungen gehören zu einem Task.
Gate-Befunde nennen Prüfkommando, Ergebnis und betroffene Dateien. Dauerhafte
Nachweise liegen unter `docs/nachweise/`.

## 6. Projektlokale Werkzeuge

Node.js und npm bilden den Laufzeit- und Paketmanager-Stack. TypeScript wird
mit `strict` geprüft; ESLint, Prettier und Vitest werden projektlokal genutzt.
Globale Installationen sind nicht zulässig.

## 7. Keine Gate-Manipulation

Tests, Schwellenwerte oder Hooks werden nicht übersprungen oder abgeschwächt,
um einen Lauf grün erscheinen zu lassen. Ein nicht ausführbarer Gate wird
offen gemeldet und nicht als bestanden dargestellt.

## 8. Bewusste Kompromisse

Ein dokumentierter Kompromiss benennt seine Grenze, den Grund und die
Bedingung, unter der er neu bewertet wird. Nicht gemessene Verbesserungen
werden nicht als Zahlen behauptet.
