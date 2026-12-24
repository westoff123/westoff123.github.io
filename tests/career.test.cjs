// Run with node --test tests/career.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function arena() {
  const storage = new Map();
  const context = vm.createContext({
    window: {},
    localStorage: {
      getItem: k => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k,v),
      removeItem: k => storage.delete(k),
    },
  });
  for (const file of ["career.js", "riot.js"]) {
    const source = fs.readFileSync(path.join(__dirname, "../gladiator", file), "utf8");
    vm.runInContext(source, context, { filename: file });
  }
  const { GS_CAREER: career, GS_RIOT: riot } = context.window;
  return { storage, career, riot, run: career.createRun({name:"Test",hp:90,gold:200}) };
}

test("older saves keep worn gear and reading a save never rewrites it", () => {
  const { storage, career } = arena();
  const old = JSON.stringify({name:"Vera", weapon:"spear", armor:"leather", hp:51, days:0, gold:7, wins:3});
  storage.set("gs-run-v2",old);
  const run = career.loadRun();
  assert.equal(storage.get("gs-run-v2"),old);
  assert.equal(run.season,1);
  assert.equal(career.talentPoints(run),4);
  for (const id of ["gladius","spear"]) assert.ok(career.perform(run,"weapon",id).ok);
  assert.equal(run.days,0);
  assert.equal(run.gold,7);
  assert.equal(run.armor,"leather");
});

test("purchases use one day, swapping gear is free and talent points cannot be overspent", () => {
  const { career, run } = arena();
  assert.ok(career.perform(run,"talent","iron").ok);
  assert.equal(career.hpMax(run),115);
  assert.equal(run.hp,105);
  assert.equal(career.perform(run,"talent","idol").ok,false);
  for (const id of ["hammer","gladius","hammer"]) assert.ok(career.perform(run,"weapon",id).ok);
  assert.equal(run.gold,55);
  assert.equal(run.days,2);
});

test("Mercy pays no purse and the rematch and Under Fire bonuses pay once", () => {
  const { career, run } = arena();
  const fight = career.card(run)[0];
  assert.ok(career.perform(run,"fire",fight.id).ok);
  career.onMercy(run,100);
  assert.equal(run.hp,25);
  assert.equal(run.gold,200);
  assert.equal(run.wins,0);
  const expected = fight.purse + Math.ceil(fight.purse/2) + 25;
  assert.equal(career.purseFor(run,fight,true),expected);
  assert.ok(career.perform(run,"fire",fight.id).ok);
  assert.equal(career.onWin(run,fight,65,100).purse,expected);
  assert.equal(run.grudge,null);
  assert.equal(run.fire,false);
  assert.equal(career.perform(run,"fight",fight.id).ok,false);
});

test("every season has a route to the crown and defenses keep the fighter", () => {
  const { career, run } = arena();
  career.perform(run,"weapon","hammer");
  for (let season=1;season<=5;season++) {
    const card = () => career.card(run);
    for (let bout=0;bout<6;bout++) {
      const next = card()[0];
      assert.ok(next);
      assert.equal(!!next.final,bout===5);
      if(next.final) assert.equal(next.kind,season%2 ? "aelia" : "vesper");
      assert.ok(career.perform(run,"fight",next.id).ok);
      career.onWin(run,next,90,100);
    }
    run.crowned = true;
    assert.ok(career.defend(run));
    assert.equal(career.defend(run),false);
    assert.equal(run.weapon,"hammer");
    assert.equal(run.wins,6*season);
    assert.equal(run.season,season+1);
  }
});

test("each UTC day has a repeatable five-bout lineup and twelve distinct powers", () => {
  const { riot } = arena();
  for (let day=0;day<365;day++) {
    const date = new Date(Date.UTC(2026,0,day+1)).toISOString().slice(0,10);
    const a = riot.daily(date);
    assert.deepEqual(a,riot.daily(date));
    assert.equal(new Set(a.cards.map(f=>f.id)).size,5);
    assert.equal(a.cards[4].id,"vesper");
    assert.equal(new Set(a.deck.map(p=>p[0])).size,12);
  }
});
