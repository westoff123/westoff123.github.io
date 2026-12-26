// Run with CHROMIUM_PATH=/path/to/chromium node --test tests/crowd.browser.js
const {test} = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const {chromium} = require("playwright");

test("Living Crowd in an isolated browser",async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1080,height:700}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.stack));
  await page.route("**/*",route=>{
    const u=new URL(route.request().url());
    if (u.origin!=="https://game.test") return route.fulfill({contentType:"text/css",body:""});
    return route.fulfill({path:path.join(__dirname,"..",u.pathname,u.pathname.endsWith("/")?"index.html":"")});
  });
  const untouched=["gs-story-v1","gs-run-v2","gs-legend-v2","rwb-riot-v1","gs-crowd-options"];
  await page.addInitScript(keys=>{
    // Seed raw keys only once before the dev storage redirect is installed.
    if (!sessionStorage.seeded) {
      for (const k of keys) localStorage.setItem(k,"untouched-"+k);
      sessionStorage.seeded="1";
    }
    window.voicesStarted=0;
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args) {
      if (this.loop && this.buffer?.duration===2) voicesStarted++;
      return start.apply(this,args);
    };
    const raf=window.requestAnimationFrame.bind(window);
    let frame,now;
    window.requestAnimationFrame=fn=>fn.name==="frame" ? (frame=fn,0) : raf(fn);
    window.steps=n=>{
      now ??=performance.now();
      for (let i=0;i<n;i++) frame(now+=1000/30);
    };
    window.snap=()=>__RWB_DEV_HOOKS__.captureFight();
    window.draw=()=>JSON.parse(RWBDev.exportCheckpoint("live"));
    window.enter=(id,options={})=>{
      RWBDev.loadPreset("act4_blood_games");
      __RWB_DEV_HOOKS__.patchRun(options);
      __RWB_DEV_HOOKS__.startFight(id);
    };
    window.place=(opts={})=>{
      const cp=draw(), f=cp.fight;
      Object.assign(f,{phase:"fight",introT:0,banner:null,hitstop:0,slowMoT:0,timeScale:1,hazards:[]},opts);
      Object.assign(f.player,{x:160,y:110,facing:-Math.PI/2});
      Object.assign(f.enemy,{x:160,y:88,thinkT:50,speed:0,pattern:null});
      if (!RWBDev.importCheckpoint("ring",cp).ok) throw Error("Could not place fighters");
      return f;
    };
    window.defeat=blood=>{
      const rng=Math.random;
      try {
        Math.random=()=>blood ? .001 : .999;
        RWBDev.instantDefeat();
      } finally { Math.random=rng; }
    };
    window.vote=()=>{
      const v=document.querySelector("#voices");
      if (!v.getClientRects().length) throw Error("The vote was covered or dismissed");
      return [v.dataset.vote,v.style.getPropertyValue("--blood"),v.textContent];
    };
  },untouched);
  const ready=()=>page.waitForFunction(()=>window.RWBDev && !document.documentElement.classList.contains("gs-booting"));
  await page.goto("https://game.test/gladiator/?dev=1");
  await ready();

  await t.test("The first lesson stays safe and anonymous through the wait",async()=>{
    assert.deepEqual(await page.evaluate(()=>{
      RWBDev.loadPreset("act1_fresh");
      steps(330);
      const f=snap();
      return [f.stands.house,f.stands.name,f.stands.serial,f.player.hp,f.enemy.waitingForAttack,f.dare.left];
    }),["pit","",0,100,true,12]);
  });

  await t.test("Every signature including the non-damaging net earns one distinct call",async()=>{
    const styles=["gladius","dual","spear","trident","greatsword","hammer","curved","fists"];
    const rows=await page.evaluate(ids=>{
      enter("decimus");
      place({dare:null});
      const area=document.querySelector("#game").getBoundingClientRect();
      window.dispatchEvent(new MouseEvent("mousemove",{clientX:area.left+area.width/2,clientY:area.top+area.height*.3}));
      return ids.map(id=>{
        RWBDev.loadCheckpoint("ring");
        RWBDev.equipWeapon(id);
        steps(35);
        const before=snap().stands.serial;
        window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyF"}));
        window.dispatchEvent(new KeyboardEvent("keyup",{code:"KeyF"}));
        steps(22);
        const s=snap().stands;
        return [s.style,s.current?.key,s.serial-before,s.current?.line];
      });
    },styles);
    assert.deepEqual(rows.map(r=>r.slice(0,3)),styles.map(id=>[id,"signature",1]));
    assert.equal(new Set(rows.map(r=>r[3])).size,8);
  });

  await t.test("An actual strike gets one dodge or block reaction, an empty roll gets none",async()=>{
    const result=await page.evaluate(()=>{
      // Keep the slot free of the veteran chant at the three-second mark.
      enter("decimus",{wins:0});
      place({dare:null});
      const arena=document.getElementById("game");
      return ["evade","parry","block","miss"].map(kind=>{
        RWBDev.loadCheckpoint("ring");
        const guard=kind==="block" || kind==="parry";
        const block=type=>arena.dispatchEvent(new MouseEvent(type,{button:2,bubbles:true}));
        if (kind==="block") block("mousedown");
        steps(90);
        const before=snap().stands.serial;
        const f=snap();
        if (kind!=="miss") Object.assign(f.enemy,{pattern:GS_CAREER.PATTERNS.decimusBrace,
          phase:3,phaseT:0,phaseEntered:false,didHit:false,facing:Math.PI/2});
        if (kind==="parry") block("mousedown");
        if (!guard) window.dispatchEvent(new KeyboardEvent("keydown",{code:"Space"}));
        steps(5);
        if (guard) block("mouseup");
        else window.dispatchEvent(new KeyboardEvent("keyup",{code:"Space"}));
        const s=snap().stands;
        return [s.current?.key || "",s.serial-before];
      });
    });
    assert.deepEqual(result,[["evade",1],["parry",1],["block",1],["",0]]);
  });

  await t.test("Cheering, checkpoint, legacy restore and cooldowns share one clock",async()=>{
    const result=await page.evaluate(()=>{
      enter("aurelius",{titles:1});
      place();
      steps(107);
      const before=structuredClone(snap().stands);
      RWBDev.saveCheckpoint("song");
      steps(125);
      const unison=snap().stands.current?.voice;
      RWBDev.loadCheckpoint("song");
      const same=JSON.stringify(before)===JSON.stringify(snap().stands);
      steps(1);
      const serial=snap().stands.serial;
      const old=draw();
      delete old.fight.stands;
      const loaded=RWBDev.importCheckpoint("old",old).ok;
      steps(1);
      return [before.house,before.current?.sound,unison,same,serial===before.serial,loaded,snap().stands.arrival];
    });
    assert.deepEqual(result,["games","chant","All Rome",true,true,true,""]);
  });

  await t.test("A wounded entry gets one safe dare, with no re-award after loading",async()=>{
    const result=await page.evaluate(()=>{
      enter("aurelius",{hp:23});
      place();
      const event=snap().dare.event, hp=snap().player.hp;
      steps(170);
      const pending=!snap().dare.won;
      RWBDev.saveCheckpoint("survival");
      steps(20);
      const once=snap().player.hp-hp;
      RWBDev.saveCheckpoint("paid");
      RWBDev.loadCheckpoint("paid");
      steps(30);
      const reload=snap().player.hp-hp;
      RWBDev.loadCheckpoint("survival");
      RWBDev.instantWin();
      return [event,pending,once,reload,__GS_DEBUG.mode(),document.querySelector("#voices").dataset.vote];
    });
    assert.deepEqual(result,["survive",true,8,8,"judging","choice"]);
  });

  await t.test("Protected, forced Blood, fixed dive and free choice share the real verdict",async()=>{
    const outcomes=await page.evaluate(()=>{
      RWBDev.loadPreset("act3_foreshadow");
      __RWB_DEV_HOOKS__.startFight("sabina");
      const tier=snap().stands.house;
      RWBDev.instantWin();
      const protectedVote=vote();
      RWBDev.loadPreset("fight5_drusus");
      RWBDev.instantWin();
      const forced=vote();
      RWBDev.loadPreset("act4_rigged_dive");
      RWBDev.spawnChampion(GS_CAREER.loadRun().felixPlay.fightId);
      defeat(true);
      const dive=vote();
      __GS_DEBUG.revealNow();
      const hp=GS_CAREER.loadRun().hp;
      const choices=["kill","spare"].map(id=>{
        enter("aurelius");
        RWBDev.instantWin();
        const initial=vote()[0];
        __GS_DEBUG.revealNow();
        document.querySelector("#btn-rival-"+id).click();
        __GS_DEBUG.revealNow();
        return [initial,GS_STORY.outcomeStatus("aurelius"),document.querySelector("#banner").dataset.verdict];
      });
      return [tier,protectedVote,forced,dive,hp,choices];
    });
    assert.equal(outcomes[0],"arena");
    assert.deepEqual(outcomes.slice(1,4).map(v=>v.slice(0,2)),[["mercy","0%"],["blood","100%"],["mercy","0%"]]);
    assert.equal(outcomes[4],25);
    assert.deepEqual(outcomes[5],[["choice","killed","blood"],["choice","spared","mercy"]]);
  });

  await t.test("Executioner and both phases use the loss roll, with no premature reveal",async()=>{
    for (const preset of ["act5_executioner_solo","varro_phase1","varro_phase2"]) {
      for (const blood of [false,true]) {
        const answer=await page.evaluate(({preset,blood})=>{
          RWBDev.loadPreset(preset);
          const s=snap().stands;
          defeat(blood);
          const debate=vote();
          const odds=__GS_DEBUG.verdict().odds;
          __GS_DEBUG.revealNow();
          return [s.house,JSON.stringify(s),debate,odds,__GS_DEBUG.mode(),GS_CAREER.loadRun()?.hp];
        },{preset,blood});
        assert.equal(answer[0],"crown");
        assert.doesNotMatch(answer[1],/Varro|First Legend/i);
        assert.equal(answer[2][0],"split");
        assert.match(answer[2][2],/Blood.*Mercy/);
        assert.ok(answer[3].includes("Blood "+answer[2][1]));
        assert.equal(answer[4],blood?"dead":"mercy");
        assert.equal(answer[5],blood?undefined:25);
      }
    }
  });

  await t.test("The next prisoner inherits a public deed through death and reload, never a chant",async()=>{
    const record=await page.evaluate(()=>{
      enter("aurelius",{titles:1});
      RWBDev.instantWin();
      __GS_DEBUG.revealNow();
      document.querySelector("#btn-rival-spare").click();
      __GS_DEBUG.revealNow();
      __RWB_DEV_HOOKS__.startFight("decimus");
      const hero=snap().stands.name;
      defeat(true);
      __GS_DEBUG.revealNow();
      const st=GS_STORY.getState();
      return [hero,st.fallenPrisoners.at(-1).tribute,st.brotherhood.journal.at(-1).text,GS_CAREER.load().hall[0].name];
    });
    assert.ok(record[0]);
    assert.equal(record[1],"spared Aurelius");
    assert.match(record[2],/spared Aurelius/);
    assert.equal(record[3],"Dev Games");
    await page.reload();
    await ready();
    const next=await page.evaluate(()=>{
      __RWB_DEV_HOOKS__.startPrisoner();
      steps(53);
      const f=snap();
      return [f.stands.name,f.stands.chant,f.stands.champion,f.stands.current?.line,
        GS_STORY.getState().fallenPrisoners.at(-1).tribute,document.querySelector("#chant").innerText];
    });
    assert.deepEqual(next.slice(0,3),["",0,false]);
    assert.match(next[3],/Dev Games, who spared Aurelius/);
    assert.equal(next[4],"spared Aurelius");
    assert.match(next[5],/spared Aurelius/);
  });

  await t.test("A long unison chant clears the Phase II health bar, dare and controls",async()=>{
    await page.evaluate(()=>{
      RWBDev.loadPreset("varro_phase2");
      place();
      Object.assign(snap().stands,{name:"The Headliner",champion:true,cold:false,
        time:7,chant:1,chantAt:3,lastAt:3,idle:0});
      steps(2);
    });
    for (const [width,height] of [[960,540],[1080,700],[1280,720],[1920,1080],[2560,1080]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const layout=await page.evaluate(()=>{
        steps(1);
        const rect=id=>document.getElementById(id).getBoundingClientRect();
        const tag=rect("chant"), game=rect("game");
        const blocked=["boss-bar","dare","stand-rule","salute","band-cue","rwb-dev-quickbar"].filter(id=>{
          const box=rect(id);
          return box.width && box.left<tag.right && box.right>tag.left && box.top<tag.bottom && box.bottom>tag.top;
        });
        return [snap().stands.current?.voice,tag.width>0,(tag.bottom-game.top)/game.height,blocked];
      });
      assert.equal(layout[0],"All Rome");
      assert.ok(layout[1] && layout[2]<.27,width+"px "+JSON.stringify(layout));
      assert.deepEqual(layout[3],[]);
    }
    await page.setViewportSize({width:1080,height:700});
  });

  await t.test("Crowd volume and reduced motion persist independently of music and saves",async()=>{
    await page.evaluate(()=>{enter("cassia");steps(58);});
    await page.click("#btn-pause");
    await page.locator("#crowd-volume").press("Home");
    await page.locator("#reduce-motion").check();
    const sound=await page.evaluate(()=>{
      GS_AUDIO.setMuted(false);
      GS_AUDIO.setMusicMuted(true);
      const start=voicesStarted;
      GS_AUDIO.react("roar");
      const off=voicesStarted-start;
      GS_AUDIO.setCrowdVolume(.5);
      GS_AUDIO.react("chant",1,true);
      const on=voicesStarted-start;
      return [off,on];
    });
    assert.equal(sound[0],0);
    assert.ok(sound[1]>=6);
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(()=>__GS_DEBUG.mode()),"fight");
    await page.reload();
    await ready();
    assert.deepEqual(await page.evaluate(()=>[document.querySelector("#crowd-volume").value,
      document.querySelector("#reduce-motion").checked,document.body.classList.contains("low-motion")]),["0",true,true]);
  });

  await t.test("Reset and reload leave all normal storage bytes untouched",async()=>{
    await page.evaluate(()=>RWBDev.resetSandbox());
    await page.reload();
    await ready();
    assert.deepEqual(await page.evaluate(keys=>keys.map(k=>__RWB_DEV_STORAGE__.rawGet(k)),untouched),
      untouched.map(k=>"untouched-"+k));
    assert.deepEqual(errors,[]);
  });
});
