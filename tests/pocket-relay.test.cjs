const {test}=require("node:test");
const assert=require("node:assert/strict");
const {createRelay}=require("../pocket-rivals/relay.mjs");

function phone(me,reduced=false) {
  const sent=[],sounds=[];
  const game=createRelay({me,reduced,send:s=>sent.push(s),sound:s=>sounds.push(s)});
  function play(seconds,rate=120) {
    for (let i=0;i<Math.round(seconds*rate);i++) game.tick(1/rate);
  }
  return {game,sent,sounds,play};
}
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,actual+" vs "+expected);

test("puck quips vary between serves and disappear during a live shot",()=>{
  const lines=[];
  const noop=()=>{};
  const ctx=new Proxy({fillText:text=>lines.push(text)},{
    get:(obj,key)=>obj[key]??noop
  });
  const quips=new Set();
  for(const round of [1,2,3]) {
    const game=createRelay({me:0,round,send:noop});
    game.receive({turn:0,player:1,x:180,vx:130});
    game.draw(ctx);
    assert.equal(lines[0],"ON THEIR COURT");
    quips.add(lines[1]);
    lines.length=0;
    game.receive({turn:1,player:0,x:180,vx:130});
    game.draw(ctx);
    assert.deepEqual(lines,[]);
  }
  assert.equal(quips.size,3);
});

test("only the receiver plays a serve, even with duplicate, late and out-of-order deliveries",()=>{
  const a=phone(0),b=phone(1);
  const serve={turn:0,player:1,x:180,vx:-135};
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

test("the mirrored portal message precedes the outgoing bounce and survives an immediate acknowledgement",()=>{
  const a=phone(0),b=phone(1);
  const first={turn:0,player:0,x:255,vx:0};
  for (const p of [a,b]) p.game.receive(first);
  a.game.down(0,180);
  a.game.move(0,235);
  a.play(1.3);
  assert.deepEqual(a.sounds,["hit"]);
  assert.equal(a.sent.length,1);
  const reply=a.sent[0];
  assert.equal(reply.turn,0);
  // One rebound at x=348, then a rotation onto the opposite screen.
  const unfolded=255+reply.vx*510/432;
  assert.ok(unfolded>348);
  close(reply.x,360-(696-unfolded));
  const second={...reply,turn:1,player:1};
  for (const p of [a,b]) p.game.receive(second);
  a.play(2);
  b.play(1.3);
  assert.deepEqual(a.sounds,["hit","bounce"]);
  assert.equal(a.sent.length,1);
  assert.equal(b.sent.length,1);
  assert.equal(b.sent[0].turn,1);
  assert.ok(!b.sent[0].miss);
});

test("a newer incoming shot replaces an unfinished flight without a duplicate hit",()=>{
  const {sent,game,play}=phone(1);
  game.receive({turn:0,player:1,x:180,vx:145});
  game.key(1,1);
  play(.4);
  game.key(1,0);
  play(.9);
  assert.equal(sent.length,1);
  assert.ok(!sent[0].miss);
  game.receive({turn:2,player:1,x:42,vx:0});
  game.receive({turn:1,player:0,x:310,vx:0});
  play(4);
  assert.deepEqual(sent.slice(1),[{turn:2,miss:true}]);
});

test("both orientations and frame rates yield matching portal shots at full speed",()=>{
  const replies=[];
  for (const rate of [30,60,120]) for (const me of [0,1]) {
    const sign=me===0?1:-1;
    const {game,play,sent}=phone(me,rate===30);
    game.receive({turn:20,player:me,x:180,vx:sign*182});
    game.down(me,180+sign*87);
    play(1.5,rate);
    assert.equal(sent.length,1);
    const {turn,x,vx}=sent[0];
    assert.equal(turn,20);
    assert.ok(x>=12 && x<=348 && Math.abs(vx)<=400);
    replies.push({x:sign*(x-180),vx:sign*vx});
  }
  for (const value of replies) {
    close(value.x,replies[0].x);
    close(value.vx,replies[0].vx);
  }
});
