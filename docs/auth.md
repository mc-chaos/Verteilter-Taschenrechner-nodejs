# Authentifizierung und Mehrbenutzerbetrieb

[README](../README.md) → [docs/index.md](index.md) → **auth.md**

Die Authentifizierung ist optional. Sie ist im Default aus und wird nur
über `AUTH_MODE=session` aktiviert. Die Abweichung von der Spezifikation
ist in [ADR-012](adr/ADR-012-auth-deviation.md) begründet.

## 1. Zweck und Modi

- `AUTH_MODE=off` (Default): bisheriges Verhalten im Einzelbenutzerbetrieb.
- `AUTH_MODE=session`: aktiviert alles Weitere in diesem Dokument.

## 2. Endpunkte

- `POST /api/login`
- `POST /api/logout`
- `GET /api/session`
- `GET /auth/jwks`
- `GET /.well-known/openid-configuration`

Im Off-Modus liefern die `/api`-Auth-Routen 404.

## 3. Cookies und CSRF

- Session-Cookie `session`: HttpOnly, SameSite=Lax, Path=/; Secure nur per
  Konfiguration.
- CSRF als Double-Submit-Cookie `csrf` plus Header `X-CSRF-Token` bei
  POST/PUT/DELETE unter `/api/`.
- Der Login prüft zusätzlich den Origin.

## 4. Tokens

- RS256-JWT mit Header `typ` `at+jwt` und `kid`.
- Claims: `iss`, `sub`, `aud=backend`, `iat`, `exp` (Default 60 s),
  `jti=requestId`.
- Pro SOAP-Aufruf neu erzeugt.
- Das Backend prüft Signatur, `alg` RS256, `kid`, `typ`, `aud`, `iss`,
  `iat`/`nbf` mit Toleranz, `exp` und eine Lebensdauer-Obergrenze.

## 5. Datenhaltung

- `users`: `username` eindeutig, Passwort-Hash, Rolle.
- `sessions`: nur der SHA-256 des Tokens, Ablauf.
- `calculation.user_id`.
- Eine Session pro Nutzer; abgelaufene Sessions werden bereinigt.

## 6. Per-User-Ergebnis und Historie

- Der MQTT-Vertrag bleibt unverändert.
- Das Frontend ordnet das Ergebnis über die `requestId` dem auslösenden
  Nutzer zu.
- `/api/result` und `/api/history` liefern in `session` nur Daten des
  angemeldeten Nutzers; ohne Session antworten sie mit 401.

## 7. Schlüssel

`scripts/gen-jwt-keys.sh` erzeugt einmalig ein RS256-Paar unter
`config/jwt-keys/` (nicht versioniert). Fehlende Schlüssel führen zu einem
klaren Abbruch.

## 8. Seeds

`scripts/seed-users.sh` legt einen Admin nur an, wenn
`SEED_ADMIN_USERNAME` und `SEED_ADMIN_PASSWORD` gesetzt sind und er fehlt.

## 9. Konfiguration

Keine echten Werte; die folgende Tabelle nennt nur Variablen und Defaults.

| Variable | Default |
|---|---|
| `AUTH_MODE` | `off` |
| `SESSION_TTL_MINUTES` | `480` |
| `SESSION_COOKIE_SECURE` | `false` |
| `JWT_ISSUER` | `http://localhost:8080` |
| `JWT_TTL_SECONDS` | `60` |
| `JWT_SIGNING_KEY_PATH` | — |
| `JWT_PUBLIC_KEY_PATH` | — |
| `JWT_KEY_DIR` | — |
| `SEED_ADMIN_USERNAME` | — |
| `SEED_ADMIN_PASSWORD` | — |

## 10. Sicherheitsgrenzen

- Loopback-Betrieb.
- Keine Passwort-Recovery.
- Kein Admin-UI.
- Rate-Limit für den Login.
- Keine Telemetrie.
