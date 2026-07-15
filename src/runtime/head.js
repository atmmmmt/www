// Per-route <head> management: title, SEO meta, canonical, JSON-LD.
// Tags we own are tagged with data-hawih-head / data-hawih-jsonld so we can
// update or replace them cleanly on every navigation.

function upsertMeta(attr, key, content) {
  if (!content) {
    const stale = document.head.querySelector(`meta[${attr}="${key}"][data-hawih-head]`);
    if (stale) stale.remove();
    return;
  }
  let el = document.head.querySelector(`meta[${attr}="${key}"][data-hawih-head]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    el.setAttribute('data-hawih-head', '');
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyHead(meta) {
  document.title = meta.title || 'Hawih';

  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'keywords', meta.keywords);
  upsertMeta('name', 'robots', meta.robots);
  upsertMeta('property', 'og:title', meta.ogTitle || meta.title);
  upsertMeta('property', 'og:description', meta.ogDescription || meta.description);
  upsertMeta('property', 'og:image', meta.ogImage);
  upsertMeta('property', 'og:type', meta.ogType);
  upsertMeta('property', 'og:url', location.origin + (meta.canonical || '/'));
  upsertMeta('name', 'twitter:card', meta.twitterCard);

  let link = document.head.querySelector('link[rel="canonical"][data-hawih-head]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    link.setAttribute('data-hawih-head', '');
    document.head.appendChild(link);
  }
  link.href = location.origin + (meta.canonical || '/');

  // refresh JSON-LD blocks
  document.head.querySelectorAll('script[data-hawih-jsonld]').forEach((n) => n.remove());
  (meta.jsonld || []).forEach((code) => {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.setAttribute('data-hawih-jsonld', '');
    s.textContent = code;
    document.head.appendChild(s);
  });

  // refresh page-scoped <style> blocks (landing pages that ship their own CSS)
  document.head.querySelectorAll('style[data-hawih-page-style]').forEach((n) => n.remove());
  (meta.pageStyles || []).forEach((code) => {
    const s = document.createElement('style');
    s.setAttribute('data-hawih-page-style', '');
    s.textContent = code;
    document.head.appendChild(s);
  });
}
