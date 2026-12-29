const {test}=require("node:test");
const assert=require("node:assert/strict");
const {roomStore}=require("./odd-duck-db.js");
const {seatKey}=require("../odd-duck/room.mjs");

// Fire each move once, without client-side retries. Each batch issues all
// requests before awaiting the results so every seat can read the same revision.
async function fullRoom(t,{simultaneousJoins=false}={}) {
  const {send}=await roomStore(t);
  const seats=Array.from({length:12},(_,i)=>({token:seatKey(),name:"Duck "+i}));
  const created=await send({type:"create",...seats[0]});
  assert.equal(created.status,200);
  const {code}=await created.json();
  async function batch(type,actors,move=()=>({})) {
    const responses=await Promise.all(actors.map(seat=>
      send({type,code,token:seat.token,...move(seat)})));
    const failures=responses.filter(r=>!r.ok);
    assert.equal(failures.length,0,`${type}: ${failures.length}/${actors.length} failed (${failures.map(r=>r.status)})`);
    return Promise.all(responses.map(async r=>(await r.json()).state));
  }
  const join=guests=>batch("join",guests,seat=>({name:seat.name}));
  if (simultaneousJoins) await join(seats.slice(1));
  else for (const guest of seats.slice(1)) await join([guest]);
  const states=await batch("sync",seats);
  const ids=states.map(s=>s.me);
  assert.equal(new Set(ids).size,12);
  for(const [i,state] of states.entries()) {
    assert.equal(state.players.length,12);
    assert.equal(state.players.find(p=>p.id===state.me).name,seats[i].name);
    assert.deepEqual(state.players,states[0].players);
    seats[i].id=state.me;
  }
  return {seats,batch,ids};
}

test("12 phones can join, ready up and vote simultaneously without losing a turn or scoring twice",async t=>{
  const {seats,batch,ids}=await fullRoom(t,{simultaneousJoins:true});
  await batch("start",[seats[0]],()=>({phase:"lobby",round:0}));
  await batch("ready",seats,()=>({phase:"deal",round:1}));
  const [clues]=await batch("sync",[seats[0]]);
  assert.equal(clues.phase,"clue");
  assert.deepEqual(new Set(clues.order),new Set(ids));
  for (const [turn,id] of clues.order.entries()) {
    const speaker=seats.find(s=>s.id===id);
    await batch("next",[speaker],()=>({phase:"clue",round:1,turn,clue:speaker.name}));
  }
  // A circular ballot gives every seat exactly one vote. The resulting tie
  // awards the imposter two points and everyone else zero.
  await batch("vote",seats,seat=>({phase:"vote",round:1,target:ids[(ids.indexOf(seat.id)+1)%ids.length]}));
  const results=await batch("sync",seats);
  for (const state of results) {
    assert.equal(state.phase,"result");
    assert.equal(state.reason,"tie");
    assert.equal(state.imposter,results[0].imposter);
    assert.ok(ids.includes(state.imposter));
    for(const id of ids) {
      assert.equal(state.counts[id],1);
      assert.equal(state.scores[id],id===state.imposter?2:0);
    }
    assert.deepEqual(state.recap,clues.order.map(id=>({id,clue:seats.find(s=>s.id===id).name})));
  }
});

test("simultaneous heartbeats keep every seat online in a full room",async t=>{
  const {seats,batch}=await fullRoom(t);
  let now=Date.now();
  t.mock.method(Date,"now",()=>now);
  for(let i=0;i<3;i++) {
    now+=30000;
    const states=await batch("sync",seats);
    for(const state of states) assert.deepEqual(state.offline,[]);
  }
});
