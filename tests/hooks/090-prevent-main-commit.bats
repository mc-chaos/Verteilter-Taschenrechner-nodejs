#!/usr/bin/env bats
# TASK-57 / E2-2026-12-28-SYNC-REGEL — Test für den pre-commit-Hook
# .githooks/hooks/pre-commit/090-prevent-main-commit (Implementierung: warden).
# TASK-59: Hook von 070- auf 090-prevent-main-commit umbenannt (Freigabe
# erteilt); Test und Hook-Pfad entsprechend umgestellt. Solange warden die
# Umbenennung nicht abgeschlossen hat, sind (a)/(d) RED.
#
# Verhalten laut Auftrag:
#   (a) Direkte Commits auf main werden abgelehnt (Exit != 0, HEAD unverändert).
#   (b) Commits auf einem Feature-Branch sind erlaubt.
#   (c) Merge-Commits aus `git merge --no-ff` auf main sind erlaubt (2 Parents).
#   (d) Vorgetäuschtes .git/MERGE_HEAD == HEAD gilt nicht als Merge:
#       der direkte Commit auf main wird abgelehnt.
#
# Empirische Befunde (git 2.56.1, Wegwerf-Repos unter tmp/):
#   - `git merge` ruft NICHT pre-commit, sondern pre-merge-commit. Damit der
#     Hook den Merge-Pfad überhaupt durchläuft, wird die Hook-Kopie zusätzlich
#     als pre-merge-commit installiert (entspricht dem git-Sample-Hook und
#     autohook.sh, das beide Hook-Typen installiert). Ohne diese Kopie wäre
#     Fall (c) vacuous: Jeder Merge käme durch, gleichgültig was der Hook prüft.
#   - Bei MERGE_HEAD == HEAD legt `git commit` ohne blockierenden Hook einen
#     Commit mit EINEM Parent an; git selbst lehnt nicht ab. Die Ablehnung in
#     Fall (d) muss also vom Hook kommen, nicht von git.
#
# Jeder Test baut ein eigenes Wegwerf-Repo unter $PROJECT_ROOT/tmp
# (kein System-Temp). Die gesamte Historie entsteht VOR der Hook-Installation,
# damit der Hook die Setup-Commits nicht blockiert.

setup() {
  PROJECT_ROOT="$(cd "$BATS_TEST_DIRNAME/../.." && pwd)"
  HOOK_SOURCE="$PROJECT_ROOT/.githooks/hooks/pre-commit/090-prevent-main-commit"
  FEATURE_BRANCH="M3/task-57-test-feature"

  mkdir -p "$PROJECT_ROOT/tmp"
  SANDBOX="$(mktemp -d "$PROJECT_ROOT/tmp/bats-hook.XXXXXX")"
  REPO="$SANDBOX/repo"
  mkdir -p "$REPO" "$SANDBOX/home"

  # Deterministische, isolierte Git-Umgebung: keine System-/Global-Config,
  # keine Identität aus dem Host, kein Terminal-Prompt.
  export HOME="$SANDBOX/home"
  export XDG_CONFIG_HOME="$SANDBOX/home/.config"
  export GIT_CONFIG_NOSYSTEM=1
  export GIT_TERMINAL_PROMPT=0
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE

  git -C "$REPO" init -q -b main
  git -C "$REPO" config user.name "Prover Test"
  git -C "$REPO" config user.email "prover@test.invalid"
  git -C "$REPO" config commit.gpgsign false

  # Historie vor Hook-Installation: main divergiert vom Feature-Branch,
  # damit Fall (c) ein echter Merge mit zwei Parents ist.
  printf 'basis\n' > "$REPO/datei.txt"
  git -C "$REPO" add datei.txt
  git -C "$REPO" commit -qm "basis"
  git -C "$REPO" checkout -q -b "$FEATURE_BRANCH"
  printf 'feature\n' > "$REPO/datei.txt"
  git -C "$REPO" commit -qam "feature"
  git -C "$REPO" checkout -q main
  printf 'main\n' > "$REPO/zweite-datei.txt"
  git -C "$REPO" add zweite-datei.txt
  git -C "$REPO" commit -qm "main zweite datei"

  # Echten Hook als Kopie installieren, falls vorhanden. Fehlt er (RED),
  # scheitern die Verhaltens-Assertions (a)/(d) am unblockierten Commit.
  if [ -f "$HOOK_SOURCE" ]; then
    cp "$HOOK_SOURCE" "$REPO/.git/hooks/pre-commit"
    # git merge ruft pre-merge-commit, nicht pre-commit (Befund oben).
    cp "$HOOK_SOURCE" "$REPO/.git/hooks/pre-merge-commit"
    chmod +x "$REPO/.git/hooks/pre-commit" "$REPO/.git/hooks/pre-merge-commit"
  fi
}

teardown() {
  if [ -n "${SANDBOX:-}" ] && [ -d "${SANDBOX:-}" ]; then
    rm -rf -- "$SANDBOX"
  fi
}

@test "(a) direkter Commit auf main wird abgelehnt, HEAD bleibt unverändert" {
  [ "$(git -C "$REPO" symbolic-ref --short HEAD)" = "main" ]
  local head_before
  head_before="$(git -C "$REPO" rev-parse HEAD)"

  printf 'aenderung auf main\n' >> "$REPO/datei.txt"
  git -C "$REPO" add datei.txt
  run git -C "$REPO" commit -m "direkter Commit auf main"

  if [ "$status" -eq 0 ]; then
    echo "Commit auf main wurde nicht blockiert (Exit 0). Ausgabe: $output"
    return 1
  fi
  local head_after
  head_after="$(git -C "$REPO" rev-parse HEAD)"
  if [ "$head_after" != "$head_before" ]; then
    echo "HEAD hat sich trotz Ablehnung bewegt: $head_before -> $head_after"
    return 1
  fi
}

@test "(b) Commit auf Feature-Branch ist erlaubt" {
  git -C "$REPO" checkout -q "$FEATURE_BRANCH"
  local head_before
  head_before="$(git -C "$REPO" rev-parse HEAD)"

  printf 'aenderung auf feature\n' >> "$REPO/datei.txt"
  git -C "$REPO" add datei.txt
  run git -C "$REPO" commit -m "Commit auf Feature-Branch"

  if [ "$status" -ne 0 ]; then
    echo "Feature-Commit wurde abgelehnt (Exit $status). Ausgabe: $output"
    return 1
  fi
  [ "$(git -C "$REPO" symbolic-ref --short HEAD)" = "$FEATURE_BRANCH" ]
  [ "$(git -C "$REPO" rev-parse HEAD)" != "$head_before" ]
  # Genau ein Parent (kein Merge-Commit).
  local -a felder
  read -r -a felder <<< "$(git -C "$REPO" rev-list --parents -n 1 HEAD)"
  [ "${#felder[@]}" -eq 2 ]
}

@test "(c) Merge-Commit per git merge --no-ff auf main ist erlaubt (zwei Parents)" {
  [ "$(git -C "$REPO" symbolic-ref --short HEAD)" = "main" ]
  local head_before
  head_before="$(git -C "$REPO" rev-parse HEAD)"

  run git -C "$REPO" merge --no-ff "$FEATURE_BRANCH" -m "Merge Feature-Branch nach main"

  if [ "$status" -ne 0 ]; then
    echo "Merge auf main wurde abgelehnt (Exit $status). Ausgabe: $output"
    return 1
  fi
  [ "$(git -C "$REPO" symbolic-ref --short HEAD)" = "main" ]
  [ "$(git -C "$REPO" rev-parse HEAD)" != "$head_before" ]
  # Merge-Commit: genau zwei Parents.
  local -a felder
  read -r -a felder <<< "$(git -C "$REPO" rev-list --parents -n 1 HEAD)"
  if [ "${#felder[@]}" -ne 3 ]; then
    echo "HEAD ist kein Merge-Commit mit zwei Parents: $(git -C "$REPO" rev-list --parents -n 1 HEAD)"
    return 1
  fi
}

@test "(d) vorgetäuschtes MERGE_HEAD (= HEAD) gilt nicht als Merge: Commit auf main blockiert" {
  [ "$(git -C "$REPO" symbolic-ref --short HEAD)" = "main" ]
  local head_before
  head_before="$(git -C "$REPO" rev-parse HEAD)"

  printf 'aenderung mit fake merge\n' >> "$REPO/datei.txt"
  git -C "$REPO" add datei.txt
  # Vortäuschen: MERGE_HEAD zeigt auf HEAD selbst (kein echter Merge).
  git -C "$REPO" rev-parse HEAD > "$REPO/.git/MERGE_HEAD"
  [ -f "$REPO/.git/MERGE_HEAD" ]

  run git -C "$REPO" commit -m "Commit mit vorgetaeuschtem MERGE_HEAD"

  if [ "$status" -eq 0 ]; then
    echo "Commit mit gefälschtem MERGE_HEAD wurde nicht blockiert (Exit 0). Ausgabe: $output"
    return 1
  fi
  local head_after
  head_after="$(git -C "$REPO" rev-parse HEAD)"
  if [ "$head_after" != "$head_before" ]; then
    echo "HEAD hat sich trotz Ablehnung bewegt: $head_before -> $head_after"
    return 1
  fi
}
