/**
 * HTML -> React conversion for the Hawih site mirror.
 *
 * For every page (AR at the mirror root, EN under /en) this script:
 *   1. extracts <html> attributes + <head> SEO metadata,
 *   2. captures every <script> in document order (classified for the runtime),
 *   3. rewrites asset URLs to absolute /assets and /uc-assets paths,
 *   4. rewrites internal *.html links to React-Router paths,
 *   5. writes the cleaned <body> markup + a meta.json per page,
 *   6. writes a manifest of all routes.
 *
 * Output lands in src/pages/. The React runtime (src/runtime) consumes it.
 */
import { load } from 'cheerio';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_SITE = path.resolve(ROOT, '..', 'hawih.com.sa');
const OUT_PAGES = path.resolve(ROOT, 'src', 'pages');

fs.rmSync(OUT_PAGES, { recursive: true, force: true });
fs.mkdirSync(OUT_PAGES, { recursive: true });

// ---- discover pages -------------------------------------------------------
function listHtml(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.html'))
    .map((d) => d.name);
}

const arFiles = listHtml(SRC_SITE);
const enDir = path.join(SRC_SITE, 'en');
const enFiles = fs.existsSync(enDir) ? listHtml(enDir) : [];

// route path + id from a source file name and locale
function routeFor(name, locale) {
  const base = name.replace(/\.html$/, '');
  if (locale === 'en') {
    return base === 'index'
      ? { path: '/en', id: 'en-index' }
      : { path: `/en/${base}`, id: `en-${base}` };
  }
  return base === 'index'
    ? { path: '/', id: 'index' }
    : { path: `/${base}`, id: base };
}

// ---- link rewriting -------------------------------------------------------
// Map an internal href that points at a mirrored *.html file to a router path.
function rewriteHtmlLink(href, locale) {
  let h = href.trim();
  // split off hash / query
  let suffix = '';
  const m = h.match(/[?#].*$/);
  if (m) {
    suffix = m[0];
    h = h.slice(0, m.index);
  }
  if (!h.endsWith('.html')) return null; // not a page link
  h = h.replace(/^\.\//, '');

  // en/<page>.html  (AR page linking into the EN mirror)
  let mm = h.match(/^en\/(.+)\.html$/);
  if (mm) {
    const base = mm[1];
    return (base === 'index' ? '/en' : `/en/${base}`) + suffix;
  }
  // ../<page>.html  (EN page linking back to AR root)
  mm = h.match(/^\.\.\/(.+)\.html$/);
  if (mm) {
    const base = mm[1];
    return (base === 'index' ? '/' : `/${base}`) + suffix;
  }
  // bare <page>.html  (same-locale link)
  mm = h.match(/^([\w-]+)\.html$/);
  if (mm) {
    const base = mm[1];
    if (locale === 'en') return (base === 'index' ? '/en' : `/en/${base}`) + suffix;
    return (base === 'index' ? '/' : `/${base}`) + suffix;
  }
  return null;
}

// ---- script classification ------------------------------------------------
function classifyExternalSrc(src) {
  if (/googletagmanager|gtm/.test(src)) return null; // drop analytics
  if (/three(\.min)?\.js/.test(src)) return { kind: 'global', src: '/vendor/three.min.js' };
  if (/libs(\.min)?\.js/.test(src)) return { kind: 'global', src: '/uc-assets/js/libs.min.js' };
  if (/app(\.min)?\.js/.test(src)) return { kind: 'exec', src: '/uc-assets/js/app.min.js' };
  if (/hawih[\w]*\.js/.test(src)) return { kind: 'exec', src: '/assets/js/hawih88ea.js' };
  return null; // anything else unknown -> drop
}

function shouldDropInline(code) {
  if (/googletagmanager|gtm\.start/.test(code)) return true; // analytics
  if (/setAttribute\("data-theme","light"\)/.test(code)) return true; // hardcoded theme init (index.html handles theme)
  if (/en\/index\.html/.test(code) && /documentElement\.dir/.test(code)) return true; // FOUC path-based lang guard (wrong for SPA subpaths)
  return false;
}

// ---- head metadata --------------------------------------------------------
function extractMeta($, locale, routePath) {
  const meta = { locale };
  meta.title = ($('head > title').first().text() || '').trim();
  const grab = (sel, attr = 'content') => {
    const el = $(sel).first();
    return el.length ? (el.attr(attr) || '').trim() : '';
  };
  meta.description = grab('meta[name="description"]');
  meta.keywords = grab('meta[name="keywords"]');
  meta.robots = grab('meta[name="robots"]');
  meta.ogTitle = grab('meta[property="og:title"]');
  meta.ogDescription = grab('meta[property="og:description"]');
  meta.ogImage = grab('meta[property="og:image"]');
  meta.ogType = grab('meta[property="og:type"]');
  meta.twitterCard = grab('meta[name="twitter:card"]');
  meta.canonical = routePath; // canonical = router path
  return meta;
}

// ---- main per-file conversion ---------------------------------------------
function convert(fileAbs, name, locale) {
  const { path: routePath, id } = routeFor(name, locale);
  const html = fs.readFileSync(fileAbs, 'utf8');
  const $ = load(html, { decodeEntities: false });

  // html attributes
  const $html = $('html');
  const htmlAttrs = {
    lang: locale === 'en' ? 'en' : 'ar',
    dir: locale === 'en' ? 'ltr' : 'rtl',
    className: ($html.attr('class') || '').trim(),
  };

  const meta = extractMeta($, locale, routePath);

  // JSON-LD blocks -> head
  const jsonld = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const code = $(el).html() || '';
    if (code.trim()) jsonld.push(code.trim());
    $(el).remove();
  });
  meta.jsonld = jsonld;

  // Page-scoped <style> blocks in <head> (a few landing pages — brand-identity,
  // company-profile, content-writing, logo-design, website-design — ship their
  // own inline stylesheet instead of using the shared template CSS).
  const pageStyles = [];
  $('head style').each((_, el) => {
    const code = $(el).html() || '';
    if (code.trim()) pageStyles.push(code);
    $(el).remove();
  });
  meta.pageStyles = pageStyles;

  // collect remaining scripts in document order, then remove from DOM
  const scripts = [];
  $('script').each((_, el) => {
    const $el = $(el);
    const src = $el.attr('src');
    const type = ($el.attr('type') || '').toLowerCase();
    if (src) {
      const c = classifyExternalSrc(src);
      if (c) scripts.push(c);
    } else {
      const code = $el.html() || '';
      if (!code.trim()) {
        // nothing
      } else if (type === 'module') {
        scripts.push({ kind: 'module', code });
      } else if (!shouldDropInline(code)) {
        scripts.push({ kind: 'inline', code });
      }
    }
    $el.remove();
  });
  meta.scripts = scripts;

  // drop GTM noscript + any noscript referencing analytics
  $('noscript').each((_, el) => {
    if (/googletagmanager/.test($(el).html() || '')) $(el).remove();
  });

  // serialize body inner HTML
  let body = $('body').html() || '';

  // rewrite asset URLs: collapse ../ and bare -> absolute
  body = body.replace(
    /(["'(\s])(?:\.\.\/)*(uc-assets|assets)\//g,
    '$1/$2/'
  );
  // strip cache-busting query strings on local assets (?v=hash)
  body = body.replace(/(\/(?:assets|uc-assets)\/[^"'()\s?]+)\?[^"'()\s]*/g, '$1');
  // vendored three.js references that slipped into markup
  body = body.replace(/(["'])(?:\.\.\/)*cdnjs\.cloudflare\.com\/[^"']*three\.min\.js/g, '$1/vendor/three.min.js');

  // rewrite internal .html links -> router paths
  body = body.replace(/href="([^"]+)"/g, (full, href) => {
    if (/^(https?:|mailto:|tel:|#|javascript:|data:)/i.test(href)) return full;
    const rp = rewriteHtmlLink(href, locale);
    return rp ? `href="${rp}"` : full;
  });

  fs.writeFileSync(path.join(OUT_PAGES, `${id}.html`), body, 'utf8');
  fs.writeFileSync(
    path.join(OUT_PAGES, `${id}.meta.json`),
    JSON.stringify(meta, null, 2),
    'utf8'
  );

  return { path: routePath, id, locale };
}

// ---- run ------------------------------------------------------------------
const manifest = [];
for (const f of arFiles) manifest.push(convert(path.join(SRC_SITE, f), f, 'ar'));
for (const f of enFiles) manifest.push(convert(path.join(enDir, f), f, 'en'));

// sort: home routes first, then alpha — deterministic output
manifest.sort((a, b) => a.path.localeCompare(b.path));

fs.writeFileSync(
  path.join(OUT_PAGES, 'manifest.json'),
  JSON.stringify(manifest, null, 2),
  'utf8'
);

console.log(`Converted ${manifest.length} pages (${arFiles.length} AR + ${enFiles.length} EN).`);
console.log('Routes:', manifest.map((r) => r.path).join(', '));
