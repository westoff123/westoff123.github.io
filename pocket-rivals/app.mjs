import {games} from "./games.mjs?v=slide";
import {playLocal} from "./shared.mjs?v=slide";
import {openRoom} from "./online.mjs?v=slide";
import {$,unlock,sound,updateSound,record} from "./ui.mjs?v=slide";

let local=false;
function setMode(shared) {
  local=shared;
  $("#online").setAttribute("aria-pressed",String(!local));
  $("#local").setAttribute("aria-pressed",String(local));
  $("#join-line").hidden=local;
  $("#menu h2").textContent=local?"Pick a duel":"Host a duel";
}
$("#tiles").innerHTML=Object.entries(games).map(([id,{name}])=>
  '<button data-game="'+id+'"><img src="'+id+'.svg?v=splat" alt=""><strong>'+name+'</strong></button>').join("");
$("#menu").addEventListener("click",event=>{
  const b=event.target.closest("button");
  if(!b) return;
  unlock();
  const game=b.id==="cup"?"cup":b.dataset.game;
  if(game) {
    sound("hit");
    return local?playLocal(game):openRoom({type:"create",game});
  }
  switch(b.id) {
    case "reset":return record(-1);
    case "local":return setMode(true);
    case "online":return setMode(false);
    case "help":return $("#info").showModal();
    case "join":$("#join-dialog").showModal();$("#code").focus();break;
  }
});
$("#volume").onclick=$("#sound").onclick=()=>updateSound(true);
document.querySelectorAll("dialog .cancel").forEach(b=>b.onclick=()=>b.closest("dialog").close());
$("#code").oninput=e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,"");
$("#code-form").onsubmit=e=>{
  e.preventDefault();
  $("#join-dialog").close();
  unlock();
  openRoom({type:"join",code:$("#code").value});
};
setMode(false);
record();
updateSound();
const code=(new URLSearchParams(location.search).get("room")||"").toUpperCase();
if(/^[A-Z]{5}$/.test(code)) openRoom({type:"join",code});
