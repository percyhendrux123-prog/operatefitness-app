# Product: operatefitness.app

**What it is.** The public front door for PKFIT. Plain pages with no sign-in: they explain the offers and hand people to the right next step.

**Who it's for.** People choosing between running a plan themselves and being coached, and coaches looking at the white-label app.

**The job.** Help someone see which lane fits, what it costs and what it doesn't include, then send them to one place to act.

## The pages

| Page | Job |
|---|---|
| `/` | The five lanes, side by side, with prices |
| `/system/` | PKFIT SYSTEM: the self-serve plan and log |
| `/coachapp/` | Operate Fitness: the app under a coach's own name |
| `/muscles/` | Free 3D muscle map |
| `/peptides/` | Free reconstitution calculator. Math only, not medical advice |
| `/eat/` | An article |
| `/policies/` | Purchase, refund, cancellation, privacy, support |
| `/two-seats/` | A closed 2026 campaign, kept for the record |

## What must stay true

1. **Prices live in `prices.json`.** The build writes them into the home page. Any other page that shows a price must match it.
2. **No payment is taken here.** Coaching starts with a call. SYSTEM checkout is in the app.
3. **Every lane says what it leaves out.** LITE and SYSTEM are not coaching.
4. **Nothing invented.** No made-up results, reviews, counts or deadlines.
5. **Every link lands.** Old addresses people may have saved keep working through `_redirects`.

## Words

Calm, plain, exact. Name what broke, remove the shame, give the next step. No hype, no urgency, no emoji.

## Done means

`.claude/skills/verify` passes and its proof is shown. A push to `main` is a release. This repo is public: nothing private goes in it.
