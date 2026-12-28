# Vorlage für einen Release-Task

[README](../../README.md) → [docs/index.md](../index.md) →
**templates/release.md**

Release-Planung richtet sich nach dem bestätigten
[Workflow](../workflow.md#versionierung). In diesem Projekt ist `package.json`
die Versionsquelle. Konkrete Release-Befehle oder Automatisierung werden hier
nicht vorausgesetzt.

## Felder

- **Titel:** `{{release-ergebnis}}`
- **Assignee:** `{{rolle}}`
- **Zielversion:** `{{version-aus-package-json}}`
- **Umfang:** `{{enthaltene-aenderungen}}`
- **Referenzen:** `{{workflow-changelog-und-relevante-tasks}}`

## Abnahmekriterien

- [ ] Zielversion stimmt mit der bestätigten Versionsquelle überein.
- [ ] `CHANGELOG.md` wurde nach Keep a Changelog aktualisiert.
- [ ] Relevante Tests und Qualitätsprüfungen sind nachgewiesen.
- [ ] Der vereinbarte Integrationsweg ist abgeschlossen.
- [ ] Offene Punkte und bekannte Einschränkungen sind dokumentiert.

## Ablaufnotizen

`{{nur-bestaetigte-projektspezifische-schritte}}`
