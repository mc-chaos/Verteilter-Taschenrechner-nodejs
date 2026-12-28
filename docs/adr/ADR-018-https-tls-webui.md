# ADR-018: HTTPS/TLS für die WebUI

> Die HTTPS/TLS-Entscheidung bleibt Teil des Zielstands. Zertifikatsgenerator,
> Laufzeitkonfiguration und WebUI-Implementierung wurden mit Restart v2
> abgebaut; dieser ADR beschreibt keine derzeit verfügbare HTTPS-WebUI.

## Datum und Autor

- **Datum:** 2026-12-21
- **Autor:** Governance

## Task-ID

`TASK-52`

## Status

`accepted`

## Kontext

Die Direktive des Menschen vom 2026-12-21 verlangt verschlüsselten Zugriff
auf die WebUI. Bisher wurde das Frontend über HTTP auf Loopback und Port
8150 bereitgestellt.

## Entscheidung

- Die WebUI und die Frontend-REST-Schnittstelle werden ausschließlich über
  HTTPS angeboten. Port 8150 bleibt bestehen.
- Für die Entwicklung erzeugt `scripts/gen-tls-cert.sh` ein selbstsigniertes
  Zertifikat unter `config/tls/`; dieser Pfad wird nicht versioniert.
- Im Betrieb stammen Zertifikat und privater Schlüssel aus den durch
  `TLS_CERT_PATH` und `TLS_KEY_PATH` bezeichneten Dateien.
- `setup.sh` erzeugt das Entwicklungszertifikat.

## Konsequenzen

- Die WebUI-URL verwendet HTTPS. Das Zertifikat der lokalen Entwicklung ist
  selbstsigniert.
- `JWT_ISSUER` bleibt als Token-Identifier unverändert; sein Wert bezeichnet
  nicht das Transportprotokoll der WebUI.
- Stack- und Robot-Tests müssen HTTPS mit dem selbstsignierten
  Entwicklungszertifikat berücksichtigen.
- Zertifikat und Schlüssel dürfen nicht versioniert oder offengelegt werden.

## Alternativen

- **TLS-Terminierung durch einen Reverse-Proxy:** verworfen, weil sie für den
  lokalen Stack einen zusätzlichen Dienst voraussetzen würde.
- **HTTP beibehalten:** verworfen, weil die Direktive verschlüsselten
  WebUI-Zugriff verlangt.

## Referenzen

- [ADR-016: WebUI-Port 8150](ADR-016-webui-port-8150.md)
- [Authentifizierung und Mehrbenutzerbetrieb](../auth.md)
