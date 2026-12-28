# Changelog

Änderungen dieses Projekts werden nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/)
dokumentiert. Versionierung folgt [Semantic Versioning](https://semver.org/lang/de/).

## [Unreleased]

### Added

- **TASK-65.3.2:** Frontend und WebUI nach Spezifikation implementiert:
  REST nach `rest.yaml` mit POST `/api/calculation` (202, ohne Ergebnis),
  `/api/result` und `/api/history`; statische Assets, Ergebnis-Polling mit
  10-Sekunden-Frist und 500-ms-Raster, MQTT-Abonnement mit QoS 1 und
  Sequenz-Deduplizierung sowie Verlaufszugriff. Für Tests stellt
  `createFrontendApp` HTTP bereit. `createFrontendHttpsApp` erstellt den
  HTTPS-Server für den vorgesehenen Port 8150.
  Bei `AUTH_MODE=off` sind Auth-Routen nicht montiert (404). WebUI-IDs und
  Texte entsprechen ADR-007; `app.js` erfüllt den Node-VM-Vertrag. Keine neue
  npm-Abhängigkeit; `npm test`: 233 bestanden, 10 Auth-Fälle `todo`.
- **TASK-65.2.2:** Backend nach Spezifikation implementiert: gRPC-Server für
  `Calculator/Calculate` nur auf `127.0.0.1`, Arithmetik und Validierung
  (FR-01..FR-05), Datenbank-Insert mit `RETURNING seq` und MQTT-Publikation
  (QoS 1, `retain=false`). Die gRPC-Antwort enthält nur `status=accepted`;
  Publish-Fehler werden protokolliert und bleiben nicht fatal. Die
  Root-Dev-Dependencies `@grpc/grpc-js`, `@grpc/proto-loader` und `protobufjs`
  ergänzt; 75/75 Backend-Tests in sieben Dateien grün.
- **TASK-62:** Template-Schutzregeln (`external_directory`-Allow sowie
  `edit`-/`write`-/`apply_patch`-Deny für
  `~/opencode/opencode-slim-test/_tpl_Project/*`) bei den Bestandsagenten
  `judge`, `orchestrator`, `smith`, `prover` und `warden` in `opencode.jsonc`
  ergänzt (`documenter`/`chronicler` unverändert); wirksam nach Host-Reload.
- **TASK-61:** Spec-vor-Code-Regeln, Fragen-Tasks mit Assignee `Mensch` und
  die Vorabfreigabe von Rollen- und Berechtigungserweiterungen dokumentiert;
  Skill-Review-Regeln, GitHub-Repoeinstellungen sowie Agent-Bus-Kommunikation
  und Proxy-Regeln ergänzt.
- **TASK-60:** 41 fehlende Template-Skills übernommen und das Skill-Review-
  Register in `docs/skills-review.md` mit 77 Einträgen ergänzt; außerdem das
  Bus-Watcher-Plugin `.opencode/plugins/bus-watcher` ergänzt.
- **TASK-59:** Sicherheitsrichtlinie `SECURITY.md` und Projektstart-Waiver für
  die abweichenden Meilenstein-IDs gegenüber dem Namen `M1` ergänzt. Neue
  Prüfskripte:
  `scripts/backlog-hygiene.sh`, `scripts/check-docs.sh` und
  `scripts/skills-review-check.sh`; außerdem neue Git-Hooks für Task-Trailer,
  Projektstart und Backlog-Worktrees, GitHub-Workflows und Dependabot,
  `.cursorrules` sowie `.yamllint`.
- **TASK-58:** Fehlende Dokumentationsseiten und Backlog-Vorlagen aus
  `_tpl_Project` übernommen und an den bestätigten Node.js-/TypeScript-Stack,
  die Projektverträge und den vorhandenen Workflow angepasst; Architektur- und
  Sicherheitsübersicht auf die bestätigten gRPC- und Auth-Entscheidungen
  abgeglichen.
- **TASK-57:** Lokaler pre-commit-Schutz für `main` samt bats-Test ergänzt.
- **TASK-49:** Robot-Framework-Auth-Suite unter `tests/robot/` mit lokalem
  Runner `scripts/run-robot.sh` ergänzt.
- **TASK-50:** WebUI zeigt den Projektnamen `nodejs` im Kopf.
- `scripts/clean-tmp.sh` versioniert: räumt veraltete Kratzdateien unter
  `tmp/` auf, Standardmodus ist ein Dry-Run, `--apply` löscht; symbolische
  Links und direkt git-getrackte Kandidatenpfade werden übersprungen (TASK-21).
- **TASK-26:** Optionale Authentifizierung (Session/CSRF), Bearer-JWT zwischen
  Frontend und Backend, per-User-Historie und WebUI-Login; per `AUTH_MODE`
  umschaltbar (Default `off`).
- **TASK-28:** Login-Rate-Limit gehärtet: getrennte Zähler für Username und
  IP (je 5 Fehlversuche in 60 s), Reservierung des Username-Zählers vor der
  scrypt-Verifikation gegen TOCTOU, begrenzte Map mit Aufräumen abgelaufener
  Fenster und Eviction; Trade-offs in `docs/auth.md` dokumentiert.
- **TASK-35:** Merge-Helfer `scripts/merge-task.sh` für den Haupt-Checkout
  dokumentiert, Backlog-Regel für Worktrees festgehalten (Task-Dateien nur
  im Haupt-Checkout), Votum-Vorlage `docs/templates/votum.md` ergänzt und
  den MegaLinter-Retry-Hinweis in `docs/quality.md` aufgenommen.

### Changed

- **TASK-64.1.1, TASK-64.2.1, TASK-64.3.1, TASK-64.4.1:** Restart v2
  abgeschlossen: Die bisherige Anwendungsimplementierung, App-Tests,
  Laufzeitkonfigurationen, App-Betriebsskripte und Workspaces wurden abgebaut.
  Dokumentation, ADRs und Schnittstellenverträge bleiben erhalten; sie bilden
  die Grundlage für den in TASK-65 vorgesehenen Neuaufbau und beschreiben
  keinen derzeit laufenden App-Stand.
- **TASK-66 (Workroot TASK-5):** Project-Manager-Backlog-Skill auf den Stand
  der Backlog-CLI 2.0.4 aktualisiert und die projektspezifische Nutzung von
  `scripts/backlog.sh` festgehalten.
- **TASK-60:** `skills-lock.json` auf 73 Einträge aktualisiert,
  `documenter` und `chronicler` in `opencode.jsonc` sowie
  `.opencode/oh-my-opencode-slim.json` wiederhergestellt und
  `docs/lsp.md` auf sieben Agenten aktualisiert.
- **TASK-59:** Hook-Schreibschutz umbenannt zu
  `090-prevent-main-commit`; Schreibbereiche um `SECURITY.md` für governance
  sowie `.github/` und `.cursorrules` für warden erweitert. `.githooks/autohook.sh`
  wurde gehärtet und `scripts/doctor.sh` um weitere Prüfhinweise ergänzt.
  Dokumentation beschreibt nun die nicht versionierte `.claude/`-Ausnahme,
  Projektstart-Marker und die aktualisierten Qualitätsprüfungen.
- **TASK-57:** Workflow-Dokumentation auf Pull Requests und regelmäßige
  Synchronisation mit `origin/main` umgestellt. ADR-019 dokumentiert den
  PR-Workflow und löst ADR-004 ab.
- **TASK-56:** Agenten-Berechtigungen für `judge`, `orchestrator`, `smith`,
  `prover` und `warden` 1:1 von `.opencode/oh-my-opencode-slim.json` nach
  `opencode.jsonc` unter `agents.<id>.permissions` migriert; kompatibel mit
  oh-my-opencode-slim 3.0.11.
- **TASK-54:** Schreibhoheit des Orchestrators auf `AGENTS.md` und
  `backlog/**` erweitert; Nutzung der backlog-CLI, `scripts/backlog.sh` und
  `git log` freigegeben.
- **TASK-52:** WebUI und Frontend-REST werden auf HTTPS mit Port 8150
  festgelegt; ADR-018 dokumentiert Zertifikate für Entwicklung und Betrieb.
- **TASK-47:** `AUTH_MODE=session` als Default und verpflichtende
  Authentifizierung festgelegt (ADR-017); ADR-012 ist durch ADR-017
  superseded.
- **TASK-51:** WebUI und Frontend-HTTP auf Port 8150 im Projektblock
  8150-8159 festgelegt (ADR-016).
- **TASK-42:** SOAP als Vertrag zwischen Frontend und Backend durch gRPC
  abgelöst: ADR-015 angenommen, ADR-005 auf `superseded` gesetzt und der
  Proto-Vertrag `docs/specs/calculator.proto` ergänzt (Backend-gRPC-Port
  8151). `docs/SPECS.md`, `docs/requirements/REQUIREMENTS.md` und die Indizes
  sind auf gRPC nachgezogen; die WSDL bleibt als abgelöster Altvertrag bis
  TASK-46 erwähnt.
- **TASK-37:** Auth-ADRs aus `adr/` nach `docs/adr/` überführt: ADR-013
  (JWT-Authentication) und ADR-014 (Auth-Design); die nicht indizierte Datei
  `ADR-005-auth.md` wird ersetzt, Nummer 005 bleibt der SOAP-Library.
- **TASK-26:** REST- und Datenbankverträge um Auth-Felder ergänzt (ADR-012).
- **TASK-29:** `AUTH_MODE` hart an die Schlüsselvariablen gekoppelt: Bei
  `AUTH_MODE=off` bricht der Start ab, wenn `JWT_KEY_DIR`,
  `JWT_SIGNING_KEY_PATH` oder `JWT_PUBLIC_KEY_PATH` (Frontend) bzw.
  `JWT_PUBLIC_KEY_PATH` (Backend) nicht-leer gesetzt ist; im Session-Modus
  verlangt das Backend `JWT_PUBLIC_KEY_PATH`. Kopplung, Grenze und
  Betriebsfolge in `docs/auth.md` dokumentiert.
- **TASK-30:** Historie-Sichtbarkeit an den Auth-Modus gebunden: Im Off-Modus
  liefert `GET /api/history` nur anonyme Zeilen (`user_id IS NULL`), im
  Session-Modus nur die eigenen; beim Umschalten sind Session-Zeilen im
  Off-Modus nicht sichtbar. So legt ein versehentlich abgeschalteter
  Auth-Modus keine Fremdhistorie offen. Dokumentiert in `docs/auth.md` und
  `docs/specs/database.md`.
- **TASK-31:** Auth-Nits gehärtet: neue scrypt-Hashes mit OWASP-Parametern
  (N=2^17, r=8, p=1 und explizitem `maxmem`), `__Host-`-Cookie-Namen bei
  `SESSION_COOKIE_SECURE=true` und eine Mindestlänge von 12 Zeichen für
  `SEED_ADMIN_PASSWORD`. Bestehende Hashes bleiben gültig. Dokumentiert in
  `docs/auth.md`.
- **TASK-32:** Eviction des Login-Rate-Limits gehärtet: verdrängt zuerst
  abgelaufene Fenster, dann den ältesten nicht gesperrten und erst zuletzt
  den ältesten gesperrten Eintrag. Aktive Sperren können damit nicht mehr
  durch neue Schlüssel zurückgesetzt werden, solange nicht die gesamte Map
  aus gesperrten Einträgen besteht; das Restrisiko bleibt dokumentiert.
  Abgedeckt durch Expiry- und Grenzfall-Tests, dokumentiert in
  `docs/auth.md` §11.
- **TASK-33:** Rate-Limit-Schlüssel für den Username begrenzt: Der Username
  geht als sha256-Hash in den Schlüssel (`user:<64 Hex>`), sodass `maxKeys`
  die Anzahl, aber nicht mehr die Bytes je Eintrag unbegrenzt lässt und ein
  sehr langer Username keinen großen Eintrag erzeugt. Kollisionen sind
  praktisch ausgeschlossen (sha256). Dokumentiert in `docs/auth.md` §11.

### Fixed

- **TASK-59:** Veraltete Hook-Referenz in ADR-019 aktualisiert und sieben
  kodierte Task-Links in ADR-005 bis ADR-011 an die tatsächlichen Dateinamen
  angepasst.

### Removed

- **TASK-46:** SOAP-Verweise aus der aktiven Dokumentation entfernt: README,
  `docs/PROJECT.md`, `docs/architecture.md`, `docs/observability.md`,
  `docs/testing.md`, `docs/auth.md`, die Spezifikationen (`mqtt.md`,
  `database.md`, `rest.yaml`, `result.schema.json`) und
  `docs/requirements/REQUIREMENTS.md` beschreiben gRPC
  (`docs/specs/calculator.proto`, ADR-015) als einzigen
  Frontend-Backend-Vertrag. Der WSDL-Altvertrag ist in Index und
  Spezifikationsübersicht als entfernt markiert.

## [0.1.0]

### Added

- **TASK-1:** Fachliche Anforderungen, Akzeptanzkriterien, REST-, SOAP-,
  MQTT-, Ergebnis-Payload- und Datenbankverträge sowie projektspezifische
  ADRs übernommen.
- **TASK-3:** Rootless-Podman-Betrieb für PostgreSQL und Mosquitto,
  Datenbankmigrationen und Betriebs- und Prüfskripte ergänzt.
- **TASK-4:** Backend-Rechenkern mit Ganzzahlarithmetik, Validierung,
  Datenbank-Schreibschnittstelle, MQTT-Publikation und Ack-only-Handler
  ergänzt.
- **TASK-5:** Frontend-REST-Kern, Ergebniszustand, MQTT-Abonnement und
  History-Schnittstelle ergänzt.
- **TASK-9:** Statische WebUI-Assets und Polling-Verhalten mit den vereinbarten
  DOM-IDs und Texten ergänzt.
- **TASK-13:** Erreichbaren SOAP-Endpoint für `Calculate` unter
  `/soap/calculator` sowie ADR-005 zur SOAP-Library und Endpoint-Form ergänzt.
  Die Antwort enthält ausschließlich `accepted`; der Cross-Test aus TASK-7
  schließt AC #4 (siehe [TASK-7-Nachweis](docs/nachweise/TASK-7.md)).
- **TASK-15:** Produktives History-Repository, konkreten SOAP-Client mit
  5000-ms-Timeout, Frontend-Fabrikverdrahtung und statische Routen ergänzt;
  ADR-006 dokumentiert die Laufzeitentscheidungen.
- **TASK-7:** Produktive Bootstraps mit echten PostgreSQL-Clients über den
  Unix-Socket, MQTT-Clients und SOAP-Client verdrahtet; die `index.ts`-
  Einstiegspunkte von Frontend und Backend starten die Bootstraps nur bei
  direkter Ausführung (`cbda496`). Vertragstests für REST-Schema,
  Ergebnis-Payload und WSDL-Form sowie Abnahmetests AC-1 bis AC-8 gegen den
  echten Stack ergänzt (`4a60ca6`). Der Cross-Test zwischen Frontend-SOAP-
  Client und echtem Backend schließt TASK-13 AC #4; die Tests prüfen außerdem
  die Ausfallisolierung nach FR-16. Insgesamt umfasst die Suite 275 Tests in
  22 Dateien, darunter 55 Vertragstests und 13 Abnahmetests gegen den Stack.

### Changed

- **TASK-2:** Node.js-/TypeScript-Workspaces, Laufzeitbereich, npm-Manifests
  sowie projektlokale Lint-, Format-, Test- und Build-Werkzeuge eingerichtet.
- **TASK-6:** README und Projektdokumentation auf Version `0.1.0`, vorhandene
  Betriebswerkzeuge, Projektprüfungen und den Node-24-Testnachweis ausgerichtet.
- **TASK-16:** Vitest-Lauf von der Dateisuche in Git-Worktrees ausgeschlossen.

### Fixed

- **TASK-10:** Verwundbare Vitest-Abhängigkeiten behoben und ESLint auf eine
  unterstützte Version aktualisiert.
- **TASK-11:** ShellCheck-, shfmt-, EditorConfig- und Hook-Befunde bereinigt
  oder mit dokumentierter Ausnahme versehen.
- **TASK-12:** MegaLinter-Ausnahme für die byte-identische WSDL-Kopie und
  MegaLinter-Erkennung im Prüf-Hook nachgezogen.
- **TASK-17:** Vertragsdatei `docs/specs/rest.yaml` vom lokalen YAML-Lint
  ausgenommen, ohne die Prüfung anderer YAML-Dateien abzuschwächen.

### Removed

- **TASK-14:** Nicht existente Task- und Branch-Verweise aus den
  Spezifikationsdateien entfernt; verbleibende nicht auflösbare Quellen als
  bekannte Abweichung dokumentiert.

### Security

- **TASK-8:** Rollenprüfung auf die Umgebungsvariable `ROLE` gestützt,
  Broker-Bindung auf Loopback begrenzt und den Supervisor gegen Doppelstart
  abgesichert.
- **TASK-7:** Bootstrap-Prüfungen erzwingen absolute PostgreSQL-Socket-Pfade,
  lehnen `PGPASSWORD` und `PGPASSFILE` ab und begrenzen `MQTT_URL` sowie
  `BACKEND_SOAP_URL` auf Loopback (`452f83e`).
