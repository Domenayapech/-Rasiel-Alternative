#!/usr/bin/env bash
# Final encode of a reel: frames + mix + one-word subtitles + account watermark.
# Usage: tools/finalize.sh <frames_dir> <mix.wav> <subs.ass> <out.mp4>
# Rule: every video carries the account-name watermark for its whole length.
set -euo pipefail
FR=$1; MIX=$2; SUBS=$3; OUT=$4
WM="${WATERMARK:-@the.blocky.narrator}"
FONT=/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf
T=$(mktemp -d)
# Top centre, under Instagram's top bar (safe zone), semi-transparent.
VF="ass=$SUBS,drawtext=fontfile=$FONT:text='$WM':fontsize=46:fontcolor=white@0.72:borderw=3:bordercolor=black@0.55:x=(w-tw)/2:y=250,format=yuv420p"

# Two-pass loudness to -14 LUFS / -1.5 dBTP.
M=$(ffmpeg -hide_banner -i "$MIX" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$M" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -y -loglevel error -i "$MIX" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=false,alimiter=limit=0.84:level=false" -ar 44100 "$T/a.wav"

for p in 1 2; do
  if [ $p = 1 ]; then
    ffmpeg -y -loglevel error -framerate 30 -i "$FR/f_%05d.jpg" -vf "$VF" -c:v libx264 -b:v 5M -preset medium -pass 1 -passlogfile "$T/x" -an -f mp4 /dev/null
  else
    ffmpeg -y -loglevel error -framerate 30 -i "$FR/f_%05d.jpg" -i "$T/a.wav" -vf "$VF" -c:v libx264 -b:v 5M -preset medium -pass 2 -passlogfile "$T/x" -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
  fi
done
rm -rf "$T"
echo "done: $OUT"
