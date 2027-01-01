// CHROMIUM_PATH=/usr/bin/chromium node --test tests/pocket-online.browser.js
// Set POCKET_LIVE_SITE=1 only to run against the published site and rooms.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium}=require("playwright");
const {website,roomStore}=require("./odd-duck-db.js");

const live=process.env.POCKET_LIVE_SITE==="1";
const arcade=website+"/pocket-rivals/";
const both=(phones,fn)=>Promise.all(phones.map(fn));
const wait=(phones,state)=>both(phones,p=>p.locator('#duel[data-state="'+state+'"]').waitFor());

async function scores(phones) {
  const [a,b]=await both(phones,async p=>{
    const labels=await p.locator("#scores b").allTextContents();
    return labels.map(s=>Number(s.match(/\d+/)?.[0]));
  });
  assert.equal(a.length,2);
  assert.deepEqual(a,b,"both phones show the same score");
  return a;
}

async function props(phones,coral,cyan) {
  // Check both displays, including the player who didn't initiate the throw.
  const selector=".mascots"+(coral?'[data-coral="'+coral+'"]':"")+
    (cyan?'[data-cyan="'+cyan+'"]':"");
  await both(phones,async(p,i)=>{
    await p.locator(selector).waitFor();
    const buttons=p.locator("button[data-throw]");
    assert.deepEqual((await buttons.evaluateAll(bs=>bs.map(b=>b.dataset.throw))).sort(),
      ["fish","pie","plunger"]);
    assert.equal(await p.locator("button[data-throw]:disabled").count(),(i?cyan:coral)?3:0);
  });
}

async function start(phones) {
  await wait(phones,"ready");
  await both(phones,p=>p.tap("#net-ready"));
}

// Each phone starts its own countdown when its Ready reply arrives. Time
// taps from that phone's first live frame, even if its rival is still counting.
async function runDash(p,i) {
  await p.waitForFunction(()=>document.querySelector("#duel").dataset.state==="play");
  const field=await p.locator("#net-field").boundingBox();
  const tap=x=>p.touchscreen.tap(field.x+x*field.width,field.y+.9*field.height);
  await p.waitForTimeout(820);
  await tap(.75); // Both runners jump over the rubber duck.
  if(i===0) {
    await p.waitForTimeout(1180);
    await tap(.25); // Only Coral ducks under the first flyer.
  }
}

async function leave([host,guest]) {
  await host.tap("#exit");
  await host.tap("#leave");
  await host.locator("#menu").waitFor();
  await guest.tap("#back-menu");
  await both([host,guest],async p=>{
    await p.locator("#menu").waitFor();
    assert.equal(p.url(),arcade);
  });
}

test("Pocket Rivals on two separate phones",async t=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH,
    ...(live && process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{})
  });
  t.after(()=>browser.close());
  const store=live?null:await roomStore(t);
  const errors=[];
  let droppedGoal=false;
  async function phone(width,height) {
    // newPage creates a fresh browser context, including independent seat storage.
    const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
    p.setDefaultTimeout(live?20000:8000);
    p.on("pageerror",err=>errors.push(err.message));
    await p.route("**/*",async route=>{
      const req=route.request(),url=new URL(req.url());
      if (url.origin!==website && url.pathname!=="/api/duel") return route.abort();
      if (live) return route.continue();
      if (url.pathname==="/api/duel") {
        const data=JSON.parse(req.postData());
        const r=await store.send(data,req.headers().origin,"/api/duel");
        // The second goal was committed, but the scoring response was lost.
        // A retry must neither award it twice nor freeze the next serve.
        if(!droppedGoal && data.type==="shot" && data.miss && data.round===2 && r.ok) {
          droppedGoal=true;
          return route.abort();
        }
        return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),
          ...(r.status===204?{}:{body:await r.text()})});
      }
      const file=path.join(__dirname,"..",url.pathname,url.pathname.endsWith("/")?"index.html":"");
      return route.fulfill({path:file});
    });
    return p;
  }

  async function openRoom(t,game) {
    const phones=await Promise.all([phone(390,844),phone(360,740)]);
    const [host]=phones;
    t.after(async()=>{
      // Also release a disposable room if a later assertion failed.
      if (await host.isVisible("#exit")) {
        if (!await host.isVisible("#leave")) await host.tap("#exit");
        await host.tap("#leave");
        await host.locator("#menu").waitFor();
      }
      await both(phones,p=>p.close());
    });
    await host.goto(arcade);
    await host.tap('[data-game="'+game+'"]');
    const code=(await host.innerText("#pin")).trim();
    assert.match(code,/^[A-Z]{5}$/);
    assert.equal(host.url(),arcade+"?room="+code);
    return {phones,code};
  }

  await t.test("join by code, trade pranks, play Bullseye and reload the score",async t=>{
    const {phones,code}=await openRoom(t,"aim");
    const [host,guest]=phones;
    await guest.goto(arcade);
    await guest.tap("#join");
    await guest.fill("#code",code.toLowerCase());
    assert.equal(await guest.inputValue("#code"),code);
    await guest.tap("#code-form button.primary");
    await wait(phones,"ready");
    await props(phones);
    await Promise.all([host.tap('[data-throw="pie"]'),guest.tap('[data-throw="fish"]')]);
    await props(phones,"pie","fish");
    assert.deepEqual(await scores(phones),[0,0]);
    await Promise.all([
      host.waitForResponse(r=>new URL(r.url()).pathname==="/api/duel" &&
        r.request().method()==="POST" && r.request().postDataJSON().type==="ready"),
      host.tap("#net-ready")
    ]);
    await host.locator("#net-ready:disabled").waitFor();
    await props(phones,"pie","fish");
    await guest.tap("#net-ready");
    await wait(phones,"play");
    await both(phones,async p=>assert.equal(await p.locator("button[data-throw]:visible").count(),0));
    // A random starting angle can make either phone win, or produce a tie.
    // Check the visible totals against the two submitted accuracy values.
    const [a,b]=await both(phones,async(p,i)=>{
      if (i) await p.waitForTimeout(300);
      const [submission]=await Promise.all([
        p.waitForRequest(req=>new URL(req.url()).pathname==="/api/duel" &&
          req.method()==="POST" && req.postDataJSON().type==="score"),
        p.tap("#net-field")
      ]);
      return submission.postDataJSON().value;
    });
    await wait(phones,"point");
    const before=await scores(phones);
    assert.deepEqual(before,[Number(a>b),Number(b>a)]);
    await guest.reload();
    await wait(phones,"point");
    assert.deepEqual(await scores(phones),before);
    await props(phones);
    // Force both clicks into the same task, before the prank request can
    // finish. The next point must still open and carry the prank with it.
    await host.evaluate(()=>{
      document.querySelector('[data-throw="plunger"]').click();
      document.querySelector("#next").click();
    });
    await wait(phones,"ready");
    await props(phones,"plunger");
    assert.deepEqual(await scores(phones),before);
    await leave(phones);
  });

  await t.test("a touch save sends one playable return to the other phone",async t=>{
    const {phones}=await openRoom(t,"puck");
    await phones[1].goto(phones[0].url());
    await wait(phones,"ready");
    await both(phones,async p=>assert.deepEqual(
      await p.locator("[data-power]").evaluateAll(nodes=>nodes.map(n=>n.dataset.power)),
      ["rocket","hook","freeze"]));
    const returns=[];
    const watch=(p,turn)=>p.waitForResponse(async response=>
      new URL(response.url()).pathname==="/api/duel" && response.status()===200 &&
      (await response.json()).shot?.turn===turn).then(response=>response.json());
    const [views]=await Promise.all([
      both(phones,async(p,i)=>{
        p.on("request",req=>{
          if(new URL(req.url()).pathname!=="/api/duel" || req.method()!=="POST") return;
          const {type,turn,miss,x,vx}=req.postDataJSON();
          if(type==="shot" && turn===0) returns.push({i,miss,x,vx});
        });
        const {shot}=await watch(p,0);
        const reply=watch(p,1);
        if(shot.player===i) {
          // The first defender always faces up on their own phone.
          await p.waitForFunction(()=>document.querySelector("#duel").dataset.state==="play");
          const field=await p.locator("#net-field").boundingBox();
          const x=180+Math.sign(shot.vx)*75;
          await p.touchscreen.tap(field.x+field.width*x/360,field.y+field.height*.88);
        }
        const view=await reply;
        assert.equal(view.shot.player,1-shot.player);
        assert.deepEqual(view.score,[0,0]);
        return view.shot;
      }),
      start(phones)
    ]);
    assert.deepEqual(views[0],views[1]);
    assert.equal(returns.length,1);
    const [{i,miss,x,vx}]=returns;
    assert.equal(i,1-views[0].player);
    assert.ok(!miss && Number.isFinite(x) && Number.isFinite(vx));
    assert.equal(x,views[0].x);
    assert.equal(vx,views[0].vx);
    await leave(phones);
  });

  await t.test("Puck Rush auto-serves until a player reaches three, then waits for a rematch",async t=>{
    const {phones}=await openRoom(t,"puck");
    const [host,guest]=phones;
    await guest.goto(host.url());
    await start(phones);
    // Ready is tapped only for the initial serve. The untouched paddles
    // always miss, so three to five goals must finish the match.
    for (let point=1;point<=5;point++) {
      await both(phones,async(p,i)=>{
        await p.waitForFunction(expected=>{
          const phase=document.querySelector("#duel").dataset.state;
          const total=[...document.querySelectorAll("#scores b")].reduce((sum,b)=>sum+Number(b.textContent),0);
          return (phase==="point" || phase==="result") && total===expected;
        },point);
        assert.ok(await p.isHidden("#next"),"a goal should never need a Next tap");
        if(point===1 && i===0) await p.tap('[data-throw="pie"]');
      });
      const score=await scores(phones);
      assert.equal(score[0]+score[1],point);
      if (score.includes(3)) break;
      assert.ok(point<5);
      await both(phones,p=>p.locator('#duel:is([data-state="count"],[data-state="play"])').waitFor());
    }
    await wait(phones,"result");
    if(!live) assert.ok(droppedGoal);
    assert.ok(await guest.isHidden("#rematch"));
    const finalScore=await scores(phones);
    await host.selectOption("#pick-next","dash");
    await guest.tap('[data-throw="fish"]');
    await props(phones,null,"fish");
    assert.equal(await host.inputValue("#pick-next"),"dash");
    assert.deepEqual(await scores(phones),finalScore);
    await host.tap("#rematch");
    await wait(phones,"ready");
    assert.deepEqual(await scores(phones),[0,0]);
    await both(phones,async p=>{
      const rules=await p.innerText("#lounge");
      for(const term of [/Hazard Dash/i,/duck/i,/jump/i,/40/]) assert.match(rules,term);
    });
    await start(phones);
    await wait(phones,"point");
    assert.deepEqual(await scores(phones),[0,0],"both runners hit the first hurdle");
    await host.tap("#next");
    await start(phones);
    await both(phones,runDash);
    await wait(phones,"point");
    assert.deepEqual(await scores(phones),[1,0]);
    await both(phones,async p=>assert.match(await p.innerText("#lounge .stats"),/Coral 2 cleared .* Cyan 1 cleared/));
    await leave(phones);
  });
  assert.deepEqual(errors,[]);
});
