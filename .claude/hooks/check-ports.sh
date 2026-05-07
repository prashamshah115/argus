#!/usr/bin/env bash
# PreToolUse: Bash
# Blocks `run dev` or explicit `--port N` commands when the port is already in use.
# Port of .pi/extensions/dev-helpers.ts (port-conflict handler).

set -u
source "$(dirname "$0")/_lib.sh"
read_stdin_json

CMD="$(json_field '.tool_input.command')"
[ -z "$CMD" ] && exit 0

PORT=""
if [[ "$CMD" =~ (-p|--port[=[:space:]])[[:space:]]*([0-9]+) ]]; then
  PORT="${BASH_REMATCH[2]}"
elif [[ "$CMD" =~ PORT=([0-9]+) ]]; then
  PORT="${BASH_REMATCH[1]}"
elif [[ "$CMD" =~ (npm|pnpm|yarn|bun)[[:space:]]+(run[[:space:]]+)?dev[[:space:]]*$ ]]; then
  PORT="3000"
fi

[ -z "$PORT" ] && exit 0
command -v lsof >/dev/null 2>&1 || exit 0

PIDS="$(lsof -ti ":$PORT" 2>/dev/null || true)"
[ -z "$PIDS" ] && exit 0

PID="$(printf '%s' "$PIDS" | head -n1)"
PROC="$(ps -p "$PID" -o comm= 2>/dev/null | awk '{$1=$1; print}')"
[ -z "$PROC" ] && PROC="unknown"

{
  echo "BLOCKED: Port ${PORT} is already in use by ${PROC} (PID: ${PID})."
  echo "Kill it first: lsof -ti:${PORT} | xargs kill -9"
} >&2
exit 2
