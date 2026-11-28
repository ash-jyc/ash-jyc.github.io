(() => {
  const box = document.getElementById('pub-search');
  const input = document.getElementById('pub-search-input');
  const empty = document.getElementById('pub-empty');
  const items = [...document.querySelectorAll('.bibliography > li')];
  if (!box || !(input instanceof HTMLInputElement) || !empty || !items.length) return;
  const text = items.map((li) => li.textContent.toLocaleLowerCase());
  box.hidden = false;
  input.addEventListener('input', () => {
    const terms = input.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    items.forEach((li, i) => {
      const match = terms.every((t) => text[i].includes(t));
      li.hidden = !match;
      if (match) shown++;
    });
    empty.hidden = shown > 0;
  });
})();
