import { expect, test, type Page } from "@playwright/test";

// Screenshot comparisons (plan §11.4). Every shot uses ?still=<tick>, which draws one
// deterministic frame. Baselines are generated on GitHub's runners by the update-screenshots
// workflow, so these run only when VISUAL=1 (CI).
//
// The gate is near-exact, sized by measurement. On CI, where this spec runs, it is zero: two
// update-screenshots runs of one build produced byte-identical PNGs for all 21 shots in all three
// browsers. A real change is far bigger — the areas 2-4 nerf moved 10,594 pixels on the 4-5 phone
// shot and 126 on the 3-4 ultrawide shot, while the levels it did not touch moved 0. The old 1%
// ratio at Playwright's default 0.2 threshold passed that nerf as a green run.
// 16 pixels keeps 8x of margin under the smallest change. A local VISUAL=1 run against CI-made
// baselines is a different machine and differs by up to ~100 pixels; that is noise, not a
// regression, and is why the gate's numbers are CI's. `threshold` still ignores sub-0.1 fuzz.
const PIXELS = { threshold: 0.1, maxDiffPixels: 16 };

const SAVE = {
  version: 1,
  unlockedUnits: ["cricket", "possum", "squirrel"],
  upgrades: { "cricket.hp": 1 },
  acorns: 23,
  levels: { "1-1": { moons: 3, cleared: true }, "1-2": { moons: 2, cleared: true } },
  settings: {},
};

async function shot(page: Page, url: string, name: string, size: { width: number; height: number }) {
  await page.setViewportSize(size);
  await page.goto(url);
  await page.waitForSelector("html[data-still=ready]");
  // A frame drawn during boot freezes the attract level's vector fallbacks instead of the level
  // asked for, and the pixels then differ everywhere. Check what was actually drawn first.
  const q = new URL(url, "http://x").searchParams;
  if (q.get("replay") === "reference") {
    expect(await page.evaluate("window.__jc.level")).toBe(q.get("level"));
  }
  expect(await page.evaluate("window.__jc.painted")).toBe(true);
  await expect(page).toHaveScreenshot(`${name}.png`, PIXELS);
}

const DESKTOP = { width: 1280, height: 720 };

test("title", async ({ page }) => shot(page, "/?still=400", "title", DESKTOP));

test("level, desktop", async ({ page }) =>
  shot(page, "/?level=1-3&replay=reference&still=1200", "level-1-3-desktop", DESKTOP));

test("level, phone", async ({ page }) =>
  shot(page, "/?level=4-5&replay=reference&still=2400", "level-4-5-phone", { width: 667, height: 375 }));

test("level, ultrawide", async ({ page }) =>
  shot(page, "/?level=3-4&replay=reference&still=1800", "level-3-4-ultrawide", { width: 2560, height: 1080 }));

test("story card, phone", async ({ page }) =>
  shot(page, "/?level=2-1&still=0", "story-backyards-phone", { width: 667, height: 375 }));

test("map and shop", async ({ page }) => {
  await page.addInitScript((save) => localStorage.setItem("jimothy-crickets.save", JSON.stringify(save)), SAVE);
  await page.setViewportSize(DESKTOP);
  await page.goto("/?still=400");
  await page.waitForSelector("html[data-still=ready]");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page).toHaveScreenshot("map.png", PIXELS);
  await page.getByRole("button", { name: "Shop" }).click();
  await expect(page).toHaveScreenshot("shop.png", PIXELS);
});
