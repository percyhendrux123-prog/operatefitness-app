import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const pages = ['index.html', 'system/index.html', 'coachapp/index.html', 'policies/index.html', 'peptides/index.html',
  'two-seats/index.html', 'two-seats/terms.html', 'two-seats/privacy.html', 'two-seats/success.html'];

test('no page or stylesheet carries the retired PKFIT gold', () => {
  for (const p of [...pages, 'assets/brand.css', 'assets/favicon.svg']) {
    assert.doesNotMatch(read(p), /c9a84c|201, ?168, ?76|--gold/i, p);
  }
});

test('the mark is the unseen triangle, unaltered', () => {
  const svg = read('assets/favicon.svg');
  assert.equal((svg.match(/<circle /g) || []).length, 3);
  assert.match(svg, /<polygon points="500,285 720\.8,667\.5 279\.2,667\.5" fill="#121316"\/>/);
});

test('/assets is cached for a year, so changed files are referenced by a new address', () => {
  for (const p of pages.slice(0, 5)) {
    const html = read(p);
    assert.doesNotMatch(html, /\/assets\/(brand\.css|favicon\.svg)"/, p);
    assert.match(html, /assets\/og-pkfit-v2\.png/, p);
  }
  assert.ok(existsSync(new URL('../assets/og-pkfit-v2.png', import.meta.url)));
});

test('dark text on every chrome stop is at least 4.5:1', () => {
  const css = read('assets/brand.css');
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  const stops = css.match(/--chrome:linear-gradient\(([^;]+)\);/)[1].match(/#[0-9a-f]{6}/gi);
  assert.equal(stops.length, 7);
  for (const s of stops) assert.ok((lum(s) + 0.05) / (lum('#080808') + 0.05) >= 4.5, s);
});
