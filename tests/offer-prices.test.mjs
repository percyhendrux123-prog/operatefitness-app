import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const prices = JSON.parse(readFileSync(new URL('../prices.json', import.meta.url), 'utf8'));
const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const render = (html) => html.replace(/\{\{PRICE:([a-z]+)\}\}/g, (_, k) => String(prices[k]));

test('every price token in index.html has a whole-dollar value in prices.json', () => {
  const keys = [...source.matchAll(/\{\{PRICE:([a-z]+)\}\}/g)].map((m) => m[1]);
  assert.ok(keys.length > 0);
  for (const k of keys) assert.ok(Number.isInteger(prices[k]), `missing price ${k}`);
});

test('offer ladder carries no Stripe checkout links', () => {
  assert.equal(/buy\.stripe\.com/.test(source), false);
});

test('rendered page shows every ladder price and LITE as free', () => {
  const html = render(source);
  assert.match(html, new RegExp(`\\$${prices.combo}<br><small>PER MONTH`));
  assert.match(html, new RegExp(`\\$${prices.agent}<br><small>PER MONTH`));
  assert.match(html, new RegExp(`\\$${prices.coaching}<br><small>PER MONTH`));
  assert.match(html, new RegExp(`\\$${prices.system}<br><small>ONE TIME`));
  assert.match(html, /FREE<br><small>WITH YOUR EMAIL/);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.ok(ld['@graph'].length > 0);
});
