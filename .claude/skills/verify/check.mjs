// node .claude/skills/verify/check.mjs [words in a check's name]
// Builds the site the way Netlify does (the command in netlify.toml), opens every page at phone and
// desktop width and uses it. One line per check, pictures in the folder it prints, exit 1 on any miss.
import { execFileSync } from "node:child_process";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
import { launch } from "./browser.mjs"; import { measure, fine } from "./measure.mjs";

const root = path.resolve(import.meta.dirname, "../../.."), only = process.argv[2] || "", dist = path.join(root, "dist"), pics = fs.mkdtempSync(path.join(os.tmpdir(), "verify-site-"));
fs.rmSync(dist, { recursive: true, force: true });
execFileSync("bash", ["-c", fs.readFileSync(path.join(root, "netlify.toml"), "utf8").match(/^\s*command = "(.+)"$/m)[1]], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
const moved = fs.readFileSync(path.join(root, "_redirects"), "utf8").split("\n").filter((l) => l.startsWith("/")).map((l) => l.split(/\s+/));
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".mp4": "video/mp4", ".txt": "text/plain", ".xml": "text/xml" };
const file = (url) => { let f = path.resolve(dist, "." + decodeURIComponent(url.split(/[?#]/)[0])); if (!f.startsWith(dist)) return null; if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); return fs.existsSync(f) ? f : null; };
const server = http.createServer((q, r) => { const f = q.method === "GET" && file(q.url); if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((go) => server.listen(0, "127.0.0.1", go)); const base = `http://127.0.0.1:${server.address().port}`;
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

await flow("prices come from one place", "/", async ({ p }) => { const c = JSON.parse(fs.readFileSync(path.join(root, "prices.json"), "utf8"));
  for (const [id, k] of [["agentic-athletics", "combo"], ["axiom-agent", "agent"], ["pkfit-coaching", "coaching"], ["pkfit-system", "system"]]) { const x = await p.locator(`#${id} .offer-price`).innerText(); ok(`${id} is $${c[k]}`, x.split("\n")[0].trim() === `$${c[k]}`, x); }
  for (const f of ["system/index.html", "policies/index.html"]) ok(`${f} says the same SYSTEM price`, fs.readFileSync(path.join(dist, f), "utf8").includes(`$${c.system}`)); });
await flow("the peptide calculator", "/peptides/", async ({ p }) => {
  const set = async (id, v) => { await p.locator(id).fill(String(v)); await p.waitForTimeout(60); }, get = (id) => p.locator(id).innerText(); await set("#peptide", 10); await set("#bac", 2); await set("#dose", 500);
  ok("10 mg in 2 mL, 500 mcg: 5000 mcg/mL, 10 units, 0.1 mL", (await get("#out-conc")) === "5000 mcg/mL" && (await get("#out-units")) === "10 u" && (await get("#out-ml")) === "0.1 mL", [await get("#out-conc"), await get("#out-units"), await get("#out-ml")]);
  await set("#bac", 0); const x = await Promise.all(["#out-conc", "#out-units", "#out-ml"].map(get)); ok("no water: no number, not Infinity", !/Infinity|NaN|\d/.test(x.join()), x); });
await flow("questions open", "/", async ({ p }) => { const d = p.locator(".faq details").first(); await d.locator("summary").tap(); ok("the answer shows", await d.locator("p").isVisible()); });

console.log(`${ran - missed} of ${ran} checks passed. ${execFileSync("git", ["rev-parse", "--short=12", "HEAD"], { cwd: root }).toString().trim()}, ${execFileSync("git", ["status", "--porcelain"], { cwd: root }).toString().split("\n").filter(Boolean).length} uncommitted files. Pictures: ${pics}`);
await browser.close(); server.close(); process.exit(missed || !ran ? 1 : 0);
