const {test}=require("node:test");
const assert=require("node:assert/strict");
const {createPuck,gates}=require("../pocket-rivals/puck.mjs");
const {seeded}=require("../pocket-rivals/games.mjs");

function serve(defender=1,side=1,seed=.5,reduced=false) {
  const sequence=[seed,defender*.9,side*.9];
  const points=[],sounds=[];
  const game=createPuck({
    point:winner=>points.push(winner), sound:name=>sounds.push(name),
    random:()=>sequence.shift(), reduced
  });
  function play(seconds) {
    for (let i=0;i<Math.round(seconds*120);i++) game.tick(1/120);
  }
  return {game,points,sounds,play};
}

test("face-offs leave reaction time, beat a parked defender and score once",()=>{
  for (const defender of [0,1]) for (const side of [0,1]) for (const seed of [0,.5,.999]) {
    const {points,play}=serve(defender,side,seed);
    play(.5);
    assert.deepEqual(points,[]);
    play(.3);
    assert.deepEqual(points,[1-defender]);
    play(3);
    assert.equal(points.length,1);
  }
});

test("banked face-offs beat idle blades but allow a save after the bounce",()=>{
  for(const seed of [2,32,67]) for(const side of [0,1]) {
    const r=serve(1,side,seed/2**32);
    r.play(1);
    assert.deepEqual(r.sounds,["bounce"]);
    assert.deepEqual(r.points,[0]);
    const active=serve(1,side,seed/2**32);
    active.play(.5);
    active.game.down(1,side?255:105);
    active.play(.23);
    assert.deepEqual(active.sounds,["bounce","stick"]);
  }
});

test("edge taps, drags and keyboard positioning all save and redirect the opening shot",()=>{
  for (const defender of [0,1]) for (const side of [0,1]) {
    for (const input of ["tap","drag","key"]) {
      const {game,play,points,sounds}=serve(defender,side);
      const x=side?281:79;
      if (input==="key") game.key(defender,side?1:-1);
      else {
        game.down(defender,input==="tap"?x:180);
        if (input==="drag") game.move(defender,x);
        game.up(defender);
      }
      play(101/600);
      game.key(defender,0);
      play(3);
      assert.deepEqual(sounds,["stick"]);
      assert.deepEqual(points,[defender]);
    }
  }
});

test("both players can trade powered shots with or without reduced motion",()=>{
  for (const reduced of [false,true]) {
    const {game,play,points,sounds}=serve(1,1,.9,reduced);
    game.down(0,256);
    game.down(1,255);
    play(6);
    assert.deepEqual(sounds,["stick","rocket","stick","hook"]);
    assert.deepEqual(points,[0]);
  }
});

test("moving behind a missed shot cannot return it",()=>{
  const {game,play,points,sounds}=serve(1,1,0);
  play(.65);
  assert.deepEqual(points,[]);
  game.down(1,260);
  play(.5);
  assert.deepEqual(points,[0]);
  assert.ok(!sounds.includes("stick"));
});

test("power-ups rotate and mirror exactly between the two ends",()=>{
  for(const seed of [0,3,0xffffffff]) {
    const seen=new Set();
    for(let turn=1;turn<=5;turn++) {
      const a=gates(seed,turn,0),b=gates(seed,turn,1);
      assert.deepEqual(a,b.map(g=>({...g,x:360-g.x})));
      assert.notEqual(a[0].kind,a[1].kind);
      seen.add(a[0].kind);
    }
    assert.deepEqual(seen,new Set(["rocket","hook","freeze"]));
  }
});

test("a parked blade can't sustain the same end-board rebound forever",()=>{
  const points=[],sounds=[];
  const game=createPuck({random:seeded(154),point:w=>points.push(w),sound:s=>sounds.push(s)});
  game.down(0,98.0213589887029);
  for(let i=0;i<120*15;i++) game.tick(1/120);
  assert.ok(sounds.includes("board"));
  assert.equal(points.length,1);
});
