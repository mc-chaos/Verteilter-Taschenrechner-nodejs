# Dokumentation — Index

[README](../README.md) → **docs/index.md** → [Projektübersicht](PROJECT.md)

Dieser Index führt in die Projektdokumentation und verlinkt alle vorhandenen
thematischen Dokumente.

**Restart v2:** Die Anwendungsimplementierung wurde in Epic TASK-64 abgebaut.
Anforderungen, Schnittstellenverträge und ADRs bleiben gültig; den
Implementierungsneuaufbau beschreibt TASK-65. Architekturdokumente und
frühere Nachweise sind, sofern nicht anders angegeben, Ziel- oder
Vor-Restart-Stände und kein Beleg für eine aktuelle Laufzeitanwendung.

## Projekt und Anforderungen

| Dokument | Beschreibung |
|---|---|
| [README](../README.md) | Einstieg und aktueller Projektstatus |
| [PROJECT.md](PROJECT.md) | Projektübersicht, Restart-Status und Struktur |
| [SPECS.md](SPECS.md) | Spezifikationsübersicht |
| [REQUIREMENTS.md](requirements/REQUIREMENTS.md) | Fachliche Anforderungen und AC-1 bis AC-8 |
| [architecture.md](architecture.md) | Vorgesehene Komponenten und Datenfluss |
| [ADR-001](adr/ADR-001-node22-host.md) | Node.js auf dem Host: unterstützter Bereich und Node-24-Nachweis |
| [ADR-002](adr/ADR-002-rootless-infrastructure.md) | Rootless Podman für PostgreSQL und Mosquitto |
| [ADR-003](adr/ADR-003-centralized-tests.md) | Tests ausschließlich unter `tests/` |
| [ADR-004](adr/ADR-004-local-merge.md) | Lokale Merge-Integration ohne Remote (abgelöst durch ADR-019) |
| [ADR-005](adr/ADR-005-soap-library-endpoint.md) | SOAP-Library und Endpoint-Form (abgelöst durch ADR-015) |
| [ADR-006](adr/ADR-006-frontend-runtime-decisions.md) | Datenbankschema und Frontend-Laufzeitentscheidungen |
| [ADR-007](adr/ADR-007-webui-doma-ids-und-texte.md) | WebUI-DOM-IDs und Texte |
| [ADR-008](adr/ADR-008-hook-role-source.md) | Rollenquelle des Schreibbereich-Hooks |
| [ADR-009](adr/ADR-009-merge-hook-boundary.md) | Grenze der Merge-Plausibilisierung |
| [ADR-010](adr/ADR-010-webui-test-environment.md) | WebUI-Tests ohne DOM-Testumgebung |
| [ADR-011](adr/ADR-011-foreign-spec-references.md) | Umgang mit verbliebenen Fremdplan-Verweisen |
| [ADR-012](adr/ADR-012-auth-deviation.md) | Superseded durch ADR-017 |
| [ADR-013](adr/ADR-013-jwt-authentication.md) | JWT Authentication (Milestone M02) |
| [ADR-014](adr/ADR-014-auth-design.md) | Authentifizierungs-Design (Milestone M02) |
| [ADR-015](adr/ADR-015-grpc-statt-soap.md) | gRPC ersetzt SOAP als Frontend-Backend-Vertrag |
| [ADR-016](adr/ADR-016-webui-port-8150.md) | WebUI-Port 8150 im Projektblock |
| [ADR-017](adr/ADR-017-auth-verpflichtend.md) | Verpflichtende Auth |
| [ADR-018](adr/ADR-018-https-tls-webui.md) | HTTPS/TLS für die WebUI |
| [ADR-019](adr/ADR-019-pr-workflow-und-remote-sync.md) | PR-Workflow, Remote-Synchronisation und lokaler main-Schutz |

## Schnittstellenverträge

| Dokument | Beschreibung |
|---|---|
| [REST](specs/rest.yaml) | REST-Vertrag zwischen Browser und Frontend |
| [gRPC](specs/calculator.proto) | gRPC-Vertrag zwischen Frontend und Backend (ADR-015) |
| WSDL | Abgelöster SOAP-Altvertrag zwischen Frontend und Backend (nicht aktiv) |
| [MQTT](specs/mqtt.md) | Topic, Lieferung und Nachrichtenfluss |
| [Ergebnis-Payload](specs/result.schema.json) | Gemeinsames JSON-Schema für Ergebnisse |
| [Datenbank](specs/database.md) | Lesen und Schreiben der Berechnungshistorie |
| [Werkzeugentscheidungen](specs/tools.md) | Projektbezogene Werkzeugbasis |

## Arbeitsweise und Qualität

| Dokument | Beschreibung |
|---|---|
| [principles.md](principles.md) | Verbindliche Arbeitsprinzipien |
| [workflow.md](workflow.md) | Branches, Commits, Worktrees und Integration |
| [task-management.md](task-management.md) | Backlog und Task-Hierarchie |
| [project-start.md](project-start.md) | Gates und Nachweise |
| [testing.md](testing.md) | Verbliebene Prüfungen und vorgesehene Teststrategie |
| [abnahme.md](abnahme.md) | Abnahmekriterien und Nachweisführung |
| [robotframework-atdd.md](robotframework-atdd.md) | Historischer ATDD-Ansatz und künftige Einordnung |
| [quality.md](quality.md) | Qualitätswerkzeuge und Prüfungen |
| [security.md](security.md) | Sicherheitsgrundsätze |
| [SECURITY.md](../SECURITY.md) | Unterstützte Versionen und vertrauliche Schwachstellenmeldung |
| [threat-model.md](threat-model.md) | Arbeitsgerüst für die Sicherheitsanalyse |
| [auth.md](auth.md) | Authentifizierungsentscheidung und historischer Implementierungsstand |
| [observability.md](observability.md) | Protokollierung und Fehlerdiagnose |
| [tools.md](tools.md) | Werkzeugquellen und lokale Installation |
| [lsp.md](lsp.md) | Language-Server-Konfiguration |
| [suggested_skills.md](suggested_skills.md) | Skills im Projektkontext |
| [agents.md](agents.md) | Rollen und Schreibbereiche |
| [communication.md](communication.md) | Agent-Bus, Council und Übergabe |
| [best-practices-code-dokumentation.md](best-practices-code-dokumentation.md) | Code-nahe Dokumentation in TypeScript |
| [post-finish.md](post-finish.md) | Prüfliste für den Meilenstein-Rückblick |
| [skills-review.md](skills-review.md) | Skill-Review-Regeln und Register |

## Entscheidungen, Records und Vorlagen

| Dokument | Beschreibung |
|---|---|
| [ADR-Index](adr/README.md) | Architekturentscheidungen |
| [PDR-Index](pdr/README.md) | Produktentscheidungen |
| [Vorlage: Feature](templates/feature.md) | Feature-Aufgabe |
| [Vorlage: Bug](templates/bug.md) | Fehleraufgabe |
| [Vorlage: Refactoring](templates/refactor.md) | Refactoring-Aufgabe |
| [Vorlage: Review](templates/review.md) | Review-Auftrag |
| [Vorlage: Votum](templates/votum.md) | Gate-Votum für Judge und weitere Gates |
| [Vorlage: ADR](templates/adr.md) | Verweis auf ADR-Format |
| [Vorlage: Spec-Delta](templates/spec-delta.md) | Vertragsänderung |
| [Vorlage: Spezifikation](templates/spec.md) | Neue Spezifikation |
| [Vorlage: Analyse](templates/analyse.md) | Analyse-Task |
| [Vorlage: Backlog-Konfiguration](templates/backlog-config.yml) | Beispiel für Statuswerte; vor Übernahme mit der CLI-Version abgleichen |
| [Vorlage: Entscheidung](templates/decision.md) | Architektur- oder Produktentscheidung |
| [Vorlage: Epic](templates/epic.md) | Epic-Aufgabe |
| [Vorlage: Frage](templates/frage.md) | Frage mit Kontext und Abnahmekriterien |
| [Vorlage: Meilenstein-Übersicht](templates/meilensteine.md) | Übersicht bestätigter Meilensteine |
| [Vorlage: Meilenstein](templates/meilenstein.md) | Ziel, Exit-Kriterien und Abschlussnachweis |
| [Vorlage: PDR](templates/pdr.md) | Product Decision Record |
| [Vorlage: Planung](templates/planung.md) | Zerlegung und Planungsprüfung |
| [Vorlage: Release](templates/release.md) | Release-Task |
| [Vorlage: Spike](templates/spike.md) | Zeitbegrenzte Erkundung |
| [Vorlage: Story](templates/story.md) | Fachliches Ergebnis innerhalb eines Epics |
| [Vorlage: Task](templates/task.md) | Eigenständig prüfbare Arbeit |
| [TASK-1-Nachweis](nachweise/TASK-1.md) | Historischer Nachweis der Spezifikationsübernahme |
| [TASK-7-Nachweis](nachweise/TASK-7.md) | Historischer Nachweis früherer Vertrags- und Stacktests |
| [Projektrichtlinien](../AGENTS.md) | Rollen und verbindliche Regeln |
| [Judge-Skill](../.agents/skills/judge/SKILL.md) | Abnahmekriterien und Nachweise |

## Anker-Kette

README → docs/index.md → Themendokumente. Das README verlinkt auf diesen
Index; jeder Dokumentbereich verweist hierher. Projektdetails stehen unter
[PROJECT.md](PROJECT.md).
