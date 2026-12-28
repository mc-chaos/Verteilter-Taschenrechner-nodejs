# Sicherheit

[README](../README.md) → [docs/index.md](index.md) → **security.md**

**Restart v2:** Die folgenden Betriebsgrenzen gelten für den spezifizierten
Zielstand. Laufzeitkonfiguration, App-Dienste und ihre Skripte wurden
abgebaut; dieses Dokument belegt keine aktuell laufende Rechner-Anwendung.

## Konfiguration und Zugangsdaten

- Zugangsdaten und Secrets werden nicht in Dokumentation, Quellcode,
  Commit-Nachrichten oder versionierte Konfiguration geschrieben.
- Laufzeitkonfiguration darf keine Secrets versionieren; ihre Ablage und
  Verwaltung sind für den Neuaufbau festzulegen.
- Der PostgreSQL-Zielvertrag verwendet Unix-Socket/Trust und verbietet
  Passwörter sowie TCP-Host-Verbindungen.

## Netzwerk und Betrieb

- Der Zielstand sieht Mosquitto auf IPv4-Loopback an Port 1883 vor.
- PostgreSQL und Mosquitto sind für rootless Podman vorgesehen; die
  Anwendungen für Host-Prozesse.
- Zugangsdaten dürfen nicht als Kommandozeilenargumente übergeben werden.
- Container und Laufzeitdaten sind im Zielstand projektbezogen und unterhalb
  der Git-Wurzel zu verwalten.
- Die frühere Entscheidung sieht TLS-Terminierung am Frontend auf Port 8150
  ohne vorgeschalteten Proxy vor
  ([ADR-018](adr/ADR-018-https-tls-webui.md)). Sie beschreibt keinen
  derzeitigen Dienst.
- Wird künftig ein Proxy eingeführt, muss er `X-Forwarded-For` selbst setzen
  und überschreiben. Das Frontend darf den Header nur von seinem eigenen Proxy
  akzeptieren. Spoofing-Tests sind verpflichtend; die Umsetzung erfolgt
  testgetrieben.

## Daten und Protokollierung

Authentifizierung ist im Zielstand verpflichtend; `AUTH_MODE=session` ist der
vorgesehene Default. Nutzerkonten und Sitzungen sowie die Zuordnung von
Berechnungen zu Nutzern sind in den Anforderungen und ADRs beschrieben.
IP-Adressen werden nicht gespeichert, und persistente Audit-Logs sind nicht
vorgesehen. Keine vertraulichen Werte in Logs oder Testausgaben aufnehmen.
Details stehen in [auth.md](auth.md) und den zugehörigen ADRs.

## Skills und lokale Agentenkonfiguration

Portable Skills liegen unter `.agents/skills/` und werden in `skills-lock.json`
nachvollziehbar gepinnt. Neue Skills werden vor Verwendung geprüft.
Jeder Skill hat außerdem einen Eintrag in
[docs/skills-review.md](skills-review.md) mit dem Hash aus `skills-lock.json`.
Eine Hash-Änderung erfordert einen neuen Review; ein Skill ohne Eintrag wird
nicht genutzt.
Rechnergebundene LLM-Konfiguration gehört nicht in versionierte
Projektdateien. Schutzregeln müssen in den versionierten Projektrichtlinien
stehen und dürfen nicht nur von lokalen Einstellungen abhängen.
`.claude/` bleibt als lokale Konfiguration unversioniert; die Projektvorlage
enthält kein `.claude/`-Verzeichnis.

## Schwachstellenmeldung

Die Melderichtlinie und der vertrauliche Meldeweg über GitHub Security
Advisories stehen in der [Root-Sicherheitsrichtlinie](../SECURITY.md).
