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

async function start(phones) {
  await wait(phones,"ready");
  await both(phones,p=>p.tap("#net-ready"));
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
        const r=await store.send(JSON.parse(req.postData()),req.headers().origin,"/api/duel");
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

  await t.test("join by code, play Bullseye, reload the score and leave",async t=>{
    const {phones,code}=await openRoom(t,"aim");
    const [host,guest]=phones;
    await guest.goto(arcade);
    await guest.tap("#join");
    await guest.fill("#code",code.toLowerCase());
    assert.equal(await guest.inputValue("#code"),code);
    await guest.tap("#code-form button.primary");
    await start(phones);
    await wait(phones,"play");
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
    await host.tap("#next");
    await wait(phones,"ready");
    assert.deepEqual(await scores(phones),before);
    await leave(phones);
  });

  await t.test("invite link, Puck Rush match and a fresh Hazard Dash rematch",async t=>{
    const {phones}=await openRoom(t,"puck");
    const [host,guest]=phones;
    await guest.goto(host.url());
    // An untouched first serve always misses the centered paddle. Even with
    // alternating winners, five points must finish a first-to-three match.
    for (let point=1;point<=5;point++) {
      await start(phones);
      await both(phones,p=>p.locator('#duel:is([data-state="point"],[data-state="result"])').waitFor());
      const score=await scores(phones);
      assert.equal(score[0]+score[1],point);
      if (score.includes(3)) break;
      assert.ok(point<5);
      await host.tap("#next");
    }
    await wait(phones,"result");
    assert.ok(await guest.isHidden("#rematch"));
    await host.selectOption("#pick-next","dash");
    await host.tap("#rematch");
    await wait(phones,"ready");
    assert.deepEqual(await scores(phones),[0,0]);
    await both(phones,async p=>assert.match(await p.innerText("#duel"),/Hazard Dash/i));
    await start(phones);
    await wait(phones,"point");
    assert.deepEqual(await scores(phones),[0,0],"both runners hit the first hurdle");
    await leave(phones);
  });
  assert.deepEqual(errors,[]);
});
