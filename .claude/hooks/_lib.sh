#!/usr/bin/env bash
# Shared helpers for Claude Code hooks.
# Each hook sources this via: source "$(dirname "$0")/_lib.sh"

# Read the JSON event payload piped in on stdin into $HOOK_JSON.
read_stdin_json() {
  HOOK_JSON="$(cat || true)"
  export HOOK_JSON
}

# Extract a field from $HOOK_JSON using a jq path (e.g. '.tool_input.file_path').
# Falls back to python3 if jq is missing.
json_field() {
  local path="$1"
  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$HOOK_JSON" | jq -r "${path} // empty" 2>/dev/null
  elif command -v python3 >/dev/null 2>&1; then
    printf '%s' "$HOOK_JSON" | JSON_PATH="$path" python3 -c "
import sys, json, os
path = os.environ.get('JSON_PATH', '').lstrip('.')
try:
    data = json.load(sys.stdin)
    for part in path.split('.'):
        if data is None:
            break
        if isinstance(data, dict):
            data = data.get(part)
        else:
            data = None
    print('' if data is None else data)
except Exception:
    print('')
"
  else
    printf ''
  fi
}

# Compute a stable state dir for this project/session. Prefers
# \$CLAUDE_PROJECT_DIR/.claude/state, falls back to \$TMPDIR.
state_dir() {
  local proj="${CLAUDE_PROJECT_DIR:-$(pwd)}"
  local dir="${proj}/.claude/state"
  if ! mkdir -p "$dir" >/dev/null 2>&1; then
    dir="${TMPDIR:-/tmp}/claude-state"
    mkdir -p "$dir" >/dev/null 2>&1 || true
  fi
  printf '%s' "$dir"
}
