#!/usr/bin/env node
/**
 * Reel — Multi-Agent Session Simulator (Zero-Dependency Node.js)
 *
 * Drives the native Blood `reel` binary through an end-to-end multi-agent
 * engineering session in an isolated temporary directory:
 *   1. Initialize Reel (`reel init`)
 *   2. Record human baseline skeleton + passing verification
 *   3. Fork parallel tracks: `agent-alpha` and `agent-beta`
 *   4. Agent-Alpha edits + introduces bitshift regression + spirals into rabbit hole
 *   5. Agent-Beta writes clean capped backoff + HTTP 429 handler (tests pass)
 *   6. Run O(1) `reel bisect` to pinpoint Agent-Alpha's exact breaking frame + Intent
 *   7. Non-destructively drop Agent-Alpha's failed range (`reel cut drop`)
 *   8. Cherry-pick Agent-Beta's winning clip onto `main` (`reel cut cherry-pick`)
 *   9. Redact accidentally leaked token before publishing bundle (`reel publish`)
 *  10. Compile clean Cut Layer to real Git commits (`reel git-export`)
 *
 * Usage:
 *   node examples/simulate-multi-agent.mjs [--keep] [--dry-run] [--reel /path/to/reel]
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const KEEP_TMP = args.includes("--keep");
const DRY_RUN = args.includes("--dry-run");

function getFlagValue(flag) {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : null;
}

const DEFAULT_REEL_BIN = path.join(REPO_ROOT, "bin", "reel");
const REEL_BIN = getFlagValue("--reel") || process.env.REEL_BIN || DEFAULT_REEL_BIN;

function banner(title) {
  console.log(`\n\x1b[1;31m==>\x1b[0m \x1b[1m${title}\x1b[0m`);
}

function runCmd(bin, cmdArgs, cwd) {
  const display = `${path.basename(bin)} ${cmdArgs.map((a) => (a.includes(" ") || a.includes("\n") ? JSON.stringify(a.length > 60 ? a.slice(0, 57) + "..." : a) : a)).join(" ")}`;
  console.log(`  \x1b[36m$\x1b[0m ${display}`);
  if (DRY_RUN) {
    return "{}";
  }
  const out = execFileSync(bin, cmdArgs, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (out && out.trim()) {
    for (const line of out.trim().split("\n").slice(0, 8)) {
      console.log(`    ${line}`);
    }
  }
  return out;
}

function runReelJson(cmdArgs, cwd) {
  const out = runCmd(REEL_BIN, [...cmdArgs, "--json"], cwd);
  return DRY_RUN ? {} : JSON.parse(out);
}

function main() {
  if (!DRY_RUN && !fs.existsSync(REEL_BIN)) {
    console.error(`error: reel binary not found at ${REEL_BIN}`);
    console.error(`Build it first with: blood build -o bin/reel`);
    process.exit(1);
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "reel-multi-agent-sim-"));
  const exportDir = path.join(workDir, "exported-git");
  console.log(`Workspace: ${workDir}`);
  console.log(`Reel bin:  ${REEL_BIN}${DRY_RUN ? " (dry-run)" : ""}`);

  try {
    banner("1. Initialize Reel Flight Recorder");
    runCmd(REEL_BIN, ["init"], workDir);

    banner("2. Human Baseline Skeleton & Passing Verification (Track 1: main)");
    const baselineSrc = "export function computeDelay(attempt) {\n  return 250 * attempt;\n}\n";
    runReelJson(["intent", "--track", "1", "--actor", "human:alice", "--title", "Baseline linear retry delay", "--detail", "Establish baseline before spawning parallel agents"], workDir);
    const fBaseEdit = runReelJson(["record", "--track", "1", "--actor", "human:alice", "--file", "src/retry.js", "--offset", "0", "--delete-len", "0", "--insert", baselineSrc], workDir);
    // Accidental pasted secret (later redacted on publish & git-export!)
    const secretLine = "// DEBUG_TOKEN=sk-live-9f8e7d6c5b4a3210fedcba9876543210\n";
    runReelJson(["record", "--track", "1", "--actor", "human:alice", "--file", "src/retry.js", "--offset", "0", "--delete-len", "0", "--insert", secretLine], workDir);
    runReelJson(["record", "--track", "1", "--actor", "human:alice", "--file", "src/retry.js", "--offset", "0", "--delete-len", String(Buffer.byteLength(secretLine)), "--insert", ""], workDir);
    const fBaseVerify = runReelJson(["verify", "--track", "1", "--actor", "human:alice", "--status", "pass", "--command", "node --test", "--summary", "42/42 baseline tests pass", "--duration-ms", "14"], workDir);
    const baseFrameId = fBaseVerify.frame_id ?? 4;
    runReelJson(["clip", "--track", "1", "--label", "Baseline linear retry delay", "--from", String(fBaseEdit.frame_id ?? 2), "--to", String(baseFrameId)], workDir);

    banner("3. Fork Parallel Multi-Agent Tracks (agent-alpha & agent-beta)");
    const tAlpha = runReelJson(["track", "fork", "--name", "agent-alpha", "--actor", "agent-alpha", "--from-frame", String(baseFrameId), "--color", "#F59E0B"], workDir);
    const tBeta = runReelJson(["track", "fork", "--name", "agent-beta", "--actor", "agent-beta", "--from-frame", String(baseFrameId), "--color", "#10B981"], workDir);
    const alphaId = String(tAlpha.track_id ?? 2);
    const betaId = String(tBeta.track_id ?? 3);

    banner("4. Agent-Alpha: Speculative Refactor -> Regression -> Rabbit Hole");
    runReelJson(["verify", "--track", alphaId, "--actor", "agent-alpha", "--status", "pass", "--command", "node --test", "--summary", "42/42 pass at fork point", "--duration-ms", "12"], workDir);
    const fAlphaBugIntent = runReelJson(["intent", "--track", alphaId, "--actor", "agent-alpha", "--title", "Optimize exponential backoff with bitshift", "--detail", "Replace multiplication with (250 << attempt) | 0"], workDir);
    const bugSrc = "export function computeDelay(attempt) {\n  return (250 << attempt) | 0; // BUG: overflows negative at attempt>=24\n}\n";
    runReelJson(["record", "--track", alphaId, "--actor", "agent-alpha", "--file", "src/retry.js", "--offset", "0", "--delete-len", String(Buffer.byteLength(baselineSrc)), "--insert", bugSrc], workDir);
    runReelJson(["verify", "--track", alphaId, "--actor", "agent-alpha", "--status", "fail", "--command", "node --test", "--summary", "FAIL retry_caps_at_8s: got -2147483648ms on attempt=24", "--duration-ms", "19"], workDir);
    const rabbitSrc = "export function computeDelay(attempt) {\n  return Math.abs((250 << attempt) | 0); // rabbit hole bandaid\n}\n";
    runReelJson(["record", "--track", alphaId, "--actor", "agent-alpha", "--file", "src/retry.js", "--offset", "0", "--delete-len", String(Buffer.byteLength(bugSrc)), "--insert", rabbitSrc], workDir);
    const fAlphaEnd = runReelJson(["verify", "--track", alphaId, "--actor", "agent-alpha", "--status", "fail", "--command", "node --test", "--summary", "FAIL retry_caps_at_8s: exceeded 8000ms cap", "--duration-ms", "22"], workDir);

    banner("5. Agent-Beta: Clean Capped Exponential Backoff + HTTP 429 Support");
    const fBetaIntent = runReelJson(["intent", "--track", betaId, "--actor", "agent-beta", "--title", "Capped exponential backoff (8s) + HTTP 429 Retry-After", "--detail", "Avoid 32-bit bitshift overflow; honor server Retry-After headers"], workDir);
    const betaSrc = [
      "export function computeDelay(attempt, capMs = 8000, retryAfterSec = null) {",
      "  if (retryAfterSec !== null && retryAfterSec >= 0) {",
      "    return Math.min(capMs, retryAfterSec * 1000);",
      "  }",
      "  const exp = 250 * Math.pow(2, Math.min(attempt, 16));",
      "  return Math.min(capMs, exp);",
      "}",
      "",
    ].join("\n");
    const fBetaEdit = runReelJson(["record", "--track", betaId, "--actor", "agent-beta", "--file", "src/retry.js", "--offset", "0", "--delete-len", String(Buffer.byteLength(baselineSrc)), "--insert", betaSrc], workDir);
    const fBetaVerify = runReelJson(["verify", "--track", betaId, "--actor", "agent-beta", "--status", "pass", "--command", "node --test", "--summary", "48/48 tests pass including attempt=40 and HTTP 429", "--duration-ms", "16"], workDir);
    runReelJson(["clip", "--track", betaId, "--label", "Capped exponential backoff + HTTP 429", "--from", String(fBetaIntent.frame_id ?? 12), "--to", String(fBetaVerify.frame_id ?? 14)], workDir);

    banner("6. Instant O(1) Bisect on Agent-Alpha Regression");
    runCmd(REEL_BIN, ["bisect", "--track", alphaId], workDir);

    banner("7. Non-Destructive Drop of Agent-Alpha Rabbit Hole (Raw Tape Preserved)");
    runCmd(REEL_BIN, ["cut", "drop", "--from", String(fAlphaBugIntent.frame_id ?? 7), "--to", String(fAlphaEnd.frame_id ?? 11), "--track", alphaId, "--reason", "Bitshift overflow rabbit hole"], workDir);

    banner("8. Cherry-Pick Winning Clip from Agent-Beta -> main (Track 1)");
    const fCp = runReelJson(["cut", "cherry-pick", "--from", String(fBetaEdit.frame_id ?? 13), "--to", String(fBetaVerify.frame_id ?? 14), "--track", "1", "--reason", "Merge agent-beta capped backoff"], workDir);
    runReelJson(["clip", "--track", "1", "--label", "Merge agent-beta capped backoff + HTTP 429", "--from", String(fCp.from_frame ?? 16), "--to", String(fCp.to_frame ?? 16)], workDir);

    banner("9. Publish Privacy-Safe Redacted Replay Bundle");
    runCmd(REEL_BIN, ["publish", "--out", "session-clean.reel"], workDir);

    banner("10. Compile Clean Cut Layer to Atomic Git Commits");
    runCmd(REEL_BIN, ["git-export", "--target", exportDir, "--track", "1"], workDir);
    if (!DRY_RUN) {
      runCmd("git", ["log", "--oneline", "--stat", "-n", "5"], exportDir);
    }

    banner("Simulation Complete — 0 Errors!");
  } finally {
    if (!KEEP_TMP) {
      fs.rmSync(workDir, { recursive: true, force: true });
    } else {
      console.log(`Kept workspace at: ${workDir}`);
    }
  }
}

main();
