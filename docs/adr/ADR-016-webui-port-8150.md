# ADR-016: WebUI-Port 8150 im Projektblock

## Datum und Autor

- **Datum:** 2026-12-21
- **Autor:** Governance

## Task-ID

`TASK-51`

## Status

`accepted`

## Kontext

Die Direktive des Menschen vom 2026-12-21 legt einen einheitlichen
Projekt-Portblock von 8150-8159 fest. Der Backend-gRPC-Dienst verwendet
Port 8151; der WebUI- und Frontend-HTTP-Port soll ebenfalls in diesem Block
liegen.

## Entscheidung

Die WebUI und die Frontend-HTTP-Schnittstelle verwenden Port 8150.

## Konsequenzen

- Positiv: Die Projektports liegen einheitlich im festgelegten Block.
- Die Frontend-Konfiguration, Authentifizierungs-Defaults und Dokumentation
  verwenden Port 8150.
- Der Backend-gRPC-Port bleibt auf 8151.

## Alternativen

- **Den bisherigen Port beibehalten:** verworfen, weil er außerhalb des
  festgelegten Projektblocks liegt.
- **Einen anderen Port aus 8150-8159 verwenden:** verworfen, da 8150 für die
  WebUI festgelegt ist und 8151 bereits dem Backend-gRPC-Dienst zugeordnet ist.

## Referenzen

- TASK-51: WebUI-Port auf 8150 umstellen
- [ADR-015: gRPC ersetzt SOAP](ADR-015-grpc-statt-soap.md)
