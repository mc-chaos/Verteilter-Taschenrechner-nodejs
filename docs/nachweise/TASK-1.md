# TASK-1 — Spezifikationsübernahme

> Historischer Nachweis aus der Zeit vor Restart v2. Die hier beschriebenen
> Workspaces, Konfigurationen und Betriebsannahmen wurden später abgebaut;
> Anforderungen und Verträge bleiben davon unberührt.

## Übernommen und angepasst

Die fachlichen Anforderungen einschließlich AC-1 bis AC-8 sowie REST, WSDL,
MQTT, Ergebnis-Payload und Datenbankvertrag wurden übernommen.
Projektbezogene Arbeitsbereiche, Laufzeit und Betriebsannahmen wurden auf
`src/frontend`, `src/backend`, `config/`, `tests/`, `scripts/`, Node.js
`v22.23.1` und rootless Podman ausgerichtet. PostgreSQL bleibt beim Unix-Socket
mit Trust-Authentifizierung ohne Passwort; MQTT bleibt bei
`127.0.0.1:1883`.

`REQUIREMENTS.md` wurde ins Deutsche übertragen und auf Projektstruktur und
Stack ausgerichtet. `database.md` und `mqtt.md` beschreiben jetzt den
Containerbetrieb; Schnittstellenwerte und -semantik bleiben erhalten.
`rest.yaml` und `result.schema.json` blieben unverändert. Die WSDL wurde
byte-identisch belassen, damit sie als Vorlage für spätere Kopien in beide
Workspaces dienen kann.

## Entfernt

- `docs/specs/deltas/` (neun Dateien): Deltas beschreiben ausschließlich
  Tool-Pins, Container-/Alpine- und Bun-Entscheidungen sowie Änderungen an
  TypeScript-Prüfumfang und Referenzprojekthooks. Sie sind keine fachlichen
  Anforderungen dieses Projekts.
- `docs/specs/tools.md` wurde ersetzt: Der referenzspezifische
  versionsgebundene Katalog und Installationszustand sind nicht übertragbar.
- Die umgebenden Projekt- und Arbeitsdokumente sowie README, Changelog und
  Vorlagen wurden auf die vorgegebene Projektstruktur und den Node.js-Stack
  angepasst.
- `docs/robotframework-atdd.md`: beschreibt ein nicht vorhandenes
  Robot-Framework-Beispiel und Python-Setup.

## ADRs

ADR-001 hielt ursprünglich Node.js 22 auf dem Host statt Node.js 24 im
Container fest. Die aktuelle Laufzeitentscheidung und der Nachweis für
Node.js 24 sind in der aktualisierten
[ADR-001](../adr/ADR-001-node22-host.md) dokumentiert. ADR-002 dokumentiert
rootless Podman für PostgreSQL und Mosquitto ohne Vertragsänderung. ADR-003
dokumentiert Tests ausschließlich unter `tests/`. ADR-004 dokumentiert lokale
Integration mit `git merge --no-ff` mangels Git-Remote.

## Platzhalter und Prüfung

Die Template-Platzhalter und Ausfüllhinweise in README, Projektdokumenten und
Vorlagen wurden durch bestätigte Projektangaben oder klare redaktionelle
Anweisungen ersetzt. Nicht belegte Termine, Zuständigkeiten,
Abhängigkeitsversionen und Coverage-Schwellen bleiben ausdrücklich offen.

Prüfbefehle im Worktree:

```bash
grep -rn "$(printf '\173\173')" docs README.md CHANGELOG.md
node -e 'const fs=require("node:fs"),path=require("node:path");const s=fs.readFileSync("docs/index.md","utf8");const links=[...s.matchAll(/\]\(([^)]+)\)/g)].map(m=>m[1]).filter(x=>!x.startsWith("http")&&!x.startsWith("#"));const missing=links.filter(x=>!fs.existsSync(path.resolve("docs",x)));console.log(missing.length?missing.join("\n"):"Alle lokalen Links aus docs/index.md zeigen auf vorhandene Dateien.");process.exitCode=missing.length?1:0'
```

Zusätzlich wurden die Vertragsdateien inhaltlich gegen die übernommene
Anforderungsquelle geprüft. Die Datei `calculator.wsdl` wurde dabei nicht
verändert.

## Korrektur nach Review

- `podman-fedora-rootless` wurde bewusst nicht wiederhergestellt. Die
  bestätigte Rollenregel erlaubt keiner Projektrolle, Skill-Dateien zu
  schreiben; SELinux-Labels und Socket-Pfadgrenze sind stattdessen in ADR-002
  dokumentiert.
- Die Skills-Auswahl unter `.agents/skills/` ist auf den Node.js-/
  TypeScript-Stack und dafür benötigte Projektaufgaben reduziert.

## Nachprüfung nach Merge

Die Laufzeitverzeichnisse `var/` und `tmp/` sind in `.gitignore`
ausgeschlossen.

## Nachprüfung Judge-Gate

- Die Regellücke in `AGENTS.md` wurde geschlossen, indem `skills-lock.json`
  der Schreibhoheit von `governance` zugeordnet wurde.
- `docs/workflow.md` Abschnitt 7 zieht diese Schreibhoheit in der
  Rollentabelle nach.
- Der Hook `060-role-write-scope` erhält dieselbe Ergänzung in TASK-3.
