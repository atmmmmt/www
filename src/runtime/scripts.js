// Runtime for the original template's scripts inside a React SPA.
//
// The Rayo template (jQuery + GSAP/ScrollTrigger + Lenis + Swiper + SplitType)
// initialises on load and was never meant to re-run on client-side navigation.
// To keep 100% fidelity we:
//   - load the heavy vendor bundles (three.js, libs.min.js) ONCE as global <script>s,
//   - re-execute the page-init scripts (app.min.js, hawih.js, inline) on every route
//     inside a fresh function scope (so top-level `const`s don't collide),
//   - re-create inline module scripts (the esm.sh shader) per route,
//   - tear down the previous route's Lenis / ScrollTrigger / Swiper instances first,
//   - and finally replay DOMContentLoaded / load so handlers bound to them fire.

const globalLoaded = new Set();
const execTextCache = new Map();
let firstRunDone = false;

function loadGlobalScript(src) {
  if (globalLoaded.has(src)) return Promise.resolve();
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = () => {
      globalLoaded.add(src);
      resolve();
    };
    s.onerror = () => {
      console.warn('[hawih] failed to load', src);
      resolve();
    };
    document.head.appendChild(s);
  });
}

function runInFunctionScope(code) {
  try {
    // Function scope keeps the template's top-level const/let from colliding
    // across re-executions; globals (jQuery, gsap, Swiper…) stay reachable.
    // eslint-disable-next-line no-new-func
    new Function(code).call(window);
  } catch (e) {
    console.warn('[hawih] script execution error:', e);
  }
}

async function execExternal(src) {
  let text = execTextCache.get(src);
  if (text == null) {
    text = await fetch(src).then((r) => r.text()).catch(() => '');
    execTextCache.set(src, text);
  }
  if (text) runInFunctionScope(text);
}

function runModule(code) {
  const s = document.createElement('script');
  s.type = 'module';
  s.setAttribute('data-hawih-module', '');
  s.textContent = code;
  document.body.appendChild(s);
}

// Wrap Lenis / Swiper constructors so we can track and destroy instances.
function installTrackers() {
  if (window.Lenis && !window.Lenis.__hawihTracked) {
    const O = window.Lenis;
    function W(...args) {
      const inst = new O(...args);
      (window.__hawihLenis = window.__hawihLenis || []).push(inst);
      return inst;
    }
    W.prototype = O.prototype;
    Object.setPrototypeOf(W, O);
    W.__hawihTracked = true;
    window.Lenis = W;
  }
  if (window.Swiper && !window.Swiper.__hawihTracked) {
    const O = window.Swiper;
    function W(...args) {
      const inst = new O(...args);
      (window.__hawihSwipers = window.__hawihSwipers || []).push(inst);
      return inst;
    }
    W.prototype = O.prototype;
    Object.setPrototypeOf(W, O);
    W.__hawihTracked = true;
    window.Swiper = W;
  }
}

function teardown() {
  try {
    const ST = window.ScrollTrigger;
    if (ST && ST.getAll) ST.getAll().forEach((t) => t.kill());
  } catch (e) { /* noop */ }
  try {
    if (window.gsap && window.gsap.globalTimeline) window.gsap.globalTimeline.clear();
  } catch (e) { /* noop */ }
  try {
    (window.__hawihLenis || []).forEach((l) => { try { l.destroy && l.destroy(); } catch (_) { /* */ } });
    window.__hawihLenis = [];
  } catch (e) { /* noop */ }
  try {
    (window.__hawihSwipers || []).forEach((s) => { try { s.destroy && s.destroy(true, true); } catch (_) { /* */ } });
    window.__hawihSwipers = [];
  } catch (e) { /* noop */ }
  // stray inline module scripts from previous route
  try {
    document.querySelectorAll('script[data-hawih-module]').forEach((n) => n.remove());
  } catch (e) { /* noop */ }
}

export async function runPageScripts(scripts) {
  teardown();
  for (const sc of scripts || []) {
    if (sc.kind === 'global') {
      await loadGlobalScript(sc.src);
      installTrackers();
    } else if (sc.kind === 'exec') {
      installTrackers();
      await execExternal(sc.src);
    } else if (sc.kind === 'inline') {
      installTrackers();
      runInFunctionScope(sc.code);
    } else if (sc.kind === 'module') {
      runModule(sc.code);
    }
  }

  // Replay lifecycle events for handlers that registered on them.
  try { document.dispatchEvent(new Event('DOMContentLoaded')); } catch (e) { /* */ }
  try { window.dispatchEvent(new Event('load')); } catch (e) { /* */ }
  try {
    if (window.ScrollTrigger && window.ScrollTrigger.refresh) window.ScrollTrigger.refresh();
  } catch (e) { /* */ }

  // After the very first render, suppress the full-screen preloader on
  // subsequent SPA navigations (it would otherwise flash on every route).
  const isFirst = !firstRunDone;
  if (isFirst) {
    firstRunDone = true;
  } else {
    document.documentElement.classList.add('hawih-nav');
  }

  // Safety reveal: the template fades in `.loading__fade` / `.loading__item`
  // from its `imagesLoaded('done')` callback, which does not fire reliably on
  // this build (the original site shipped a similar loader safety hack). If
  // those elements are still at opacity:0, reveal them so the header/logo/hero
  // never stay invisible. On first load we wait for the preloader to play; on
  // SPA navigations (no loader) we reveal almost immediately.
  scheduleRevealSafety(isFirst ? 2600 : 120);
}

let revealTimer = null;
function scheduleRevealSafety(delay) {
  clearTimeout(revealTimer);
  revealTimer = setTimeout(() => {
    const items = document.querySelectorAll('.loading__fade, .loading__item');
    items.forEach((el) => {
      const stillHidden = el.style.opacity === '0' || getComputedStyle(el).opacity === '0';
      if (!stillHidden) return;
      if (window.gsap) {
        window.gsap.to(el, { opacity: 1, y: 0, duration: 0.5, clearProps: 'opacity,transform' });
      } else {
        el.style.opacity = '1';
        el.style.transform = 'none';
      }
    });
  }, delay);
}
