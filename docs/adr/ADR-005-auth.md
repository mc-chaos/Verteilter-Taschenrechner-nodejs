# ADR-005: JWT Authentication (Milestone M02)

## Entscheidung

RS256-JWTs mit 60s TTL, ausgestellt vom Frontend, audience="backend", validiert am SOAP-Endpunkt im Backend. Opaque Session-Token in PostgreSQL fuer browserseitige Auth (Cookie + CSRF).

## Kontext

Das Schwesterprojekt TASK-27 (Verteilter-Taschenrechner-Python) nutzt token-basierte Auth. Fuer das Node.js-Projekt passen wir dies an die Vier-Deployable-Architektur an: Frontend, Backend, PostgreSQL, Mosquitto.

## Alternativen, die nicht gewählt wurden

1. Pure Session-Cookie nur: Revocation moeglich, erfordert State-Synchronisation bei jedem SOAP-Call.
2. Pure JWT-only (keine Sessions): Entfällt CSRF-Schutz und Refresh-Mechanismus.
3. Beide kombiniert: Wie hier gewählt — Sessions fuer Browser/State, JWT fuer SOAP-Validierung.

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

1. User POST /api-login (username/password)
2. Backend prueft Scrypt-Hash, erzeugt Session-Eintrag in sessions Tabelle
3. Frontend setzt Set-Cookie: session=<uuid> (HttpOnly, Secure, SameSite=Strict)
4. Frontend gibt JWT im Response-Body: { token, user: {id, role} }
5. Client speichert beide: Cookie fuer serverseitige Routes, JWT fuer SOAP-Header
6. Bei jedem SOAP-Call: Backend prueft JWT Bearer-Header
7. Bei jeder state-changing REST POST: Backend prueft Session-Cookie + CSRF-Token

### Schlüsselablage

- Schlüssel-Dateien: config/jwt-keys/ (gitignored, Deployment-Infrastruktur)
- Rotation: manuell via Deployment-ADR

### Risiken

- Clock skew zwischen Frontend/Backend (< 2s Toleranz)
- MQTT-Ergebnisse müssen per user_id gefiltert werden
- Key Loss → keine neuen Tokens möglich bis Rotation
