# operatefitness-app

PKFIT production site for **operatefitness.app**

## Contents
- `index.html` - homepage (PKFIT LITE/Standard comparison, Operate Fitness coach lane, mechanism, free tool, operator, Axiom lane)
- `coachapp/index.html` - Operate Fitness white-label Coachapp offer page
- `peptides/index.html` - immediately available research-math calculator
- `muscles/` - 3D muscle map. Built output, made in a separate source project; don't edit it here
- `policies/index.html` - purchase, fulfillment, refund, cancellation, privacy, support, and Coachapp terms
- `assets/brand.css` - deployaxiom.com look: tokens + type (Geist, Geist Mono)
- `robots.txt` / `sitemap.xml` - crawl controls for the static routes

The public site is intentionally static. Netlify owns hosting and deployment for this repo. Supabase, Resend, and the separate Coachapp runtime are not dependencies of `operatefitness.app`. Vercel is not referenced by the committed site source.

## Deploy
`netlify.toml` builds the static source into `dist` and publishes `dist`. A push to `main` goes live, so
nothing merges without the owner's approval. Offer prices live in one file, `prices.json`; the build writes
them into the pages.

## Tests
```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -p "*_test.py"
```
CI runs both on Linux and macOS. They check the source files, not the live site.

## Known limits
- The Two Seats form is closed: its function answers 410 to anything sent now.
- The calculator does arithmetic on the numbers typed in. It does not check whether they are safe.

## Licence and security
The text, photos, design and marks are not licensed for reuse. Bundled fonts and 3D files keep their own
licences. Report a security problem privately: see [SECURITY.md](SECURITY.md).
