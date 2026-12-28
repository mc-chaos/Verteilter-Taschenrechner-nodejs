#!/usr/bin/env bats
# TASK-59 — RED-Test für den pre-commit-Hook
# .githooks/hooks/pre-commit/080-backlog-worktree (Implementierung: warden).
#
# Verhalten laut Auftrag (Quelle: Template tmp/tpl-ref-abea742):
#   (a) Commit aus einem verknüpften Worktree mit gestagter backlog-Datei
#       wird abgelehnt (Exit != 0, HEAD unverändert), mit der Meldung
#       "[backlog-worktree] FEHLER: backlog/ wird nur im Haupt-Checkout geändert."
#       und Auflistung der gestagten Pfade.
#   (b) Commit aus einem verknüpften Worktree ohne backlog-Pfade ist erlaubt.
#   (c) Commit im Haupt-Checkout mit backlog-Pfaden ist erlaubt.
#
# Konventionen wie tests/hooks/070-prevent-main-commit.bats: Wegwerf-Repo
# unter $PROJECT_ROOT/tmp (kein System-Temp), isolierte Git-Umgebung,
# Historie vor Hook-Installation. Fehlt der Hook (RED), scheitert Fall (a)
# am unblockierten Commit; (b)/(c) sind dann positiv leer und werden erst
# mit installiertem Hook aussagekräftig.

setup() {
  PROJECT_ROOT="$(cd "$BATS_TEST_DIRNAME/../.." && pwd)"
  HOOK_SOURCE="$PROJECT_ROOT/.githooks/hooks/pre-commit/080-backlog-worktree"

  mkdir -p "$PROJECT_ROOT/tmp"
  SANDBOX="$(mktemp -d "$PROJECT_ROOT/tmp/bats-080.XXXXXX")"
  REPO="$SANDBOX/repo"
  WT="$SANDBOX/wt"
  mkdir -p "$REPO" "$SANDBOX/home"

  # Deterministische, isolierte Git-Umgebung: keine System-/Global-Config,
  # keine Identität aus dem Host, kein Terminal-Prompt, kein Netz.
  export HOME="$SANDBOX/home"
  export XDG_CONFIG_HOME="$SANDBOX/home/.config"
  export GIT_CONFIG_NOSYSTEM=1
  export GIT_TERMINAL_PROMPT=0
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE

  git -C "$REPO" init -q -b main
  git -C "$REPO" config user.name "Prover Test"
  git -C "$REPO" config user.email "prover@test.invalid"
  git -C "$REPO" config commit.gpgsign false

  printf 'basis\n' > "$REPO/datei.txt"
  git -C "$REPO" add datei.txt
  git -C "$REPO" commit -qm "basis"

  # Verknüpfter Worktree auf Feature-Branch; Hooks werden erst danach
  # installiert, damit Setup-Commits nicht blockiert werden.
  git -C "$REPO" worktree add -q "$WT" -b "M3/task-59-test"

  if [ -f "$HOOK_SOURCE" ]; then
    # .git/hooks des Haupt-Checkouts gilt auch für den verknüpften Worktree
    # (gemeinsames Hook-Verzeichnis).
    cp "$HOOK_SOURCE" "$REPO/.git/hooks/pre-commit"
    chmod +x "$REPO/.git/hooks/pre-commit"
  fi
}

teardown() {
  if [ -n "${SANDBOX:-}" ] && [ -d "${SANDBOX:-}" ]; then
    rm -rf -- "$SANDBOX"
  fi
}

@test "(a) Worktree-Commit mit gestagter backlog-Datei wird abgelehnt, HEAD bleibt unverändert" {
  local head_before
  head_before="$(git -C "$WT" rev-parse HEAD)"

  mkdir -p "$WT/backlog/tasks"
  printf -- '---\nid: TASK-99\n---\n' > "$WT/backlog/tasks/task-99 - test.md"
  git -C "$WT" add "backlog/tasks/task-99 - test.md"
  run git -C "$WT" commit -m "backlog im worktree"

  if [ "$status" -eq 0 ]; then
    echo "Worktree-Commit mit backlog/ wurde nicht blockiert (Exit 0). Ausgabe: $output"
    return 1
  fi
  # Meldung byte-genau laut Template-Zeile 30.
  [[ "$output" == *"[backlog-worktree] FEHLER: backlog/ wird nur im Haupt-Checkout geändert."* ]]
  # Der gestagte Pfad muss in der Fehlerausgabe genannt sein.
  [[ "$output" == *"backlog/tasks/task-99 - test.md"* ]]
  local head_after
  head_after="$(git -C "$REPO" rev-parse "M3/task-59-test")"
  if [ "$head_after" != "$head_before" ]; then
    echo "HEAD hat sich trotz Ablehnung bewegt: $head_before -> $head_after"
    return 1
  fi
}

@test "(b) Worktree-Commit ohne backlog-Pfade ist erlaubt" {
  local head_before
  head_before="$(git -C "$WT" rev-parse HEAD)"

  printf 'aenderung im worktree\n' >> "$WT/datei.txt"
  git -C "$WT" add datei.txt
  run git -C "$WT" commit -m "ohne backlog im worktree"

  if [ "$status" -ne 0 ]; then
    echo "Worktree-Commit ohne backlog/ wurde abgelehnt (Exit $status). Ausgabe: $output"
    return 1
  fi
  [ "$(git -C "$WT" rev-parse HEAD)" != "$head_before" ]
}

@test "(c) Haupt-Checkout-Commit mit backlog-Pfaden ist erlaubt" {
  local head_before
  head_before="$(git -C "$REPO" rev-parse HEAD)"

  mkdir -p "$REPO/backlog/tasks"
  printf -- '---\nid: TASK-99\n---\n' > "$REPO/backlog/tasks/task-99 - test.md"
  git -C "$REPO" add "backlog/tasks/task-99 - test.md"
  run git -C "$REPO" commit -m "backlog im haupt-checkout"

  if [ "$status" -ne 0 ]; then
    echo "Haupt-Checkout-Commit mit backlog/ wurde abgelehnt (Exit $status). Ausgabe: $output"
    return 1
  fi
  [ "$(git -C "$REPO" rev-parse HEAD)" != "$head_before" ]
}
