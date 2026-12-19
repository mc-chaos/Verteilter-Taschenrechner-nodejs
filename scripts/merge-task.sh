#!/usr/bin/env bash
# scripts/merge-task.sh — Merge eines Task-Branches in den Haupt-Checkout.
#
# Dieses Repository hat kein Remote: Merges laufen lokal mit --no-ff nach
# grünen Gates. Der Haupt-Checkout ist dauerhaft dirty, deshalb kapselt
# dieses Skript die wiederholte, fehleranfällige Prozedur:
#   1. Haupt-Checkout prüfen (kein Worktree, HEAD auf main),
#   2. Branch prüfen,
#   3. Arbeitsstand sichern (Binärdiffs, Status und Stash-Hash nach
#      tmp/merge-<task-id>/),
#   4. Arbeitsstand stashen und prüfen, dass er weg ist,
#   5. Merge mit --no-ff und den Trailern Role/Task ausführen,
#   6. Stash wiederherstellen,
#   7. Status mit der Sicherung vergleichen,
#   8. prüfen, dass ein Merge-Commit mit dem Branch-Tip als zweitem Parent
#      entstanden ist (sonst "Already up to date").
#
# Aufruf (aus dem Haupt-Checkout):
#   scripts/merge-task.sh <branch> <task-id>
#   scripts/merge-task.sh -h | --help
#
# Exit-Codes:
#   0  Merge erfolgreich (Merge-Commit geprüft), Arbeitsstand wie vorher
#   1  Fehler (HEAD nicht main, Merge, Stash, Hook, kein Merge-Commit)
#   2  falsche Aufrufargumente
#   3  Merge durchgeführt, aber Arbeitsstand weicht von der Sicherung ab

set -euo pipefail

die() {
  printf 'FEHLER: %s\n' "$*" >&2
  exit 1
}

warn() {
  printf 'WARNUNG: %s\n' "$*" >&2
}

usage() {
  cat <<'EOF'
Aufruf (aus dem Haupt-Checkout):
  scripts/merge-task.sh <branch> <task-id>
  scripts/merge-task.sh -h | --help

Führt einen lokalen Merge mit --no-ff in den Haupt-Checkout aus (HEAD muss
auf main stehen). Der Arbeitsstand wird vorher gesichert
(tmp/merge-<task-id>/, git stash) und nachher wiederhergestellt.

Exit-Codes: 0 Erfolg (Merge-Commit geprüft), 1 Fehler,
            2 falsche Argumente, 3 abweichender Arbeitsstand.
EOF
}

# -h/--help gibt die Usage auf stdout aus und endet erfolgreich.
case "${1:-}" in
-h | --help)
  usage
  exit 0
  ;;
esac

# Beide Argumente sind Pflicht und dürfen nicht leer sein.
if [ $# -ne 2 ]; then
  usage >&2
  exit 2
fi

branch="$1"
task_id="$2"
if [ -z "$branch" ] || [ -z "$task_id" ]; then
  printf 'FEHLER: <branch> und <task-id> dürfen nicht leer sein.\n' >&2
  usage >&2
  exit 2
fi

# Die Task-ID wird Teil eines Verzeichnisnamens unter tmp/; ein Pfadtrenner
# würde die Sicherung aus tmp/ herausziehen.
case "$task_id" in
*/*) die "Ungültige Task-ID '$task_id': kein '/' erlaubt." ;;
esac

# Vom Repository-Wurzelverzeichnis aus arbeiten, nicht vom Aufrufverzeichnis.
root="$(git rev-parse --show-toplevel 2>/dev/null)" || die "Kein Git-Repository gefunden."
cd "$root"

# Merges finden im Haupt-Checkout statt. In einem Worktree zeigt --git-dir auf
# <common>/worktrees/<name>, --git-common-dir dagegen auf das gemeinsame .git.
git_dir="$(git rev-parse --git-dir)"
common_dir="$(git rev-parse --git-common-dir)"
case "$git_dir" in
/*) ;;
*) git_dir="$root/$git_dir" ;;
esac
case "$common_dir" in
/*) ;;
*) common_dir="$root/$common_dir" ;;
esac
git_dir="$(cd "$git_dir" && pwd -P)"
common_dir="$(cd "$common_dir" && pwd -P)"
if [ "$git_dir" != "$common_dir" ]; then
  die "Dies ist ein Worktree ($git_dir). Merges finden im Haupt-Checkout statt ($common_dir)."
fi

# Gemergt wird ausschließlich auf main im Haupt-Checkout.
current_branch="$(git symbolic-ref --short HEAD 2>/dev/null || true)"
if [ "$current_branch" != "main" ]; then
  die "HEAD steht nicht auf 'main' (aktuell: '${current_branch:-detached HEAD}'). Merges laufen auf main."
fi

# Ein hängender Merge von einem früheren Lauf würde Stash und Merge verwirren.
if git rev-parse -q --verify MERGE_HEAD >/dev/null; then
  die "Ein Merge ist bereits im Gange (MERGE_HEAD vorhanden). Zuerst abschließen oder abbrechen."
fi

if ! git rev-parse --verify --quiet "refs/heads/$branch" >/dev/null; then
  die "Branch '$branch' existiert nicht."
fi
# Tip vor dem Merge festhalten: Der zweite Parent des Merge-Commits muss
# genau dieser Commit sein.
branch_tip="$(git rev-parse --verify "refs/heads/$branch")"

# --- 3. Arbeitsstand sichern ----------------------------------------------
backup_dir="$root/tmp/merge-$task_id"
mkdir -p "$backup_dir"
# Liegt die Sicherung nicht außerhalb von git, landet sie selbst im Stash und
# die Prüfung nach dem Stash würde fälschlich abbrechen.
if ! git check-ignore -q "$backup_dir"; then
  die "Sicherungsverzeichnis '$backup_dir' wird von git nicht ignoriert; Abbruch, damit die Sicherung nicht im Stash landet."
fi

# --binary erhält Binärinhalte; sonst stünde in der Sicherung nur
# "Binary files ... differ" und sie wäre nicht vollständig.
git diff --cached --binary >"$backup_dir/staged.diff"
git diff --binary >"$backup_dir/unstaged.diff"
git ls-files --others --exclude-standard >"$backup_dir/untracked.txt"
git status --short >"$backup_dir/status-before.txt"

# --- 4. Arbeitsstand stashen ----------------------------------------------
# Ohne Änderungen gibt es nichts zu sichern; dann darf auch kein alter Stash
# gepoppt werden.
stashed=0
stash_msg="pre-merge $task_id"
if [ -s "$backup_dir/status-before.txt" ]; then
  # Stash-Commit-Hash notieren: git stash create ändert weder Arbeitsbaum noch
  # refs/stash und ist damit ein Notanker, falls der Push später scheitert.
  if stash_hash="$(git stash create "$stash_msg")" && [ -n "$stash_hash" ]; then
    printf '%s\n' "$stash_hash" >"$backup_dir/stash-create.txt"
  else
    printf '(kein Stash-Commit erzeugt)\n' >"$backup_dir/stash-create.txt"
  fi
  if ! git stash push --include-untracked -m "$stash_msg" >&2; then
    die "git stash push ist fehlgeschlagen; der Haupt-Checkout wurde nicht verändert."
  fi
  if [ -n "$(git status --short)" ]; then
    die "Haupt-Checkout ist nach dem Stash nicht leer. Stash '$stash_msg' bleibt erhalten."
  fi
  stashed=1
fi

# --- 5. Merge -------------------------------------------------------------
# HEAD vor dem Merge festhalten: Nur ein neuer Commit beweist, dass dieser
# Lauf wirklich gemergt hat (HEAD^2 allein wäre auch beim früheren
# Merge-Commit desselben Branch korrekt).
head_before="$(git rev-parse HEAD)"
if ! ROLE=orchestrator git merge --no-ff "$branch" \
  -m "Merge branch '$branch' ($task_id)" \
  -m "Role: orchestrator" \
  -m "Task: $task_id"; then
  # Unterscheiden: Der Merge selbst ist gescheitert (Konflikt) oder nur der
  # Merge-Commit wurde von einem Hook abgebrochen.
  if git rev-parse -q --verify MERGE_HEAD >/dev/null &&
    [ -z "$(git diff --name-only --diff-filter=U)" ]; then
    printf 'Merge-Inhalt ist sauber, aber der Merge-Commit wurde abgebrochen (Hook).\n' >&2
    printf 'Commit wird mit denselben Trailern nachgezogen.\n' >&2
    if ! ROLE=orchestrator git commit \
      -m "Merge branch '$branch' ($task_id)" \
      -m "Role: orchestrator" \
      -m "Task: $task_id"; then
      die "git commit ist ebenfalls fehlgeschlagen. Der Merge ist nicht abgeschlossen. Stash '$stash_msg' bleibt erhalten."
    fi
  else
    if git rev-parse -q --verify MERGE_HEAD >/dev/null; then
      die "Merge von '$branch' fehlgeschlagen (Konflikt). Erst 'git merge --abort' ausführen, bevor Stash '$stash_msg' gepoppt wird; der Stash bleibt erhalten und nichts wurde aufgelöst."
    fi
    die "Merge von '$branch' fehlgeschlagen (Fehler). Stash '$stash_msg' bleibt erhalten; nichts wurde aufgelöst."
  fi
fi
merge_commit="$(git rev-parse HEAD)"

# --- 6. Stash wiederherstellen --------------------------------------------
if [ "$stashed" -eq 1 ]; then
  if ! git stash pop --index >&2; then
    die "git stash pop --index fehlgeschlagen (Konflikt?). Stash '$stash_msg' bleibt erhalten; Konflikte wurden nicht aufgelöst."
  fi
fi

# --- 7. Status mit der Sicherung vergleichen ------------------------------
git status --short >"$backup_dir/status-after.txt"
if ! diff -u "$backup_dir/status-before.txt" "$backup_dir/status-after.txt"; then
  warn "Arbeitsstand nach dem Merge weicht von der Sicherung ab (siehe oben). Sicherung: $backup_dir"
  exit 3
fi

# --- 8. Merge-Commit prüfen ----------------------------------------------
# --no-ff erzeugt einen Merge-Commit mit dem Branch-Tip als zweitem Parent.
# HEAD muss sich gegenüber dem Lauf davor bewegt haben: Ist HEAD bereits der
# frühere Merge-Commit desselben Branch, stimmt HEAD^2 zwar, aber dieser Lauf
# hat nichts gemergt ("Already up to date") – das ist kein Erfolg.
second_parent="$(git rev-parse -q --verify HEAD^2 2>/dev/null || true)"
if [ "$merge_commit" = "$head_before" ] || [ -z "$second_parent" ]; then
  die "Branch '$branch' ist bereits gemergt / nichts zu mergen (\"Already up to date\"): kein neuer Merge-Commit entstanden."
fi
if [ "$second_parent" != "$branch_tip" ]; then
  die "Merge-Commit passt nicht: zweiter Parent '$second_parent' ist nicht der Tip von '$branch' ('$branch_tip'); hat sich der Branch während des Merges bewegt?"
fi

printf 'Merge erfolgreich: %s (Branch %s, Task %s)\n' "$merge_commit" "$branch" "$task_id"
