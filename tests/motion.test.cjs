// Run with node --test tests/motion.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function scene(reduced=false) {
  const context = vm.createContext({window:{}, matchMedia:query=>({matches:query.includes("fine") || reduced}),
    devicePixelRatio:1, innerWidth:1280});
  for (const file of ["assets.js","frames.js","motion.js","armory.js","career.js"]) {
    const code=fs.readFileSync(path.join(__dirname,"../gladiator",file),"utf8");
    vm.runInContext(code,context,{filename:file});
  }
  const {GS_ASSETS:art,GS_MOTION:m,GS_CAREER:career}=context.window;
  const p={x:110,y:110,facing:0,action:"none",moving:false,swings:[],vx:0,vy:0};
  const e={x:140,y:110,facing:Math.PI,kind:"prisoner",hitstun:0,vx:0,vy:0};
  const tick=(dt,mode="fight")=>m.tick(dt,mode,p,e,null,[]);
  tick(0);
  return {m,art,career,p,e,tick};
}

test("every combatant has windup, footwork, impact and both fall poses",()=>{
  const {art}=scene();
  for (const id of ["prisoner","brute","boss","rusher","murmillo","veteran","twin","varro","hound","lion","vesper","retiarius","aelia","archer"]) {
    for (const suffix of ["Run","Pass","Load","Strike","Hurt","Fall","Down"]) {
      const frame=art.DRAW[id+suffix];
      assert.ok(frame,id+suffix);
      assert.ok(frame.w>0 && frame.h>0 && frame.pivot>0 && frame.pivot<frame.w);
    }
  }
  for(const sheet of art.motionSheets) {
    assert.ok(fs.existsSync(path.join(__dirname,"../gladiator/assets",sheet+".webp")),sheet);
  }
});

test("stride follows distance at 30, 60 and 120 Hz and stops against a wall",()=>{
  const runs=[30,60,120].map(fps=>{
    const {m,p,tick}=scene();
    const pose=()=>m.pose(p,true,"hammer").key;
    p.moving=true;
    const samples=[];
    for(let i=1;i<=fps;i++) {
      p.x+=62/fps;
      tick(1/fps);
      if (i%(fps/10)===0) samples.push(pose());
    }
    assert.equal(new Set(samples).size,4);
    tick(1/fps);
    assert.equal(pose(),"hammer0");
    return samples;
  });
  assert.deepEqual(runs[0],runs[1]);
  assert.deepEqual(runs[0],runs[2]);
});

test("the attack extends on the active damage tick, even with a long windup",()=>{
  const {m,p,career,art}=scene();
  for(const [style,profile] of Object.entries(career.STYLES)) {
    const pose=()=>m.pose(p,true,style).key;
    p.attackProf=profile;
    p.action="attack";
    m.attack(p);
    p.actionT=profile.hitStart*0.9;
    assert.equal(pose(),style+"High");
    m.strike(p);
    p.actionT=profile.hitStart;
    assert.equal(pose(),style+"3");
    p.actionT=profile.hitEnd+0.015;
    assert.ok(art.DRAW[pose()]);
    p.action="block";
    assert.equal(pose(),style+"Guard");
    p.action="dodge";
    p.actionT=0.11;
    assert.equal(pose(),style+"Dash");
  }
});

test("armor preserves the tell, a parry drives forward and real hitstun recoils",()=>{
  const {m,p,e,tick}=scene();
  const ph={tag:"windup",t:0.51};
  e.phaseT=0.25;
  p.action="block";
  m.impact(p,e,"armor");
  assert.equal(m.pose(e,false,null,ph).key,"prisonerLoad");
  m.impact(e,p,"parry");
  assert.equal(m.pose(p,true,"gladius").key,"gladiusDrive");
  tick(0.13);
  assert.equal(m.pose(p,true,"gladius").key,"gladiusGuard");
  e.hitstun=0.25;
  assert.equal(m.pose(e,false,null,ph).key,"prisonerHurt");
});

test("a knockout settles once during the vote without moving the collision bodies",()=>{
  const {m,p,e,tick}=scene();
  const before=JSON.stringify([p,e]);
  m.drop(e,p);
  const pose=()=>m.pose(e,false,null).key;
  assert.equal(pose(),"prisonerHurt");
  tick(0.6,"paused");
  assert.equal(pose(),"prisonerHurt");
  tick(0.18,"judging");
  assert.equal(pose(),"prisonerFall");
  tick(0.24,"judging");
  assert.equal(pose(),"prisonerDown");
  tick(1.2,"victory");
  assert.equal(pose(),"prisonerDown");
  assert.equal(JSON.stringify([p,e]),before);
});

test("reduced motion keeps the defensive cues and skips the airborne fall",()=>{
  const {m,p,e}=scene(true);
  p.action="block";
  assert.equal(m.pose(p,true,"spear").key,"spearGuard");
  m.drop(p,e);
  const end=m.pose(p,true,"spear");
  assert.equal(end.key,"heroDown");
  assert.equal(end.lift,0);
});

test("rival signatures and finale phases use their booked sprites",()=>{
  const {art,career,m,e,p}=scene();
  for (const [kind,id] of Object.entries({sabina:"sabinaNeedle",titus:"titusSand",decimus:"decimusBrace",
    drusus:"drususShowboat",quintus:"quintusFeint",aurelius:"aureliusFury",executioner:"execCharge",firstLegend:"legendMirror"})) {
    const foe={...e,kind,sprite:career.KINDS[kind].sprite,pattern:career.PATTERNS[id]};
    for (const ph of foe.pattern.phases) {
      foe.phaseT=ph.t*0.5;
      const frame=m.pose(foe,false,null,ph);
      assert.ok(frame.key.startsWith(foe.sprite) && art.DRAW[frame.key],id+" "+ph.tag);
      if (ph.tag==="strike") assert.equal(frame.key,foe.sprite+(ph.hit.sandBlind?"Run":"Strike"));
      if (["pose","guard","brace"].includes(ph.tag)) assert.equal(frame.rim,ph.telegraph.color);
    }
    m.drop(foe,p);
    m.tick(0.5,"judging",p,foe,null,[]);
    assert.equal(m.pose(foe,false,null).key,foe.sprite+"Down");
  }
  assert.equal(m.bodyFor({kind:"vesper",sprite:"boss"}),"vesper");
});

test("the spectator fighter keeps its own silhouette in place of the player",()=>{
  const {m,p,e,tick}=scene();
  p.spriteOverride="lion";
  p.action="dodge";
  p.actionT=0.1;
  assert.equal(m.pose(p,true,"dual").key,"lionRun");
  m.drop(p,e);
  tick(0.4,"victory");
  assert.equal(m.pose(p,true,"dual").key,"lionDown");
});
