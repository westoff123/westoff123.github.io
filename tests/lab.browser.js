// CHROMIUM_PATH=/path/to/chromium node --test tests/lab.browser.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

async function checkPrisoners(page) {
  const picker = page.locator("#prisoner-select");
  const roster = await page.evaluate(() => __COMBAT_LAB__.opponents.map(({ id, label }) => ({ id, label })));
  assert.equal(new Set(roster.map(p => p.id)).size, 10);
  assert.equal(new Set(roster.map(p => p.label)).size, 10);
  assert.deepEqual(await picker.locator("option").evaluateAll(opts => opts.map(o => o.value)), roster.map(p => p.id));

  async function selected({ id, label }, scheme) {
    await page.waitForFunction(text => document.getElementById("foe-name").textContent.includes(text), label);
    assert.equal(await picker.inputValue(), id);
    assert.deepEqual(await page.evaluate(() => [__COMBAT_LAB__.opponent.id, __COMBAT_LAB__.scheme]), [id, scheme]);
  }

  for (const [key, scheme] of [["1", "A"], ["2", "B"], ["3", "C"], ["4", "D"], ["5", "E"]]) {
    const prior = await picker.inputValue();
    await page.keyboard.press(key);
    await selected(roster.find(p => p.id === prior), scheme);
    assert.equal(await page.locator(".scheme-switch button.active").getAttribute("data-scheme"), scheme);
    for (const prisoner of roster) {
      await picker.selectOption(prisoner.id);
      await selected(prisoner, scheme);
    }
  }

  await page.keyboard.press("3");
  await page.click("#prisoner-prev");
  await selected(roster[8], "C");
  await page.click("#prisoner-next");
  await selected(roster[9], "C");
  await page.keyboard.press("[");
  await selected(roster[8], "C");
  await page.keyboard.press("]");
  await selected(roster[9], "C");

  await page.evaluate(() => {
    __COMBAT_LAB__.enemy.hp = 17;
    __COMBAT_LAB__.player.hp = 29;
  });
  await page.keyboard.press("r");
  await selected(roster[9], "C");
  assert.ok(await page.evaluate(() => {
    const { enemy, player } = __COMBAT_LAB__;
    return player.hp === player.hpMax && enemy.hp === enemy.hpMax;
  }));
  await page.click("#btn-dummy");
  await page.waitForFunction(() => !__COMBAT_LAB__.aiEnabled && document.getElementById("foe-name").textContent === "Dummy");
  await page.click("#btn-dummy");
  await selected(roster[9], "C");
  assert.ok(await page.evaluate(() => __COMBAT_LAB__.aiEnabled));
}

async function checkNewControls(page) {
  const action = name => page.waitForFunction(expected => __COMBAT_LAB__.player.action === expected,
    name, { timeout: 3000 });
  const box = await page.locator("#game").boundingBox();
  await page.click("#btn-dummy");
  assert.equal(await page.evaluate(() => __COMBAT_LAB__.aiEnabled), false);
  for (const scheme of ["D", "E"]) {
    await page.click('.scheme-switch button[data-scheme="' + scheme + '"]');
    await page.keyboard.press("r");
    assert.equal(await page.evaluate(() => __COMBAT_LAB__.scheme), scheme);
    await page.mouse.move(box.x + box.width * .6, box.y + box.height * .65);
    await page.mouse.down();
    await action("attack");
    await action("none");
    await page.waitForTimeout(180);
    await page.mouse.up();
    assert.equal(await page.evaluate(() => __COMBAT_LAB__.player.swings.length), 1, "holding should swing once");
    await page.keyboard.press("Space");
    await action("dodge");
    assert.ok(await page.evaluate(() => __COMBAT_LAB__.player.stam === __COMBAT_LAB__.player.stamMax));
  }

  // A second mouse button can change the buttons bitmask without a new pointerdown.
  await page.keyboard.press("4");
  await page.keyboard.press("r");
  await page.mouse.down({ button: "left" });
  await action("attack");
  await page.mouse.down({ button: "right" });
  await action("block");
  await page.mouse.up({ button: "right" });
  await action("none");
  await page.mouse.up({ button: "left" });
  await page.waitForTimeout(180);
  assert.deepEqual(await page.evaluate(() => {
    const { player } = __COMBAT_LAB__;
    return [player.action, player.swings.length];
  }), ["none", 1]);
  await page.click("#btn-dummy");
}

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

  await t.test("all ten prisoners support all five schemes, cycling, reset and dummy mode", () => checkPrisoners(page));
  await t.test("D and E use one swing per click, free dodges and responsive mouse controls", () => checkNewControls(page));
  await t.test("direct links select the two counterattack tests", async () => {
    for (const [link, mode] of [["riposte", "D"], ["openings", "E"]]) {
      await page.goto("https://game.test/gladiator/lab.html#" + link);
      await page.waitForFunction(id => window.__COMBAT_LAB__?.scheme === id, mode, { timeout: 3000 });
      assert.ok(await page.locator("#trial-stats").isVisible());
    }
  });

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
