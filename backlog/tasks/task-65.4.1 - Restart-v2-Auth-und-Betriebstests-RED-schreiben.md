---
id: TASK-65.4.1
title: 'Restart v2: Auth- und Betriebstests (RED) schreiben'
status: Done
assignee:
  - prover
created_date: '2026-12-28T20:00:23Z'
updated_date: '2026-12-28T23:40:33Z'
field_updated_at:
  status: '2026-12-28T23:40:33.085Z'
  content: '2026-12-28T23:40:33.085Z'
labels: []
milestone: m-3
dependencies:
  - TASK-65.2.1
  - TASK-65.3.1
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
ordinal: 86000
workflow_history:
  - at: '2026-12-28T20:00:23Z'
    status: To Do
  - at: '2026-12-28T23:04:00Z'
    from: To Do
    status: In Progress
  - at: '2026-12-28T23:40:33Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Schreibt die Auth- und Betriebstests vor der Implementierung: Login/Logout/Session, CSRF, JWT-Pruefung, scrypt, Rate-Limit, Per-User-History, HTTPS/Port 8150, HKDF/Key-Erzeugung und Stack-Start.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Tests decken Auth-Pflicht, Session/CSRF, JWT/scrypt, Rate-Limit, Per-User-History und HTTPS/8150 ab
- [x] #2 Tests decken Stack-Start/Betrieb ab (Dienstarten, Ports, Seed-Nutzer)
- [x] #3 Tests laufen rot gegen den leeren Stand (RED-Beleg im Task)
<!-- AC:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-28T23:04:00Z

---

Start Auth- und Betriebstests RED (Rolle prover) auf Basis main 3062982 (65.2.1/65.3.1 Done). Abdeckung: die 10 it.todo in tests/contract/rest-auth.test.ts realisieren (Login/Logout/Session, CSRF, JWT-Pruefung, scrypt, Rate-Limit, Per-User-History, AUTH_MODE-Pflicht nach ADR-014/ADR-017) sowie HTTPS/Port 8150 (ADR-016/ADR-018) und Betrieb/Stack-Start Tests (Dienstarten, Ports, Seed-Nutzer, Skripte config/scripts; Hinweis: config/scripts werden in TASK-65.4.3 von warden wiederhergestellt). Tests nur unter tests/**, keine neuen Test-Abhaengigkeiten ohne Notwendigkeit; RED ehrlich (fehlende Module/Assets/Skripte). Referenzen: docs/auth.md, docs/security.md, docs/requirements/REQUIREMENTS.md, ADR-002, ADR-014, ADR-016, ADR-017, ADR-018, tests/helpers/README.md.

---

author: validator
created: 2026-12-28T23:35:57Z

---

Gate: Test — PASS. Beleg: Commit e07c60f (PR #41, Basis 82cf515) 12 Dateien nur tests/** (A helpers/auth.ts, contract/auth-jwt|auth-password|auth-rate-limit|rest-tls.test.ts, ops/runtime-config|ops-scripts.test.ts; M contract/rest-auth.test.ts, helpers/{README.md,contracts.ts,grpc.ts,harness.ts}); Trailer Role: prover, Task: TASK-65.4.1; keine neuen npm-Deps. AC1/AC2: 10 it.todo in rest-auth realisiert (36 Tests Login/Logout/Session, Cookies, CSRF, 401/403/429, JWKS/OpenID, Per-User-History/Result, AUTH_MODE=session/off), auth-jwt 17, auth-password 6 (scrypt OWASP N=131072/r=8/p=1), auth-rate-limit 13, rest-tls 5, runtime-config 8, ops-scripts 19; keine .skip/.only/it.todo mehr; Assertions substanziell. AC3 RED: npm test Exit 1, 26 Dateien 7 failed/19 passed, 330 Tests 68 failed/236 passed/26 skipped/0 todo, 37 AssertionError + 32 Modul-/ENOENT-Fehler, alle durch fehlende Auth-/TLS-/Betriebsartefakte bedingt (auth-verify.ts, auth-password.ts, auth-rate-limit.ts, config/, scripts/*.sh, env.example, Ignore-Regel), kein Test-/Fixture-Defekt, 19 uebrige Dateien gruen. Weitere Checks Exit 0: merge-task 9/9, lint, typecheck, format:check, prettier 12 Dateien, bats 52/52, check-docs 391. Secret-Scan-Fallback-Simulation 0 Hits, keine Sentinel-Umgehung.

---

author: judge
created: 2026-12-28T23:37:45Z

---

Gate: Judge — PASS (Merge-Empfehlung merge). AC1 erfuellt (rest-auth Session/CSRF/Per-User-History 401/403/429, auth-jwt RS256/at+jwt/kid/Claims/Backend-Verifikation/gRPC UNAUTHENTICATED, auth-password scrypt OWASP/Legacy, auth-rate-limit, rest-tls HTTPS/8150). AC2 erfuellt (ops-scripts run.sh/setup.sh/db-migrate/smoke-runtime/gen-tls-cert/gen-jwt-keys/seed-users-Policy, Ports 8150/8151; runtime-config Migrationen/Mosquitto 1883/pg_hba trust/Beispiel-Umgebung/Secrets). AC3 erfuellt (npm test Exit 1: 7 failed/19 passed Dateien, 68 failed/236 passed/26 skipped, alle 68 Fehlschlaege nur in den 7 neuen/erweiterten Dateien durch fehlende Auth-/TLS-/Betriebsartefakte). 10 it.todo realisiert; keine .skip/.only, keine leeren Assertions, keine neuen Deps, Scope nur tests/**; PG-TCP-Port 55432 bewusst nicht gepinnt; neue Vertragsschnittstellen in tests/helpers/README.md/contracts.ts dokumentiert. H-1: Beispiel-Umgebungsdatei env.example passt zu Warden-Endung .example.

---

author: paladin
created: 2026-12-28T23:38:38Z

---

Gate: Devil+Review (paladin) — PASS. Testerwartungen spezifikationskonform: Login/Logout/Session/CSRF/JWT (RS256, at+jwt, kid, aud=backend, 60s)/scrypt (N=131072/r=8/p=1, Bestandshashes)/Rate-Limit (5/60s, Username+IP getrennt)/Per-User-History/HTTPS-8150/Seed-Policy gegen auth.md, rest.yaml, database.md, ADR-002/013/014/016/017/018 verifiziert. RED ehrlich (ENOENT auth-verify/auth-password/auth-rate-limit/config/Skripte + fehlende 401/403-Gates), kein .skip/.only/todo, keine tautologischen Assertions. Ueberconstraining beherrscht (Skriptnamen aus 65.4.3, PG-Port 55432 nicht gepinnt, Lebensdauer-Cap nur auf Existenz). Sicherheit: Keys zur Laufzeit, keine Secrets/Hook-Aenderung, keine neuen Deps, Scope tests/**. F1 (low, governance-Folge): ADR-013-Designabschnitt (SameSite=Strict, Token im Body) veraltet gegenueber auth.md/rest.yaml — separat nachziehen. F2 informational: Cap <24h in 65.4.2 implementieren. F3 informational: Secret-Scan-Regex in runtime-config.test.ts bei warden-Artefakten moegliche False-Positives. Merge empfohlen.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Auth- und Betriebstests (RED) erstellt und gemergt. Commit e07c60f, PR #41, Merge-Commit ee99c96, main synchron 0\t0. 12 Dateien nur tests/** (neu helpers/auth.ts, contract/auth-jwt|auth-password|auth-rate-limit|rest-tls.test.ts, ops/runtime-config|ops-scripts.test.ts; geaendert contract/rest-auth.test.ts, helpers/{README.md,contracts.ts,grpc.ts,harness.ts}). 10 it.todo in rest-auth realisiert (36 Tests Login/Logout/Session/Cookies/CSRF/401/403/429/JWKS/OpenID/Per-User-History/Result/AUTH_MODE). Vertragstests: auth-jwt 17 (RS256/at+jwt/kid/Claims/Backend-Verifikation/gRPC UNAUTHENTICATED), auth-password 6 (scrypt OWASP N=131072/r=8/p=1/Legacy), auth-rate-limit 13, rest-tls 5 (HTTPS/8150, Plain-HTTP abgewiesen); ops-scripts 19, runtime-config 8 (Migrationen, Mosquitto, pg_hba, Beispiel-Umgebung, Secrets). RED-Beleg auf Basis 82cf515: Exit 1, 26 Dateien 7 failed/19 passed, 330 Tests 68 failed/236 passed/26 skipped/0 todo, 37 AssertionError + 32 Modul-/ENOENT-Fehler, alle durch fehlende Auth-/TLS-/Betriebsartefakte bedingt; kein Testdefekt. Weitere Checks Exit 0: merge-task 9/9, lint, typecheck, format:check, prettier, bats 52/52, check-docs 391. Gates PASS (Test/Judge/Devil+Review). Hinweise: ADR-013-Designabschnitt (SameSite=Strict/Token im Body) veraltet gegen auth.md/rest.yaml (Governance-Folge); JWT-Lebensdauer-Cap unter 24h in 65.4.2 implementieren; Secret-Scan-Fehlalarme bereinigt (0 Hits). CodeQL-Bot-Thread (Test-CA an https.request, Testhelper) als False Positive aufgeloest.
<!-- SECTION:FINAL_SUMMARY:END -->
