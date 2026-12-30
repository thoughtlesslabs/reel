#!/usr/bin/env sh
# Reel Installer — Causal Flight Recorder & Multi-Agent NLE Timeline (built in Blood)
# Usage: curl -fsSL https://thoughtlesslabs.github.io/reel/install.sh | sh
set -eu

REEL_REPO="${REEL_REPO:-https://github.com/thoughtlesslabs/reel.git}"
REEL_BRANCH="${REEL_BRANCH:-main}"
REEL_HOME="${REEL_HOME:-$HOME/.reel}"
REEL_BIN="$REEL_HOME/bin"
REEL_SRC="$REEL_HOME/src"

printf '\n\033[1;31mREEL\033[0m — Causal Flight Recorder & Multi-Agent NLE Timeline (Blood)\n\n'

# 1. Locate or install Blood toolchain (blood-lang.org)
if ! command -v blood >/dev/null 2>&1; then
  if [ -x "$HOME/.blood/bin/blood" ]; then
    PATH="$HOME/.blood/bin:$PATH"
    export PATH
  else
    printf '==> Blood toolchain not found. Installing Blood from blood-lang.org...\n'
    if command -v curl >/dev/null 2>&1; then
      curl -fsSL https://blood-lang.org/install.sh | sh
    elif command -v wget >/dev/null 2>&1; then
      wget -qO- https://blood-lang.org/install.sh | sh
    else
      printf 'error: neither curl nor wget is installed. Please install Blood from https://blood-lang.org first.\n' >&2
      exit 1
    fi
    if [ -x "$HOME/.blood/bin/blood" ]; then
      PATH="$HOME/.blood/bin:$PATH"
      export PATH
    fi
  fi
fi

if ! command -v blood >/dev/null 2>&1; then
  printf 'error: blood binary not found on PATH after installation.\n' >&2
  printf 'Add "$HOME/.blood/bin" to your PATH and re-run this script.\n' >&2
  exit 1
fi

BLOOD_VER="$(blood --version 2>/dev/null || echo 'blood')"
printf '==> Using toolchain: %s\n' "$BLOOD_VER"

# 2. Fetch or update Reel source
mkdir -p "$REEL_BIN"
if [ -d "$REEL_SRC/.git" ]; then
  printf '==> Updating Reel source in %s...\n' "$REEL_SRC"
  git -C "$REEL_SRC" fetch --depth 1 origin "$REEL_BRANCH"
  git -C "$REEL_SRC" reset --hard "origin/$REEL_BRANCH"
else
  printf '==> Cloning Reel (%s) into %s...\n' "$REEL_REPO" "$REEL_SRC"
  rm -rf "$REEL_SRC"
  git clone --depth 1 --branch "$REEL_BRANCH" "$REEL_REPO" "$REEL_SRC"
fi

# 3. Build native release binary in Blood
printf '==> Compiling native binary with Blood...\n'
(
  cd "$REEL_SRC"
  blood build -o "$REEL_BIN/reel"
)
chmod +x "$REEL_BIN/reel"
printf '==> Installed binary -> %s/reel\n' "$REEL_BIN"

# 4. Install universal SKILL.md into standard AI agent skill directories if present
SKILL_SRC="$REEL_SRC/skills/reel/SKILL.md"
if [ -f "$SKILL_SRC" ]; then
  INSTALLED_SKILLS=0
  for base_dir in \
    "$HOME/.agents" \
    "$HOME/.claude" \
    "$HOME/.codex" \
    "$HOME/.config/opencode" \
    "$HOME/.cursor"
  do
    if [ -d "$base_dir" ]; then
      mkdir -p "$base_dir/skills/reel"
      cp "$SKILL_SRC" "$base_dir/skills/reel/SKILL.md"
      printf '==> Installed Reel skill -> %s/skills/reel/SKILL.md\n' "$base_dir"
      INSTALLED_SKILLS=$((INSTALLED_SKILLS + 1))
    fi
  done
  if [ "$INSTALLED_SKILLS" -eq 0 ]; then
    mkdir -p "$HOME/.agents/skills/reel"
    cp "$SKILL_SRC" "$HOME/.agents/skills/reel/SKILL.md"
    printf '==> Installed Reel skill -> %s/.agents/skills/reel/SKILL.md\n' "$HOME"
  fi
fi

# 5. Add .reel/ to global gitignore once so auto-init never pollutes `git status`
if command -v git >/dev/null 2>&1; then
  GIT_EXCLUDES="$(git config --global --path core.excludesFile 2>/dev/null || true)"
  if [ -z "$GIT_EXCLUDES" ]; then
    GIT_EXCLUDES="${XDG_CONFIG_HOME:-$HOME/.config}/git/ignore"
    mkdir -p "$(dirname "$GIT_EXCLUDES")"
    git config --global core.excludesFile "$GIT_EXCLUDES" 2>/dev/null || true
  else
    mkdir -p "$(dirname "$GIT_EXCLUDES")"
  fi
  if [ ! -f "$GIT_EXCLUDES" ] || ! grep -qxF '.reel/' "$GIT_EXCLUDES" 2>/dev/null; then
    printf '\n# Reel local causal flight recorder\n.reel/\n' >> "$GIT_EXCLUDES"
    printf '==> Added .reel/ to global gitignore -> %s\n' "$GIT_EXCLUDES"
  fi
fi

# 6. PATH instructions & next-step harness commands
printf '\n\033[1;32mReel is ready.\033[0m\n\n'
case ":${PATH}:" in
  *":${REEL_BIN}:"*) ;;
  *)
    printf 'Add Reel to your PATH:\n'
    printf '  export PATH="%s:$PATH"\n\n' "$REEL_BIN"
    ;;
esac

printf 'Quick start (install once, tapes stored outside your repos in ~/.reel/tapes/):\n'
printf '  reel undo                                # Undo last agent mistake, sed sweep, or `rm -rf`\n'
printf '  reel redo                                # Reverse the last undo and restore files to disk\n'
printf '  reel last-green                          # Jump straight back to the last passing test frame\n'
printf '  reel log                                 # Inspect what changed, who changed it, and why\n'
printf '  reel bisect                              # O(1) jump to breaking frame + intent\n'
printf '  reel git-export --target ./clean-repo    # Compile clean Cut Layer to Git commits\n\n'

printf 'Connect any AI harness once globally via native stdio MCP (`reel mcp`):\n'
printf '  OpenCode    -> %s/integrations/opencode/opencode.json\n' "$REEL_SRC"
printf '  T3 Code     -> %s/integrations/t3code/mcp.json\n' "$REEL_SRC"
printf '  Claude Code -> %s/integrations/claude-code/settings.json\n' "$REEL_SRC"
printf '  Codex CLI   -> %s/integrations/codex/config.toml\n' "$REEL_SRC"
printf '  Antigravity -> %s/integrations/antigravity/README.md\n' "$REEL_SRC"
printf '  Git Hooks   -> %s/integrations/git-hooks/install-hooks.sh\n\n' "$REEL_SRC"

printf 'Or paste into any AI coding agent:\n'
printf '  Set up Reel from https://github.com/thoughtlesslabs/reel and read its skill.\n\n'
