#!/usr/bin/env bash
# Install Reel's Git post-commit hook into the current Git repository.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOOK_SRC="${SCRIPT_DIR}/post-commit"

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "error: run this script inside a Git repository." >&2
  exit 1
fi

HOOKS_DIR="$(git rev-parse --git-path hooks)"
HOOK_DST="${HOOKS_DIR}/post-commit"

mkdir -p "${HOOKS_DIR}"

if [ -f "${HOOK_DST}" ] && ! grep -q "Reel Git post-commit hook" "${HOOK_DST}" 2>/dev/null; then
  BACKUP="${HOOK_DST}.pre-reel.bak"
  cp "${HOOK_DST}" "${BACKUP}"
  echo "Backed up existing post-commit hook to ${BACKUP}"
fi

cp "${HOOK_SRC}" "${HOOK_DST}"
chmod +x "${HOOK_DST}"

echo "Installed Reel post-commit hook -> ${HOOK_DST}"
echo "Human git commits will now mirror automatically into .reel/ (when initialized via 'reel init')."
