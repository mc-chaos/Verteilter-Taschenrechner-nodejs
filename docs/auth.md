# Authentifizierung und Mehrbenutzerbetrieb

[README](../README.md) → [docs/index.md](index.md) → **auth.md**

> **Historischer Implementierungsstand vor Restart v2.** Die Authentifizierungs-
> und Mehrbenutzeranforderungen sowie die zugehörigen Verträge und ADRs bleiben
> gültig. Die App-Codepfade, Seeds, Schlüsselwerkzeuge und Auth-Tests, auf die
> die Umsetzungsdetails unten verweisen, wurden in TASK-64 entfernt. Diese
> Einzelheiten belegen daher kein aktuell ausführbares Verhalten; der
> Neuaufbau folgt in TASK-65.

Die Authentifizierung ist verpflichtend; `AUTH_MODE=session` ist der
vorgesehene Default. Ohne Anmeldung ist kein Rechnerzugriff möglich.
`AUTH_MODE=off` bleibt ein ausdrücklich zu setzender Ausnahmemodus für
Entwicklung und Tests. Die Entscheidung steht in
[ADR-017](adr/ADR-017-auth-verpflichtend.md).
Die WebUI und ihre REST-Schnittstelle verwenden HTTPS auf Port 8150. Das
Entwicklungszertifikat ist selbstsigniert; für den Betrieb werden Zertifikat
und Schlüssel über `TLS_CERT_PATH` und `TLS_KEY_PATH` angegeben
([ADR-018](adr/ADR-018-https-tls-webui.md)).

Die früheren Robot-Auth-Tests gegen den echten Stack sind abgebaut. Die
vorgesehenen Auth-Anforderungen bleiben in den Verträgen und ADRs festgehalten.
Der historische Teststand ist in [testing.md](testing.md#robot-framework)
eingeordnet.

## 1. Zweck und Modi

- `AUTH_MODE=session` (Default): Authentifizierung und Mehrbenutzerbetrieb.
- `AUTH_MODE=off`: ausdrücklich gewählter Ausnahmemodus ohne
  Authentifizierung.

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
- **Cookie-Namen (TASK-31):** Bei `SESSION_COOKIE_SECURE=true` heißen die
  Cookies `__Host-session` und `__Host-csrf`; bei `false` (Default) bleiben
  es `session` und `csrf` (`src/frontend/src/app.ts:37-41`, `:177-181`).
  Begründung: Der `__Host-`-Präfix verlangt nach RFC 6265bis `Secure`,
  `Path=/` und kein `Domain` und verhindert, dass eine Subdomain das Cookie
  überschreibt. Ohne HTTPS ist er nicht verwendbar, weil `Secure` Pflicht
  ist (`app.ts:38-41`).

## 4. Tokens

- RS256-JWT mit Header `typ` `at+jwt` und `kid`.
- Claims: `iss`, `sub`, `aud=backend`, `iat`, `exp` (Default 60 s),
  `jti=requestId`.
- Pro gRPC-Aufruf neu erzeugt.
- Das Backend prüft Signatur, `alg` RS256, `kid`, `typ`, `aud`, `iss`,
  `iat`/`nbf` mit Toleranz, `exp` und eine Lebensdauer-Obergrenze.

## 5. Datenhaltung

- `users`: `username` eindeutig, Passwort-Hash, Rolle.
- `sessions`: nur der SHA-256 des Tokens, Ablauf.
- **Passwort-Hashing (TASK-31):** scrypt mit 16-Byte-Salt und 32-Byte-Digest
  im Format `scrypt$N$r$p$<salt-base64>$<hash-base64>`. Neue Hashes nutzen
  die OWASP-Parameter N=2^17, r=8, p=1 (`SCRYPT_N = 131072`); zuvor galt der
  Node-Default N=2^14 (`src/frontend/src/auth-password.ts:9-11`). Node
  begrenzt scrypt standardmäßig auf 32 MiB, deshalb setzt der Code `maxmem`
  explizit auf 128·N·r plus 1 MiB (`auth-password.ts:15-19`). Bestehende
  Hashes bleiben gültig, weil `verifyPassword` N, r und p aus dem
  gespeicherten Hash liest (`auth-password.ts:76-123`). Das Seed-Skript
  erzeugt Hashes im selben Format mit denselben OWASP-Parametern.
- **Kosten (F3):** Die OWASP-Parameter kosten etwa 128 MiB Speicher und etwa
  0,7 s CPU je Hash/Verify (gemessen: 10 scrypt-Tests ≈ 7 s). Bei parallelen
  Logins skaliert der Speicher mit der aktiven Anzahl: scrypt läuft im
  Node-Threadpool (Default 4 Threads), also etwa 4 × 128 MiB ≈ 512 MiB Peak.
  Im Loopback-Betrieb ist das kein akuter DoS, aber die Kostenfolge ist
  bewusst.
- `calculation.user_id`.
- Eine Session pro Nutzer; abgelaufene Sessions werden bereinigt.

## 6. Per-User-Ergebnis und Historie

- Der MQTT-Vertrag bleibt unverändert.
- Das Frontend ordnet das Ergebnis über die `requestId` dem auslösenden
  Nutzer zu.
- `/api/result` und `/api/history` liefern in `session` nur Daten des
  angemeldeten Nutzers; ohne Session antworten sie mit 401.

### 6.1 Historie-Sichtbarkeit je Modus (TASK-30)

| Modus | `GET /api/history` liefert |
|---|---|
| `off` | nur anonyme Zeilen (`user_id IS NULL`) |
| `session` | nur Zeilen des angemeldeten Nutzers (`user_id = <id>`); ohne Session 401 |

- **Umschalten:** Die Maske hängt am Modus, nicht an der Zeile. Eine im
  Session-Betrieb entstandene Zeile ist im Off-Modus nicht sichtbar;
  umgekehrt erscheinen anonyme Zeilen im Session-Modus nicht.
- **Begründung:** Ein versehentlich abgeschalteter Auth-Modus darf keine
  Fremdhistorie offenlegen. Im Off-Modus gibt es keinen angemeldeten
  Nutzer, an dem eine Per-User-Maske ansetzen könnte; `user_id IS NULL`
  ist die einzige Zeilenmenge ohne Besitz.
- **Umsetzung:** `HistoryQuery.userId` unterscheidet `null` (Maske
  `user_id IS NULL`) von `undefined` (keine Maske)
  (`src/frontend/src/history-repository.ts:9-12`, `:53-58`); die Route setzt
  `userId: userId ?? null` (`src/frontend/src/app.ts:437`, `:450`). Die
  Maske gilt auch zusammen mit `beforeSeq`. Abgedeckt von
  `tests/unit/frontend/history-scope.test.ts`.

## 7. Schlüssel

`scripts/gen-jwt-keys.sh` erzeugt einmalig ein RS256-Paar unter
`config/jwt-keys/` (nicht versioniert). Fehlende Schlüssel führen zu einem
klaren Abbruch.

### AUTH_MODE-Kopplung zwischen Frontend und Backend

Frontend und Backend müssen denselben `AUTH_MODE` sehen; üblicherweise
starten beide aus derselben Umgebung. Nur nicht-leere Umgebungsvariablen
zählen: Vorhandene Schlüsseldateien auf der Platte allein sind unkritisch.
Der vorgesehene Default-Start ist `AUTH_MODE=session` mit Schlüsselmaterial.

- Bei `AUTH_MODE=off` (nur explizit gewählt) bricht das Frontend ab, wenn
  `JWT_KEY_DIR`, `JWT_SIGNING_KEY_PATH` oder `JWT_PUBLIC_KEY_PATH`
  nicht-leer gesetzt ist
  (`src/frontend/src/bootstrap.ts:141-164`), das Backend, wenn
  `JWT_PUBLIC_KEY_PATH` nicht-leer gesetzt ist
  (`src/backend/src/bootstrap.ts:136-163`). Die Frontend-Meldung nennt dabei
  das Backend als vermutlichen Session-Modus, auch wenn nur `JWT_KEY_DIR`
  oder `JWT_SIGNING_KEY_PATH` gesetzt ist
  (`src/frontend/src/bootstrap.ts:156-162`).
- `AUTH_MODE=session`: Das Backend verlangt `JWT_PUBLIC_KEY_PATH` und bricht
  sonst ab (`src/backend/src/bootstrap.ts:151-155`).
- **Grenze:** Umgebungsbasierte Signale erkennen keinen Mismatch, wenn beide
  Prozesse mit getrennten Umgebungen gestartet werden (bewusste Grenze).
- **Betriebsfolge:** Ein exportiertes `JWT_KEY_DIR` bei bewusst gewähltem
  `AUTH_MODE=off` bricht jetzt hart ab. Wer den Off-Modus will, darf die
  Schlüsselvariablen nicht setzen.

## 8. Seeds

`scripts/seed-users.sh` legt einen Admin nur an, wenn
`SEED_ADMIN_USERNAME` und `SEED_ADMIN_PASSWORD` gesetzt sind und er fehlt.

- **Passwort-Policy (TASK-31):** `SEED_ADMIN_PASSWORD` muss mindestens 12
  Zeichen lang sein; sonst bricht das Skript mit einer Meldung ab, bevor es
  PostgreSQL anspricht (`scripts/seed-users.sh:33-36`). Abgedeckt von
  `tests/scripts/seed-users.test.ts`.
- **Hash-Parameter:** Seed-Hashes nutzen dieselben OWASP-Parameter
  (N=2^17, r=8, p=1) und dasselbe Format wie die Anwendung, inklusive
  explizitem `maxmem` (`scripts/seed-users.sh:45-53`, `:60`).

## 9. Konfiguration

Keine echten Werte; die folgende Tabelle nennt nur Variablen und Defaults.

| Variable | Default |
|---|---|
| `AUTH_MODE` | `session` |
| `SESSION_TTL_MINUTES` | `480` |
| `SESSION_COOKIE_SECURE` | `false` |
| `JWT_ISSUER` | `http://localhost:8150` |
| `JWT_TTL_SECONDS` | `60` |
| `JWT_SIGNING_KEY_PATH` | — |
| `JWT_PUBLIC_KEY_PATH` | — |
| `JWT_KEY_DIR` | — |
| `SEED_ADMIN_USERNAME` | — |
| `SEED_ADMIN_PASSWORD` | — |

`JWT_ISSUER` bleibt trotz HTTPS unverändert: Der Wert ist ein Token-Identifier
und legt nicht das Transportprotokoll der WebUI fest.

## 10. Sicherheitsgrenzen

- Loopback-Betrieb.
- Keine Passwort-Recovery.
- Kein Admin-UI.
- Rate-Limit für den Login (siehe Abschnitt 11).
- Keine Telemetrie.

## 11. Login-Rate-Limit

Implementiert in `src/frontend/src/auth-rate-limit.ts`, verwendet im
Login-Pfad `POST /api/login` in `src/frontend/src/app.ts:252-332` und mit den
Default-Werten verdrahtet in `src/frontend/src/bootstrap.ts:298`.

- Zwei getrennte Zähler pro Anfrage: `user:<sha256-hex>` (`app.ts:272`,
  Details unten) und `ip:<adresse>` (`app.ts:261`; die Adresse stammt aus
  `req.ip`, sonst aus der Socket-Adresse, sonst `unknown`).
- Defaults: maximal 5 Fehlversuche in einem 60-Sekunden-Fenster
  (`auth-rate-limit.ts:30-31`). Ist das Limit erreicht, bleibt der Schlüssel
  bis zum Fensterende gesperrt; die Antwort ist 429 `TOO_MANY_REQUESTS`.
- Username-Zähler: wird vor der scrypt-Verifikation geprüft
  (`app.ts:276-280`) und sofort reserviert (`app.ts:281`). Dadurch
  schlüpfen parallele Anfragen nicht alle durch (kein TOCTOU).
- IP-Zähler: wird nur im Fehlerpfad geprüft und erhöht
  (`app.ts:298-303`); ein Erfolg setzt ihn nie zurück (`app.ts:309` setzt
  nur den Username-Zähler zurück).
- Speicherbegrenzung: Die Map ist auf `maxKeys` (Default 10_000) begrenzt
  (`auth-rate-limit.ts:32`). Vor dem Einfügen eines neuen Schlüssels wird
  verdrängt, bis wieder Platz ist (`auth-rate-limit.ts:42-69`). Die
  Verdrängungs-Reihenfolge (TASK-32): zuerst abgelaufene Fenster
  (`:47-51`), dann der älteste nicht gesperrte Eintrag (`:52-59`), zuletzt
  der älteste gesperrte Eintrag (`:60-66`).

### Bewusste Trade-offs

- **Gültiger Login trotz IP-Sperre (F2):** Die IP-Sperre greift nur bei
  ungültigen Zugangsdaten; ein gültiger Login wird nie durch sie verhindert.
  Dafür kostet ein gesperrter IP-Client weiterhin scrypt, weil die
  IP-Prüfung erst nach der Verifikation im Fehlerpfad erfolgt. Eine
  Vorabprüfung würde die CPU-Last vermeiden, aber auch gültige Logins
  sperren; die aktuelle Reihenfolge ist die bewusste Entscheidung.
- **Konto-Lockout als DoS-Vektor (F3):** Die harte Username-Sperre (5
  Fehlversuche in 60 s) erlaubt es, ein Konto gezielt zu sperren. Das ist
  akzeptiert; eine Alternative wäre ein wachsender Backoff statt einer
  harten Sperre.
- **Kein `Retry-After` (F4):** `retryAfterSeconds` wird berechnet
  (`auth-rate-limit.ts:86-91`), aber der Login-Pfad sendet keinen
  `Retry-After`-Header. Das ist bewusst nicht umgesetzt und eine offene
  Verbesserung.
- **Unbegrenzte Hash-Parameter (F3, TASK-31):** `parseHash` prüft nur, dass
  N, r und p positive ganze Zahlen sind (`auth-password.ts:84-93`), und
  `maxmemFor` wächst linear mit N und r (`:15-19`). Eine manipulierte
  DB-Zeile mit sehr großem N könnte damit sehr viel Speicher anfordern. Als
  Restrisiko akzeptiert, weil die Datenbank als vertrauenswürdig gilt; ob
  eine Code-Obergrenze ergänzt wird, entscheidet die Smith-Lane.
- **Map-Eviction und aktive Sperren (TASK-32):** Die Verdrängung bevorzugt
  abgelaufene Fenster, dann nicht gesperrte Einträge und erst zuletzt den
  ältesten gesperrten Eintrag (`auth-rate-limit.ts:42-69`). Damit kann ein
  Angreifer eine aktive Sperre nicht durch neue Schlüssel zurücksetzen,
  solange die Map nicht ausschließlich aus gesperrten Einträgen besteht.
  Ohne diese Priorität hätte er mit genügend neuen Keys jede Sperre
  aufheben können.
- **Restrisiko der Eviction (TASK-32):** Besteht die Map ausschließlich aus
  gesperrten Einträgen oder ist `maxKeys` sehr klein, wird weiterhin der
  älteste gesperrte Eintrag verdrängt (`auth-rate-limit.ts:60-66`); dann
  gilt die harte Obergrenze vor der Sperre. Abgedeckt durch die
  Grenzfall-Tests `tests/unit/frontend/auth-rate-limit.test.ts:152-172`.
- **Expiry-Zweig (TASK-32):** Abgelaufene Fenster werden beim Einfügen
  entfernt (`auth-rate-limit.ts:47-51`) und belegen danach keine Plätze.
  Das ist Speicher-Hygiene: Ohne das Aufräumen könnte die Verdrängung bei
  vollem `maxKeys` stattdessen einen noch gültigen, nicht gesperrten
  Eintrag (Teilzähler) treffen, weil gesperrte Einträge unter der neuen
  Priorität zuletzt verdrängt werden. Eine Sperre schützt der Zweig nicht
  zusätzlich: Abgelaufene Einträge sind stets die ältesten, der Fallback
  „ältester gesperrter" träfe sie zuerst. Durch einen Fake-Clock-Test
  belegt (`tests/unit/frontend/auth-rate-limit.test.ts`, TASK-32-Block).
- **Gehashter Username-Schlüssel (TASK-33):** Der Username geht nicht im
  Klartext in den Limiter-Schlüssel, sondern als sha256-Hash
  (`user:` + 64 Hexzeichen, `app.ts:70-75`). `maxKeys`
  (`auth-rate-limit.ts:32`) begrenzt damit die Anzahl der Einträge, aber
  nicht mehr die Bytes je Eintrag: Ein sehr langer Username erzeugt keinen
  großen Eintrag. Kollisionen sind praktisch ausgeschlossen (sha256).
  Abgedeckt durch `tests/unit/frontend/auth-rate-limit-key.test.ts`.
