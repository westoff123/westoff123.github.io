const {test}=require("node:test");
const assert=require("node:assert/strict");
const {createRelay}=require("../pocket-rivals/relay.mjs");

function phone(me,reduced=false,seed=0) {
  const sent=[],sounds=[];
  const game=createRelay({me,reduced,seed,send:s=>sent.push(s),sound:s=>sounds.push(s)});
  function play(seconds,rate=120) {
    for (let i=0;i<Math.round(seconds*rate);i++) game.tick(1/rate);
  }
  return {game,sent,sounds,play};
}
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,actual+" vs "+expected);

test("only the receiver plays a serve, even with duplicate, late and out-of-order deliveries",()=>{
  const a=phone(0),b=phone(1);
  const serve={turn:0,player:1,x:180,vx:-130};
  for (const p of [a,b]) {
    p.play(2);
    for (let i=0;i<12;i++) {
      p.game.receive(serve);
      p.play(.25);
    }
  }
  assert.deepEqual(a.sent,[]);
  assert.deepEqual(a.sounds,[]);
  assert.deepEqual(b.sent,[{turn:0,miss:true}]);
  a.game.receive({...serve,turn:2,player:1});
  a.game.receive({...serve,turn:1,player:0});
  a.play(2);
  assert.deepEqual(a.sent,[]);
});

test("a return mirrors at the blade and both phones play the same power exactly once",()=>{
  for (const [seed,power] of ["rocket","hook","freeze"].entries()) {
    const a=phone(0,false,seed),b=phone(1,true,seed);
    const first={turn:0,player:0,x:92,vx:0};
    for(const p of [a,b]) p.game.receive(first);
    a.game.down(0,92);
    a.play(.65);
    assert.deepEqual(a.sounds,["stick"]);
    assert.equal(a.sent.length,1);
    const reply=a.sent[0];
    assert.equal(reply.turn,0);
    close(reply.x,268);
    close(reply.vx,-34);
    const second={...reply,turn:1,player:1};
    for(const p of [a,b]) {
      p.game.receive(second);
      p.play(.28);
      p.game.receive(second);
      p.play(.26);
      assert.deepEqual(p.sounds,["stick",power]);
    }
    assert.equal(a.sent.length,1);
    assert.equal(b.sent.length,0);
  }
});

test("the end boards kick a wide miss back without awarding a goal",()=>{
  for(const x of [18,74,286,342]) {
    // Use the rocket side for both post shots so Hook can't bend one in.
    const {game,play,sent,sounds}=phone(0,false,x<180?2:0);
    game.receive({turn:1,player:0,x,vx:0});
    play(2);
    assert.equal(sent.length,1);
    assert.equal(sent[0].turn,1);
    assert.equal(sent[0].miss,undefined);
    assert.ok(sent[0].x>=18 && sent[0].x<=342);
    assert.equal(sounds.filter(s=>s==="board").length,1);
  }
});

test("Rocket shortens flight time, Hook bends toward center and Freeze cuts blade reach for one shot",()=>{
  // At turn 1 the same left-side shot hits a different gate for each seed.
  function run(seed,x) {
    const p=phone(0,false,seed);
    p.game.receive({turn:1,player:0,x:92,vx:0});
    p.game.down(0,x);
    p.play(.79);
    return p;
  }
  const rocket=run(2,128),hook=run(0,180),freeze=run(1,128);
  assert.ok(rocket.sounds.includes("rocket"));
  assert.ok(hook.sounds.includes("hook"));
  assert.ok(freeze.sounds.includes("freeze"));
  assert.equal(rocket.sent.length,1);
  assert.ok(!rocket.sent[0].miss);
  assert.deepEqual(hook.sent,[]);
  assert.deepEqual(freeze.sent,[]);
  hook.play(.26);
  freeze.play(.26);
  close(hook.sent[0].x,168);
  assert.deepEqual(freeze.sent,[{turn:1,miss:true}]);
  const saved=run(1,92);
  saved.play(.24);
  assert.ok(!saved.sent[0].miss);
  saved.game.receive({turn:3,player:0,x:180,vx:0});
  saved.game.down(0,216);
  saved.play(1);
  assert.equal(saved.sent.length,2);
  assert.ok(!saved.sent[1].miss);
});

test("a newer incoming shot replaces an unfinished flight without a duplicate hit",()=>{
  const {sent,game,play}=phone(1);
  game.receive({turn:0,player:1,x:180,vx:130});
  game.key(1,1);
  play(.13);
  game.key(1,0);
  play(.55);
  assert.equal(sent.length,1);
  assert.ok(!sent[0].miss);
  game.receive({turn:2,player:1,x:180,vx:0});
  game.receive({turn:1,player:0,x:310,vx:0});
  play(4);
  assert.deepEqual(sent.slice(1),[{turn:2,miss:true}]);
});

test("a lateral sweep produces a harder slap shot than waiting in the same spot",()=>{
  function strike(sweep) {
    const p=phone(1);
    p.game.receive({turn:0,player:1,x:180,vx:130});
    p.game.down(1,sweep?180:240);
    p.play(.565);
    p.game.move(1,240);
    p.play(.1);
    return Math.abs(p.sent[0].vx);
  }
  assert.ok(strike(true)>=300);
  assert.ok(strike(false)<200);
});

test("mirrored strikes agree at full speed across frame rates",()=>{
  const replies=[];
  for (const rate of [30,60,120]) for (const me of [0,1]) {
    const sign=me===0?1:-1;
    const {game,play,sent}=phone(me,rate===30);
    game.receive({turn:20,player:me,x:180,vx:sign*135});
    game.down(me,180+sign*87);
    play(1.5,rate);
    assert.equal(sent.length,1);
    const {turn,x,vx}=sent[0];
    assert.equal(turn,20);
    assert.ok(x>=18 && x<=342 && Math.abs(vx)<=400);
    replies.push({x:sign*(x-180),vx:sign*vx});
  }
  for (const value of replies) {
    close(value.x,replies[0].x);
    close(value.vx,replies[0].vx);
  }
});
