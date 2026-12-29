// CHROMIUM_PATH=/path/to/chromium node tests/odd-duck.bench.js [repo-root]
// One phone at the end of the speaking order. Other seats submit scripted
// moves to the in-memory worker. Bytes count JSON bodies, excluding headers.
// Simulated browser time. No actual internet requests. Schedule latency only;
// response times in this benchmark do not include network round trips or CPU.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const repo=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const {website,roomStore}=require(path.join(repo,'tests/odd-duck-db.js'));
const origin=Date.now();
async function test(browser, count, phase) {
  const after=[];
  const {send,db}=await roomStore({after:fn=>after.push(fn)});
  const all=Array.from({length:count},(_,i)=>({name:'Player'+String(i+1).padStart(2,'0'), token:(i+1).toString(16).padStart(32,'0')}));
  let code, now=0;
  async function service(data) {
    const real=Date.now;
    Date.now=()=>origin+now;
    try {return await send(data);}finally{Date.now=real;}
  }
  async function move(i,type,extra={}) {
    const res=await service({...all[i],code,type,...extra});
    const body=await res.json();
    assert.equal(res.status,200,JSON.stringify(body.error));
    return body;
  }
  code=(await move(0,'create')).code;
  for(let i=1;i<count;i++) await move(i,'join');
  if (phase==='clue') {
    await move(0,'start',{phase:'lobby',round:0});
    for(let i=0;i<count;i++) await move(i,'ready',{phase:'deal',round:1});
    // Stable fixture. Observe a single waiting guest who always speaks last.
    const row=JSON.parse(db.prepare('SELECT data FROM rooms WHERE code=?').get(code).data);
    row.game.play.order=row.game.players.map(p=>p.id);
    row.game.first=row.game.play.order[0];
    row.game.play.deck='groups';
    row.game.play.word='A Murder of Crows';
    db.prepare('UPDATE rooms SET data=? WHERE code=?').run(JSON.stringify(row),code);
  }
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  let reqBytes=0,resBytes=0,requests=0,noChange=0;
  const dbChanges=()=>db.prepare('SELECT total_changes() AS total').get().total;
  try {
    await p.exposeFunction('setWorkerTime',t=>{now=t;});
    await p.addInitScript(({code,origin,token})=>{
      localStorage.setItem('odd-duck:seat',JSON.stringify({token,code,time:origin}));
      window.writes=0;
      const save=Storage.prototype.setItem;
      Storage.prototype.setItem=function(...args){window.writes++;return save.apply(this,args)};
      // Run one refresh to completion before advancing to the next deadline.
      let id=0,ms=0;
      const pending=new Map();
      Date.now=()=>origin+ms;
      performance.now=()=>ms;
      window.setTimeout=(fn,delay,...args)=>{
        const key=++id;
        pending.set(key,{at:ms+Number(delay||0),fn:()=>fn(...args)});
        return key;
      };
      window.clearTimeout=id=>pending.delete(id);
      window.tick=async t=>{
        let n=0;
        for(;;){
          const next=[...pending].sort((a,b)=>a[1].at-b[1].at)[0];
          if (!next || next[1].at>t)break;
          if(++n>1000)throw Error('infinite loop');
          ms=next[1].at;
          pending.delete(next[0]);
          await window.setWorkerTime(ms);
          await next[1].fn();
        }
        ms=t;
      };
      window.changes=[];
      const observer=new MutationObserver(()=>{
        const heading=document.querySelector('main h1')?.textContent;
        if(heading && window.changes.at(-1)?.heading!==heading)window.changes.push({at:ms,heading});
      });
      observer.observe(document,{childList:true,subtree:true,characterData:true});
    },{code,origin,token:all.at(-1).token});
    await p.route('**/*',async route=>{
      const req=route.request(),u=new URL(req.url());
      if(u.origin===website) return route.fulfill({path:path.join(repo,u.pathname,u.pathname.endsWith('/')?'index.html':'')});
      if(u.pathname!=='/api/room')return route.abort();
      const raw=req.postData();
      const response=await service(JSON.parse(raw)),body=await response.text();
      if (response.status===204) noChange++;
      requests++;reqBytes+=Buffer.byteLength(raw);resBytes+=Buffer.byteLength(body);
      if(!response.ok)errors.push(body);
      return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),...(body?{body}:{})});
    });
    await p.goto(website+'/odd-duck/?room='+code);
    await p.waitForSelector('body[data-screen="'+phase+'"] #app:not([aria-busy])',{timeout:3000});
    const tick=async ms=>{await p.evaluate(t=>window.tick(t),ms);now=ms};
    await tick(0);
    requests=reqBytes=resBytes=noChange=0;
    const initialChanges=dbChanges();
    await p.evaluate(()=>window.writes=0);
    const lags=[];
    if (phase==='lobby') await tick(60000);
    else {
      let event=0;
      const deltas=[3419,4930,4053,3828,5089,4741,4465,5580,3602,3425,4127];
      for(let turn=0;turn<count-1;turn++){
        event+=deltas[turn];
        await tick(event);
        await move(turn,'next',{turn,round:1,phase:'clue',clue:'Sample'});
        await tick(event+3300);
        const changes=await p.evaluate(()=>window.changes);
        const update=changes.find(x=>x.heading.startsWith(all[turn+1].name+' '));
        assert.ok(update,JSON.stringify({turn,event,changes,errors}));
        lags.push(update.at-event);
      }
    }
    const writes=await p.evaluate(()=>window.writes);
    assert.deepEqual(errors,[]);
    assert.ok(requests>0,"the phone should have polled the room");
    const sorted=[...lags].sort((a,b)=>a-b);
    console.log(JSON.stringify({phase,count,elapsedMs:now,requests,noChange,reqBytes,resBytes,totalBodyBytes:reqBytes+resBytes,writes,sqliteChanges:dbChanges()-initialChanges,
      ...(lags.length?{avgDelayMs:Math.round(lags.reduce((a,b)=>a+b,0)/lags.length),medianDelayMs:sorted[Math.floor(sorted.length/2)],maxDelayMs:Math.max(...lags),lags}:{})}));
  } finally {await p.close();after.forEach(fn=>fn());}
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    for(const n of [3,12])await test(b,n,'lobby');
    await test(b,12,'clue');
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
