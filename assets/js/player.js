// Replaces the browser's default audio bar with a custom player (play, scrub, time,
// speed). The <audio controls> element stays in the page as the no-JS fallback.
(function () {
  var figure = document.querySelector('.listen');
  var audio = figure && figure.querySelector('audio');
  if (!audio) return;

  var wantsPlay = false;
  var scrubbing = false;
  var rates = [1, 1.25, 1.5, 2];

  var ui = document.createElement('div');
  ui.className = 'player';
  ui.innerHTML =
    '<button type="button" class="player-play" aria-label="Play">' +
      '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path transform="translate(-1.5 0)" d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>' +
      '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>' +
    '</button>' +
    '<input type="range" class="player-seek" min="0" max="0" step="0.1" value="0" aria-label="Seek">' +
    '<span class="player-time" aria-live="off">0:00 / 0:00</span>' +
    '<button type="button" class="player-rate" aria-label="Playback speed">1×</button>';
  figure.appendChild(ui);
  figure.classList.add('has-player');
  audio.removeAttribute('controls');

  var play = ui.querySelector('.player-play');
  var seek = ui.querySelector('.player-seek');
  var time = ui.querySelector('.player-time');
  var rate = ui.querySelector('.player-rate');

  function clock(seconds) {
    seconds = isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
    return Math.floor(seconds / 60) + ':' + ('0' + (seconds % 60)).slice(-2);
  }

  function paint() {
    var duration = isFinite(audio.duration) ? audio.duration : 0;
    seek.max = duration;
    if (!scrubbing) seek.value = audio.currentTime;
    seek.style.setProperty('--pct', (duration ? (seek.value / duration) * 100 : 0) + '%');
    time.textContent = clock(seek.value) + ' / ' + clock(duration);
    seek.setAttribute('aria-valuetext', clock(seek.value) + ' of ' + clock(duration));
  }

  play.addEventListener('click', function () {
    if (audio.paused) { wantsPlay = true; audio.play().catch(function () {}); }
    else { wantsPlay = false; audio.pause(); }
  });
  rate.addEventListener('click', function () {
    var next = rates[(rates.indexOf(audio.playbackRate) + 1) % rates.length];
    audio.playbackRate = next;
    rate.textContent = next + '×';
  });
  seek.addEventListener('pointerdown', function () { scrubbing = true; });
  seek.addEventListener('input', function () {
    scrubbing = true;
    audio.currentTime = +seek.value;
    paint();
  });
  seek.addEventListener('change', function () { scrubbing = false; });
  document.addEventListener('pointerup', function () { scrubbing = false; });

  function sync() {
    var playing = !audio.paused;
    figure.classList.toggle('is-playing', playing);
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }
  audio.addEventListener('play', function () { wantsPlay = true; sync(); });
  audio.addEventListener('pause', sync);
  audio.addEventListener('ended', function () { wantsPlay = false; sync(); });
  ['timeupdate', 'durationchange', 'loadedmetadata', 'seeked'].forEach(function (name) {
    audio.addEventListener(name, paint);
  });
  paint();
  sync();

  // Some servers (notably Jekyll's local one) answer a far seek with a bad partial
  // response, which stops the audio. Fall back to loading the whole file once.
  var recovered = false;
  audio.addEventListener('error', function () {
    if (recovered) return;
    recovered = true;
    var at = audio.currentTime, resume = wantsPlay;
    fetch(audio.currentSrc || audio.src, { cache: 'reload' })
      .then(function (response) { if (!response.ok) throw new Error(); return response.blob(); })
      .then(function (blob) {
        audio.src = URL.createObjectURL(blob);
        audio.addEventListener('loadedmetadata', function once() {
          audio.removeEventListener('loadedmetadata', once);
          audio.currentTime = at;
          if (resume) audio.play().catch(function () {});
        });
      })
      .catch(function () {});
  });
})();
