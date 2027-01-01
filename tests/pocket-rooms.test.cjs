const {test}=require("node:test");
const assert=require("node:assert/strict");
const {roomStore,website}=require("./odd-duck-db.js");
const {seatKey}=require("../odd-duck/room.mjs");
const {handleDuel}=require("../pocket-rivals/service.mjs");
const worker=require("../odd-duck/service/worker.mjs").default;
const {games}=require("../pocket-rivals/games.mjs");

async function match(t,game) {
  const {db,DB,send}=await roomStore(t);
  const tokens=Array.from({length:3},seatKey);
  let code;
  async function move(i,type,args={}) {
    const reply=await handleDuel(DB,{token:tokens[i],type,code,...args});
    const json=JSON.stringify(reply);
    for (const token of tokens) assert.ok(!json.includes(token));
    assert.ok(!("seats" in reply || "deck" in reply));
    return reply;
  }
  const initial=await move(0,"create",{game});
  code=initial.code;
  async function start(round=1) {
    await move(1,"join");
    await Promise.all([0,1].map(i=>move(i,"ready",{round})));
    const view=await move(0,"sync");
    assert.equal(view.phase,"play");
    assert.deepEqual(view.ready,[true,true]);
    return view;
  }
  async function score(round,values) {
    await Promise.all(values.map((value,i)=>move(i,"score",{round,value})));
    return move(1,"sync");
  }
  return {initial,code,move,start,score,db,DB,send,tokens};
}

test("room endpoint protects both seats and isolates identical Odd Duck codes",async t=>{
  const {initial,code,db,DB,move,send,tokens}=await match(t,"echo");
  assert.match(code,/^[A-Z]{5}$/);
  assert.equal(initial.me,0);
  assert.equal(initial.phase,"waiting");
  assert.deepEqual(initial.score,[0,0]);
  assert.deepEqual(initial.done,[false,false]);
  assert.equal(initial.round,1);
  assert.equal(initial.revision,1);
  const request=(data,Origin=website)=>worker.fetch(new Request("https://rooms.test/api/duel",{
    method:"POST",headers:{Origin},body:JSON.stringify(data)
  }),{DB});
  const body={type:"sync",token:tokens[0],code};
  const response=await request(body);
  assert.equal(response.headers.get("access-control-allow-origin"),website);
  assert.deepEqual(await response.json(),initial);
  const same=await request({...body,revision:initial.revision});
  assert.equal(same.status,204);
  assert.equal(await same.text(),"");
  assert.equal((await request({...body,token:tokens[1],revision:initial.revision})).status,403);
  assert.equal((await request(body,"https://other.test")).status,403);
  assert.equal((await request({...body,token:"bad"})).status,400);
  assert.equal((await request({...body,code:"pr:"+code})).status,400);
  assert.equal((await request({...body,type:"create",game:"random"})).status,400);
  assert.equal((await request({...body,token:tokens[1]})).status,403);
  await assert.rejects(move(0,"ready",{round:1}),{status:409});
  assert.deepEqual(await move(0,"join"),initial);

  const joins=await Promise.allSettled([1,2].map(i=>move(i,"join")));
  const guest=joins.findIndex(result=>result.status==="fulfilled")+1;
  assert.equal(joins.filter(result=>result.status==="fulfilled").length,1);
  const joined=joins[guest-1].value;
  assert.equal(joined.me,1);
  assert.equal(joined.phase,"ready");
  assert.deepEqual(await move(guest,"join"),joined);
  await assert.rejects(move(3-guest,"leave"),{status:403});

  const odd=await (await send({type:"create",token:tokens[2],name:"Duck"})).json();
  db.prepare("UPDATE rooms SET code=? WHERE code=?").run(code,odd.code);
  const duck=()=>send({type:"sync",token:tokens[2],code});
  assert.equal((await duck()).status,200);
  assert.deepEqual(await move(guest,"leave"),{left:true});
  await assert.rejects(move(0,"sync"),{status:404});
  assert.equal((await duck()).status,200);
});

test("expired matches cannot be played or rejoined",async t=>{
  const {db,move,code}=await match(t,"flash");
  const key="pr:"+code;
  assert.ok(db.prepare("SELECT expires FROM rooms WHERE code=?").get(key).expires-Date.now()>=30*60*1000);
  db.prepare("UPDATE rooms SET expires=0 WHERE code=?").run(key);
  await assert.rejects(move(1,"join"),{status:404});
  await assert.rejects(move(0,"sync"),{status:404});
  await move(0,"create",{game:"aim"});
  assert.equal(db.prepare("SELECT * FROM rooms WHERE code=?").get(key),undefined);
});

for (const game of ["flash","stars","echo","dash","aim"]) {
  test(game+" validates scores, conceals the first result and counts each point once",async t=>{
    const {move,start,score}=await match(t,game);
    const timed=!["dash","aim"].includes(game);
    const max=timed?60000:game==="dash"?40:100;
    const min=timed?-1:0;
    const active=await start();
    assert.deepEqual(await move(0,"ready",{round:1}),active);
    await assert.rejects(move(0,"score",{value:1}),{status:409});
    for(const value of [max+1,min-1,0.5,"1",null]) {
      await assert.rejects(move(0,"score",{round:1,value}),{status:400});
    }
    await assert.rejects(move(0,"shot",{round:1,turn:0,miss:true}),{status:409});
    const first=await move(0,"score",{round:1,value:max});
    assert.equal(first.winner,null);
    assert.deepEqual(first.done,[true,false]);
    assert.deepEqual(first.values,[null,null]);
    assert.deepEqual((await move(1,"sync")).values,[null,null]);
    assert.deepEqual(await move(0,"score",{round:1,value:max}),first);
    await assert.rejects(move(0,"score",{round:1,value:0}),{status:409});
    const end=await move(1,"score",{round:1,value:max-1});
    assert.equal(end.phase,"point");
    assert.deepEqual(end.values,[max,max-1]);
    assert.equal(end.winner,timed?1:0);
    assert.deepEqual(await move(1,"score",{round:1,value:max-1}),end);
    const next=await Promise.allSettled([0,1].map(i=>move(i,"next",{round:1})));
    assert.equal(next.filter(r=>r.status==="fulfilled").length,1);
    const round2=await move(0,"sync");
    assert.equal(round2.round,2);
    assert.equal(round2.phase,"ready");
    assert.deepEqual(round2.ready,[false,false]);
    assert.notEqual(round2.seed,active.seed);
    await assert.rejects(move(1,"score",{round:1,value:0}),{status:409});
    await start(2);
    const tie=await score(2,[min,min]);
    assert.equal(tie.winner,-1);
    assert.deepEqual(tie.score,end.score);
    await move(1,"next",{round:2});
    await start(3);
    const last=await score(3,[min,max]);
    assert.equal(last.winner,1);
  });
}

test("puck returns require the current player and turn, even for a miss",async t=>{
  const {move,start}=await match(t,"puck");
  const {shot}=await start();
  const i=shot.player;
  assert.equal(shot.turn,0);
  assert.equal(shot.x,180);
  assert.equal(Math.abs(shot.vx),130);
  await assert.rejects(move(i,"score",{round:1,value:1}),{status:409});
  const pass={round:1,turn:0,x:90.125,vx:-210.5};
  await assert.rejects(move(1-i,"shot",pass),{status:409});
  for(const bad of [{x:11},{x:349},{vx:-401},{vx:401},{vx:"0"},{miss:1}]) {
    await assert.rejects(move(i,"shot",{...pass,...bad}),{status:400});
  }
  const sent=await move(i,"shot",pass);
  assert.deepEqual(sent.shot,{turn:1,player:1-i,x:pass.x,vx:pass.vx});
  await assert.rejects(move(i,"shot",pass),{status:409});
  const miss={round:1,turn:1,miss:true};
  await assert.rejects(move(i,"shot",miss),{status:409});
  const point=await move(1-i,"shot",miss);
  assert.equal(point.returns,1);
  assert.equal(point.shot,null);
  assert.equal(point.winner,i);
  await assert.rejects(move(1-i,"shot",miss),{status:409});
  assert.deepEqual(await move(1-i,"sync"),point);
});

test("a goal starts exactly one new serve after the break until someone wins",async t=>{
  const {move,start}=await match(t,"puck");
  let now=Date.now(),active=await start();
  t.mock.method(Date,"now",()=>now);
  for(let round=1;round<=3;round++) {
    // Give the host all three goals regardless of which phone gets the serve.
    if(active.shot.player===0) active=await move(0,"shot",{round,turn:0,x:90,vx:260});
    const miss={round,turn:active.shot.turn,miss:true};
    const end=await move(1,"shot",miss);
    assert.deepEqual(end.score,[round,0]);
    if(round===3) {
      assert.equal(end.phase,"result");
      now+=60000;
      assert.deepEqual(await move(1,"sync"),end);
      break;
    }
    assert.equal(end.phase,"point");
    now+=2199;
    const toss=await move(0,"prank",{round,item:"pie"});
    assert.deepEqual(await move(0,"sync"),toss);
    now++;
    // Race both phones, then let a reconnect trigger the following serve.
    const [a,b]=round===1 ? await Promise.all([move(0,"sync"),move(1,"sync")])
      : [await move(0,"join"),await move(1,"sync")];
    assert.deepEqual(b,{...a,me:1});
    assert.equal(a.revision,toss.revision+1);
    assert.equal(a.round,round+1);
    assert.equal(a.phase,"play");
    assert.deepEqual(a.ready,[true,true]);
    assert.equal(a.shot.turn,0);
    assert.equal(a.shot.x,180);
    assert.equal(a.pranks,undefined);
    assert.deepEqual(a.score,end.score);
    await assert.rejects(move(1,"shot",miss),{status:409});
    active=a;
  }
  const rematch=await move(0,"rematch",{round:3});
  assert.deepEqual(rematch.score,[0,0]);
  assert.equal(rematch.phase,"ready");
  assert.deepEqual(rematch.ready,[false,false]);
});

test("Shuffle Cup advances past a goal but waits for Ready and manual non-puck points",async t=>{
  // Deal Puck Rush first, then Flash Tap.
  const random=crypto.getRandomValues.bind(crypto);
  t.mock.method(crypto,"getRandomValues",array=>array instanceof Uint32Array ? array.fill(0) : random(array));
  const {move,start,score}=await match(t,"cup");
  let now=Date.now();
  t.mock.method(Date,"now",()=>now);
  const {shot}=await start();
  await move(shot.player,"shot",{round:1,turn:0,miss:true});
  now+=2200;
  const next=await move(0,"sync");
  assert.equal(next.game,"flash");
  assert.equal(next.phase,"ready");
  assert.deepEqual(next.ready,[false,false]);
  await start(2);
  const end=await score(2,[250,320]);
  now+=60000;
  assert.equal(end.phase,"point");
  assert.deepEqual(await move(1,"sync"),end);
});

test("each player gets one prop between points and none during play",async t=>{
  const {move,start,score}=await match(t,"aim");
  const toss=(i,item,round=1)=>move(i,"prank",{round,item});
  await assert.rejects(toss(0,"pie"),{status:409});
  await move(1,"join");
  await assert.rejects(toss(1,"anything else"),{status:400});
  await assert.rejects(toss(2,"fish"),{status:403});
  await Promise.all([toss(0,"plunger"),toss(1,"pie")]);
  const breakTime=await move(0,"sync");
  assert.deepEqual(breakTime.pranks,["plunger","pie"]);
  assert.deepEqual(await toss(0,"pie"),breakTime);
  assert.equal((await start()).pranks,undefined);
  await assert.rejects(toss(0,"fish"),{status:409});
  const end=await score(1,[95,32]);
  await Promise.all([toss(1,"fish"),move(0,"next",{round:1})]);
  const next=await toss(0,"pie",2);
  assert.deepEqual(next.score,end.score);
  assert.deepEqual(next.pranks,["pie","fish"]);
  assert.deepEqual((await toss(1,"plunger",2)).pranks,next.pranks);
  assert.equal((await start(2)).pranks,undefined);
  await score(2,[87,87]);
  await assert.rejects(toss(0,"pie",1),{status:409});
});

test("Shuffle Cup replays ties, deals all six challenges and lets the host switch on rematch",async t=>{
  const {move,start,score}=await match(t,"cup");
  let round=1;
  const played=[];
  for(let i=0;i<6;i++) {
    let current=await start(round);
    const game=current.game;
    assert.equal(current.mode,"cup");
    assert.ok(current.seed>0 && current.seed<=0xffffffff);
    played.push(game);
    if (game!=="puck" && i<2) {
      const tie=await score(round,[0,0]);
      assert.equal(tie.winner,-1);
      await move(0,"next",{round});
      current=await start(++round);
      assert.equal(current.game,game);
    }
    // Drive both matches to three wins for the host.
    let end;
    if (game==="puck") {
      if (current.shot.player===0) current=await move(0,"shot",{round,turn:0,x:12,vx:400});
      end=await move(1,"shot",{round,turn:current.shot.turn,miss:true});
    } else {
      end=await score(round,["aim","dash"].includes(game)?[2,1]:[1,2]);
    }
    assert.equal(end.winner,0);
    assert.deepEqual(end.score,[i%3+1,0]);
    if (i%3===2) {
      assert.equal(end.phase,"result");
      await assert.rejects(move(0,"next",{round}),{status:409});
      await assert.rejects(move(1,"rematch",{round}),{status:409});
      await assert.rejects(move(0,"rematch",{round,game:"other"}),{status:400});
      const next=await move(0,"rematch",i===5?{round,game:"echo"}:{round});
      assert.deepEqual(next.score,[0,0]);
      assert.equal(next.mode,i===5?"echo":"cup");
      assert.equal(next.round,round+1);
      await assert.rejects(move(0,"rematch",{round}),{status:409});
    } else {
      assert.equal(end.phase,"point");
      await move(0,"next",{round});
    }
    round++;
  }
  assert.deepEqual(played.sort(),Object.keys(games).sort());
  assert.equal((await start(round)).game,"echo");
});
