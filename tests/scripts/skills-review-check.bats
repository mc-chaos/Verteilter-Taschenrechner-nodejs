#!/usr/bin/env bats
# TASK-59 — RED-Tests für scripts/skills-review-check.sh (Implementierung: warden).
#
# Getestete Semantik laut Template tmp/tpl-ref-abea742/scripts/skills-review-check.sh:
#   BERATEND im Default (Exit 0 auch bei Warnungen), --strict -> Exit 1.
#   - Skill im Lockfile, aber nicht im Register: WARN "steht im Lockfile,
#     aber nicht im Register".
#   - Hash weicht ab (Register zeigt die ersten 12 Zeichen): WARN
#     "Hash abweichend (Register <r>, Lockfile <l>) - neuer Review noetig".
#   - Status "abgelehnt": WARN "ist abgelehnt - nicht nutzen".
#   - Ohne Register docs/skills-review.md: INFO, Exit 0 auch mit --strict.
#   - Register vorhanden, skills-lock.json fehlt: WARN, --strict Exit 1.
#   - Unbekannte Option: Exit 2. --help: Exit 0 mit Verwendung-Zeile.
#
# Register-Tabellenformat laut Template-Parser (awk -F'|'): Spalte 2 Name
# (in Backticks), Spalte 5 Hash (12 Zeichen), Spalte 6 Status.
#
# Das Skript wird in ein Fixture-Repo kopiert und von dort ausgeführt.
# Fehlt das Skript (RED), endet jeder Aufruf mit Exit 127 ohne die
# geforderten Ausgabezeilen — auch die Exit-0-Tests schlagen fehl.
# Temp bleibt unter $PROJECT_ROOT/tmp.

setup() {
  PROJECT_ROOT="$(cd "$BATS_TEST_DIRNAME/../.." && pwd)"
  SCRIPT_SOURCE="$PROJECT_ROOT/scripts/skills-review-check.sh"

  mkdir -p "$PROJECT_ROOT/tmp"
  SANDBOX="$(mktemp -d "$PROJECT_ROOT/tmp/bats-skillsreview.XXXXXX")"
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
    cp "$SCRIPT_SOURCE" "$REPO/scripts/skills-review-check.sh"
  fi

  # Lockfile: ein Skill mit deterministischem Hash (Prefix abcdef123456).
  printf '{"skills":{"skill-a":{"computedHash":"abcdef1234567890abcdef1234567890"}}}\n' \
    > "$REPO/skills-lock.json"
  write_register "skill-a" "abcdef123456" "freigegeben"
}

teardown() {
  if [ -n "${SANDBOX:-}" ] && [ -d "${SANDBOX:-}" ]; then
    rm -rf -- "$SANDBOX"
  fi
}

# Register mit einer Tabellenzeile; Spalten laut Template-Parser.
write_register() {
  local name="$1" hash="$2" status="$3"
  {
    printf '# Skill-Review\n\n## Register\n\n'
    printf '| Skill | Herkunft | Version | Hash | Status |\n'
    printf '| --- | --- | --- | --- | --- |\n'
    printf '| `%s` | quelle | 1.0 | %s | %s |\n' "$name" "$hash" "$status"
  } > "$REPO/docs/skills-review.md"
}

@test "konsistenter Eintrag: Default und --strict Exit 0 mit OK-Meldung" {
  cd "$REPO"
  run bash scripts/skills-review-check.sh
  [ "$status" -eq 0 ]
  [[ "$output" == *"[skills-review] OK alle 1 Lockfile-Skills sind im Register konsistent"* ]]

  run bash scripts/skills-review-check.sh --strict
  [ "$status" -eq 0 ]
  [[ "$output" == *"[skills-review] OK alle 1 Lockfile-Skills sind im Register konsistent"* ]]
}

@test "Skill fehlt im Register: Warnung, Default Exit 0" {
  write_register "skill-anderer" "abcdef123456" "freigegeben"
  cd "$REPO"
  run bash scripts/skills-review-check.sh
  [ "$status" -eq 0 ]
  [[ "$output" == *"[skills-review] WARN Skill 'skill-a' steht im Lockfile, aber nicht im Register"* ]]
}

@test "Skill fehlt im Register: --strict Exit 1" {
  write_register "skill-anderer" "abcdef123456" "freigegeben"
  cd "$REPO"
  run bash scripts/skills-review-check.sh --strict
  [ "$status" -eq 1 ]
  [[ "$output" == *"WARN Skill 'skill-a' steht im Lockfile, aber nicht im Register"* ]]
}

@test "Hash abweichend: Warnung mit beiden Hashes, --strict Exit 1" {
  write_register "skill-a" "000000000000" "freigegeben"
  cd "$REPO"
  run bash scripts/skills-review-check.sh --strict
  [ "$status" -eq 1 ]
  [[ "$output" == *"[skills-review] WARN Skill 'skill-a': Hash abweichend (Register 000000000000, Lockfile abcdef123456) - neuer Review noetig"* ]]
}

@test "Status abgelehnt: Warnung, --strict Exit 1" {
  write_register "skill-a" "abcdef123456" "abgelehnt"
  cd "$REPO"
  run bash scripts/skills-review-check.sh --strict
  [ "$status" -eq 1 ]
  [[ "$output" == *"[skills-review] WARN Skill 'skill-a' ist abgelehnt - nicht nutzen"* ]]
}

@test "ohne Register: INFO, Exit 0 auch mit --strict" {
  rm "$REPO/docs/skills-review.md"
  cd "$REPO"
  run bash scripts/skills-review-check.sh --strict
  [ "$status" -eq 0 ]
  [[ "$output" == *"[skills-review] INFO kein Register"* ]]
}

@test "Register vorhanden, Lockfile fehlt: Warnung, --strict Exit 1" {
  rm "$REPO/skills-lock.json"
  cd "$REPO"
  run bash scripts/skills-review-check.sh --strict
  [ "$status" -eq 1 ]
  [[ "$output" == *"[skills-review] WARN skills-lock.json fehlt"* ]]

  run bash scripts/skills-review-check.sh
  [ "$status" -eq 0 ]
  [[ "$output" == *"[skills-review] WARN skills-lock.json fehlt"* ]]
}

@test "unbekannte Option: Exit 2 mit Fehlermeldung" {
  cd "$REPO"
  run bash scripts/skills-review-check.sh --quatsch
  [ "$status" -eq 2 ]
  [[ "$output" == *"unbekannte Option: --quatsch"* ]]
}

@test "--help: Exit 0 mit Verwendung-Zeile" {
  cd "$REPO"
  run bash scripts/skills-review-check.sh --help
  [ "$status" -eq 0 ]
  [[ "$output" == *"Verwendung: scripts/skills-review-check.sh [--strict]"* ]]
}
