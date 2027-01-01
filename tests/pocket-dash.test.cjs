const {test}=require("node:test");
const assert=require("node:assert/strict");
const {createDash,dashCourse}=require("../pocket-rivals/dash.mjs");
const {seeded}=require("../pocket-rivals/games.mjs");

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
  r.advance(2.04);
  r.tap(1,60);
  r.advance(2.5);
  assert.deepEqual(r.points,[1]);
});

function course(random,length=40) {
  const hazards=dashCourse(random);
  return Array.from({length},()=>hazards.next().value);
}

test("ducking and jumping are distinct and slides must last until the flyer passes",()=>{
  for (const wrong of ["duck first","jump twice","stand up early","right moves"]) {
    const r=race(()=>0,0);
    r.advance(.84);
    r.tap(0,wrong==="duck first"?0:180);
    r.advance(wrong==="stand up early"?1.82:2.04);
    r.tap(0,wrong==="jump twice"?300:179);
    r.advance(2.4);
    if (wrong==="stand up early") assert.deepEqual(r.points,[]);
    r.advance(4);
    assert.deepEqual(r.points,[wrong==="duck first"?0:wrong==="right moves"?2:1]);
  }
});

test("the same seed creates the same course with both moves in each stage",()=>{
  const a=course(seeded(123));
  assert.deepEqual(a,course(seeded(123)));
  assert.notDeepEqual(a,course(seeded(124)));
  assert.deepEqual(a.slice(0,3).map(b=>b.flying),[false,true,false]);
  for(let stage=0;stage<4;stage++) {
    const section=a.slice(stage*10,stage*10+10);
    assert.ok(section.some(b=>b.flying && b.variant===stage));
    assert.ok(section.some(b=>!b.flying));
  }
});

test("the fastest sequences are playable on both ends and shared play continues past 40",()=>{
  for (const random of [()=>0,()=>.999]) {
    const r=race(random);
    const run=course(random,47);
    for (const b of run) {
      r.advance(b.at-.32);
      assert.deepEqual(r.points,[]);
      const x=b.flying?60:300;
      r.tap(0,x);
      r.tap(1,x);
    }
    r.advance(run.at(-1).at+.4);
    assert.deepEqual(r.points,[]);
    r.advance(60);
    assert.deepEqual(r.points,[-1]);
  }
});

test("each seat finishes once with the exact number cleared, from zero to all 40",()=>{
  for (const me of [0,1]) for (let n=0;n<=40;n++) {
    const r=race(seeded(n+1),me);
    const run=course(seeded(n+1));
    for (const b of run) {
      // Vary timing a little either side of the center of the safe window.
      r.advance(b.at-.32+(b.number%2 ? .05 : -.05));
      r.tap(b.number<=n?me:1-me,b.flying?60:300);
    }
    r.advance(51);
    r.tap(me);
    r.advance(55);
    assert.deepEqual(r.points,[n]);
    assert.equal(r.sounds.filter(s=>s==="jump" || s==="fling").length,n);
    assert.equal(r.sounds.includes("hit"),n<40);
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
