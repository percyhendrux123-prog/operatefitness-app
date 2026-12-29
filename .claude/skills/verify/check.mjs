// node .claude/skills/verify/check.mjs [words in a check's name]
// Builds the site the way Netlify does (the command in netlify.toml), opens every page at phone and
// desktop width and uses it. One line per check, pictures in the folder it prints, exit 1 on any miss.
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os";
import { launch } from "./browser.mjs"; import { inside, serve, leaks } from "./serve.mjs"; import { measure, fine } from "./measure.mjs";

const root = path.resolve(import.meta.dirname, "../../.."), only = process.argv[2] || "", dist = path.join(root, "dist"), pics = fs.mkdtempSync(path.join(os.tmpdir(), "verify-site-"));
fs.rmSync(dist, { recursive: true, force: true });
execFileSync("bash", ["-c", fs.readFileSync(path.join(root, "netlify.toml"), "utf8").match(/^\s*command = "(.+)"$/m)[1]], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
const moved = fs.readFileSync(path.join(root, "_redirects"), "utf8").split("\n").filter((l) => l.startsWith("/")).map((l) => l.split(/\s+/));
const { server, base } = await serve(dist), file = (url) => inside(dist, url);
const browser = await launch(); let missed = 0, ran = 0;
const ok = (name, yes, got) => { ran++; if (!yes) missed++; console.log(yes ? "ok  " : "MISS", name, yes ? "" : JSON.stringify(got ?? "").slice(0, 500)); };

async function open(url, width) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 900 }, isMobile: width < 500, hasTouch: width < 500, serviceWorkers: "block", reducedMotion: "reduce" }), errors = [], sent = [];
  await ctx.routeWebSocket(/.*/, () => {});
  await ctx.route("**/*", (route) => { const q = route.request(); if (q.method() !== "GET") sent.push(q.url()); return new URL(q.url()).origin === base ? route.continue() : route.abort(); });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message)); p.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url().replace(base, "")}`); });
  await p.goto(base + url, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); return { p, ctx, errors, sent };
}
async function flow(name, url, run) { if (!name.includes(only)) return; console.log("#", name); const t = await open(url, 390); try { await run(t); ok("no page errors, nothing sent", !t.errors.length && !t.sent.length, [t.errors, t.sent]); } catch (e) { ok("ran to the end", false, e.message); } await t.p.screenshot({ path: path.join(pics, name.replace(/\W+/g, "-") + ".png") }); await t.ctx.close(); }

if ("server".includes(only)) { console.log("# server"); const wrong = await leaks(); ok("the test server gives nothing from outside the build", !wrong.length, wrong); }

// Where this site may send people away to. Netlify reads both files, so both are held to the list.
// It uses the first rule that fits an address, so in each file that has to be the listed one.
const AWAY = ["/system/start https://console.operatefitness.app/system/start 301", "/system/welcome https://console.operatefitness.app/system/welcome 301"];
if ("redirects".includes(only)) { console.log("# redirects"); const read = (f) => fs.readFileSync(path.join(root, f), "utf8"), leaves = (to) => !/^\/(?!\/)/.test(to);
  const fits = (from, at) => new RegExp(`^${from.replace(/^https?:\/\/[^/]+/, "").replace(/\/$/, "").split("/").map((s) => s === "*" ? ".*" : s[0] === ":" ? "[^/]+" : s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("/")}/?$`, "i").test(at);
  const rules = { "_redirects": read("_redirects").split("\n").map((l) => l.trim()).filter((l) => l && l[0] !== "#").map((l) => l.split(/\s+/)), "netlify.toml": read("netlify.toml").split("[[redirects]]").slice(1).map((b) => ["from", "to", "status"].map((k) => b.match(new RegExp(`^\\s*${k}\\s*=\\s*["']?([^"'\\s]+)`, "m"))?.[1] ?? "")) };
  for (const [f, list] of Object.entries(rules)) { const away = list.filter((r) => r.slice(1).some((x, i) => i === 0 ? leaves(x) : /^https?:|^\/\//.test(x))).map((r) => r.join(" ").replace(/!$/, "")).sort(); ok(`${f} sends people away only to the listed addresses`, away.join() === AWAY.join(), away);
    for (const want of AWAY) { const at = want.split(" ")[0], first = list.find((r) => fits(r[0], at))?.join(" ").replace(/!$/, ""); ok(`${f}: the first rule that fits ${at} is the listed one`, first === want, first); } } }

const pages = fs.globSync("**/*.html", { cwd: dist }).map((f) => "/" + f.replace(/index\.html$/, "")).sort();
if ("pages".includes(only)) { console.log("# pages"); const links = new Map();
  for (const url of pages) for (const width of [390, 360, 1280]) { const t = await open(url, width), m = await t.p.evaluate(measure), html = await t.p.content();
    if (width !== 360) await t.p.screenshot({ path: path.join(pics, `page${url.replace(/\W+/g, "-")}${width}.png`), fullPage: true });
    ok(`${url} ${width}`, fine(m) && !t.errors.length && !t.sent.length && !html.includes("{{PRICE"), { ...m, errors: t.errors, sent: t.sent });
    for (const h of await t.p.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.href))) if (h.startsWith(base)) links.set(h.slice(base.length), url); await t.ctx.close(); }
  const lands = (h, hop = 0) => { const [where, id] = h.split("#"), to = moved.find((m) => m[0] === where.replace(/(.)\/$/, "$1"))?.[1]; if (to) return hop < 5 && (/^https:/.test(to) || lands(to, hop + 1)); const f = file(where); return !!f && (!id || new RegExp(`id="${id}"`).test(fs.readFileSync(f, "utf8"))); };
  const dead = [...links].filter(([h]) => !lands(h)), lost = moved.filter((m) => !/^https:/.test(m[1]) && !lands(m[1]));
  ok(`${links.size} links inside the site lead somewhere`, links.size > 5 && !dead.length, dead); ok(`${moved.length} redirects lead somewhere`, !lost.length, lost);
  const src = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "*.html"], { cwd: root }).toString().split("\n").filter((f) => f && !/^(docs|release-packets)\//.test(f)), left = src.filter((f) => !fs.existsSync(path.join(dist, f))); ok(`all ${src.length} pages in the repo are in the build`, !left.length, left); }

// Prices as a visitor reads them: the amount and how often, from words that show on the page.
const c = JSON.parse(fs.readFileSync(path.join(root, "prices.json"), "utf8")), often = { combo: "per month", agent: "per month", coaching: "per month", system: "one time" };
const shown = (p, css) => p.locator(css).evaluateAll((a) => a.filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => e.innerText.replace(/\s+/g, " ").trim().toLowerCase()));
await flow("prices come from one place", "/", async ({ p }) => {
  for (const [id, k] of [["agentic-athletics", "combo"], ["axiom-agent", "agent"], ["pkfit-coaching", "coaching"], ["pkfit-system", "system"]]) { const x = await shown(p, `#${id} .offer-price`); ok(`${id} is $${c[k]} ${often[k]}`, x.join("|") === `$${c[k]} ${often[k]}`, x); } });
await flow("prices on /system/", "/system/", async ({ p }) => {
  const big = await shown(p, ".sys-price"), x = (await shown(p, "body")).join(), all = x.match(/\$\s*\d[\d,.]*/g) ?? [], right = x.match(new RegExp(`\\$${c.system}(?: ·)? (?:one time|once)\\b(?! (?:(?:a|per|every|each)\\b|(?:bi-?)?(?:dai|week|month|quarter|year|annual)))`, "g")) ?? [];
  ok(`the main price is $${c.system} one time`, big.length === 1 && big[0].startsWith(`$${c.system} one time `), big); ok("every other price there says the same", all.length > 1 && all.length === right.length, { all, right });
  const again = x.match(/.{0,30}(?:(?<!\bno )(?:month|annual|yearly)|(?:per |\/ ?)(?:mo|wk|week|yr|year)\b).{0,20}/g) ?? []; ok("nothing on the page says it is charged again", !again.length, again); });
await flow("prices on /policies/", "/policies/", async ({ p }) => {
  const heads = await shown(p, "#offers h3"), offers = (await shown(p, "#offers")).join(), apart = (await shown(p, "#coachapp")).join().match(/personal coaching[^.$]*\$\S+/g) ?? [];
  for (const [name, k] of [["PKFIT SYSTEM", "system"], ["PKFIT Coaching", "coaching"], ["Axiom Agent", "agent"], ["Deploy Axiom | Agentic Athletics", "combo"]]) ok(`${name} is $${c[k]} ${often[k]}`, heads.filter((h) => h.startsWith(name.toLowerCase() + ":")).join("|") === `${name}: $${c[k]} ${often[k]}`.toLowerCase(), heads);
  ok("no other price among the offers", (offers.match(/\$/g) ?? []).length === 4, offers.match(/\$\S+/g)); ok(`personal coaching is $${c.coaching}/month in the Coachapp terms too`, apart.length === 1 && apart[0].endsWith(` $${c.coaching}/month`), apart); });
await flow("the peptide calculator", "/peptides/", async ({ p }) => {
  const set = async (id, v) => { await p.locator(id).fill(String(v)); await p.waitForTimeout(60); }, get = (id) => p.locator(id).innerText(); await set("#peptide", 10); await set("#bac", 2); await set("#dose", 500);
  ok("10 mg in 2 mL, 500 mcg: 5000 mcg/mL, 10 units, 0.1 mL", (await get("#out-conc")) === "5000 mcg/mL" && (await get("#out-units")) === "10 u" && (await get("#out-ml")) === "0.1 mL", [await get("#out-conc"), await get("#out-units"), await get("#out-ml")]);
  await set("#bac", 0); const x = await Promise.all(["#out-conc", "#out-units", "#out-ml"].map(get)); ok("no water: no number, not Infinity", !/Infinity|NaN|\d/.test(x.join()), x); });
await flow("questions open", "/", async ({ p }) => { const d = p.locator(".faq details").first(); await d.locator("summary").tap(); ok("the answer shows", await d.locator("p").isVisible()); });

console.log(`${ran - missed} of ${ran} checks passed. ${execFileSync("git", ["rev-parse", "--short=12", "HEAD"], { cwd: root }).toString().trim()}, ${execFileSync("git", ["status", "--porcelain"], { cwd: root }).toString().split("\n").filter(Boolean).length} uncommitted files. Pictures: ${pics}`);
await browser.close(); server.close(); process.exit(missed || !ran ? 1 : 0);
