// Compares section-level layout (heights + inter-section gaps + total page
// height) between the original static mirror (localhost:4300) and the React
// app (localhost:4181) for every AR route, to catch spacing regressions
// introduced by the conversion (as opposed to spacing that's "wrong" in the
// original template itself, which is out of scope here).
import { chromium } from 'playwright';
import fs from 'node:fs';

const ORIG = 'http://localhost:4300';
const REACT = 'http://localhost:4181';

const manifest = JSON.parse(fs.readFileSync(new URL('../src/pages/manifest.json', import.meta.url)));
const arRoutes = manifest.filter((r) => r.locale === 'ar').map((r) => r.path);

async function measure(page, url) {
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1600);
  return page.evaluate(() => {
    const root = document.querySelector('main') || document.body;
    const sections = [...root.querySelectorAll('.mxd-section')];
    const data = sections.map((s) => {
      const r = s.getBoundingClientRect();
      return {
        cls: (s.className || '').split(' ').slice(0, 4).join(' '),
        top: Math.round(r.top + window.scrollY),
        bottom: Math.round(r.bottom + window.scrollY),
        h: Math.round(r.height),
      };
    });
    const gaps = [];
    for (let i = 1; i < data.length; i++) gaps.push(data[i].top - data[i - 1].bottom);
    return {
      sectionCount: data.length,
      classes: data.map((d) => d.cls),
      heights: data.map((d) => d.h),
      gaps,
      docHeight: Math.round(document.documentElement.scrollHeight),
    };
  });
}

function toReactPath(arPath) {
  return arPath === '/' ? '/' : arPath;
}
function toOrigUrl(arPath) {
  return arPath === '/' ? '/index.html' : `${arPath}.html`;
}

const browser = await chromium.launch();
const results = [];

for (const route of arRoutes) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let orig, react, error;
  try {
    orig = await measure(page, ORIG + toOrigUrl(route));
    react = await measure(page, REACT + toReactPath(route));
  } catch (e) {
    error = String(e).slice(0, 200);
  }
  await page.close();

  if (error) {
    results.push({ route, error });
    console.log(`ERR  ${route} :: ${error}`);
    continue;
  }

  const issues = [];
  if (orig.sectionCount !== react.sectionCount) {
    issues.push(`section count ${orig.sectionCount} -> ${react.sectionCount}`);
  }
  const heightDiff = Math.abs(orig.docHeight - react.docHeight);
  if (heightDiff > 40) {
    issues.push(`doc height ${orig.docHeight} -> ${react.docHeight} (Δ${react.docHeight - orig.docHeight})`);
  }
  const n = Math.min(orig.gaps.length, react.gaps.length);
  for (let i = 0; i < n; i++) {
    const d = react.gaps[i] - orig.gaps[i];
    if (Math.abs(d) > 8) {
      issues.push(`gap[${i}] ${orig.classes[i] || '?'} -> ${orig.classes[i + 1] || '?'}: ${orig.gaps[i]} -> ${react.gaps[i]} (Δ${d})`);
    }
  }
  const hn = Math.min(orig.heights.length, react.heights.length);
  for (let i = 0; i < hn; i++) {
    const d = react.heights[i] - orig.heights[i];
    if (Math.abs(d) > 40) {
      issues.push(`height[${i}] ${orig.classes[i]}: ${orig.heights[i]} -> ${react.heights[i]} (Δ${d})`);
    }
  }

  results.push({ route, issues, orig, react });
  console.log(issues.length ? `DIFF ${route} :: ${issues.join(' | ')}` : `OK   ${route}`);
}

await browser.close();

fs.writeFileSync(
  new URL('../audit-spacing.json', import.meta.url),
  JSON.stringify(results, null, 2)
);

const withIssues = results.filter((r) => r.error || (r.issues && r.issues.length));
console.log(`\n${withIssues.length} / ${results.length} routes have differences. Full report: audit-spacing.json`);
