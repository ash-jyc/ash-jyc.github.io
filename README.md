# Ashley Chen’s website

A personal Jekyll site for research, writing, and news. Ruby 3.4 and Bundler are the only build prerequisites. From the project root:

```sh
bundle install
bundle exec jekyll serve
```

If `bundle install` fails while compiling native gems, a stray `echo` script in Anaconda's `bin` is shadowing the real one; run it with Anaconda off the PATH: `export PATH=$(echo "$PATH" | tr ':' '\n' | grep -v anaconda3 | paste -sd: -)`.

## Editing map

| To change | Edit |
| --- | --- |
| Bio, portrait, caption | `_pages/about.md` |
| Header links and contact links | `_data/navigation.yml` and `_data/contact.yml` |
| A blog post | `_posts/YYYY-MM-DD-slug.md`; set `layout: post`, `title`, `date`, `tags`, and optionally `description` and `image` (a square cover in `assets/img/blog/`; otherwise the default cover is used) |
| Audio for a post | `audio: /assets/audio/<post-slug>.m4a` in the post's front matter; follow [Voice snippets](#voice-snippets) below |
| A photo essay | Place images in `assets/img/blog/`; see `_includes/food-photos.liquid` for usage |
| A publication | `_bibliography/ref.bib`; use BibTeX `and` between authors. `selected={true}` also lists it on the home page. Exact names in `publication_author_names` in `_config.yml` appear in bold. |
| A dated announcement | Add a Markdown file with a `date` to `_news/` |
| CV | Replace `assets/pdf/Ashley_Chen_cv.pdf` in place |
| Page structure | `_layouts/` wraps pages; `_includes/` renders reusable lists and figures |
| Palette, spacing, reading styles | `_sass/_palette.scss`, `_sass/_editorial.scss`, `_sass/_reading.scss` |

Posts retain `/blog/:year/:title/` URLs. Tags and years generate archive pages automatically. The header’s sun/moon button switches between light and dark. The site follows the system preference until the reader chooses a mode, which the browser remembers. Without JavaScript the site follows the system preference. The type is the system font stack (SF Pro on Apple devices).

## Voice snippets

A post can carry a read-aloud recording. The player sits under the post header, and the post text itself becomes a clickable transcript: click a sentence to jump there, and the spoken sentence highlights as it plays. Use this recipe for every snippet so they all sound and behave the same.

1. **Record** yourself reading the post. Retakes are fine: restart the sentence and keep going.
2. **Find the clean takes.** `python3 scripts/transcribe_audio.py recording.m4a` prints a timestamped transcript. A retake is the same phrase on consecutive lines; a long gap inside a sentence is usually a restart too (Whisper often merges false starts into one word, so also check loudness around suspicious gaps).
3. **Cut and clean.** `scripts/process_audio.sh recording.m4a assets/audio/<post-slug>.m4a "start end" "start end" ... "start -"` keeps only the listed pieces (original seconds). Conventions:
   - Keep the spoken title and subtitle as the opening line, and start just after the mic thump at the very start of the file (about the first 0.1 s).
   - Keep the last clean take of every retaken line. Cut false starts and stumbles; don't paraphrase.
   - Leave the processing alone: no denoiser (it made the voice sound underwater), a light presence lift, -16 LUFS loudness, 128 kbps mono AAC, pauses over 1 s shortened to 0.65 s.
4. **Attach it.** Add `audio: /assets/audio/<post-slug>.m4a` to the post's front matter.
5. **Sync the transcript.** Build the site, then `python3 scripts/sync_transcript.py _site/blog/<year>/<slug>/index.html assets/audio/<slug>.m4a assets/audio/<slug>.json`. It writes only character offsets and times beside the audio (never a copy of the text). Re-run it whenever the post text or the audio changes; if the text drifts from the timings, the page quietly drops the transcript behaviour instead of highlighting wrong words.
6. **Check it** in light and dark mode and at phone width: click sentences near the start, middle and end (and list items), and make sure each plays from the right place.

Both scripts need `pip install faster-whisper`; the cutting script needs `ffmpeg`. The player is `assets/js/player.js`, the click-to-jump is `assets/js/transcript.js`, and their styles are the `.listen`/`.player`/`.sent` rules in `_sass/_reading.scss`.

## Validation and publishing

```sh
JEKYLL_ENV=production bundle exec jekyll build --strict_front_matter
python3 test/site.py
```

The link check uses only Python’s standard library. The workflow builds and checks pull requests. On main/master pushes it also publishes the checked output to `gh-pages`. Generated `_site/` is not content source.
