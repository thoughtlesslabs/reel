# Reel Architecture

Reel is a **Causal Flight Recorder & Multi-Agent Non-Linear Editor (NLE) Timeline** layered cleanly on top of Git and implemented natively in **Blood v0.0.28** (`blood-lang.org`).

Where Git is optimized for immutable, human-curated snapshots at commit frequency, multi-agent coding sessions operate at 100x–1,000x higher cadence: parallel agents explore dead ends, run dozens of tool calls, flip tests from green to red, and occasionally leak secrets into temporary edits. Reel absorbs that high-frequency chaos into an append-only **Raw Tape** and exposes a non-destructive **Cut Layer** that compiles back into clean, atomic Git commits.

---

## 1. Two-Layer NLE Data Model

```text
+-----------------------------------------------------------------------+
|  GIT REPOSITORY (.git/)                                               |
|  Clean, human-reviewable atomic commits emitted by `reel git-export`  |
+-----------------------------------------------------------------------+
                                   ^
                                   |  reel git-export (compile clips)
                                   |
+-----------------------------------------------------------------------+
|  CUT LAYER (.reel/cut.json)                                           |
|  Non-destructive Edit Decision List (EDL):                            |
|  - Parallel tracks: main, agent-alpha, agent-beta                     |
|  - Dropped ranges (hidden from Cut, never erased from Raw Tape)       |
|  - Cherry-picked clip splices across tracks                           |
|  - Semantic Zoom views: Keystroke | Causal | Clip                     |
+-----------------------------------------------------------------------+
                                   |
                                   |  O(1) frame offset lookups
                                   v
+-----------------------------------------------------------------------+
|  IMMUTABLE RAW TAPE (.reel/tape.reel + .reel/tape.idx)                |
|  - Magic header: REEL0001                                             |
|  - Append-only causal frames (edit, tool, intent, verify, checkpoint) |
|  - Periodic zstd I-frame full checkpoints + compact delta P-frames    |
|  - Fixed-stride 32-byte index entries for O(1) seek & O(1) bisect     |
+-----------------------------------------------------------------------+
```

### Design Invariants
1. **Raw Tape is strictly append-only**: Dropping a rabbit hole (`reel drop 14..19`) only updates the Cut Layer EDL. Every byte stays recoverable from `.reel/tape.reel` (`reel recover 16`).
2. **Zero Git pollution**: `.reel/` is self-contained and ignored by Git by default. Your branches, reflog, CI pipelines, and GitHub/GitLab remotes remain untouched until you explicitly run `reel git-export`.
3. **Causality is first-class**: Every frame binds `{actor, track, parent_frame, kind, intent, verification_status, payload}` rather than storing anonymous file blobs.

---

## 2. `REEL0001` Binary Tape & O(1) Index

### Tape File (`.reel/tape.reel`)
- **Header (16 bytes)**:
  - Bytes `0..8`: ASCII magic `REEL0001`
  - Bytes `8..12`: Format flags (`u32` little-endian; bit 0 = `zstd` compression enabled)
  - Bytes `12..16`: I-frame keyframe interval (`u32` little-endian; default `64` frames)
- **Frame Envelope (append-only)**:
  - `frame_id: u64` (monotonically increasing, 1-indexed)
  - `parent_id: u64` (`0` for root frame; preserves DAG edges across forked tracks)
  - `timestamp_ns: u64` (monotonic/wall clock captured via `std.sys.Clock`)
  - `frame_type: u8` (`0x01` = I-frame full snapshot, `0x02` = P-frame delta patch, `0x03` = Verification/Tool event, `0x04` = Human Git checkpoint)
  - `verify_state: u8` (`0` = unknown, `1` = pass, `2` = fail)
  - `codec: u8` (`0` = raw, `1` = `std.compress.zstd`)
  - `payload_len: u32` + `checksum_crc32: u32`
  - `payload: [u8]` (serialized actor, track, causal intent, path, unified diff or I-frame snapshot)

### I-Frame Checkpoints with `std.compress.zstd`
Replaying 100,000 delta patches from frame `0` would be O(N). Reel writes a `zstd`-compressed **I-frame** every `K` frames (default `K = 64`) using Blood's built-in `std.compress.zstd`:
- Reconstructing any arbitrary frame `F` requires seeking to `floor(F / K) * K` in O(1) via `.reel/tape.idx` and replaying at most `K - 1` tiny delta P-frames in memory.
- Typical compression ratios on source patches + JSON envelopes exceed 5x–10x compared to loose Git objects and pack overhead during rapid agent loops.

### Fixed-Stride O(1) Frame Index (`.reel/tape.idx`)
Each frame appends a fixed **32-byte** record to `.reel/tape.idx`:
- `offset: u64` — exact byte offset into `.reel/tape.reel`
- `length: u32` — encoded frame byte length
- `parent_id: u64` — causal parent frame ID
- `track_hash: u32` — FNV-1a hash of track name
- `flags: u32` — packed `frame_type`, `verify_state`, and I-frame marker bit
- `last_iframe: u32` — nearest preceding I-frame ID

Because index entries are fixed-width, seeking frame `N` is a single file offset calculation: `byte_pos = (N - 1) * 32`.

---

## 3. Instant O(1) Causal Bisect (`reel bisect`)

Traditional `git bisect` requires O(log N) working-tree checkouts and full test rebuilds — often costing minutes or hours in compiled repos.

Because Reel records `verify` frames (`pass` / `fail`) inline with `edit` frames and indexes `verify_state` directly inside the fixed-stride `.reel/tape.idx` header:
1. Reel tracks the latest `pass` -> `fail` transition boundary per track in the index metadata (O(1) direct jump, or single linear scan over the compact 32-byte index page in cache).
2. It reads the exact intervening edit frame at its pre-indexed byte offset — **zero checkouts, zero rebuilds, microsecond latency**.
3. It surfaces the culprit **frame ID**, **actor** (e.g., `agent-alpha`), **recorded Intent**, and **exact 1-line / hunk diff** immediately.

---

## 4. Why Built in Blood (`blood-lang.org`)

Reel leverages **Blood v0.0.28**'s typed effect system, linear ownership, native codegen, and built-in verification primitives to guarantee correctness without runtime overhead:

### Explicit Effect Boundaries
Every I/O and clock dependency is declared in function signatures via `needs { ... }` and typed failures via `fails { ... }`:

```blood
pub fn append_frame(
    tape_path: str,
    frame: Frame,
) -> u64 needs { std.sys.Fs, std.sys.Clock } fails { std.sys.IoError, ReelError } {
    let ts = std.sys.Clock.now()
    let encoded = encode_frame_zstd(frame, ts)?
    write_envelope_and_index(tape_path, encoded)?
}
```

### Zero-Disk Deterministic Testing (`provide { std.sys.MemFs }`)
Because filesystem and clock access are open effects, the entire Raw Tape encoder, Cut Layer EDL, bisect engine, and Git exporter run deterministically in RAM with zero temp-directory flakiness:

```blood
test "non-destructive drop preserves raw tape" {
    provide { std.sys.MemFs, std.sys.Clock.Fixed } {
        let store = open_reel(".reel")?
        let f1 = record_edit(store, "agent-alpha", "Fix retry jitter", "src/net.ts")?
        drop_range(store, f1, f1)?
        assert cut_frames(store)?.len() == 0
        assert raw_frame(store, f1)?.intent == "Fix retry jitter"
    }
}
```

### Built-In Shrinking Property Tests (`std.Tape`)
Binary codec round-trips (`REEL0001` frame encoding, `zstd` I-frame reconstruction, index offset invariants, and multi-track EDL splicing) are fuzz-tested directly by Blood's deterministic tape runner:

```blood
test "tape round-trip invariant" (seed: u64, mut t: std.Tape) {
    let count = t.pick(32) + 1
    provide { std.sys.MemFs, std.sys.Clock.Fixed } {
        assert verify_codec_and_index(count, mut t)?
    }
}
```

---

## 5. Native Single-Binary MCP Server (`reel mcp`)

Instead of shipping a separate Node/Python daemon alongside a CLI, `reel mcp` runs inside the same compiled Blood binary over **stdio JSON-RPC 2.0** (`std.sys.Stdio` + `std.json`).

Exposed MCP tools include:
- `reel_status` — active track, frame count, cut vs raw frame delta
- `reel_record` — append causal edit, tool call, reasoning intent, or test verification frame
- `reel_log` — list timeline frames with zoom level (`keystroke` | `causal` | `clip`) and `--raw` mode
- `reel_track_fork` / `reel_track_switch` — create and switch parallel agent tracks
- `reel_bisect` — return breaking frame ID, actor, intent, and minimal diff in O(1)
- `reel_drop` / `reel_recover` — non-destructively prune or restore frame ranges
- `reel_cherry_pick` — splice verified frames from another track onto the current track
- `reel_publish` — export redacted shareable `.reel` session bundle
- `reel_git_export` — compile Cut Layer into clean Git commits

Zero background services, zero port conflicts, millisecond cold start for OpenCode, T3 Code, Antigravity, Claude Code, and Codex CLI.

---

## 6. Secret Redaction & Clean Git Compilation

### Secret Redaction (`reel publish --redact`)
Before sharing a session bundle with teammates or attaching a replay to an issue, Reel scans frame payloads and diffs for high-entropy secrets and known patterns (AWS keys, GitHub PATs, OpenAI/Anthropic API keys, bearer tokens, `.env` assignments) and replaces matched spans with deterministic `[REDACTED:SECRET_TYPE]` markers while keeping frame IDs and causal structure valid.

### Git Compilation (`reel git-export`)
When ready to ship:
1. Reel resolves the active Cut Layer EDL (skipping dropped ranges, incorporating cherry-picked clips from winning tracks).
2. Contiguous verified clips are grouped into atomic commit units with commit messages synthesized from recorded causal intents.
3. Reel applies each clip cleanly and commits via Git with `REEL_EXPORTING=1` set in the environment so the optional `post-commit` Git hook skips mirroring exported commits back into `.reel/`.

---

## 7. Copy-on-Write (CoW) Non-Text State Roadmap

Text diffs capture source edits, but agents also mutate databases, build caches, and generated artifacts. Reel's roadmap extends the `REEL0001` I-frame envelope with optional **filesystem CoW snapshots**:
- **macOS (APFS)**: `clonefile(2)` instantaneous zero-copy snapshots of SQLite databases, fixture directories, and test artifacts at every I-frame boundary.
- **Linux (Btrfs / XFS / ZFS)**: `FICLONE` ioctl reflinks for O(1) disk-space snapshots of non-text state.
- **Fallback (ext4 / tmpfs)**: Content-addressed `zstd` blobs stored under `.reel/blobs/`.

This allows `reel scrub <frame>` to rewind not just source files, but local dev databases and generated assets in lockstep with the causal timeline.
