# Reel + Claude Code Integration

Wire Reel's native MCP server (`reel mcp`) and automatic PostToolUse edit/verification hooks into Claude Code.

## Quick Setup

1. Install `reel`:
   ```bash
   curl -fsSL https://thoughtlesslabs.github.io/reel/install.sh | sh
   ```

2. Merge `settings.json` into `.claude/settings.json` (project) or `~/.claude/settings.json` (global):
   ```bash
   mkdir -p .claude
   cp integrations/claude-code/settings.json .claude/settings.json
   ```

3. Optional — install the Reel skill for Claude Code:
   ```bash
   mkdir -p .claude/skills/reel
   cp skills/reel/SKILL.md .claude/skills/reel/SKILL.md
   ```

Every file edit and shell test run is captured automatically as a causal frame in `.reel/`, while Claude Code also gets direct access to `reel_bisect`, `reel_track_fork`, `reel_drop`, and `reel_git_export` over MCP.
