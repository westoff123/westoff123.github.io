// Run with CHROMIUM_PATH=/path/to/chromium node --test tests/armory.browser.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

test("Smith, sandbox and arena weapons in disposable browser storage", async t => {
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH });
  t.after(()=>browser.close());
  const page = await browser.newPage({ viewport:{width:1080,height:740}, reducedMotion:"reduce" });
  const errors = [];
  page.on("pageerror",e=>errors.push(e.stack));
  page.on("console",m=>{ if (m.type()==="error") errors.push(m.text()); });
  const url = "https://game.test/gladiator/";
  await page.route("**/*", route=>{
    const { origin, pathname } = new URL(route.request().url());
    if (origin!=="https://game.test") return route.fulfill({ contentType:"text/css", body:"" });
    const file = pathname.endsWith("/") ? pathname+"index.html" : pathname;
    return route.fulfill({path:path.join(__dirname,"..",file)});
  });
  // Step the game's own frame loop, leaving browser animations and input alone.
  await page.addInitScript(()=>{
    const raf = window.requestAnimationFrame.bind(window);
    let frame, now;
    window.requestAnimationFrame = fn=>{
      if (fn.name!=="frame") return raf(fn);
      frame = fn;
      return 0;
    };
    window.advance = count=>{
      now ??= performance.now();
      for (let i=0; i<count; i++) frame(now+=1000/30);
    };
  });
  await page.goto(url+"?dev=1");
  await page.waitForFunction(()=>window.RWBDev && window.GS_ASSETS.get("fistsGuard") &&
    !document.documentElement.classList.contains("gs-booting"));
  await page.evaluate(()=>{
    const canvas = document.getElementById("game");
    const dev = RWBDev, h = __RWB_DEV_HOOKS__;
    const check = (ok,msg)=>{ if (!ok) throw Error(msg); };
    const capture = ()=>h.captureFight();
    const setup = target=>{
      const card = ["sabina","decimus","brothers"].includes(target);
      dev.loadPreset(card ? "act4_blood_games" : target);
      if (card) dev.spawnChampion(target);
      const payload = JSON.parse(dev.exportCheckpoint("live"));
      const f = payload.fight;
      check(f,"No encounter for "+target);
      if (target.startsWith("varro")) check(f.enemy.legendPhase===Number(target.at(-1)),target);
      // Use equal, reproducible starting distances within the shortest reach.
      Object.assign(f,{phase:"fight",introT:0,banner:null,hitstop:0,slowMoT:0,timeScale:1});
      Object.assign(f.player,{x:160,y:110,facing:-Math.PI/2});
      Object.assign(f.enemy,{x:f.partner?150:160,y:88,thinkT:5,pattern:null});
      if (f.partner) Object.assign(f.partner,{x:170,y:88,thinkT:5,pattern:null});
      check(dev.importCheckpoint("start",payload).ok,"Cannot prepare "+target);
      return f;
    };
    const attack = special=>{
      const r = canvas.getBoundingClientRect();
      window.dispatchEvent(new MouseEvent("mousemove",{clientX:r.left+r.width/2,clientY:r.top+r.height*.32}));
      const press = down=>canvas.dispatchEvent(special ?
        new KeyboardEvent(down?"keydown":"keyup",{code:"KeyF",bubbles:true}) :
        new MouseEvent(down?"mousedown":"mouseup",{button:0,bubbles:true}));
      press(true); advance(1); press(false);
    };
    window.trial = {setup,capture,attack,check};
  });
  const ids = await page.evaluate(()=>RWBDev.listWeapons().map(w=>w.id));
  assert.equal(ids.length,21);
  for (const target of ["sabina","decimus","act5_executioner_solo","varro_phase1","varro_phase2"]) {
    await t.test("Basic, special and mid-attack resume against "+target,async()=>{
      const rows = await page.evaluate(({target,ids})=>{
        const {setup,capture,attack,check} = trial;
        const initial = setup(target);
        const rows = [];
        for (const id of ids) {
          const start = ()=>{
            check(RWBDev.loadCheckpoint("start").ok,"Cannot restore "+target);
            check(RWBDev.equipWeapon(id).ok,"Cannot equip "+id);
            const f = capture();
            check(f.player.weaponProfile.weaponId===id && f.run.weapon===id,id+" loadout");
            return f.player.weaponProfile;
          };
          const ap = start();
          attack(false);
          const swing = capture().player;
          check(swing.action==="attack" && swing.stam===initial.player.stam-ap.stam,id+" basic cost "+swing.stam);
          advance(9);
          const basic = initial.enemy.hp-capture().enemy.hp;
          check(basic>0,id+" basic missed "+target);
          start();
          attack(true);
          const signature = f=>[f.player.weaponProfile.weaponId,f.player.action,f.player.actionT,
            f.player.specialKind,f.player.stam,f.specialCd,f.enemy.hp,f.enemy.legendPhase].join();
          const before = structuredClone(capture());
          check(before.player.action==="special" && before.player.specialKind===ap.special &&
            before.player.stam===initial.player.stam-ap.specialStam,id+" special cost "+signature(before));
          check(RWBDev.saveCheckpoint("windup").ok,"save "+id);
          advance(2);
          check(RWBDev.loadCheckpoint("windup").ok && signature(capture())===signature(before),"resume "+id);
          advance(12);
          const after = capture(), special = initial.enemy.hp-after.enemy.hp;
          if (ap.special==="net") {
            check(after.enemy.netT>0 && after.enemy.snared && !special,"cast net");
            attack(false); advance(5);
            check(!capture().enemy.snared && capture().enemy.hp<initial.enemy.hp,"net follow-up");
          } else {
            check(special>0,id+" special missed "+target);
            if (ap.special==="break") check(after.enemy.crackT>0,"crack");
          }
          rows.push([id,basic,special]);
        }
        return rows;
      },{target,ids});
      assert.equal(rows.length,ids.length);
    });
  }
  await t.test("Greatsword basic cleaves two opponents",async()=>{
    const hits = await page.evaluate(()=>{
      const f = trial.setup("brothers");
      RWBDev.equipWeapon("greatsword");
      trial.attack(false); advance(9);
      const after = trial.capture();
      return [f.enemy.hp-after.enemy.hp,f.partner.hp-after.partner.hp];
    });
    assert.ok(hits.every(n=>n>0),hits.join());
  });
  await t.test("Crowd control, armor break and legacy loadouts restore after an export",async()=>{
    await page.evaluate(()=>{
      const {check,setup,capture,attack}=trial;
      setup("decimus");
      for (const [id,timer] of [["trident","netT"],["hammer","crackT"]]) {
        RWBDev.loadCheckpoint("start");
        RWBDev.equipWeapon(id,"light");
        attack(true);advance(10);
        const duration=capture().enemy[timer];
        check(duration>0,"missing "+timer);
        const exported=RWBDev.exportCheckpoint("live");
        advance(5);
        check(RWBDev.importCheckpoint("control",exported).ok,"reloading "+timer);
        check(capture().enemy[timer]===duration && capture().player.weaponProfile.refit==="light","lost "+timer);
      }
      const previous=JSON.parse(RWBDev.exportCheckpoint("start"));
      const {run,player}=previous.fight;
      run.weapon="spear";
      run.locker.weapon=["gladius","spear"];
      delete run.refits;
      delete player.weaponProfile;
      check(RWBDev.importCheckpoint("legacy",previous).ok,"legacy resume");
      check(capture().player.weaponProfile.special==="lunge","missing old spear");
      check(capture().run.locker.weapon.includes("trident"),"missing new trident");
    });
  });
  await t.test("Weighted refit pierces a real brace and survives Quick Load",async()=>{
    const [plain,weighted,hammer] = await page.evaluate(()=>{
      trial.setup("decimus");
      return [["gladius","standard"],["gladius","weighted"],["hammer","weighted"]].map(([id,fit])=>{
        RWBDev.loadCheckpoint("start");
        RWBDev.equipWeapon(id,fit);
        const f=trial.capture(), hp=f.enemy.hp;
        Object.assign(f.enemy,{pattern:GS_CAREER.PATTERNS.decimusBrace,phase:1,phaseT:0,phaseEntered:false});
        RWBDev.saveCheckpoint("brace");
        RWBDev.instantDefeat();
        trial.check(RWBDev.loadCheckpoint("brace").ok,"brace reload");
        trial.check(trial.capture().player.weaponProfile.refit===fit,"lost refit");
        trial.attack(false); advance(9);
        return hp-trial.capture().enemy.hp;
      });
    });
    assert.ok(plain>0 && weighted>plain && hammer>weighted,[plain,weighted,hammer].join());
  });
  await t.test("A real perfect block activates the three defensive named rewards",async()=>{
    const results=await page.evaluate(()=>{
      trial.setup("decimus");
      const canvas=document.getElementById("game");
      return ["gladius","whisper","rail","brace"].map(id=>{
        const cp=JSON.parse(RWBDev.exportCheckpoint("start"));
        cp.fight.player.hp=50; cp.fight.player.stam=40; cp.fight.player.iFrames=0;
        Object.assign(cp.fight.enemy,{pattern:GS_CAREER.PATTERNS.decimusBrace,phase:3,phaseT:0,
          phaseEntered:false,facing:Math.PI/2,didHit:false});
        trial.check(RWBDev.importCheckpoint("parry",cp).ok,"parry");
        RWBDev.equipWeapon(id);
        canvas.dispatchEvent(new MouseEvent("mousedown",{button:2,bubbles:true}));
        advance(1);
        window.dispatchEvent(new MouseEvent("mouseup",{button:2}));
        const f=trial.capture();
        return [f.player.perfects,f.player.hp,f.player.counterT,f.hype,f.player.stam];
      });
    });
    const [base,whisper,rail,brace]=results;
    assert.ok(results.every(r=>r[0]===1),JSON.stringify(results));
    assert.equal(whisper[1],base[1]+5);
    assert.ok(whisper[2]>base[2]);
    assert.ok(rail[3]>base[3]);
    assert.equal(brace[4],base[4]+6);
  });
  await t.test("Decimus and Quintus named steel passives match the strike table",async()=>{
    const result=await page.evaluate(()=>{
      const hit=(id,opts={})=>GS_ARMORY.strike(
        GS_ARMORY.profile(GS_ARMORY.weapons[id]),{},opts.p||{},opts.e||{},opts.d??25,0,0,false,1);
      trial.setup("decimus");
      RWBDev.equipWeapon("maul");
      trial.check(trial.capture().player.weaponProfile.weaponId==="maul","maul equip");
      RWBDev.equipWeapon("pike");
      trial.check(trial.capture().player.weaponProfile.weaponId==="pike","pike equip");
      RWBDev.equipWeapon("rig");
      trial.check(trial.capture().player.weaponProfile.specialCd===3,"rig cooldown");
      return {
        maul:hit("maul",{e:{crackT:1}}).factor,
        maulPlain:hit("maul").factor,
        pike:hit("pike",{d:34}).factor,
        spear:hit("spear",{d:34}).factor,
        rig:GS_ARMORY.profile(GS_ARMORY.weapons.rig).specialCd,
        trident:GS_ARMORY.profile(GS_ARMORY.weapons.trident).specialCd,
      };
    });
    assert.equal(result.maul,1.25);
    assert.equal(result.maulPlain,1);
    assert.equal(result.pike,1.35);
    assert.equal(result.spear,1.2);
    assert.equal(result.rig,3);
    assert.equal(result.trident,4);
  });
  await t.test("Decimus and Quintus Blood Games unlocks reach Smith and Barracks Armory",async()=>{
    for (const [rival,spare,kill] of [["decimus","brace","maul"],["quintus","rig","pike"]]) {
      for (const blood of [false,true]) {
        const chosen=blood?kill:spare, other=blood?spare:kill;
        const result=await page.evaluate(({rival,blood,chosen,other})=>{
          RWBDev.loadPreset("act4_blood_games");
          GS_STORY.applyAct4Fate(rival,blood);
          if (typeof GS_STORY.close==="function") GS_STORY.close();
          const run=GS_CAREER.loadRun(), st=GS_STORY.getState();
          const buy=GS_CAREER.perform(run,"weapon",chosen);
          const locked=GS_CAREER.perform(run,"weapon",other);
          GS_CAREER.saveRun(run);
          const label=GS_ARMORY.weapons[chosen].name;
          const id="weapon-"+chosen;
          const recorded=blood
            ? (st.brotherhood.armory.blueprints||[]).some(b=>b.id===id)
            : (st.brotherhood.techniques||[]).includes(id);
          const root=document.getElementById("story-overlay");
          root.hidden=false; root.dataset.open="barracks"; root.innerHTML="";
          GS_DISTRICT.barracks(root,st,run,"armory");
          const armory=root.querySelector(".bh-detail")?.innerText||"";
          root.hidden=true; root.dataset.open=""; root.innerHTML="";
          return {
            buy:!!buy.ok, locked:!!locked.ok, weapon:run.weapon, recorded, label,
            armory, smithReady:GS_ARMORY.available(GS_ARMORY.weapons[chosen],run,st),
          };
        },{rival,blood,chosen,other});
        assert.equal(result.buy,true,chosen);
        assert.equal(result.locked,false,other);
        assert.equal(result.weapon,chosen);
        assert.equal(result.recorded,true,chosen);
        assert.equal(result.smithReady,true,chosen);
        assert.match(result.armory,new RegExp(result.label.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")));
      }
    }
  });
  await t.test("Curved blade rewards dodging an actual strike, never an empty roll",async()=>{
    const times=await page.evaluate(()=>{
      trial.setup("decimus");
      const canvas=document.getElementById("game");
      return [false,true].map(incoming=>{
        const cp=JSON.parse(RWBDev.exportCheckpoint("start"));
        cp.fight.player.iFrames=0;
        if (incoming) Object.assign(cp.fight.enemy,{pattern:GS_CAREER.PATTERNS.decimusBrace,
          phase:3,phaseT:0,phaseEntered:false,facing:Math.PI/2,didHit:false});
        RWBDev.importCheckpoint("evade",cp);
        RWBDev.equipWeapon("curved");
        canvas.dispatchEvent(new KeyboardEvent("keydown",{code:"Space",bubbles:true}));
        advance(1);
        window.dispatchEvent(new KeyboardEvent("keyup",{code:"Space"}));
        return trial.capture().player.evadeT;
      });
    });
    assert.equal(times[0],0);
    assert.ok(times[1]>1);
  });
  await t.test("Smith purchases, free swaps and sandbox selection use the same profiles",async()=>{
    const click=selector=>page.locator(selector).click({timeout:5000});
    await page.evaluate(()=>{RWBDev.loadPreset("act4_blood_games");advance(1);});
    await click('.hub-row [data-arg="smith"]');
    await click('[data-smith="named"]');
    assert.equal(await page.locator('.smith-item:visible').count(),10);
    await click('[data-smith="weapon"]');
    await click('[data-act="weapon"][data-arg="dual"]');
    await click('.smith-fit summary');
    await click('[data-act="refit"][data-arg="light"]');
    await click('[data-act="weapon"][data-arg="fists"]');
    await click('[data-act="weapon"][data-arg="dual"]');
    const gear=()=>page.evaluate(()=>{
      const r=GS_CAREER.loadRun();
      return [r.weapon,r.refits[r.weapon],r.gold,r.days,GS_CAREER.combatMods(r).style.stam];
    });
    assert.deepEqual(await gear(),["dual","light",182,1,10]);
    await click("#rwb-dev-badge");
    assert.equal(await page.locator("#rwb-weapon option").count(),21);
    await page.selectOption("#rwb-weapon","gilt");
    await page.selectOption("#rwb-refit","weighted");
    await click('[data-dev="equip-weapon"]');
    assert.deepEqual(await gear(),["gilt","weighted",182,1,34]);
    await click(".rwb-dev-close");
    await page.evaluate(()=>{RWBDev.spawnChampion("sabina");});
    assert.deepEqual(await page.evaluate(()=>{
      const s=trial.capture().player.weaponProfile;
      return [s.weaponId,s.refit,s.stam];
    }),["gilt","weighted",34]);
  });
  assert.deepEqual(errors,[]);
});
