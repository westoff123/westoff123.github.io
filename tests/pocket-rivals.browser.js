// CHROMIUM_PATH=/usr/bin/chromium node --test tests/pocket-rivals.browser.js
// All routes are local unless POCKET_LIVE_SITE=1 is explicitly set.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium}=require("playwright");

const live=process.env.POCKET_LIVE_SITE==="1";
const site="https://westoff123.github.io";
const arcade=site+"/pocket-rivals/";
const games=["puck","flash","dash","stars","aim","echo"];
const state=(page,name)=>page.locator('#arena[data-state="'+name+'"]').waitFor();

async function checkMenu(page) {
  await page.locator("#cup").waitFor();
  const ids=await page.locator("button[data-game]").evaluateAll(buttons=>
    buttons.map(b=>b.dataset.game).sort());
  assert.deepEqual(ids,[...games].sort());
  const overflow=await page.evaluate(async()=>{
    await document.fonts.ready;
    return document.documentElement.scrollWidth-document.documentElement.clientWidth;
  });
  assert.equal(overflow,0,"horizontal overflow at "+page.viewportSize().width+"px");
}

async function start(page,selector) {
  await page.tap(selector);
  await state(page,"ready");
  await page.tap('button[data-ready="0"]');
  await state(page,"ready");
  await page.tap('button[data-ready="1"]');
  await state(page,"play");
}

async function dragBothPaddles(page) {
  const session=await page.context().newCDPSession(page);
  const viewport=()=>page.evaluate(()=>[scrollX,scrollY,visualViewport.scale]);
  const before=await viewport();
  const box=await page.locator("#field").boundingBox();
  const finger=(id,x,y)=>({id,x:box.x+box.width*x,y:box.y+box.height*y});
  const touch=(type,touchPoints)=>session.send("Input.dispatchTouchEvent",{type,touchPoints});
  try {
    // One gesture, two independently moving fingers. A leaked pinch will
    // zoom the page or cancel the pointers instead of steering both paddles.
    await touch("touchStart",[finger(1,.5,.25),finger(2,.5,.75)]);
    await touch("touchMove",[finger(1,.33,.2),finger(2,.67,.8)]);
    await touch("touchMove",[finger(1,.18,.15),finger(2,.82,.85)]);
    // Check the visible coral and cyan bars in the two outer lanes using
    // logical field coordinates, independent of the backing pixel density.
    await page.waitForFunction(()=>{
      const canvas=document.querySelector("#field");
      const ctx=canvas.getContext("2d");
      const pixel=(x,y)=>ctx.getImageData(x*canvas.width/360,y*canvas.height/640,1,1).data;
      const [r,g]=pixel(90,79);
      const [red,green,blue]=pixel(270,561);
      return r>200 && g<150 && red<150 && green>170 && blue>170;
    },null,{timeout:1200});
    assert.deepEqual(await viewport(),before);
  } finally {
    await touch("touchEnd",[]);
    await session.detach();
  }
}

async function pauseOnHide(page) {
  // Headless tabs can all stay visible. Model the browser hiding this tab.
  await page.evaluate(()=>{
    Object.defineProperties(document,{
      hidden:{value:true,configurable:true},
      visibilityState:{value:"hidden",configurable:true}
    });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
    delete document.visibilityState;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await state(page,"paused");
  await page.tap("#resume");
  await state(page,"play");
}

test("Pocket Rivals on one screen",async t=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH,
    ...(live && process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{})
  });
  t.after(()=>browser.close());
  const errors=[];
  async function open(width,height,mobile) {
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
    page.setDefaultTimeout(live?20000:8000);
    page.on("pageerror",err=>errors.push(err.message));
    await page.route("**/*",route=>{
      const url=new URL(route.request().url());
      if (url.origin!==site) return route.abort();
      if (live) return route.continue();
      const file=path.join(__dirname,"..",url.pathname,url.pathname.endsWith("/")?"index.html":"");
      return route.fulfill({path:file});
    });
    return page;
  }

  await t.test("mobile shortcut, homepage feature and menu at narrow, wide and landscape sizes",async()=>{
    const phone=await open(320,568,true);
    await phone.goto(site+"/");
    assert.equal(await phone.getAttribute(".rivals-shortcut","href"),"pocket-rivals/");
    await phone.tap(".rivals-shortcut");
    await phone.waitForURL(arcade);
    for (const [width,height] of [[320,568],[375,667],[430,932],[844,390]]) {
      await phone.setViewportSize({width,height});
      await checkMenu(phone);
    }
    await phone.close();
    const desktop=await open(1440,900,false);
    await desktop.goto(site+"/");
    await desktop.click("#pocket-rivals .play");
    await desktop.waitForURL(arcade);
    await checkMenu(desktop);
    await desktop.close();
  });

  const phone=await open(390,844,true);
  let inMenu=false;
  for (const id of [...games,"cup"]) {
    await t.test(id+" needs two ready taps and supports pause and quit",async()=>{
      // Reuse the same session after a successful quit, but isolate failures.
      if (!inMenu) await phone.goto(arcade);
      await phone.tap("#local");
      inMenu=false;
      await start(phone,id==="cup"?"#cup":'button[data-game="'+id+'"]');
      if (id==="puck") await dragBothPaddles(phone);
      if (id==="stars") await pauseOnHide(phone);
      await phone.tap("#pause");
      await state(phone,"paused");
      await phone.tap("#quit");
      await checkMenu(phone);
      inMenu=true;
    });
  }
  assert.deepEqual(errors,[]);
});
