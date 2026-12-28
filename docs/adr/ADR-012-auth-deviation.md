# ADR-012 - Optionale Authentifizierung als bewusste Abweichung

## Datum und Autor

- **Datum:** 2026-12-17
- **Autor:** Governance

## Task-ID

`TASK-26`

## Status

`superseded` durch [ADR-017](ADR-017-auth-verpflichtend.md).

## Kontext

`REQUIREMENTS.md` und `architecture.md` schließen Authentifizierung, Konten
und Sitzungen bisher aus (Einzelbenutzerbetrieb). Der Mensch hat am
2026-12-17 verlangt, die Auth-Funktionen der Schwesterprojekte (dort
TASK-27) auch hier umzusetzen.

Die Nummer ist 012, weil ADR-005 durch die SOAP-Library belegt ist.

## Entscheidung

Optionale Mehrbenutzer-Authentifizierung über `AUTH_MODE=session`
(Default `off`): Session-Cookie plus CSRF-Schutz, kurzlebige RS256-JWTs
vom Frontend für SOAP-Aufrufe an das Backend, Bearer-Validierung im
Backend und eine Historie pro Nutzer.

## Konsequenzen

- Im Default (`off`) bleibt die Spezifikation erfüllt.
- In `session` ändern sich das REST-Verhalten (401/403/429), die
  Sichtbarkeit der Historie und der Betrieb (Schlüssel, Seeds).
- OTLP-Auth entfällt, weil keine OTel-Kette existiert.
- Token-Exchange entfällt, weil es keinen dritten Dienst gibt.
- Die REST-Vertragsdatei und `database.md` müssen die neuen Endpunkte,
  Fehlercodes und `user_id` noch widerspiegeln.

## Alternativen

- Externer IdP/OIDC: bleibt als Migrationspfad denkbar.
- Immer aktive Auth: verworfen, weil sie die bestehenden Abnahmetests und
  die Spezifikation im Default bräche.

## Nachtrag (TASK-46)

Die JWTs werden seit ADR-015 für gRPC-Aufrufe ausgestellt und in den
gRPC-Metadaten übergeben, nicht mehr im SOAP-Header. Die Entscheidung dieses
Records bleibt unverändert gültig.
