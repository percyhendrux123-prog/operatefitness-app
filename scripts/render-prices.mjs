// Writes the prices from prices.json (the single price constant) into the built page.
// Tokens in index.html look like {{PRICE:combo}}. The build fails on an unknown key or a leftover token.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const prices = JSON.parse(readFileSync(join(root, 'prices.json'), 'utf8'));
const targets = process.argv.slice(2).length ? process.argv.slice(2) : ['dist/index.html'];

for (const rel of targets) {
  const file = join(root, rel);
  const html = readFileSync(file, 'utf8').replace(/\{\{PRICE:([a-z]+)\}\}/g, (_, key) => {
    const value = prices[key];
    if (!Number.isInteger(value)) throw new Error(`prices.json has no whole-dollar price for "${key}"`);
    return String(value);
  });
  if (html.includes('{{PRICE')) throw new Error(`${rel}: unrendered price token`);
  writeFileSync(file, html);
  console.log(`prices rendered into ${rel}`);
}
