---
id: TASK-26
title: T26 - Authentifizierung fuer Backend-Dienste und Mehrbenutzerbetrieb
status: In Progress
assignee: []
created_date: '2026-12-17 20:50'
updated_date: '2026-12-18 06:50'
labels: []
dependencies: []
type: feature
ordinal: 26000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Kontext
Der Mensch hat am 2026-12-17 verlangt, die im Schwesterprojekt Verteilter-Taschenrechner-Python umgesetzten Auth-Funktionen (TASK-27: Multi-User-Auth mit Rollen, per-User-Historie, abgesicherte Dienstaufrufe, OTLP-Auth) auch hier umzusetzen. Die Spezifikation schließt Authentifizierung, Konten und Sitzungen bisher aus; die Abweichung ist in ADR-012 dokumentiert und dem Menschen gemeldet.

## Umsetzung
Optionale Mehrbenutzer-Auth: AUTH_MODE=off (Default, bisheriges Verhalten) oder session. In session: users/sessions in PostgreSQL, Session-Cookie plus CSRF-Double-Submit, RS256-Bearer-JWT vom Frontend an das Backend (aud=backend, TTL 60 s, jti=requestId), user_id aus sub in calculation.user_id, per-User-Ergebnis und -Historie, Login-Rate-Limit, WebUI-Login/Logout. Nicht übernommen: OTLP-Auth (keine OTel-Kette), Token-Exchange/calcops (kein dritter Dienst), Admin-UI.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 AC-1: AUTH_MODE=off (Default) lässt REST-, SOAP- und MQTT-Verhalten unverändert; die bestehenden Abnahmetests AC-1 bis AC-8 der REQUIREMENTS bleiben grün.
- [ ] #2 AC-2: In session liefert POST /api/login mit gültigen Zugangsdaten 200 und setzt Session- und CSRF-Cookie; falsche Daten liefern 401 mit einheitlicher Meldung; nach 5 Fehlversuchen pro Minute folgt 429.
- [ ] #3 AC-3: Ohne gültige Session liefern /api/calculation, /api/result und /api/history 401; zustandsändernde /api-Aufrufe ohne gültiges CSRF-Token 403.
- [ ] #4 AC-4: Das Frontend stellt pro SOAP-Aufruf ein RS256-JWT aus (typ at+jwt, aud=backend, TTL 60 s, jti=requestId); das Backend akzeptiert nur Tokens aus dem Authorization-Header mit gültiger Signatur, bekanntem kid, korrektem typ, Audience, Issuer und nicht abgelaufenem exp (401 sonst).
- [ ] #5 AC-5: Die user_id aus dem Token wird in calculation.user_id geschrieben; /api/result und /api/history liefern in session ausschließlich Daten des angemeldeten Nutzers (kein Cross-User-Leak).
- [ ] #6 AC-6: GET /auth/jwks liefert den öffentlichen Schlüssel mit kid; GET /.well-known/openid-configuration nennt issuer und jwks_uri.
- [ ] #7 AC-7: Passwörter liegen nur als scrypt-PHC-Hash vor; keine Secrets, Tokens oder Passwörter im Repository oder in Logs.
- [ ] #8 AC-8: Migration V002 ist gegen eine laufende PostgreSQL verifiziert (users, sessions, calculation.user_id, Indizes, V002 einmalig in schema_migrations); der Seed-Pfad ist idempotent.
- [ ] #9 AC-9: WebUI in session: Login-Formular, Logout, CSRF-Header, 401-Abbruch des Pollings mit Hinweis.
- [ ] #10 AC-10: Doku vollständig: ADR-012, docs/auth.md, nachgezogene REST-/DB-Verträge und CHANGELOG-Eintrag.
- [ ] #11 AC-11: Test-Gate grün: volle Suite, Typcheck, Lint, Format, Build.
<!-- AC:END -->
