# Meilenstein-Abschluss

[README](../README.md) → [docs/index.md](index.md) →
**post-finish.md**

Diese Prüfliste unterstützt den Rückblick nach einem Meilenstein. Sie ergänzt
den Task- und Gate-Ablauf, ersetzt ihn aber nicht und setzt keine
automatische Abschlussrunde voraus.

## Startbedingungen

Ein Abschlussreview ist sinnvoll, wenn die zugehörigen Tasks beendet sind und
ihre Nachweise im Backlog oder unter `docs/nachweise/` vorliegen. Der genaue
Meilensteinstatus und Abschlussprozess richten sich nach dem Backlog und
[project-start.md](project-start.md).

## Prüffelder

Prüfe nur Aussagen, die durch aktuelle Quellen oder Nachweise belegt werden:

- **Architektur:** Stimmen Komponenten und Datenflüsse mit
  [PROJECT.md](PROJECT.md) und den Verträgen überein?
- **Schnittstellen:** Sind REST-, gRPC-, MQTT-, Datenbank- und
  Ergebnis-Payload-Verträge sowie ihre Tests konsistent?
- **Betrieb und Sicherheit:** Sind HTTPS, Authentifizierung und der rootless
  Podman-Betrieb der Infrastruktur mit den geltenden ADRs abgeglichen?
- **Qualität:** Sind betroffene Vitest-, Robot-Framework- und Projektprüfungen
  mit tatsächlichen Ergebnissen nachgewiesen?
- **Dokumentation:** Sind die betroffenen Themen-Dokumente im
  [Index](index.md) erreichbar?
- **Vereinfachungen:** Sind Vorschläge als Vorschläge gekennzeichnet und nicht
  als bestätigte Produktentscheidung dargestellt?

## Befunde und Ergebnis

Jeder Befund oder Folgeschritt wird als Task mit prüfbarem Ergebnis
festgehalten. Architektur- oder Produktentscheidungen folgen dem
[ADR-/PDR-Prozess](adr/README.md) beziehungsweise
[pdr/README.md](pdr/README.md). Offene Befunde werden nicht als erledigt
beschrieben.

Im Abschlussvermerk stehen der geprüfte Stand, Quellen, tatsächlich
ausgeführte Prüfungen und offene Punkte. Nicht ausgeführte Prüfungen werden
als solche benannt.
