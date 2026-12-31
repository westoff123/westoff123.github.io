const {test}=require("node:test");
const assert=require("node:assert/strict");
const {createDash}=require("../pocket-rivals/dash.mjs");

function race(random=()=>.5,me) {
  const points=[], sounds=[];
  const score=i=>points.push(i);
  const mode=me==null ? {point:score} : {me,finish:score};
  const game=createDash({...mode,sound:s=>sounds.push(s),random});
  let frame=0;
  function advance(to) {
    while (frame<Math.round(to*120)) {
      game.tick(1/120);
      frame++;
    }
  }
  return {points,sounds,advance,tap:game.down};
}

test("simultaneous crashes draw once and the finished race ignores taps",()=>{
  const r=race();
  r.advance(1);
  assert.deepEqual(r.points,[]);
  r.advance(1.1);
  r.tap(0);
  r.advance(4);
  assert.deepEqual(r.points,[-1]);
  assert.deepEqual(r.sounds,["hit"]);
});

test("both ends have the same jump window, with no midair double jump",()=>{
  for (const winner of [0,1]) {
    const r=race();
    r.advance(.3);
    r.tap(1-winner);
    r.advance(.8);
    r.tap(0);
    r.tap(1);
    r.advance(2);
    assert.deepEqual(r.points,[winner]);
    assert.deepEqual(r.sounds,["jump","jump","hit"]);
  }
});

test("a tap just before landing queues one jump and both runners see the second hurdle",()=>{
  const r=race();
  r.advance(.3);
  r.tap(0);
  r.advance(.87);
  r.tap(0);
  r.tap(0);
  r.tap(1);
  r.advance(1.95);
  assert.deepEqual(r.sounds,["jump","jump","jump"]);
  assert.deepEqual(r.points,[]);
  r.tap(1);
  r.advance(2.5);
  assert.deepEqual(r.points,[1]);
});

// A sample run with small variations around the ideal tap times.
const jumps=[.8,1.75,2.6,3.45,4.35,5.2,6,6.8,7.6,8.4,9.15,9.9,
  10.65,11.4,12.2,12.9,13.65];

test("shortest gaps stay jumpable up to full speed for tall and wide barriers",()=>{
  for (const type of [0,.99]) {
    let calls=0;
    const r=race(()=>calls++%2 ? type : 0);
    for (const at of jumps) {
      r.advance(at);
      assert.deepEqual(r.points,[]);
      r.tap(0);
      r.tap(1);
    }
    r.advance(14.25);
    assert.deepEqual(r.points,[]);
    r.advance(15);
    assert.equal(r.sounds.filter(s=>s==="jump").length,jumps.length*2);
    assert.deepEqual(r.points,[-1]);
  }
});

test("each solo seat finishes once with the exact number of hurdles cleared, capped at 15",()=>{
  for (const me of [0,1]) for (let n=0;n<=15;n++) {
    const r=race(()=>0,me);
    for (const at of jumps.slice(0,n)) {
      r.advance(at);
      r.tap(me);
    }
    r.advance(jumps[n]);
    r.tap(1-me);
    r.advance(18);
    r.tap(me);
    r.advance(20);
    assert.deepEqual(r.points,[n]);
    assert.equal(r.sounds.filter(s=>s==="jump").length,n);
    assert.equal(r.sounds.includes("hit"),n<15);
  }
});

test("a solo runner who falls on the trailing edge gets no credit for that hurdle",()=>{
  const r=race(()=>0,1);
  r.advance(.66);
  r.tap(1);
  r.advance(1.18);
  assert.deepEqual(r.points,[]);
  r.advance(1.35);
  assert.deepEqual(r.points,[0]);
});

test("drawing the course never advances its random sequence and reduced motion skips the flying shoe",()=>{
  for (const reduced of [true,false]) {
    let draws=0,depth=0;
    const rotations=[];
    const c={
      save(){depth++;},restore(){depth--;},rotate(angle){rotations.push(angle);},
      createLinearGradient(){return {addColorStop(){}};},
      translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},
      roundRect(){},fillRect(){},fill(){},stroke(){},fillText(){}
    };
    const game=createDash({me:0,reduced,finish(){},sound(){},random(){draws++;return 0;}});
    for (let frame=0;frame<175;frame++) {
      if (frame===96) game.down(0);
      game.tick(1/120);
      const before=draws;
      game.drawSide(c,0);
      assert.equal(draws,before);
      assert.equal(depth,0);
    }
    assert.equal(rotations.some(a=>Math.abs(a)>Math.PI/2),!reduced);
  }
});
