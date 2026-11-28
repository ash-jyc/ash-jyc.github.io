# Ashley Chen’s website

A personal Jekyll site for research, writing, and news. Ruby 3.4 and Bundler are the only build prerequisites. From the project root:

```sh
bundle install
bundle exec jekyll serve
```

## Editing map

| To change | Edit |
| --- | --- |
| Bio, portrait, caption | `_pages/about.md` |
| Header links and contact links | `_data/navigation.yml` and `_data/contact.yml` |
| A blog post | `_posts/YYYY-MM-DD-slug.md`; set `layout: post`, `title`, `date`, `tags`, and optionally `description` and `image` (a square cover in `assets/img/blog/`; otherwise the default cover is used) |
| A photo essay | Place images in `assets/img/blog/`; see `_includes/food-photos.liquid` for usage |
| A publication | `_bibliography/ref.bib`; use BibTeX `and` between authors. `selected={true}` also lists it on the home page. Exact names in `publication_author_names` in `_config.yml` appear in bold. |
| A dated announcement | Add a Markdown file with a `date` to `_news/` |
| CV | Replace `assets/pdf/Ashley_Chen_cv.pdf` in place |
| Page structure | `_layouts/` wraps pages; `_includes/` renders reusable lists and figures |
| Palette, spacing, reading styles | `_sass/_palette.scss`, `_sass/_editorial.scss`, `_sass/_reading.scss` |

Posts retain `/blog/:year/:title/` URLs. Tags and years generate archive pages automatically. The header’s sun/moon button switches between light and dark. The site follows the system preference until the reader chooses a mode, which the browser remembers. Without JavaScript the site follows the system preference. The type is the system font stack (SF Pro on Apple devices).

## Validation and publishing

```sh
JEKYLL_ENV=production bundle exec jekyll build --strict_front_matter
python3 test/site.py
```

The link check uses only Python’s standard library. The workflow builds and checks pull requests. On main/master pushes it also publishes the checked output to `gh-pages`. Generated `_site/` is not content source.
