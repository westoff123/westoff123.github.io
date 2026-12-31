import {challenge,games,names,colors,pretty,seeded} from "./games.mjs";
import {createDash} from "./dash.mjs";
import {createRelay} from "./relay.mjs";
import {connect} from "./room.mjs";
import {$,read,save,sound,reduced,surface,runFrames,record,title,unlock} from "./ui.mjs";

const duel=$("#duel"),lounge=$("#lounge"),court=$("#court"),field=$("#net-field");
let link,state,roundGame,stop,finger,playingRound;
const button=(id,text,style="primary")=>'<button id="'+id+'" class="'+style+'">'+text+'</button>';
const picture=id=>'<img class="medal" alt="" src="'+id+'.svg">';
const action=(s)=>link.act(s);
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
  lounge.innerHTML=picture(game)+'<small>'+(mode==="cup"?"Shuffle Cup · ":"")+'You’re '+names[me]+'</small>'+
    '<h2>'+title(game)+'</h2><p>'+(games[game].online||games[game].rule)+'</p>'+
    button("net-ready",ready[me]?"Ready ✓":"Ready")+
    '<p class="status">'+(ready[1-me]?"Your rival is ready!":ready[me]?"Waiting for your rival…":"Both players tap Ready to start.")+'</p>';
  $("#net-ready").disabled=ready[me];
}
function showResult() {
  const {game,me,mode,values,winner,phase,round,code}=state;
  const final=phase==="result";
  if(final && read("last-win")!==code+round) {
    save("last-win",code+round);record(winner);
  }
  sound(winner===me?"win":"bounce");
  const verdict=winner<0?"Draw!":final?names[winner]+" wins!":winner===me?"Your point!":names[winner]+" scores!";
  let actions;
  if(!final) actions=button("next",winner<0?"Replay point":"Next point");
  else if(me===0) {
    const options=["cup",...Object.keys(games)].map(id=>
      '<option value="'+id+'" '+(id===mode?"selected":"")+'>'+title(id)+'</option>').join("");
    actions='<label for="pick-next">Play another match</label><select id="pick-next">'+options+'</select>'+button("rematch","Play again");
  } else actions="<p>Waiting for the host to pick the next match…</p>";
  const details=game==="puck"?"The puck slipped past "+names[1-winner]+".":names.map((n,i)=>n+" "+pretty(game,values[i])).join(" · ");
  lounge.innerHTML=picture(final?"cup":game)+'<small>'+title(mode)+'</small><h2>'+verdict+'</h2><p>'+details+'</p>'+actions+
    (final?button("end","Leave room","cancel"):"");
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
  if(phase==="play" && last?.phase==="play" && round===last.round) {
    roundGame?.receive?.(shot);
    return;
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
    if(state.done[me]) return locked();
    return startRound(game);
  }
  showResult();
}

function locked(value) {
  endRun();
  duel.dataset.state="locked";
  lounge.innerHTML=picture(state.game)+"<small>Score locked</small><h2>"+
    (value===undefined?"All set!":pretty(state.game,value))+"</h2><p>Waiting for your rival…</p>";
}
function startRound(id) {
  const {me,seed,round}=state;
  playingRound=round;
  const opts={me,sound,reduced,random:seeded(seed),
    finish(value){locked(value);link.act("score",{value});},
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
  switch(b.id) {
    case "exit":case "end":return state?$("#leave-dialog").showModal():toMenu();
    case "back-menu":return toMenu();
    case "invite":return invite(true);
    case "copy":return invite(false);
    case "net-ready":b.disabled=true;return action("ready");
    case "next":b.disabled=true;return action("next");
    case "rematch":b.disabled=true;return link.act("rematch",{game:$("#pick-next").value});
  }
});
$("#leave").onclick=toMenu;
