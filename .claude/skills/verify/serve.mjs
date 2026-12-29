// Serves a built folder on this computer only. Anything outside that folder is not served, even
// through a link inside it. leaks() proves it on a throwaway folder. Same file in all three PKFIT repos.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";

const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".mp4": "video/mp4", ".txt": "text/plain", ".xml": "text/xml" };

// The real file behind an address, or null. A folder means its index.html.
export function inside(dir, url) {
  try {
    const home = fs.realpathSync(dir), within = (f) => f === home || f.startsWith(home + path.sep);
    let f = fs.realpathSync(path.resolve(home, "." + decodeURIComponent(url.split(/[?#]/)[0])));
    if (within(f) && fs.statSync(f).isDirectory()) f = fs.realpathSync(path.join(f, "index.html"));
    return within(f) && fs.statSync(f).isFile() ? f : null;
  } catch { return null; } // not there, or not a readable address
}

// app: true answers an unknown address with the front page, as the coach app's host does.
export async function serve(dir, { app = false } = {}) {
  const server = http.createServer((q, r) => {
    const f = q.method === "GET" ? inside(dir, q.url) ?? (app ? inside(dir, "/") : null) : null;
    if (!f) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((go) => server.listen(0, "127.0.0.1", go));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

// Asks a throwaway server for files it must and must not give. Returns what went wrong.
export async function leaks(options) {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), "verify-serve-")), at = (...p) => path.join(top, ...p), wrong = [];
  for (const d of ["dist/sub", "dist-old"]) fs.mkdirSync(at(d), { recursive: true });
  fs.writeFileSync(at("dist/index.html"), "front page"); fs.writeFileSync(at("dist/a.txt"), "a file"); fs.writeFileSync(at("dist-old/private.txt"), "PRIVATE");
  fs.symlinkSync(at("dist-old/private.txt"), at("dist/link.txt")); fs.symlinkSync(at("dist-old"), at("dist/folder")); fs.symlinkSync(at("dist-old/private.txt"), at("dist/sub/index.html"));
  const { server } = await serve(at("dist"), options), get = (p) => new Promise((go, no) => http.get({ host: "127.0.0.1", port: server.address().port, path: p, agent: false }, (r) => { let b = ""; r.on("data", (x) => (b += x)).on("end", () => go(b)); }).on("error", no));
  for (const [p, want] of [["/", "front page"], ["/a.txt?v=1", "a file"]]) { const b = await get(p); if (b !== want) wrong.push(`${p} gave ${b || "nothing"}`); }
  for (const p of ["/../dist-old/private.txt", "/..%2fdist-old%2fprivate.txt", "/link.txt", "/folder/private.txt", "/sub/", "/%zz"]) if ((await get(p)).includes("PRIVATE")) wrong.push(`${p} gave a file from outside`);
  server.close(); fs.rmSync(top, { recursive: true, force: true }); return wrong;
}
