# Editing this site

Do not invent portfolio content or editorial copy. Use the author’s existing words unless new writing is requested.

Start with the editing map and validation commands in `README.md`. This is a standalone Jekyll site, not an al-folio starter. Use the existing Markdown, YAML, or BibTeX source for a content change; don’t duplicate entries in templates. Keep post permalinks, publication anchors, and asset paths stable. Preserve author-defined poetry and photo layouts. Check both color modes when changing presentation.

Voice snippets (post audio): follow the "Voice snippets" section of `README.md` exactly: cut with `scripts/process_audio.sh`, never denoise, keep the spoken title and drop the mic thump, regenerate the transcript timings with `scripts/sync_transcript.py` after any audio or text change.
