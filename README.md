# Reel

**`Cmd+Z` for coding agents — even after `git clean -fdx` or `rm -rf`.**

Git only protects what you remembered to commit. Coding agents break your code *between* commits — or inside folders that aren't even in Git.

Reel is a **set-and-forget black box flight recorder** for AI coding agents, built natively in **[Blood](https://blood-lang.org)** (`v0.0.28`). It snapshots your files *before* every agent edit or bash command into an external tape (`~/.reel/tapes/`) outside your working tree — so even `git reset --hard && git clean -fdx` or `rm -rf` can't touch your history.

[![Reel Launch Poster](docs/assets/reel-poster.png)](https://thoughtlesslabs.github.io/reel/)

> **Live interactive timeline & launch video:** [https://thoughtlesslabs.github.io/reel/](https://thoughtlesslabs.github.io/reel/)

---

## Install Once (Works Everywhere Automatically)

Paste into any AI coding agent:

```text
Set up Reel from https://github.com/thoughtlesslabs/reel and read its skill.
```

Or install the 1.4 MB native binary directly in one line:

```bash
curl -fsSL https://thoughtlesslabs.github.io/reel/install.sh | sh
```

No `reel init` per repo. No `.reel/` folder cluttering your projects. Works with **Git, Jujutsu, Mercurial, SVN — or no version control at all**.

---

## The 4 Commands You'll Actually Type

```bash
reel undo          # Undo an agent's last mistake — even a 200-file sed sweep or `rm -rf` (or `reel undo 3`)
reel redo          # Undid too far? Bring the files right back to disk
reel last-green    # Jump straight back to the last time your tests actually passed
reel log           # See what changed, who changed it, and why
```

### Real Disasters Reel Saves You From

- **Rogue `git reset --hard && git clean -fdx` or `rm -rf src/` before committing:** Your black box lives outside the repo (`~/.reel/tapes/`), and `PreToolUse` hooks snapshot your files *before* bash runs. One `reel undo` brings back every deleted or overwritten file — even if you hit `Ctrl-C` mid-command.
- **Agent "fixes" a failing test by deleting the assertion:** `reel bisect` pinpoints the exact pass → fail edit and agent intent in microseconds; `reel last-green` restores both your code *and* your real tests while deleting stray debug files.
- **Bad 200-file codemod / formatter sweep:** Multi-file tool sweeps group into one atomic step — one `reel undo` restores all 200 files cleanly (and a 1-file undo in a 200-file repo only touches that 1 file in ~41 ms).
- **Chaotic agent swarms & 10+ simultaneous repos:** Every tape is serialized with a per-repo OS `flock` (`reel.lock`) and atomic `meta.json` writes — zero duplicate frame IDs across 40 concurrent parallel calls on one repo, and 10 brand-new repos initialize simultaneously in 51 ms with zero cross-repo contention.
- **Hardcoded API keys & messy WIP history:** `reel git-export` compiles your clean timeline into normal Git commits while automatically redacting OpenAI, GitHub, AWS, Slack, Google, JWT, and PEM secrets.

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

Reel exposes a single-binary stdio MCP server (`reel mcp`, 21 native tools) alongside a universal [`skills/reel/SKILL.md`](skills/reel/SKILL.md).

| Harness | Transport | Drop-In Config | Notes |
| :--- | :--- | :--- | :--- |
| **OpenCode** | Stdio MCP + Skill | [`integrations/opencode/opencode.json`](integrations/opencode/opencode.json) | Local MCP server (`["reel", "mcp"]`, auto-inits externally) |
| **T3 Code / Cursor** | Stdio MCP + Skill | [`integrations/t3code/mcp.json`](integrations/t3code/mcp.json) | Workspace & global MCP config |
| **Antigravity** | Native Skill + MCP | [`integrations/antigravity/README.md`](integrations/antigravity/README.md) | Copy `skills/reel/SKILL.md` + wire `reel mcp` |
| **Claude Code** | Stdio MCP + Hooks | [`integrations/claude-code/settings.json`](integrations/claude-code/settings.json) | Global `PreToolUse` + `PostToolUse` hooks capture *before* & after every edit/bash call |
| **Codex CLI** | Stdio MCP + Skill | [`integrations/codex/config.toml`](integrations/codex/config.toml) | Ready-to-append TOML block |
| **Git Hooks** | `post-commit` hook | [`integrations/git-hooks/install-hooks.sh`](integrations/git-hooks/install-hooks.sh) | Mirrors human `git commit` checkpoints automatically |

---

## Full CLI Reference

```bash
# 1. Human reflexes (zero per-repo setup — black box stored in ~/.reel/tapes/)
reel undo [N]                   # Step back 1 (or N) atomic agent edits/deletions
reel redo                       # Reverse the last undo and restore files to disk
reel last-green                 # Jump straight back to the last passing `reel verify` frame
reel log                        # Human-readable causal history (alias for `timeline --zoom causal`)
reel restore --frame 14         # Rewind disk to any exact frame (reversible)

# 2. Fork isolated tracks for parallel agents
reel track fork --name agent-alpha --actor agent-alpha
reel track fork --name agent-beta --actor agent-beta

# 3. Record causal edits, intents, and test verifications
reel intent --track 2 --actor agent-alpha --title "Optimize exponential backoff"
reel record --track 2 --actor agent-alpha --file src/retry.ts --offset 0 --delete-len 0 --insert "..."
reel verify --track 2 --actor agent-alpha --status fail --command "npm test" --summary "FAIL burst cap" --duration-ms 27

# 4. Semantic zoom & instant O(1) bisect (zero checkouts, zero rebuilds)
reel timeline --zoom keystroke   # every edit & tool frame
reel timeline --zoom causal      # intent-grouped causal blocks
reel timeline --zoom clip        # exportable Git commit clips
reel bisect --track 2

# 5. Non-destructive cut editing, secret redaction & optional Git export
reel cut drop --from 4 --to 9 --track 2 --reason "Failed bitshift rabbit hole"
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
