#!/usr/bin/env bash
# PostToolUse: Write|Edit
# Runs a quick linter/typecheck after a file is saved. Reports errors on stderr.
# Port of .pi/extensions/dev-helpers.ts (lint-on-save handler).
# Limitation: hooks can't mutate the Write/Edit result; this is advisory.

set -u
source "$(dirname "$0")/_lib.sh"
read_stdin_json

FILE_PATH="$(json_field '.tool_input.file_path')"
[ -z "$FILE_PATH" ] && exit 0
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" 2>/dev/null || true

EXT="${FILE_PATH##*.}"
EXT="$(printf '%s' "$EXT" | tr '[:upper:]' '[:lower:]')"

run_and_report() {
  local label="$1"; shift
  local out rc
  out="$("$@" 2>&1)"
  rc=$?
  if [ $rc -ne 0 ] && [ -n "$out" ]; then
    {
      echo "Lint issues in ${FILE_PATH} (${label}):"
      printf '%s\n' "$out" | head -n 20
    } >&2
  fi
  return 0
}

case "$EXT" in
  ts|tsx)
    if [ -f tsconfig.json ] && command -v npx >/dev/null 2>&1; then
      run_and_report "tsc" npx --no-install tsc --noEmit --pretty "$FILE_PATH" || true
    fi
    ;;
  js|jsx)
    if command -v npx >/dev/null 2>&1; then
      run_and_report "eslint" npx --no-install eslint --no-error-on-unmatched-pattern "$FILE_PATH" || true
    fi
    ;;
  py)
    if command -v ruff >/dev/null 2>&1; then
      run_and_report "ruff" ruff check "$FILE_PATH" || true
    fi
    ;;
  go)
    if command -v go >/dev/null 2>&1; then
      run_and_report "go vet" go vet "$FILE_PATH" || true
    fi
    ;;
esac

exit 0
