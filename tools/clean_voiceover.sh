#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <input_audio> <output_audio> [--trim-silence]" >&2
  exit 1
fi

INPUT="$1"
OUTPUT="$2"
TRIM="${3:-}"

FILTER="highpass=f=80,afftdn=nf=-25,acompressor=threshold=-18dB:ratio=3:attack=10:release=120,loudnorm=I=-14:TP=-1.5:LRA=11"
if [ "$TRIM" = "--trim-silence" ]; then
  FILTER="${FILTER},silenceremove=stop_periods=-1:stop_duration=0.45:stop_threshold=-42dB"
fi

ffmpeg -y -i "$INPUT" -af "$FILTER" -ar 48000 -ac 1 "$OUTPUT"
echo "[voiceover] Broadcast-ready audio saved to: $OUTPUT"
