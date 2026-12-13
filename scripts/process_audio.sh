#!/bin/bash
# Cut and clean a voice recording for a post.
#
# usage: scripts/process_audio.sh in.m4a out.m4a "start end" "start end" ... "start -"
#
# Each "start end" pair (seconds in the ORIGINAL recording) is a piece to KEEP, in
# order; "-" as the end means "to the end of the file". Everything between pieces is
# dropped (retakes, false starts, dead air, the mic thump at the very start).
# Use scripts/transcribe_audio.py to find the timestamps.
#
# What it applies, on purpose:
#   - 50 ms crossfades at each join so cuts don't click
#   - mono, 70 Hz low-cut, a light presence lift (+2.5 dB @ 3.5 kHz, +3 dB shelf > 7 kHz)
#   - NO denoiser: it made the voice sound underwater. Room noise is part of the vibe.
#   - pauses longer than 1 s shortened to 0.65 s; lead-in trimmed, 0.4 s tail kept
#   - loudness normalised to -16 LUFS; 30 ms fade-in
#   - AAC 128 kbps (80 kbps audibly dulled the highs)
set -euo pipefail
[ $# -ge 3 ] || { sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }
IN="$1"; OUT="$2"; shift 2
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT

filter=""; n=0
for piece in "$@"; do
  read -r start end <<< "$piece"
  if [ "$end" = "-" ]; then trim="atrim=$start"; else trim="atrim=$start:$end"; fi
  filter+="[0:a]$trim,asetpts=PTS-STARTPTS[s$n];"
  n=$((n + 1))
done
last="[s0]"
for ((k = 1; k < n; k++)); do
  filter+="${last}[s$k]acrossfade=d=0.05[x$k];"
  last="[x$k]"
done
ffmpeg -hide_banner -loglevel error -y -i "$IN" -filter_complex "${filter%;}" -map "$last" -ac 1 "$TMP/cut.wav"

ffmpeg -hide_banner -loglevel error -y -i "$TMP/cut.wav" -af "\
highpass=f=70,\
equalizer=f=3500:t=q:w=0.9:g=2.5,highshelf=f=7000:g=3,\
silenceremove=stop_periods=-1:stop_duration=1.0:stop_threshold=-42dB:stop_silence=0.65:detection=rms,\
areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.4,areverse,\
loudnorm=I=-16:TP=-1.5:LRA=9,afade=t=in:d=0.03" \
  -c:a aac -b:a 128k -ar 44100 -movflags +faststart "$OUT"
echo "wrote $OUT"
