# Hawih — React (Vite)

React port of the Hawih creative-agency website (hawih.com.sa). It reproduces the
original static site **1:1** — every Arabic and English page, all images, fonts,
the PDF profile, the GSAP/Lenis/Swiper animations and the WebGL shader background —
wrapped in a real React + React Router single-page app.

## How it works

The original site is a script-heavy ThemeForest template (Rayo: jQuery + GSAP +
ScrollTrigger + Lenis + Swiper + SplitType) plus an esm.sh shader background. Rather
than risk a lossy hand-rewrite, an automated converter turns each page into data the
React runtime renders faithfully:

- `scripts/convert.mjs` — reads every page from `../hawih.com.sa` (AR root + `/en`),
  extracts `<head>` SEO metadata, rewrites asset URLs to absolute `/assets` · `/uc-assets`
  paths, rewrites internal `*.html` links to router paths, captures every `<script>` in
  order, and emits per-page `src/pages/<id>.html` + `<id>.meta.json` + `manifest.json`.
- `src/runtime/Page.jsx` — for the matched route, injects the page markup, sets
  `<html lang/dir>`, applies the head metadata, then runs the page scripts.
- `src/runtime/scripts.js` — loads the heavy vendor bundles once, re-executes the
  page-init scripts on every navigation (in a fresh scope so nothing collides), and
  tears down the previous route's Lenis / ScrollTrigger / Swiper instances first.
- `src/App.jsx` — router built from `manifest.json`, plus a click interceptor so
  internal links navigate via the SPA while assets/externals fall through.

All original assets live in `public/` (`assets/`, `uc-assets/`, `vendor/three.min.js`)
and are served verbatim.

## Commands

```bash
npm install
npm run convert   # regenerate src/pages from ../hawih.com.sa (already run)
npm run dev       # dev server → http://localhost:5173
npm run build     # production build → dist/
npm run preview   # preview the production build → http://localhost:4173
```

## Deploying

`dist/` is a static SPA — host it anywhere and route all unknown paths to
`index.html`. Config is included for **Netlify** (`public/_redirects`) and
**Vercel** (`vercel.json`). For Nginx: `try_files $uri $uri/ /index.html;`.

## Notes

- The shader background loads React + shaders from `esm.sh` at runtime (as in the
  original); it needs internet and degrades to a gradient fallback if unreachable.
- Google Tag Manager was intentionally dropped in the conversion. Re-add your GTM/
  analytics snippet in `index.html` if you want it back.
- To edit content, edit the source pages under `../hawih.com.sa` and re-run
  `npm run convert`, or edit the generated `src/pages/*.html` directly.
```
