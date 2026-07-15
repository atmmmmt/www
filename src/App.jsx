import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import Page from './runtime/Page';
import manifest from './pages/manifest.json';

const routeSet = new Set(manifest.map((r) => r.path));

// Intercept in-app link clicks so internal *.html-derived links navigate via
// the router, while asset links, external links, hashes and downloads fall
// through to the browser.
function LinkInterceptor() {
  const navigate = useNavigate();
  useEffect(() => {
    function onClick(e) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href) return;
      if (a.target && a.target !== '_self') return;
      if (a.hasAttribute('download')) return;
      if (/^(https?:|mailto:|tel:|javascript:|data:|#)/i.test(href)) return;

      let url;
      try { url = new URL(href, window.location.origin); } catch (_) { return; }
      if (url.origin !== window.location.origin) return;
      if (!routeSet.has(url.pathname)) return; // asset / unknown -> let browser handle

      e.preventDefault();
      navigate(url.pathname + url.search + url.hash);
    }
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [navigate]);
  return null;
}

function NotFound() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '4rem 1rem' }}>
      <h1 style={{ fontSize: '2rem' }}>404</h1>
      <p>الصفحة غير موجودة · Page not found</p>
      <a href="/" style={{ textDecoration: 'underline' }}>العودة للرئيسية · Back home</a>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LinkInterceptor />
      <Routes>
        {manifest.map((r) => (
          <Route key={r.id} path={r.path} element={<Page id={r.id} key={r.id} />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
