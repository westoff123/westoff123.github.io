// CHROMIUM_PATH=/path/to/chromium node --test tests/riot.browser.js
const {test} = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const {chromium} = require("playwright");

test("Daily Riot Run and unranked builds",async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1080,height:700}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.stack));
  page.setDefaultTimeout(6000);
  const site="https://game.test/gladiator/";
  await page.route("**/*",route=>{
    const u=new URL(route.request().url());
    if (u.origin!=="https://game.test") return route.fulfill({contentType:"text/css",body:""});
    return route.fulfill({path:path.join(__dirname,"..",u.pathname,u.pathname.endsWith("/")?"index.html":"")});
  });
  // Use the Nox opening card from the reported daily run, independent of UTC today.
  await page.clock.setFixedTime(new Date("2026-12-26T12:00:00Z"));
  await page.addInitScript(()=>{
    sessionStorage.setItem("gs-mute","1");
    const raf=window.requestAnimationFrame.bind(window);
    let frame,now;
    window.requestAnimationFrame=fn=>fn.name==="frame" ? (frame=fn,0) : raf(fn);
    window.steps=n=>{
      now ??= performance.now();
      for (let i=0;i<n;i++) frame(now+=1000/60);
    };
  });
  await page.goto(site+"?dev=1",{timeout:45000});
  await page.waitForFunction(()=>window.RWBDev,null,{timeout:45000});
  await page.evaluate(()=>{
    RWBDev.loadPreset("act4_blood_games");
    const h=__RWB_DEV_HOOKS__;
    h.patchRun({weapon:"gladius",favors:["pulse"],gold:401});
    h.title();
    localStorage.setItem("rwb-riot-v1",JSON.stringify({today:5,best:6,day:GS_RIOT.daily().day}));
    window.snap=()=>h.captureFight();
    window.win=()=>{
      RWBDev.instantWin();
      __GS_DEBUG.revealNow();
      document.getElementById("btn-continue").click();
      steps(1);
    };
    window.lose=blood=>{
      const random=Math.random;
      try {
        Math.random=()=>blood ? .001 : .999;
        RWBDev.instantDefeat();
      } finally { Math.random=random; }
      __GS_DEBUG.revealNow();
      steps(1);
    };
    window.press=code=>{
      window.dispatchEvent(new KeyboardEvent("keydown",{code}));
      window.dispatchEvent(new KeyboardEvent("keyup",{code}));
    };
    window.setupHit=()=>{
      const cp=JSON.parse(RWBDev.exportCheckpoint("live")),f=cp.fight;
      Object.assign(f,{phase:"fight",introT:0,banner:null,hitstop:0,slowMoT:0,timeScale:1});
      Object.assign(f.player,{x:160,y:110,facing:-Math.PI/2,iFrames:0});
      Object.assign(f.enemy,{x:160,y:88,thinkT:15,speed:0,pattern:null,hp:500,hpMax:500});
      const result=RWBDev.importCheckpoint("fixture",cp);
      if (!result.ok) throw Error(JSON.stringify(result));
    };
  });
  const click=s=>page.locator(s).click();
  const pick=id=>click('#panel-riot [data-pick="'+id+'"]');
  const action=id=>click('#panel-riot [data-choice="'+id+'"]');
  const saves=()=>page.evaluate(()=>["gs-run-v2","gs-legend-v2","gs-story-v1"].map(k=>JSON.parse(localStorage.getItem(k))));
  const score=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("rwb-riot-v1")));
  const initial=await saves(), record=await score();
  const view=()=>page.locator("#panel-riot").getAttribute("data-view");

  await t.test("Cast Net counts as a dare against Nox on Blood and Mercy without scoring a loss",async()=>{
    await click("#btn-riot");
    await action("trident");
    const cast=withHit=>page.evaluate(withHit=>{
      setupHit();
      if (withHit) {
        // A normal Trident hit before the net reproduces the 13-damage loss.
        const random=Math.random;
        try {
          Math.random=()=>.8;
          document.getElementById("game").dispatchEvent(new MouseEvent("mousedown",{button:0,bubbles:true}));
          steps(1);
          window.dispatchEvent(new MouseEvent("mouseup",{button:0}));
          steps(28);
        } finally { Math.random=random; }
      }
      press("KeyF");
      steps(18);
      const f=snap();
      return [f.riot.cards[f.riot.round].id,f.enemy.snared,document.getElementById("dare").dataset.status];
    },withHit);
    assert.deepEqual(await cast(),["nox",true,"won"]);
    const hud=await page.textContent("#score-tag");
    await page.evaluate(()=>{
      RWBDev.saveCheckpoint("net");
      lose(true);
    });
    assert.equal(await view(),"blood");
    const first=await page.textContent("#riot-choices");
    const tag=await page.textContent("#riot-tag");
    assert.equal(await page.evaluate(()=>RWBDev.loadCheckpoint("net").ok),true);
    await page.evaluate(()=>lose(false));
    assert.equal(await view(),"mercy");
    const mercy=await page.textContent("#riot-choices");
    await action("retry");
    assert.deepEqual(await cast(true),["nox",true,"won"]);
    await page.evaluate(()=>lose(true));
    const retry=await page.textContent("#riot-choices");
    await click("#btn-riot-back");
    assert.match(first,/\b1 dare\b/);
    assert.match(mercy,/\b1 dare\b/);
    assert.match(retry,/\b2 dares\b/);
    assert.match(retry,/13Damage/);
    assert.match(retry,/Best combo ×1/);
    assert.match(hud,/0 pts from wins/i);
    assert.match(tag,/0 pts from wins/i);
    assert.deepEqual(await score(),record);
    assert.deepEqual(await saves(),initial);
  });

  await t.test("Build before the bell, preview pairs, adjust the purse and jump to Vesper",async()=>{
    await click("#btn-riot");
    assert.equal(await page.locator(".riot-weapon").count(),21);
    await pick("test");
    await pick("weapon-rig");
    await pick("fit-weighted");
    await pick("bout-4");
    await pick("pairs");
    assert.equal(await page.locator(".riot-pair").count(),6);
    await pick("pair-wildfire");
    await pick("pair-bond");
    await pick("favors");
    await pick("patron-mara");
    await pick("favor-toast");
    await pick("patron-felix");
    await pick("favor-tip");
    await pick("favor-wager");
    await page.fill("#riot-gold","250");
    assert.match(await page.innerText("#riot-build"),/Heavy Purse \+15%/);
    await action("test");
    assert.deepEqual(await page.evaluate(()=>{
      const f=snap(),p=f.player;
      return [f.riot.testing,f.riot.round,f.enemy.kind,f.run.gold,p.stamMax,p.weaponProfile.weaponId,
        p.weaponProfile.refit,p.weaponProfile.specialCd,p.favor.toast,p.favor.bond,p.favor.wildfire,f.run.favors.length];
    }),[true,4,"vesper",250,112,"rig","weighted",3,true,true,true,7]);
  });

  await t.test("Salutes work, a net ignites, checkpoint restores and damage reaches the results screen",async()=>{
    const result=await page.evaluate(()=>{
      setupHit();
      press("KeyQ");steps(43);
      const saluted=snap();
      press("KeyF");steps(14);
      const hit=snap();
      RWBDev.saveCheckpoint("riot");
      steps(15);
      const loaded=RWBDev.loadCheckpoint("riot");
      const restored=snap();
      const burns=restored.enemy.burnHits;
      steps(70);
      const stats={...snap().stats};
      win();
      return [saluted.rally.salutes,saluted.hype,hit.enemy.snared,loaded.ok,burns,
        restored.riot.testing,restored.player.favor.wildfire,stats.dealt,stats.biggest];
    });
    assert.equal(result[0],1);
    assert.ok(result[1]>26);
    assert.deepEqual(result.slice(2),[true,true,3,true,true,4,4]);
    assert.equal(await view(),"champion");
    assert.match(await page.innerText("#riot-build"),/302 denarii/i);
    assert.match(await page.innerText("#riot-build"),/Gate Money \+12/);
    assert.deepEqual(await score(),record);
    assert.deepEqual(await saves(),initial);
  });

  await t.test("Repeat and edit preserve the original purse, show the previous result and reset per-bout counters",async()=>{
    await action("repeat");
    assert.deepEqual(await page.evaluate(()=>[snap().run.gold,snap().player.hp,snap().stats.dealt,
      snap().riot.previous.damage,snap().enemy.kind,snap().player.weaponProfile.refit]),[250,100,0,4,"vesper","weighted"]);
    await page.evaluate(()=>win());
    assert.match(await page.innerText("#riot-choices"),/previous.*architect.*weighted/i);
    await action("edit");
    assert.equal(await page.inputValue("#riot-gold"),"250");
    await pick("favors");
    await pick("favor-edge");
    await pick("favor-brand");
    await action("test");
    await page.evaluate(()=>win());
    assert.match(await page.innerText("#riot-choices"),/\+ Honed Edge.*− Firebrand/i);
    await action("edit");
    await pick("weapon-hammer");
    await pick("fit-light");
    await pick("bout-0");
    await action("test");
    assert.deepEqual(await page.evaluate(()=>[snap().riot.round,!!snap().riot.previous,snap().run.favors.length,
      snap().player.weaponProfile.weaponId,snap().player.weaponProfile.refit]),[0,false,7,"hammer","light"]);
    await page.keyboard.press("Escape");
    await click("#btn-pause-favors");
    assert.equal(await page.locator(".favor-book article").count(),7);
    assert.match(await page.innerText("#favors"),/riot run/i);
    await page.keyboard.press("Escape");
    await click("#btn-restart");
    assert.equal(await view(),"weapon");
    assert.equal(await page.locator('.riot-weapon[aria-pressed=true]').getAttribute("data-weapon"),"hammer");
  });

  await t.test("All 36 powers and all six pairs can be used with each of the 21 weapons",async()=>{
    await pick("favors");
    await click(".riot-all");
    assert.equal(await page.locator(".riot-remove").count(),36);
    assert.equal(await page.locator(".riot-equipped .riot-link").count(),6);
    await pick("weapons");
    const hits=await page.evaluate(()=>{
      const click=sel=>document.querySelector(sel).click();
      const ids=[...document.querySelectorAll(".riot-weapon")].map(b=>b.dataset.weapon);
      return ids.map(id=>{
        click('[data-weapon="'+id+'"]');
        click('[data-choice="test"]');
        setupHit();
        press("KeyF");steps(28);
        const f=snap();
        if (f.run.favors.length!==36 || f.player.weaponProfile.weaponId!==id ||
            f.enemy.burnHits!==3 || !GS_FAVORS.links.every(l=>f.player.favor[l.id])) throw Error(id);
        press("Escape");
        click("#btn-restart");
        return f.player.weaponProfile.weaponId;
      });
    });
    assert.equal(new Set(hits).size,21);
    await pick("favors");
    await click(".riot-clear");
    await action("test");
    assert.equal(await page.evaluate(()=>snap().player.favor),null);
    await page.evaluate(()=>lose(true));
    assert.equal(await view(),"blood");
    await click("#btn-riot-back");
    assert.deepEqual(await saves(),initial);
    assert.deepEqual(await score(),record);
  });

  await t.test("Unranked wins, Mercy and the full five-bout route never bank a score",async()=>{
    await click("#btn-riot");
    await pick("test");
    await pick("favors");
    await pick("patron-felix");
    await pick("favor-wager");
    await pick("favor-loaded");
    await action("test");
    await page.evaluate(()=>{
      snap().dare.won=true;
      win();
    });
    assert.match(await page.innerText("#riot-build"),/Side Bet \+24/);
    await action("next");
    await page.evaluate(()=>lose(false));
    assert.equal(await view(),"mercy");
    await action("retry");
    assert.deepEqual(await page.evaluate(()=>[snap().riot.round,snap().player.hp,snap().run.gold,snap().player.favor.loaded]),[1,45,164,true]);
    for(let i=1;i<5;i++){
      await page.evaluate(()=>win());
      if (i!==4) await action("next");
    }
    assert.equal(await view(),"champion");
    assert.deepEqual(await score(),record);
    await click("#btn-riot-back");
    assert.deepEqual(await saves(),initial);
  });

  await t.test("Editing a test fighter or rejecting a broken import leaves the saved prisoner intact",async()=>{
    await click("#btn-riot");
    await pick("test");
    await action("test");
    const result=await page.evaluate(()=>{
      RWBDev.setStats({gold:314,fame:12});
      RWBDev.patchState("prisoner",{run:{fame:14}});
      RWBDev.saveCheckpoint("working");
      const raw=RWBDev.exportCheckpoint("working");
      const broken=JSON.parse(raw);
      broken.fight.riot.cards=[];
      const rejected=RWBDev.importCheckpoint("working",broken);
      const values=[snap().run.gold,snap().run.fame,rejected.ok,raw===RWBDev.exportCheckpoint("working")];
      __RWB_DEV_HOOKS__.startFight("sabina");
      values.push(snap().run.name,snap().run.gold);
      __RWB_DEV_HOOKS__.title();
      return values;
    });
    assert.deepEqual(result,[314,14,false,true,"Dev Games",401]);
    assert.deepEqual(await saves(),initial);
  });

  await t.test("Daily run drafts one reward each round, restores an old checkpoint, saves only the score",async()=>{
    await click("#btn-riot");
    await action("needle");
    await page.evaluate(()=>{
      const cp=JSON.parse(RWBDev.exportCheckpoint("live"));
      delete cp.fight.riot.favorDeck;
      delete cp.fight.run.favors;
      delete cp.fight.rally;
      if (!RWBDev.importCheckpoint("old",cp).ok) throw Error("old checkpoint");
    });
    for(let i=0;i<5;i++){
      const before=await page.evaluate(()=>[snap().riot.round,snap().riot.perks.length+snap().run.favors.length,!!snap().rally]);
      assert.deepEqual(before,[i,i,true]);
      await page.evaluate(()=>win());
      if (i===4) break;
      assert.equal(await view(),"draft");
      assert.equal(await page.locator("#riot-choices [data-favor]").count(),3);
      assert.equal(await page.locator("#riot-choices .riot-perk").count(),3);
      const chosen=await page.locator(i%2 ? ".riot-perk" : "#riot-choices [data-favor]").first().getAttribute("data-choice");
      await action(chosen);
      assert.equal(await page.evaluate(id=>snap().riot.perks.includes(id)||snap().player.favor[id],chosen),true);
    }
    assert.equal(await view(),"champion");
    assert.ok((await score()).today>3000);
    await click("#btn-riot-back");
    assert.deepEqual(await saves(),initial);
    await click("#btn-exhibition");
    assert.equal(await page.locator(".match-weapons button").count(),4);
    await click("#btn-ring-back");
    await click("#btn-resume-career");
    assert.deepEqual(await page.evaluate(()=>[GS_CAREER.loadRun().weapon,GS_CAREER.loadRun().favors,GS_CAREER.loadRun().gold]),
      ["gladius",["pulse"],401]);
  });

  await t.test("Public test shortcut works without developer tools or a career",async()=>{
    await page.goto(site+"#riot-test",{timeout:45000});
    await page.waitForFunction(()=>window.GS_RIOT && !document.documentElement.classList.contains("gs-booting"),null,{timeout:45000});
    assert.deepEqual(await page.evaluate(()=>[!!window.RWBDev,GS_CAREER.loadRun(),document.querySelector("#panel-riot").dataset.setup]),
      [false,null,"test"]);
    await pick("weapon-needle");
    await pick("favors");
    await pick("favor-tongs");
    await action("test");
    await page.evaluate(()=>steps(1));
    assert.match(await page.innerText("#special-hint"),/Blade Flurry.*24 STA/i);
    await page.keyboard.press("f");
    assert.equal(await page.evaluate(()=>{steps(1);return __GS_DEBUG.player().action;}),"special");
    await page.keyboard.press("Escape");
    await click("#btn-exit");
    assert.equal(await page.evaluate(()=>GS_CAREER.loadRun()),null);
  });
  assert.deepEqual(errors,[]);
});
