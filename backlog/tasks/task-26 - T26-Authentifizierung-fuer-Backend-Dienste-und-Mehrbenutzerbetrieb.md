---
id: TASK-26
title: T26 - Authentifizierung fuer Backend-Dienste und Mehrbenutzerbetrieb
status: Done
assignee: []
created_date: '2026-12-17 20:50'
updated_date: '2026-12-18 07:04'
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
- [x] #1 AC-1: AUTH_MODE=off (Default) lässt REST-, SOAP- und MQTT-Verhalten unverändert; die bestehenden Abnahmetests AC-1 bis AC-8 der REQUIREMENTS bleiben grün.
- [x] #2 AC-2: In session liefert POST /api/login mit gültigen Zugangsdaten 200 und setzt Session- und CSRF-Cookie; falsche Daten liefern 401 mit einheitlicher Meldung; nach 5 Fehlversuchen pro Minute folgt 429.
- [x] #3 AC-3: Ohne gültige Session liefern /api/calculation, /api/result und /api/history 401; zustandsändernde /api-Aufrufe ohne gültiges CSRF-Token 403.
- [x] #4 AC-4: Das Frontend stellt pro SOAP-Aufruf ein RS256-JWT aus (typ at+jwt, aud=backend, TTL 60 s, jti=requestId); das Backend akzeptiert nur Tokens aus dem Authorization-Header mit gültiger Signatur, bekanntem kid, korrektem typ, Audience, Issuer und nicht abgelaufenem exp (401 sonst).
- [x] #5 AC-5: Die user_id aus dem Token wird in calculation.user_id geschrieben; /api/result und /api/history liefern in session ausschließlich Daten des angemeldeten Nutzers (kein Cross-User-Leak).
- [x] #6 AC-6: GET /auth/jwks liefert den öffentlichen Schlüssel mit kid; GET /.well-known/openid-configuration nennt issuer und jwks_uri.
- [x] #7 AC-7: Passwörter liegen nur als scrypt-PHC-Hash vor; keine Secrets, Tokens oder Passwörter im Repository oder in Logs.
- [x] #8 AC-8: Migration V002 ist gegen eine laufende PostgreSQL verifiziert (users, sessions, calculation.user_id, Indizes, V002 einmalig in schema_migrations); der Seed-Pfad ist idempotent.
- [x] #9 AC-9: WebUI in session: Login-Formular, Logout, CSRF-Header, 401-Abbruch des Pollings mit Hinweis.
- [x] #10 AC-10: Doku vollständig: ADR-012, docs/auth.md, nachgezogene REST-/DB-Verträge und CHANGELOG-Eintrag.
- [x] #11 AC-11: Test-Gate grün: volle Suite, Typcheck, Lint, Format, Build.
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: skeptic
created: 2026-12-18 07:03
---
Devil vor Umsetzung: No-Go mit Bedingungen (users ohne Login-Kennung, widersprüchlicher Session-Store, user_id im Backend, MQTT-Rennen, fehlender ADR). Bedingungen durch Designentscheidungen und ADR-012 geschlossen.
---

author: validator
created: 2026-12-18 07:03
---
Test-Gate: 386/386 Tests grün, Typcheck/Lint/Format/Build Exit 0, Rollen-Grenze ok, Migration gegen PostgreSQL belegt (tmp/validate3-db-migration.log, tmp/validate4-*.log).
---

author: paladin
created: 2026-12-18 07:03
---
Review: approve. Befunde 1,3,4,5,7,8,10,11 behoben; 9 teilweise; 6, 12 und Nits 13-15 als Folgepunkte dokumentiert.
---

author: judge
created: 2026-12-18 07:03
---
Judge: pass, AC-1 bis AC-11 erfüllt (Votum review/judge/TASK-26.md).
---

author: orchestrator
created: 2026-12-18 07:04
---
Folgepunkte: Beispiel-Umgebungsdatei (Security-Agent-Sperre), Rate-Limit-Dimensionierung, AUTH_MODE-Mismatch nur Warnung, Off-Modus-History beim Moduswechsel, Nits scrypt-Parameter/Cookie-Präfix/Passwort-Policy.
---
<!-- COMMENTS:END -->
