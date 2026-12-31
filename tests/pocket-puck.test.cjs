const {test}=require("node:test");
const assert=require("node:assert/strict");
const {createPuck}=require("../pocket-rivals/puck.mjs");

function serve(defender=1,side=1,angle=.5,reduced=false) {
  const sequence=[angle,side*.9,defender*.9];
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

test("Puck Rush gives either player time to react and scores an idle miss only once",()=>{
  for (const defender of [0,1]) for (const side of [0,1]) for (const angle of [0,.5,.999]) {
    const {points,play}=serve(defender,side,angle);
    play(1);
    assert.deepEqual(points,[]);
    play(.5);
    assert.deepEqual(points,[1-defender]);
    play(3);
    assert.equal(points.length,1);
  }
});

test("Puck Rush edge taps, drags and keyboard positioning all save the opening shot",()=>{
  for (const defender of [0,1]) for (const side of [0,1]) {
    for (const input of ["tap","drag","key"]) {
      const {game,play,points,sounds}=serve(defender,side);
      const x=side*360;
      if (input==="key") game.key(defender,side?1:-1);
      else {
        game.down(defender,input==="tap"?x:180);
        if (input==="drag") game.move(defender,x);
        game.up(defender);
      }
      play(.4);
      game.key(defender,0);
      play(3);
      assert.deepEqual(sounds,["hit"]);
      assert.deepEqual(points,[defender]);
    }
  }
});

test("Puck Rush allows simultaneous controls and angled rebound shots with reduced motion too",()=>{
  for (const reduced of [false,true]) {
    const {game,play,points,sounds}=serve(1,1,.5,reduced);
    game.down(0,240);
    game.down(1,360);
    play(6);
    assert.equal(sounds.filter(s=>s==="hit").length,2);
    assert.ok(sounds.includes("bounce"));
    assert.deepEqual(points,[0]);
  }
});

test("moving behind a missed shot cannot return it",()=>{
  const {game,play,points,sounds}=serve();
  play(1.04);
  game.down(1,300);
  play(.5);
  assert.deepEqual(points,[0]);
  assert.ok(!sounds.includes("hit"));
});
