# Reel + Codex CLI Integration

Register Reel's native single-binary MCP server (`reel mcp`) in Codex CLI.

## Quick Setup

1. Install `reel`:
   ```bash
   curl -fsSL https://thoughtlesslabs.github.io/reel/install.sh | sh
   ```

2. Append `config.toml` to `~/.codex/config.toml` (or `.codex/config.toml` in your repo):
   ```toml
   [mcp_servers.reel]
   command = "reel"
   args = ["mcp"]

   [mcp_servers.reel.env]
   REEL_ACTOR = "codex"
   ```

3. Optional — install the Reel skill in `~/.codex/skills/reel/SKILL.md` so Codex automatically records causal intents, forks parallel tracks, and runs O(1) bisect on test failures.
