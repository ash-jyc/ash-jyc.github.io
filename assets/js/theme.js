(() => {
  const key = 'portfolio-theme';
  const root = document.documentElement;
  let suppressedArtNames = [];

  // Animate only a card opening into its post, and a post returning to its card list.
  // Search results, the nav and every other navigation are instant.
  const returnKey = 'portfolio-return-transition';
  let cardClicked = false;
  let backClicked = false;
  function pathOf(url) { try { return new URL(url, window.location.href).pathname; } catch { return ''; } }
  function isPost(path) {
    const blog = root.dataset.blogPath && pathOf(root.dataset.blogPath);
    return !!blog && path.startsWith(blog) && /^\d{4}\/[^/]+\/?$/.test(path.slice(blog.length));
  }
  function isCardList(path) {
    const blog = root.dataset.blogPath && pathOf(root.dataset.blogPath);
    const home = pathOf(root.dataset.homePath || '/');
    return path === blog || path === home;
  }

  document.addEventListener('click', (event) => {
    cardClicked = backClicked = false;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    cardClicked = !!link?.matches('.post-card-cover');
    backClicked = !!link?.closest('.back');
  }, true);

  window.addEventListener('pageswap', (event) => {
    const transition = event.viewTransition;
    const target = event.activation?.entry?.url;
    const targetPath = pathOf(target || '');
    let allow = false;
    if (transition && target) {
      if (root.dataset.layout === 'post') {
        allow = isCardList(targetPath) && (backClicked || event.activation.navigationType === 'traverse');
      } else {
        allow = isPost(targetPath) && cardClicked;
      }
    }
    cardClicked = backClicked = false;
    try { allow && root.dataset.layout === 'post' ? sessionStorage.setItem(returnKey, '1') : sessionStorage.removeItem(returnKey); } catch {}
    if (transition && !allow) transition.skipTransition?.();
  });

  window.addEventListener('pagereveal', (event) => {
    const transition = event.viewTransition;
    if (!transition) return;
    if (root.dataset.layout === 'post') { transition.types?.add?.('post'); return; }

    let returning = false;
    try { returning = sessionStorage.getItem(returnKey) === '1'; sessionStorage.removeItem(returnKey); } catch {}
    if (returning) transition.types?.add?.('post');
    else transition.skipTransition?.();
  });

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element) || !event.target.closest('a[data-no-view-transition]')) return;

    suppressedArtNames = [...document.querySelectorAll('.post-art')].map((art) => [art, art.style.viewTransitionName]);
    for (const [art] of suppressedArtNames) art.style.viewTransitionName = 'none';
  });

  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || suppressedArtNames.length === 0) return;
    for (const [art, name] of suppressedArtNames) art.style.viewTransitionName = name;
    suppressedArtNames = [];
  });

  try {
    const saved = localStorage.getItem(key);
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
  } catch {}

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme-toggle');
    const system = matchMedia('(prefers-color-scheme: dark)');
    function syncButton() {
      const current = root.dataset.theme || (system.matches ? 'dark' : 'light');
      button.dataset.next = current === 'dark' ? 'light' : 'dark';
      button.title = `Switch to ${button.dataset.next} mode`;
      button.setAttribute('aria-label', button.title);
    }
    syncButton();
    button.hidden = false;
    system.addEventListener('change', syncButton);
    button.addEventListener('click', () => {
      root.dataset.theme = button.dataset.next;
      try { localStorage.setItem(key, root.dataset.theme); } catch {}
      syncButton();
    });
  });
})();
