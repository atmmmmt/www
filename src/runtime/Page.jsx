import { useEffect, useRef } from 'react';
import { applyHead } from './head';
import { runPageScripts } from './scripts';

// Lazily import every generated page partial and its metadata.
const htmlModules = import.meta.glob('../pages/*.html', { query: '?raw', import: 'default' });
const metaModules = import.meta.glob('../pages/*.meta.json', { import: 'default' });

export default function Page({ id }) {
  const ref = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const htmlKey = `../pages/${id}.html`;
    const metaKey = `../pages/${id}.meta.json`;
    const loadHtml = htmlModules[htmlKey];
    const loadMeta = metaModules[metaKey];
    if (!loadHtml || !loadMeta) {
      console.warn('[hawih] missing page assets for', id);
      return;
    }

    Promise.all([loadHtml(), loadMeta()]).then(([html, meta]) => {
      if (cancelled || !ref.current) return;

      const de = document.documentElement;
      de.lang = meta.locale === 'en' ? 'en' : 'ar';
      de.dir = meta.locale === 'en' ? 'ltr' : 'rtl';
      try { localStorage.setItem('lang', meta.locale); } catch (e) { /* */ }

      applyHead(meta);
      ref.current.innerHTML = html;
      window.scrollTo(0, 0);
      runPageScripts(meta.scripts);
    });

    return () => { cancelled = true; };
  }, [id]);

  return <div ref={ref} className="hawih-page-root" />;
}
