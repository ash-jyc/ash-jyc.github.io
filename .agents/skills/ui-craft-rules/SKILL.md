---
name: ui-craft-rules
description: >-
  Enforce high-craft UI engineering, motion, and UX principles for any web interface you build or polish:
  concentric nested radii, alpha borders, OKLCH palettes and `in oklch` gradients,
  weight-matched icon strokes, edge-masked carousels, blurred icon swaps,
  stepped lighter dark-mode depth surfaces, `100dvh` full-height layouts, and
  `mix-blend-mode: multiply` product imagery.
---

# UI Craft Rules

Apply these ten visual and CSS engineering standards whenever creating, refining, or auditing a web UI. Pair with `modern-web-guidance` for browser-support fallbacks and accessibility checks.

## 1. Nested Rounded Corners (Concentricity)

Inner corners must share a common center with outer containers so borders stay visually parallel.

```css
.outer-card {
  --outer-radius: 16px;
  --pad: 8px;
  border-radius: var(--outer-radius);
  padding: var(--pad);
}

.inner-element {
  /* inner = outer - padding (clamp to >= 2px or 0 for tiny elements) */
  border-radius: calc(var(--outer-radius) - var(--pad));
}
```

## 2. Alpha Borders Instead of Solid Hex

Use translucent borders so edges adapt cleanly to any backdrop tint without harsh cut lines.

```css
/* Light mode */
--border-subtle: rgb(0 0 0 / 0.12);

/* Dark mode */
--border-subtle: oklch(0.93 0.01 80 / 0.12);
--border-strong: oklch(0.93 0.01 80 / 0.20);
```

Ensure interactive input/control borders still preserve adequate non-text contrast against adjacent surfaces.

## 3. Perceptually Uniform OKLCH Palettes

Define color tokens in `oklch(L C H)` instead of HSL so equal lightness (`L`) values genuinely appear equal across hues.

```css
:root {
  --accent-amber: oklch(0.87 0.095 82);
  --accent-sky: oklch(0.85 0.075 215);
  --accent-mint: oklch(0.86 0.08 168);
  --accent-peach: oklch(0.83 0.085 38);
}
```

## 4. Gradients Interpolated `in oklch`

Specify `in oklch` on multi-hue chromatic gradients so midpoints stay vibrant instead of turning muddy grey. Guard older browsers with `@supports` and never use `in oklch` on neutral/transparent fades (which can trigger Chromium powerless-hue pink shifts—use `in oklab` or plain alpha for neutral fades).

```css
:root {
  --in-oklch: ;
}

@supports (background: linear-gradient(in oklch, white, black)) {
  :root {
    --in-oklch: in oklch;
  }
}

.chromatic-gradient {
  background: linear-gradient(90deg var(--in-oklch), var(--accent-sky), var(--accent-amber));
}
```

## 5. Match Icon Stroke Width to Adjacent Text Weight

Thicker labels paired with hairline icons look mismatched; match `strokeWidth` on vector/Lucide icons to adjacent typography:
- Regular body / muted text (`400`): `strokeWidth={1.5}`
- Medium labels / tabs (`500`): `strokeWidth={1.75}`
- Semibold / bold primary buttons (`600–700`): `strokeWidth={2}`

## 6. Carousel Edge Fade Mask

Fade horizontally scrolling carousels at both ends using CSS masks plus inner horizontal padding so edge items read softly without abrupt clipping:

```css
.carousel-fade-x {
  overflow-x: auto;
  padding-inline: 12px;
  -webkit-mask-image: linear-gradient(90deg, transparent, black 15% 85%, transparent);
  mask-image: linear-gradient(90deg, transparent, black 15% 85%, transparent);
}
```

## 7. Blurred Icon Swaps

When two icons toggle in place (play/pause, copy/check, layout switches), crossfade them inside a fixed slot and apply `filter: blur(4px)` on the outgoing state. Respect `prefers-reduced-motion`:

```css
.icon-swap-slot {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.icon-swap-layer {
  transition: opacity 0.22s ease, filter 0.22s ease, transform 0.22s ease;
}

.icon-swap-layer[data-active='false'] {
  position: absolute;
  opacity: 0;
  filter: blur(4px);
  transform: scale(0.86);
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .icon-swap-layer {
    transition: none;
  }
}
```

## 8. Stepped Lighter Surfaces for Dark Mode Depth

Shadows barely register on near-black canvases. Express elevation with progressively lighter dark surfaces plus a subtle top inner highlight:

```css
--bg-base: oklch(0.145 0.014 260);
--surface-1: oklch(0.18 0.014 258 / 0.84);
--surface-2: oklch(0.215 0.015 258 / 0.90);
--surface-3: oklch(0.255 0.016 258 / 0.94);
--highlight-top: inset 0 1px 0 oklch(0.95 0.01 80 / 0.07);
```

## 9. Use `100dvh` for Full-Height Sections

Always pair `100vh` fallback with `100dvh` (`height: 100vh; height: 100dvh;` or `min-height: 100dvh`) so Safari's dynamic address bar does not clip or scroll-trap full-screen layouts.

## 10. Blend White-Background Product Shots

Remove flat white backgrounds on product photography inside tinted or textured layouts with `mix-blend-mode: multiply` inside an isolated stacking context:

```css
.product-shot-wrap {
  isolation: isolate;
}

.product-shot {
  mix-blend-mode: multiply;
}
```

## 11. Motion Principles

- **Squash & stretch:** Let objects compress on impact and stretch in motion to give movement weight.
- **Anticipation wind-up:** Add a small pullback before a larger move so the action is understandable.
- **Staging the focus:** Use composition and timing to direct attention to one thing at a time.
- **Pose to pose:** Define clear start and end states, then let the browser interpolate between them.
- **Follow through:** Let secondary parts settle after the primary movement stops.
- **Slow in & slow out:** Use easing to accelerate and decelerate rather than moving at a constant speed.
- **Moving in arcs:** Prefer curved paths over rigid straight-line movement when motion needs to feel organic.
- **Secondary action:** Add only a small flourish that supports the primary interaction.
- **Snappy timing:** Keep UI animations under 300ms unless the user-facing task needs more time.
- **Exaggerated feedback:** Emphasize important interaction feedback, but keep it clear and accessible.
- **Solid drawing in 3D:** Give flat surfaces depth and volume through deliberate shape, light, and layering.
- **Overall appeal:** Treat every detail as part of the interface's overall care and coherence.

## 12. UX Laws

- **Fitts’s law:** Make frequent targets large and close to where users need them.
- **Bigger hit areas:** Let interactive hit regions extend beyond the visual icon or label.
- **Hick’s law:** Reduce and group choices to make decisions easier.
- **Miller’s law:** Chunk information into groups that are easy to scan and remember.
- **Doherty threshold:** Respond within 400ms so interactions feel immediate.
- **Postel’s law:** Accept varied input where practical, and return clear, consistent output.
- **Jakob’s law:** Follow familiar interaction patterns unless there is a clear benefit to diverging.
- **Frequency of use:** Animate frequent actions less; reserve stronger motion for meaningful moments.

Credits: Raphael Salaja’s userinterface.wiki, Disney’s *The Illusion of Life*, Jon Yablonski’s *Laws of UX*, and Emil Kowalski for frequency of use.
