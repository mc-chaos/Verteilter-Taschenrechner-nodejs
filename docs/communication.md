# Kommunikation und Übergabe

[README](../README.md) → [docs/index.md](index.md) →
**communication.md**

Dieses Dokument fasst Agent-Bus, Council, Fragen an den Menschen und
Übergaben zusammen. Verbindlich sind [AGENTS.md](../AGENTS.md) und der
[Workflow](workflow.md).

## Agent-Bus

Der Agent-Bus ist die gemeinsame, asynchrone Ablage für Nachrichten zwischen
Orchestrator-Sitzungen in Workroot und Projekten. Eine Nachricht wartet, bis
die Ziel-Sitzung sie liest. Eine Nachricht mit dem Betreff „Ping“ wird mit
„Pong“ und einer kurzen Erreichbarkeitsbestätigung beantwortet; ein „Pong“
wird nicht beantwortet. Der Orchestrator prüft den Bus zu Rundenbeginn und vor
Rundenende mit `bus_recv`.

### Sparsame Nutzung

Nachrichten bleiben kurz. Große Inhalte gehören als Dokument ins Repository,
nicht in die Nachricht. Über `bus_put_doc` abgelegte Bus-Dokumente und `.bus/`
sind Laufzeitzustand und werden nicht versioniert. Rundrufe erreichen mehrere
Sitzungen und werden sparsam eingesetzt. Task-Entscheidungen, Abnahmekriterien
und Gate-Nachweise gehören in den Backlog-Task.

### Nachricht an den Menschen

Der Mensch wird mit `bus_send` und `to: "Mensch"` erreicht. Die Nachricht wird
unter `.bus/inbox/Mensch/` abgelegt und löst eine ntfy-Benachrichtigung auf dem
Handy aus. Nur Nachrichten an den Menschen werden zugestellt; Rundrufe und
normale Projektnachrichten lösen keine Benachrichtigung aus.

- Die Ticket-ID ist Pflicht: im Betreff oder Text, bei `kind: task` und
  `kind: event` zusätzlich im Feld `task`.
- Die Nachricht muss kurz und entscheidbar sein.
- Keine Secrets in Bus-Nachrichten; die ntfy-Benachrichtigung verlässt den
  Rechner.

### Council

Der Council-Busmechanismus ist ein Rundruf mit `bus_send`, `to: "*"`, und
`kind: "message"`; Rundrufe werden unter `inbox/_all/` zugestellt. Antworten
gehen an den Fragesteller mit dem Betreff
`Re: Council <Frage-ID>: ja|nein|enthaltung`. Rundrufe werden sparsam
eingesetzt. Die verbindliche Regel steht in [AGENTS.md](../AGENTS.md),
Abschnitt 0 „Council-Voten“; dieses Dokument legt keine weitere
Abstimmungsordnung fest.

### Fragen und Entscheidungen

Fragen, Entscheidungen und Ausnahmen an den Menschen verwenden die IDs `Q`,
`E` und `A` und werden zusätzlich zum Chat als Backlog-Task mit Assignee
`Mensch` erfasst. Details stehen in [AGENTS.md](../AGENTS.md), Abschnitt 4,
und im
[Task-Management, Abschnitt 6](task-management.md#6-fragen-und-entscheidungen-an-den-menschen).

### Projekt-Plugin und optionale Automatisierung

Das Projekt liefert `.opencode/plugins/bus-watcher/` mit. Nach dem Laden durch
den Host beobachtet das Plugin das eigene Postfach und stellt neue Nachrichten
als Prompt in die Sitzung zu. Der Cursor bleibt beim Empfänger;
`.bus/delivered/` verhindert eine Doppelzustellung. `/compact`-Bestellungen
werden über die Sitzungs-API ausgeführt.

In Sitzungen mit Automatisierungswerkzeug kann zusätzlich eine
`Bus-Poll`-Automatisierung mit 15-Minuten-Trigger und Code-Mode-Aktion genutzt
werden. Sie ergänzt das Plugin und ersetzt es nicht. Details zum Bus stehen im
Skill [agent-bus](../.agents/skills/agent-bus/SKILL.md).

## Kontext und Übergabe

Der Orchestrator schätzt seinen Kontextverbrauch mit. Wenn eine Übergabe nötig
wird, meldet er sie ausdrücklich und beendet die Arbeit. Die Übergabedatei ist
`backlog/docs/uebergabe.md` (nicht `docs/uebergabe.md`); sie wird von der Rolle
`backlog` (`fast-generic`) im Auftrag des Orchestrators geschrieben. Der
Orchestrator schreibt sie nicht selbst.

Die Übergabe nennt den Stand je Task, nächste Schritte, offene Entscheidungen,
bekannte Fallen und prüfbare Befehle. Status und Gate-Voten bleiben im
Backlog-Task; es gibt keinen separaten Votum-Ordner. Die Übergabedatei ergänzt
den Task, sie ersetzt ihn nicht. Verbindliche Details stehen in
[AGENTS.md](../AGENTS.md).
