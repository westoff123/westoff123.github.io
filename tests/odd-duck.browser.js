// CHROMIUM_PATH=/path/to/chromium node --test tests/odd-duck.browser.js
// By default all traffic is local. ODD_DUCK_LIVE_ROOMS=1 uses a disposable
// live room. ODD_DUCK_LIVE_SITE=1 also tests the published Pages frontend.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium}=require("playwright");
const {roomStore,website}=require("./odd-duck-db.js");
const {seatKey}=require("../odd-duck/room.mjs");
const {words,decks}=require("../odd-duck/words.mjs");
const liveSite=!!process.env.ODD_DUCK_LIVE_SITE;
const liveAPI=liveSite || !!process.env.ODD_DUCK_LIVE_ROOMS;
const game=website+"/odd-duck/";
const errors=[];
const onScreen=(p,key)=>p.waitForSelector('body[data-screen="'+key+'"]');
const idle=p=>p.waitForSelector("#app:not([aria-busy])");
async function tap(p,selector) {
  await idle(p);
  // Allow the handoff guard to elapse.
  await p.waitForTimeout(285);
  await p.locator(selector).first().tap();
  await idle(p);
}
const act=(p,key)=>tap(p,'[data-do="'+key+'"]');
const all=(pages,fn)=>Promise.all(pages.map(fn));
const shot=async(p,label)=>{
  if(process.env.DUCK_SHOTS) await p.screenshot({path:path.join(process.env.DUCK_SHOTS,label+".png"),fullPage:true});
};
const names=["Muffin","Socks","Beans"];
async function checkDeal(pages) {
  const cards=await all(pages,async p=>{
    await onScreen(p,"deal");
    await act(p,"flip");
    await p.waitForSelector(".secret");
    assert.equal(await p.innerText(".secret .category strong"),decks.groups);
    return await p.locator(".odd").count()?null:await p.innerText(".secret h1");
  });
  assert.equal(cards.filter(x=>!x).length,1);
  assert.equal(new Set(cards.filter(Boolean)).size,1);
  assert.ok(words.groups.includes(cards.find(Boolean)));
  assert.ok(!(await pages[cards.indexOf(null)].innerText("body")).includes(cards.find(Boolean)));
  return {word:cards.find(Boolean),odd:cards.indexOf(null)};
}

async function firstSpeaker(pages) {
  const names=await all(pages,async p=>{
    await onScreen(p,"clue");
    const first=await p.innerText(".order li:first-child");
    const line=await p.innerText("h1");
    assert.equal(line,first.slice(2)+" goes first!");
    return line;
  });
  assert.equal(new Set(names).size,1);
  return names[0];
}

test("Odd Duck on phones",async t=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH,
    ...(liveAPI && process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{})
  });
  t.after(()=>browser.close());
  const store=liveAPI?null:await roomStore(t);
  async function phone(width=390,dropJoin=false) {
    const p=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
    p.setDefaultTimeout(liveAPI?20000:7500);
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",msg=>{if(msg.type()==="error")console.error(msg.text())});
    p.on("requestfailed",req=>console.error(new URL(req.url()).pathname,req.failure().errorText));
    await p.route("**/*",async route=>{
      const req=route.request(),url=new URL(req.url());
      if (url.origin===website) {
        if (liveSite) return route.continue();
        return route.fulfill({path:path.join(__dirname,"..",url.pathname,url.pathname.endsWith("/")?"index.html":"")});
      }
      if(url.pathname==="/api/room") {
        if (liveAPI) return route.continue();
        const data=JSON.parse(req.postData());
        const r=await store.send(data,req.headers().origin);
        if (dropJoin && data.type==="join") {
          dropJoin=false;
          // Room committed the join but this phone lost the response.
          return route.fulfill({status:200,headers:Object.fromEntries(r.headers),body:""});
        }
        return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),
          ...(r.status===204?{}:{body:await r.text()})});
      }
      return route.abort();
    });
    return p;
  }
  await t.test("site has both games and one phone hides cards and ballots between hands",async()=>{
    const p=await phone(320);
    try {
      await p.goto(website+"/");
      assert.equal(await p.getAttribute(".cover a.play","href"),"gladiator/");
      await p.tap(".party-shortcut");
      await onScreen(p,"home");
      await act(p,"help");
      await p.tap("#popup [data-do=dismiss]");
      await act(p,"pass");
      await act(p,"add");
      await act(p,"delete");
      for (let i=0;i<3;i++) await p.locator(".name-field input").nth(i).fill(names[i]);
      assert.equal(await p.locator("select option").count(),17);
      assert.equal(await p.inputValue("select"),"mix");
      assert.equal(await p.locator("[name=silly]").count(),0);
      await tap(p,"[type=submit]");
      const cards=[];
      let category;
      for(let i=0;i<3;i++) {
        assert.equal(await p.innerText("h1"),"Pass to "+names[i]);
        assert.equal(await p.locator(".secret").count(),0);
        await act(p,"flip");
        const heading=await p.innerText(".secret h1");
        category ??= await p.innerText(".category strong");
        assert.equal(await p.innerText(".category strong"),category);
        if (!await p.locator(".odd").count()) assert.ok(words[Object.keys(decks).find(k=>decks[k]===category)].includes(heading));
        if (i===0) {
          await p.reload();
          await onScreen(p,"deal");
          assert.equal(await p.locator(".secret").count(),0);
          await act(p,"flip");
          assert.equal(await p.innerText(".secret h1"),heading);
        }
        cards.push(await p.locator(".odd").count()?null:heading);
        await act(p,"ready");
      }
      assert.equal(cards.filter(x=>!x).length,1);
      assert.equal(new Set(cards.filter(Boolean)).size,1);
      const first=await firstSpeaker([p]);
      assert.equal(await p.innerText(".category strong"),category);
      await p.evaluate(()=>{window.speechSynthesis.speak=msg=>{window.spoken=msg.text}});
      await act(p,"announce");
      assert.equal(await p.evaluate(()=>window.spoken),first);
      const speakers=[];
      for (let i=0;i<3;i++) {
        speakers.push((await p.innerText(".order .now")).slice(2));
        assert.equal(await p.inputValue("#clue-word"),"");
        assert.equal(await p.locator(".recap, .twist").count(),0);
        assert.ok(await p.isEnabled("[data-do=next]"));
        if (i===0) {
          await p.fill("#clue-word","  <b>Pond</b>  ");
          await p.press("#clue-word","Enter");
          await idle(p);
          await p.reload();
          await onScreen(p,"clue");
        } else {
          if (i===2) await p.fill("#clue-word","Feathers");
          await act(p,"next");
        }
      }
      for (let i=0;i<3;i++) {
        await onScreen(p,"vote");
        assert.equal(await p.innerText("h1"),"Pass to "+names[i]);
        assert.equal(await p.locator(".ballot").count(),0);
        await act(p,"hand");
        await tap(p,'[data-do=pick][data-id="'+((i+1)%3+1)+'"]');
        await act(p,"vote");
      }
      assert.match(await p.innerText("main"),/tie lets the imposter escape/);
      assert.deepEqual(await p.locator(".recap strong").allTextContents(),speakers);
      assert.deepEqual(await p.locator(".recap bdi").allTextContents(),["<b>Pond</b>","Feathers"]);
      assert.equal(await p.locator(".recap bdi b").count(),0);
      assert.equal(await p.innerText(".recap li:nth-child(2)>small"),"No typed clue");
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
      await act(p,"start");
      await onScreen(p,"deal");
      assert.equal(await p.locator(".secret").count(),0);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
      await act(p,"manage");
      await act(p,"abort");
      await act(p,"reset");
      await tap(p,"[type=submit]");
      await onScreen(p,"deal");
      const saved=await p.evaluate(()=>JSON.parse(sessionStorage.getItem("odd-duck:pass")));
      assert.equal(saved.round,3);
      assert.equal(Object.values(saved.scores).reduce((x,y)=>x+y),2);
    } finally {await p.close()}
  });
  if (!liveAPI) await t.test("host timeout and takeover keep the same clue input and selection",async()=>{
    const p=await phone();
    try {
      const tokens=names.map(seatKey);
      let code;
      async function post(i,type,move={}) {
        const r=await store.send({token:tokens[i],name:names[i],code,type,...move});
        assert.equal(r.status,200);
        return r.json();
      }
      code=(await post(0,"create")).code;
      await post(1,"join");
      await post(2,"join");
      await post(0,"start",{phase:"lobby",round:0});
      for (let i=0;i<3;i++) await post(i,"ready",{phase:"deal",round:1});
      const {state}=await post(0,"sync");
      const turn=state.order[0]===state.host?1:0;
      if (turn) await post(0,"next",{phase:"clue",round:1,turn:0});
      const token=tokens[state.players.findIndex(player=>player.id===state.order[turn])];
      await p.addInitScript(seat=>localStorage.setItem("odd-duck:seat",JSON.stringify(seat)),{code,token,time:Date.now()});
      await p.goto(game+"?room="+code);
      await p.fill("#clue-word","Feathers");
      const draft=await p.waitForSelector("#clue-word");
      await draft.evaluate(el=>el.setSelectionRange(1,4));
      const room=JSON.parse(store.db.prepare("SELECT data FROM rooms WHERE code=?").get(code).data);
      room.seats[0].seen-=76000;
      store.db.prepare("UPDATE rooms SET data=? WHERE code=?").run(JSON.stringify(room),code);
      await p.evaluate(()=>window.dispatchEvent(new Event("online")));
      await p.waitForSelector("[data-do=takeover]");
      assert.ok(await draft.evaluate(el=>el===document.activeElement && el.selectionStart===1 && el.selectionEnd===4));
      await act(p,"takeover");
      assert.ok(await draft.evaluate(el=>el.isConnected && el.value==="Feathers"));
      assert.ok(await p.isHidden("[data-do=takeover]"));
    } finally {await p.close()}
  });
  await t.test("three phones join by code and link, rejoin, take turns, vote, steal and replay",async()=>{
    const pages=await Promise.all([phone(390),phone(360,!liveAPI),phone(412)]);
    const [host,a,b]=pages;
    try {
      await host.goto(game);
      await act(host,"create");
      await host.fill("[name=player]",names[0]);
      await tap(host,"[type=submit]");
      assert.equal(await host.locator(".form-error").count(),0,await host.innerText("main"));
      await onScreen(host,"lobby");
      const code=await host.innerText(".pin");
      assert.match(code,/^[A-Z]{5}$/);
      assert.equal(host.url(),game+"?room="+code);
      await act(host,"invite");
      await host.waitForSelector("#qr[width]");
      await shot(host,"invite");
      await host.tap("#popup [data-do=dismiss]");
      // Two rapid changes before the first save request returns.
      assert.equal(await host.locator("[name=silly]").count(),0);
      await host.evaluate(()=>{
        document.querySelector('[name=steal]').click();
        const menu=document.querySelector("select");
        menu.value="groups";
        menu.dispatchEvent(new Event("change",{bubbles:true}));
      });
      await idle(host);
      await a.goto(game);
      await act(a,"join");
      await a.fill("#room-code",code.toLowerCase());
      await b.goto(host.url());
      assert.equal(await b.inputValue("#room-code"),code);
      for(const [i,p] of [a,b].entries()){
        await p.fill("[name=player]",names[i+1]);
        if (i===0 && !liveAPI) {
          await tap(p,"[type=submit]");
          assert.match(await p.innerText(".form-error"),/try again/);
        }
        await tap(p,"[type=submit]");
        await onScreen(p,"lobby");
        assert.match(await p.innerText(".guest-settings"),/Groups of Animals.*Last quack/);
      }
      await host.waitForSelector("[data-do=start]:enabled");
      await shot(host,"lobby");
      await act(host,"start");
      const {odd,word}=await checkDeal(pages);
      await shot(pages[odd],"imposter");
      await shot(pages[(odd+1)%3],"word");
      await b.reload();
      await onScreen(b,"deal");
      assert.equal(await b.locator(".secret").count(),0);
      await act(b,"flip");
      assert.equal(await b.innerText(".secret h1"),odd===2?"You’re the imposter!":word);
      await all(pages,p=>act(p,"ready"));
      const first=await firstSpeaker(pages);
      await all(pages,async p=>assert.equal(await p.innerText(".category strong"),decks.groups));
      const orders=await all(pages,p=>p.innerText(".order"));
      assert.equal(new Set(orders).size,1);
      await shot(host,"clue");
      await act(pages[odd],"peek");
      assert.equal(await pages[odd].innerText("#popup .category strong"),decks.groups);
      assert.ok(!(await pages[odd].innerText("#popup")).includes(word));
      await pages[odd].tap("#popup [data-do=dismiss]");
      const speakers=[];
      for(let turn=0;turn<3;turn++){
        await all(pages,p=>p.getByText("Clue "+(turn+1)+" of 3",{exact:true}).waitFor());
        const speaker=await host.innerText("h1");
        if (!turn) assert.match(speaker,/goes first!/);
        const i=names.findIndex(n=>speaker.startsWith(n+" "));
        assert.ok(i>=0);
        speakers.push(names[i]);
        for(const [j,p] of pages.entries()){
          assert.equal(await p.locator("#clue-word").count(),i===j?1:0);
          assert.equal(await p.locator(".recap").count(),0);
        }
        assert.equal(await pages[i].inputValue("#clue-word"),"");
        if (turn!==1) await pages[i].fill("#clue-word",turn===0?"Gathering":"Wild");
        if (!turn) {
          await shot(pages[i],"typed");
          await act(pages[i],"peek");
          await pages[i].tap("#popup [data-do=dismiss]");
          assert.equal(await pages[i].inputValue("#clue-word"),"Gathering");
        }
        await act(pages[i],"next");
      }
      await all(pages,async(p,i)=>{
        await onScreen(p,"vote");
        assert.equal(await p.locator(".recap, #clue-word").count(),0);
        assert.equal(await p.locator(".option").count(),2);
        const target=i===odd?(odd+1)%3:odd;
        await tap(p,'[data-do=pick][data-id="'+(target+1)+'"]');
      });
      // Another player's vote should update the count without replacing
      // the selected button, losing keyboard focus, or resetting the pick.
      const choice=await b.waitForSelector('.option[aria-pressed="true"]');
      await choice.focus();
      await act(host,"vote");
      await b.getByText("1 of 3 votes in",{exact:true}).waitFor();
      assert.ok(await choice.evaluate(el=>el===document.activeElement && el.getAttribute("aria-pressed")==="true"));
      await all([a,b],p=>act(p,"vote"));
      await all(pages,p=>onScreen(p,"guess"));
      assert.equal(await pages[odd].locator(".recap").count(),0);
      for(const [i,p] of pages.entries()) assert.equal(await p.locator(".option").count(),i===odd?6:0);
      for(const s of await pages[odd].locator(".option").allTextContents()) assert.ok(words.groups.includes(s));
      await shot(pages[odd],"last-quack");
      await pages[odd].getByText(word,{exact:true}).tap();
      await act(pages[odd],"guess");
      await all(pages,p=>onScreen(p,"result"));
      await a.reload();
      await onScreen(a,"result");
      await all(pages,async p=>{
        assert.deepEqual(await p.locator(".recap strong").allTextContents(),speakers);
        assert.deepEqual(await p.locator(".recap bdi").allTextContents(),["Gathering","Wild"]);
        assert.equal(await p.innerText(".recap li:nth-child(2)>small"),"No typed clue");
        assert.equal(await p.innerText(".recap .bluff strong"),names[odd]);
      });
      await shot(host,"result");
      const scores=await all(pages,p=>p.innerText("table"));
      assert.equal(new Set(scores).size,1);
      assert.match(await host.innerText("main"),/correct guess stole the win/);
      await act(host,"start");
      const second=await checkDeal(pages);
      assert.notEqual(second.word,word);
      assert.equal(await host.locator(".recap").count(),0);
      await all(pages,p=>act(p,"ready"));
      assert.notEqual(await firstSpeaker(pages),first);
      await act(host,"manage");
      await act(host,"abort");
      await act(host,"reset");
      for (const p of [b,a,host]) {
        await onScreen(p,"lobby");
        await act(p,"manage");
        await act(p,"leave");
        await act(p,"exit");
        await onScreen(p,"home");
      }
      assert.deepEqual(errors,[]);
    } catch(e) {
      for (const p of pages) console.error((await p.innerText("body")).slice(0,480));
      throw e;
    } finally {await all(pages,p=>p.close())}
  });
});
