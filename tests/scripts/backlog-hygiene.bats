#!/usr/bin/env bats
# TASK-59 — RED-Tests für scripts/backlog-hygiene.sh (Implementierung: warden).
#
# Verhalten laut Template tmp/tpl-ref-abea742/scripts/backlog-hygiene.sh:
#   - beratender Check: Exit 0 im Default, auch bei Warnungen;
#     --strict macht Warnungen zu Exit 1.
#   - Warnungen (Prefix "[backlog-hygiene] WARN"):
#       C: Task ohne Meilenstein-Zuordnung, Epic ohne Meilenstein,
#       F: [epic]-Task ohne Kind-Tasks (parent-Frontmatter).
#   - Ohne backlog/: INFO Pre-Projekt-Ausnahme, Exit 0 (auch mit --strict).
#   - Unbekannte Option: Exit 2. --help: Exit 0 mit Verwendung-Zeile.
#   - BACKLOG_STALE_DAYS nicht ganzzahlig: Exit 2.
#
# Die dateibasierten Prüfungen C und F werden hier getestet. A/B/D/E hängen
# an scripts/backlog.sh bzw. gh und werden im Fixture deterministisch
# übersprungen: kein backlog.sh-Wrapper im Fixture, gh-Stub verweigert die
# Anmeldung (kein Netz). Das Skript wird in das Fixture-Repo kopiert und
# von dort ausgeführt; die Git-Wurzel-Auflösung trifft dann das Fixture.
#
# Fehlt das Skript (RED), endet jeder Aufruf mit Exit 127 und ohne die
# geforderten Ausgabezeilen — auch die Exit-0-Tests schlagen fehl.
# Temp bleibt unter $PROJECT_ROOT/tmp (Selbstgeschlossenheit).

setup() {
  PROJECT_ROOT="$(cd "$BATS_TEST_DIRNAME/../.." && pwd)"
  SCRIPT_SOURCE="$PROJECT_ROOT/scripts/backlog-hygiene.sh"

  mkdir -p "$PROJECT_ROOT/tmp"
  SANDBOX="$(mktemp -d "$PROJECT_ROOT/tmp/bats-hygiene.XXXXXX")"
  REPO="$SANDBOX/repo"
  mkdir -p "$REPO/scripts" "$SANDBOX/home" "$SANDBOX/bin"

  export HOME="$SANDBOX/home"
  export XDG_CONFIG_HOME="$SANDBOX/home/.config"
  export GIT_CONFIG_NOSYSTEM=1
  export GIT_TERMINAL_PROMPT=0
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE BACKLOG_STALE_DAYS

  # gh-Stub: "nicht angemeldet" -> Prüfung B wird ohne Netz übersprungen.
  printf '#!/bin/sh\nexit 1\n' > "$SANDBOX/bin/gh"
  chmod +x "$SANDBOX/bin/gh"
  export PATH="$SANDBOX/bin:$PATH"

  git -C "$REPO" init -q -b main
  git -C "$REPO" config user.name "Prover Test"
  git -C "$REPO" config user.email "prover@test.invalid"

  if [ -f "$SCRIPT_SOURCE" ]; then
    cp "$SCRIPT_SOURCE" "$REPO/scripts/backlog-hygiene.sh"
  fi

  mkdir -p "$REPO/backlog/tasks"
}

teardown() {
  if [ -n "${SANDBOX:-}" ] && [ -d "${SANDBOX:-}" ]; then
    rm -rf -- "$SANDBOX"
  fi
}

# Task-Datei im backlog.md-Format (Frontmatter wie echte Tasks).
make_task() {
  local file="$1" id="$2" title="$3" milestone="$4" parent="${5:-}"
  {
    printf -- '---\n'
    printf 'id: %s\n' "$id"
    printf 'title: %s\n' "$title"
    printf 'status: To Do\n'
    if [ -n "$milestone" ]; then
      printf 'milestone: %s\n' "$milestone"
    fi
    if [ -n "$parent" ]; then
      printf 'parent: %s\n' "$parent"
    fi
    printf -- '---\n\n## Description\n\nText.\n'
  } > "$REPO/backlog/tasks/$file"
}

@test "sauberer Backlog: Default Exit 0 mit OK-Meldung" {
  make_task "task-1 - beispiel.md" "TASK-1" "T1 — Beispielaufgabe" "m-1"
  cd "$REPO"
  run bash scripts/backlog-hygiene.sh
  [ "$status" -eq 0 ]
  [[ "$output" == *"[backlog-hygiene] OK keine Auffaelligkeiten"* ]]
  [[ "$output" == *"OK alle Tasks haben eine Meilenstein-Zuordnung"* ]]
}

@test "Task ohne Meilenstein: Warnung, Default Exit 0" {
  make_task "task-2 - ohne-meilenstein.md" "TASK-2" "T2 — ohne Meilenstein" ""
  cd "$REPO"
  run bash scripts/backlog-hygiene.sh
  [ "$status" -eq 0 ]
  [[ "$output" == *"[backlog-hygiene] WARN Task ohne Meilenstein-Zuordnung: backlog/tasks/task-2 - ohne-meilenstein.md"* ]]
}

@test "Task ohne Meilenstein: --strict Exit 1" {
  make_task "task-2 - ohne-meilenstein.md" "TASK-2" "T2 — ohne Meilenstein" ""
  cd "$REPO"
  run bash scripts/backlog-hygiene.sh --strict
  [ "$status" -eq 1 ]
  [[ "$output" == *"WARN Task ohne Meilenstein-Zuordnung"* ]]
}

@test "Epic ohne Kind-Tasks: Warnung, --strict Exit 1" {
  make_task "task-3 - epic.md" "TASK-3" "[epic] M1 — Rahmen" "m-1"
  cd "$REPO"
  run bash scripts/backlog-hygiene.sh --strict
  [ "$status" -eq 1 ]
  [[ "$output" == *"[backlog-hygiene] WARN Epic ohne Kind-Tasks: backlog/tasks/task-3 - epic.md"* ]]
}

@test "Epic mit Kind-Task (parent-Frontmatter): keine Warnung, --strict Exit 0" {
  make_task "task-3 - epic.md" "TASK-3" "[epic] M1 — Rahmen" "m-1"
  make_task "task-4 - kind.md" "TASK-4" "T4 — Kindaufgabe" "m-1" "TASK-3"
  cd "$REPO"
  run bash scripts/backlog-hygiene.sh --strict
  [ "$status" -eq 0 ]
  [[ "$output" == *"[backlog-hygiene] OK keine Auffaelligkeiten"* ]]
  [[ "$output" != *"WARN Epic ohne Kind-Tasks"* ]]
}

@test "ohne backlog/: INFO Pre-Projekt-Ausnahme, Exit 0 auch mit --strict" {
  rm -rf "$REPO/backlog"
  cd "$REPO"
  run bash scripts/backlog-hygiene.sh --strict
  [ "$status" -eq 0 ]
  [[ "$output" == *"[backlog-hygiene] INFO kein backlog/"* ]]
  [[ "$output" == *"Pre-Projekt-Ausnahme"* ]]
}

@test "unbekannte Option: Exit 2 mit Fehlermeldung" {
  cd "$REPO"
  run bash scripts/backlog-hygiene.sh --quatsch
  [ "$status" -eq 2 ]
  [[ "$output" == *"unbekannte Option: --quatsch"* ]]
}

@test "--help: Exit 0 mit Verwendung-Zeile" {
  cd "$REPO"
  run bash scripts/backlog-hygiene.sh --help
  [ "$status" -eq 0 ]
  [[ "$output" == *"Verwendung: scripts/backlog-hygiene.sh [--strict]"* ]]
}

@test "BACKLOG_STALE_DAYS nicht ganzzahlig: Exit 2 mit Fehlermeldung" {
  cd "$REPO"
  BACKLOG_STALE_DAYS="abc" run bash scripts/backlog-hygiene.sh
  [ "$status" -eq 2 ]
  [[ "$output" == *"BACKLOG_STALE_DAYS muss eine ganze Zahl sein: abc"* ]]
}
