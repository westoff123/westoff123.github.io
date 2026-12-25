// CHROMIUM_PATH=/path/to/chromium node --test tests/controls.browser.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

test("Arena controls and street movement", async t => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  const errors = [];
  page.on("pageerror",e=>errors.push(e.stack));
  await page.route("**/*", r=>{
    const u = new URL(r.request().url());
    if (u.origin!=="https://game.test") return r.fulfill({contentType:"text/css",body:""});
    return r.fulfill({path:path.join(__dirname,"..",u.pathname,u.pathname.endsWith("/")?"index.html":"")});
  });
  // Step only the game's frame callback. Mouse and keyboard events can land
  // entirely between paints, including while the simulation is in hitstop.
  await page.addInitScript(()=>{
    sessionStorage.setItem("gs-mute","1");
    const raf = window.requestAnimationFrame.bind(window);
    let frame,now;
    window.requestAnimationFrame = fn=>fn.name==="frame" ? (frame=fn,0) : raf(fn);
    window.stepFrames = (n,hz=60)=>{
      now ??= performance.now();
      for (let i=0;i<n;i++) frame(now+=1000/hz);
    };
  });
  await page.goto("https://game.test/gladiator/?dev=1");
  await page.waitForFunction(()=>window.RWBDev && !document.documentElement.classList.contains("gs-booting"));
  await page.evaluate(()=>{
    window.fight = ()=>__RWB_DEV_HOOKS__.captureFight();
    window.fresh = ()=>{
      RWBDev.loadPreset("act1_fresh");
      stepFrames(48,30);
    };
    window.press = code=>{
      window.dispatchEvent(new KeyboardEvent("keydown",{code}));
      window.dispatchEvent(new KeyboardEvent("keyup",{code}));
    };
    window.rollRight = ()=>{
      window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyD"}));
      press("Space");
      window.dispatchEvent(new KeyboardEvent("keyup",{code:"KeyD"}));
    };
    fresh();
  });
  const bounds = await page.locator("#game").boundingBox();
  const aim = (x,y)=>[bounds.x+bounds.width*x/320,bounds.y+bounds.height*y/180];

  await t.test("A quick click, guard or special fires once even with no frame between down and up",async()=>{
    for (const [input,action,cost] of [["right","block"],["left","attack",20],["f","special",28],["Shift","special",28]]) {
      await page.evaluate(()=>fresh());
      if (input==="left" || input==="right") await page.mouse.click(...aim(160,90),{button:input});
      else await page.keyboard.press(input);
      const p = await page.evaluate(()=>{stepFrames(1,30);return fight().player;});
      assert.equal(p.action,action);
      if (cost) assert.equal(100-p.stam,cost);
      assert.equal(await page.evaluate(()=>{stepFrames(24,30);return fight().player.action;}),"none");
    }
  });

  await t.test("Dodge direction survives a quick release and travel is independent of frame rate",async()=>{
    for (const hz of [20,30,60,120,144]) {
      const result = await page.evaluate(rate=>{
        fresh();
        const x = fight().player.x;
        rollRight();
        stepFrames(Math.ceil(rate*.31),rate);
        const {player,enemy} = fight();
        return [player.x-x,player.stam,player.action,enemy.waitingForAttack];
      },hz);
      assert.ok(Math.abs(result[0]-196*.28)<.001,hz+" Hz: "+result[0]);
      assert.deepEqual(result.slice(1),[74,"none",true]);
    }
  });

  await t.test("A roll buffered in hitstop respects the swing lock. A stale roll cannot fire later",async()=>{
    await page.evaluate(()=>fresh());
    await page.mouse.click(...aim(160,95));
    const result = await page.evaluate(()=>{
      stepFrames(5);
      const frozen = fight().hitstop>0;
      rollRight();
      stepFrames(2);
      const early = fight().player.action;
      stepFrames(12);
      const p = fight().player;
      return [frozen,early,p.action,p.dodgeDir,p.stam];
    });
    assert.deepEqual(result,[true,"attack","dodge",0,54]);
    const safe = await page.evaluate(()=>{
      fresh();
      rollRight();
      stepFrames(1);
      press("KeyF");
      stepFrames(19);
      const {enemy,player} = fight();
      return [player.action,player.stam,enemy.waitingForAttack];
    });
    assert.deepEqual(safe,["none",74,true]);
  });

  await t.test("Pause freezes all fight clocks and drops pending inputs, including on Quick Load",async()=>{
    const result = await page.evaluate(()=>{
      fresh();
      rollRight();
      stepFrames(12);
      press("KeyF");
      press("Escape");
      const before = fight();
      stepFrames(120);
      const after = fight();
      press("Escape");
      stepFrames(8);
      const resume = fight().player.action;
      rollRight();
      stepFrames(12);
      press("KeyF");
      RWBDev.saveCheckpoint("pending");
      RWBDev.loadCheckpoint("pending");
      stepFrames(8);
      return [before.paused,before.time===after.time,before.player.actionT===after.player.actionT,
        resume,fight().player.action,fight().player.stam];
    });
    assert.deepEqual(result,[true,true,true,"none","none",48]);
  });

  await t.test("Both opponents spawn on the sand and guarding the partner opens a held-shield riposte",async()=>{
    const initial = await page.evaluate(()=>{
      RWBDev.loadPreset("act4_blood_games");
      RWBDev.spawnChampion("brothers");
      const cp = JSON.parse(RWBDev.exportCheckpoint("live")), f=cp.fight;
      const inside = [f.enemy,f.partner].map(e=>((e.x-160)/(94-e.r))**2+((e.y-116)/(36-e.r))**2<=1);
      Object.assign(f,{phase:"fight",introT:0,banner:null,hitstop:0,hazards:[]});
      Object.assign(f.player,{x:160,y:116,iFrames:0});
      Object.assign(f.enemy,{x:132,y:116,thinkT:5});
      Object.assign(f.partner,{x:182,y:116,pattern:GS_CAREER.PATTERNS.decimusBrace,
        phase:3,phaseT:0,phaseEntered:false,facing:Math.PI,didHit:false});
      return [inside,RWBDev.importCheckpoint("pair",cp).ok];
    });
    assert.deepEqual(initial,[[true,true],true]);
    await page.mouse.move(...aim(182,104));
    await page.mouse.down({button:"right"});
    assert.equal(await page.evaluate(()=>{stepFrames(1);return fight().player.perfects;}),1);
    await page.mouse.down({button:"left"});
    await page.mouse.up({button:"left"});
    const riposte = await page.evaluate(()=>{
      stepFrames(16);
      const f=fight();
      return [f.player.hitsLanded,f.player.counterT,f.partner.hp<f.partner.hpMax];
    });
    await page.mouse.up({button:"right"});
    assert.deepEqual(riposte,[1,0,true]);
  });

  await t.test("A dodge through two simultaneous strikes earns one stamina refund",async()=>{
    const result = await page.evaluate(()=>{
      const cp = JSON.parse(RWBDev.exportCheckpoint("pair"));
      const f = cp.fight;
      Object.assign(f.enemy,{pattern:f.partner.pattern,phase:3,phaseT:0,phaseEntered:false,
        facing:0,didHit:false,x:138,y:116});
      if (!RWBDev.importCheckpoint("overlap",cp).ok) throw Error("missing pair");
      rollRight();
      stepFrames(1);
      const p = fight().player;
      return [p.stam,p.stamMax,p.dodgeAvoids,p.hp,p.hpMax];
    });
    const [stam,max,avoided,hp,hpMax] = result;
    assert.equal(avoided,2);
    assert.equal(hp,hpMax);
    assert.equal(stam,max-26+8);
  });

  await t.test("Enter advances a settled victory exactly once without spending a dodge",async()=>{
    await page.evaluate(()=>{
      fresh();
      RWBDev.instantWin();
      press("Enter");
      if (__GS_DEBUG.mode()!=="judging") throw Error("Vote bypassed");
      stepFrames(36,30);
    });
    assert.equal(await page.isVisible("#btn-continue"),true);
    await page.keyboard.press("Enter");
    const next = await page.evaluate(()=>{
      press("Enter");
      stepFrames(1);
      const f=fight();
      return [f.fightIndex,f.enemy.kind,f.player.stam,f.phase];
    });
    assert.deepEqual(next,[1,"brute",100,"intro"]);
  });

  await t.test("Walking past shops keeps the selected sheet until stopping. Clicking signs still opens instantly",async()=>{
    await page.evaluate(()=>{RWBDev.loadPreset("act4_blood_games");stepFrames(1);});
    const sheet = ()=>page.locator("#hub-dock").getAttribute("data-sheet");
    const original = await sheet();
    await page.keyboard.down("w");
    await page.keyboard.down("a");
    await page.evaluate(()=>stepFrames(62,30));
    assert.equal(await sheet(),original);
    await page.keyboard.up("a");
    await page.keyboard.up("w");
    await page.evaluate(()=>stepFrames(1));
    assert.equal(await sheet(),"yard");
    const r = await page.locator("#game").boundingBox();
    await page.mouse.click(r.x+r.width*.34,r.y+r.height*.31);
    assert.equal(await sheet(),"smith");
    await page.evaluate(()=>stepFrames(36,30));
    assert.equal(await sheet(),"smith");
  });
  assert.deepEqual(errors,[]);
});
