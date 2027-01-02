// CHROMIUM_PATH=/path/to/chromium node --test tests/lab.browser.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

test("Combat lab loads, switches schemes, and ignores career saves", async (t) => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/local/bin/google-chrome",
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.stack || e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });

  await page.route("**/*", async (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== "https://game.test") {
      return route.fulfill({ contentType: "text/css", body: "" });
    }
    const file = pathname.endsWith("/") ? pathname + "index.html" : pathname;
    await route.fulfill({ path: path.join(__dirname, "..", file) });
  });

  await page.addInitScript(() => {
    localStorage.setItem("gs-run-v2", JSON.stringify({ marker: "career-should-stay" }));
    localStorage.setItem("gs-legend-v2", JSON.stringify({ points: 42 }));
    localStorage.setItem("gs-story-v1", JSON.stringify({ keep: true }));
    localStorage.setItem("rwb-riot-v1", JSON.stringify({ daily: "untouched" }));
  });

  await page.goto("https://game.test/gladiator/lab.html");
  await page.waitForFunction(() => window.__COMBAT_LAB__ && window.__COMBAT_LAB__.player);
  await page.waitForTimeout(400);

  assert.equal(errors.length, 0, "console errors:\n" + errors.join("\n"));

  const boot = await page.evaluate(() => ({
    scheme: __COMBAT_LAB__.scheme,
    hasCareer: !!(window.GS_CAREER || window.GS_STORY || window.GS_RIOT),
    playerHp: __COMBAT_LAB__.player.hp,
    enemyHp: __COMBAT_LAB__.enemy.hp,
    hint: document.getElementById("scheme-hint").textContent,
  }));
  assert.equal(boot.scheme, "A");
  assert.equal(boot.hasCareer, false);
  assert.equal(boot.playerHp, 100);
  assert.ok(/posture/i.test(boot.hint));

  await page.evaluate(() => __COMBAT_LAB__.setScheme("B"));
  const b = await page.evaluate(() => ({
    scheme: __COMBAT_LAB__.scheme,
    stam: __COMBAT_LAB__.player.stam,
    hint: document.getElementById("scheme-hint").textContent,
    active: document.querySelector(".scheme-switch button.active")?.dataset.scheme,
  }));
  assert.equal(b.scheme, "B");
  assert.equal(b.active, "B");
  assert.equal(b.stam, 100);
  assert.ok(/stamina|snapp/i.test(b.hint));

  await page.keyboard.press("3");
  const c = await page.evaluate(() => ({
    scheme: __COMBAT_LAB__.scheme,
    hint: document.getElementById("scheme-hint").textContent,
    momentum: __COMBAT_LAB__.player.momentum,
  }));
  assert.equal(c.scheme, "C");
  assert.ok(/momentum|mix/i.test(c.hint));

  await page.keyboard.press("1");
  assert.equal(await page.evaluate(() => __COMBAT_LAB__.scheme), "A");

  // Click attack should start an action without throwing.
  const box = await page.locator("#game").boundingBox();
  await page.mouse.click(box.x + box.width * 0.55, box.y + box.height * 0.6);
  await page.waitForTimeout(80);
  const afterClick = await page.evaluate(() => __COMBAT_LAB__.player.action);
  assert.ok(afterClick === "attack" || afterClick === "none" || afterClick === "dodge" || afterClick === "block");

  await page.evaluate(() => __COMBAT_LAB__.resetFight());
  const reset = await page.evaluate(() => [
    __COMBAT_LAB__.player.hp,
    __COMBAT_LAB__.enemy.hp,
    __COMBAT_LAB__.scheme,
  ]);
  assert.deepEqual(reset, [100, 100, "A"]);

  const saves = await page.evaluate(() => ({
    run: localStorage.getItem("gs-run-v2"),
    legend: localStorage.getItem("gs-legend-v2"),
    story: localStorage.getItem("gs-story-v1"),
    riot: localStorage.getItem("rwb-riot-v1"),
    touched: __COMBAT_LAB__.saveKeysTouched(),
  }));
  assert.match(saves.run, /career-should-stay/);
  assert.match(saves.legend, /42/);
  assert.match(saves.story, /keep/);
  assert.match(saves.riot, /untouched/);
  assert.deepEqual(saves.touched, []);

  assert.equal(errors.length, 0, "late console errors:\n" + errors.join("\n"));
});
