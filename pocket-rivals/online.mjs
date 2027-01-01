import {comment} from "./banter.mjs";
import {props,prop,animateDuel} from "./slapstick.mjs";
import {challenge,games,names,colors,pretty,seeded} from "./games.mjs?v=ice";
import {createDash} from "./dash.mjs?v=slide";
import {createRelay} from "./relay.mjs?v=ice";
import {drawPower} from "./rink-view.mjs";
import {connect} from "./room.mjs?v=ice";
import {$,read,save,sound,reduced,surface,runFrames,record,title,unlock} from "./ui.mjs?v=ice";

const duel=$("#duel"),lounge=$("#lounge"),court=$("#court"),field=$("#net-field");
let link,state,roundGame,stop,finger,playingRound,bait;
const button=(id,text,style="primary")=>'<button id="'+id+'" class="'+style+'">'+text+'</button>';
const picture=id=>'<img class="medal" alt="" src="'+id+'.svg?v=splat">';
let events=[];
const stage='<canvas class="mascots" width="720" height="340" aria-label="Coral and Cyan"></canvas>';
function tray() {
  const controls=props.map(item=>`<button data-throw="${item}" aria-label="Throw ${item}"><canvas width="100" height="88" aria-hidden="true"></canvas></button>`);
  return '<div class="tray"><span aria-live="polite"></span>'+controls.join("")+'</div>';
}

function updatePranks() {
  const {winner,phase,me,pranks=[null,null]}=state;
  const canvas=$(".mascots");
  const now=performance.now();
  events=pranks.map((item,i)=>{
    canvas.dataset[names[i].toLowerCase()]=item||"";
    if(!item) return null;
    if(events[i]?.item===item) return events[i];
    return {item,at:now+(reduced?-1500:320)};
  });
  animateDuel(canvas,{winner,crown:phase==="result",events,play:sound});
  for(const b of lounge.querySelectorAll("[data-throw]")) {
    b.disabled=!!pranks[me];
    b.classList.toggle("picked",pranks[me]===b.dataset.throw);
    const icon=b.querySelector("canvas");
    const ctx=icon.getContext("2d");
    ctx.clearRect(0,0,100,88);
    prop(ctx,b.dataset.throw,50,47,.96,-.32);
  }
  const [mine,theirs]=[pranks[me],pranks[1-me]];
  $(".tray span").textContent=theirs?names[1-me]+" hit you with a "+theirs+"!":
    mine?"You threw a "+mine+"!":"Throw one at "+names[1-me];
}
const url=code=>new URL("?room="+code,location.href).href;

function endRun() {
  stop?.();
  roundGame=null;finger=null;
  court.hidden=true;
  document.body.classList.remove("running");
  lounge.hidden=false;
}
function toMenu() {
  endRun();
  link?.leave();
  link=state=null;
  duel.hidden=true;
  $("#menu").hidden=false;
  $("#leave-dialog").close();
  history.replaceState(null,"",location.pathname);
  window.scrollTo(0,0);
}
function closed(message) {
  endRun();
  state=link=null;
  $("#leave-dialog").close();
  $("#scores").replaceChildren();
  $("#message").textContent="";
  $("#room-title").textContent="Pocket Rivals";
  duel.dataset.state="closed";
  lounge.innerHTML=picture("cup")+"<h2>Room unavailable</h2><p></p>"+button("back-menu","Back to games");
  lounge.querySelector("p").textContent=message;
}
export function openRoom(initial) {
  events=[];
  bait=null;
  $("#menu").hidden=true;
  duel.hidden=false;
  duel.dataset.state="connecting";
  $("#scores").replaceChildren();
  $("#message").textContent="";
  $("#room-title").textContent="Pocket Rivals";
  lounge.innerHTML='<img class="brand" src="rivals.svg" alt=""><p>Connecting…</p>';
  window.scrollTo(0,0);
  link=connect(initial,{change,closed,notice:text=>$("#message").textContent=text});
}

function scoreLine() {
  const {score,me}=state;
  const player=i=>'<span style="color:'+colors[i]+'">'+names[i]+(me===i?" · You":"")+' <b>'+score[i]+'</b></span>';
  $("#scores").innerHTML=player(0)+'<small>First to 3</small>'+player(1);
}

function ready() {
  const {game,mode,me,ready}=state;
  lounge.innerHTML=stage+'<small>'+(mode==="cup"?"Shuffle Cup · ":"")+'You’re '+names[me]+'</small>'+
    '<h2>'+title(game)+'</h2><p>'+(games[game].online||games[game].rule)+'</p>'+
    (game==="puck"?powerKey():"")+button("net-ready",ready[me]?"Ready ✓":"Ready")+
    '<p class="status">'+(ready[1-me]?"Your rival is ready!":ready[me]?"Waiting for your rival…":"Both players tap Ready to start.")+'</p>'+tray();
  $("#net-ready").disabled=ready[me];
  for(const icon of lounge.querySelectorAll("[data-power]")) {
    const c=icon.getContext("2d");
    c.translate(48,48);
    c.scale(1.9,1.9);
    drawPower(c,icon.dataset.power);
  }
  updatePranks();
}
function powerKey() {
  const powers={rocket:"Speed up",hook:"Bend shot",freeze:"Shrink stick"};
  return '<div class="power-key">'+Object.entries(powers).map(([kind,tip])=>
    '<div><canvas width="96" height="96" data-power="'+kind+'" aria-hidden="true"></canvas><strong>'+kind+'</strong>'+tip+'</div>').join("")+'</div>';
}
function showResult() {
  const {game,me,mode,values,winner,phase,round,code}=state;
  const final=phase==="result";
  if(final && read("last-win")!==code+round) {
    save("last-win",code+round);record(winner);
  }
  sound(game==="puck"?"goal":winner===me?"win":"bounce");
  const verdict=winner<0?"Draw!":final?names[winner]+" wins!":winner===me?"Your point!":names[winner]+" scores!";
  let actions;
  if(!final && game==="puck") {
    actions='<p class="status" role="status">'+(mode==="cup"?"Next game coming up…":"Next serve starts automatically…")+'</p>';
  } else if(!final) actions=button("next",winner<0?"Replay point":"Next point");
  else if(me===0) {
    const options=["cup",...Object.keys(games)].map(id=>
      '<option value="'+id+'" '+(id===mode?"selected":"")+'>'+title(id)+'</option>').join("");
    actions='<label for="pick-next">Play another match</label><select id="pick-next">'+options+'</select>'+button("rematch","Play again");
  } else actions="<p>Waiting for the host to pick the next match…</p>";
  const details=game==="puck"
    ? (state.returns?state.returns+" return"+(state.returns===1?"":"s")+" before the goal.":"Straight in from center ice.")
    : names.map((n,i)=>n+" "+pretty(game,values[i])).join(" · ");
  lounge.innerHTML=stage+'<small>'+title(mode)+'</small><h2>'+verdict+'</h2><p class="quip">'+comment({...state,bait})+'</p><p class="stats">'+details+'</p>'+tray()+actions+
    (final?button("end","Leave room","cancel"):"");
  updatePranks();
}

function change(next) {
  const last=state;
  state=next;
  const {phase,me,game,code,mode,round,shot}=state;
  if(!last) {
    history.replaceState(null,"",url(code));
    duel.style.setProperty("--me",colors[me]);
    $("#room-title").textContent="Room "+code;
  }
  if(phase===last?.phase && round===last.round) {
    if(phase==="play") return roundGame?.receive?.(shot);
    // A reaction is cosmetic. Leave the rematch picker and Ready button
    // intact when only the two mascots have changed.
    if(phase!=="ready" || last.ready.every((v,i)=>v===state.ready[i])) return updatePranks();
  }
  endRun();
  duel.dataset.state=phase;
  window.scrollTo(0,0);
  if(phase==="waiting") {
    lounge.innerHTML=picture(mode)+'<small>'+title(mode)+'</small><h2>Invite a rival</h2>'+
      '<p>Send the link or have your friend enter this code on their phone.</p><div id="pin">'+code+'</div>'+
      button("invite",navigator.share?"Share invite":"Copy invite link")+
      (navigator.share?button("copy","Copy link","cancel"):"")+
      '<p class="status" id="copied">Waiting for your rival…</p>';
    return;
  }
  scoreLine();
  if(phase==="ready") return ready();
  if(phase==="play") {
    events=[];
    bait=null;
    if(state.done[me]) return locked();
    return startRound(game);
  }
  showResult();
}

function locked(value) {
  endRun();
  duel.dataset.state="locked";
  lounge.innerHTML=picture(state.game)+"<small>Score locked</small><h2>"+
    (bait?"You tapped a "+bait+"!":value===undefined?"All set!":pretty(state.game,value))+"</h2><p>Waiting for your rival…</p>";
}
function startRound(id) {
  const {me,seed,round}=state;
  playingRound=round;
  const opts={me,round,seed,sound,reduced,random:seeded(seed),
    finish(value,decoy){bait=decoy;locked(value);link.act("score",{value});},
    send:shot=>link.act("shot",shot)};
  const puck=id==="puck";
  roundGame=puck?createRelay(opts):id==="dash"?createDash(opts):challenge(id,opts);
  roundGame.receive?.(state.shot);
  const height=puck?640:300,ctx=surface(field,height);
  lounge.hidden=true;
  court.hidden=false;
  court.classList.toggle("long",puck);
  document.body.classList.add("running");
  $("#court-title").textContent=title(id);
  $("#cue").textContent=games[id].online||games[id].rule;
  duel.dataset.state="count";
  let remaining=1.65,shown=0;
  const count=$("#count");
  count.hidden=false;
  const paint=()=>{
    ctx.fillStyle="#14112e";ctx.fillRect(0,0,360,height);
    ctx.save();
    if(puck) roundGame.draw(ctx);
    else roundGame.drawSide(ctx,me);
    ctx.restore();
  };
  stop=runFrames(dt=>{
    if(document.hidden) return;
    if(remaining>0) {
      remaining-=dt;
      const n=Math.ceil(remaining/.55);
      if(n===shown) return;
      shown=n;
      if(n===0) {
        count.hidden=true;duel.dataset.state="play";if(id!=="flash") sound("go");
      } else {count.textContent=n;sound("bounce");}
    } else roundGame.tick(dt);
  },paint);
}

function position(event) {
  const r=field.getBoundingClientRect();
  return [(event.clientX-r.left)*360/r.width,(event.clientY-r.top)*(state.game==="puck"?640:300)/r.height];
}
court.addEventListener("pointerdown",event=>{
  if(duel.dataset.state!=="play" || finger!==null || event.button!==0 || playingRound!==state.round) return;
  event.preventDefault();
  finger=event.pointerId;
  court.setPointerCapture(finger);
  roundGame.down(state.me,...position(event));
});
court.addEventListener("pointermove",event=>{
  if(event.pointerId===finger) roundGame?.move?.(state.me,...position(event));
});
for(const name of ["pointerup","pointercancel","lostpointercapture"]) {
  court.addEventListener(name,event=>{if(finger===event.pointerId) finger=null;});
}

async function invite(share) {
  const address=url(state.code);
  if(share && navigator.share) {
    try {await navigator.share({title:"Pocket Rivals",text:"Join my duel!",url:address});return;}
    catch(err){if(err.name==="AbortError")return;}
  }
  try {
    await navigator.clipboard.writeText(address);
    if($("#copied")) $("#copied").textContent="Invite link copied!";
  } catch {
    if($("#copied")) $("#copied").textContent=address;
  }
}
duel.addEventListener("click",event=>{
  const b=event.target.closest("button");
  if(!b || b.disabled) return;
  unlock();
  if(b.dataset.throw) return link.act("prank",{item:b.dataset.throw});
  switch(b.id) {
    case "exit":case "end":return state?$("#leave-dialog").showModal():toMenu();
    case "back-menu":return toMenu();
    case "invite":return invite(true);
    case "copy":return invite(false);
    case "net-ready":b.disabled=true;return link.act("ready");
    case "next":b.disabled=true;return link.act("next");
    case "rematch":b.disabled=true;return link.act("rematch",{game:$("#pick-next").value});
  }
});
$("#leave").onclick=toMenu;
