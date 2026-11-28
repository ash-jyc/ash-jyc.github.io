(() => {
  const trigger = document.getElementById('search-toggle');
  const dialog = document.getElementById('site-search');
  const input = document.getElementById('site-search-input');
  const results = document.getElementById('site-search-results');
  const status = document.getElementById('site-search-status');
  if (!(trigger instanceof HTMLButtonElement) ||
      !(dialog instanceof HTMLDialogElement) ||
      !(input instanceof HTMLInputElement) ||
      !(results instanceof HTMLUListElement) ||
      !(status instanceof HTMLElement)) return;
  if (typeof dialog.showModal !== 'function') return;

  const indexUrl = dialog.dataset.indexUrl;
  let entries;

  function render(query) {
    const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const matches = entries.filter((entry) => terms.every((term) => entry.searchText.includes(term)));
    const visible = matches.slice(0, 8);
    const fragment = document.createDocumentFragment();

    for (const entry of visible) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      const title = document.createElement('strong');
      title.textContent = entry.title;
      link.href = entry.url;
      link.append(title);

      const meta = document.createElement('span');
      meta.className = 'search-result-meta';
      meta.textContent = entry.kind === 'page'
        ? 'Page'
        : [entry.date, ...entry.tags].filter(Boolean).join(' · ');
      link.append(meta);

      if (entry.description) {
        const description = document.createElement('span');
        description.textContent = entry.description;
        link.append(description);
      }

      item.append(link);
      fragment.append(item);
    }

    results.replaceChildren(fragment);
    status.textContent = terms.length === 0
      ? `${visible.length} recent ${visible.length === 1 ? 'result' : 'results'}`
      : matches.length === 0
        ? 'No results. Try a different title, tag, or topic.'
        : `${matches.length} ${matches.length === 1 ? 'result' : 'results'}${matches.length > visible.length ? ' — showing the first 8' : ''}`;
  }

  async function loadIndex() {
    if (entries) return entries;
    if (!indexUrl) throw new Error('Search index URL is missing.');

    const response = await fetch(indexUrl, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Search index request failed: ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data) || data.some((entry) =>
      !entry ||
      typeof entry.title !== 'string' ||
      typeof entry.url !== 'string' ||
      typeof entry.description !== 'string' ||
      typeof entry.date !== 'string' ||
      !Array.isArray(entry.tags) ||
      !entry.tags.every((tag) => typeof tag === 'string') ||
      (entry.kind !== 'page' && entry.kind !== 'post')
    )) {
      throw new TypeError('Search index has an invalid format.');
    }

    entries = data.map((entry) => {
      const url = new URL(entry.url, window.location.href);
      if (url.origin !== window.location.origin) {
        throw new TypeError('Search index contains a non-local result.');
      }
      return {
        ...entry,
        url: url.href,
        searchText: [entry.title, entry.description, ...entry.tags].join(' ').toLocaleLowerCase(),
      };
    });
    return entries;
  }

  async function openSearch() {
    if (!dialog.open) dialog.showModal();
    input.value = '';
    results.replaceChildren();
    status.textContent = 'Loading search…';
    input.focus();

    try {
      await loadIndex();
      render(input.value);
    } catch (error) {
      console.error('Unable to load the site search index.', error);
      status.textContent = 'Search could not load. Please try again.';
    }
  }

  trigger.hidden = false;
  trigger.addEventListener('click', () => void openSearch());
  input.addEventListener('input', () => {
    if (entries) render(input.value);
  });
  document.addEventListener('keydown', (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return;
    const target = event.target;
    if (target instanceof Element &&
        target !== input &&
        target.closest('input, textarea, select, [contenteditable="true"]')) return;

    event.preventDefault();
    if (dialog.open) {
      input.focus();
      input.select();
    } else {
      void openSearch();
    }
  });
})();
