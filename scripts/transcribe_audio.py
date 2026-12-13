#!/usr/bin/env python3
"""Print a timestamped transcript of a recording, to find retakes and cut points.

Needs:  pip install faster-whisper
Usage:  python3 scripts/transcribe_audio.py recording.m4a

Words are grouped into lines at every pause over 0.45 s, each line starting with its
start time. A retake shows up as the same phrase on consecutive lines. Whisper tends to
merge false starts into one word, so also look for long gaps inside a sentence and check
the loudness there (e.g. `ffmpeg -i in.m4a -af silencedetect=n=-42dB:d=0.2 -f null -`).
"""
import sys

from faster_whisper import WhisperModel

GAP = 0.45

if len(sys.argv) != 2:
    sys.exit(__doc__)
segments, _ = WhisperModel("small.en", compute_type="int8").transcribe(
    sys.argv[1], word_timestamps=True, condition_on_previous_text=False
)
line, start, previous_end = [], 0.0, 0.0
for word in (w for s in segments for w in s.words):
    if line and word.start - previous_end > GAP:
        print(f"[{start:7.2f}] {' '.join(line)}")
        line = []
    if not line:
        start = word.start
    line.append(word.word.strip())
    previous_end = word.end
if line:
    print(f"[{start:7.2f}] {' '.join(line)}")
