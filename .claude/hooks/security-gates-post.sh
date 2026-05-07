#!/usr/bin/env bash
# Stop: scan git-staged files for secrets.
# Port of .pi/extensions/security-gates.ts (turn_end handler).
# Pi wins: scans staged blob contents (git show :<file>), not working tree.

set -u
cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" 2>/dev/null || true

git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0

staged="$(git diff --cached --name-only 2>/dev/null || true)"
[ -z "$staged" ] && exit 0

violations=""

SENSITIVE_FILES=(".env" ".env.local" ".env.production" ".env.staging"
  "secrets.json" "id_rsa" "id_ed25519" "credentials.json"
  "service-account.json" ".npmrc")

while IFS= read -r file; do
  [ -z "$file" ] && continue
  fname="${file##*/}"
  for s in "${SENSITIVE_FILES[@]}"; do
    if [ "$fname" = "$s" ]; then
      violations="${violations}  - SENSITIVE FILE STAGED: ${file}\n"
    fi
  done

  content="$(git show ":${file}" 2>/dev/null || true)"
  [ -z "$content" ] && continue

  if printf '%s' "$content" | grep -Eqi "(api[_-]?key|secret[_-]?key|password|token)[[:space:]]*[:=][[:space:]]*[\"'][A-Za-z0-9+/=_-]{16,}"; then
    violations="${violations}  - POSSIBLE SECRET in ${file}\n"
  fi
  if printf '%s' "$content" | grep -Eq "AKIA[0-9A-Z]{16}"; then
    violations="${violations}  - AWS ACCESS KEY in ${file}\n"
  fi
done <<< "$staged"

if [ -n "$violations" ]; then
  {
    echo "⚠️  POTENTIAL SECRETS DETECTED in staged files:"
    printf '%b' "$violations"
    echo "Review staged files before committing."
  } >&2
  exit 2
fi

exit 0
