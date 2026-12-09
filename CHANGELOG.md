# Changelog

Alle nennenswerten Änderungen an diesem Projekt werden hier dokumentiert.
Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/),
die Versionierung [Semantic Versioning](https://semver.org/lang/de/).
SemVer ist für jedes Projekt verbindlich. Versions-Tags verwenden das Format
`v` gefolgt von der Version, zum Beispiel `v{{version}}`.

## [Unreleased]

### Added

- ATDD-Testautomatisierung mit Robot Framework als eigenständiges Beispiel
  unter `examples/atdd-pricing/`: fachliche `.robot`-Szenarien, Keywords und
  Glue-Library, Demo-Testobjekt `pricing_demo`, eigene `pyproject.toml` und
  `uv.lock`; Doku unter `docs/robotframework-atdd.md`.

### Fixed

- Der Modellkonfigurations-Validator berücksichtigt jetzt auch Marketplace-
  und benutzerdefinierte Agents. Agents ohne Modell werden als Warnung
  ausgegeben; `--strict` beendet den Validator nur dann mit Status 1, wenn
  ein Agent kein Modell hat. Andere Warnungen blockieren nicht; ohne
  `--strict` bleibt der Status 0.
- `pyproject.toml` der Wurzel trägt als Paketnamen einen gültigen Platzhalter
  (`projektname`) statt `{{project_name}}`. Der bisherige Wert war kein
  gültiger Paketname nach PEP 508, sodass `uv` bei jedem projektlesenden
  Aufruf abbrach — auch in Unterprojekten wie `examples/atdd-pricing`, weil es
  die Wurzel-`pyproject.toml` mitliest.

<!-- Das Projekt ergänzt hier seine Vergleichslinks, sobald es ein Remote gibt:
    [Unreleased]: https://example.com/compare/v1.0.0...HEAD -->
