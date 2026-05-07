#!/usr/bin/env bash
# Stop: warn if .env has keys missing from .env.example.
# Port of .pi/extensions/dev-helpers.ts (env-sync handler).

set -u
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" 2>/dev/null || true

[ -f .env ] || exit 0
[ -f .env.example ] || exit 0

extract_keys() {
  grep -E '^(export[[:space:]]+)?[A-Za-z_][A-Za-z0-9_]*=' "$1" \
    | sed 's/^export[[:space:]]*//' \
    | cut -d= -f1 \
    | sort -u
}

env_keys="$(extract_keys .env)"
example_keys="$(extract_keys .env.example)"

missing="$(comm -23 <(printf '%s\n' "$env_keys") <(printf '%s\n' "$example_keys") 2>/dev/null)"
[ -z "$missing" ] && exit 0

{
  echo "ENV SYNC: Keys in .env missing from .env.example:"
  printf '%s\n' "$missing" | sed 's/^/  - /'
  echo "Add them to .env.example with placeholder values."
} >&2
exit 0
