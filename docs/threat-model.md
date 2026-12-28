# Threat-Model

[README](../README.md) → [docs/index.md](index.md) →
**threat-model.md**

Dieses Dokument ist ein Arbeitsgerüst für die Sicherheitsanalyse. Es benennt
keine bereits geprüften oder akzeptierten Risiken. Quellen für die belegte
Architektur und den Betrieb sind [PROJECT.md](PROJECT.md),
[architecture.md](architecture.md), die Verträge unter `specs/` und die
[Sicherheitsregeln](security.md).

**Restart v2:** Die frühere Anwendungsimplementierung wurde abgebaut; im
Neuaufbau TASK-65 sind Backend und Frontend/WebUI wieder implementiert.
Authentifizierung und vollständige Laufzeitverdrahtung stehen noch aus. Die
Komponenten und Datenflüsse in diesem Arbeitsgerüst beziehen sich auf die
spezifizierte Zielarchitektur und müssen gegen den neu aufgebauten Stand
geprüft werden.

## Systemgrenze und Assets

Zu analysierende Komponenten und Datenflüsse werden aus der Zielarchitektur in
der Projektübersicht übernommen. Die Zielkomponenten sind Browser, Frontend,
Backend, PostgreSQL und Mosquitto. Die vorgesehenen Anwendungen laufen als
Host-Prozesse; PostgreSQL und Mosquitto werden rootless mit Podman betrieben.
Das Frontend soll die WebUI über HTTPS auf Port 8150 bereitstellen.

| Asset                             | Verarbeitung/Ort                 | Schutzbedarf und Begründung        |
| --------------------------------- | -------------------------------- | ---------------------------------- |
| Konfigurationswerte und Schlüssel | `config/`, Laufzeitkonfiguration | `{{schutzbedarf-und-begruendung}}` |
| Berechnungs- und Verlaufdaten     | Frontend, Backend, PostgreSQL    | `{{schutzbedarf-und-begruendung}}` |
| MQTT-Nachrichten                  | Backend, Mosquitto, Frontend     | `{{schutzbedarf-und-begruendung}}` |
| Agenten- und Build-Konfiguration  | Repository und Projektwerkzeuge  | `{{schutzbedarf-und-begruendung}}` |

Nicht einbezogene Bereiche: `{{bereich-und-begruendung}}`.

## Akteure und Vertrauensgrenzen

Prüfe je Akteur die tatsächlichen Fähigkeiten und Zugriffsgrenzen, statt
pauschale Annahmen zu übernehmen:

- Browsernutzer,
- lokale Prozesse und Dienste,
- Änderung an Abhängigkeiten oder Projektwerkzeugen,
- Mitwirkende und Agenten mit begrenzten Schreibbereichen.

Die Datenflussübersicht steht in [architecture.md](architecture.md) und
[PROJECT.md](PROJECT.md). Ergänze für jeden relevanten Übergang Datenart,
Richtung und Schutzmaßnahme: `{{datenfluss-und-schutz}}`.

## Komponenten und Bedrohungen

Jede Komponente der aktuellen Architektur muss erfasst werden. STRIDE kann
als Raster dienen: Spoofing, Tampering, Repudiation, Information Disclosure,
Denial of Service und Elevation of Privilege.

| ID   | Komponente/Datenfluss            | Bedrohung       | Auswirkung       | Gegenmaßnahme  | Status/Nachweis           |
| ---- | -------------------------------- | --------------- | ---------------- | -------------- | ------------------------- |
| `T1` | `{{komponente-oder-datenfluss}}` | `{{bedrohung}}` | `{{auswirkung}}` | `{{maßnahme}}` | `{{status-und-referenz}}` |

Risiken, Maßnahmen und Status werden nur nach belegter Prüfung eingetragen.
Offene Punkte erhalten einen Backlog-Task oder einen klaren Verweis darauf.

## Annahmen und Pflege

| Annahme       | Quelle/Gültigkeit            | Folge bei Wegfall |
| ------------- | ---------------------------- | ----------------- |
| `{{annahme}}` | `{{quelle-und-gueltigkeit}}` | `{{auswirkung}}`  |

Bei Änderungen an Architektur, Authentifizierung, TLS, Datenhaltung,
Nachrichtenflüssen oder Betriebsgrenzen wird geprüft, ob dieses Modell
aktualisiert werden muss. Ungeklärte Abweichungen zwischen Architekturtexten
und Verträgen werden als Befund gemeldet; dieses Modell entscheidet sie nicht.
