const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function arena() {
  const storage = new Map();
  const context = vm.createContext({window:{},localStorage:{
    getItem:k=>storage.get(k) ?? null, setItem:(k,v)=>storage.set(k,v), removeItem:k=>storage.delete(k),
  }});
  for (const file of ["glory.js","armory.js","favors.js","career.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,"../gladiator",file),"utf8"),context,{filename:file});
  }
  const {GS_CAREER:C,GS_FAVORS:F} = context.window;
  const run = C.createRun({name:"Vera",hp:55,gold:180});
  return {C,F,run,storage};
}

test("Six patrons, four rarities and all 36 powers can be drafted once",()=>{
  const {F,run} = arena();
  const roster = Object.values(F.powers);
  assert.equal(roster.length,36);
  assert.equal(new Set(roster.map(p=>p.name)).size,36);
  for (const patron of Object.keys(F.patrons)) {
    assert.deepEqual(roster.filter(p=>p.patron===patron).map(p=>p.rank),[0,0,1,1,2,3]);
  }
  for (let i=0;i<36;i++) {
    const offers = [...F.offer(run,()=>.35)];
    assert.equal(offers.length,Math.min(3,36-i));
    assert.equal(new Set(offers).size,offers.length);
    assert.ok(offers.every(id=>!run.favors.includes(id)));
    const available = new Set(roster.filter(p=>!run.favors.includes(p.id)).map(p=>p.patron));
    assert.equal(new Set(offers.map(id=>F.powers[id].patron)).size,Math.min(3,available.size));
    assert.deepEqual([...F.offer(run,()=>{throw Error("reroll");})],offers);
    assert.equal(F.take(run,"invented"),false);
    assert.equal(F.take(run,offers[0]),true);
    assert.equal(F.take(run,offers[0]),false);
  }
  assert.equal(F.offer(run).length,0);
  assert.equal(run.favors.length,36);
});

test("Read old saves without rewriting, sanitize invalid IDs, keep choices through reload, mercy and title defense",()=>{
  const {C,F,run,storage} = arena();
  delete run.favors;
  delete run.favorOffer;
  C.saveRun(run);
  const old = storage.get("gs-run-v2");
  const loaded = C.loadRun();
  assert.equal(storage.get("gs-run-v2"),old);
  assert.equal(loaded.favors.length,0);
  assert.equal(F.loadout(loaded),null);
  loaded.favors = ["wave","wave","constructor","gone",null,["brand"]];
  loaded.favorOffer = ["wave","brand","brand","__proto__","chant","tip","edge"];
  C.saveRun(loaded);
  const saved = C.loadRun();
  assert.deepEqual([...saved.favors],["wave"]);
  assert.deepEqual([...saved.favorOffer],["brand","chant","tip"]);
  assert.ok(F.take(saved,"brand"));
  saved.currentId = "decimus";
  C.onMercy(saved,100);
  assert.deepEqual([...C.loadRun().favors],["wave","brand"]);
  saved.crowned = true;
  assert.ok(C.defend(saved));
  assert.deepEqual([...C.loadRun().favors],["wave","brand"]);
  C.clearRun();
  assert.equal(C.loadRun(),null);
  assert.equal(C.createRun({name:"Next",hp:90,gold:100}).favors.length,0);
});

test("All pair effects unlock only with both halves, in either order",()=>{
  const {F} = arena();
  assert.equal(F.links.length,6);
  for (const {id,pair} of F.links) {
    for (const favor of pair) assert.ok(!F.loadout({favors:[favor]})[id]);
    assert.equal(F.loadout({favors:pair})[id],true);
    assert.equal(F.loadout({favors:[...pair].reverse()})[id],true);
  }
});

test("Strike bonuses add, cap, consume one dodge and check the correct enemy and combo",()=>{
  const {F} = arena();
  const p = {stam:10,stamMax:80,counterT:0};
  F.begin(p,{favors:["edge","anvil","brand","fang","bellows","loaded","collect","streak","ambush","odds","riposte"]});
  const enemy = {hp:100,hpMax:100};
  const hit = (combo,options={})=>F.strike(p,enemy,{gold:1000,hype:50,combo,...options});
  const first = hit(1);
  assert.equal(first.factor,1.63);
  assert.equal(first.crit,.1);
  assert.equal(first.cooldown,.35);
  p.favor.fangT = 1;
  const second = hit(2,{special:true,gold:49});
  assert.equal(second.ignite,true);
  assert.equal(second.cooldown,0);
  assert.equal(second.factor,1.3);
  const third = hit(3,{gold:50,hype:49});
  assert.equal(third.extra,8);
  assert.equal(third.factor,1.03);
  assert.equal(third.ignite,true);
  assert.equal(third.crit,0);
  enemy.hp = 40;
  const fourth = hit(4);
  assert.equal(fourth.factor,1.78);
  assert.equal(fourth.forceCrit,true);
  assert.equal(p.stam,18);
  assert.ok(!hit(5).forceCrit);
  p.counterT = .05;
  assert.ok(hit(6).forceCrit);
  F.begin(p,{favors:["odds","ovation"]});
  assert.equal(hit(1,{hype:25}).crit,.1);
});

test("Opening bonuses, armor charges, Triage and Borrowed Breath stay scoped to the bout",()=>{
  const {F} = arena();
  const p = {hp:96,hpMax:100,stamMax:100,iFrames:0};
  const run = {favors:["breath","stitch","ovation","loaded","plates","triage","last"],gold:100};
  assert.equal(F.begin(p,run),18);
  assert.deepEqual([p.hp,p.stamMax,p.stam],[100,112,112]);
  p.favor.shielded = true;
  assert.deepEqual([11,2,12,10].map(n=>F.absorb(p,n)),[4,1,8,10]);
  p.hp = 40;
  F.rescue(p);
  assert.equal(p.hp,55);
  p.hp = 15;
  F.rescue(p);
  assert.equal(p.hp,15);
  p.hp = 0;
  F.rescue(p);
  assert.deepEqual([p.hp,p.iFrames],[12,1.2]);
  const saved = structuredClone(p);
  saved.hp = 0;
  F.rescue(saved);
  assert.equal(saved.hp,0);
  F.begin(saved,{...run,gold:99});
  assert.equal(saved.favor.platesLeft,3);
  assert.equal(saved.stamMax,112);
  assert.ok(!saved.favor.saved && !saved.favor.treated);
});
