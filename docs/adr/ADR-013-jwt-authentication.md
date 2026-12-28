# ADR-013 - JWT Authentication (Milestone M02)

> Die Auth-Entscheidung bleibt Teil des Zielstands. Die in diesem Record
> beschriebenen App-Pfade und ihre Laufzeitimplementierung wurden mit
> Restart v2 abgebaut; der Record ist kein Nachweis eines laufenden Auth-Flows.

## Task-ID

`TASK-37`

## Status

`accepted`

## Migrationshinweis

Übernommen aus `adr/ADR-005-auth.md` und der bisherigen Datei
`docs/adr/ADR-005-auth.md` im Haupt-Checkout. Beide Fassungen stimmen bis auf
die Schreibweise der Umlaute und die Login-Route überein. Die Route wurde
gegen `src/frontend/src/app.ts` geprüft: dort lauten die Endpunkte
`/api/login`, `/api/logout` und `/api/session`. Die Variante `/api-login`
war fehlerhaft und wurde nicht übernommen.

## Entscheidung

RS256-JWTs mit 60s TTL, ausgestellt vom Frontend, audience="backend",
validiert am SOAP-Endpunkt im Backend. Opaque Session-Token in PostgreSQL für
browserseitige Auth (Cookie + CSRF).

## Kontext

Das Schwesterprojekt TASK-27 (Verteilter-Taschenrechner-Python) nutzt
token-basierte Auth. Für das Node.js-Projekt passen wir dies an die
Vier-Deployable-Architektur an: Frontend, Backend, PostgreSQL, Mosquitto.

## Alternativen, die nicht gewählt wurden

1. Pure Session-Cookie nur: Revocation möglich, erfordert
  State-Synchronisation bei jedem SOAP-Call.
2. Pure JWT-only (keine Sessions): Entfällt CSRF-Schutz und
  Refresh-Mechanismus.
3. Beide kombiniert: Wie hier gewählt — Sessions für Browser/State, JWT für
  SOAP-Validierung.

## Design

### JWT Claims (RS256)

```json
{
  "sub": user.id,
  "aud": "backend",
  "iss": "frontend-origin",
  "iat": numericDate,
  "exp": numericDate + 60
}
```

### Sitzungsablauf

1. User POST /api/login (username/password)
2. Backend prüft Scrypt-Hash, erzeugt Session-Eintrag in sessions Tabelle
3. Frontend setzt Set-Cookie: session=<uuid> (HttpOnly, Secure,
  SameSite=Strict)
4. Frontend gibt JWT im Response-Body: { token, user: {id, role} }
5. Client speichert beide: Cookie für serverseitige Routes, JWT für
  SOAP-Header
6. Bei jedem SOAP-Call: Backend prüft JWT Bearer-Header
7. Bei jeder state-changing REST POST: Backend prüft Session-Cookie +
  CSRF-Token

### Schlüsselablage

- Schlüssel-Dateien: config/jwt-keys/ (gitignored, Deployment-Infrastruktur)
- Rotation: manuell via Deployment-ADR

### Risiken

- Clock skew zwischen Frontend/Backend (< 2s Toleranz)
- MQTT-Ergebnisse müssen per user_id gefiltert werden
- Key Loss → keine neuen Tokens möglich bis Rotation

## Nachtrag (TASK-46)

Der Transport des Bearer-JWT ist seit ADR-015 gRPC statt SOAP: Das Token
liegt in den gRPC-Metadaten statt im SOAP-Header. Die Entscheidung dieses
Records — RS256-JWT, 60 s TTL, `aud=backend`, Validierung im Backend —
bleibt unverändert gültig.
