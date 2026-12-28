# ADR-002: PostgreSQL und Mosquitto in rootless Podman

> Die Infrastrukturentscheidung bleibt Teil des Zielstands. PostgreSQL-,
> Mosquitto- und Betriebsartefakte wurden mit Restart v2 abgebaut; dieser
> akzeptierte ADR belegt keine aktuell laufenden Container oder Konfigurationen.

## Datum und Autor

- **Datum:** 2026-12-09
- **Autor:** Governance

## Task-ID

`TASK-1`

## Status

`accepted`

## Kontext

Die Referenz beschreibt PostgreSQL und Mosquitto als lokale Prozesse. Auf dem
Host fehlen Root-Rechte und dedizierte Service-User. Das PostgreSQL-Image ist
lokal vorhanden; das Mosquitto-Image kann abgerufen werden. Die Applikationen
bleiben Host-Prozesse.

## Entscheidung

PostgreSQL und Mosquitto laufen in rootless Podman-Containern. Die
Anwendungsschnittstellen bleiben unverändert: PostgreSQL wird über den
Unix-Socket mit Trust-Authentifizierung und ohne Passwort angesprochen;
Mosquitto stellt MQTT unter `127.0.0.1:1883` bereit. Persistente Daten und
Konfiguration werden über projektlokale Ablagen angebunden. Migrationen und
Mosquitto-Konfiguration liegen in `config/`; Betriebsaktionen erfolgen über
`scripts/`.

## Konsequenzen

- Positiv: Beide Infrastrukturprozesse benötigen keine Root-Rechte oder
  systemweiten Service-User.
- Negativ: Podman und Container-Lifecycle werden zusätzliche Betriebsvoraus-
  setzungen; der Mosquitto-Image-Abruf benötigt beim Einrichten Netzwerkzugriff.
- Risiken: Socket-Berechtigungen, Bind-Mounts und persistente Daten müssen für
  rootless Betrieb korrekt eingerichtet und geprüft werden.

## Betriebsfallen

### SELinux-Labels auf Bind-Mounts

Auf Fedora mit SELinux müssen gemountete Host-Verzeichnisse für den
Containerzugriff passend relabelt werden. Für ein einzelnes Containerziel
verwendet der Bind-Mount `:Z` (privates Label); wenn mehrere Container dasselbe
Verzeichnis verwenden, `:z` (gemeinsam nutzbares Label). Das betrifft
insbesondere PostgreSQL-Socket- und Datenverzeichnis sowie gemeinsam
eingebundene Konfigurationen. Ohne passendes Label kann SELinux den Zugriff
verweigern: im Container tritt `Permission denied` auf, PostgreSQL kann
Daten-/Socketdateien nicht öffnen oder anlegen und der Container startet
gegebenenfalls nicht erfolgreich. Nur die benötigten Projektverzeichnisse
labeln, nicht pauschal System- oder ganze Home-Verzeichnisse.

### Länge des PostgreSQL-Unix-Socket-Pfads

Ein Unix-Socket-Pfad darf höchstens 107 Bytes belegen; das abschließende
NUL-Byte belegt das 108. Byte des `sun_path`-Felds. Die PostgreSQL-Socketdatei
heißt `.s.PGSQL.<port>`. Deshalb gilt:

```text
L = byte_length(absolute_socket_directory + "/.s.PGSQL." + port)
L <= 107
```

Die langen Worktree-Pfade dieses Projekts sind für den Socket zu tief. Das
Socket-Verzeichnis muss unter der Git-Wurzel des Haupt-Checkouts liegen, nicht
unter dem Worktree, zum Beispiel im projektlokalen Laufzeitbereich. Für die
konkrete absolute Pfadangabe die Byte-Länge (nicht Zeichenanzahl) prüfen:

```bash
socket_dir=/absoluter/pfad/zum/haupt-checkout/var/pgsocket
port=55432  # durch den tatsächlich konfigurierten PostgreSQL-Port ersetzen
socket_path="$socket_dir/.s.PGSQL.$port"
bytes=$(LC_ALL=C printf '%s' "$socket_path" | wc -c)
printf 'Socket-Pfad: %s Bytes\n' "$bytes"
test "$bytes" -le 107
```

## Alternativen

- Host-Prozesse — verworfen, weil keine Service-User bereitgestellt werden
  können und kein Root-Zugriff vorhanden ist.
- PostgreSQL und Mosquitto beide im Container mit TCP-Zugriff — verworfen,
  weil PostgreSQL-Vertrag den Unix-Socket mit Trust-Authentifizierung
  festlegt.
- Vollständige Containerisierung einschließlich Anwendungen — verworfen, weil
  die Applikationsprozesse auf dem Host laufen sollen.

## Referenzen

- [PostgreSQL-Vertrag](../specs/database.md)
- [MQTT-Vertrag](../specs/mqtt.md)
- [Sicherheitsregeln](../security.md)
- [Podman-Dokumentation zu Volume-Labels](https://docs.podman.io/en/latest/markdown/podman-create.1.html)
