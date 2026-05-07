#!/usr/bin/env bash
# PreToolUse: Bash
# Blocks deploy commands if Rybbit analytics is configured but .env is missing a real site ID.
# Port of .pi/extensions/dev-helpers.ts (rybbit deploy handler).

set -u
source "$(dirname "$0")/_lib.sh"
read_stdin_json

CMD="$(json_field '.tool_input.command')"
[ -z "$CMD" ] && exit 0
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" 2>/dev/null || true

# Skip git operations
if [[ "$CMD" =~ git[[:space:]]+(commit|add|push|merge|rebase|checkout|branch|tag|log|diff|status) ]]; then
  exit 0
fi

# Is this a deploy command?
if ! [[ "$CMD" =~ (docker[[:space:]]+push|vercel[[:space:]]+deploy|vercel[[:space:]]+--prod|curl.*application\.deploy) ]]; then
  exit 0
fi

CONF_FILE="claude-mastery-project.conf"
[ -f "$CONF_FILE" ] || exit 0
grep -Eq "analytics.*=.*rybbit" "$CONF_FILE" 2>/dev/null || exit 0

if [ ! -f .env ]; then
  {
    echo "BLOCKED: Rybbit analytics is configured but .env file is missing."
    echo "Create .env with NEXT_PUBLIC_RYBBIT_SITE_ID=<your-site-id> before deploying."
  } >&2
  exit 2
fi

SITE_ID="$(grep -E '^NEXT_PUBLIC_RYBBIT_SITE_ID=' .env 2>/dev/null | head -n1 | cut -d= -f2- | tr -d '"'"'"' | xargs)"
if [ -z "$SITE_ID" ]; then
  {
    echo "BLOCKED: NEXT_PUBLIC_RYBBIT_SITE_ID is missing from .env."
    echo "Add it before deploying. Get your site ID from https://app.rybbit.io"
  } >&2
  exit 2
fi

if printf '%s' "$SITE_ID" | grep -Eqi '(your_site|placeholder|changeme|your-site|example)'; then
  {
    echo "BLOCKED: NEXT_PUBLIC_RYBBIT_SITE_ID appears to be a placeholder ('${SITE_ID}')."
    echo "Set a real site ID from https://app.rybbit.io before deploying."
  } >&2
  exit 2
fi

exit 0
