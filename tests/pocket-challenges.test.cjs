const {test}=require("node:test");
const assert=require("node:assert/strict");
const {challenge,seeded,padCenter,shuffled}=require("../pocket-rivals/games.mjs");

function play(id,me,random=()=>0) {
  const results=[];
  const game=challenge(id,{me,random,sound(){},finish:v=>results.push(v),point:i=>results.push(i)});
  const tick=ms=>{for(let t=0;t<ms;t+=5)game.tick(.005);};
  const tap=(i,k=0)=>game.down(i,...padCenter(k,id==="echo"?2:3));
  return {tick,tap,results};
}

test("the same seed produces identical timed attempts on each phone",()=>{
  for(const id of ["aim","flash","echo","stars"]) {
    const values=[0,1].map(i=>{
      const {tick,tap,results}=play(id,i,seeded(913));
      tick(3600);
      for(let k=0;k<8;k++) {tap(i,k%4);tick(120);}
      tick(16000);
      assert.equal(results.length,1);
      return results[0];
    });
    assert.equal(values[0],values[1]);
  }
  for(let seed=1;seed<=100;seed++)assert.equal(new Set(shuffled(seeded(seed))).size,6);
});

test("Flash Tap penalizes an early tap, allows ties, and records reaction time only",()=>{
  const local=play("flash");
  local.tap(0);local.tick(100);
  assert.deepEqual(local.results,[1]);
  const tie=play("flash");
  tie.tick(1400);tie.tap(0);tie.tap(1);tie.tick(10);
  assert.deepEqual(tie.results,[-1]);
  const solo=play("flash",0);
  solo.tick(1430);solo.tap(0);solo.tap(0);solo.tick(4000);
  assert.deepEqual(solo.results,[230]);
});

test("Star Grab blocks taps during bomb penalty and awards the sixth star once",()=>{
  const {tap,tick,results}=play("stars",1);
  tap(1,3);
  for(const k of [0,1,0,1,0,1]) tap(1,k);
  assert.deepEqual(results,[]);
  tick(420);
  for(const k of [0,1,0,1,0,1]) tap(1,k);
  tick(1000);
  assert.deepEqual(results,[420]);
});

test("Echo Race ignores playback taps and resets a wrong sequence",()=>{
  const {tap,tick,results}=play("echo",0);
  for(const k of [0,1,0,1,0]) tap(0,k);
  tick(3300);tap(0,0);tap(0,3);tick(450);
  assert.deepEqual(results,[]);
  for(const k of [0,1,0,1,0]) tap(0,k);
  assert.deepEqual(results,[550]);
});

test("Bullseye waits for both shots and locks a player's first tap",()=>{
  const {tap,tick,results}=play("aim");
  tap(0);tick(340);tap(0);
  assert.deepEqual(results,[]);
  tap(1);tick(1);
  assert.deepEqual(results,[0]);
});
