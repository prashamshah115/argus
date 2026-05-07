#!/usr/bin/env bash
# PreToolUse: Read|Edit|Write
# Tracks SKILL.md reads; gates Edit/Write on required-but-unloaded skills.
# Port of .pi/extensions/skill-loader.ts (v2).

set -u
source "$(dirname "$0")/_lib.sh"
read_stdin_json

TOOL="$(json_field '.tool_name')"
FILE_PATH="$(json_field '.tool_input.file_path')"
SESSION_ID="$(json_field '.session_id')"
[ -z "$SESSION_ID" ] && SESSION_ID="default"
FILE_PATH="${FILE_PATH#@}"

STATE_FILE="$(state_dir)/skills-loaded-${SESSION_ID}.txt"
touch "$STATE_FILE" 2>/dev/null || true

# Track skill reads
if [ "$TOOL" = "Read" ]; then
  if [[ "$FILE_PATH" =~ /skills/([^/]+)/SKILL\.md$ ]]; then
    skill="${BASH_REMATCH[1]}"
    if ! grep -Fxq "$skill" "$STATE_FILE" 2>/dev/null; then
      printf '%s\n' "$skill" >> "$STATE_FILE"
    fi
  fi
  exit 0
fi

# Gate edits/writes
if [ "$TOOL" != "Edit" ] && [ "$TOOL" != "Write" ]; then
  exit 0
fi
[ -z "$FILE_PATH" ] && exit 0

# Safe paths — never warn
case "$FILE_PATH" in
  *.pi/hooks*|*.pi/settings*|*.pi/extensions*) exit 0 ;;
  *.claude/hooks*|*.claude/settings*|*.claude/projects*) exit 0 ;;
  */tasks/*) exit 0 ;;
  *SKILL.md|*CLAUDE.md|*AGENTS.md) exit 0 ;;
  */rules/*) exit 0 ;;
esac

# Infer needed primary skills
needed=()
case "$FILE_PATH" in
  *commodities*|*/macro*) needed+=("macro-domain") ;;
esac
case "$FILE_PATH" in
  */options*|*option-*) needed+=("options-domain") ;;
esac
case "$FILE_PATH" in
  */ticker*|*ohlcv*|*market-data*) needed+=("market-data-domain") ;;
esac
case "$FILE_PATH" in
  */financials*|*edgar*) needed+=("financials-domain") ;;
esac
case "$FILE_PATH" in
  *argus-dataplat*|*/sdk/src/queries/*) needed+=("dataplat") ;;
esac
case "$FILE_PATH" in
  */algo*|*feature-matrix*) needed+=("algo-pipeline") ;;
esac

[ ${#needed[@]} -eq 0 ] && exit 0

# Deduplicate (portable; macOS default bash 3.2 lacks mapfile)
dedup=()
while IFS= read -r line; do
  [ -n "$line" ] && dedup+=("$line")
done < <(printf '%s\n' "${needed[@]}" | sort -u)
needed=("${dedup[@]}")

# Check against loaded skills
missing=()
for skill in "${needed[@]}"; do
  if ! grep -Fxq "$skill" "$STATE_FILE" 2>/dev/null; then
    missing+=("$skill")
  fi
done

[ ${#missing[@]} -eq 0 ] && exit 0

formatted="$(printf '**%s** ' "${missing[@]}")"
{
  echo "SKILL-LOADER CHECK: editing '${FILE_PATH}' requires skill(s) that haven't been loaded this session:"
  echo "  ${formatted}"
  echo "Read their SKILL.md files first (.claude/skills/<name>/SKILL.md), then retry this edit."
} >&2
exit 2
