#!/usr/bin/env bash
# PreToolUse: Bash
# Blocks commits to main/master. Warns about missing E2E tests before push to main.
# Port of .pi/extensions/git-guards.ts.

set -u
source "$(dirname "$0")/_lib.sh"
read_stdin_json

CMD="$(json_field '.tool_input.command')"
[ -z "$CMD" ] && exit 0

git_sub=""
if [[ "$CMD" =~ git[[:space:]]+-C[[:space:]]+([^[:space:]]+) ]]; then
  git_sub="${BASH_REMATCH[1]}"
fi

git_cwd() {
  if [ -n "$git_sub" ]; then
    cd "$git_sub" 2>/dev/null || cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" 2>/dev/null || true
  else
    cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" 2>/dev/null || true
  fi
}

# Branch Protection: block commits to main/master
if [[ "$CMD" =~ git[[:space:]]+commit ]]; then
  msg=$(
    git_cwd
    git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0
    git rev-parse HEAD >/dev/null 2>&1 || exit 0
    branch="$(git branch --show-current 2>/dev/null || echo '')"
    if [ "$branch" = "main" ] || [ "$branch" = "master" ]; then
      echo "BLOCKED: You're committing directly to '${branch}'. Create a feature branch first:"
      echo "  git checkout -b feat/<feature-name>"
      exit 2
    fi
    exit 0
  )
  rc=$?
  if [ "$rc" -ne 0 ]; then
    printf '%s\n' "$msg" >&2
    exit "$rc"
  fi
fi

# E2E Test Check: warn before pushing to main
if [[ "$CMD" =~ git[[:space:]]+push ]]; then
  (
    git_cwd
    git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0
    branch="$(git branch --show-current 2>/dev/null || echo '')"

    pushing_to_main=0
    if [[ "$CMD" =~ git[[:space:]]+push[[:space:]]+[^[:space:]]+[[:space:]]+(main|master) ]]; then
      pushing_to_main=1
    fi
    if [ "$branch" = "main" ] || [ "$branch" = "master" ]; then
      if [[ ! "$CMD" =~ git[[:space:]]+push[[:space:]]+[^[:space:]]+[[:space:]]+[^[:space:]]+ ]]; then
        pushing_to_main=1
      fi
    fi

    [ $pushing_to_main -eq 0 ] && exit 0

    if [ ! -d tests/e2e ]; then
      echo "⚠️  No tests/e2e/ directory found. Consider creating E2E tests." >&2
      exit 0
    fi

    real_tests="$(find tests/e2e \( -name '*.spec.ts' -o -name '*.test.ts' -o -name '*_test.go' \) 2>/dev/null | grep -v 'example-homepage.spec.ts' || true)"
    if [ -z "$real_tests" ]; then
      echo "⚠️  No E2E tests found. Consider creating E2E tests before pushing to main." >&2
    fi
    exit 0
  )
fi

exit 0
