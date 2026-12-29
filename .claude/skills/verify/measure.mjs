// Runs in the page: sideways scroll, text past its box, contrast, tap size, fonts, pictures, old gold.
export const measure = () => {
  const lum = (c) => { const v = c.map((x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const rgb = (s) => { const a = (s.match(/[\d.]+/g) || []).map(Number); return { c: a.slice(0, 3), a: a.length > 3 ? a[3] : 1 }; };
  const over = (f, b, a) => f.map((x, i) => x * a + b[i] * (1 - a)), W = document.documentElement.clientWidth;
  const used = new Set(), low = [], small = [], off = [], gold = [], say = (e) => (e.innerText || e.getAttribute("aria-label") || e.tagName).trim().replace(/\s+/g, " ").slice(0, 30);
  for (const e of document.querySelectorAll("body *")) {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || cs.visibility === "hidden" || cs.opacity === "0") continue;
    if ((r.right > W + 1 || r.left < -1) && cs.position !== "absolute") { let q = e, clip = false; while ((q = q.parentElement) && q !== document.body) if (/auto|scroll/.test(getComputedStyle(q).overflowX)) { clip = true; break; } if (!clip) off.push(say(e)); }
    for (const k of ["color", "backgroundColor", "borderTopColor", "backgroundImage", "fill", "stroke"]) if (/201, 168, 76|184, 150, 46/.test(cs[k])) gold.push(say(e));
    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest(":disabled")) {
      used.add(cs.fontFamily.split(",")[0].replace(/["']/g, "").trim());
      let bg = [18, 19, 22], stack = [], chrome = false;
      for (let q = e; q; q = q.parentElement) { const s = getComputedStyle(q); if (/gradient/.test(s.backgroundImage)) { chrome = true; break; } const x = rgb(s.backgroundColor); if (x.a > 0) { stack.push(x); if (x.a === 1) break; } }
      if (chrome) bg = [169, 176, 184]; // the darkest stop of the chrome button
      for (const x of stack.reverse()) bg = over(x.c, bg, x.a);
      const f = rgb(cs.color), a = lum(over(f.c, bg, f.a)), b = lum(bg), cr = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (cr < 4.5) low.push(`${cr.toFixed(2)} ${say(e)}`);
    }
    if (e.matches("a.btn,button,input:not([type=radio]):not([type=checkbox]):not([type=range]),select,.footer-links a,.nav a") && (r.height < 43.5 || (W < 500 && r.width < 40))) small.push(`${Math.round(r.width)}x${Math.round(r.height)} ${say(e)}`);
  }
  const few = (a) => [...new Set(a)].slice(0, 6);
  return { words: document.body.innerText.trim().length, sideways: document.documentElement.scrollWidth - W, off: few(off), low: few(low), small: few(small), gold: few(gold), noFont: [...used].filter((n) => { const f = [...document.fonts].filter((x) => x.family.replace(/["']/g, "") === n); return !f.some((x) => x.status === "loaded"); }), broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src) };
};
export const fine = (m) => m.words > 100 && m.sideways <= 0 && !m.noFont.length && !m.off.length && !m.low.length && !m.small.length && !m.gold.length && !m.broken.length;
