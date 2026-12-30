# Reel

**Scrub AI agents like a video editor. Ship clean Git commits.**

Reel is a **Causal Flight Recorder & Multi-Agent Non-Linear Editor (NLE) Timeline** layered cleanly on top of Git — built natively in **[Blood](https://blood-lang.org)** (`v0.0.28`).

[![Reel Launch Poster](docs/assets/reel-poster.png)](https://thoughtlesslabs.github.io/reel/)

> **Live interactive NLE playground & launch video:** [https://thoughtlesslabs.github.io/reel/](https://thoughtlesslabs.github.io/reel/)

---

## Paste Into Any AI Coding Agent

```text
Set up Reel from https://github.com/thoughtlesslabs/reel and read its skill.
```

Or install the native Blood binary directly in one line:

```bash
curl -fsSL https://thoughtlesslabs.github.io/reel/install.sh | sh
```

---

## Why Reel Exists

Git is brilliant for immutable human snapshots at commit cadence. Multi-agent coding loops run 100x–1,000x faster: parallel agents branch into rabbit holes, run dozens of tool calls, break tests mid-refactor, and leave noisy working trees.

Reel works with **Git, Jujutsu, Mercurial, SVN — or no version control at all** (Git export is optional, never required):

- **Immutable Raw Tape (`REEL0001`)**: Append-only causal frames (edits, tool calls, reasoning intents, test verifications, human checkpoints) with `std.compress.zstd` I-frame checkpoints and a fixed-stride 16-byte O(1) index.
- **Non-Destructive Cut Layer**: Step back an entire multi-file edit or rogue `rm -rf` in one command (`reel undo`, `reel last-green`), fork parallel agent tracks (`reel track fork`), drop failed rabbit holes (`reel cut drop`) without losing a byte (recover from Raw Tape anytime), and cherry-pick winning clips.
- **Instant O(1) Causal Bisect (`reel bisect`)**: Jump straight to the breaking frame, 1-line diff, and recorded agent Intent in microseconds — zero checkouts, zero rebuilds.
- **Optional Git Compiler (`reel git-export`)**: When you do use Git, ship atomic, human-reviewable Git commits to your existing GitHub/GitLab/CI pipeline.
- **One-Time Global Install (`PreToolUse` + `PostToolUse` + `--auto-init`)**: Snapshots your files *before* an agent edits or runs bash (so even a rogue deletion with zero Git and zero commits is undoable), auto-ignores `.reel/` globally, and exposes 20 native MCP tools (`reel mcp`).

---

## Benchmarks (Real Blood Native Measurements)

<!-- BENCH_METRICS_START -->
> **Measured on Ubuntu 24.04 x86_64 with `./bin/reel bench --frames 100000 --keyframe-interval 128 --compare-git --json`** (1.4 MB native Blood `v0.0.28` binary, 781 auto-emitted `std.compress.zstd` I-frames):

| Metric | Reel (Blood Native) | Git Baseline | Delta |
| :--- | ---: | ---: | :--- |
| **100,000 Frame Capture** | **`0.276 s`** (`362,186 ops/sec`) | `2,213 s` (`36.9 min` extrapolated) | **8,016× faster than Git** |
| **Capture Latency (p50 / p95)** | **`1.62 µs` / `3.24 µs`** (`2.76 µs` avg) | `22,132 µs` (`22.1 ms` avg) | **~13,650× lower median latency** |
| **Random-Access Scrubbing** | **`14,447 FPS`** (`67.6 µs` p50, `69.2 µs` avg) | Full checkout + unpack | **240× faster than 60fps video** |
| **On-Disk Footprint (100k frames)** | **`20.49 MB`** (`tape.bin` 18.88 MB + `index.bin` 1.61 MB) | `147.08 MB` extrapolated | **7.18× smaller than Git (30.4× vs raw)** |
| **Peak Memory (RSS)** | **`3.66 MB`** (`3,744 KB` VmHWM) | — | **Negligible RAM overhead** |

Reproduce locally:

```bash
reel bench --frames 100000 --keyframe-interval 128 --compare-git --json
```
<!-- BENCH_METRICS_END -->

---

## Universal AI Harness Integration Matrix

Reel exposes a single-binary stdio MCP server (`reel mcp`, 20 native tools) alongside a universal [`skills/reel/SKILL.md`](skills/reel/SKILL.md).

| Harness | Transport | Drop-In Config | Notes |
| :--- | :--- | :--- | :--- |
| **OpenCode** | Stdio MCP + Skill | [`integrations/opencode/opencode.json`](integrations/opencode/opencode.json) | Local MCP server (`["reel", "mcp"]`, auto-inits in project roots) |
| **T3 Code / Cursor** | Stdio MCP + Skill | [`integrations/t3code/mcp.json`](integrations/t3code/mcp.json) | Workspace & global MCP config |
| **Antigravity** | Native Skill + MCP | [`integrations/antigravity/README.md`](integrations/antigravity/README.md) | Copy `skills/reel/SKILL.md` + wire `reel mcp` |
| **Claude Code** | Stdio MCP + Hooks | [`integrations/claude-code/settings.json`](integrations/claude-code/settings.json) | Global `PostToolUse` hooks run `reel watch --once --auto-init` automatically |
| **Codex CLI** | Stdio MCP + Skill | [`integrations/codex/config.toml`](integrations/codex/config.toml) | Ready-to-append TOML block |
| **Git Hooks** | `post-commit` hook | [`integrations/git-hooks/install-hooks.sh`](integrations/git-hooks/install-hooks.sh) | Mirrors human `git commit` checkpoints automatically |

---

## CLI Cheat Sheet

```bash
# 1. Zero-init capture & instant human reflexes
reel watch --once --auto-init   # Auto-init .reel/ inside any project root & snapshot disk
reel undo                       # Step back 1 edit (or `reel undo 3`, removes rogue files)
reel last-green                 # Jump straight back to the last passing `reel verify` frame
reel restore --frame 14         # Rewind disk to any exact frame (reversible)

# 2. Fork isolated tracks for parallel agents
reel track fork --name agent-alpha --actor agent-alpha
reel track fork --name agent-beta --actor agent-beta

# 3. Record causal edits, intents, and test verifications
reel intent --track 2 --actor agent-alpha --title "Optimize exponential backoff"
reel record --track 2 --actor agent-alpha --file src/retry.ts --offset 0 --delete-len 0 --insert "..."
reel verify --track 2 --actor agent-alpha --status fail --command "npm test" --summary "FAIL burst cap" --duration-ms 27

# 4. Inspect timeline at your desired semantic zoom & scrub any frame
reel timeline --zoom keystroke   # every edit & tool frame
reel timeline --zoom causal      # intent-grouped causal blocks
reel timeline --zoom clip        # exportable Git commit clips
reel scrub --frame 14 --include-dropped

# 5. Instant O(1) bisect on test failures (zero rebuilds)
reel bisect --track 2

# 6. Non-destructively drop dead ends & recover anytime
reel cut drop --from 4 --to 9 --track 2 --reason "Failed bitshift rabbit hole"
reel cut recover --from 4 --to 9 --track 2

# 7. Cherry-pick winning clips, redact secrets, and compile to Git
reel cut cherry-pick --from 10 --to 14 --track 1 --reason "Merge agent-beta fix"
reel publish --out session-clean.reel
reel git-export --target ./exported-repo --track 1
```

---

## Try the Multi-Agent Simulation

Run the zero-dependency simulator to watch Human + `agent-alpha` + `agent-beta` execute a complete fork, regression bisect, non-destructive drop, cherry-pick, secret redaction, and clean Git export:

```bash
# Preview every step without requiring a built binary
node examples/simulate-multi-agent.mjs --dry-run

# Run live against your compiled Blood binary
blood build -o bin/reel
node examples/simulate-multi-agent.mjs
```

---

## Built in Blood (`blood-lang.org`)

Reel is implemented natively in **Blood v0.0.28** to guarantee microsecond append throughput, crash safety, and deterministic verification:

- **Typed Effects**: Every filesystem and clock boundary is explicit (`needs { std.sys.Fs, std.sys.Clock } fails { std.sys.IoError, ReelError }`).
- **RAM-Only Deterministic Tests**: Full multi-track tape sessions run under `provide { std.sys.MemFs, std.sys.Clock.Fixed }` with zero filesystem flakiness.
- **Built-in Shrinking Property Tests**: Binary `REEL0001` codecs, `zstd` I-frames, and O(1) index invariants are verified with `(seed: u64, mut t: std.Tape)`.

Read the full deep dive in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Links & License

- **Website & Interactive NLE Playground**: [https://thoughtlesslabs.github.io/reel/](https://thoughtlesslabs.github.io/reel/)
- **Architecture Spec**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **Universal Agent Skill**: [`skills/reel/SKILL.md`](skills/reel/SKILL.md)
- **Blood Language**: [https://blood-lang.org](https://blood-lang.org)
- **License**: [MIT](LICENSE) © 2026 thoughtlesslabs
