---
name: verify
description: Use before calling any operatefitness.app change done. Builds the site as Netlify does, checks every page, tries to break it, and returns proof.
---

# Verify operatefitness.app

This repo is public, and a push to `main` goes live by itself. Run this before the merge. Nothing is submitted: every request that leaves the computer is blocked.

## 1. Run it

```bash
node .claude/skills/verify/check.mjs             # everything, about a minute
node .claude/skills/verify/check.mjs "pages"     # one part, by words in its name
```

It runs the build command from `netlify.toml`, prints one line per check and exits 1 on any `MISS`. There is nothing to `npm install`. If it says no browser was found, run the install line it prints. The built site is in `dist/`.

## 2. What it covers

- **Every page** at 360, 390 and 1280 px: no sideways scroll, readable contrast, buttons and fields at least 44 px tall, our own fonts and all pictures load, no old gold, no page errors, no leftover price token. Every page in the repo is in the build.
- **Links inside the site**, including `#sections`, and where `_redirects` sends people.
- **Prices** on the four paid lanes of the home page match `prices.json`, and SYSTEM's price on `/system/` and `/policies/`.
- **The peptide calculator** gives the right numbers, and none when there is no water. **Questions** open.

## 3. Then try to break what you changed

- a new page: is it in `sitemap.xml` as well as the `netlify.toml` build command?
- a price: change `prices.json` for the home page, then the ones typed into `/system/`, `/policies/` and `/coachapp/`. Only SYSTEM's is checked there; read the rest yourself
- the calculator: empty, zero, negative and huge numbers
- the page with pictures blocked, and by keyboard only
- `/muscles/` is built elsewhere (see `README.md`); play a lift and turn the body by hand

Look at the pictures. A check can pass on a page that looks wrong.

## 4. What this cannot show

Links to other sites, the Netlify function, live headers, and real iPhone Safari. Say "not checked" unless you did. Also run `node --test`.

## 5. Proof to return

1. The last line of the run: how many passed, the commit, how many files were uncommitted.
2. Each `MISS`, word for word.
3. Pictures of what you changed, before and after, phone and desktop.
4. What you tried to break and what happened.
5. What you did not check.

A new check counts only after you have seen it fail: break the page on purpose, watch for the `MISS`, put the page back.
