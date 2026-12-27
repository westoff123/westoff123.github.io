const {test}=require("node:test");
const assert=require("node:assert/strict");
const {roomStore,website}=require("./odd-duck-db.js");
const {act,addPlayer,card,newGame,view}=require("../odd-duck/game.mjs");
const {words,twists}=require("../odd-duck/words.mjs");
const {seatKey}=require("../odd-duck/room.mjs");

function flock(n=3) {
  const g=newGame();
  const ids=Array.from({length:n},(_,i)=>addPlayer(g,"Duck "+i));
  const move=(id,type,extra={})=>act(g,id,{phase:g.phase,round:g.round,type,...extra});
  return {g,ids,move};
}
test("unique packs, no repeated cards until a pack runs out, one imposter and a new first speaker",()=>{
  assert.equal(new Set(Object.values(words).flat()).size,240);
  assert.equal(new Set(twists).size,16);
  const {g,ids,move}=flock(12);
  assert.throws(()=>addPlayer(g,"Extra duck"),/12/);
  for (const deck of Object.keys(words)) {
    assert.equal(words[deck].length,40);
    move(g.host,"settings",{deck,silly:true,steal:false});
    const seen=new Set();
    for(let i=0;i<40;i++) {
      const {first,twist}=g;
      move(g.host,"start");
      const cards=ids.map(id=>card(g,id));
      assert.equal(cards.filter(c=>c.imposter).length,1);
      assert.deepEqual(cards.find(c=>c.imposter),{imposter:true});
      assert.equal(cards.filter(c=>c.word===g.play.word).length,11);
      assert.deepEqual(new Set(g.play.order),new Set(ids));
      assert.notEqual(first,g.first);
      assert.notEqual(twist,g.twist);
      seen.add(g.play.word);
      move(g.host,"reset");
    }
    assert.deepEqual(seen,new Set(words[deck]));
  }
});
test("host controls, nicknames, stale moves, clue turns, locked ballots and scoring",()=>{
  const {g,ids,move}=flock(2);
  assert.throws(()=>move(g.host,"start"),/three/);
  assert.throws(()=>addPlayer(g,"  duCK   0 "),/taken/);
  assert.throws(()=>addPlayer(g,"  "),/nickname/);
  ids.push(addPlayer(g,"Another"));
  assert.throws(()=>move(ids[1],"start"),/host/);
  move(g.host,"start");
  assert.throws(()=>addPlayer(g,"Late"),/playing/);
  assert.throws(()=>act(g,g.host,{type:"ready",phase:"deal",round:0}),/moved/);
  for (const id of ids) move(id,"ready");
  assert.equal(g.phase,"clue");
  const wrong=ids.find(id=>id!==g.host && id!==g.first);
  assert.throws(()=>move(wrong,"next",{turn:0}),/turn/);
  for(const [turn,id] of g.play.order.entries()){
    move(id,"next",{turn});
    assert.throws(()=>move(id,"next",{turn}),/already/);
  }
  assert.throws(()=>move(g.host,"vote",{target:g.host}),/another/);
  for (const [i,id] of ids.entries()) {
    move(id,"vote",{target:ids[(i+1)%3]});
    assert.throws(()=>move(id,"vote",{target:ids[(i+1)%3]}));
  }
  assert.equal(g.phase,"result");
  assert.equal(g.play.reason,"tie");
  assert.equal(g.scores[g.play.imposter],2);
  const old={...g.scores};
  move(g.host,"start");
  assert.deepEqual(g.scores,old);
  assert.equal(g.round,2);
  assert.equal(view(g,g.host).word,undefined);
});
for(const result of ["caught","wrong","missed","stolen"]) test("votes and scores for "+result,()=>{
  const {g,ids,move}=flock(5);
  const steal=["missed","stolen"].includes(result);
  move(g.host,"settings",{deck:"mix",silly:false,steal});
  move(g.host,"start");
  for (const id of ids) move(id,"ready");
  for (const [turn,id] of g.play.order.entries()) move(id,"next",{turn});
  const imp=g.play.imposter,other=ids.find(x=>x!==imp);
  const accused=result==="wrong"?other:imp;
  for (const id of ids) move(id,"vote",{target:id===accused?ids.find(x=>x!==id):accused});
  assert.throws(()=>card(g,other));
  if(steal) {
    const options=view(g,imp).choices;
    assert.equal(new Set(options).size,6);
    assert.ok(options.includes(g.play.word));
    assert.equal(view(g,other).choices,undefined);
    assert.throws(()=>move(other,"guess",{target:g.play.word}),/imposter/);
    move(imp,"guess",{target:result==="missed"?options.find(x=>x!==g.play.word):g.play.word});
    assert.throws(()=>move(imp,"guess",{target:g.play.word}));
  }
  assert.equal(g.phase,"result");
  assert.equal(g.play.reason,result);
  const escaped=["wrong","stolen"].includes(result);
  for (const id of ids) assert.equal(g.scores[id],id===imp?escaped?2:0:escaped?0:1);
});

async function rooms(t) {
  const {send,db}=await roomStore(t);
  const tokens=Array.from({length:6},seatKey);
  const create=await send({type:"create",name:"Player 0",token:tokens[0]});
  assert.equal(create.headers.get("access-control-allow-origin"),website);
  assert.match(create.headers.get("cache-control"),/no-store/);
  const {code}=await create.json();
  const post=async (i,type,extra={},expected=200)=>{
    const res=await send({type,code,token:tokens[i],...extra});
    const body=await res.json();
    assert.equal(res.status,expected,type+" "+(body.error || ""));
    return body;
  };
  return {post,code,tokens,db,send};
}
test("independent seats, simultaneous joins, secret cards, blind ballots and concurrent scoring",async t=>{
  const {post,tokens}=await rooms(t);
  const everyone=[0,1,2,3,4,5];
  const all=fn=>Promise.all(everyone.map(fn));
  await post(5,"sync",{},403);
  await Promise.all(everyone.slice(1).map(i=>post(i,"join",{name:"Player "+i})));
  const seated=await all(i=>post(i,"sync"));
  const ids=seated.map(x=>x.state.me);
  assert.equal(new Set(ids).size,6);
  assert.equal((await post(4,"join",{name:"Changed"})).state.me,ids[4]);
  const lobby={phase:"lobby",round:0};
  await post(3,"start",lobby,403);
  await post(0,"start",lobby);
  const cards=await all(i=>post(i,"card",{round:1,me:ids[(i+1)%6]}));
  const imp=cards.findIndex(x=>x.card.imposter);
  assert.notEqual(imp,-1);
  const word=cards.find(x=>!x.card.imposter).card.word;
  assert.equal(cards.filter(x=>x.card.word===word).length,5);
  assert.equal(JSON.stringify(cards[imp]).includes(word),false);
  const checkPrivate=data=>{
    const text=JSON.stringify(data);
    assert.ok(!text.includes(word));
    for (const token of tokens) assert.ok(!text.includes(token));
    assert.doesNotMatch(text,/"(word|imposter|play|used|token|choices|seats|counts)"/);
  };
  checkPrivate(await all(i=>post(i,"sync")));
  checkPrivate(await all(i=>post(i,"ready",{phase:"deal",round:1})));
  const clue=await post(0,"sync");
  checkPrivate(clue);
  for(const [turn,id] of clue.state.order.entries()) {
    checkPrivate(await post(ids.indexOf(id),"next",{turn,phase:"clue",round:1}));
  }
  await post(imp,"card",{round:1},409);
  const ballot={round:1,phase:"vote"};
  checkPrivate(await post(imp,"vote",{...ballot,target:ids[(imp+1)%6]}));
  const before=await post((imp+1)%6,"sync");
  assert.equal(before.state.votes,1);
  assert.equal(before.state.voted,false);
  checkPrivate(before);
  await Promise.all(everyone.filter(i=>i!==imp).map(i=>post(i,"vote",{...ballot,target:ids[imp]})));
  for(const {state} of await all(i=>post(i,"sync"))) {
    assert.equal(state.phase,"result");
    assert.equal(state.word,word);
    assert.equal(state.imposter,ids[imp]);
    assert.equal(Object.values(state.scores).reduce((x,y)=>x+y),5);
  }
});
test("host transfer, removal, leaving, disallowed origins and room expiry",async t=>{
  const {db,post,code,send}=await rooms(t);
  const foreign=await send({type:"create",name:"Other",token:seatKey()},"https://other.test");
  assert.equal(foreign.status,403);
  const {state:a}=await post(1,"join",{name:"A"});
  const {state:b}=await post(2,"join",{name:"B"});
  await post(0,"start",{phase:"lobby",round:0});
  await post(1,"takeover",{},409);
  const room=JSON.parse(db.prepare("SELECT data FROM rooms WHERE code=?").get(code).data);
  room.seats[0].seen-=76000;
  db.prepare("UPDATE rooms SET data=? WHERE code=?").run(JSON.stringify(room),code);
  assert.equal((await post(1,"takeover")).state.host,a.me);
  const after=await post(1,"remove",{target:b.me,round:1,phase:"deal"});
  assert.equal(after.state.phase,"lobby");
  await post(2,"sync",{},403);
  assert.equal((await post(1,"leave",{round:1,phase:"lobby"})).left,true);
  const {state}=await post(0,"sync");
  assert.equal(state.host,state.me);
  db.prepare("UPDATE rooms SET expires=0 WHERE code=?").run(code);
  await post(0,"sync",{},404);
});
