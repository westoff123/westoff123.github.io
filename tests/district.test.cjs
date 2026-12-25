// Run with node --test tests/*.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname,"../gladiator");
const seats = ["sabina","titus","decimus","quintus","drusus","aurelius"];
const heirs = ["valeria","musca","marius","euclid","cassian","lucius"];

function campaign(storage=new Map()) {
  const el=()=>({style:{setProperty(){},removeProperty(){}},dataset:{},classList:{add(){},remove(){}},appendChild(){},removeAttribute(){},setAttribute(){}});
  const context=vm.createContext({
    window:{},document:{getElementById:()=>null,querySelector:()=>null,createElement:el,body:el()},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    setTimeout:()=>0,clearTimeout:()=>{},console
  });
  for(const file of ["glory","armory","career","seats","brotherhood","story-data","district","story","betting"]) {
    vm.runInContext(fs.readFileSync(path.join(root,file+".js"),"utf8"),context,{filename:file});
  }
  const {GS_CAREER:C,GS_STORY:S,GS_SEATS:T,GS_DISTRICT:D,GS_BETTING:B}=context.window;
  const run=C.loadRun() || C.createRun({name:"Helia",gold:240,hp:93});
  S.beginCareer(run);
  return {C,S,T,D,B,run,storage,st:S.getState()};
}

test("The Barracks accepts only funded upgrades, retains its drill and stops at level III",()=>{
  const {D,S,st,storage}=campaign();
  const b=st.brotherhood;
  b.chest=19;
  assert.equal(D.invest(st),false);
  b.chest=125;
  for(const gold of [105,65,5]) {
    assert.equal(D.invest(st),true);
    assert.equal(b.chest,gold);
  }
  assert.equal(D.invest(st),false);
  b.drill="chant";
  S.save(st);
  S.noteDeath({name:"Helia",wins:1,cause:"the sand"});
  const again=campaign(storage).st;
  assert.equal(again.brotherhood.barracksLevel,3);
  assert.equal(again.brotherhood.drill,"chant");
  assert.equal(again.brotherhood.chest,5);
  assert.equal(D.prepare({stamMax:100},again),15);
});

test("Dialogue traits require a clear lead and stack with a single drill",()=>{
  const {D,st}=campaign();
  st.reputation={kind:1};
  assert.equal(D.personality(st),null);
  st.reputation={pragmatic:2,defiant:2};
  assert.equal(D.personality(st),null);
  st.brotherhood.barracksLevel=2;
  const fighter={stamMax:100,hp:98,hpMax:100,dmg:12};
  st.reputation.pragmatic++;
  D.prepare(fighter,st);
  assert.equal(fighter.stam,114);
  st.reputation.kind=4;
  st.brotherhood.drill="steel";
  assert.equal(D.prepare(fighter,st),6);
  assert.equal(fighter.hp,100);
  assert.equal(fighter.dmg,13);
  st.reputation.defiant=5;
  assert.equal(D.personality(st).id,"defiant");
});

test("Six regulars cover each successor and each later district / earlier arena pairing",()=>{
  const {D,S,st}=campaign();
  seats.forEach(id=>S.applyAct4Fate(id,true));
  const voices=new Set(),clocks=new Set(),acts=["I","II","III","IV","V"];
  const occupants=D.occupants(st);
  assert.equal(occupants.map(c=>c.id).join(),heirs.join());
  for(const id of ["smith","healer","yard","market","tavern","bookie"]){
    for(const champ of occupants) voices.add(D.rumor(id,champ));
    for(const [i,a] of acts.entries()){
      assert.equal(D.localWords(id,a,a),"");
      for(const prev of acts.slice(0,i))clocks.add(D.localWords(id,a,prev));
    }
  }
  assert.equal(voices.size,36);
  assert.equal(clocks.size,60);
  assert.ok(!voices.has("") && !clocks.has(""));
  for(const id of [...heirs,"rufus","cassius","varro"]) {
    assert.ok(fs.statSync(path.join(root,S.portraitSrc(id))).size>1000,id);
  }
});

test("All six generated Seats load, book, and settle against the booked fighter after succession",()=>{
  const {S,storage}=campaign();
  S.announceBloodGames();
  seats.forEach(id=>S.applyAct4Fate(id,true));
  heirs.forEach(id=>S.applyAct4Fate(id,false));
  S.noteDeath({name:"Helia",wins:8,cause:"sand"});
  const {S:s,C,T,run}=campaign(storage);
  const ids=seats.map(id=>s.seatOccupantId(id));
  for(const [i,id] of ids.entries()){
    const card=C.fightById(id);
    assert.match(id,/^proc-/);
    assert.ok(C.KINDS[card.kind]);
    assert.ok(T.combatModifier(card.combatMod));
    assert.equal(card.id,s.fightCardForSeat(seats[i]).id);
    assert.ok(fs.existsSync(path.join(root,s.portraitSrc(id))));
  }
  assert.equal(C.card(run)[0].id,ids[0]);
  assert.ok(C.perform(run,"fight",ids[0]).fight);
  const title=C.fightById(run.currentId).title;
  s.applyAct4Fate(ids[0],true);
  assert.notEqual(s.seatOccupantId("sabina"),ids[0]);
  assert.equal(C.fightById(run.currentId).title,title);
  C.onWin(run,C.fightById(run.currentId),80,100);
  assert.ok(run.beaten[ids[0]]);
});

test("All six signatures have warning and recovery frames, and both adaptive counters react to habits",()=>{
  const {C}=campaign();
  const patterns=["valeriaNeedle","muscaBait","mariusRush","euclidRead","cassianScript","luciusGuard"];
  for(const [i,id] of patterns.entries()){
    const phases=C.PATTERNS[id].phases;
    assert.ok(phases.some(p=>p.telegraph && p.t>=.28),id);
    assert.ok(phases.some(p=>p.tag==="recover" && p.t>=.4),id);
    for(const p of phases)if(p.counter)assert.ok(C.PATTERNS[p.counter]);
    assert.ok(C.KINDS[heirs[i]].hp< C.KINDS.executioner.hp);
  }
  assert.equal(C.pick({kind:"euclid"},{repeating:true}),"euclidRead");
  assert.equal(C.pick({kind:"lucius"},{repeatedTool:true}),"luciusGuard");
});

test("Ticket binds to one fighter, survives reload, refunds at cost and pays the quoted rate once",()=>{
  const {C,B,run,storage,st}=campaign();
  const [first,second]=C.card(run);
  assert.equal(B.placeBackYourself(run,second,40).ok,true);
  assert.equal(C.perform(run,"fight",first.id).ok,false);
  assert.equal(C.perform(run,"fire",first.id).ok,false);
  assert.equal(C.perform(run,"endless").ok,false);
  assert.equal(B.placeDive(run,second).ok,false);
  assert.equal(B.activePlay(campaign(storage).run).fightId,second.id);
  assert.equal(B.cancelPlay(run).ok,true);
  assert.equal(run.gold,240);
  st.bookieIdentity="felix-leashed";
  st.reputation.greedy=2;
  const quote=B.boutOdds(run,second);
  assert.equal(quote,1.90);
  B.placeBackYourself(run,second,40);
  st.bookieIdentity="cassius";
  assert.equal(B.settleBackYourself(run,true).payout,Math.floor(quote*40));
  assert.equal(B.settleBackYourself(run,true),null);
  assert.equal(B.readLedger().betsWon,1);
  assert.equal(campaign(storage).run.gold,276);
});

test("Bookie terms match the edge paid, and bought Hype fires once",()=>{
  const {C,B,run,st}=campaign();
  const fight=C.card(run)[0];
  st.bookieIdentity="felix-leashed";
  st.reputation.pragmatic=3;
  assert.ok(B.placeShadyEdge(run,"gate",fight).ok);
  assert.equal(run.gold,225);
  st.bookieIdentity="cassius";
  B.cancelPlay(run);
  assert.equal(run.gold,240);
  B.placeShadyEdge(run,"gate",fight);
  assert.equal(run.gold,218);
  let hype=0;
  for(let i=0;i<2;i++)B.applyEdgeToFight(run,{addHype:n=>{hype+=n}});
  assert.equal(hype,35);
  assert.equal(B.activePlay(run),null);
});

test("Dives guarantee one purse and leave three whole bouts on the cooldown",()=>{
  const {C,B,run,st}=campaign();
  const f=C.card(run)[0];
  const base=B.divePurse(run,f);
  st.bookieIdentity="cassius";
  st.reputation.greedy=3;
  B.placeDive(run,f);
  assert.equal(B.settleDive(run).purse,base+14);
  assert.equal(run.hp,25);
  assert.equal(B.settleDive(run),null);
  for(let i=3;i>0;i--){
    assert.equal(run.diveCooldown,i);
    assert.equal(B.placeDive(run,f).ok,false);
    B.resetPitBets(run);
  }
  assert.equal(B.placeDive(run,f).ok,true);
});

test("The Rigged Dive pays on a loss or opens the betrayal without paying for a win",()=>{
  for(const decline of [true,false]){
    const {S,C,B,st,run}=campaign();
    Object.assign(st.flags,{act3:true,act4:true,"felix-fix-accepted":true});
    assert.ok(B.placeDive(run,C.card(run)[0]).ok);
    const t=B.activePlay(run);
    assert.ok(t.fix);
    if(decline){
      B.clearPlay(run);
      assert.ok(S.refuseFix());
      assert.equal(S.refuseFix(),false);
      assert.equal(run.gold,240);
      assert.equal(st.reputation.defiant,1);
      assert.ok(!st.flags["highbox-mercy"]);
    }else{
      assert.ok(B.settleDive(run).fix);
      assert.ok(S.getState().flags["highbox-mercy"]);
      assert.equal(run.gold,240+t.purse);
      assert.equal(run.hp,25);
    }
    assert.equal(B.fixReady(),false);
    assert.ok(B.houseCapLifted());
  }
});

test("Cycle 2 restores the Six, keeps Rufus and Cassius, and masks the previous winner",()=>{
  const {S,D,st,storage}=campaign();
  assert.equal(D.chair(st),null);
  st.felixFate="pit";st.endings.bran=true;
  S.startNewCycle({force:true});
  const again=campaign(storage);
  assert.equal(again.S.characterWho("bookie").name,"Cassius");
  assert.equal(again.S.characterWho("yard").name,"Rufus");
  assert.equal(again.S.seatOccupantId("sabina"),"sabina");
  assert.equal(D.chair(again.st),"Helia");
});

test("Career victories, the Smith and rival encounters teach permanent weapon patterns",()=>{
  const {C,S,st,run}=campaign();
  const knows=id=>st.brotherhood.armory.blueprints.some(b=>b.id==="weapon-"+id);
  assert.equal(knows("trident"),false);
  S.noteBout({won:true,fightId:"sabina"});
  assert.ok(knows("curved"));
  assert.equal(knows("trident"),false);
  S.noteBout({won:true});
  assert.ok(knows("trident"));
  assert.equal(knows("greatsword"),false);
  S.noteBout({won:true});
  S.noteBout({won:true});
  assert.ok(knows("greatsword"));
  assert.ok(C.perform(run,"weapon","greatsword").ok);
  const alt=campaign();
  alt.S.noteBout({won:false,fightId:"quintus"});
  alt.st.missions.smith.returned.push("kit");
  alt.S.save(alt.st);
  assert.equal(alt.st.lifetimeWins,0);
  for (const key of ["trident","greatsword"]) assert.ok(alt.C.perform(alt.run,"weapon",key).ok);
});

test("The six rival rewards survive death and New Game Plus as knowledge, never gear",()=>{
  for (const [rival,spare,kill] of [["sabina","thread","needle"],["titus","rail","shank"],
    ["decimus","brace","maul"],["quintus","rig","pike"],["aurelius","whisper","gilt"]]) {
    for (const blood of [true,false]) {
      const {C,S,st,run,storage}=campaign();
      const chosen=blood?kill:spare, other=blood?spare:kill;
      S.announceBloodGames();
      S.applyAct4Fate(rival,blood);
      S.save(st);
      const items=bh=>blood ? bh.armory.blueprints.map(b=>b.id) : bh.techniques;
      assert.equal(items(st.brotherhood).filter(k=>k==="weapon-"+chosen).length,1);
      assert.ok(!C.perform(run,"weapon",other).ok);
      assert.ok(C.perform(run,"weapon",chosen).ok);
      assert.ok(C.perform(run,"refit","weighted").ok);
      C.saveRun(run);
      S.noteDeath({name:run.name,wins:3,cause:"sand"});
      C.clearRun();
      const next=campaign(storage);
      assert.ok(!next.run.locker.weapon.includes(chosen));
      assert.ok(!next.run.refits[chosen]);
      assert.ok(next.C.perform(next.run,"weapon",chosen).ok);
      assert.ok(next.S.startNewCycle({force:true}));
      const cycle=campaign(storage);
      assert.equal(cycle.st.rivalOutcomes[rival].status,"unresolved");
      assert.equal(cycle.run.weapon,"gladius");
      assert.ok(items(cycle.st.brotherhood).includes("weapon-"+chosen));
      assert.ok(!cycle.C.perform(cycle.run,"weapon",other).ok);
      assert.ok(cycle.C.perform(cycle.run,"weapon",chosen).ok);
    }
  }
});

test("Mara accepts the former and current trident for the same contract",()=>{
  for (const weapon of ["spear","trident","dual"]) {
    const {S,st}=campaign();
    st.missions.tavern.unlocked=true;
    st.flags["mission-tavern"]=true;
    st.missions.tavern.contractIdx=2;
    S.noteBout({won:true,weapon});
    assert.equal(st.missions.tavern.contractsDone.includes("trident-night"),weapon!=="dual");
  }
});

test("Pre-armory archives and older career counters can both earn patterns on migration",()=>{
  const {S,st,storage,C,run}=campaign();
  S.announceBloodGames();
  S.applyAct4Fate("sabina",false);
  S.startNewCycle({force:true});
  const old=JSON.parse(storage.get("gs-story-v1"));
  old.brotherhood.techniques=[];
  old.brotherhood.armory={blueprints:[],techniques:[],trophies:[]};
  storage.set("gs-story-v1",JSON.stringify(old));
  C.saveRun({...run,wins:4});
  const next=campaign(storage);
  assert.ok(next.st.brotherhood.techniques.includes("weapon-thread"));
  assert.ok(next.st.brotherhood.armory.blueprints.some(b=>b.id==="weapon-greatsword"));
});
