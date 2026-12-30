# Reel + T3 Code (and Cursor) Integration

Give T3 Code (or Cursor) a scrubbable multi-agent causal flight recorder over stdio MCP.

## Quick Setup

1. Install `reel`:
   ```bash
   curl -fsSL https://thoughtlesslabs.github.io/reel/install.sh | sh
   ```

2. Copy `mcp.json` into your workspace MCP configuration (`.t3code/mcp.json` or `.cursor/mcp.json`) or merge into your global MCP config:
   ```json
   {
     "mcpServers": {
       "reel": {
         "command": "reel",
         "args": ["mcp"],
         "env": {
           "REEL_ACTOR": "t3code-agent"
         }
       }
     }
   }
   ```

3. Optionally install `skills/reel/SKILL.md` into your workspace skills/rules directory so every parallel T3 Code session automatically forks its own Reel track, records causal intents, and exports clean Git commits.
