# Kommunikation und Übergabe

[README](../README.md) → [docs/index.md](index.md) →
**communication.md**

Dieses Dokument fasst die für die Zusammenarbeit relevanten Regeln zusammen.
Verbindlich sind [AGENTS.md](../AGENTS.md) und der
[Workflow](workflow.md).

## Agent-Bus

Der Agent-Bus dient dem asynchronen Nachrichtenaustausch zwischen
Orchestrator-Sitzungen. Nachrichten warten auf die jeweilige Ziel-Sitzung;
größere, dauerhafte Inhalte gehören in das Repository und werden in einer
Nachricht nur über ihren Pfad referenziert.

Eine Nachricht mit dem Betreff „Ping“ wird mit „Pong“ und einer kurzen
Erreichbarkeitsbestätigung beantwortet. Ein „Pong“ wird nicht beantwortet.
Diese Regel gilt gemäß [AGENTS.md](../AGENTS.md).

Keine Zugangsdaten, Tokens oder sonstige vertrauliche Werte in Bus-Nachrichten
aufnehmen. Der Bus ist kein Ersatz für die Ablage von Task-Entscheidungen,
Abnahmekriterien oder Gate-Nachweisen: Diese gehören in den zuständigen
Backlog-Task.

## Fragen und Council

Fragen, die den Fortgang blockieren, werden dem zuständigen Orchestrator
gemeldet. Für einen notwendigen Council-Aufruf gelten ausschließlich die
Regeln in [AGENTS.md](../AGENTS.md); diese Seite führt keinen separaten
Abstimmungsprozess ein.

## Übergabe

Bei einer Übergabe gehören mindestens folgende Informationen in den dafür
vorgesehenen Backlog-Task:

- aktueller Task- und Gate-Stand,
- geänderte Dateien und vorhandene Nachweise,
- nächste Schritte und offene Entscheidungen,
- bekannte Risiken sowie die noch auszuführenden Prüfungen.

Die Ablage und Zuständigkeit für eine Sitzungshandover richten sich nach
[AGENTS.md](../AGENTS.md). Diese Dokumentation ist keine Erlaubnis, eine
zusätzliche Übergabedatei anzulegen.
