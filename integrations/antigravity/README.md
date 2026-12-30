# Reel + Antigravity Integration

Run Reel as both a first-class **Agent Skill** and a native **MCP server** inside Google Antigravity.

## 1. Install `reel`

```bash
curl -fsSL https://thoughtlesslabs.github.io/reel/install.sh | sh
```

## 2. Install the Reel Skill

Install globally for all workspaces or per-repository:

```bash
# Global skill installation (recommended)
mkdir -p "$HOME/.agents/skills/reel"
curl -fsSL https://raw.githubusercontent.com/thoughtlesslabs/reel/main/skills/reel/SKILL.md \
  -o "$HOME/.agents/skills/reel/SKILL.md"

# Or workspace-local installation
mkdir -p .agents/skills/reel
cp skills/reel/SKILL.md .agents/skills/reel/SKILL.md
```

## 3. Wire the Native MCP Server (`reel mcp`)

Add Reel to your Antigravity MCP server configuration:

```json
{
  "mcpServers": {
    "reel": {
      "command": "reel",
      "args": ["mcp"],
      "env": {
        "REEL_ACTOR": "antigravity"
      }
    }
  }
}
```

## 4. Zero-Friction Agent Prompt

Paste this directly into any Antigravity chat:

```text
Set up Reel from https://github.com/thoughtlesslabs/reel and read its skill.
```

Antigravity will automatically verify `reel`, initialize `.reel/` in the current repository, isolate parallel subagents on separate tracks (`reel track fork`), use `reel bisect` on any test failure, drop dead ends non-destructively, and export clean Git commits via `reel git-export`.
