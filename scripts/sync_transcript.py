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

LEAD = 0.12  # start playback slightly before the first word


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
    return re.findall(r"[a-z0-9']+", text.lower().replace("’", "'"))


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
