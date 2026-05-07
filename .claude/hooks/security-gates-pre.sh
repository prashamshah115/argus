#!/usr/bin/env bash
# PreToolUse: Read|Edit|Write
# Blocks access to sensitive files (.env read/edit, ssh keys, credentials, etc.).
# Port of .pi/extensions/security-gates.ts (tool_call handler).

set -u
source "$(dirname "$0")/_lib.sh"
read_stdin_json

TOOL="$(json_field '.tool_name')"
FILE_PATH="$(json_field '.tool_input.file_path')"
[ -z "$FILE_PATH" ] && exit 0
FILE_PATH="${FILE_PATH#@}"
FILE_NAME="${FILE_PATH##*/}"

# Allow Write to .env* (scaffolding); only block Read/Edit
if [ "$TOOL" = "Write" ] && [[ "$FILE_NAME" == .env* ]]; then
  exit 0
fi

SENSITIVE_NAMES=(
  ".env" ".env.local" ".env.production" ".env.staging" ".env.development"
  "secrets.json" "secrets.yaml"
  "id_rsa" "id_ed25519"
  ".npmrc" ".pypirc"
  "credentials.json" "service-account.json"
)

for s in "${SENSITIVE_NAMES[@]}"; do
  if [ "$FILE_NAME" = "$s" ]; then
    echo "BLOCKED: Access to '${FILE_PATH}' denied. This is a sensitive file." >&2
    exit 2
  fi
done

# Additional sensitive pattern: Docker's config.json
if [[ "$FILE_PATH" == *".docker/config.json" ]]; then
  echo "BLOCKED: Access to '${FILE_PATH}' denied. This is a sensitive file." >&2
  exit 2
fi

SENSITIVE_PATTERNS=("aws/credentials" ".ssh/" "private_key" "secret_key")
for p in "${SENSITIVE_PATTERNS[@]}"; do
  if [[ "$FILE_PATH" == *"$p"* ]]; then
    echo "BLOCKED: Access to '${FILE_PATH}' denied. Path matches sensitive pattern '${p}'." >&2
    exit 2
  fi
done

exit 0
