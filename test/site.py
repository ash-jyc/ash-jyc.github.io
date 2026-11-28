"""Check the built site and its public content routes; run after jekyll build."""

import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links = []
        self.ids = set()
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if fields.get("id"):
            self.ids.add(fields["id"])
        for key in ("href", "src"):
            if fields.get(key):
                self.links.append(fields[key])


def check_site(root):
    site = root / "_site"
    pages = {path: Page(path) for path in site.rglob("*.html")}
    for path, page in pages.items():
        origin = "https://ash-jyc.github.io/" + path.relative_to(site).as_posix()
        for link in page.links:
            target = urlsplit(urljoin(origin, link))
            if target.hostname != "ash-jyc.github.io":
                continue
            destination = site / unquote(target.path).lstrip("/")
            if destination.is_dir():
                destination /= "index.html"
            assert destination.is_file(), f"{path}: missing {link}"
            if target.fragment and destination in pages:
                assert unquote(target.fragment) in pages[destination].ids, f"{path}: missing {link}"

    for route in ("index.html", "blog/index.html", "publications/index.html", "news/index.html", "404.html", "feed.xml", "sitemap.xml"):
        assert (site / route).is_file(), route
    search_index = json.loads((site / "search.json").read_text(encoding="utf-8"))
    assert any(item["kind"] == "page" and item["title"] == "Blog" for item in search_index)
    assert any(item["kind"] == "post" and item["url"].endswith("/blog/2026/open-questions/") for item in search_index)
    assert {"search-toggle", "site-search", "site-search-input", "site-search-results"}.issubset(pages[site / "index.html"].ids)
    home_html = (site / "index.html").read_text(encoding="utf-8")
    post_html = (site / "blog/2026/open-questions/index.html").read_text(encoding="utf-8")
    papers_html = (site / "publications/index.html").read_text(encoding="utf-8")
    site_css = (site / "assets/css/site.css").read_text(encoding="utf-8")
    theme_js = (site / "assets/js/theme.js").read_text(encoding="utf-8")
    assert 'data-category="life"' in home_html and 'view-transition-name: post-art-' in home_html
    assert '<a class="post-card-cover" href="/blog/2026/caffe-paradiso/">' in home_html
    assert "placeholder.jpg" not in home_html
    assert 'data-category="research"' in post_html and "view-transition-name: post-art-open-questions" in post_html
    assert '<link rel="expect" href="#post-hero" blocking="render">' in post_html
    assert '<ul class="post-tags" aria-label="Tags">' in post_html and 'post-meta-separator' not in post_html
    assert 'data-no-view-transition' in home_html
    assert "post-meta-chip + .post-meta-chip::before" not in site_css
    assert "::view-transition-image-pair(*)" in site_css and "object-fit: cover;" in site_css
    assert "overflow: clip;" in site_css
    assert "transition.skipTransition?.();" in theme_js
    assert "Blog archive</a>" not in post_html
    assert 'data-venue="preprint"' in papers_html
    for removed in ("books", "plugins", "teaching", "repositories", "projects", "specs", "test"):
        assert not (site / removed).exists(), removed
    cv = Path("assets/pdf/Ashley_Chen_cv.pdf")
    assert (site / cv).read_bytes() == (root / cv).read_bytes(), "CV must remain a PDF, not a generated page"
    blog = pages[site / "blog/index.html"]
    for slug in ("open-questions", "first-5-days", "last-5-seconds-of-summer", "caffe-paradiso"):
        assert f"/blog/2026/{slug}/" in blog.links, slug
    print(f"Checked {len(pages)} HTML pages, internal links, public routes, and CV bytes.")


if __name__ == "__main__":
    check_site(Path(__file__).resolve().parents[1])
