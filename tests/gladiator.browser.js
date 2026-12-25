// Run separately with Playwright and Chromium. No server or player profile needed.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

const url = "https://game.test/gladiator/";
const presets = {
  act1_fresh: ["I", "Dev Fresh"],
  fight5_drusus: ["II", "Dev Peacock", "drusus"],
  act3_foreshadow: ["III", "Dev Gilded"],
  act4_blood_games: ["IV", "Dev Games"],
  act4_rigged_dive: ["IV", "Dev Games"],
  act5_executioner_allies: ["V", "Dev Allies", "executioner"],
  act5_executioner_solo: ["V", "Dev Solo", "executioner"],
  varro_phase1: ["V", "Dev Allies", "firstLegend", 1],
  varro_phase2: ["V", "Dev Allies", "firstLegend", 2],
  ng_plus_ruler: ["I", "Dev Cycle2"],
};

test("Rome Wants Blood with native browser storage", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.stack));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.route("**/*", async route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== "https://game.test") return route.fulfill({ contentType: "text/css", body: "" });
    const file = pathname === "/gladiator/" ? "/gladiator/index.html" : pathname;
    await route.fulfill({ path: path.join(__dirname, "..", file) });
  });
  const click = selector => page.locator(selector).click();
  const dev = action => click('[data-dev="' + action + '"]');
  const ready = () => page.locator("#rwb-dev-badge").waitFor();
  const legend = async points => {
    assert.deepEqual(await page.evaluate(() => [
      RWBDev.getState().meta.legendPoints, __RWB_DEV_HOOKS__.snapshot().meta.points,
      JSON.parse(localStorage.getItem("gs-legend-v2"))?.points ?? 0,
    ]), [points, points, points]);
    assert.match(await page.textContent("#title-legend"), new RegExp("\\b" + points + " Legend to spend"));
  };

  await page.goto(url);
  await page.waitForFunction(() => window.__GS_DEBUG && !document.documentElement.classList.contains("gs-booting"));
  assert.equal(await page.evaluate(() => !!(window.RWBDev || window.__RWB_DEV_HOOKS__)), false);
  await click("#btn-hall");
  await click("#btn-hall-back");
  assert.equal(await page.isVisible("#panel-title"), true);

  // Seed a disposable normal save plus the strings left by the old sandbox.
  const original = await page.evaluate(() => {
    const run = GS_CAREER.createRun({ name: "Normal", hp: 80, gold: 321 });
    GS_STORY.beginCareer(run);
    GS_CAREER.saveRun(run);
    GS_CAREER.save({ ...GS_CAREER.load(), points: 87 });
    localStorage.setItem("__rwbSandboxInstalled", "true");
    localStorage.setItem("__rwbSandboxHandle", "[object Object]");
    sessionStorage.setItem("gs-mute", "1");
    return { ...localStorage };
  });
  await page.goto(url + "?dev=1");
  await ready();
  await page.reload();
  await ready();

  await t.test("reload, clone, reset and smoke check", async () => {
    await legend(0);
    await click("#rwb-dev-badge");
    await click('[data-tab="state"]');
    await dev("clone-real");
    await legend(87);
    await dev("reset-sandbox");
    await legend(0);
    assert.equal(await page.isVisible("#btn-resume-career"), false);
    await dev("smoke-check");
    assert.match(await page.textContent("#rwb-dev-log"), /smoke-check → OK/);
    await click("#rwb-dev-badge");
    assert.deepEqual(errors, []);
  });

  await t.test("Quick Load restores Legend on the title and in the shop", async () => {
    await click("#rwb-dev-badge");
    await click('[data-tab="combat"]');
    await page.fill('[data-stat="legend"]', "13");
    await dev("apply-stats");
    await click("#rwb-dev-badge");
    await legend(13);
    await dev("quick-save");
    await page.evaluate(() => RWBDev.patchState("meta", { legendPoints: 49 }));
    await legend(49);
    await dev("quick-load");
    await legend(13);
    assert.equal(await page.inputValue('[data-stat="legend"]'), "");
    assert.equal(await page.getAttribute('[data-stat="legend"]', "placeholder"), "13");
    await click("#btn-legend");
    assert.match(await page.innerText("#legend-body"), /13 to spend/);
    await click("#btn-legend-back");
    await legend(13);
  });

  await t.test("switch all ten presets via the drawer without resetting", async () => {
    await click("#rwb-dev-badge");
    await click('[data-tab="jump"]');
    assert.deepEqual(await page.evaluate(() => RWBDev.listPresets().map(p => p.id)), Object.keys(presets));
    for (const [id, [act, name, kind, phase]] of Object.entries(presets)) {
      await dev("preset:" + id);
      const state = await page.evaluate(() => RWBDev.getState());
      assert.match(await page.textContent("#rwb-dev-log"), /"ok":true/, id);
      assert.equal(state.campaign.arenaAct, act, id);
      assert.equal(state.prisoner.run.name, name, id);
      assert.equal(state.live.run.name, name, id);
      assert.equal(state.live.enemy?.kind, kind, id);
      if (!kind) assert.equal(state.live.mode, "hub", id);
      if (phase) assert.equal(state.live.enemy.legendPhase, phase, id);
      if (id === "fight5_drusus") assert.equal(state.live.run.wins, 4);
      if (id === "act4_blood_games") assert.equal(state.campaign.bloodGames.announced, true);
      if (id === "act4_rigged_dive") assert.equal(state.live.run.felixPlay.fix, true);
      if (kind === "executioner") {
        assert.equal(state.campaign.rivalOutcomes.sabina.status, id.endsWith("solo") ? "killed" : "spared");
      }
      if (id === "ng_plus_ruler") {
        assert.equal(state.meta.cycleCount, 1);
        assert.equal(state.meta.bookieIdentity, "cassius");
        assert.equal(state.meta.yardIdentity, "rufus");
      }
      assert.deepEqual(errors, []);
    }
    await page.evaluate(() => { RWBDev.spawnChampion("ng-masked-ruler"); __RWB_DEV_HOOKS__.forceVarroPhase2(); });
    await page.waitForFunction(() => __GS_DEBUG.bossHud().name.includes("HELIA CROWN"));
    await click("#rwb-dev-badge");
    await dev("quick-load");
    await legend(13);
    assert.equal(await page.isVisible("#panel-title"), true);
  });

  await t.test("death → Hall → Back or Escape preserves the same death and bank", async () => {
    await click("#btn-start");
    await page.evaluate(() => { RWBDev.instantDefeat(); __GS_DEBUG.revealNow(); });
    const death = await page.innerText("#panel-dead");
    const bank = await page.evaluate(() => GS_CAREER.load());
    assert.equal(bank.hall.length, 1);
    for (const back of [() => click("#btn-hall-back"), () => page.keyboard.press("Escape")]) {
      await click("#btn-dead-hall");
      assert.equal(await page.isVisible("#panel-hall"), true);
      await back();
      assert.equal(await page.isVisible("#panel-dead"), true);
      assert.equal(await page.innerText("#panel-dead"), death);
      assert.deepEqual(await page.evaluate(() => GS_CAREER.load()), bank);
    }
    await click("#btn-dead-title");
    await dev("quick-load");
    await legend(13);
  });

  await t.test("Blood Games choices, taking the Rigged Dive and refusing it", async () => {
    for (const choice of ["spare", "kill"]) {
      await page.evaluate(() => {
        RWBDev.loadPreset("act4_blood_games");
        RWBDev.spawnChampion("sabina");
        RWBDev.instantWin();
        __GS_DEBUG.revealNow();
      });
      await click("#btn-rival-" + choice);
      assert.equal(await page.evaluate(() => GS_STORY.outcomeStatus("sabina")),
        choice === "spare" ? "spared" : "killed");
    }
    for (const win of [false, true]) {
      const flags = await page.evaluate(win => {
        RWBDev.loadPreset("act4_rigged_dive");
        RWBDev.spawnChampion(GS_CAREER.loadRun().felixPlay.fightId);
        if (win) RWBDev.instantWin();
        else RWBDev.instantDefeat();
        __GS_DEBUG.revealNow();
        if (__GS_DEBUG.mode() === "rival-fate") RWBDev.triggerVerdict("mercy");
        return GS_STORY.getState().flags;
      }, win);
      assert.equal(flags["act4-fix-done"], true);
      assert.equal(flags[win ? "fix-refused" : "highbox-mercy"], true);
    }
    assert.deepEqual(errors, []);
  });

  await t.test("direct Varro Phase 2 link, checkpoint and reset during a fight", async () => {
    // Let the old 120 ms startup timer expire before the last boot asset arrives.
    await page.route("**/assets/hero.png", async route => {
      await new Promise(resolve => setTimeout(resolve, 350));
      await route.fallback();
    }, { times: 1 });
    await page.goto(url + "?dev=1&preset=varro_phase2");
    await ready();
    await page.waitForFunction(() => __GS_DEBUG.bossHud().phase === "2");
    await page.evaluate(() => RWBDev.setGodMode(true));
    await page.locator("#boss-name").waitFor({ state: "visible" });
    assert.match(await page.innerText("#boss-name"), /VARRO/);
    assert.equal(await page.evaluate(() => GS_STORY.isOpen()), false);
    assert.equal(await page.evaluate(() => __GS_DEBUG.mode()), "fight");
    await dev("quick-save");
    await page.evaluate(() => { RWBDev.setStats({ legend: 8 }); RWBDev.loadPreset("act1_fresh"); });
    await dev("quick-load");
    await legend(13);
    assert.deepEqual(await page.evaluate(() => [__GS_DEBUG.mode(), GS_STORY.arenaAct(), RWBDev.getState().live.run.name]), ["hub", "V", "Dev Allies"]);
    await page.evaluate(() => { RWBDev.loadPreset("varro_phase1"); RWBDev.instantWin(); RWBDev.resetSandbox(); });
    await legend(0);
    assert.equal(await page.isVisible("#panel-title"), true);
    assert.equal(await page.evaluate(() => RWBDev.listCheckpoints().length), 0);
    assert.deepEqual(errors, []);
  });

  await t.test("Executioner → Varro → reveal → accession", async () => {
    await page.evaluate(() => {
      RWBDev.setGodMode(true);
      RWBDev.loadPreset("act5_executioner_allies");
      RWBDev.instantWin();
    });
    await page.waitForFunction(() => __GS_DEBUG.mode() === "fight" && __GS_DEBUG.enemy()?.legendPhase === 1);
    assert.equal(await page.evaluate(() => GS_STORY.isOpen()), false);
    await page.evaluate(() => RWBDev.instantWin());
    assert.equal(await page.evaluate(() => GS_STORY.isOpen()), true);
    await page.evaluate(() => GS_STORY.close());
    await page.waitForFunction(() => __GS_DEBUG.bossHud().phase === "2");
    await page.evaluate(() => RWBDev.instantWin());
    await page.waitForFunction(() => __GS_DEBUG.mode() === "hub" && GS_STORY.isOpen());
    assert.equal(await page.evaluate(() => GS_STORY.getState().flags["act5-varro-defeated"]), true);
    assert.equal(await page.evaluate(() => GS_STORY.getState().prisonerWins), 2);
  });

  assert.deepEqual(errors, []);
  assert.equal(await page.evaluate(() => sessionStorage.getItem("gs-mute")), "1");
  assert.deepEqual(await page.evaluate(() => {
    const storage = __RWB_DEV_STORAGE__;
    storage.resetSandbox();
    const entries = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = storage.rawKey(i);
      entries[k] = storage.rawGet(k);
    }
    return entries;
  }), original);
});
