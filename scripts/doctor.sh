#!/bin/bash
# Linting: shellcheck scripts/doctor.sh
# Testing: bash -n scripts/doctor.sh; manuell
# Frameworks: git, jq, uv, python3

set -uo pipefail

oks=0
failures=0
warnings=0
skipped=0

ok() {
  echo "[ok]   $1"
  oks=$((oks + 1))
}
na() {
  echo "[n/a]  $1"
  skipped=$((skipped + 1))
}
warn() {
  echo "[warn] $1"
  warnings=$((warnings + 1))
}
fail() {
  echo "[fail] $1"
  failures=$((failures + 1))
}

# Immer vom Repository-Root aus arbeiten, damit die Ergebnisse nicht von
# dem Verzeichnis abhängen, aus dem das Skript aufgerufen wurde.
repo_root=""
if git rev-parse --git-dir >/dev/null 2>&1; then
  repo_root="$(git rev-parse --show-toplevel)"
  cd "$repo_root" || echo "[warn] Wechsel ins Repository-Root fehlgeschlagen"
fi

echo "== Startprobe =="

if [ -n "$repo_root" ]; then
  ok "Git-Repository ($repo_root)"
else
  fail "kein Git-Repository"
fi

# Tatsächlichen Hook-Pfad bestimmen: core.hooksPath hat Vorrang vor
# dem Standard .git/hooks.
hooks_path=""
if [ -n "$repo_root" ]; then
  configured_hooks="$(git config --get core.hooksPath 2>/dev/null || true)"
  if [ -n "$configured_hooks" ]; then
    case "$configured_hooks" in
    /*) hooks_path="$configured_hooks" ;;
    *) hooks_path="$repo_root/$configured_hooks" ;;
    esac
    ok "core.hooksPath gesetzt ($configured_hooks)"
  else
    hooks_path="$(git rev-parse --git-path hooks)"
    case "$hooks_path" in
    /*) ;;
    *) hooks_path="$repo_root/$hooks_path" ;;
    esac
  fi
fi

# Erwartete Hook-Typen aus den vorhandenen Verzeichnissen ableiten.
# Dadurch werden auch die post-Hooks (post-checkout, post-merge) geprüft.
expected_hooks=()
if [ -d .githooks/hooks ]; then
  for hook_dir in .githooks/hooks/*/; do
    [ -d "$hook_dir" ] || continue
    expected_hooks+=("$(basename "$hook_dir")")
  done
else
  warn ".githooks/hooks/ fehlt"
fi

echo "== Hooks =="

if [ -n "$hooks_path" ] && [ "${#expected_hooks[@]}" -gt 0 ]; then
  for hook in "${expected_hooks[@]}"; do
    hook_link="$hooks_path/$hook"
    if [ -e "$hook_link" ] || [ -L "$hook_link" ]; then
      ok "Hook ${hook} installiert"
    else
      fail "Hook ${hook} fehlt (bash .githooks/autohook.sh install)"
    fi
  done

  for hook in "${expected_hooks[@]}"; do
    hook_link="$hooks_path/$hook"
    if [ -L "$hook_link" ]; then
      hook_target="$(readlink "$hook_link")"
      if [ "$(basename "$hook_target")" = "autohook.sh" ]; then
        ok "Hook ${hook} verweist auf autohook.sh"
      else
        fail "Hook ${hook} verweist nicht auf autohook.sh (-> ${hook_target})"
      fi
    elif [ -e "$hook_link" ]; then
      fail "Hook ${hook} ist kein Symlink auf autohook.sh"
    fi
  done
elif [ "${#expected_hooks[@]}" -eq 0 ]; then
  warn "keine Hook-Typen unter .githooks/hooks/ gefunden"
fi

# Alle Hook-Skripte müssen ausführbar sein.
if [ -d .githooks/hooks ]; then
  not_executable=0
  while IFS= read -r -d '' hook_script; do
    if [ ! -x "$hook_script" ]; then
      fail "Hook-Skript nicht ausführbar: $hook_script"
      not_executable=1
    fi
  done < <(find .githooks/hooks -type f -print0)
  if [ "$not_executable" -eq 0 ]; then
    ok "alle Hook-Skripte ausführbar"
  fi
fi

echo "== Python (optional) =="

# uv/python3 nur prüfen, wenn das Projekt Python-Dateien enthält.
has_python=0
if [ -f pyproject.toml ] || [ -f uv.lock ]; then
  has_python=1
fi

if [ "$has_python" -eq 1 ]; then
  if command -v uv >/dev/null 2>&1; then
    ok "uv vorhanden"
    if [ -f uv.lock ]; then
      if uv lock --check >/dev/null 2>&1; then
        ok "uv.lock konsistent"
      else
        fail "uv.lock passt nicht zu pyproject.toml"
      fi
    else
      warn "uv.lock fehlt"
    fi
  else
    warn "uv nicht installiert (pyproject.toml/uv.lock vorhanden)"
  fi

  if command -v python3 >/dev/null 2>&1; then
    ok "python3 vorhanden"
  else
    warn "python3 nicht installiert (pyproject.toml/uv.lock vorhanden)"
  fi
else
  na "uv/python3: nicht anwendbar (kein pyproject.toml/uv.lock)"
fi

echo "== Versionsquelle =="

# Sprachneutral: die erste vorhandene Quelle gewinnt, analog zu
# .githooks/hooks/pre-push/020-tag-version-consistency.
version_source=""
if [ -f pyproject.toml ]; then
  version_source="pyproject.toml ([project].version)"
elif [ -f package.json ]; then
  version_source="package.json (.version)"
elif [ -f VERSION ]; then
  version_source="VERSION"
fi

if [ -n "$version_source" ]; then
  ok "Versionsquelle: $version_source"
else
  warn "keine Versionsquelle (pyproject.toml, package.json oder VERSION) – SemVer-Pflicht: eine Quelle anlegen"
fi

echo "== Branch-Muster =="

if [ ! -d backlog ]; then
  na "Branch-Muster: backlog/ fehlt (Pre-Projekt)"
elif [ "${BRANCH_CHECK:-}" = "off" ]; then
  ok "Branch-Muster: BRANCH_CHECK=off"
else
  branch_pattern="${BRANCH_PATTERN:-^M[0-9]+(\.[0-9]+)?/task-[0-9]+(\.[0-9]+)?(-[a-z0-9-]+)?$}"
  current_branch=""
  if [ -n "$repo_root" ]; then
    current_branch="$(git symbolic-ref --short HEAD 2>/dev/null || true)"
  fi
  if [ -z "$current_branch" ]; then
    warn "Branch-Muster: aktueller Branch nicht ermittelbar (Detached HEAD?)"
  elif [ "$current_branch" = "main" ]; then
    na "Branch-Muster: '$current_branch' ist geschützt und wird nicht geprüft"
  elif [[ "$current_branch" =~ $branch_pattern ]]; then
    ok "Branch-Muster: '$current_branch' entspricht dem Muster"
  else
    warn "Branch-Muster: '$current_branch' entspricht nicht '$branch_pattern' (Overrides: BRANCH_PATTERN, BRANCH_CHECK=off)"
  fi
fi

echo "== Dateien =="

if [ ! -f skills-lock.json ]; then
  warn "skills-lock.json fehlt"
elif command -v jq >/dev/null 2>&1; then
  if jq empty skills-lock.json >/dev/null 2>&1; then
    ok "skills-lock.json gültig"
  else
    fail "skills-lock.json ungültig"
  fi
elif command -v python3 >/dev/null 2>&1; then
  if python3 -m json.tool skills-lock.json >/dev/null 2>&1; then
    ok "skills-lock.json gültig"
  else
    fail "skills-lock.json ungültig"
  fi
else
  warn "skills-lock.json nicht prüfbar (jq und python3 fehlen)"
fi

# Lokale Lockfile-Eintraege (skillPathScope "project") muessen auf eine
# existierende Datei zeigen. Eintraege mit Scope "upstream" verweisen auf das
# Upstream-Repository und werden hier nicht geprueft.
if [ -f skills-lock.json ] && command -v jq >/dev/null 2>&1; then
  local_paths=$(jq -r '.skills // {} | to_entries[] | select(.value.skillPathScope == "project") | .value.skillPath' skills-lock.json 2>/dev/null || true)
  if [ -z "$local_paths" ]; then
    na "skills-lock.json: keine lokalen Einträge"
  else
    missing_paths=""
    while IFS= read -r skill_path; do
      [ -n "$skill_path" ] || continue
      [ -f "$skill_path" ] || missing_paths="${missing_paths}${missing_paths:+, }${skill_path}"
    done <<<"$local_paths"
    if [ -n "$missing_paths" ]; then
      warn "skills-lock.json: lokale Einträge ohne Datei: $missing_paths"
    else
      ok "skills-lock.json: lokale Einträge vorhanden"
    fi
  fi
fi

if [ -n "$repo_root" ]; then
  worktree_count=$(git worktree list | wc -l)
  if [ "$worktree_count" -gt 1 ]; then
    ok "Worktrees: $((worktree_count - 1)) zusätzlich"
  else
    ok "keine zusätzlichen Worktrees"
  fi
fi

if [ -d backlog ]; then
  ok "Backlog initialisiert"
else
  warn "Backlog nicht initialisiert (backlog init ausführen)"
fi

echo "== Ergebnis: ${oks} ok, ${warnings} Warnungen, ${failures} Fehler, ${skipped} nicht anwendbar =="
if [ "$failures" -ne 0 ]; then
  exit 1
fi
exit 0
