// Finds a Playwright and a headless Chromium already on this computer. Neither is a dependency of
// this repo. If none is found: npx playwright install chromium-headless-shell
import { createRequire } from "node:module";
import { existsSync, globSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const need = createRequire(import.meta.url), home = homedir();
export async function launch() {
  const libs = [process.env.PLAYWRIGHT_DIR, ...globSync(join(process.cwd(), "node_modules/playwright-core")), ...globSync(join(home, ".npm/_npx/*/node_modules/playwright-core"))].filter((d) => d && existsSync(d));
  const shells = globSync(join(home, "{Library/Caches,.cache}/ms-playwright/chromium_headless_shell-*/*/{chrome-headless-shell,headless_shell}")).reverse();
  for (const lib of libs) {
    const { chromium } = need(lib);
    for (const executablePath of [undefined, ...shells]) {
      try { return await chromium.launch({ executablePath }); } catch { /* the next one */ }
    }
  }
  console.error("No headless browser found. Run: npx playwright install chromium-headless-shell");
  process.exit(2);
}
