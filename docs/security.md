# Sicherheit

[README](../README.md) → [docs/index.md](index.md) → **security.md**

## Konfiguration und Zugangsdaten

- Zugangsdaten und Secrets werden nicht in Dokumentation, Quellcode,
  Commit-Nachrichten oder versionierte Konfiguration geschrieben.
- Laufzeitkonfiguration wird ausschließlich über Dateien unter `config/` und
  die Betriebsskripte verwaltet.
- Für PostgreSQL werden keine Passwörter verwendet. Verbindungen erfolgen
  ausschließlich über den Unix-Socket mit Trust-Authentifizierung.
- `PGPASSWORD`, `PGPASSFILE` und TCP-Host-Verbindungen für PostgreSQL werden
  von den Betriebsskripten abgewiesen.

## Netzwerk und Betrieb

- Mosquitto stellt MQTT auf dem IPv4-Loopback an Port 1883 bereit.
- PostgreSQL und Mosquitto laufen rootless in Podman; die Anwendungen sind
  Host-Prozesse.
- Zugangsdaten dürfen nicht als Kommandozeilenargumente übergeben werden.
- Container und Laufzeitdaten werden projektbezogen über `config/`, die
  Betriebs-Skripte und projektlokale Datenpfade verwaltet.

## Daten und Protokollierung

Die Authentifizierung ist verpflichtend; `AUTH_MODE=session` ist der
vorgesehene Default. Ein ausdrücklich gesetzter Off-Modus bleibt für
Entwicklung und Tests verfügbar. Nutzerkonten und Sitzungen werden gespeichert;
Berechnungen sind im Session-Modus einem Nutzer zugeordnet. IP-Adressen werden
nicht gespeichert, und persistente Audit-Logs sind nicht vorgesehen.
Prozessausgaben gehen nach stdout. Keine vertraulichen Werte in Logs oder
Testausgaben aufnehmen. Details stehen in [auth.md](auth.md) und den
zugehörigen ADRs.

## Skills und lokale Agentenkonfiguration

Portable Skills liegen unter `.agents/skills/` und werden in `skills-lock.json`
nachvollziehbar gepinnt. Neue Skills werden vor Verwendung geprüft.
Rechnergebundene LLM-Konfiguration gehört nicht in versionierte
Projektdateien. Schutzregeln müssen in den versionierten Projektrichtlinien
stehen und dürfen nicht nur von lokalen Einstellungen abhängen.
`.claude/` bleibt als lokale Konfiguration unversioniert; die Projektvorlage
enthält kein `.claude/`-Verzeichnis.

## Schwachstellenmeldung

Die Melderichtlinie und der vertrauliche Meldeweg über GitHub Security
Advisories stehen in der [Root-Sicherheitsrichtlinie](../SECURITY.md).
