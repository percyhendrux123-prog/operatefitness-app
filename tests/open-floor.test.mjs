import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../system/index.html', import.meta.url), 'utf8');
const list = html.match(/<section id="what"[\s\S]*?<\/section>/)[0];
const item = list.match(/<li[^>]*><b>PKFIT Open Floor<\/b>([\s\S]*?)<\/li>/);

test('SYSTEM lists Open Floor once, in what is in it', () => {
  assert.ok(item);
  assert.equal(html.split('Open Floor').length - 1, 1);
});

test('Open Floor line asks for a spot, gives the size, and says where', () => {
  assert.match(item[1], /ask for a spot/);
  assert.match(item[1], /25 people, then there's a waitlist/);
  assert.match(item[1], /on Instagram/);
  assert.match(item[1], /not coaching/);
  assert.doesNotMatch(item[1], /href|ig\.me/);
});
