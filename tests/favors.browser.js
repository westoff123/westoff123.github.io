// Use a fresh Playwright context and the real sandbox checkpoint path.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

test("Favors of Rome in the main career",async t=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:1080,height:700}});
  const errors = [];
  page.on("pageerror",e=>errors.push(e.stack));
  await page.route("**/*",route=>{
    const u = new URL(route.request().url());
    if (u.origin!=="https://game.test") return route.fulfill({contentType:"text/css",body:""});
    return route.fulfill({path:path.join(__dirname,"..",u.pathname,u.pathname.endsWith("/")?"index.html":"")});
  });
  await page.addInitScript(()=>{
    sessionStorage.setItem("gs-mute","1");
    const raf = window.requestAnimationFrame.bind(window);
    let frame, now;
    window.requestAnimationFrame = fn=>fn.name==="frame" ? (frame=fn,0) : raf(fn);
    window.steps = n=>{
      now ??= performance.now();
      for (let i=0;i<n;i++) frame(now+=1000/60);
    };
  });
  await page.goto("https://game.test/gladiator/?dev=1");
  await page.waitForFunction(()=>window.RWBDev && !document.documentElement.classList.contains("gs-booting"));
  await page.evaluate(()=>{
    const h = __RWB_DEV_HOOKS__;
    const canvas = document.querySelector("#game");
    window.snap = ()=>h.captureFight();
    window.startWager=()=>__GS_START_SPECTATOR({
      fighter:{name:"Red",style:"dual",kind:"murmillo"},
      opponent:{name:"Blue",style:"gladius",kind:"brute"},
      wager:20,odds:2,potential:40,title:"Pit",venue:"pit",trickCost:0,trueP:.65
    });
    window.prepare = (favors,settings={},id="decimus")=>{
      RWBDev.loadPreset(id==="act5-varro" ? "varro_phase1" : "act4_blood_games");
      h.patchRun({favors,hp:60,weapon:"gladius"});
      h.startFight(id);
      const cp = JSON.parse(RWBDev.exportCheckpoint("live"));
      const f = cp.fight;
      Object.assign(f,{phase:"fight",introT:0,banner:null,hitstop:0,slowMoT:0,timeScale:1,hazards:[],dare:null});
      Object.assign(f.player,{x:160,y:110,facing:-Math.PI/2,iFrames:0});
      Object.assign(f.enemy,{x:160,y:88,facing:Math.PI/2,thinkT:30,speed:0,pattern:null});
      if (f.partner) Object.assign(f.partner,{x:181,y:103,thinkT:30,speed:0,pattern:null});
      const {player,enemy,...rest} = settings;
      Object.assign(f.player,player);
      Object.assign(f.enemy,enemy);
      Object.assign(f,rest);
      const result = RWBDev.importCheckpoint("fixture",cp);
      if (!result.ok) throw Error(JSON.stringify(result));
      return f;
    };
    window.clickMouse = (button=0,duration=1)=>{
      canvas.dispatchEvent(new MouseEvent("mousedown",{button,bubbles:true}));
      steps(duration);
      window.dispatchEvent(new MouseEvent("mouseup",{button}));
    };
    window.press = code=>{
      window.dispatchEvent(new KeyboardEvent("keydown",{code}));
      window.dispatchEvent(new KeyboardEvent("keyup",{code}));
    };
    window.strike = ()=>({pattern:GS_CAREER.PATTERNS.decimusBrace,phase:3,phaseT:0,phaseEntered:false,didHit:false});
    window.roll = ()=>{
      window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyW"}));
      press("Space");
      window.dispatchEvent(new KeyboardEvent("keyup",{code:"KeyW"}));
    };
  });

  await t.test("Double-clicking any Favor over Quintus after Vitus cannot start another fight",async t=>{
    const size=page.viewportSize();
    await page.setViewportSize({width:1440,height:900});
    t.after(async()=>{
      await page.evaluate(()=>document.getElementById("hub-dock").style.removeProperty("translate"));
      await page.setViewportSize(size);
    });
    const offers=["brand","step","chant"];
    const beatVitus=()=>page.evaluate(offers=>{
      RWBDev.loadPreset("act3_foreshadow");
      const h=__RWB_DEV_HOOKS__;
      h.patchRun({beaten:{sabina:true,titus:true,decimus:true},wins:3,hp:47});
      h.startFight("vitus");
      snap().run.favorOffer=offers;
      RWBDev.instantWin();
      // A street event would cover the gate and mask the second click.
      GS_STORY.getState().pendingStreetCheck=false;
      __GS_DEBUG.revealNow();
      document.getElementById("btn-continue").click();
      steps(1);
    },offers);
    // Measure a real gate button after a keyboard claim. On desktop it sits
    // under Hold the Crowd. Slide the dock for the other two columns only.
    await beatVitus();
    await page.keyboard.press("3");
    const gate=page.locator('[data-act="fight"][data-arg="quintus"]');
    const box=await gate.boundingBox();
    const gateX=Math.round(box.x+box.width/2), y=Math.round(box.y+box.height/2);
    for (const id of offers) {
      await t.test(id,async()=>{
        await beatVitus();
        const card=await page.locator('.favor-card[data-favor="'+id+'"]').boundingBox();
        const x=id==="chant" ? gateX : Math.round(card.x+card.width/2);
        await page.evaluate(dx=>document.getElementById("hub-dock").style.translate=dx+"px",x-gateX);
        const target=()=>page.evaluate(({x,y})=>{
          const button=document.elementFromPoint(x,y)?.closest("button");
          return button?.dataset.favor || button?.dataset.arg;
        },{x,y});
        assert.equal(await target(),id);
        await page.mouse.dblclick(x,y,{delay:35});
        assert.deepEqual(await page.evaluate(()=>{
          const r=GS_CAREER.loadRun();
          return [__GS_DEBUG.mode(),r.favors,r.favorOffer,GS_FAVORS_UI.isOpen()];
        }),["hub",[id],[],false]);
        assert.equal(await target(),"quintus");
        // The same button must work again once the double-click window passes.
        await page.waitForTimeout(550);
        await page.mouse.click(x,y);
        assert.equal(await page.evaluate(()=>snap()?.run.currentId),"quintus");
      });
    }
    await t.test("A second press held past the guard cannot start a fight on release",async()=>{
      await beatVitus();
      await page.mouse.click(gateX,y);
      await page.mouse.click(gateX+3,y,{delay:600});
      assert.equal(await page.evaluate(()=>__GS_DEBUG.mode()),"hub");
    });
    await t.test("A story opened during the double-click receives only deliberate input",async()=>{
      await beatVitus();
      await page.mouse.click(gateX,y);
      await page.evaluate(()=>{
        GS_STORY.forceBeat("smith-r1-waste");
        const overlay=document.getElementById("story-overlay");
        window.storyTaps=0;
        overlay.addEventListener("click",()=>storyTaps++,{capture:true,once:true});
      });
      await page.mouse.click(gateX,y);
      assert.equal(await page.evaluate(()=>storyTaps),0);
      await page.locator('#story-overlay [data-story="next"]').first().click();
      assert.equal(await page.evaluate(()=>storyTaps),1);
    });
  });

  await t.test("Pending choices survive a checkpoint, reviewing the book, Escape and keyboard selection",async()=>{
    const offered = await page.evaluate(()=>{
      prepare(["chant","wave","pulse"]);
      RWBDev.instantWin();
      __GS_DEBUG.revealNow();
      document.getElementById("btn-rival-spare").click();
      steps(210);
      RWBDev.saveCheckpoint("choice");
      return GS_CAREER.loadRun().favorOffer;
    });
    assert.equal(offered.length,3);
    const current = ()=>page.locator("#favors [data-favor]").evaluateAll(els=>els.map(el=>el.dataset.favor));
    assert.deepEqual(await current(),offered);
    await page.locator(".favor-tab").nth(1).click();
    assert.equal(await page.locator(".favor-book article").count(),36);
    await page.locator(".favor-tab").last().click();
    assert.equal(await page.locator(".favor-pair").count(),6);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    assert.equal(await page.isVisible("#favors"),true);
    assert.deepEqual(await current(),offered);
    await page.keyboard.press("2");
    assert.deepEqual(await page.evaluate(()=>GS_CAREER.loadRun().favors),["chant","wave","pulse",offered[1]]);
    await page.evaluate(()=>RWBDev.loadCheckpoint("choice"));
    assert.deepEqual(await current(),offered);
    await page.locator(".favor-card").last().click();
    const [ids,pending] = await page.evaluate(()=>{
      const r=GS_CAREER.loadRun();
      return [r.favors,r.favorOffer];
    });
    assert.deepEqual(ids,["chant","wave","pulse",offered[2]]);
    assert.deepEqual(pending,[]);
  });

  await t.test("The collection opens from town and pause. Paused effects cannot advance",async()=>{
    await page.evaluate(()=>{
      RWBDev.loadPreset("act4_blood_games");
      __RWB_DEV_HOOKS__.patchRun({favors:["brand","wave"]});
    });
    await page.locator(".show-favors").click();
    assert.equal(await page.locator(".favor-book article").count(),2);
    await page.locator(".favor-tab").last().click();
    assert.equal(await page.locator(".favor-book mark").count(),1);
    await page.keyboard.press("Escape");
    await page.evaluate(()=>{RWBDev.spawnChampion("decimus");steps(1);});
    await page.keyboard.press("Escape");
    await page.locator("#btn-pause-favors").click();
    const old = await page.evaluate(()=>snap().introT);
    await page.evaluate(()=>steps(100));
    assert.equal(await page.evaluate(()=>snap().introT),old);
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(()=>__GS_DEBUG.mode()),"paused");
    await page.keyboard.press("Escape");
  });

  await t.test("Firebrand ignites on a bash and a net. Restoring the burn deals exactly three ticks",async()=>{
    for (const weapon of ["gladius","trident"]) {
      const result = await page.evaluate(weapon=>{
        prepare(["brand","tongs"]);
        RWBDev.equipWeapon(weapon);
        const start=snap().player;
        press("KeyF");
        steps(16);
        const initial=structuredClone(snap());
        RWBDev.saveCheckpoint("fire");
        steps(198);
        const after=snap().enemy.hp;
        RWBDev.loadCheckpoint("fire");
        steps(198);
        return [start.stam-initial.player.stam,start.weaponProfile.specialStam-6,
          initial.enemy.hp-after,initial.enemy.hp-snap().enemy.hp,snap().enemy.burnHits];
      },weapon);
      assert.deepEqual(result,[result[1],result[1],12,12,0],weapon);
    }
  });

  await t.test("A perfect block ignites both brothers. The charge and counter survive a reload",async()=>{
    const result = await page.evaluate(()=>{
      const start=prepare(["wave","brand","bastion","patience","riposte","pulse"],
        {enemy:strike(),player:{hp:40}},"brothers");
      clickMouse(2);
      const f=snap();
      RWBDev.saveCheckpoint("wave");
      RWBDev.loadCheckpoint("wave");
      const out=[start.enemy.hp-f.enemy.hp,start.partner.hp-f.partner.hp,
        f.enemy.burnHits,f.partner.burnHits,f.player.counterT,snap().player.favor.shielded];
      steps(10);
      clickMouse();steps(12);
      return [...out,snap().player.hp];
    });
    assert.deepEqual(result.slice(0,4),[10,10,3,3]);
    assert.ok(result[4]>1.2 && result[5]);
    assert.equal(result[6],47);
  });

  await t.test("Dodge through a live strike to refresh the special, open a counter and plant one blade",async()=>{
    const result = await page.evaluate(()=>{
      const start=prepare(["step","fang","shadow","slip","patience","chant"],
        {enemy:strike(),specialCd:2});
      roll();steps(6);
      const during=snap();
      RWBDev.saveCheckpoint("knife");
      RWBDev.loadCheckpoint("knife");
      steps(28);
      const after=snap();
      return [during.player.dodgeAvoids,during.specialCd,during.player.counterT,during.enemy.knifeT,
        start.enemy.hp-after.enemy.hp,after.hype,after.player.favor.fangT,start.player.stam-after.player.stam];
    });
    assert.deepEqual(result.slice(0,2),[1,0]);
    assert.ok(result[2]>1 && result[3]>0);
    assert.equal(result[4],10);
    assert.ok(result[5]>10 && result[6]>0);
    assert.ok(result[7]<14);
  });

  await t.test("Open Bar permits every action from zero stamina and Encore lengthens a real Frenzy",async()=>{
    const result = await page.evaluate(()=>{
      const costs=[];
      for (const input of ["attack","special","block","dodge"]) {
        prepare(["revel"],{player:{stam:0},frenzyT:1});
        if (input==="attack" || input==="block") clickMouse(input==="block"?2:0);
        else { press(input==="dodge"?"Space":"KeyF");steps(1); }
        costs.push([snap().player.action,snap().player.stam]);
      }
      prepare(["encore","chorus"],{hype:96});
      clickMouse();steps(8);
      return [costs,snap().frenzyT];
    });
    assert.deepEqual(result[0],[["attack",0],["special",0],["block",0],["dodge",0]]);
    assert.ok(result[1]>9);
  });

  await t.test("Stamina, crowd, recovery, armor, combo and cooldown modifiers change real frame outcomes",async()=>{
    const [base,build]=await page.evaluate(()=>[[],["brace","breath","toast","salts","bellows","rhythm","split","chorus","chant","ovation","stitch"]].map(ids=>{
      const start=prepare(ids,{player:{stam:10,hitstun:1,sandBlindT:1,slowT:1}});
      __RWB_DEV_HOOKS__.setHype(40);
      steps(12);
      const idle=snap();
      prepare(ids,{hype:40,player:{stam:10,stamDelay:2}});
      press("KeyQ");steps(42);
      const salute=snap();
      prepare(ids);
      clickMouse(2,10);
      const guard=snap();
      const f=prepare(ids,{specialCd:2,hype:0,enemy:{
        pattern:GS_CAREER.PATTERNS.decimusBrace,phase:1,phaseT:0,phaseEntered:false}});
      clickMouse();steps(9);
      const hit=snap();
      return [start.hype,start.player.hp,idle.player.stam,idle.player.hitstun,idle.player.slowT,
        idle.player.sandBlindT,40-idle.hype,salute.player.stam,salute.hype,guard.player.stam,
        hit.specialCd,hit.comboT,f.enemy.hp-hit.enemy.hp,hit.hype];
    }));
    for (const i of [0,1,2,7,8,9,11,12,13]) assert.ok(build[i]>base[i],i+" / "+base+" / "+build);
    for (const i of [3,4,5,6,10]) assert.ok(build[i]<base[i],i+" / "+base+" / "+build);
  });

  await t.test("Felix pays each bonus once in the itemized purse",async()=>{
    const result=await page.evaluate(()=>{
      prepare(["tip","wager"],{dare:{won:true}});
      RWBDev.instantWin();
      __GS_DEBUG.revealNow();
      document.getElementById("btn-rival-spare").click();
      const paid=GS_CAREER.loadRun();
      steps(210);
      document.querySelector(".favor-card").click();
      return [paid.note,paid.gold,GS_CAREER.loadRun().gold];
    });
    assert.match(result[0],/Gate Money \+12.*Side Bet \+24/);
    assert.equal(result[1],result[2]);
  });

  await t.test("Indirect damage triggers Varro's reveal once and cannot carry through it",async()=>{
    const state = await page.evaluate(()=>{
      prepare(["brand"],{enemy:{burnT:.01,burnHits:3,hp:4}},"act5-varro");
      steps(4);
      const reveal = [GS_STORY.isOpen(),snap().enemy.revealPending,snap().enemy.hp];
      GS_STORY.close();
      steps(5);
      return [...reveal,snap().enemy.legendPhase,snap().enemy.hp,snap().enemy.burnHits];
    });
    assert.deepEqual(state,[true,true,0,2,340,0]);
  });

  await t.test("The Executioner reward and the trip to Varro both survive a reload",async()=>{
    const offers=await page.evaluate(()=>{
      RWBDev.loadPreset("act5_executioner_solo");
      RWBDev.instantWin();
      __GS_DEBUG.revealNow();
      document.getElementById("btn-continue").click();
      const ids=GS_CAREER.loadRun().favorOffer;
      __RWB_DEV_HOOKS__.reloadFromStorage();
      return ids;
    });
    assert.equal(offers.length,3);
    await page.keyboard.press("1");
    const restored=await page.evaluate(()=>{
      const saved=GS_CAREER.loadRun();
      __RWB_DEV_HOOKS__.reloadFromStorage();
      steps(5);
      return [saved.favors,saved.pendingVarro,GS_FAVORS_UI.isOpen()];
    });
    assert.deepEqual(restored,[[offers[0]],true,false]);
    await page.waitForFunction(()=>snap()?.enemy.kind==="firstLegend",null,{timeout:7000});
    assert.deepEqual(await page.evaluate(id=>[snap().enemy.legendPhase,snap().player.favor[id],
      !!GS_CAREER.loadRun().pendingVarro,GS_CAREER.loadRun().wins],offers[0]),[1,true,false,1]);
  });

  await t.test("Mercy preserves the build without a new draw. Death and a new prisoner clear it",async()=>{
    const state=await page.evaluate(()=>{
      RWBDev.loadPreset("act4_rigged_dive");
      __RWB_DEV_HOOKS__.patchRun({favors:["brand","bellows"]});
      RWBDev.spawnChampion(GS_CAREER.loadRun().felixPlay.fightId);
      RWBDev.instantDefeat();
      __GS_DEBUG.revealNow();
      const saved=GS_CAREER.loadRun();
      const start=[__GS_DEBUG.mode(),saved.favors,saved.favorOffer];
      prepare(["brand","last"],{enemy:strike(),player:{hp:1}});
      steps(1);
      const rescue=snap().player;
      RWBDev.saveCheckpoint("last");
      RWBDev.loadCheckpoint("last");
      const spent=snap().player.favor.saved;
      const rng=Math.random;
      try { Math.random=()=>0;RWBDev.instantDefeat(); } finally { Math.random=rng; }
      __GS_DEBUG.revealNow();
      const dead=[__GS_DEBUG.mode(),GS_CAREER.loadRun()];
      document.querySelector("#btn-again").click();
      if (window.GS_OPENING && GS_OPENING.isPlaying && GS_OPENING.isPlaying()) GS_OPENING.finishNow();
      return [...start,rescue.hp,spent,...dead,!!snap().player.favor];
    });
    assert.deepEqual(state,["mercy",["brand","bellows"],[],12,true,"dead",null,false]);
  });
  await t.test("Every favor survives combat and Quick Load on its own",async()=>{
    const restored=await page.evaluate(()=>{
      const ids=Object.keys(GS_FAVORS.powers);
      return ids.filter(id=>{
        const f=prepare([id],{enemy:{hp:600,hpMax:600}});
        if (!snap().player.favor[id]) return false;
        clickMouse();steps(11);
        return snap().enemy.hp<f.enemy.hp && RWBDev.saveCheckpoint("trial").ok &&
          RWBDev.loadCheckpoint("trial").ok && snap().player.favor[id];
      });
    });
    assert.equal(restored.length,36);
  });

  await t.test("A full collection can ignite with every weapon against Decimus, the Executioner and Varro",async()=>{
    const failures=await page.evaluate(()=>{
      const failed=[];
      const weapons=RWBDev.listWeapons();
      for (const id of ["decimus","act5-executioner","act5-varro"]) {
        prepare(Object.keys(GS_FAVORS.powers),{enemy:{hp:900,hpMax:900}},id);
        for (const w of weapons) {
          if (!RWBDev.loadCheckpoint("fixture").ok || !RWBDev.equipWeapon(w.id).ok) throw Error(w.id);
          press("KeyF");steps(27);
          const r=snap();
          if (r.enemy.burnHits!==3 || GS_FAVORS.links.some(l=>!r.player.favor[l.id]) ||
            ![r.hype,r.player.hp,r.player.stam,r.enemy.hp].every(Number.isFinite)) failed.push([id,w.id]);
        }
      }
      return failed;
    });
    assert.deepEqual(failures,[]);
  });

  await t.test("The story, seat and purse settle at the same knockout before Continue",async()=>{
    const result=await page.evaluate(()=>{
      RWBDev.loadPreset("act3_foreshadow");
      const hooks=__RWB_DEV_HOOKS__;
      hooks.startFight("drusus");
      const before=GS_STORY.getState().prisonerWins;
      RWBDev.instantWin();
      const run=GS_CAREER.loadRun();
      GS_STORY.load();
      hooks.reloadFromStorage();
      const s=GS_STORY.getState();
      return [run.beaten.drusus,s.prisonerWins-before,GS_STORY.seatOccupantId("drusus"),
        s.crowdColdBouts,GS_CAREER.loadRun().gold===run.gold,GS_FAVORS_UI.isOpen()];
    });
    assert.deepEqual(result,[true,1,"cassian",2,true,true]);
  });

  await t.test("An unresolved Blood Games rivalry cannot intercept an Exhibition",async()=>{
    const result=await page.evaluate(()=>{
      RWBDev.loadPreset("act4_blood_games");
      const before=localStorage.getItem("gs-story-v1");
      __RWB_DEV_HOOKS__.title();
      document.querySelector("#btn-exhibition").click();
      document.querySelector('#ring-card [data-pick="1"]').click();
      document.querySelector("#ring-card [data-play]").click();
      const kind=snap().enemy.kind;
      RWBDev.instantWin();
      const rival=__GS_DEBUG.verdict().storyRival;
      __GS_DEBUG.revealNow();
      document.querySelector("#btn-continue").click();
      return [kind,rival,__GS_DEBUG.mode(),before===localStorage.getItem("gs-story-v1")];
    });
    assert.deepEqual(result,["decimus",null,"codex",true]);
  });

  await t.test("A spared Decimus leaves his Seat without offering an impossible Vendetta",async()=>{
    const result=await page.evaluate(()=>{
      prepare([]);
      RWBDev.instantWin();
      __GS_DEBUG.revealNow();
      document.getElementById("btn-rival-spare").click();
      const run=GS_CAREER.loadRun();
      const record=run.glory.records.decimus;
      const open=record.open;
      record.open=true; // Older builds could save an already retired rival as available.
      return [GS_STORY.outcomeStatus("decimus"),record.wins,open,run.glory.last.invited,
        GS_GLORY.returnBout(run,"decimus")];
    });
    assert.deepEqual(result,["spared",1,false,false,null]);
  });

  await t.test("A death on the first Endless wave ends the climb and shows the correct result",async()=>{
    const result=await page.evaluate(()=>{
      RWBDev.loadPreset("act4_blood_games");
      const before=GS_STORY.getState().prisonerNumber;
      document.querySelector('[data-act="endless"]').click();
      const random=Math.random;
      try {
        Math.random=()=>.01;
        RWBDev.instantDefeat();
      } finally { Math.random=random; }
      __GS_DEBUG.revealNow();
      return [__GS_DEBUG.mode(),document.querySelector("#dead-blurb").textContent,
        GS_STORY.arenaAct(),GS_STORY.getState().prisonerNumber-before,GS_CAREER.loadRun()];
    });
    assert.match(result[1],/Wave 1 claimed/);
    assert.deepEqual([result[0],...result.slice(2)],["dead","I",1,null]);
  });

  await t.test("Retiring starts a fresh prisoner without a death or inherited story progress",async()=>{
    assert.deepEqual(await page.evaluate(()=>{
      RWBDev.loadPreset("act4_blood_games");
      const s=GS_STORY.getState();
      const prior=[s.deaths,s.prisonerNumber,s.prisoner.id,s.fallenPrisoners.length];
      __RWB_DEV_HOOKS__.title();
      document.querySelector("#btn-start").click();
      document.querySelector("#btn-replace").click();
      if (window.GS_OPENING && GS_OPENING.isPlaying && GS_OPENING.isPlaying()) GS_OPENING.finishNow();
      const next=GS_STORY.load();
      return [__GS_DEBUG.enemy()?.kind,GS_STORY.arenaAct(),GS_STORY.worldAct(),
        next.deaths-prior[0],next.prisonerNumber-prior[1],next.prisoner.id!==prior[2],
        next.fallenPrisoners.length-prior[3],GS_CAREER.loadRun()];
    }),["prisoner","I","IV",0,1,true,0,null]);
  });

  await t.test("Crowd tips appear once in the total and Continue cannot pay twice",async()=>{
    const result=await page.evaluate(()=>{
      prepare([],{hype:94},"cassia");
      const before=snap().run.gold;
      RWBDev.instantWin();
      const paid=GS_CAREER.loadRun();
      __GS_DEBUG.revealNow();
      document.getElementById("btn-continue").click();
      steps(1);
      return [paid.note,paid.gold-before,GS_CAREER.loadRun().gold-paid.gold,GS_STORY.getState().prisonerWins];
    });
    assert.match(result[0],/Crowd tips \+13/);
    assert.ok(result[0].includes("Total +"+result[1]+" denarii"));
    assert.deepEqual(result.slice(2),[0,1]);
  });

  await t.test("Watching a pit fight pays only the wager, even after a checkpoint and a Frenzy",async()=>{
    const result=await page.evaluate(()=>{
      RWBDev.loadPreset("act4_blood_games");
      RWBDev.setStats({hp:47});
      const before=GS_CAREER.loadRun();
      startWager();
      const saved=RWBDev.saveCheckpoint("wager");
      const loaded=RWBDev.loadCheckpoint("wager");
      RWBDev.setStats({hype:95,gold:2000});
      RWBDev.instantWin();
      steps(190);
      const after=GS_CAREER.loadRun();
      const ledger=GS_BETTING.readLedger();
      return [before.hp,saved.ok,loaded.ok,after.gold-before.gold,ledger.netProfit,ledger.betsWon,
        (after.frenzyStacks|0)-(before.frenzyStacks|0),after.hp-before.hp,after.wins-before.wins,
        after.days-before.days,__RWB_DEV_HOOKS__.snapshot().mode];
    });
    assert.deepEqual(result,[47,true,true,20,20,1,0,0,0,0,"hub"]);
  });

  await t.test("Finishing a wager from pause records the result exactly once",async()=>{
    const result=await page.evaluate(()=>{
      RWBDev.loadPreset("act4_blood_games");
      const before=GS_CAREER.loadRun().gold;
      startWager();
      press("Escape");
      const button=document.getElementById("btn-restart");
      const label=button.textContent;
      button.click();
      steps(190);
      const ledger=GS_BETTING.readLedger();
      return [label,ledger.betsWon+ledger.betsLost,GS_CAREER.loadRun().gold-before-ledger.netProfit,
        __RWB_DEV_HOOKS__.snapshot().mode];
    });
    assert.deepEqual(result,["Resolve wager",1,0,"hub"]);
  });

  await t.test("A normal career keeps a pending reward across a page reload and uses the chosen power",async()=>{
    await page.goto("https://game.test/gladiator/");
    const ready=()=>page.waitForFunction(()=>window.GS_FAVORS_UI && !document.documentElement.classList.contains("gs-booting"));
    await ready();
    await page.evaluate(()=>{
      const run=GS_CAREER.createRun({name:"Vera",hp:70,gold:75});
      run.favorOffer=["brand","stitch","step"];
      GS_CAREER.saveRun(run);
    });
    await page.reload();
    await ready();
    assert.equal(await page.evaluate(()=>!!window.RWBDev),false);
    await page.locator("#btn-resume-career").click();
    assert.equal(await page.locator(".favor-card").count(),3);
    await page.locator('[data-favor="stitch"]').click();
    await page.locator('[data-act="fight"][data-arg="sabina"]').click();
    assert.deepEqual(await page.evaluate(()=>[GS_CAREER.loadRun().favors,__GS_DEBUG.player().hp]),[["stitch"],76]);
  });
  assert.deepEqual(errors,[]);
});
