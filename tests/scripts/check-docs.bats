#!/usr/bin/env bats
# TASK-59 — RED-Tests für scripts/check-docs.sh (Implementierung: warden).
#
# Verhalten laut Template tmp/tpl-ref-abea742/scripts/check-docs.sh:
#   - beratender Check: Exit 0 im Default, --strict macht Befunde zu Exit 1.
#   - Befunde (Prefix "[check-docs] WARN"):
#       "Linkziel fehlt: <quelle> -> <ziel>" (toter relativer Link),
#       "Anker fehlt: <quelle> -> <ziel#anker>" (GitHub-Slug fehlt),
#       "nicht in docs/index.md verlinkt: docs/<name>",
#       "docs/index.md fehlt".
#   - Externe URLs sowie Links in Code-Blöcken/Inline-Code werden ignoriert.
#   - Unbekannte Option: Exit 2. --help: Exit 0 mit Verwendung-Zeile.
#
# Das Skript wird in ein Fixture-Repo kopiert und von dort ausgeführt
# (Git-Wurzel-Auflösung trifft das Fixture). Fehlt das Skript (RED), endet
# jeder Aufruf mit Exit 127 ohne die geforderten Ausgabezeilen — auch die
# Exit-0-Tests schlagen fehl. Temp bleibt unter $PROJECT_ROOT/tmp.

setup() {
  PROJECT_ROOT="$(cd "$BATS_TEST_DIRNAME/../.." && pwd)"
  SCRIPT_SOURCE="$PROJECT_ROOT/scripts/check-docs.sh"

  mkdir -p "$PROJECT_ROOT/tmp"
  SANDBOX="$(mktemp -d "$PROJECT_ROOT/tmp/bats-checkdocs.XXXXXX")"
  REPO="$SANDBOX/repo"
  mkdir -p "$REPO/scripts" "$REPO/docs" "$SANDBOX/home"

  export HOME="$SANDBOX/home"
  export XDG_CONFIG_HOME="$SANDBOX/home/.config"
  export GIT_CONFIG_NOSYSTEM=1
  export GIT_TERMINAL_PROMPT=0
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE

  git -C "$REPO" init -q -b main
  git -C "$REPO" config user.name "Prover Test"
  git -C "$REPO" config user.email "prover@test.invalid"

  if [ -f "$SCRIPT_SOURCE" ]; then
    cp "$SCRIPT_SOURCE" "$REPO/scripts/check-docs.sh"
  fi

  # Gültiges Grundgerüst: README -> index.md -> guide.md, gültiger Anker,
  # externe URL und tote Links nur in Code (müssen ignoriert werden).
  printf '# Projekt\n\n[Doku](docs/index.md)\n\n[Extern](https://example.invalid/gibt-es-nicht)\n' > "$REPO/README.md"
  printf '# Index\n\n- [Guide](guide.md)\n' > "$REPO/docs/index.md"
  {
    printf '# Guide\n\n## Abschnitt Eins\n\n'
    printf '[Intern](index.md)\n[Anker](#abschnitt-eins)\n[Zurueck](../README.md)\n\n'
    printf '```\n[toter Link im Code](gibt-es-nicht.md)\n```\n\n'
    printf 'Inline: `[inline](auch-nicht.md)`\n'
  } > "$REPO/docs/guide.md"
}

teardown() {
  if [ -n "${SANDBOX:-}" ] && [ -d "${SANDBOX:-}" ]; then
    rm -rf -- "$SANDBOX"
  fi
}

@test "gültige Doku: Default und --strict Exit 0 mit OK-Meldung" {
  cd "$REPO"
  run bash scripts/check-docs.sh
  [ "$status" -eq 0 ]
  [[ "$output" == *"OK alle Top-Level-Dokumente sind im Index verlinkt"* ]]
  [[ "$output" == *"[check-docs] OK alle geprueften Links"* ]]

  run bash scripts/check-docs.sh --strict
  [ "$status" -eq 0 ]
  [[ "$output" == *"[check-docs] OK alle geprueften Links"* ]]
}

@test "toter relativer Link: Befund, Default Exit 0" {
  printf '# Kaputt\n\n[Tot](missing.md)\n' > "$REPO/docs/broken.md"
  printf -- '- [Kaputt](broken.md)\n' >> "$REPO/docs/index.md"
  cd "$REPO"
  run bash scripts/check-docs.sh
  [ "$status" -eq 0 ]
  [[ "$output" == *"[check-docs] WARN Linkziel fehlt: docs/broken.md -> missing.md"* ]]
}

@test "toter relativer Link: --strict Exit 1" {
  printf '# Kaputt\n\n[Tot](missing.md)\n' > "$REPO/docs/broken.md"
  printf -- '- [Kaputt](broken.md)\n' >> "$REPO/docs/index.md"
  cd "$REPO"
  run bash scripts/check-docs.sh --strict
  [ "$status" -eq 1 ]
  [[ "$output" == *"WARN Linkziel fehlt: docs/broken.md -> missing.md"* ]]
}

@test "fehlender Anker: Befund, --strict Exit 1" {
  printf '\n[Falsch](index.md#gibt-es-nicht)\n' >> "$REPO/docs/guide.md"
  cd "$REPO"
  run bash scripts/check-docs.sh --strict
  [ "$status" -eq 1 ]
  [[ "$output" == *"[check-docs] WARN Anker fehlt: docs/guide.md -> index.md#gibt-es-nicht"* ]]
}

@test "Top-Level-Dokument nicht im Index: Befund, --strict Exit 1" {
  printf '# Extra\n\nKein Link.\n' > "$REPO/docs/extra.md"
  cd "$REPO"
  run bash scripts/check-docs.sh --strict
  [ "$status" -eq 1 ]
  [[ "$output" == *"[check-docs] WARN nicht in docs/index.md verlinkt: docs/extra.md"* ]]
}

@test "docs/index.md fehlt: Befund, --strict Exit 1" {
  rm "$REPO/docs/index.md"
  cd "$REPO"
  run bash scripts/check-docs.sh --strict
  [ "$status" -eq 1 ]
  [[ "$output" == *"[check-docs] WARN docs/index.md fehlt"* ]]
}

@test "unbekannte Option: Exit 2 mit Fehlermeldung" {
  cd "$REPO"
  run bash scripts/check-docs.sh --quatsch
  [ "$status" -eq 2 ]
  [[ "$output" == *"unbekannte Option: --quatsch"* ]]
}

@test "--help: Exit 0 mit Verwendung-Zeile" {
  cd "$REPO"
  run bash scripts/check-docs.sh --help
  [ "$status" -eq 0 ]
  [[ "$output" == *"Verwendung: scripts/check-docs.sh [--strict]"* ]]
}
