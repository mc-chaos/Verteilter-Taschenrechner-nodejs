# Fachliche Anforderungen — Verteilter-Taschenrechner-nodejs

[README](../../README.md) → [Dokumentationsindex](../index.md) →
**REQUIREMENTS.md**

## Zweck und Geltungsbereich

Diese Spezifikation beschreibt einen lokalen, verteilten Taschenrechner für
Ganzzahlen. Fachliche Anforderungen und Schnittstellenverträge gelten für
Frontend, Backend, PostgreSQL und Mosquitto. Projektbezogene Umsetzungs- und
Betriebsabweichungen sind in [ADRs](../adr/README.md) festgehalten.

Die fachliche Quelle spezifiziert Verhalten, aber nicht jede Implementierungs-
oder Betriebseinzelheit. Nicht belegte Anforderungen werden nicht ergänzt.

## System und Datenfluss

Vier Deployables bilden das System:

1. **Frontend**: liefert eine einfache HTML/JavaScript-Oberfläche, nimmt
  Berechnungsanfragen über REST entgegen, ruft das Backend über gRPC auf,
  liest den Verlauf direkt aus PostgreSQL und empfängt MQTT-Ergebnisse.
2. **Backend**: führt die Berechnung aus, schreibt den Datensatz in PostgreSQL,
    veröffentlicht das Ergebnis über MQTT und quittiert den gRPC-Aufruf.
3. **PostgreSQL**: speichert jeden berechneten Datensatz dauerhaft.
4. **Mosquitto**: transportiert Ergebnisse vom Backend zum Frontend.

Die Weboberfläche ist kein eigener Dienst. Der Browser erhält das aktuelle
Ergebnis ausschließlich über MQTT → Frontend → REST-Polling. Der gRPC-Aufruf
liefert nur eine Annahmebestätigung, niemals das Ergebnis. Der Verlauf wird
direkt aus PostgreSQL gelesen und nicht aus MQTT rekonstruiert.

Beide Anwendungsdienste verwenden Node.js und Express. Die Weboberfläche ist
Plain HTML/JavaScript ohne UI-Framework oder eigenen Build-Schritt; die
Anwendungsworkspaces verwenden TypeScript mit `strict` gemäß Projektvorgabe.

## Funktionale Anforderungen

- **FR-01 — Eingabe:** Zwei Operanden und genau einer der Operatoren `+`, `-`,
  `*`, `/` werden angeboten.
- **FR-02 — Wertebereich:** Operanden sind ganze Zahlen von 1 bis 9999.
  `0` ist als Operand ungültig.
- **FR-03 — Validierung:** Leere, nichtnumerische oder außerhalb des Bereichs
  liegende Operanden sowie fehlende oder unbekannte Operatoren werden
  zurückgewiesen, bevor das Backend aufgerufen wird. Die Oberfläche zeigt eine
  Meldung.
- **FR-04 — Division:** Ganzzahldivision; der Rest wird verworfen, also
  `7 / 2 = 3`.
- **FR-05 — Ergebnisbereich:** Subtraktion darf negativ sein (`3 - 7 = -4`).
  Berechnungen verwenden mindestens 64-Bit-Kapazität; innerhalb der Eingaben
  entsteht kein Überlauf.
- **FR-06 — Anfrageweg:** Die Oberfläche sendet REST an das Frontend; dieses
  leitet Operanden und Operator per gRPC an das Backend weiter. Die gRPC-Antwort
  ist ausschließlich eine Bestätigung.
- **FR-07 — Speicherung:** Das Backend speichert Operanden, Operator,
  Ergebnis und Zeitstempel in PostgreSQL.
- **FR-08 — Ergebnisweg:** Das Backend veröffentlicht das Ergebnis per MQTT;
  das Frontend abonniert das Topic und hält das neueste Ergebnis im Speicher.
- **FR-09 — Polling:** Nach dem Absenden fragt die Oberfläche alle 500 ms den
  REST-Endpunkt für das Ergebnis ab. Sie beendet das Polling beim Eingang des
  neuen Ergebnisses oder nach 10 Sekunden.
- **FR-10 — Timeout:** Ohne Ergebnis nach 10 Sekunden zeigt die Oberfläche
  exakt: „Keine Antwort vom Backend — bitte erneut versuchen." Die Oberfläche
  schreibt keinen Datensatz und verändert den Verlauf nicht.
- **FR-11 — Ergebnisanzeige:** Das Ergebnis erscheint unter den Eingabefeldern.
- **FR-12 — Verlauf:** Der Verlauf zeigt höchstens die letzten 10 Ergebnisse,
  neueste zuerst, einschließlich Ausdruck wie `3 + 4 = 7`.
- **FR-13 — Aktuelles Ergebnis:** Der Verlauf schließt das gerade unter den
  Eingaben angezeigte Ergebnis aus. Bei weniger Einträgen werden alle
  verfügbaren angezeigt.
- **FR-14 — Verlaufsquelle:** Bei jeder Aktualisierung wird PostgreSQL gelesen.
  Der Verlauf wird weder aus MQTT gebildet noch neustartübergreifend
  zwischengespeichert.
- **FR-15 — Neustart:** Der Verlauf bleibt nach dem Neustart aller Prozesse
  erhalten. Ein aktuelles Ergebnis wird nach Neustart nicht angezeigt.
- **FR-16 — Fehlerisolation:** Ein nicht verfügbarer MQTT-Broker oder ein
  nicht verfügbares Backend verhindert weder den Start des Frontends noch die
  Anzeige des vorhandenen Verlaufs.

## Daten und Betriebsgrenzen

- Gespeichert werden Operand A, Operand B, Operator, Ergebnis und Zeitstempel;
  Aufbewahrung ist unbegrenzt.
- Authentifizierung ist verpflichtend. Nutzerkonten, Sitzungen und
  Nutzerkennungen gehören zum Betrieb; IP-Adressen werden nicht gespeichert,
  Audit-Logs gibt es nicht. Prozessausgaben gehen nach stdout.
- Mehrbenutzerbetrieb mit Login; Berechnungen weiterhin sequenziell und
  ungefähr höchstens eine pro Sekunde.
- Das Ergebnis soll spätestens eine Sekunde nach dem Absenden sichtbar sein.
- Lokal auf Linux, über einen Startbefehl. Im Betrieb ist kein Internetzugriff
  vorgesehen; Komponenten binden an localhost.
- Es werden keine zusätzlichen Verfügbarkeits-, Latenz-, Redundanz- oder
  Backup-Ziele festgelegt.
- Nicht gewünscht sind Dezimal-/Gleitkomma-Arithmetik, zusätzliche
  Operationen,
  Suche, Filter, Export, weitere Sprachen,
  Cloudbetrieb, Speicherung des aktuellen Ergebnisses nach Neustart,
  Auditlogging, Analytics, Telemetrie und E-Mail-Eskalation.
- Die Oberfläche ist deutschsprachig und bietet zwei Operandenfelder, eine
  Operatorauswahl, ein Absendeelement, ein Ergebnisfeld unterhalb der Eingaben
  und einen Verlaufsblock. Ihre Zustände sind idle, wartend („Rechnet …“),
  Ergebnis und Fehler. Internationalisierung ist nicht vorgesehen.
- Die Anwendung läuft lokal auf Linux; alle Komponenten binden an localhost.

## Schnittstellenverträge

Die maschinenlesbaren und detaillierten Verträge stehen in
[`docs/specs/`](../specs/):

- [REST](../specs/rest.yaml): Browser ↔ Frontend.
- [gRPC/Proto](../specs/calculator.proto): Frontend → Backend.
- SOAP/WSDL: abgelöst durch gRPC (ADR-015);
  Altvertrag, wird in TASK-46 entfernt.
- [MQTT](../specs/mqtt.md): Backend → Mosquitto → Frontend.
- [Ergebnis-Payload](../specs/result.schema.json): gemeinsame JSON-Struktur.
- [Datenbank](../specs/database.md): Schreiben durch Backend, Lesen durch
  Frontend.

PostgreSQL verwendet Unix-Socket mit Trust-Authentifizierung und ohne Passwort.
MQTT bleibt unter `127.0.0.1:1883`. Diese Verträge werden durch die
Betriebsform nicht geändert.

## Akzeptanzkriterien

- **AC-1:** Eingabe `3`, `4` und `+` zeigt `7` unter den Eingaben innerhalb
  einer Sekunde.
- **AC-2:** Der Verlauf zeigt bis zu zehn jüngste Ergebnisse, neueste zuerst,
  im Format `a op b = c` und schließt das aktuelle Ergebnis aus.
- **AC-3:** `0`, `10000`, `abc` und ein leeres Feld werden mit einer Meldung
  abgewiesen; es wird kein Datenbankeintrag erzeugt.
- **AC-4:** `7 / 2` ergibt `3`.
- **AC-5:** `3 - 7` ergibt `-4`.
- **AC-6:** Bei gestopptem Backend erscheint nach zehn Sekunden die
  Timeout-Meldung; der vorhandene Verlauf bleibt unverändert sichtbar.
- **AC-7:** Nach vollständigem Neustart bleibt der Verlauf unverändert und
  es wird kein aktuelles Ergebnis angezeigt.
- **AC-8:** Ergebnisse gelangen ausschließlich über MQTT zum Frontend. Bei
  gestopptem MQTT-Broker wird kein Ergebnis angezeigt, während
  Datenbankeinträge weiterhin geschrieben werden.

## Explizit nicht festgelegt

Die Quelle legt keine konkreten Validierungstexte außer der Timeout-Meldung,
keine Darstellungssymbole für Multiplikation/Division, keine
Tausendertrennzeichen, keine Tastaturbedienungs- oder Layoutdetails und keine
zusätzlichen Verfügbarkeitsziele fest. Solche Entscheidungen dürfen nicht als
bereits spezifizierte Anforderungen ausgegeben werden.
