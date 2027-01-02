// Run separately with Playwright and Chromium. No server or player profile needed.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

const url = "https://game.test/gladiator/";
const presets = {
  act1_fresh: ["I", null, "prisoner"],
  cage_opening: ["I", null, null, null, "opening"],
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

async function finishOpening(page) {
  await page.evaluate(() => {
    if (window.GS_OPENING && GS_OPENING.isPlaying && GS_OPENING.isPlaying()) GS_OPENING.finishNow();
  });
}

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
  const win = () => page.evaluate(() => { RWBDev.instantWin(); __GS_DEBUG.revealNow(); });
  const claim = () => page.locator("#favors [data-favor]").first().click();
  const mode = value => page.waitForFunction(v => __GS_DEBUG.mode() === v, value);
  const dialogue = () => page.evaluate(() => {
    const overlay = document.getElementById("story-overlay");
    for (let i = 0; i < 30; i++) {
      const next = overlay.querySelector('[data-story="next"]');
      if (!next) break;
      next.click();
    }
    return overlay.querySelector(".story-lines").textContent;
  });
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

  await t.test("Closing the Dev Sandbox restores the badge and skips the drawer when tabbing", async () => {
    const badge="#rwb-dev-badge", drawer="#rwb-dev-drawer";
    const focused=selector=>page.evaluate(s=>document.activeElement.matches(s),selector);
    const tabThroughQuickBar=async()=>{
      await page.focus(badge);
      for (const key of ["god-mode","auto-win","instant-win","instant-defeat","quick-save","quick-load"]) {
        await page.keyboard.press("Tab");
        assert.ok(await focused('#rwb-dev-quickbar [data-dev="'+key+'"]'),key);
      }
      for (let i=0;i<4;i++) {
        await page.keyboard.press("Tab");
        assert.equal(await focused(drawer+" *"),false);
      }
    };
    await tabThroughQuickBar();
    await click(badge);
    await click(".rwb-dev-close");
    assert.ok(await focused(badge));
    assert.equal(await page.getAttribute(badge,"aria-expanded"),"false");
    await tabThroughQuickBar();
    await page.keyboard.press("F9");
    await page.focus('[data-tab="combat"]');
    assert.ok(await focused('[data-tab="combat"]'));
    await page.keyboard.press("F9");
    assert.ok(await focused(badge));
    await page.focus(".rwb-dev-close");
    assert.ok(await focused(badge));
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
    assert.ok(await focused(".rwb-dev-close"));
    await page.keyboard.press("Escape");
    assert.ok(await focused(badge));
    assert.equal(await page.evaluate(()=>__GS_DEBUG.mode()),"title");
  });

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
    assert.equal(await page.inputValue('[data-stat="legend"]'), "13");
    assert.equal(await page.getAttribute('[data-stat="legend"]', "placeholder"), "13");
    await click("#btn-legend");
    assert.match(await page.innerText("#legend-body"), /13 to spend/);
    await click("#btn-legend-back");
    await legend(13);
  });

  await t.test("switch all presets via the drawer without resetting", async () => {
    await click("#rwb-dev-badge");
    await click('[data-tab="jump"]');
    assert.deepEqual(await page.evaluate(() => RWBDev.listPresets().map(p => p.id)), Object.keys(presets));
    for (const [id, [act, name, kind, phase, special]] of Object.entries(presets)) {
      await dev("preset:" + id);
      if (special === "opening") {
        assert.equal(await page.evaluate(() => GS_OPENING.isPlaying()), true, id);
        assert.match(await page.evaluate(() => GS_OPENING.FIGHT1_OBJECTIVE), /Four gates/);
        await finishOpening(page);
        await page.waitForFunction(() =>
          __GS_DEBUG.enemy()?.kind === "prisoner" &&
          (__GS_DEBUG.mode() === "intro" || __GS_DEBUG.mode() === "fight"));
        assert.match(await page.evaluate(() => {
          const sub = document.querySelector("#banner-sub");
          const name = document.querySelector("#fight-name");
          return ((sub && sub.textContent) || "") + " " + ((name && name.textContent) || "");
        }), /Weak Prisoner|Four gates/);
        assert.deepEqual(errors, []);
        continue;
      }
      const state = await page.evaluate(() => RWBDev.getState());
      assert.match(await page.textContent("#rwb-dev-log"), /"ok":true/, id);
      assert.equal(state.campaign.arenaAct, act, id);
      assert.equal(state.prisoner.run?.name ?? null, name, id);
      assert.equal(state.live.run?.name ?? null, name, id);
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
    await finishOpening(page);
    await page.waitForFunction(() => __GS_DEBUG.mode() === "fight" || __GS_DEBUG.mode() === "intro");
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

  await t.test("Act I starts safely, Fight II survives death, page reload and Quick Load", async () => {
    await page.evaluate(() => {
      RWBDev.setGodMode(true);
      RWBDev.setUnlimitedStamina(true);
      RWBDev.setAutoWin(true);
      RWBDev.resetSandbox();
      RWBDev.loadPreset("act1_fresh");
    });
    const overrides = await page.evaluate(() => [RWBDev._flags, __RWB_DEV_HOOKS__.flags]);
    for (const flags of overrides) assert.deepEqual(flags, { godMode:false, unlimitedStamina:false, autoWin:false });
    assert.equal(await page.locator('[data-dev][aria-pressed="true"]').count(),0);
    assert.equal(await page.textContent("#banner-title"),"Weak Prisoner");
    await mode("fight");
    assert.match(await page.innerText("#prompt"), /WASD.*block.*dodge.*left-click/);
    await page.keyboard.press("F9");
    await page.keyboard.press("F9");
    assert.equal(await page.evaluate(()=>document.activeElement.id),"rwb-dev-badge");
    await page.keyboard.down("Space");
    await page.waitForFunction(() => __RWB_DEV_HOOKS__.snapshot().player.stam < 100);
    await page.keyboard.up("Space");
    assert.equal(await page.evaluate(() => __GS_DEBUG.enemy().patternId),null);
    await win();
    await page.waitForFunction(() => __GS_DEBUG.mode() === "fight" && __GS_DEBUG.enemy()?.kind === "brute");
    await dev("quick-save");
    await page.keyboard.down("Space");
    await page.waitForFunction(() => __RWB_DEV_HOOKS__.snapshot().player.stam < 100);
    await page.keyboard.up("Space");
    await page.evaluate(() => { RWBDev.setStats({hp:63,enemyHp:29}); });
    await dev("quick-save");
    const saved = await page.evaluate(() => JSON.parse(RWBDev.exportCheckpoint("quick")).fight);
    assert.equal(saved.fightIndex,1);
    assert.equal(saved.banked,8);
    assert.equal(saved.player.hp,63);
    await click('#rwb-dev-quickbar [data-dev="instant-defeat"]');
    await mode("dead");
    await page.reload();
    await ready();
    const loaded = await page.evaluate(() => {
      document.querySelector('[data-dev="quick-load"]').click();
      return __RWB_DEV_HOOKS__.captureFight();
    });
    assert.equal(loaded.enemy.kind,"brute");
    assert.equal(loaded.enemy.hp,29);
    assert.equal(loaded.player.hp,63);
    assert.equal(loaded.player.stam,saved.player.stam);
    assert.equal(loaded.fightTime,saved.fightTime);
    assert.equal(loaded.prisonerName,saved.prisonerName);
    assert.equal(await page.evaluate(() => GS_CAREER.load().hall.length),0);
    await page.evaluate(() => RWBDev.setStats({legend:13}));
    assert.deepEqual(errors, []);
  });

  await t.test("Aurelius outcomes, seat, payout, stamina and dialogue follow the same save", async () => {
    await page.evaluate(() => {
      RWBDev.loadPreset("act4_blood_games");
      RWBDev.setGodMode(true);
      RWBDev.saveCheckpoint("before");
    });
    for (const [choice, amount] of [["spare",415],["kill",510]]) {
      if (choice === "kill") await page.evaluate(() => RWBDev.loadCheckpoint("before"));
      await click('[data-act="fight"][data-arg="aurelius"]');
      assert.equal(await page.evaluate(() => __RWB_DEV_HOOKS__.snapshot().player.stam),112);
      await win();
      await click("#btn-rival-" + choice);
      await claim();
      await mode("hub");
      assert.equal(await page.evaluate(() => GS_CAREER.loadRun().gold),amount);
      const note = await page.textContent(".hub-note");
      if (choice === "kill") assert.match(note,/Purse \+95.*Kill bounty \+95.*Total \+190/);
      else {
        assert.match(note,/Purse \+95/);
        assert.doesNotMatch(note,/Kill bounty/);
      }
      await page.locator(".story-skip").waitFor();
      if (choice === "spare") {
        const lines = await dialogue();
        assert.match(lines,/He looks up at the High Box/);
        assert.doesNotMatch(lines,/dive|glove to spare you/i);
      }
      await page.evaluate(() => GS_STORY.close());
      await click('.hub-row [data-act="open"][data-arg="rivals"]');
      const rivals = await page.innerText(".hub-sheet");
      assert.match(rivals, choice === "kill" ? /Aurelius · Killed.*Lucius/i : /Aurelius · Spared.*Lucius/i);
      assert.doesNotMatch(rivals,/Meet a duelist/);
      await click('.hub-row [data-arg="smith"]');
      await click('[data-smith="named"]');
      assert.equal(await page.isEnabled('[data-act="weapon"][data-arg="whisper"]'),choice==="spare");
      assert.equal(await page.isEnabled('[data-act="weapon"][data-arg="gilt"]'),choice==="kill");
    }
    assert.deepEqual(errors, []);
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
      if (!win) {
        await page.waitForFunction(() => document.getElementById("blood-odds").textContent === "Blood 0%");
        assert.match(await page.textContent("#mercy-blurb"), /520/);
        assert.equal(await page.evaluate(() => GS_CAREER.loadRun().hp),25);
        await page.evaluate(() => GS_STORY.forceBeat("rival-aurelius-act4-spare"));
        assert.match(await dialogue(), /Chair raised a glove to spare you/);
        await page.evaluate(() => GS_STORY.close());
      }
    }
    assert.deepEqual(errors, []);
  });

  await t.test("an exported fight restores the generated rival from its own campaign", async () => {
    const result = await page.evaluate(() => {
      RWBDev.loadPreset("act4_blood_games");
      const generated = RWBDev.spawnChampion("procedural");
      const saved = RWBDev.exportCheckpoint("visitor");
      RWBDev.loadPreset("act1_fresh");
      const loaded = RWBDev.importCheckpoint("visitor", saved);
      const live = __RWB_DEV_HOOKS__.snapshot();
      return [generated.ok, loaded.ok, loaded.fight, live.run?.currentId === generated.id,
        GS_CAREER.fightById(generated.id)?.kind === live.enemy?.kind];
    });
    assert.deepEqual(result,[true,true,true,true,true]);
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
    await page.locator("#prompt").waitFor({state:"visible"});
    assert.match(await page.textContent("#prompt"), /Phase 2/);
    await page.evaluate(() => RWBDev.setStats({hp:57, enemyHp:173, legend:13}));
    await dev("quick-save");
    await click('#rwb-dev-quickbar [data-dev="instant-defeat"]');
    await page.waitForFunction(() => __GS_DEBUG.mode() !== "fight");
    await dev("quick-load");
    assert.deepEqual(await page.evaluate(() => [__GS_DEBUG.mode(),__GS_DEBUG.player().hp,
      __GS_DEBUG.enemy().legendPhase,__GS_DEBUG.enemy().hp]),["fight",57,2,173]);
    await page.evaluate(() => { RWBDev.setStats({ legend: 8 }); RWBDev.loadPreset("act1_fresh"); });
    await dev("quick-load");
    await legend(13);
    assert.deepEqual(await page.evaluate(() => [__GS_DEBUG.mode(), GS_STORY.arenaAct(), RWBDev.getState().live.run.name,
      __GS_DEBUG.enemy().legendPhase]), ["fight", "V", "Dev Allies", 2]);
    assert.deepEqual(await page.evaluate(() => [__GS_DEBUG.player().hp, __GS_DEBUG.enemy().hp]),[57,173]);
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
      RWBDev.equipWeapon("thread","light");
      RWBDev.instantWin();
    });
    await page.waitForFunction(() => document.getElementById("blood-odds").textContent === "Blood 100%");
    await claim();
    await page.waitForFunction(() => __GS_DEBUG.mode() === "fight" && __GS_DEBUG.enemy()?.legendPhase === 1);
    assert.equal(await page.evaluate(() => GS_STORY.isOpen()), false);
    await page.evaluate(() => RWBDev.instantWin());
    assert.equal(await page.evaluate(() => GS_STORY.isOpen()), true);
    const reveal = await page.evaluate(() => {
      RWBDev.saveCheckpoint("reveal");
      GS_STORY.close();
      const restored = RWBDev.loadCheckpoint("reveal");
      return [restored.ok, restored.fight, GS_STORY.isOpen(), __GS_DEBUG.enemy().legendPhase];
    });
    assert.deepEqual(reveal,[true,true,true,1]);
    assert.deepEqual(await page.evaluate(()=>{
      const profile=__RWB_DEV_HOOKS__.captureFight().player.weaponProfile;
      return [profile.weaponId,profile.refit];
    }),["thread","light"]);
    await page.evaluate(() => GS_STORY.close());
    await page.waitForFunction(() => __GS_DEBUG.bossHud().phase === "2");
    await page.evaluate(() => RWBDev.instantWin());
    await page.waitForFunction(() => __GS_DEBUG.mode() === "hub" && GS_STORY.isOpen());
    assert.equal(await page.evaluate(() => GS_STORY.getState().flags["act5-varro-defeated"]), true);
    assert.equal(await page.evaluate(() => GS_STORY.getState().prisonerWins), 2);
  });

  await t.test("Skip leads to crown choices, judgment, five district endings and New Game Plus", async () => {
    const skip = () => click(".story-skip");
    const choose = () => click('[data-story="choice"][data-idx="0"]');
    await skip();
    assert.equal(await page.locator('[data-story="choice"]').count(),4);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator('[data-story="choice"]').count(),4);
    assert.match(await page.innerText("#career-strip"),/1 title/i);
    assert.doesNotMatch(await page.innerText("#career-strip"),/provincial/i);
    assert.equal(await page.isVisible('.hub-sheet [data-story="crown-finale"]'),true);
    await choose();
    await skip();
    await page.keyboard.press("Escape");
    assert.match(await page.innerText("#story-overlay"),/Felix/i);
    await choose();
    await skip();
    assert.equal(await page.evaluate(() => GS_STORY.getState().felixFate),"pit");
    await page.goto(url + "?dev=1");
    await ready();
    await click("#btn-resume-career");
    assert.equal(await page.evaluate(() => GS_CAREER.loadRun().titles),1);
    for (let left=5;left;left--) {
      const visits = page.locator('[data-story="crown-visit"]');
      assert.equal(await visits.count(),left);
      await visits.first().click();
      await skip();
      await choose();
      await skip();
    }
    await page.setViewportSize({ width: 1080, height: 700 });
    await click('.hub-sheet [data-story="crown-epilogue"]');
    assert.match(await page.innerText("#story-overlay"),/New Game Plus/i);
    assert.equal(await page.locator('[data-story="new-cycle"]').evaluate(btn => {
      const card = btn.closest(".ledger-card");
      return !card.scrollTop && btn.getBoundingClientRect().bottom <= card.getBoundingClientRect().bottom;
    }),true);
    await click('[data-story="new-cycle"]');
    await page.setViewportSize({ width: 1280, height: 900 });
    assert.equal(await page.evaluate(() => GS_OPENING.planFor(GS_STORY.getState())), "ng");
    await finishOpening(page);
    await page.waitForFunction(() => __GS_DEBUG.enemy()?.kind === "prisoner");
    assert.deepEqual(await page.evaluate(() => {
      const s=GS_STORY.getState();
      return [s.cycleCount,s.campaignArchive.length,s.bookieIdentity,s.yardIdentity,
        s.previousCrownName,__GS_DEBUG.enemy()?.kind,GS_CAREER.loadRun()];
    }),[1,1,"cassius","rufus","Dev Allies","prisoner",null]);
    assert.equal(await page.evaluate(()=>GS_STORY.getState().brotherhood.techniques.includes("weapon-thread")),true);
    assert.deepEqual(errors, []);
  });

  await t.test("solo Executioner has no allies and still reaches the second Varro phase", async () => {
    const fight = await page.evaluate(() => {
      RWBDev.loadPreset("act5_executioner_solo");
      RWBDev.setGodMode(true);
      return __RWB_DEV_HOOKS__.captureFight();
    });
    assert.equal(fight.enemy.kind,"executioner");
    assert.equal(fight.enemy.titusIn,undefined);
    assert.equal(fight.enemy.sabinaIn,undefined);
    await win();
    await claim();
    await page.waitForFunction(() => __GS_DEBUG.enemy()?.legendPhase === 1);
    await page.evaluate(() => RWBDev.instantWin());
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => __GS_DEBUG.enemy()?.legendPhase === 2);
    assert.deepEqual(errors, []);
  });

  await t.test("earned career, protected rival and practice modes leave all career data intact", async () => {
    await page.evaluate(() => RWBDev.resetSandbox());
    await click("#btn-start");
    await finishOpening(page);
    for (const kind of ["prisoner","brute","hound","boss"]) {
      await page.waitForFunction(k => __GS_DEBUG.enemy()?.kind === k, kind);
      await win();
    }
    await claim();
    await mode("hub");
    const first = await page.evaluate(() => GS_CAREER.loadRun().favors);
    assert.equal(first.length,1);
    await click('[data-act="fight"][data-arg="sabina"]');
    assert.equal(await page.evaluate(id => __RWB_DEV_HOOKS__.captureFight().player.favor[id],first[0]),true);
    await win();
    await claim();
    await mode("hub");
    assert.equal(await page.evaluate(() => GS_CAREER.loadRun().favors.length),2);
    await page.waitForFunction(() => GS_STORY.isOpen());
    await page.evaluate(() => GS_STORY.close());
    await click('[data-act="open"][data-arg="rivals"]');
    assert.match(await page.innerText(".hub-sheet"), /Sabina · Defeated · Protected/);
    await click('.hub-row [data-arg="smith"]');
    assert.ok(await page.isEnabled('[data-act="weapon"][data-arg="curved"]'));
    await click('[data-act="weapon"][data-arg="curved"]');
    await click('.smith-fit summary');
    await click('[data-act="refit"][data-arg="light"]');
    assert.equal(await page.evaluate(()=>GS_CAREER.loadRun().refits.curved),"light");
    const career = () => page.evaluate(() => ["gs-run-v2","gs-legend-v2","gs-story-v1"].map(k => localStorage.getItem(k)));
    const saved = await career();
    await page.evaluate(() => __RWB_DEV_HOOKS__.title());
    await click("#btn-riot");
    await page.locator("#riot-choices button").first().click();
    await win();
    await mode("codex");
    await click("#btn-riot-back");
    assert.deepEqual(await career(),saved);
    await click("#btn-exhibition");
    await click("#ring-card [data-play]");
    await win();
    await mode("codex");
    await click("#btn-ring-back");
    assert.deepEqual(await career(),saved);
    assert.deepEqual(errors, []);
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

  await t.test("Feedback validates missing answers and submits once to a local stub", async () => {
    await page.goto(url+"feedback.html");
    await page.evaluate(() => {
      window.submissions = [];
      window.fetch = async (requestUrl, options) => {
        submissions.push({
          url: requestUrl,
          headers: options.headers,
          body: JSON.parse(options.body)
        });
        return Response.json({ success: true, message: "ok" });
      };
    });
    await click("#send");
    assert.equal(await page.locator(".check.invalid").count(),13);
    assert.equal(await page.evaluate(() => submissions.length),0);
    await page.evaluate(() => {
      for (const box of document.querySelectorAll(".check.invalid")) box.querySelector("input")?.click();
    });
    await page.fill('[name="favorite"]',"  Shield bash  ");
    await page.fill('[name="frustration"]',"No issues");
    await page.fill('[name="handle"]',"Vera");
    assert.equal(await page.locator(".check.invalid").count(),0);
    await click("#send");
    await page.locator("#confirm").waitFor();
    assert.match(await page.innerText("#confirm-text"),/Thanks, Vera/);
    const submission = await page.evaluate(() => submissions[0]);
    assert.equal(await page.evaluate(() => submissions.length), 1);
    assert.equal(submission.url, "https://api.web3forms.com/submit");
    assert.equal(submission.headers["Content-Type"], "application/json");
    assert.equal(submission.headers.Accept, "application/json");
    assert.equal(submission.body.access_key, "e531b341-774b-4875-8782-b4ed8ea9bdeb");
    assert.equal(submission.body.subject, "Rome Wants Blood Playtest Feedback");
    assert.equal(submission.body.from_name, "Rome Wants Blood Playtest");
    assert.equal(submission.body.botcheck, "");
    assert.equal(submission.body._subject, undefined);
    assert.equal(submission.body._template, undefined);
    assert.equal(submission.body._captcha, undefined);
    assert.equal(submission.body._honey, undefined);
    assert.equal(Object.values(submission.body).includes("Shield bash"), true);
    assert.deepEqual(errors, []);
  });
});
