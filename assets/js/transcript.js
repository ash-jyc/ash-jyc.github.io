// Makes a post a clickable transcript: click a sentence to jump the audio there,
// and the sentence being spoken is highlighted. Needs the timing file produced by
// scripts/sync_transcript.py; without it the post is left untouched.
(function () {
  var figure = document.querySelector('.listen[data-sync]');
  var audio = figure && figure.querySelector('audio');
  var root = document.getElementById('markdown-content');
  if (!audio || !root || !window.fetch) return;

  fetch(figure.getAttribute('data-sync'))
    .then(function (response) { return response.ok ? response.json() : Promise.reject(); })
    .then(init)
    .catch(function () {});

  function init(data) {
    // Leaf <p>/<li> blocks, in the same order scripts/sync_transcript.py uses.
    var paragraphs = Array.prototype.filter.call(root.querySelectorAll('p, li'), function (el) {
      return !el.querySelector('p, li');
    });
    var sentences = [];

    data.paragraphs.forEach(function (entry) {
      var p = paragraphs[entry.i];
      // The timing file is tied to the exact text; if the post was edited, skip it.
      if (!p || p.textContent.length !== entry.n) return;
      var group = entry.s.map(function (s) {
        var sentence = { index: sentences.length, start: s[0], end: s[1], time: s[2], els: [] };
        sentences.push(sentence);
        return sentence;
      });
      wrap(p, group);
    });
    if (!sentences.length) return;

    root.classList.add('is-synced');
    var hint = document.createElement('span');
    hint.className = 'listen-hint';
    hint.textContent = 'Tap any sentence to jump to it';
    figure.querySelector('figcaption').appendChild(hint);

    var current = -1;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    root.addEventListener('click', function (event) {
      var el = event.target.closest('.sent');
      if (!el || event.target.closest('a')) return;
      var selection = window.getSelection();
      if (selection && String(selection).length) return;
      audio.currentTime = sentences[+el.getAttribute('data-i')].time;
      var started = audio.play();
      if (started && started.catch) started.catch(function () {});
    });

    function mark(index) {
      if (index === current) return;
      var previous = sentences[current];
      var next = sentences[index];
      var wasVisible = previous && previous.els.some(visible);
      if (previous) previous.els.forEach(function (el) { el.classList.remove('is-current'); });
      if (next) next.els.forEach(function (el) { el.classList.add('is-current'); });
      current = index;
      // Follow along only if the reader was already keeping up with the voice.
      if (next && !audio.paused && wasVisible && !next.els.some(visible)) {
        next.els[0].scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      }
    }

    function update() {
      var t = audio.currentTime, index = -1;
      for (var i = 0; i < sentences.length && sentences[i].time <= t; i++) index = i;
      mark(index);
    }

    audio.addEventListener('timeupdate', update);
    audio.addEventListener('seeked', update);
    audio.addEventListener('ended', function () { mark(-1); });
  }

  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 80 && r.top < window.innerHeight - 80;
  }

  // Wrap each sentence's characters in <span class="sent">, splitting text nodes so
  // sentences that contain links or emphasis still work.
  function wrap(p, group) {
    var walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    var nodes = [], pos = 0, node;
    while ((node = walker.nextNode())) {
      nodes.push({ node: node, from: pos, to: pos + node.nodeValue.length });
      pos += node.nodeValue.length;
    }
    nodes.forEach(function (item) {
      var text = item.node.nodeValue, fragment = document.createDocumentFragment(), cursor = item.from;
      group.forEach(function (s) {
        var a = Math.max(s.start, item.from), b = Math.min(s.end, item.to);
        if (a >= b) return;
        if (a > cursor) fragment.appendChild(document.createTextNode(text.slice(cursor - item.from, a - item.from)));
        var span = document.createElement('span');
        span.className = 'sent';
        span.setAttribute('data-i', s.index);
        span.textContent = text.slice(a - item.from, b - item.from);
        s.els.push(span);
        fragment.appendChild(span);
        cursor = b;
      });
      if (cursor < item.to) fragment.appendChild(document.createTextNode(text.slice(cursor - item.from)));
      item.node.parentNode.replaceChild(fragment, item.node);
    });
  }

})();
