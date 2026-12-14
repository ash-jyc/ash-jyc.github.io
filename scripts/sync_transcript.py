#!/usr/bin/env python3
"""Align a post's text to its audio so the post becomes a clickable transcript.

Needs:  pip install faster-whisper
Usage:  jekyll build, then
        python3 scripts/sync_transcript.py _site/blog/2026/caffe-paradiso/index.html \
            assets/audio/caffe-paradiso.m4a assets/audio/caffe-paradiso.json
Re-run it whenever the post text or the audio changes.

The post text is never copied: the JSON holds only character offsets and times.
"""
import difflib
import html
import json
import re
import sys
from html.parser import HTMLParser

LEAD = 0.04  # start playback a hair before the first word


class Blocks(HTMLParser):
    """Text of each leaf <p>/<li> inside #markdown-content, in document order.

    "Leaf" means it contains no other <p>/<li>; assets/js/transcript.js selects
    blocks the same way, so the indexes line up.
    """

    def __init__(self):
        super().__init__()
        self.depth = 0  # div nesting inside the container; 0 = outside it
        self.blocks = []  # [text, has_child]
        self.open = []  # indexes of currently open blocks

    def handle_starttag(self, tag, attrs):
        if self.depth:
            if tag == "div":
                self.depth += 1
            elif tag in ("p", "li"):
                if self.open:
                    self.blocks[self.open[-1]][1] = True
                self.blocks.append(["", False])
                self.open.append(len(self.blocks) - 1)
        elif tag == "div" and ("id", "markdown-content") in attrs:
            self.depth = 1

    def handle_endtag(self, tag):
        if not self.depth:
            return
        if tag == "div":
            self.depth -= 1
        elif tag in ("p", "li") and self.open:
            self.open.pop()

    def handle_data(self, data):
        for i in self.open:
            self.blocks[i][0] += data

    @property
    def paragraphs(self):
        return [text for text, has_child in self.blocks if not has_child]


def words(text):
    found = re.findall(r"[a-z0-9']+", text.lower().replace("’", "'"))
    return [re.sub(r"(.)\1{2,}", r"\1", w) for w in found]  # "owwwww" -> "ow"


def pauses(audio):
    """(start, end) seconds of each pause of 0.25 s or more, from a 10 ms loudness scan.

    Whisper often stamps the first word after a pause at or before the end of the
    previous word, so a sentence can be pinned up to a second before anyone speaks.
    main() snaps such sentences forward to the end of the pause, where the voice starts.
    "Quiet" is relative to the loudest sound within 1.5 s, so it works whatever the
    room noise is.
    """
    import subprocess

    import numpy as np
    from numpy.lib.stride_tricks import sliding_window_view

    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", audio, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
        capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype="<i2").astype(np.float64)
    n = len(x) // 80
    rms = np.sqrt((x[: n * 80].reshape(n, 80) ** 2).mean(axis=1))
    pad = np.pad(rms, 150, mode="edge")
    local_max = sliding_window_view(pad, 301).max(axis=1)
    quiet = rms < 0.12 * local_max
    runs, start = [], None
    for i, q in enumerate(list(quiet) + [False]):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if i - start >= 25:
                runs.append((start / 100, i / 100))
            start = None
    return runs


def sentences(text):
    """(start, end) character offsets of each sentence."""
    spans, start = [], 0
    for m in re.finditer(r"[.!?]+[”\"’)]*\s+", text):
        nxt = text[m.end():m.end() + 1]
        if nxt and (nxt.isupper() or nxt in "“\"‘" or nxt.isdigit()):
            spans.append((start, m.end() - len(m.group().lstrip(".!?”\"’)")) ))
            start = m.end()
    spans.append((start, len(text)))
    return [(a, len(text[:b].rstrip())) for a, b in spans if text[a:b].strip()]


def main(page, audio, out):
    from faster_whisper import WhisperModel

    parser = Blocks()
    parser.feed(open(page, encoding="utf-8").read())
    paras = [html.unescape(p) for p in parser.paragraphs]

    model = WhisperModel("small.en", compute_type="int8")
    segs, _ = model.transcribe(audio, word_timestamps=True)
    heard = [(w.start, w.word) for s in segs for w in s.words]
    heard_words = [words(w)[0] if words(w) else "" for _, w in heard]

    # Flatten post words, remembering which (paragraph, sentence) each belongs to.
    flat, owner, layout = [], [], []
    for pi, text in enumerate(paras):
        sents = sentences(text)
        layout.append(sents)
        for si, (a, b) in enumerate(sents):
            for w in words(text[a:b]):
                flat.append(w)
                owner.append((pi, si))

    match = difflib.SequenceMatcher(None, flat, heard_words, autojunk=False)
    first = {}
    for blk in match.get_matching_blocks():
        for k in range(blk.size):
            first.setdefault(owner[blk.a + k], heard[blk.b + k][0])

    keys = [(pi, si) for pi, s in enumerate(layout) for si in range(len(s))]
    times = [first.get(k) for k in keys]
    # Fill unmatched sentences from their neighbours, then force monotonic.
    for i, t in enumerate(times):
        if t is None:
            prev = next((times[j] for j in range(i - 1, -1, -1) if times[j] is not None), 0.0)
            times[i] = prev
    for i in range(1, len(times)):
        times[i] = max(times[i], times[i - 1])

    # A sentence stamped in or just before a pause starts where the pause ends (within 3 s).
    gaps = pauses(audio)
    for i, t in enumerate(times):
        for s, e in gaps:
            if s - 0.25 <= t <= e and e - t <= 3.0:
                times[i] = e
                break
    for i in range(1, len(times)):
        times[i] = max(times[i], times[i - 1])

    result = []
    for pi, sents in enumerate(layout):
        rows = []
        for si, (a, b) in enumerate(sents):
            t = times[keys.index((pi, si))]
            rows.append([a, b, round(max(0.0, t - LEAD), 2)])
        result.append({"i": pi, "n": len(paras[pi]), "s": rows})

    json.dump({"v": 1, "paragraphs": result}, open(out, "w"), separators=(",", ":"))
    unmatched = sum(1 for k in keys if k not in first)
    print(f"{len(keys)} sentences, {unmatched} unmatched (filled from neighbours) -> {out}")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
