# Abnahme-Katalog

[README](../README.md) → [docs/index.md](index.md) → **abnahme.md**

Dieser Katalog verbindet die Abnahme des verteilten Taschenrechners mit den
fachlichen Anforderungen und den dazugehörigen Nachweisen. Die verbindlichen
Akzeptanzkriterien stehen in
[REQUIREMENTS.md](requirements/REQUIREMENTS.md); Änderungen an den
Schnittstellenverträgen richten sich nach [SPECS.md](SPECS.md). Der
[Testplan](testing.md) beschreibt Testebenen und Ablage.

**Restart v2:** Die Anwendung und ihre App-Abnahmetests sind abgebaut. Die
Kriterien bleiben gültig, sind aber im aktuellen Stand nicht durch laufende
Anwendungs- oder Stacktests nachgewiesen. Ein neuer Nachweis entsteht erst
beim Neuaufbau in TASK-65.

## Fachliche Abnahme

Die Kriterien AC-1 bis AC-8 werden gegen ihre Definition in
[REQUIREMENTS.md](requirements/REQUIREMENTS.md) geprüft. Für jeden Lauf werden
der Task, der verwendete Test und dessen tatsächliches Ergebnis festgehalten.
Frühere Stack-Abnahmetests und ihr historischer Nachweis sind in
[testing.md](testing.md) und [TASK-7-Nachweis](nachweise/TASK-7.md)
beschrieben.

| Kriterium                                            | Prüfnachweis                                                                                  |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| AC-1 bis AC-8                                        | Jeweils zugehöriger Test und Ergebnis; keine Beispielwerte als ausgeführte Nachweise ausgeben |
| REST-, gRPC-, MQTT-, Datenbank- und Ergebnisverträge | Künftige Vertragstests gegen die Dateien unter `docs/specs/` |
| Asynchrone Ergebniszustellung                        | Künftiger Stack-Test des spezifizierten Ergebniswegs |
| Authentifizierung                                    | Künftige Tests gegen die bestätigten Anforderungen und Verträge |

Ein Kriterium gilt nur dann als erfüllt, wenn der konkrete Nachweis vom
bearbeiteten Stand stammt und im Task oder einem verlinkten Dokument
festgehalten ist.

## Dokumentations- und Prozessprüfung

- Betroffene Dokumente sind aktuell und über [docs/index.md](index.md)
  erreichbar.
- Die Architektur und die Verträge stimmen mit dem geprüften Verhalten
  überein. Abweichungen werden als Befund gemeldet und nicht durch die
  Abnahme-Dokumentation übergangen.
- Für Änderungen sind die zuständigen Gates und Nachweise im Task
  dokumentiert; Einzelheiten stehen in [project-start.md](project-start.md).
- Security-Aussagen sind mit
  [security.md](security.md) und den geltenden ADRs abgeglichen.

## Menschliche Prüfung

Falls ein Task eine manuelle Prüfung verlangt, hält er vorab das Szenario,
die zu prüfende Vorgabe und das verwendete Werkzeug fest. Danach werden
Ergebnis und offene Befunde dokumentiert. Nicht festgelegte Werkzeuge oder
Prüfschritte sind keine implizite Abnahmeanforderung.

## Projektbezug

Der spezifizierte Ziel-Stack umfasst TypeScript/Node.js, npm, REST, gRPC,
PostgreSQL, Mosquitto und eine WebUI über HTTPS auf Port 8150. Der vorgesehene
Betrieb von PostgreSQL und Mosquitto erfolgt mit rootless Podman. Diese
Komponenten laufen derzeit nicht als Anwendung. Weitere
Abnahmekriterien, insbesondere zusätzliche Tracing- oder Metrik-Anforderungen,
werden nur aufgenommen, wenn sie in einer bestätigten Spezifikation oder
Entscheidung stehen.
