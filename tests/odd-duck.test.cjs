const {test}=require("node:test");
const assert=require("node:assert/strict");
const {roomStore,website}=require("./odd-duck-db.js");
const {act,addPlayer,card,clueLimit,newGame,view}=require("../odd-duck/game.mjs");
const {decks,words}=require("../odd-duck/words.mjs");
const {seatKey}=require("../odd-duck/room.mjs");

function flock(n=3) {
  const g=newGame();
  const ids=Array.from({length:n},(_,i)=>addPlayer(g,"Duck "+i));
  const move=(id,type,extra={})=>act(g,id,{phase:g.phase,round:g.round,type,...extra});
  return {g,ids,move};
}
test("unique packs, no repeated cards until a pack runs out, one imposter and a new first speaker",()=>{
  assert.equal(new Set(Object.values(words).flat().map(w=>w.toLowerCase())).size,240);
  assert.equal(Object.keys(words).length,16);
  assert.deepEqual(Object.keys(decks),["mix",...Object.keys(words)]);
  assert.ok(words.groups.includes("A Murder of Crows"));
  assert.ok(words.animals.includes("Jumbo Shrimp"));
  assert.ok(words.emotions.includes("Melancholy"));
  assert.ok(words.fantasy.includes("Unicorn"));
  const {g,ids,move}=flock(12);
  assert.throws(()=>addPlayer(g,"Extra duck"),/12/);
  for (const deck of Object.keys(words)) {
    assert.equal(words[deck].length,15);
    move(g.host,"settings",{deck,steal:false});
    const seen=new Set();
    for(let i=0;i<words[deck].length;i++) {
      const {first}=g;
      move(g.host,"start");
      const cards=ids.map(id=>card(g,id));
      assert.equal(cards.filter(c=>c.imposter).length,1);
      assert.deepEqual(cards.find(c=>c.imposter),{imposter:true,category:decks[deck]});
      assert.ok(cards.every(c=>c.category===decks[deck]));
      assert.equal(cards.filter(c=>c.word===g.play.word).length,11);
      assert.deepEqual(new Set(g.play.order),new Set(ids));
      assert.equal(g.first,g.play.order[0]);
      assert.notEqual(first,g.first);
      seen.add(g.play.word);
      move(g.host,"reset");
    }
    assert.deepEqual(seen,new Set(words[deck]));
  }
});
test("all categories reveals the correct hint and offers six matching choices for every word",()=>{
  const {g,ids,move}=flock();
  move(g.host,"settings",{deck:"mix",steal:true});
  const seen=new Set();
  for(let i=0;i<240;i++) {
    move(g.host,"start");
    const {word,imposter,order,deck}=g.play;
    assert.ok(words[deck].includes(word));
    seen.add(word);
    for (const id of ids) {
      const before=view(g,id);
      assert.equal(before.order,undefined);
      assert.equal(before.word,undefined);
      assert.equal(before.category,decks[deck]);
      assert.equal(card(g,id).category,decks[deck]);
      move(id,"ready");
    }
    for (const [turn,id] of order.entries()) move(id,"next",{turn});
    for (const id of ids) move(id,"vote",{target:id===imposter?ids.find(x=>x!==id):imposter});
    const {choices,category}=view(g,imposter);
    assert.equal(category,decks[deck]);
    assert.equal(new Set(choices).size,6);
    assert.ok(choices.includes(word) && choices.every(w=>words[deck].includes(w)));
    move(imposter,"guess",{target:word});
    assert.equal(view(g,g.host).category,category);
  }
  assert.equal(seen.size,240);
});
test("all seats can start including the imposter, and a rejoin cannot change the order",t=>{
  let value=0;
  t.mock.method(crypto,"getRandomValues",array=>array.fill(value));
  for(const n of [3,6,12]) {
    const firsts=new Set();
    for(let i=0;i<n;i++) {
      const {g,ids,move}=flock(n);
      value=Math.floor((i+0.5)*2**32/n);
      move(g.host,"start");
      firsts.add(g.first);
      assert.equal(g.first,g.play.imposter);
      for(const id of ids) move(id,"ready");
      for(const id of ids) assert.deepEqual(view(structuredClone(g),id).order,g.play.order);
    }
    assert.equal(firsts.size,n);
  }
});
test("an in-progress round with a retired pack can finish, then deal from the new categories",()=>{
  const {g,ids,move}=flock();
  g.options={deck:"chaos",silly:true,steal:true};
  g.twist="Legacy voice instruction";
  g.phase="deal";
  g.round=2;
  g.play={word:"Haunted toaster",imposter:"2",order:ids,turn:0,ready:[],votes:{}};
  assert.equal(card(g,"1").word,"Haunted toaster");
  assert.equal(card(g,"2").word,undefined);
  for(const id of ids) move(id,"ready");
  assert.equal(view(g,"1").twist,undefined);
  assert.equal(view(g,"1").options.silly,undefined);
  for(const [turn,id] of ids.entries()) move(id,"next",{turn});
  for(const id of ids) move(id,"vote",{target:id==="2"?"1":"2"});
  assert.ok(view(g,"2").choices.includes("Haunted toaster"));
  move("2","guess",{target:"Haunted toaster"});
  move("1","start");
  assert.equal(g.scores["2"],2);
  assert.equal(g.options.deck,"mix");
  assert.ok(words[g.play.deck].includes(g.play.word));
});
test("clues stay private through the last guess, then appear in order for one round",()=>{
  const {g,ids,move}=flock(4);
  move(g.host,"settings",{deck:"animals",steal:true});
  move(g.host,"start");
  for (const id of ids) move(id,"ready");
  const {order,imposter,word}=g.play;
  const pending=()=>{
    for (const id of ids) assert.doesNotMatch(JSON.stringify(view(g,id)),/Eureka|papaya|"clues"|"recap"/);
  };
  move(order[0],"next",{turn:0,clue:"  Eureka!  "});
  assert.throws(()=>move(order[0],"next",{turn:0,clue:"replace"}),/already/);
  pending();
  move(order[1],"next",{turn:1,clue:"   \t "});
  move(order[2],"next",{turn:2});
  move(order[3],"next",{turn:3,clue:"   pa\u0000paya  "});
  pending();
  for (const id of ids) move(id,"vote",{target:id===imposter?ids.find(x=>x!==id):imposter});
  assert.equal(g.phase,"guess");
  pending();
  move(imposter,"guess",{target:word});
  const expected=order.map((id,i)=>({id,clue:["Eureka!","","","papaya"][i]}));
  for (const id of ids) assert.deepEqual(view(structuredClone(g),id).recap,expected);
  move(g.host,"start");
  assert.equal(g.play.clues,undefined);
  pending();
});
test("a host can skip but cannot speak for someone else, and blank rounds need no recap",()=>{
  const {g,ids,move}=flock();
  move(g.host,"start");
  for(const id of ids) move(id,"ready");
  for(const [turn,id] of g.play.order.entries()) {
    if (id!==g.host) assert.throws(()=>move(g.host,"next",{turn,clue:"forged"}),/Only the current speaker/);
    for (const clue of ["x".repeat(clueLimit+1),{},42]) {
      assert.throws(()=>move(id,"next",{turn,clue}),e=>e.status===400);
    }
    assert.equal(g.play.turn,turn);
    move(g.host,"next",{turn,clue:""});
  }
  for (const [i,id] of ids.entries()) move(id,"vote",{target:ids[(i+1)%ids.length]});
  assert.equal(g.phase,"result");
  assert.equal(view(g,g.host).recap,undefined);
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
  move(g.host,"settings",{deck:"mix",steal});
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
test("unchanged sync is empty, but seat, presence and move changes are visible",async t=>{
  let now=Date.now();
  t.mock.method(Date,"now",()=>now);
  const {post,code,send,tokens}=await rooms(t);
  const {state:initial}=await post(0,"sync");
  const {state:guest}=await post(1,"join",{name:"Guest"});
  const {state:host}=await post(0,"sync",{version:initial.version});
  assert.notEqual(host.version,initial.version);
  assert.notEqual(host.version,guest.version);
  assert.equal((await post(1,"sync",{version:host.version})).state.me,guest.me);
  const unchanged=async()=>{
    const r=await send({type:"sync",code,token:tokens[1],version:guest.version});
    assert.equal(r.status,204);
    assert.equal(await r.text(),"");
    assert.equal(r.headers.get("access-control-allow-origin"),website);
  };
  await unchanged();
  for (let i=0;i<2;i++) {
    now+=26000;
    await post(0,"sync"); // Older clients still get complete snapshots.
    await unchanged();
  }
  now+=76000;
  const {state:away}=await post(1,"sync",{version:guest.version});
  assert.deepEqual(away.offline,[host.me]);
  await post(0,"sync");
  const {state:back}=await post(1,"sync",{version:away.version});
  assert.deepEqual(back.offline,[]);
  await post(0,"remove",{target:guest.me,round:0,phase:"lobby"});
  await post(1,"sync",{version:back.version},403);
});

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
  const category=decks[Object.keys(words).find(key=>words[key].includes(word))];
  assert.ok(category);
  for(const reply of cards) {
    assert.equal(reply.card.category,category);
    assert.equal(reply.state.category,category);
  }
  assert.equal(cards.filter(x=>x.card.word===word).length,5);
  assert.equal(JSON.stringify(cards[imp]).includes(word),false);
  const checkPrivate=data=>{
    const text=JSON.stringify(data);
    assert.ok(!text.includes(word));
    for (const token of tokens) assert.ok(!text.includes(token));
    assert.doesNotMatch(text,/"(word|imposter|play|used|token|choices|seats|counts|clues|recap)"|TestHint/);
  };
  checkPrivate(await all(i=>post(i,"sync")));
  checkPrivate(await all(i=>post(i,"ready",{phase:"deal",round:1})));
  const clue=await post(0,"sync");
  checkPrivate(clue);
  for(const [turn,id] of clue.state.order.entries()) {
    const step={turn,phase:"clue",round:1,clue:turn===1?"":"TestHint"+id};
    if (id!==ids[0] && step.clue) await post(0,"next",step,403);
    checkPrivate(await post(ids.indexOf(id),"next",step));
    checkPrivate(await post(0,"sync"));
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
    assert.deepEqual(state.recap,clue.state.order.map((id,i)=>({id,clue:i===1?"":"TestHint"+id})));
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
