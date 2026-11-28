(function () {
  var board = document.querySelector('.board');
  if (!board) return;

  board.querySelectorAll('.tile').forEach(function (tile) {
    var body = tile.querySelector('.tile-body');
    var button = tile.querySelector('.tile-more');
    if (!body || !button) return;
    board.classList.add('is-enhanced');
    button.hidden = false;
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', function () {
      var open = tile.classList.toggle('is-open');
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? 'Read less' : 'Read more';
    });
  });
})();
