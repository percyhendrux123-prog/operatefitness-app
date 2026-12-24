import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// What a browser shows: anything commented out, scripted or parked in a template is not on the page.
const shown = (html) => html.replace(/<!--[\s\S]*?(-->|$)/g, '').replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, '');
const find = (html) => html.match(/<section id="what"[\s\S]*?<\/section>/)?.[0].match(/<li[^>]*><b>PKFIT Open Floor<\/b>([\s\S]*?)<\/li>/);

const source = readFileSync(new URL('../system/index.html', import.meta.url), 'utf8');
const html = shown(source);
const item = find(html);

test('SYSTEM lists Open Floor once, in what is in it', () => {
  assert.ok(item);
  assert.equal(html.split('Open Floor').length - 1, 1);
});

test('Open Floor line asks for a spot, gives the size, and says where', () => {
  assert.match(item[1], /ask for a spot: send the word FLOOR to @officialpercyk\./);
  assert.match(item[1], /25 people, then there's a waitlist/);
  assert.match(item[1], /on Instagram/);
  assert.match(item[1], /not coaching/);
  assert.doesNotMatch(item[1], /href|ig\.me/);
});

test('the item is really on the page: commenting it out makes it disappear', () => {
  const line = source.split('\n').find((l) => l.includes('PKFIT Open Floor'));
  assert.ok(!/\bhidden\b|display:\s*none/.test(line));
  assert.ok(!find(shown(source.replace(line, `<!-- ${line} -->`))));
});
