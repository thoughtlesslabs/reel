# AGENTS.md — Reel (Blood + Causal Flight Recorder)

This repository contains **Reel**, a Causal Flight Recorder & Multi-Agent Non-Linear Editor (NLE) Timeline layered on top of Git, built natively in **Blood** (`blood-lang.org`).

## Blood Toolchain Rules

- Package manifest: `package.blood` + `.blood` source modules.
- Run `blood guide` for syntax/laws, `blood guide std` for typed stdlib signatures, and `blood guide list` for all topics.
- Always run `blood check` and `blood test` after code edits (both auto-sync disk).
- Prefer explicit typed effects (`needs { std.sys.Fs, std.sys.Clock }`) and pure deterministic tests using `provide { std.sys.MemFs, std.sys.Clock.Fixed }` and `(seed: u64, mut t: std.Tape)`.
- Keep binary serialization (`REEL0001` tape + O(1) index) deterministic, zero-copy where practical, and backwards-compatible.

## Reel Agent Workflow (Flight Recorder Protocol)

When working in any repository tracked by Reel (including this one):

1. **Read the Skill first**: Follow `skills/reel/SKILL.md` for complete CLI & MCP instructions.
2. **Zero-init inside projects**: Global hooks (`reel watch --once --auto-init`) and `reel mcp` automatically initialize `.reel/` inside recognized project roots (or run `reel init` explicitly).
3. **Record causal intent**: Before/after meaningful edits or test runs, record frames with `reel intent`, `reel record`, `reel verify`, or `reel mcp` so every diff carries its causal intent and verification status.
4. **Instant human/agent recovery**: Use `reel undo [N]` to step back edits, `reel last-green` to jump to the latest passing verification frame, or `reel restore --frame N`.
5. **Isolate parallel experiments**: Use `reel track fork --name <track-name>` when exploring competing approaches or running multiple agents simultaneously.
6. **Diagnose regressions in O(1)**: Run `reel bisect` to jump directly to the exact breaking frame, 1-line diff, and recorded agent intent — do not blindly revert commits.
7. **Prune dead ends non-destructively**: Use `reel cut drop --from A --to B` to hide failed rabbit holes from the Cut Layer while keeping every byte recoverable in the immutable Raw Tape.
8. **Cherry-pick winners & export clean Git**: Use `reel cut cherry-pick` to assemble the final edit, run secret redaction (`reel publish`), and compile to clean Git commits via `reel git-export`.

## Safety & Hygiene

- Never commit raw `.reel/` tapes containing unredacted secrets or `.env` values to public remotes.
- Do not bypass `blood check` or `blood test` failures before exporting a Cut Layer to Git.
- Keep `REEL0001` Raw Tape append-only; never rewrite raw tape frames in place.
