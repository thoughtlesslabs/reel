# Reel + OpenCode Integration

Connect OpenCode directly to Reel's native single-binary Blood MCP server (`reel mcp`).

## Quick Setup

1. Install `reel`:
   ```bash
   curl -fsSL https://thoughtlesslabs.github.io/reel/install.sh | sh
   ```

2. Drop `opencode.json` into your repository root (or merge the `"mcp.reel"` block into `~/.config/opencode/opencode.json`):
   ```json
   {
     "mcp": {
       "reel": {
         "type": "local",
         "command": ["reel", "mcp"],
         "enabled": true
       }
     }
   }
   ```

3. Optional — copy the universal skill so OpenCode follows the full causal flight-recorder protocol automatically:
   ```bash
   mkdir -p .opencode/skills/reel
   cp skills/reel/SKILL.md .opencode/skills/reel/SKILL.md
   ```

4. Start OpenCode and prompt:
   > *"Initialize Reel in this repo, fork a track for this refactor, record causal intents and test verifications, and export clean Git commits when green."*
