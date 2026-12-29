---
id: TASK-65.4.2
title: 'Restart v2: Auth implementieren (GREEN)'
status: Done
assignee:
  - smith
created_date: '2026-12-28T20:00:27Z'
updated_date: '2026-12-29T00:34:24Z'
field_updated_at:
  status: '2026-12-29T00:34:24.877Z'
  content: '2026-12-29T00:34:24.877Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.4.1
  - TASK-65.2.2
  - TASK-65.3.2
references:
  - docs/auth.md
  - docs/security.md
  - docs/requirements/REQUIREMENTS.md
  - docs/adr/ADR-014-auth-design.md
  - docs/adr/ADR-016-webui-port-8150.md
  - docs/adr/ADR-018-https-tls-webui.md
  - docs/adr/ADR-017-auth-verpflichtend.md
parent_task_id: TASK-65.4
type: task
ordinal: 87000
workflow_history:
  - at: '2026-12-28T20:00:27Z'
    status: To Do
  - at: '2026-12-28T23:40:38Z'
    from: To Do
    status: In Progress
  - at: '2026-12-29T00:34:24Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implementiert die Authentifizierung in Frontend/Backend: Login/Logout/Session mit CSRF, JWT-Pruefung, scrypt-Passwoerter, Rate-Limit, Per-User-History, HTTPS/Port 8150.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Alle Auth- und Betriebstests sind gruen (GREEN-Beleg im Task)
- [x] #2 Auth-Pflicht ist erzwungen; Login/Logout/Session/CSRF, JWT, scrypt, Rate-Limit und Per-User-History entsprechen docs/auth.md und ADR-014/ADR-018/ADR-017
- [x] #3 WebUI und REST laufen ueber HTTPS auf Port 8150; HTTP wird nicht akzeptiert/umgeleitet gemaess ADR-018
- [x] #4 Lint, Typecheck und Build sind gruen
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-12-28T22:13:10Z

---

Hinweis aus TASK-65.1.2: 10 Auth-Vertragsfaelle liegen in tests/contract/rest-auth.test.ts als it.todo (Login/Logout/Session-Cookies, CSRF, 401/403/429, JWKS, Discovery) — vor GREEN in echte Tests/Implementierung ueberfuehren. Erweiterte FrontendDeps.authMode/HistoryReaderOptions sind in tests/helpers/contracts.ts typisiert.

---

created: 2026-12-28T23:40:38Z

---

Start Auth GREEN (Rolle smith) auf Basis main ee99c96 (TASK-65.4.1 RED gemergt). Verbindliche Vertraege in tests/helpers/README.md + contracts.ts (Zeilen 164-179): neue Module src/backend/src/auth-verify.ts, src/frontend/src/{auth-password,auth-rate-limit}.ts; additive Erweiterungen startGrpcServer(service, port, {auth}), CalculationRecord.userId, FrontendDeps.auth, createFrontendApp/createFrontendHttpsApp (TLS), Auth-Routen login/logout/session/JWKS/OpenID, /api/history user-Maske. Massgeblich: docs/auth.md, docs/specs/rest.yaml, database.md, ADR-013/014/016/017/018, tests/contract/auth-jwt|auth-password|auth-rate-limit|rest-auth|rest-tls.test.ts. Wichtig: RS256/RSA (kein HS256/HKDF), AUTH_MODE=session/off, scrypt OWASP N=131072/r=8/p=1 + Legacy-Hashes, Rate-Limit 5/60s getrennt Username/IP maxKeys 10000, Session-TTL 480min/SHA-256, CSRF Double-Submit X-CSRF-Token, Cookie session HttpOnly/SameSite=Lax, JWKS nur oeffentliche Parameter, JWT-Lebensdauer-Cap unter 24h. F1 aus 65.3.2: FrontendTlsOptions-Feldname pem zu key umbenennen. Betriebstests tests/ops/* bleiben bis TASK-65.4.3 (warden, parallel) rot; AC1 bezieht sich auf Auth-Tests plus nach Merge 65.4.3 auf alle Tests. SCHREIBBEREICH smith: src/**, package.json, package-lock.json, tsconfig*.json; NICHT config/, scripts/, .gitignore (warden).

---

author: validator
created: 2026-12-29T00:11:20Z

---

Test-Gate (validator): PASS. Worktree M4/task-65.4.2-auth-green, Commit 536e38d, PR #43. Diff 9 src-Dateien +888/-63 (erwartet). 5 Auth-Testdateien 77/77 Exit 0; tests/contract+unit+webui+scripts 24 Dateien 303/303 Exit 0. npm test 26 Dateien 304 passed/26 failed, einzig tests/ops/* (ENOENT fehlende Artefakte TASK-65.4.3). build/typecheck/lint/format:check Exit 0, prettier 9 Dateien Exit 0, bats 52/52, check-docs 391 Exit 0. Logs tmp/gate-65.4.2/.

---

author: paladin
created: 2026-12-29T00:15:40Z

---

Devil+Review (paladin): PASS. Auth-Implementierung erfuellt docs/auth.md, docs/specs/rest.yaml, database.md, ADR-013/014/016/017/018 (RS256/RSA mit kid/at+jwt/Claims, Lebensdauer-Cap 86400s, scrypt OWASP N=131072/r=8/p=1 + Legacy timing-safe, Rate-Limit 5/60s getrennt User/IP maxKeys 10000, Session-TTL 480min SHA-256-Store, CSRF Double-Submit + Origin-Login, Cookie HttpOnly/SameSite=Lax/Path=/, JWKS nur oeffentliche Parameter, OpenID, AUTH_MODE session/off 404, gRPC UNAUTHENTICATED, Per-User-History user_id, HTTPS/8150 createFrontendHttpsApp, kein rejectUnauthorized, Feldname key). SQL parametrisiert, keine Secrets, keine neuen Deps, Scope src/**. Nicht blockierende Befunde: F1 Username-Enumeration ueber Antwortzeit (Antworten identisch 401, optional Dummy-scrypt); F2 resultOwners-Map waechst unbeschraenkt (Memory nur, Loopback); F3 Discovery-jwks_uri spiegelt Host-Header (informativ, Backend verifiziert gegen konfigurierten Public Key). Keine blockierenden Auflagen; Merge freigegeben.

---

author: judge
created: 2026-12-29T00:16:09Z

---

Judge-Gate: PASS mit Auflagen J-TASK-65.4.2-1 und J-TASK-65.4.2-2. AC1 Auth-Teil erfuellt (5 Auth-Dateien 77/77, 303/303); Betriebsteil Auflage 1 (26 ops-Fehler nur wegen fehlender TASK-65.4.3-Artefakte). AC2 erfuellt (RS256/Cap, scrypt OWASP+Legacy, Rate-Limit getrennt/maxKeys, CSRF Double-Submit+Origin, Session 480min/SHA-256, Cookie HttpOnly/SameSite=Lax, JWKS/OpenID, Per-User-Result/History user_id, gRPC 401). AC3 HTTPS/no-HTTP erfuellt, fester Port 8150 Auflage 2 (betriebliches Wiring in TASK-65.4.3/65.5.1 nachzuweisen). AC4 erfuellt (build/typecheck/lint/format/prettier/bats/check-docs). Auflage 1: nach Merge TASK-65.4.3 npm test vollstaendig gruen (330/330) nachweisen und Betriebstests als GREEN dokumentieren. Auflage 2: Port 8150 HTTPS und Runtime-Wiring (AUTH_MODE-Default session, TLS-Zertifikat-/Schluesselpfade, JWT-Signatur-/Public-Key-Pfade) vor Meilensteinabschluss betrieblich nachweisen. Merge-Empfehlung: merge.

---

author: validator
created: 2026-12-29T00:29:48Z

---

Test-Gate-Nachpruefung (validator) fuer finalen Stand eef1f6c (Basis 3bdb581): PASS. Diff 9 src-Dateien +888/-63 (2 Commits eebbc3b, eef1f6c). 5 Auth-Testdateien 77/77 Exit 0; npm test 26 Dateien 330/330 passed, 0 failed, 0 skipped/todo Exit 0; ops-Tests 27/27 Exit 0 (Auflage J-TASK-65.4.2-1 erfuellt). build/typecheck/lint/format:check Exit 0, prettier 9 Dateien Exit 0, bats 52/52, check-docs 391 Exit 0. Logs tmp/gate-65.4.2-r2/. CodeQL-Fix eef1f6c: parseCookies auf Map<string,string> (set/get), Remote-Property-Injection beseitigt; CodeQL-Check nach begruendetem Dismiss der 5 Missing-rate-limiting-Alerts (Alert 6 false positive wegen Limiter nach docs/auth.md 11; Alerts 7-10 won't fix Loopback/Session/CSRF) pass, PR #43 CLEAN.

---

author: paladin
created: 2026-12-29T00:30:23Z

---

Delta-Review (paladin) zu eef1f6c: PASS. parseCookies-Map semantisch aequivalent (fehlende/leere Cookies undefined, Werte strings, sessionTokenFrom/csrfValid unveraendert); Remote-Property-Injection-Pfad beseitigt, keine neuen dynamischen Property-Zuweisungen mit benutzergesteuerten Schluesseln (einziger Restzugriff req.headers[x-csrf-token] mit Literal-Key). CodeQL-Dismissals sicherheitstechnisch vertretbar: Alert 6 false positive wegen eigenem Limiter (5/60s Username+IP, tests belegt); Alerts 7-10 won't fix wegen Session-Pflicht (401 vor CSRF/Route), Loopback-Bindung 127.0.0.1, Spezifikation nur Login-Rate-Limit. Restrisiko: Dismissals an Loopback-Trust-Boundary gekoppelt, bei externer Exposition neu bewerten. Delta nur eef1f6c (app.ts); uebrige Branch-Inhalte aus main 3bdb581; keine Secrets, keine Fremdpfade. Merge freigegeben; F1-F3 aus Vorreview unveraendert nicht blockierend.

---

author: judge
created: 2026-12-29T00:32:26Z

---

Judge-Gate (aktualisiert auf finalen Stand eef1f6c, Basis 3bdb581): PASS. AC1 vollstaendig erfuellt: npm test 26 Dateien 330/330 passed, 0 failed, 0 skipped/todo; ops 27/27; Auth 77/77. AC2 erfuellt (unveraendert, Login-Limiter praesent). AC3 HTTPS/kein-HTTP erfuellt; Port-8150-Runtime-Wiring offen (an TASK-65.5.1). AC4 erfuellt. eef1f6c mechanischer Map-Fix behebt CodeQL Remote-Property-Injection ohne Verhaltensaenderung; 5 CodeQL-Dismissals js/missing-rate-limiting stehen ACs nicht entgegen (docs/auth.md 10/11 fordert nur Login-Rate-Limit, uebrige Routen Session-pflichtig/CSRF/Loopback). Auflage J-TASK-65.4.2-1 erledigt (330/330, ops 27/27); J-TASK-65.4.2-2 bleibt offen und ist an TASK-65.5.1 gebunden. Merge-Empfehlung: merge.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Auth in Frontend und Backend implementiert. Commits eebbc3b und eef1f6c (Rebase auf 3bdb581), PR #43, Merge d917385, main synchron 0/0, Worktree/Branch aufgeraeumt. 9 src-Dateien +888/-63: backend auth-verify/db/grpc-server/service/types, frontend app/auth-password/auth-rate-limit/types. Umgesetzt: RS256-JWT mit kid/at+jwt/Claims/Cap unter 24h, scrypt OWASP N=131072/r=8/p=1 plus Legacy, Rate-Limit 5/60s getrennt Username/IP maxKeys 10000, Session-TTL 480min SHA-256-Store, CSRF Double-Submit und Origin-Pruefung, Cookie HttpOnly/SameSite=Lax, JWKS/OpenID, AUTH_MODE session/off, gRPC UNAUTHENTICATED, Per-User-History user_id, HTTPS/8150 createFrontendHttpsApp, Feldname key. CodeQL: Remote-Property-Injection in parseCookies ueber Map behoben (eef1f6c); 5 Alerts js/missing-rate-limiting begruendet dismissed (Alert 6 false positive wegen Login-Limiter gemaess docs/auth.md 11; Alerts 7-10 won't fix Loopback/Session/CSRF). Gates Test/Judge/Paladin PASS; Test-Nachpruefung eef1f6c: Auth 77/77, npm test 330/330 inkl. ops 27/27, build/typecheck/lint/format/bats 52/check-docs 391. Auflage J-TASK-65.4.2-1 erledigt; J-TASK-65.4.2-2 (betrieblicher Nachweis Port 8150 und Runtime-Wiring) an TASK-65.5.1 gebunden. Nicht blockierende Review-Hinweise F1 Username-Timing, F2 resultOwners-Map-Wachstum, F3 Discovery-jwks_uri Host-Header.
<!-- SECTION:FINAL_SUMMARY:END -->
