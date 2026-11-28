(function () {
  var header = document.querySelector('.masthead');
  var toggle = header && header.querySelector('.menu-toggle');
  if (!toggle) return;
  var phone = window.matchMedia('(max-width: 44rem)');

  function setOpen(open) {
    header.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  header.classList.add('menu-ready');
  toggle.addEventListener('click', function () { setOpen(!header.classList.contains('is-open')); });
  header.addEventListener('click', function (event) {
    if (event.target.closest('#site-menu a, .search-trigger')) setOpen(false);
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && header.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
  phone.addEventListener('change', function () { setOpen(false); });
  window.addEventListener('pageshow', function () { setOpen(false); });
})();
