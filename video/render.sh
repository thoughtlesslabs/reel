#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.blood/bin:$PATH"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
OUT_DIR="$REPO_ROOT/docs/assets"
METRICS_FILE="${1:-$SCRIPT_DIR/metrics.txt}"
TMP_WAV="$SCRIPT_DIR/soundtrack.wav"
BIN="$SCRIPT_DIR/reel_video_bin"

mkdir -p "$OUT_DIR"

echo "==> [1/5] Building Blood video renderer ($SCRIPT_DIR)..."
(cd "$SCRIPT_DIR" && blood check && blood build -o "$BIN")

echo "==> [2/5] Synthesizing 26.0s 48kHz stereo soundtrack..."
"$BIN" --metrics "$METRICS_FILE" --audio "$TMP_WAV"

echo "==> [3/5] Rendering hero poster frame -> $OUT_DIR/reel-poster.png"
"$BIN" --metrics "$METRICS_FILE" --poster "$OUT_DIR/reel-poster.png"

echo "==> [4/5] Streaming 780 frames (1280x720 @ 30fps) -> $OUT_DIR/reel-launch.mp4"
"$BIN" --metrics "$METRICS_FILE" --stream | ffmpeg -y -loglevel warning -stats \
    -f rawvideo -pix_fmt rgba -s 1280x720 -r 30 -i - \
    -i "$TMP_WAV" \
    -map 0:v:0 -map 1:a:0 \
    -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart \
    -c:a aac -b:a 192k -ar 48000 \
    -shortest \
    "$OUT_DIR/reel-launch.mp4"

echo "==> [5/5] Creating 1080x1080 framed square social cut -> $OUT_DIR/reel-launch-square.mp4"
ffmpeg -y -loglevel warning -stats \
    -i "$OUT_DIR/reel-launch.mp4" \
    -vf "scale=1080:608:flags=lanczos,pad=1080:1080:0:236:color=#090B10,drawbox=x=0:y=234:w=1080:h=2:color=#FF3B5C@0.55:t=fill,drawbox=x=0:y=844:w=1080:h=2:color=#1F273B@0.9:t=fill" \
    -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart \
    -c:a copy \
    "$OUT_DIR/reel-launch-square.mp4"

rm -f "$TMP_WAV"
chmod 644 "$OUT_DIR/reel-launch.mp4" "$OUT_DIR/reel-poster.png" "$OUT_DIR/reel-launch-square.mp4"

echo "==> Done!"
ls -lh "$OUT_DIR/reel-launch.mp4" "$OUT_DIR/reel-poster.png" "$OUT_DIR/reel-launch-square.mp4"
