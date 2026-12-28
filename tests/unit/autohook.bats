#!/usr/bin/env bats
# TASK-59 — Tests für die Härtung von .githooks/autohook.sh (Implementierung: warden).
#
# Geplante Änderungen laut Auftrag (Quelle: Template tmp/tpl-ref-abea742):
#   (1) stdin-Tempdatei unter <repo>/.tmp/ statt System-Temp/TMPDIR
#       (Selbstgeschlossenheit) -> RED gegen den aktuellen Stand.
#   (2) install sichert fremde Hooks als <hook>.pre-autohook.bak, bevor es
#       überschreibt -> RED gegen den aktuellen Stand.
#   (3) install verweigert das Überschreiben, wenn die Backup-Datei schon
#       existiert (Exit != 0, fremder Hook bleibt unverändert) -> RED.
#   (4) Regressionswächter (aktuell bereits grün, müssen grün BLEIBEN):
#       Dispatcher-Exit-Codes, feste Hook-Liste inkl. pre-merge-commit
#       (das Template leitet aus Verzeichnissen ab und würde
#       pre-merge-commit nicht installieren), Idempotenz der Installation.
#
# Der Dispatcher wird wie von Git aufgerufen: über einen Symlink
# .git/hooks/<typ> -> ../../.githooks/autohook.sh in einem Wegwerf-Repo.
# Die Kopie von autohook.sh bleibt inhaltlich unverändert (cat-Redirect).
# Alle Temporärpfade liegen unter <worktree>/tmp/ (gitignored); TMPDIR
# zeigt dorthin, nicht auf den Systemstandard.

setup() {
  WT_ROOT="$(cd "$BATS_TEST_DIRNAME/../.." && pwd -P)"
  AUTOHOOK_SRC="$WT_ROOT/.githooks/autohook.sh"
  if [ ! -f "$AUTOHOOK_SRC" ]; then
    fail "autohook.sh nicht gefunden: $AUTOHOOK_SRC"
  fi

  mkdir -p "$WT_ROOT/tmp"
  SCRATCH="$(mktemp -d "$WT_ROOT/tmp/bats-autohook.XXXXXX")"
  TEST_REPO="$SCRATCH/repo"
  mkdir -p "$SCRATCH/tmpdir" "$SCRATCH/home"
  export TMPDIR="$SCRATCH/tmpdir"
  export HOME="$SCRATCH/home"
  export GIT_CONFIG_NOSYSTEM=1
  export GIT_TERMINAL_PROMPT=0
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE
  unset AUTOHOOK_HOOKS AUTOHOOK_HOOKS_DIR AUTOHOOK_DEBUG AUTOHOOK_TRACE

  # --template= unterdrückt globale Hook-Templates: keine echten Hooks
  # im Test-Repository.
  git init -q --template= "$TEST_REPO"
  mkdir -p "$TEST_REPO/.git/hooks"
  mkdir -p "$TEST_REPO/.githooks/hooks/pre-push"
  cat "$AUTOHOOK_SRC" > "$TEST_REPO/.githooks/autohook.sh"
  chmod +x "$TEST_REPO/.githooks/autohook.sh"
  ln -s ../../.githooks/autohook.sh "$TEST_REPO/.git/hooks/pre-push"
}

teardown() {
  if [ -n "${SCRATCH:-}" ] && [ -d "$SCRATCH" ]; then
    rm -rf -- "$SCRATCH"
  fi
}

# Stub-Hook: schreibt Marker (Beweis der Ausführung) und endet mit code.
make_stub() {
  local name="$1" code="$2"
  printf '#!/usr/bin/env bash\nprintf ran > "%s"\nexit %s\n' \
    "$TEST_REPO/marker-$name" "$code" \
    > "$TEST_REPO/.githooks/hooks/pre-push/$name"
  chmod +x "$TEST_REPO/.githooks/hooks/pre-push/$name"
}

@test "Dispatcher endet mit Exit 0, wenn alle Stub-Hooks mit 0 enden" {
  make_stub 010-ok 0
  make_stub 020-ok 0

  cd "$TEST_REPO"
  run ./.git/hooks/pre-push </dev/null

  [ "$status" -eq 0 ]
  # Beide Hooks müssen gelaufen sein, nicht nur "Dispatcher irgendwie 0".
  [ -f "$TEST_REPO/marker-010-ok" ]
  [ -f "$TEST_REPO/marker-020-ok" ]
}

@test "Dispatcher endet ungleich 0, wenn ein Stub-Hook mit 7 endet" {
  make_stub 010-fail 7

  cd "$TEST_REPO"
  run ./.git/hooks/pre-push </dev/null

  [ "$status" -ne 0 ]
  # Der Fehler muss vom Hook stammen, nicht von einem Dispatcher-Abbruch
  # vor der Hook-Ausführung.
  [ -f "$TEST_REPO/marker-010-fail" ]
}

@test "stdin-Tempdatei liegt unter <repo>/.tmp/, Inhalt kommt beim Hook an" {
  # Der Stub protokolliert den Pfad seiner stdin-Datei (Linux: /proc) und
  # den Inhalt. Damit ist die Lage der Tempdatei entscheidbar, nicht nur
  # "irgendein Temp wurde benutzt".
  printf '#!/usr/bin/env bash\ncat > "%s"\nreadlink /proc/self/fd/0 > "%s"\nexit 0\n' \
    "$TEST_REPO/marker-stdin" "$TEST_REPO/marker-stdinpath" \
    > "$TEST_REPO/.githooks/hooks/pre-push/010-stdin"
  chmod +x "$TEST_REPO/.githooks/hooks/pre-push/010-stdin"

  cd "$TEST_REPO"
  run bash -c 'printf "hallo\n" | ./.git/hooks/pre-push'

  [ "$status" -eq 0 ]
  [ "$(cat "$TEST_REPO/marker-stdin")" = "hallo" ]
  [ -d "$TEST_REPO/.tmp" ]
  local stdin_path
  stdin_path="$(cat "$TEST_REPO/marker-stdinpath")"
  case "$stdin_path" in
    "$TEST_REPO/.tmp/"*) ;;
    *)
      echo "stdin-Tempdatei liegt nicht unter <repo>/.tmp/: $stdin_path"
      return 1
      ;;
  esac
}

@test "install legt pre-merge-commit an, auch ohne hooks/pre-merge-commit-Verzeichnis" {
  # Regressionswächter: Die feste Hook-Liste muss pre-merge-commit behalten;
  # eine rein verzeichnisabgeleitete Liste (Template) würde ihn verlieren.
  mkdir -p "$TEST_REPO/.githooks/hooks/pre-commit" "$TEST_REPO/.githooks/hooks/commit-msg"

  cd "$TEST_REPO"
  run bash .githooks/autohook.sh install

  [ "$status" -eq 0 ]
  local t
  for t in pre-commit commit-msg pre-merge-commit; do
    if [ ! -L "$TEST_REPO/.git/hooks/$t" ]; then
      echo "Hook $t ist kein Symlink"
      return 1
    fi
    [ "$(basename "$(readlink "$TEST_REPO/.git/hooks/$t")")" = "autohook.sh" ]
    [ -x "$TEST_REPO/.git/hooks/$t" ]
  done
}

@test "install sichert einen fremden Hook als .pre-autohook.bak" {
  printf 'fremd\n' > "$TEST_REPO/.git/hooks/pre-commit"
  chmod +x "$TEST_REPO/.git/hooks/pre-commit"

  cd "$TEST_REPO"
  AUTOHOOK_HOOKS=pre-commit run bash .githooks/autohook.sh install

  [ "$status" -eq 0 ]
  [ -f "$TEST_REPO/.git/hooks/pre-commit.pre-autohook.bak" ]
  [ "$(cat "$TEST_REPO/.git/hooks/pre-commit.pre-autohook.bak")" = "fremd" ]
  [ -L "$TEST_REPO/.git/hooks/pre-commit" ]
  [ "$(basename "$(readlink "$TEST_REPO/.git/hooks/pre-commit")")" = "autohook.sh" ]
}

@test "install verweigert Überschreiben, wenn die Backup-Datei bereits existiert" {
  printf 'fremd\n' > "$TEST_REPO/.git/hooks/pre-commit"
  chmod +x "$TEST_REPO/.git/hooks/pre-commit"
  printf 'alt\n' > "$TEST_REPO/.git/hooks/pre-commit.pre-autohook.bak"

  cd "$TEST_REPO"
  AUTOHOOK_HOOKS=pre-commit run bash .githooks/autohook.sh install

  if [ "$status" -eq 0 ]; then
    echo "Installation wurde trotz existierender Backup-Datei nicht verweigert. Ausgabe: $output"
    return 1
  fi
  [[ "$output" == *"Backup-Datei existiert bereits"* ]]
  # Fremder Hook und Backup bleiben unverändert.
  [ ! -L "$TEST_REPO/.git/hooks/pre-commit" ]
  [ "$(cat "$TEST_REPO/.git/hooks/pre-commit")" = "fremd" ]
  [ "$(cat "$TEST_REPO/.git/hooks/pre-commit.pre-autohook.bak")" = "alt" ]
}

@test "install ist idempotent: zweiter Lauf sichert keine autohook-Symlinks" {
  cd "$TEST_REPO"
  AUTOHOOK_HOOKS=pre-commit run bash .githooks/autohook.sh install
  [ "$status" -eq 0 ]
  AUTOHOOK_HOOKS=pre-commit run bash .githooks/autohook.sh install
  [ "$status" -eq 0 ]
  [ -L "$TEST_REPO/.git/hooks/pre-commit" ]
  # Kein Backup von autohook-eigenen Symlinks.
  local bak
  bak="$(find "$TEST_REPO/.git/hooks" -name '*.pre-autohook.bak')"
  [ -z "$bak" ]
}
