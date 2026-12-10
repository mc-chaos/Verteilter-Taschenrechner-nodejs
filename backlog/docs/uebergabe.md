# Übergabe — Verteilter-Taschenrechner-nodejs

Stand: 10. Dezember 2026, Projekt abgeschlossen. Diese Datei ersetzt eine Übergabe
im Chat. Sie liegt im Schreibbereich der Rolle backlog, weil die Dokumentationsrollen
keine Sitzungsübergaben schreiben dürfen.

## Stand des Projekts

- Repository: /home/sbrechmann/opencode/opencode-slim-test/Verteilter-Taschenrechner-nodejs
- Branch main; der aktuelle Stand ist mit `git log --oneline -3` prüfbar, kein Remote.
  Integriert wird lokal mit `git merge --no-ff`.
- Alle 17 Tasks TASK-1 bis TASK-17 sind umgesetzt, nach main gemergt und stehen auf
  Status Done. Der Meilenstein M1 "Walking Skeleton" ist damit abgeschlossen.
- Gesamter Testbestand auf main: 22 Testdateien mit 275 Tests, alle bestanden.
- `npm audit` meldet 0 Schwachstellen.
- Die Version ist 0.1.0 in allen drei Manifesten (package.json, src/backend/package.json,
  src/frontend/package.json).
- Hooks sind installiert: `pre-commit` → `../../.githooks/autohook.sh` als relativer
  Symlink aus dem Haupt-Checkout; `core.hooksPath` ist nicht gesetzt. Hook-Änderungen
  im Worktree wirken deshalb erst nach dem Merge nach main.
- Vier Deployables laufen: Frontend (HTTP, statische WebUI, REST, SOAP-Client,
  MQTT-Subscriber), Backend (SOAP-Endpoint, Arithmetik, DB-Write, MQTT-Publish),
  PostgreSQL und Mosquitto. Die WebUI ist kein eigener Dienst.
- Sitzungsübergaben liegen als Datei im Projekt, nicht im Chat.

## Was in dieser Runde entstanden ist

- TASK-13: SOAP-Endpoint mit ADR-005 und 14 neuen Tests. AC #4 wurde durch den
  Cross-Test aus TASK-7 geschlossen.
- TASK-14: Verweise in `docs/specs/` aufgelöst, Vertragstext unverändert, die
  WSDL-Kopie byte-identisch nachgezogen.
- TASK-15: Frontend-Laufzeit-Bausteine, ADR-006 und statische Routen.
- TASK-16: Testsuite von den Worktrees entkoppelt.
- TASK-17: Vertragsdatei vom lokalen YAML-Lint ausgenommen.
- TASK-9: WebUI mit Polling, Anzeige und History-Darstellung, ADR-007.
- TASK-8: Rollen-Hook, Loopback-Validierung und Doppelstart-Sperre; `AGENTS.md` an die
  neue Rollenquelle angeglichen.
- TASK-10: `vitest` auf 5.1.2 und `eslint` auf 10.16.0 gehoben, 0 Schwachstellen.
- TASK-7: produktiver Bootstrap, Vertrags- und Abnahmetests AC-1 bis AC-8 gegen den
  echten Stack, Nachweis in `docs/nachweise/TASK-7.md`.
- TASK-6: Doku-Abgleich, CHANGELOG für alle umgesetzten Tasks, Version 0.1.0,
  ADR-001 zu Node 24, ADR-008 bis ADR-011.

## Stand je Task

- TASK-1 (Spezifikation und Projektdoku): gemerged, Status Done, Merge-Commit a8bc1b2.
- TASK-2 (Toolchain und Manifeste): gemerged, Status Done, Merge-Commit 579054b.
- TASK-3 (Betrieb für DB, MQ und Skripte): gemerged, Status Done, Merge-Commit 61c0cb2.
- TASK-4 (Backend mit SOAP, Arithmetik, DB-Write und MQTT-Publish): gemerged, Status
  Done, Merges 3b8f232 und ab4c51a.
- TASK-5 (Frontend-Kern mit REST, Ergebnis-Speicher, MQTT-Subscriber und History):
  gemerged, Status Done, Merges 264f80b und c04bfab.
- TASK-6 (Doku-Abgleich, CHANGELOG und Freigabe): gemerged, Status Done, Merge f73bf4e.
- TASK-7 (Vertrags- und Abnahmetests AC-1 bis AC-8): gemerged, Status Done, Merges
  43651c7 und b52690e. Nachweis in `docs/nachweise/TASK-7.md`.
- TASK-8 (Betriebssicherheit und Rollen-Hook): gemerged, Status Done, Merges 285791f
  und 8bd0044.
- TASK-9 (WebUI mit Polling, Anzeige und History-Darstellung): gemerged, Status Done,
  Merge cc3c700; ADR-007 über 58fada6.
- TASK-10 (Abhängigkeiten auf Schwachstellen prüfen): gemerged, Status Done, Merge
  a10599b.
- TASK-11 (Lint- und Format-Befunde beheben): gemerged, Status Done, Merges a102681,
  feb7842 und 77dca99.
- TASK-12 (WSDL-Ausnahme und MegaLinter-Hook nachziehen): gemerged, Status Done,
  Merges 8776aaf und 5a9b5c2.
- TASK-13 (SOAP-Endpoint und SOAP-Library-ADR): gemerged, Status Done, Merges ae1c792
  und 7c7eaf0.
- TASK-14 (Verweise in der Spezifikation auflösen): gemerged, Status Done, Merge
  824c756.
- TASK-15 (Frontend-Laufzeit-Bausteine und ADR): gemerged, Status Done, Merges df43739
  und 74e83cb.
- TASK-16 (Testsuite von Worktrees entkoppeln): gemerged, Status Done, Merge c3dec5c.
- TASK-17 (Hook 010: Vertragsdateien vom lokalen YAML-Lint ausnehmen): gemerged, Status
  Done, Merge 10f391b.

## TASK-19 abgeschlossen

TASK-19 (drei Mängel aus der Rundenendprüfung beheben) ist umgesetzt, nach main
gemergt und steht auf Status Done. Die beiden Korrektur-Commits:

- `849b6f0` (Rolle warden): Der Kommentar in `scripts/run.sh` beschreibt die
  Einstiegsdateien jetzt so, wie sie sich tatsächlich verhalten;
  `scripts/smoke-runtime.sh` nennt eine Node-Version, die zum Manifest
  `>=22.23.1 <25` passt.
- `63cf572` (Rolle prover): Die Test-Harness in `tests/acceptance/stack-control.ts`
  beendet beim Aufräumen die Prozessgruppe des gestarteten Dienstes, nicht nur den
  `npx`-Wrapper.

Damit sind die drei zuvor offenen Mängel (run.sh-Kommentar, Test-Harness-Aufräumen,
smoke-runtime.sh Node-Angabe) behoben.

## Bekannte offene Punkte

Diese Punkte sind ausdrücklich **nicht behoben**. Ihre Behandlung ist eine Entscheidung
des Menschen.

1. `scripts/clean-tmp.sh` liegt **untracked** im Haupt-Checkout. Die Datei gehört in
  den Schreibbereich der Rolle warden und ist nicht versioniert. Ob sie versioniert
  werden soll, ist eine Entscheidung des Menschen.
2. Der MegaLinter meldet einen nicht blockierenden JSON-Prettier-Befund an
  `docs/specs/result.schema.json` und `.opencode/oh-my-opencode-slim.json`. Beide sind
  vorbestehend.
3. In `docs/specs/` verbleiben Fremdplan-Verweise (`system-spec`, `deviations.md`,
  „review 5.4", „plan (3.4)"). Sie sind in ADR-011 als bekannte Abweichung dokumentiert.

## Bekannte Fallen

- Jeder Commit braucht `ROLE=<rolle>` in der Umgebung — der Hook 060 liest die Rolle
  ausschließlich dort.
- Der Hook 060 erkennt Merge-Commits an `MERGE_HEAD` und prüft dann gegen die
  Vereinigung aller Rollen. Ein `git merge --no-commit` mit anschließendem Nachstagen
  erfüllt die Plausibilisierung; abgefangen wird das durch die beiden anderen
  Durchsetzungsebenen (ADR-009).
- Die Hooks werden über einen relativen Symlink aus dem Haupt-Checkout aufgelöst. Eine
  Hook-Änderung im Worktree wirkt erst nach dem Merge nach main.
- `npm test` im Haupt-Checkout schließt `worktrees/**` aus (TASK-16).
- Die `backlog`-CLI scannt alle Worktrees. Ein Worktree auf altem Stand kann eine
  Task-ID mehrdeutig machen.
- Der Sicherheitsagent blockiert Aufträge mit wörtlichen IP-Adressen in URLs und mit
  dem Muster „ping" gefolgt von einem Backtick.
- Der Host verweigert für manche Rollen `rm`, `git worktree` und `git branch` ohne
  vorangestellte Rolle.
- MegaLinter prüft den ganzen Baum (`VALIDATE_ALL_CODEBASE: true`), nicht die
  gestagten Dateien. Ein Lint-Befund in einer beliebigen Datei blockiert jeden Commit
  jeder Rolle.
- Die Spezifikation legt keine DOM-IDs fest. Die WebUI verwendet die IDs des
  Referenzprojekts: operand-a, operand-b, operator, submit, result-text, history-list,
  history-message.
- Der Timeout-Text lautet byte-genau: Keine Antwort vom Backend — bitte erneut
  versuchen. (Gedankenstrich U+2014, ohne Anführungszeichen.)
- Der Pfad eines Unix-Sockets darf 107 Byte nicht überschreiten; das Socket-Verzeichnis
  liegt unter der Git-Wurzel des Haupt-Checkouts.
- Container-Mounts brauchen ein SELinux-Label.
- Alle temporären Dateien gehören unter die Git-Wurzel, nicht nach /tmp.

## Umgebung

- Host: Fedora 45, kein Root, kein passwortloses sudo.
- Node: System-Node v22.23.1 und über nvm v24.23.0 als Default. Die Prüfläufe liefen
  zuletzt unter Node 24.23.0.
- PostgreSQL und Mosquitto laufen als rootless Podman-Container, beide Images per
  Digest gepinnt und lokal vorhanden.
- npm-Registry ist erreichbar.

## Nächste Schritte

Das Projekt ist abgeschlossen. Offen sind nur die drei bekannten Punkte oben; ihre
Behandlung ist eine Entscheidung des Menschen. Ein neuer Task beginnt mit einem
eigenen Branch und Worktree unter der Projektwurzel:

```bash
git worktree add worktrees/<branch-name> -b <branch-name> main
```

## Prüfbefehle

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run format:check
npm audit
bash scripts/doctor.sh
backlog task list --plain
git log --oneline -10
```
