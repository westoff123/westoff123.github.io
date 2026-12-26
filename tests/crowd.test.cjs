const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context=vm.createContext({window:{}});
vm.runInContext("Math.random = () => { throw Error('Audience used combat RNG'); }",context);
for (const name of ["glory.js","crowd.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,"../gladiator",name),"utf8"),context,{filename:name});
}
const {GS_CROWD:C,GS_GLORY:G}=context.window;
const prisoner=(opts={})=>({name:"Nerva",glory:G.fresh(),wins:0,fans:0,...opts});
const begin=(opts={})=>C.begin({act:1,card:{},venue:"pit",...opts});
const step=(s,dt=.01,hp=1,foe=1,hype=0)=>C.tick(s,dt,hp,foe,hype);

test("A rookie gets silence, encouragement and ordinary cheers, never a name or a penalty",()=>{
  const s=begin();
  assert.equal(step(s),undefined);
  for (let i=0;i<10;i++) C.action(s,"swing");
  assert.equal(step(s,16).key,"wait");
  C.action(s,"salute");
  assert.equal(step(s,3).sound,"clap");
  assert.equal(s.chant,0);
  assert.equal(s.name,"");
  assert.equal(step(s,3,1,1,90),undefined);
  assert.equal(s.counts.idle,undefined);
});

test("Earned Glory titles, fame, fans and the crown give different receptions",()=>{
  const run=prisoner({wins:1,fans:13});
  assert.match(begin({act:2,run}).arrival,/city/);
  const detail={parries:3,combo:2,salutes:0,won:true,blood:false,hype:40,seconds:30,dare:false};
  G.settle(run,{id:"test",title:"Sand"},detail);
  assert.equal(G.title(run.glory),"Iron Saint");
  run.titles=1;
  const s=begin({act:2,run,venue:"rigged"});
  assert.equal(s.house,"crown");
  assert.equal(step(s).sound,"roar");
  assert.match(s.current.line,/champion|crown|won it/);
  assert.match(step(s,3).line,/Iron Saint!/);
  assert.equal(step(s,4).voice,"All Rome");
  assert.equal(s.chant,2);
  step(s,4);
  assert.equal(s.counts.name,2);
  assert.equal(begin({act:2,run,cold:true}).arrival.includes("golden boy"),true);
  assert.equal(begin({act:2,run:prisoner(),venue:"provincial"}).name,"");
});

test("All four houses read public context without revealing identities",()=>{
  const run=prisoner({wins:4});
  assert.equal(begin().house,"pit");
  assert.equal(begin({act:2,run,venue:"colosseum"}).house,"arena");
  assert.equal(begin({act:2,run,venue:"finals",bloodGames:true}).house,"games");
  const s=begin({act:2,run,venue:"finals",card:{act5:true,title:"Hidden Leader",kind:"firstLegend"}});
  assert.equal(s.house,"crown");
  assert.doesNotMatch(JSON.stringify(s),/First Legend|Varro|Hidden Leader/i);
  assert.match(begin({act:2,run,tone:"kind"}).arrival,/looks after/);
});

test("A single hit, gift, dare and Frenzy yield one reaction and no replay on load",()=>{
  const s=begin();
  for (const kind of ["signature","gift","dare","frenzy","frenzy"]) C.action(s,kind);
  assert.equal(step(s).key,"frenzy");
  assert.equal(s.serial,1);
  const copy=JSON.parse(JSON.stringify(s));
  C.action(copy,"frenzy");
  step(copy,3);
  assert.equal(copy.serial,1);
  assert.equal(copy.pending,null);
  assert.equal(copy.current,null);
  C.action(copy,"hit",2);
  assert.equal(step(copy).key,"pair");
  C.action(copy,"hit",4);
  assert.equal(step(copy,1).key,"four");
  C.action(copy,"hit",6);
  assert.match(step(copy,1).line,/6 straight/);
  const end=C.finish(copy,true,7,80);
  assert.equal(end.sound,"roar");
  assert.equal(C.finish(copy,true,7,80),undefined);
  assert.equal(step(copy,4),undefined);
  assert.equal(copy.serial,5);
});

test("A desperate reversal, a narrow escape and a block produce different calls",()=>{
  const s=begin();
  assert.equal(step(s,.1,.2,.9).key,"danger");
  assert.equal(step(s,3,.2,.9),undefined);
  assert.equal(step(s,.1,.2,.2).key,"comeback");
  assert.match(C.finish(s,true,2,30).line,/brink/);
  const q=begin();
  assert.equal(step(q,.1,.9,.19).key,"close");
  step(q,3);
  for (const event of ["evade","block","parry"]) {
    C.action(q,event);
    assert.equal(step(q).key,event);
    step(q,3);
  }
  const previous=q.current;
  assert.equal(previous,null);
  assert.equal(C.finish(q,false,4,80).sound,"gasp");
});

test("Impatience targets experienced inactivity or whiffs, with per-event cooldowns",()=>{
  const run=prisoner({wins:5});
  const before=JSON.stringify(run);
  const s=begin({act:2,run});
  step(s);
  assert.equal(step(s,10).sound,"boo");
  assert.equal(step(s,10),undefined);
  for (let i=0;i<5;i++) C.action(s,"roll");
  C.action(s,"evade");
  assert.equal(step(s).key,"evade");
  step(s,3);
  for (let i=0;i<8;i++) C.action(s,"swing");
  assert.equal(step(s).key,"repeat");
  assert.equal(JSON.stringify(run),before);
});

test("Challengers inherit an attributed deed or a Hall memory, never a predecessor's rank",()=>{
  const rivals={sabina:{name:"Sabina"},titus:{name:"Titus"}};
  const st={prisonerNumber:3,rivalOutcomes:{sabina:{byPrisoner:1,status:"killed"},
    titus:{byPrisoner:2,status:"spared"}},fallenPrisoners:[{name:"Rufus",number:2,wins:8,killerRivalId:"sabina"}]};
  assert.equal(C.deed(st,3,rivals),"");
  assert.equal(C.deed(st,1,rivals),"killed Sabina");
  const s=begin({st,rivals});
  assert.match(s.arrival,/Rufus, who spared Titus/);
  assert.equal(s.name,"");
  assert.match(C.memory(st,{},rivals,"sabina"),/took Rufus/);
  const legend={hall:[{name:"Rufus",record:{wins:8,high:7,title:"Iron Saint"}}]};
  st.rivalOutcomes={};
  assert.match(C.memory(st,legend,rivals),/7 in a row/);
  st.prisonerNumber=1;
  assert.equal(C.memory(st,legend,rivals),"");
});

test("Optional challenges respect gifts, stamina, Nerve, early rounds and short bouts",()=>{
  const base=["evade","Dodge",1];
  const o={round:2,weapon:{specialName:"Cast Net",specialStam:30},stamina:100,foeHp:200};
  const choose=more=>C.dare(base,{...o,...more});
  assert.equal(choose({})[1],"Land Cast Net");
  for (const condition of [{round:0},{nerve:true},{gift:"steel"},{stamina:20}]) assert.equal(choose(condition),base);
  assert.equal(choose({wounded:true})[0],"survive");
  const chain={round:3,weapon:{id:"dual"}};
  assert.equal(choose(chain)[2],4);
  assert.equal(choose({...chain,gift:"rose"}),base);
  assert.equal(choose({...chain,foeHp:60}),base);
});
