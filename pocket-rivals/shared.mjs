import {challenge,games,names,colors,shuffled,padCenter} from "./games.mjs?v=ice";
import {createPuck} from "./puck.mjs?v=ice";
import {createDash} from "./dash.mjs?v=slide";
import {comment} from "./banter.mjs";
import {animateDuel,props} from "./slapstick.mjs";
import {$,surface,sound,record,runFrames,unlock,updateSound,reduced} from "./ui.mjs?v=ice";

const arena=$("#arena"),board=$("#board"),canvas=$("#field"),halves=$("#halves"),overlay=$("#overlay");
const c=surface(canvas,640);
const players=[0,1],fingers=new Map();
let mode,id,deck,score,ready,game,winner,detail,beforePause,seconds,lastCount,stop;
let round=0;
const stage='<canvas class="mascots" width="720" height="340" aria-label="Coral and Cyan"></canvas>';

function state(next) {
  arena.dataset.state=next;
  fingers.clear();
  halves.replaceChildren();
  overlay.hidden=true;
  overlay.replaceChildren();
  if(next) {
    const dots=i=>'<b class="'+(i?"bottom":"top")+'">'+[1,2,3].map(n=>'<i class="'+(score[i]>=n?"on":"")+'"></i>').join("")+'</b>';
    document.querySelectorAll(".counter").forEach(row=>{
      row.innerHTML='<span class="top">'+score[0]+'</span>'+dots(0)+dots(1)+'<span>'+score[1]+'</span>';
    });
  }
}
function both(content) {
  halves.innerHTML=players.map(i=>'<div class="half '+(i?"":"top")+'">'+content(i)+'</div>').join("");
}
function orient(){
  board.classList.toggle("turn",matchMedia("(orientation:landscape) and (max-height:540px)").matches);
}
window.addEventListener("resize",orient);

export function playLocal(selected) {
  mode=selected;
  deck=shuffled();
  score=[0,0];
  $("#menu").hidden=true;
  document.body.classList.add("playing");
  arena.hidden=false;
  orient();
  window.scrollTo(0,0);
  next(true);
  stop=runFrames(update,paint);
}
function next(change) {
  if(change) id=mode==="cup"?deck.pop():mode;
  arena.dataset.game=id;
  const options={point,sound,reduced,random:Math.random};
  game=id==="puck"?createPuck(options):id==="dash"?createDash(options):challenge(id,options);
  state("ready");
  ready=[false,false];
  both(i=>'<div class="flag">'+names[i]+' · First to 3</div><img alt="" src="'+id+'.svg?v=splat"><h2>'+games[id].name+
    '</h2><p>'+games[id].rule+'</p><button class="primary" data-ready="'+i+'">Ready</button>');
}

function markReady(i) {
  if(ready[i]) return;
  ready[i]=true;
  const button=$('[data-ready="'+i+'"]');
  button.disabled=true;
  button.textContent="Ready ✓";
  sound("hit");
  if(ready.every(Boolean)) countdown();
}
function countdown() {
  state("count");
  lastCount=0;
  seconds=1.65;
}
function point(who,text,values,bait) {
  if(arena.dataset.state!=="play") return;
  if(who>=0) score[who]++;
  round++;
  winner=who;
  detail=comment({game:id,winner,round,score,values,bait});
  state("point");
  seconds=2.2;
  sound(id==="puck"?"goal":who<0?"bounce":"win");
  showPoint(text);
}
function showPoint(text) {
  both(i=>stage+'<div class="flag">'+(text || names[i])+'</div><h2>'+(winner<0?"Draw!":winner===i?"Your point!":names[winner]+" scores")+
    '</h2><p>'+detail+'</p>');
  const at=performance.now()+(reduced?-1500:360);
  const events=players.map(i=>winner<0 || winner===i?{at,item:props[(round+i)%props.length]}:null);
  halves.querySelectorAll(".mascots").forEach(canvas=>animateDuel(canvas,{winner,events,play:sound}));
}
function update(dt) {
  switch(arena.dataset.state) {
    case "count": {
      seconds-=dt;
      const n=Math.ceil(seconds/.55);
      if(n<=0) {state("play");if(id!=="flash") sound("go");}
      else if(lastCount!==n) {lastCount=n;both(()=>'<h2>'+n+'</h2>');sound("bounce");}
      break;
    }
    case "play": game.tick(dt);break;
    case "point":
      if((seconds-=dt)<=0) {
        if(score[winner]===3) result();
        else if(mode==="cup" && winner>=0) next(true);
        else {next(false);countdown();}
      }
      break;
  }
}
function paint() {
  if(!["count","play","point"].includes(arena.dataset.state)) return;
  c.fillStyle="#111229";c.fillRect(0,0,360,640);
  if(id==="puck") return game.draw(c);
  for(const i of players) {
    c.save();
    if(i===0) {c.translate(360,300);c.rotate(Math.PI);}
    else c.translate(0,340);
    c.beginPath();c.rect(0,0,360,300);c.clip();
    game.drawSide(c,i);
    c.restore();
  }
}
function result() {
  state("result");
  stop();
  record(winner);
  overlay.hidden=false;
  overlay.innerHTML=stage+'<h2 style="--champ:'+colors[winner]+'">'+names[winner]+' wins!</h2>'+
    '<p>Coral '+score[0]+' &nbsp;–&nbsp; '+score[1]+' Cyan</p><button id="again-match" class="primary">Rematch</button><button class="plain" id="quit">Pick a game</button>';
  animateDuel(overlay.querySelector("canvas"),{winner,crown:true,events:[null,null],play:sound});
}
function pause() {
  if(arena.hidden || ["paused","result"].includes(arena.dataset.state)) return;
  beforePause=arena.dataset.state;
  stop();
  fingers.clear();
  players.forEach(i=>game.key?.(i,0));
  arena.dataset.state="paused";
  overlay.hidden=false;
  overlay.innerHTML='<h2>Paused</h2><p>'+games[id].rule+'</p><button id="sound-toggle"></button><button class="primary" id="resume">Resume</button><button class="plain" id="quit">Pick a game</button>';
  updateSound();
}
function resume() {
  overlay.hidden=true;
  overlay.replaceChildren();
  if(beforePause==="play" || beforePause==="count") countdown();
  else arena.dataset.state=beforePause;
  stop=runFrames(update,paint);
}
function quit() {
  stop();
  state("");
  arena.hidden=true;
  document.body.classList.remove("playing");
  $("#menu").hidden=false;
}
arena.addEventListener("click",e=>{
  const b=e.target.closest("button");
  if(!b) return;
  unlock();
  if(b.dataset.ready!==undefined) return markReady(Number(b.dataset.ready));
  switch(b.id) {
    case "pause":return pause();
    case "resume":return resume();
    case "quit":return quit();
    case "again-match":return playLocal(mode);
    case "sound-toggle":updateSound(true);break;
  }
});
document.addEventListener("visibilitychange",()=>{if(document.hidden) pause();});
window.addEventListener("pagehide",pause);

// A finger keeps its starting side even when it crosses the center line.
function position(e) {
  const r=canvas.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  return board.classList.contains("turn")?[360*y,640*(1-x)]:[360*x,640*y];
}
canvas.addEventListener("pointerdown",e=>{
  if(arena.dataset.state!=="play" || e.button!==0) return;
  e.preventDefault();
  const [x,y]=position(e),i=Number(y>=320);
  if([...fingers.values()].includes(i)) return;
  fingers.set(e.pointerId,i);
  canvas.setPointerCapture(e.pointerId);
  if(id==="puck") game.down(i,x,y);
  else if(i) game.down(i,x,y-340);
  else game.down(i,360-x,300-y);
});
canvas.addEventListener("pointermove",e=>{
  const i=fingers.get(e.pointerId);
  if(i!==undefined) game.move?.(i,...position(e));
});
function lift(e) {
  const i=fingers.get(e.pointerId);
  if(i!==undefined) game.up?.(i);
  fingers.delete(e.pointerId);
}
for(const name of ["pointerup","pointercancel","lostpointercapture"]) canvas.addEventListener(name,lift);
function key(e) {
  if(arena.hidden || e.repeat) return;
  const code=e.key.toLowerCase();
  if(code==="escape" && e.type==="keydown") return arena.dataset.state==="paused"?resume():pause();
  const index="qweasduiojkl".indexOf(code);
  if(index<0 || code.length!==1) return;
  const i=Number(index>=6),k=index%6,down=e.type==="keydown";
  if(arena.dataset.state==="ready" && down) return markReady(i);
  if(arena.dataset.state!=="play") return;
  if(id==="puck") game.key(i,down?k%3-1:0);
  else if(down) {
    if(id==="echo" && k%3===2) return;
    const center=id==="echo"?padCenter(k-(k>2?1:0),2):padCenter(k,3);
    game.down(i,...center);
  }
}
document.addEventListener("keydown",key);
document.addEventListener("keyup",key);
