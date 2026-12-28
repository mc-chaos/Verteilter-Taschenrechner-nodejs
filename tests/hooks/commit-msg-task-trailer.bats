#!/usr/bin/env bats
# TASK-59 — RED-Tests für die Task-Trailer-Pflicht im commit-msg-Hook
# .githooks/hooks/commit-msg/010-conventional-commits (Implementierung: warden).
#
# Verhalten laut Auftrag (Quelle: Template tmp/tpl-ref-abea742, dort Zeilen
# 22-42; OHNE die Netz-uvx-Stufe des Templates):
#   (a) Repo mit backlog/: Nachricht ohne "Task:"-Trailer wird abgelehnt,
#       Meldung byte-genau: "[commit-msg] FEHLER: 'Task:'-Trailer fehlt."
#   (b) Conventional-Format mit "Task: TASK-59" ist erlaubt.
#   (c) Ausnahme "Role: backlog" ohne Task-Trailer ist erlaubt.
#   (d) Repo ohne backlog/: keine Task-Trailer-Pflicht.
#   (e) Conventional-Format-Prüfung bleibt bestehen (schlechter Betreff
#       wird auch mit Task-Trailer abgelehnt).
#   (f) uvx wird nie aufgerufen (keine Netz-Stufe; Regressionswächter,
#       gegen den aktuellen Stand bereits grün).
#
# Der Hook wird wie von Git aufgerufen: mit der Nachrichtendatei als
# Argument, Arbeitsverzeichnis = Repo-Wurzel (der Hook prüft [ -d backlog ]).
# Temp bleibt unter $PROJECT_ROOT/tmp (Selbstgeschlossenheit).
# Host-Annahme: conventional-pre-commit ist nicht installiert (geprüft);
# der Hook nutzt dann die eingebaute Bash-Regex-Stufe.

setup() {
  PROJECT_ROOT="$(cd "$BATS_TEST_DIRNAME/../.." && pwd)"
  HOOK="$PROJECT_ROOT/.githooks/hooks/commit-msg/010-conventional-commits"

  mkdir -p "$PROJECT_ROOT/tmp"
  SANDBOX="$(mktemp -d "$PROJECT_ROOT/tmp/bats-commitmsg.XXXXXX")"
  REPO="$SANDBOX/repo"
  mkdir -p "$REPO" "$SANDBOX/home" "$SANDBOX/bin"

  export HOME="$SANDBOX/home"
  export XDG_CONFIG_HOME="$SANDBOX/home/.config"
  export GIT_CONFIG_NOSYSTEM=1
  export GIT_TERMINAL_PROMPT=0
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE

  git -C "$REPO" init -q -b main
  git -C "$REPO" config user.name "Prover Test"
  git -C "$REPO" config user.email "prover@test.invalid"

  # Ab Projektstart: backlog/ vorhanden. Fall (d) entfernt es gezielt.
  mkdir -p "$REPO/backlog/tasks"

  MSG="$REPO/.git/COMMIT_EDITMSG"
}

teardown() {
  if [ -n "${SANDBOX:-}" ] && [ -d "${SANDBOX:-}" ]; then
    rm -rf -- "$SANDBOX"
  fi
}

run_hook() {
  cd "$REPO"
  run bash "$HOOK" "$MSG"
}

@test "(a) backlog vorhanden, kein Task-Trailer: abgelehnt mit Fehlermeldung" {
  printf 'feat(hooks): Task-Trailer erzwingen\n\nRole: warden\n' > "$MSG"
  run_hook
  if [ "$status" -eq 0 ]; then
    echo "Nachricht ohne Task-Trailer wurde nicht abgelehnt (Exit 0). Ausgabe: $output"
    return 1
  fi
  [[ "$output" == *"[commit-msg] FEHLER: 'Task:'-Trailer fehlt."* ]]
}

@test "(b) Conventional-Format mit Task-Trailer ist erlaubt" {
  printf 'feat(hooks): Task-Trailer erzwingen\n\nRole: warden\nTask: TASK-59\n' > "$MSG"
  run_hook
  if [ "$status" -ne 0 ]; then
    echo "Gültige Nachricht mit Task-Trailer wurde abgelehnt (Exit $status). Ausgabe: $output"
    return 1
  fi
}

@test "(c) Role: backlog ohne Task-Trailer ist erlaubt" {
  printf 'chore(backlog): Tagesstand\n\nRole: backlog\n' > "$MSG"
  run_hook
  if [ "$status" -ne 0 ]; then
    echo "Backlog-Ausnahme wurde abgelehnt (Exit $status). Ausgabe: $output"
    return 1
  fi
}

@test "(d) Repo ohne backlog/: keine Task-Trailer-Pflicht" {
  rm -rf "$REPO/backlog"
  printf 'feat(hooks): ohne Backlog\n\nRole: warden\n' > "$MSG"
  run_hook
  if [ "$status" -ne 0 ]; then
    echo "Nachricht ohne backlog/ wurde abgelehnt (Exit $status). Ausgabe: $output"
    return 1
  fi
}

@test "(e) schlechter Betreff wird auch mit Task-Trailer abgelehnt" {
  printf 'kein conventional format\n\nRole: warden\nTask: TASK-59\n' > "$MSG"
  run_hook
  [ "$status" -ne 0 ]
  [[ "$output" == *"entspricht nicht Conventional Commits"* ]]
}

@test "(f) uvx wird nie aufgerufen (keine Netz-Stufe)" {
  # uvx-Stub mit Marker: würde der Hook uvx nutzen, entstünde der Marker.
  printf '#!/bin/sh\nprintf called > "%s"\nexit 0\n' "$SANDBOX/marker-uvx" \
    > "$SANDBOX/bin/uvx"
  chmod +x "$SANDBOX/bin/uvx"
  export PATH="$SANDBOX/bin:$PATH"

  printf 'feat(hooks): Task-Trailer erzwingen\n\nRole: warden\nTask: TASK-59\n' > "$MSG"
  run_hook
  [ "$status" -eq 0 ]
  if [ -f "$SANDBOX/marker-uvx" ]; then
    echo "Hook hat uvx aufgerufen (Netz-Stufe). Ausgabe: $output"
    return 1
  fi
}
