document.querySelectorAll('a[data-email]').forEach((link) => {
  try { link.href = `mailto:${atob(link.dataset.email)}`; } catch {}
});
