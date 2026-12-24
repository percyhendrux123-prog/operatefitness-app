import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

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

test('the PKFIT name beside the triangle is the locked lettering, unaltered', () => {
  const svg = read('assets/pkfit-lockup.svg');
  const [mark, word] = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(createHash('sha256').update(`${mark}|${word}`).digest('hex'), '351c205cf18cd85efefb9fab2835c5a7adb95a4f74d55ad53deebca708a075fc');
  assert.match(svg, /stroke-width="2\.6"/);
  for (const p of pages) assert.doesNotMatch(read(p), /<img[^>]*favicon\.svg[^>]*>\s*PKFIT/, p);
});

test('/assets is cached for a year, so changed files are referenced by a new address', () => {
  for (const p of pages.slice(0, 5)) {
    const html = read(p);
    assert.doesNotMatch(html, /\/assets\/(brand\.css|favicon\.svg|pkfit-lockup\.svg)"/, p);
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
  for (const s of stops) assert.ok((lum(s) + 0.05) / (lum('#121316') + 0.05) >= 4.5, s);
});

test('every page uses the canon type and carries no retired font, price or pay link', () => {
  const css = read('assets/brand.css');
  assert.match(css, /--display:'Geist Variable'/);
  assert.match(css, /--mono:'Geist Mono'/);
  for (const p of [...pages, 'assets/brand.css']) {
    const s = read(p);
    assert.doesNotMatch(s, /bebas|anton|dm[ -]mono|plex|archivo|fonts\.googleapis/i, p);
    assert.doesNotMatch(s, /\$20\b|buy\.stripe\.com|undefined/, p);
    for (const m of s.matchAll(/["'(](\/assets\/[^"'()?]+)/g)) assert.ok(existsSync(new URL(`..${m[1]}`, import.meta.url)), `${p}: ${m[1]}`);
  }
});

test('the closed Two Seats pages never read as an open intake', () => {
  for (const p of ['two-seats/terms.html', 'two-seats/privacy.html']) assert.match(read(p), /They closed September 14, 2026, and the form is gone\./, p);
  assert.doesNotMatch(read('two-seats/privacy.html'), /The form collects|Do not submit|through this public form/);
  assert.match(read('two-seats/privacy.html'), /within 30 days after the final selection decision or campaign close/);
});

test('coaching and agent lanes go to the fit call', () => {
  const html = read('index.html');
  for (const id of ['agentic-athletics', 'axiom-agent', 'pkfit-coaching']) {
    const card = html.split(`id="${id}"`)[1].split('</article>')[0];
    assert.match(card, /href="https:\/\/calendar\.app\.google\//, id);
  }
});

test('every in-page link has a target', () => {
  for (const p of pages) {
    const html = read(p);
    for (const m of html.matchAll(/href="#([^"]+)"/g)) assert.match(html, new RegExp(`id="${m[1]}"`), `${p} #${m[1]}`);
  }
});
