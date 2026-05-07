#!/usr/bin/env bash
# SessionStart: reset skill-loader state for this session.
# Also prunes stale state files (older than 24h).

set -u
source "$(dirname "$0")/_lib.sh"
read_stdin_json

SESSION_ID="$(json_field '.session_id')"
[ -z "$SESSION_ID" ] && SESSION_ID="default"

DIR="$(state_dir)"
rm -f "${DIR}/skills-loaded-${SESSION_ID}.txt" 2>/dev/null || true
find "$DIR" -maxdepth 1 -name 'skills-loaded-*.txt' -type f -mtime +1 -delete 2>/dev/null || true
exit 0
