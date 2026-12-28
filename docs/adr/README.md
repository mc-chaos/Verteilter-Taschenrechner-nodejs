# Architecture Decision Records

[README](../../README.md) → [docs/index.md](../index.md) →
[architecture.md](../architecture.md) → **adr/README.md**

ADRs halten Architekturentscheidungen mit Kontext, Begründung, Konsequenzen
und verworfenen Alternativen fest. Ein neuer ADR erhält die nächste freie
fortlaufende Nummer und wird im Index ergänzt.

**Restart v2:** Die frühere Implementierung wurde in TASK-64 abgebaut; im
Neuaufbau TASK-65 sind Backend und Frontend/WebUI wieder implementiert. Die
Akzeptanz eines ADR bedeutet weiterhin, dass seine Entscheidung zum
vorgesehenen Zielstand gehört; sie ist kein Beleg dafür, dass eine Komponente
oder Laufzeitkonfiguration vollständig vorhanden ist. Anforderungen, Verträge
und ADRs bleiben gültig.

## Format

Dateiname: `ADR-NNN-kurztitel.md`, fortlaufend nummeriert, Kurztitel in
kebab-case.

Jeder Record enthält:

1. Titel, Datum und Autor/Rolle
2. Task-ID
3. Status (`proposed`, `accepted`, `rejected`, `deprecated` oder `superseded`)
4. Kontext und Entscheidungsfrage
5. Entscheidung
6. Positive und negative Konsequenzen sowie Risiken
7. Alternativen und Gründe für deren Verwerfung
8. Referenzen

## Index

| ADR | Titel | Status |
|---|---|---|
| [ADR-001](ADR-001-node22-host.md) | Node.js 22 auf dem Host | accepted |
| [ADR-002](ADR-002-rootless-infrastructure.md) | PostgreSQL und Mosquitto in rootless Podman | accepted |
| [ADR-003](ADR-003-centralized-tests.md) | Tests ausschließlich unter `tests/` | accepted |
| [ADR-004](ADR-004-local-merge.md) | Integration lokal ohne Git-Remote (abgelöst durch ADR-019) | superseded |
| [ADR-005](ADR-005-soap-library-endpoint.md) | SOAP-Library und Endpoint-Form (abgelöst durch ADR-015) | superseded |
| [ADR-006](ADR-006-frontend-runtime-decisions.md) | Physisches Datenbankschema und Frontend-Laufzeitentscheidungen | accepted |
| [ADR-007](ADR-007-webui-doma-ids-und-texte.md) | WebUI-DOM-IDs und Texte | accepted |
| [ADR-008](ADR-008-hook-role-source.md) | Rollenquelle des Schreibbereich-Hooks | accepted |
| [ADR-009](ADR-009-merge-hook-boundary.md) | Grenze der Merge-Plausibilisierung | accepted |
| [ADR-010](ADR-010-webui-test-environment.md) | WebUI-Tests ohne DOM-Testumgebung | accepted |
| [ADR-011](ADR-011-foreign-spec-references.md) | Umgang mit verbliebenen Fremdplan-Verweisen | accepted |
| [ADR-012](ADR-012-auth-deviation.md) | Siehe ADR-017 | superseded |
| [ADR-013](ADR-013-jwt-authentication.md) | JWT Authentication (Milestone M02) | accepted |
| [ADR-014](ADR-014-auth-design.md) | Authentifizierungs-Design (Milestone M02) | accepted |
| [ADR-015](ADR-015-grpc-statt-soap.md) | gRPC ersetzt SOAP als Frontend-Backend-Vertrag | accepted |
| [ADR-016](ADR-016-webui-port-8150.md) | WebUI-Port 8150 im Projektblock | accepted |
| [ADR-017](ADR-017-auth-verpflichtend.md) | Authentifizierung verpflichtend | accepted |
| [ADR-018](ADR-018-https-tls-webui.md) | HTTPS/TLS für die WebUI | accepted |
| [ADR-019](ADR-019-pr-workflow-und-remote-sync.md) | PR-Workflow, Remote-Synchronisation und lokaler main-Schutz | accepted |

## Vorlage

Die verbindliche Struktur steht in [templates/adr.md](../templates/adr.md).
Entscheidungen erhalten einen Task; der Record verweist auf dessen ID.
