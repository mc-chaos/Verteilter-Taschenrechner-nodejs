# ADR-017 - Authentifizierung verpflichtend

## Datum und Autor

- **Datum:** 2026-12-21
- **Autor:** Governance

## Task-ID

`TASK-47`

## Status

`accepted`

## Kontext

Die Authentifizierung wurde mit [ADR-012](ADR-012-auth-deviation.md)
als optionale Abweichung vom Einzelbenutzerbetrieb eingeführt. Die
Direktive des Menschen vom 2026-12-21 verlangt, anonymen Rechnerzugriff
zu unterbinden und Authentifizierung verpflichtend zu machen.

## Entscheidung

- `AUTH_MODE=session` ist der Default.
- Der Rechnerzugriff erfordert eine Anmeldung. Ohne gültige Sitzung ist
  kein Zugriff auf den Rechner möglich.
- `AUTH_MODE=off` bleibt als ausdrücklich zu setzender Ausnahmemodus für
  Entwicklung und Tests erhalten.
- Diese Entscheidung löst ADR-012 ab; dessen historischer Text bleibt
  erhalten.

## Konsequenzen

- Der normale Start muss Authentifizierung und Schlüsselmaterial verwenden.
- Offene Rechnerzugriffe sind nur bei einer bewussten expliziten Wahl des
  Ausnahmemodus möglich.
- Die bisherige optionale Authentifizierung ist keine gültige
  Produktentscheidung mehr.

## Alternativen

- `AUTH_MODE=off` als Default beibehalten: verworfen, weil dies anonymen
  Rechnerzugriff im normalen Start zuließe.
- Authentifizierung vollständig entfernen: verworfen, weil die Direktive
  verpflichtende Authentifizierung verlangt.

## Referenzen

- [ADR-012: Optionale Authentifizierung](ADR-012-auth-deviation.md)
- [Authentifizierung und Mehrbenutzerbetrieb](../auth.md)
