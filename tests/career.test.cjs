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
  for (const file of ["glory.js","armory.js","favors.js","career.js","riot.js"]) {
    const source = fs.readFileSync(path.join(__dirname, "../gladiator", file), "utf8");
    vm.runInContext(source, context, { filename: file });
  }
  const { GS_CAREER: career, GS_RIOT: riot, GS_GLORY: glory } = context.window;
  return { storage, career, riot, glory, forge:context.window.GS_ARMORY, run: career.createRun({name:"Test",hp:90,gold:200}) };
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

test("each UTC day has five repeatable bouts, twelve distinct perks and twelve distinct favors", () => {
  const { riot } = arena();
  const offered = new Set();
  for (let day=0;day<365;day++) {
    const date = new Date(Date.UTC(2026,0,day+1)).toISOString().slice(0,10);
    const a = riot.daily(date);
    assert.deepEqual(a,riot.daily(date));
    assert.equal(new Set(a.cards.map(f=>f.id)).size,5);
    assert.equal(a.cards[4].id,"vesper");
    assert.equal(new Set(a.deck.map(p=>p[0])).size,12);
    assert.equal(new Set(a.favorDeck).size,12);
    assert.ok(a.cards.every(card=>!card.storyRival));
    const run=riot.start(a,"arena");
    for (let round=1;round<=4;round++) {
      a.round=round;
      const {perks,favors}=riot.draft(a);
      assert.equal(perks.length,3);
      assert.equal(favors.length,3);
      favors.forEach(id=>offered.add(id));
      assert.equal(riot.choose(a,run,"unknown"),false);
      assert.ok(riot.choose(a,run,round%2 ? favors[0] : perks[0][0]));
      assert.equal(riot.choose(a,run,favors[1]),false);
    }
    assert.equal(run.favors.length,2);
    assert.equal(a.perks.length,2);
  }
  assert.equal(offered.size,36);
});

test("Riot borrows all weapons and refits. Test builds never write progress or scores",()=>{
  const {riot,forge,career,storage,run}=arena();
  career.saveRun(run);
  const before=[...storage];
  assert.equal(riot.weapons.length,21);
  for (const w of riot.weapons) {
    for (const refit of Object.keys(forge.refits)) {
      const state=riot.daily("2026-12-26");
      const f=riot.start(state,w.id,{gold:150,round:3,refit,favors:["brand","brand","wave","no"]});
      const p=career.combatMods(f,null).style;
      assert.deepEqual([p.weaponId,p.refit,state.round,state.hp,state.testing],[w.id,refit,3,100,true]);
      assert.deepEqual([...f.favors],["brand","wave"]);
      assert.ok(f.locker.weapon.includes(w.id));
      assert.equal(riot.choose(state,f,riot.draft(state).favors[0]),false);
    }
  }
  assert.equal(riot.start(riot.daily(),"unknown"),null);
  assert.deepEqual([...storage],before);
});

test("Riot counts completed dares on every attempt and scores a winning dare once",()=>{
  const {riot}=arena();
  const state=riot.daily("2026-12-26");
  const run=riot.start(state,"trident");
  const stats={dealt:13,taken:99};
  riot.settle(state,run,false,true,stats,8);
  assert.deepEqual([state.dares,state.score,run.gold],[1,0,0]);
  riot.settle(state,run,false,false,stats,8);
  assert.equal(state.dares,1);
  const extra=riot.settle(state,run,true,true,stats,8);
  const points=riot.award(state,false,50,20,8,true,extra);
  assert.deepEqual([state.dares,state.score,points,run.gold],[2,1080,1080,40]);
  riot.settle(state,run,false,true,stats,8);
  assert.deepEqual([state.dares,state.score,run.gold],[3,1080,40]);
});

test("Riot pays Felix bonuses only on wins and repeats use the original purse",()=>{
  const {riot}=arena();
  const state=riot.daily();
  const test=riot.start(state,"thread",{round:2,refit:"light",gold:80,favors:["tip","wager","loaded"]});
  const stats={dealt:93,taken:34,biggest:25};
  assert.equal(riot.settle(state,test,false,true,stats,8),0);
  assert.equal(test.gold,80);
  assert.equal(riot.settle(state,test,true,true,stats,9),36);
  assert.equal(test.gold,156);
  const again=riot.testBuild(state,test,true);
  assert.deepEqual([again.round,again.gold,again.weapon,again.refit],[2,80,"thread","light"]);
  assert.equal(again.previous.biggest,25);
  assert.equal(riot.settle(state,test,true,false,stats,9),12);
  assert.equal(test.gold,208);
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

test("Old trident owners retain the spear lunge and can switch to a net without paying",()=>{
  const {storage,career:C}=arena();
  const old=JSON.stringify({name:"Aurelia",weapon:"spear",days:0,gold:2,hp:65,wins:1});
  storage.set("gs-run-v2",old);
  const r=C.loadRun();
  assert.equal(C.combatMods(r).special,"lunge");
  assert.equal(storage.get("gs-run-v2"),old);
  for(const id of ["trident","fists","spear"]) assert.ok(C.perform(r,"weapon",id).ok);
  assert.deepEqual([r.gold,r.days,r.hp],[2,0,65]);
  const fresh=C.createRun({name:"New",hp:100,gold:200});
  assert.ok(C.perform(fresh,"weapon","spear").ok);
  C.saveRun(fresh);
  assert.ok(!C.loadRun().locker.weapon.includes("trident"));
});

test("The Smith verifies unlocks, charges once per weapon, and never stacks refits",()=>{
  const {career:C,run:r}=arena();
  const days=r.days;
  for(const key of ["trident","greatsword","curved","needle","gilt","brace","maul","pike","rig","constructor"]) {
    assert.equal(C.perform(r,"weapon",key).ok,false);
  }
  assert.deepEqual([r.gold,r.days],[200,days]);
  assert.ok(C.perform(r,"refit","light").ok);
  assert.equal(C.combatMods(r).style.stam,15);
  assert.equal(C.combatMods(r).basicDmg,10);
  assert.equal(C.combatMods(r).dmg,12);
  assert.deepEqual([r.gold,r.days],[172,days-1]);
  assert.ok(C.perform(r,"refit","weighted").ok);
  assert.equal(C.combatMods(r).style.stam,21);
  assert.equal(C.combatMods(r).style.pierce,.35);
  assert.ok(C.perform(r,"refit","standard").ok);
  assert.equal(C.combatMods(r).style.stam,18);
  assert.ok(C.perform(r,"weapon","fists").ok);
  assert.ok(C.perform(r,"refit","weighted").ok);
  assert.deepEqual([r.gold,r.days],[144,days-2]);
  r.days=0;
  r.refits.needle="light";
  r.refits.fake="garbage";
  C.saveRun(r);
  const loaded=C.loadRun();
  assert.deepEqual({...loaded.refits},{gladius:"standard",fists:"weighted"});
  assert.ok(C.perform(loaded,"weapon","gladius").ok);
  assert.ok(C.perform(loaded,"refit","light").ok);
  assert.equal(C.perform(loaded,"refit","__proto__").ok,false);
  assert.deepEqual([loaded.gold,loaded.days],[144,0]);
});

test("All eight styles have unique specials, readable tells, stamina limits and Hall opponents",()=>{
  const {forge:F,glory}=arena();
  const styles=Object.values(F.styles);
  assert.equal(styles.length,8);
  assert.equal(new Set(styles.map(s=>s.special)).size,8);
  for(const s of styles){
    assert.ok(glory.echoMoves[s.id]?.length,s.id);
    assert.ok(s.hitStart>0 && s.hitEnd-s.hitStart>.034 && s.total>s.hitEnd && s.lock<s.total,s.id);
    assert.ok(s.stam>=10 && s.specialStam>s.stam && s.specialCd>s.total,s.id);
    assert.ok(s.hit/s.total>=35 && s.hit/s.total<=46,s.id);
    assert.ok(F.damage(s,8)-s.hit<=Math.ceil(8*s.total/.34),s.id);
  }
  for (const w of Object.values(F.weapons)) {
    for(const refit of Object.keys(F.refits)){
      const s=F.profile(w,refit);
      assert.equal(s.weaponId,w.id);
      assert.ok(s.pierce>=0 && s.pierce<1);
      assert.equal(F.strike(s,{}, {},{},28,0,0,false,1).armor,1);
    }
  }
});

test("Counters, spacing, traps, combination hits and well-timed dodges reward their talents",()=>{
  const {forge:F}=arena();
  const hit=(id,{ranks,p={},e={},d=25,n=0,fit="standard",special=false,armor=1,hype=0}={})=>
    F.strike(F.profile(F.weapons[id],fit),ranks,p,e,d,n,hype,special,armor);
  const counter=hit("gladius",{ranks:{iron:1},p:{counterT:.3}});
  assert.deepEqual([counter.factor,counter.stamina],[1.7,6]);
  assert.equal(hit("dual",{n:1}).factor,1.2);
  assert.equal(hit("dual",{n:1,ranks:{wolf:1}}).factor,1.3);
  assert.equal(hit("spear",{d:21}).factor,.7);
  assert.equal(hit("spear",{d:32,ranks:{iron:1}}).stamina,4);
  assert.equal(hit("spear",{d:34}).factor,1.2);
  const caught=hit("trident",{ranks:{idol:1},e:{netT:1,snared:true}});
  assert.deepEqual([caught.factor,caught.cheer],[1.5,8]);
  assert.equal(hit("trident",{e:{netT:1,snared:false}}).factor,1);
  assert.equal(hit("hammer",{e:{crackT:1},fit:"weighted",armor:.1}).armor,1);
  assert.equal(hit("greatsword",{fit:"light"}).factor,.85);
  assert.equal(hit("greatsword",{fit:"light",special:true}).factor,1);
  const evade=hit("curved",{p:{evadeT:.3,flowT:.4},ranks:{wolf:1}});
  assert.deepEqual([evade.factor,evade.stamina],[1.3,6]);
  assert.equal(hit("curved",{p:{flowT:.4}}).factor,1.1);
  assert.equal(hit("fists",{n:2}).cheer,5);
  assert.equal(hit("fists",{n:5,ranks:{idol:1}}).cheer,10);
  assert.equal(hit("thread",{p:{evadeT:.2}}).stamina,7);
  assert.equal(hit("needle",{e:{hp:33,hpMax:100}}).factor,1.2);
  assert.equal(hit("shank").factor,1.5);
  assert.equal(hit("shank",{p:{hitsLanded:1}}).factor,1);
  assert.equal(hit("gilt",{hype:70}).factor,1.15);
  assert.equal(hit("gilt",{hype:70,special:true}).factor,1);
  assert.equal(hit("maul",{e:{crackT:1}}).factor,1.25);
  assert.equal(hit("maul").factor,1);
  assert.equal(hit("pike",{d:34}).factor,1.35);
  assert.equal(hit("spear",{d:34}).factor,1.2);
  assert.equal(hit("pike",{d:21}).factor,.7);
  assert.equal(F.profile(F.weapons.rig).specialCd,3);
  assert.equal(F.profile(F.weapons.trident).specialCd,4);
});

test("A failed Legend migration leaves the original record available for the next launch",()=>{
  const {storage,career}=arena();
  const old=JSON.stringify({points:27,hall:[{name:"Helia"}]});
  storage.set("gs-legend-v1",old);
  const write=storage.set;
  storage.set=()=>{throw Error("Quota exceeded")};
  assert.equal(career.load().points,27);
  assert.equal(storage.get("gs-legend-v1"),old);
  storage.set=write;
  assert.equal(career.load().points,27);
  assert.equal(JSON.parse(storage.get("gs-legend-v2")).hall[0].name,"Helia");
  assert.equal(storage.has("gs-legend-v1"),false);
});

test("Partial Hall, locker and character data keep the remaining valid progress",()=>{
  const {storage,career}=arena();
  storage.set("gs-legend-v2",JSON.stringify({points:33,hall:[null,{name:"Marcus"}]}));
  const meta=career.load();
  assert.equal(meta.points,33);
  assert.equal(meta.hall[0].name,"Marcus");
  storage.set("gs-run-v2",JSON.stringify({name:"Marcus",gold:125,weapon:"needle",armor:"constructor",
    cosmetic:"bad",locker:{weapon:["bad","fists","needle"]},hp:999,villa:-1,relics:["bad","echo","echo"]}));
  const run=career.loadRun();
  assert.deepEqual([run.gold,run.weapon,run.armor,run.cosmetic,run.villa],[125,"needle","rags","none",0]);
  assert.equal(run.hp,career.hpMax(run));
  assert.deepEqual([...run.locker.weapon],["gladius","needle","fists"]);
  assert.deepEqual([...run.relics],["echo"]);
});
