#!/usr/bin/env bats
# TASK-59 — Tests für die erweiterten Schreibhoheiten im pre-commit-Hook
# .githooks/hooks/pre-commit/060-role-write-scope (Implementierung: warden).
#
# Freigaben (Auftrag TASK-59, Follow-up):
#   (a) ROLE=governance darf zusätzlich SECURITY.md committen -> Exit 0.
#   (b) ROLE=warden darf zusätzlich .github/** committen -> Exit 0.
#   (c) ROLE=warden darf zusätzlich .cursorrules committen -> Exit 0.
#   (d) ROLE=governance + src/x.ts bleibt abgelehnt (Regressionswächter).
#   (e) ROLE=warden + docs/x.md bleibt abgelehnt (Regressionswächter).
#   (f) Ohne ROLE und mit backlog/ wird abgelehnt (Regressionswächter).
#
# Der Hook wird direkt aufgerufen (kein --no-verify, kein Umgehen): Er liest
# die Rolle ausschließlich aus der Umgebungsvariable ROLE und die gestagten
# Pfade aus `git diff --cached` im Wegwerf-Repo. Die Erfolgsfälle prüfen die
# Erfolgsmeldung des Hooks, damit ein leerer Index nicht vacuous grün ist.
# Solange warden die Pfadlisten nicht erweitert hat, sind (a)-(c) RED.
# Temp bleibt unter $PROJECT_ROOT/tmp (Selbstgeschlossenheit).

setup() {
  PROJECT_ROOT="$(cd "$BATS_TEST_DIRNAME/../.." && pwd)"
  HOOK="$PROJECT_ROOT/.githooks/hooks/pre-commit/060-role-write-scope"
  if [ ! -f "$HOOK" ]; then
    fail "Hook nicht gefunden: $HOOK"
  fi

  mkdir -p "$PROJECT_ROOT/tmp"
  SANDBOX="$(mktemp -d "$PROJECT_ROOT/tmp/bats-060.XXXXXX")"
  REPO="$SANDBOX/repo"
  mkdir -p "$REPO" "$SANDBOX/home"

  # Deterministische, isolierte Git-Umgebung; keine Rolle aus dem Host.
  export HOME="$SANDBOX/home"
  export XDG_CONFIG_HOME="$SANDBOX/home/.config"
  export GIT_CONFIG_NOSYSTEM=1
  export GIT_TERMINAL_PROMPT=0
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE ROLE ROLE_WRITE_SCOPE_FILES

  git -C "$REPO" init -q -b main
  git -C "$REPO" config user.name "Prover Test"
  git -C "$REPO" config user.email "prover@test.invalid"
  git -C "$REPO" config commit.gpgsign false

  printf 'basis\n' > "$REPO/datei.txt"
  git -C "$REPO" add datei.txt
  git -C "$REPO" commit -qm "basis"

  # Ab Projektstart: backlog/ vorhanden (relevante Bedingung für Fall (f)).
  mkdir -p "$REPO/backlog/tasks"
}

teardown() {
  if [ -n "${SANDBOX:-}" ] && [ -d "${SANDBOX:-}" ]; then
    rm -rf -- "$SANDBOX"
  fi
}

# Datei anlegen und stagen; beweisen, dass sie wirklich im Index liegt.
stage_file() {
  local rel="$1"
  mkdir -p "$REPO/$(dirname "$rel")"
  printf 'inhalt\n' > "$REPO/$rel"
  git -C "$REPO" add -- "$rel"
  git -C "$REPO" diff --cached --name-only | grep -qxF "$rel"
}

@test "(a) ROLE=governance mit SECURITY.md ist erlaubt" {
  stage_file "SECURITY.md"
  cd "$REPO"
  ROLE=governance run bash "$HOOK"
  if [ "$status" -ne 0 ]; then
    echo "governance + SECURITY.md wurde abgelehnt (Exit $status). Ausgabe: $output"
    return 1
  fi
  # Erfolg muss aus der Allow-Prüfung stammen, nicht aus leerem Index.
  [[ "$output" == *"[role-write-scope] Rolle 'governance': 1 Datei(en) innerhalb der Schreibhoheit."* ]]
}

@test "(b) ROLE=warden mit .github/workflows/codeql.yml ist erlaubt" {
  stage_file ".github/workflows/codeql.yml"
  cd "$REPO"
  ROLE=warden run bash "$HOOK"
  if [ "$status" -ne 0 ]; then
    echo "warden + .github/workflows/codeql.yml wurde abgelehnt (Exit $status). Ausgabe: $output"
    return 1
  fi
  [[ "$output" == *"[role-write-scope] Rolle 'warden': 1 Datei(en) innerhalb der Schreibhoheit."* ]]
}

@test "(c) ROLE=warden mit .cursorrules ist erlaubt" {
  stage_file ".cursorrules"
  cd "$REPO"
  ROLE=warden run bash "$HOOK"
  if [ "$status" -ne 0 ]; then
    echo "warden + .cursorrules wurde abgelehnt (Exit $status). Ausgabe: $output"
    return 1
  fi
  [[ "$output" == *"[role-write-scope] Rolle 'warden': 1 Datei(en) innerhalb der Schreibhoheit."* ]]
}

@test "(d) ROLE=governance mit src/x.ts bleibt abgelehnt" {
  stage_file "src/x.ts"
  cd "$REPO"
  ROLE=governance run bash "$HOOK"
  [ "$status" -ne 0 ]
  [[ "$output" == *"[role-write-scope] FEHLER: Rolle 'governance' darf diese Pfade nicht schreiben:"* ]]
  [[ "$output" == *"src/x.ts"* ]]
}

@test "(e) ROLE=warden mit docs/x.md bleibt abgelehnt" {
  stage_file "docs/x.md"
  cd "$REPO"
  ROLE=warden run bash "$HOOK"
  [ "$status" -ne 0 ]
  [[ "$output" == *"[role-write-scope] FEHLER: Rolle 'warden' darf diese Pfade nicht schreiben:"* ]]
  [[ "$output" == *"docs/x.md"* ]]
}

@test "(f) ohne ROLE mit backlog/ und gestagtem AGENTS.md wird abgelehnt" {
  stage_file "AGENTS.md"
  cd "$REPO"
  run bash "$HOOK"
  [ "$status" -ne 0 ]
  [[ "$output" == *"[role-write-scope] FEHLER: Keine Rolle angegeben."* ]]
}
