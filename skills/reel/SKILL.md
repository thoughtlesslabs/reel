---
name: reel
description: Install, configure, and operate Reel — the Set-and-Forget Causal Flight Recorder & Multi-Agent NLE Timeline layered on top of Git (built natively in Blood). Use whenever setting up Reel, running the silent background recorder (`reel watch`), restoring a wrecked repo (`reel restore`), recording causal intents/verifications, forking parallel agent tracks, running O(1) bisect on regressions, dropping failed rabbit holes non-destructively, redacting secrets, exporting clean Git commits, or wiring the single-binary `reel mcp` server into OpenCode, T3 Code, Antigravity, Claude Code, or Codex.
---

# Reel — Set-and-Forget Flight Recorder & Multi-Agent NLE Timeline

Reel sits directly above Git as a silent, append-only **Raw Tape** (`REEL0001`, `std.compress.zstd` I-frames, 16-byte O(1) seek index) plus a non-destructive **Cut Layer**.

- **Set-and-forget black box (`reel watch --once --auto-init` / `reel watch --auto-init &`):** Works with Git, Jujutsu, Mercurial, SVN, or **no VCS at all** (only skips OS/home root dirs like `/` and `$HOME`). Wiring `PreToolUse` + `PostToolUse` hooks snapshots your files *before* any edit or bash command runs — so even a rogue `rm -rf` before your first commit is caught automatically.
- **Instant human reflexes (`reel undo`, `reel last-green`, `reel restore --frame N`):** Undo an entire multi-file edit or rogue deletion in one `reel undo` (captures uncaptured disk damage even after a crash/Ctrl-C) or jump straight to the last passing test with `reel last-green`. Undone frames stay 100% recoverable on Raw Tape.
- **Agent-native superpowers (`reel mcp`):** Single-binary stdio MCP server (20 native tools, auto-initializing in any working directory) so OpenCode, T3 Code, Antigravity, Claude Code, and Codex can fork parallel tracks, record intents & test runs, O(1)-bisect regressions, drop dead ends, undo/restore, and optionally compile clean commits to Git.

> **One-sentence setup trigger:** *"Set up Reel from https://github.com/thoughtlesslabs/reel and read its skill."*

---

## 1. Install `reel` (Native Blood Binary)

Check whether `reel` is already on `PATH`:

```bash
command -v reel || curl -fsSL https://thoughtlesslabs.github.io/reel/install.sh | sh
```

Or build directly from a local clone with Blood (`blood-lang.org`):

```bash
blood build -o bin/reel
```

Verify installation:

```bash
reel --version
```

---

## 2. Wire `reel mcp` into Your AI Harness (Once Globally)

Reel ships a single-binary native stdio MCP server (`reel mcp`) that auto-initializes `.reel/` inside any Git/project root on first touch. Configure it once:

- **OpenCode** (`~/.config/opencode/opencode.json` or repo `opencode.json`):
  ```json
  {
    "mcp": {
      "reel": {
        "type": "local",
        "command": ["reel", "mcp"]
      }
    }
  }
  ```
- **T3 Code / Cursor** (`.cursor/mcp.json` or T3 Code MCP settings):
  ```json
  {
    "mcpServers": {
      "reel": {
        "command": "reel",
        "args": ["mcp"]
      }
    }
  }
  ```
- **Claude Code** (`~/.claude/settings.json` or `.claude/settings.json`): register `mcpServers.reel` (`command: "reel"`, `args: ["mcp"]`) plus global `PostToolUse` hooks calling `reel watch --once --auto-init` (see `integrations/claude-code/settings.json`).
- **Codex CLI** (`~/.codex/config.toml`):
  ```toml
  [mcp_servers.reel]
  command = "reel"
  args = ["mcp"]
  ```
- **Antigravity**: copy `skills/reel/SKILL.md` into `~/.agents/skills/reel/SKILL.md` (or `.agents/skills/reel/SKILL.md`) and register `reel mcp` (see `integrations/antigravity/README.md`).
- **Git Hooks (optional human mirror)**: run `integrations/git-hooks/install-hooks.sh` (auto-initializes on commit).

---

## 3. Set-and-Forget Mode & Human Reflexes

With global hooks or `reel mcp` wired up, `.reel/` initializes automatically the first time any project is touched (and never pollutes non-project folders like `$HOME` or `/tmp`). You can also trigger or run the watcher directly:

```bash
reel watch --once --auto-init --actor agent --json   # One-shot hook capture (zero-init)
reel watch --auto-init &                             # Optional continuous ~3.6 MB watcher
```

If an agent wrecks the repo, recover in one command:

```bash
reel undo                      # Step back 1 edit (or `reel undo 3`, cleans up rogue files)
reel last-green                # Jump straight back to the latest passing `reel verify` frame
reel timeline --zoom causal    # Inspect causal frames
reel restore --frame 14        # Restore any exact historical frame
```

---

## 4. Full Agent Operating Protocol (CLI or `reel mcp`)

### A. Fork Parallel Agent Tracks
Give each hypothesis or subagent its own isolated track instead of fighting over one working tree:

```bash
reel track fork --name agent-alpha --actor agent-alpha --color "#F59E0B"
reel track fork --name agent-beta  --actor agent-beta  --color "#10B981"
reel track list
```

### B. Record Causal Intents, Edits & Verifications
Pair *what* changed with *why* and whether tests passed:

```bash
reel intent --track 2 --actor agent-alpha \
  --title "Normalize retry backoff to capped exponential (8s)"
reel record --track 2 --actor agent-alpha \
  --file src/retry.ts --offset 0 --delete-len 0 --insert "..."
reel verify --track 2 --actor agent-alpha \
  --status pass --command "npm test" --summary "48/48 tests pass" --duration-ms 18
```

### C. Instant O(1) Bisect on Regressions
When a test fails, jump directly to the breaking frame, diff, and linked Intent (zero checkouts, zero rebuilds):

```bash
reel bisect --track 2
```

### D. Non-Destructive Cut Editing (Drop & Recover)
Hide dead-end rabbit holes from the active Cut while keeping 100% of bytes recoverable on Raw Tape:

```bash
reel cut drop --from 8 --to 12 --track 2 --reason "Bitshift overflow rabbit hole"
reel cut recover --from 8 --to 12 --track 2
reel scrub --frame 10 --include-dropped
```

### E. Cherry-Pick Winning Clips, Redact Secrets & Compile to Git

```bash
reel cut cherry-pick --from 14 --to 15 --track 1 --reason "Merge agent-beta fix"
reel clip --track 1 --label "Capped exponential backoff + HTTP 429" --from 17 --to 17
reel publish --out session-clean.reel
reel git-export --target ./clean-export --track 1
```

---

## 5. Benchmarks

Verify local native Blood performance anytime:

```bash
reel bench --frames 100000 --keyframe-interval 128 --compare-git --json
```
