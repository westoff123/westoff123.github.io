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
  for (const file of ["glory.js", "career.js", "riot.js"]) {
    const source = fs.readFileSync(path.join(__dirname, "../gladiator", file), "utf8");
    vm.runInContext(source, context, { filename: file });
  }
  const { GS_CAREER: career, GS_RIOT: riot, GS_GLORY: glory } = context.window;
  return { storage, career, riot, glory, run: career.createRun({name:"Test",hp:90,gold:200}) };
}

function result(changes={}) {
  return {won:true,blood:false,side:false,fire:false,seconds:12,hp:60,max:100,dare:false,
    parries:0,blocks:0,dodges:0,uses:0,combo:1,hype:67,salutes:0,...changes};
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
  assert.equal(run.glory.bouts,0);
  assert.equal(run.glory.title,"");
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

test("the receipt itemizes each award and includes outside credits exactly once", () => {
  const { career, run } = arena();
  const fight = career.card(run)[0];
  const start = run.gold;
  Object.assign(run, {season:2, fans:6, grudge:fight.id, fire:true, patron:"gallus", partyTip:7, villa:2});
  run.ranks.idol = 2;
  run.gold += 110;
  const receipt = career.onWin(run,fight,65,100,[["Tavern",40],["Bet payout",70]]);
  const fire = Math.ceil(fight.purse/2);
  assert.equal(receipt.purse,fight.purse + 10 + 2 + 25 + 12 + 7 + 18 + fire + 10);
  assert.equal(receipt.total,receipt.purse + 110);
  assert.equal(receipt.total,run.gold - start);
  for (const item of ["Season +10","Fans +2","Grudge +25","Gallus +12","Party +7","Idol +18",
    "Under fire +" + fire,"Rent +10","Tavern +40","Bet payout +70","Total +" + receipt.total]) {
    assert.ok(receipt.note.includes(item),item);
    assert.ok(run.journal[0].includes(item),item);
  }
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

test("Tavern offers lock once per bout, survive reloads and pay only on a qualifying win", () => {
  const { glory, career, run } = arena();
  const fight = career.fightById("cassia");
  const sign = (r,value) => career.perform(r,"sign",value).ok;
  assert.equal(sign(run,"0/house"),false);
  assert.ok(sign(run,"0/quick"));
  assert.equal(sign(run,"0/chant"),false);
  career.saveRun(run);
  const saved = career.loadRun();
  assert.equal(saved.glory.choice,"quick");
  const first = glory.begin(saved,fight);
  assert.match(glory.wager(first,{},34.1),/1s/);
  assert.match(glory.wager(first,{},35.1),/missed/);
  assert.equal(glory.settle(saved,fight,result({blood:true,seconds:35})).bonus,35);
  assert.equal(saved.gold,235);
  assert.equal(saved.glory.choice,null);
  assert.equal(sign(saved,"0/house"),false);
  assert.ok(sign(saved,"1/house"));
  career.saveRun(saved);
  const again = career.loadRun();
  assert.equal(again.gold,215);
  assert.equal(again.days,3);
  assert.equal(sign(again,"1/house"),false);
  assert.equal(glory.settle(again,fight,result({won:false})).bonus,0);
  assert.equal(again.glory.earned,35);
  assert.equal(again.glory.choice,null);
  assert.equal(glory.event(again).name,"Borrowed time");
});

test("a spared duelist offers one Vendetta, remembers the player and cannot advance the main card twice", () => {
  const { glory, career, run } = arena();
  const f=career.fightById("cassia");
  assert.equal(career.perform(run,"return",f.id).ok,false);
  assert.ok(career.perform(run,"fight",f.id).ok);
  assert.ok(glory.settle(run,f,result({parries:2})).invited);
  career.onWin(run,f,90,100);
  const route=career.card(run).map(x=>x.id);
  assert.ok(glory.event(run).options.includes("feud"));
  assert.ok(career.perform(run,"sign","1/feud").ok);
  career.saveRun(run);
  const saved=career.loadRun();
  assert.equal(glory.scout(saved,f).read.pattern,"shieldBash");
  const side=glory.returnBout(saved,f.id);
  assert.equal(side.purse,f.purse+30);
  assert.ok(career.perform(saved,"return",f.id).fight);
  const outcome=glory.settle(saved,side,result({side:true,dodges:2}));
  assert.equal(outcome.invited,false);
  assert.equal(outcome.bonus,45);
  career.onWin(saved,side,50,100);
  assert.equal(saved.glory.settled,1);
  assert.equal(saved.wins,2);
  assert.equal(Object.keys(saved.beaten).length,1);
  assert.deepEqual(career.card(saved).map(x=>x.id),route);
  assert.equal(career.perform(saved,"return",f.id).ok,false);
  assert.equal(glory.scout(saved,f).read.pattern,"twinSweep");
  glory.settle(saved,career.fightById("varro"),result());
  assert.equal(glory.returnBout(saved,"varro"),null);
});

test("nicknames require earned ranks and the selected perk survives a title defense", () => {
  const { glory, career, run } = arena();
  assert.equal(career.perform(run,"wear","king").ok,false);
  const f=career.fightById("vitus");
  glory.settle(run,f,result({parries:3,combo:4,dare:true}));
  assert.equal(glory.title(run.glory),"Iron Saint");
  glory.settle(run,career.fightById("aelia"),result({combo:5,dare:true,blood:true}));
  assert.ok(career.perform(run,"wear","star").ok);
  run.crowned=true;
  run.titles=1;
  assert.ok(career.defend(run));
  career.saveRun(run);
  const saved=career.loadRun();
  assert.equal(glory.begin(saved,f).title,"star");
  assert.equal(glory.returnBout(saved,"vitus"),null);
  assert.equal(glory.scout(saved,f).read.pattern,"shieldBash");
  assert.ok(career.perform(saved,"wear","king").ok);
  assert.ok(career.perform(saved,"wear","wolf").ok);
  assert.equal(career.perform(saved,"wear","ghost").ok,false);
});

test("each arena grants its own gift at most once per fight", () => {
  const { glory, run } = arena();
  for (const [venue,first,second,gift] of [
    ["provincial","hit","hit","rose"],["colosseum","dodge","dodge","laurel"],
    ["colosseum","hit","parry","laurel"],["finals","hit","specialHit","steel"]
  ]) {
    const bout=glory.begin(run,{venue});
    assert.equal(bout.crowd.gift,gift);
    assert.equal(glory.react(bout,first,2),false);
    assert.equal(glory.react(bout,second,3),true);
    assert.equal(glory.react(bout,second,4),false);
  }
});

test("Exhibition echoes use a saved champion's weapon and loan a gladius to an archived champion", () => {
  const { glory, career, run }=arena();
  const meta=career.load();
  career.bank(meta,{name:"First",points:1,fate:"fell in the pit"});
  assert.equal(glory.champion(meta),null);
  career.bank(meta,{name:"Vera",points:4,fate:"Champion of Rome · Season 1"});
  assert.equal(glory.champion(meta).echo,"gladius");
  run.weapon="hammer";
  run.crowned=true;
  career.bank(meta,{name:"Titus",points:10,fate:"Champion of Rome · Season 2",record:glory.summary(run)});
  run.weapon="dual";
  const echo=glory.champion(career.load());
  assert.equal(echo.title,"Titus");
  assert.equal(echo.echo,"hammer");
});
