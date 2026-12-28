# ADR-014 - Authentifizierungs-Design (Milestone M02)

> **Historischer Design- und Implementierungsstand.** Die nachfolgende
> Komponenten-/Dateiliste und die offenen Umsetzungsfragen beziehen sich auf
> den Stand vor Restart v2. Die dort aufgeführten App-Dateien wurden entfernt;
> diese ADR belegt weder ihre Existenz noch aktuell laufendes Verhalten. Die
> Auth-Anforderungen und Verträge bleiben für TASK-65 gültig.

## Task-ID

`TASK-37`

## Status

`accepted`

## Migrationshinweis

Übernommen aus `adr/ADR-auth-design.md` im Haupt-Checkout. Der Record war im
ADR-Index nicht geführt.

## 1. Komponenten und Dateien

| Area | Dateien | Zweck |
|---|---|---|
| PostgreSQL-Migrationen | `config/migrations/V002__add_users_sessions.sql` | Tabellen `users` und `sessions` |
| Backend | `src/backend/src/auth.ts` | Bearer-JWT-Validierung, Session-Check |
| Backend index | `src/backend/src/index.ts` | Middleware-Injection fuer SOAP-Endpunkt |
| Frontend Auth | `src/frontend/src/auth.ts` | Login/Logout Handler, Cookie-Management |
| Frontend app | `src/frontend/src/app.ts` | Neue Routen `/api/login`, `/api/logout`, `/api/session` |
| Frontend Session | `src/frontend/src/session-store.ts` | Session-Speicher (PG-backupiert) |
| JWKS/Discovery | `src/frontend/src/jwks.ts` | JWKS-Endpoint und OpenID Discovery |
| CSRF-Middleware | `src/frontend/middleware/csrf.ts` | CSRF-Token Validierung |
| Tests | `tests/unit/backend/auth.test.ts`, `tests/unit/frontend/auth.test.ts` | Unit-Tests |

## 2. Datenmodell und Migrationen

### users Tabelle (V002)

```sql
CREATE TABLE users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('user', 'admin')),
  password_hash BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### sessions Tabelle (V002)

```sql
CREATE TABLE sessions (
  id UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
```

### Indizes (V002)

```sql
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_token_hash ON sessions(token_hash);
```

### user_id an results (V003 - optional, backward-compatible)

- ALTER TABLE calculation ADD COLUMN user_id BIGINT REFERENCES users(id);
- nullable, default null fuer bestehende Rows
- Bei authentifiziertem User: Backend schreibt user_id aus der Session

## Offene Fragen (TASK-37)

Die folgenden Angaben widersprechen dem aktuellen Code. Sie wurden nicht
stillschweigend geändert; der Record bleibt als Design-Stand erhalten.

- Migration: Das Dokument nennt
  `config/migrations/V002__add_users_sessions.sql`; im Repository liegt
  `config/migrations/V002__auth.sql`.
- Frontend: `src/frontend/src/auth.ts`, `session-store.ts` und `jwks.ts`
  existieren nicht. Der Code ist aufgeteilt, u. a. in `auth-jwt.ts`,
  `auth-jwks.ts`, `auth-csrf.ts`, `auth-password.ts` und
  `auth-session-store.ts`; die Routen stehen in `app.ts`.
- CSRF: Statt `src/frontend/middleware/csrf.ts` gibt es
  `src/frontend/src/auth-csrf.ts`.
- Backend: Statt `src/backend/src/auth.ts` gibt es `auth-verify.ts`.
- Tests: Die genannten Dateien `tests/unit/backend/auth.test.ts` und
  `tests/unit/frontend/auth.test.ts` existieren nicht; vorhanden sind u. a.
  `tests/unit/backend/auth-verify.test.ts` und mehrere
  `tests/unit/frontend/auth-*.test.ts`.
- Offen: Sollen Tabelle und Abschnitte auf den aktuellen Code nachgezogen
  werden, oder bleibt dieser Record ein historischer Design-Stand?

## Nachtrag (TASK-46)

Die Middleware hängt seit ADR-015 am gRPC-Dienst des Backends statt am
SOAP-Endpunkt. Die Tabelle oben bleibt als Design-Stand erhalten.
