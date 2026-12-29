import {act,addPlayer,card,cleanName,clueLimit,defaults,limit,newGame,view} from "./game.mjs?v=recap";
import {allWords,decks,words} from "./words.mjs?v=recap";
import {read,write,request,seatKey,syncDelay} from "./room.mjs?v=sync";

const app=document.querySelector("#app");
const popup=document.querySelector("#popup");
const toast=document.querySelector("#toast");
const connection=document.querySelector("#connection");
const $=selector=>document.querySelector(selector);
const icon=name=>`<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const esc=text=>String(text).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const duck='<img src="duck.svg" class="duck" alt="">';
const button=(label,action,style="primary",extra="")=>`<button type="button" class="${style}" data-do="${action}" ${extra}>${label}</button>`;
const nicknames=["Goose Willis","Quackie Chan","Soup Wizard","Wet Sock","Tiny Tornado","Pickle Rickshaw","Crouton","Lord Honk","Hotdog CEO","Bread Pirate","Pond Scum","Captain Pants","Snack Goblin","Mayo Mayor","Disco Shrimp","Sir Waddles","Feral Muffin","Unpaid Intern","Chaos Potato","Suspicious Egg"];
const colors=["#ffcf49","#ff979d","#78e5ca","#b6a1f8","#ffb471","#99dfff"];
const name=id=>esc(state.players.find(p=>p.id===id)?.name || "");
const avatar=(p,large=false)=>`<span class="face ${large?"big":""}" style="--swatch:${colors[(Number(p.id)-1)%colors.length]}">${esc([...p.name][0].toUpperCase())}</span>`;
const saved=()=>read("localStorage","seat");
const session=game=>write("sessionStorage","pass",game);
const isHost=()=>!!local || state?.host===state?.me;
const actionText=(label,disabled=false)=>`<button class="primary" type="submit" ${disabled?"disabled":""}>${label}</button>`;
let state=null, credentials=null, local=null, privateCard=null, pick=null;
let localNames=["","",""], options={...defaults},handed=false;
let pollTimer,activePoll,changedAt=0,saveAfter=0,retryDelay=0,pendingJoin=null;
let toastTimer,busy=false,screen="",modal="",frozenUntil=0;
let lastTap=null,pendingSettings=null,privacyVersion=0,editingGame=null;

function notify(text) {
  clearTimeout(toastTimer);
  toast.hidden=false;
  toast.textContent=text;
  toastTimer=setTimeout(()=>toast.hidden=true,3400);
}

function hideModal() {
  popup.close();
  popup.replaceChildren();
  modal="";
}

function dialog(kind,title,content) {
  modal=kind;
  popup.innerHTML=`<div class="dialog-title"><h2 id="modal-title">${title}</h2>${button(icon("close"),"dismiss","round",'aria-label="Close"')}</div>${content}`;
  if (!popup.open) popup.showModal();
}

function howTo() {
  dialog("help","How to play",`
    <ol class="rules">
      <li><strong>Gather your flock.</strong> Get 3–12 players together. Start a room and share the code, or pass one phone.</li>
      <li><strong>Peek in private.</strong> Everyone sees the category. The flock also gets a secret word or phrase. The imposter uses the category to bluff.</li>
      <li><strong>Give one clue aloud.</strong> A random player goes first. Say a one-word hint without giving away the answer. Type it for the end-of-round recap if you like, then tap Ready.</li>
      <li><strong>Discuss and vote.</strong> Pick the duck you suspect. The most votes catches the imposter. A tie or a wrong pick lets them escape.</li>
    </ol>
    <p>The flock earns 1 point each for a catch. An escaping imposter gets 2. Turn on <b>Last quack</b> for one chance to steal the win by guessing the word.</p>
    ${button("Got it","dismiss")}`);
}

function page(key,html,handoff=false) {
  const change=key!==screen || handoff;
  screen=key;
  document.body.dataset.screen=key;
  app.innerHTML=html;
  if (change) {
    window.scrollTo(0,0);
    const h=app.querySelector("h1");
    if (h) {h.tabIndex=-1; h.focus({preventScroll:true});}
  }
}

function home() {
  const last=saved();
  const resume=last && Date.now()-last.time<14400000 && /^[A-Z]{5}$/.test(last.code);
  page("home",`<section class="landing">
    <div class="hero">
      <h1><img src="logo.svg" alt="Odd Duck"></h1>
      <img class="flock" src="flock.svg" alt="A mustached duck in sunglasses flanked by two suspicious friends">
    </div>
    <div class="home-actions">
      <div class="water" aria-hidden="true"></div>
      <p class="tagline">One secret word. One imposter.</p>
      <p class="meta">3–12 players <span>•</span> No TV needed</p>
      <div class="choices">
        ${button(icon("plus")+"Create room","create")}
        ${button(icon("code")+"Join room","join","secondary")}
      </div>
      ${button(icon("phone")+"Pass one phone","pass","plain")}
      ${resume?button("Rejoin room "+last.code,"resume","small"):""}
    </div>
  </section>`);
}

function optionsText(values) {
  return decks[values.deck]+(values.steal?" · Last quack":"");
}

function optionsPanel(values,editable=true) {
  if (!editable) return `<p class="guest-settings">${optionsText(values)}</p>`;
  return `<fieldset class="settings"><legend>Game options</legend>
    <label class="deck">Category<select name="deck">${Object.entries(decks).map(([id,label])=>`<option value="${id}" ${values.deck===id?"selected":""}>${label} · ${(words[id] ?? allWords).length}</option>`).join("")}</select></label>
    <label class="switch-row"><span><b>Last quack</b><small>A caught imposter gets one guess to steal the win.</small></span><input type="checkbox" name="steal" ${values.steal?"checked":""}></label>
  </fieldset>`;
}

function nameField(value="",i=-1) {
  const numbered=i>=0;
  return `<div class="name-field">
    <input aria-label="${numbered?"Player "+(i+1):"Your nickname"}" name="player" maxlength="16" required autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(value)}" placeholder="${numbered?"Player "+(i+1):"Your nickname"}">
    ${numbered && i>=3?button(icon("close"),"delete","round",`data-i="${i}" aria-label="Remove player ${i+1}"`):button(icon("dice"),"dice","round",'aria-label="Random nickname"')}
  </div>`;
}

function setup(type,code="") {
  const join=type==="join",pass=type==="pass";
  const nick=read("localStorage","name") || "";
  page(type,`<section class="sheet setup">
    ${duck}
    <h1>${join?"Join a room":pass?"Pass one phone":"Create a room"}</h1>
    <p>${pass?"Add your flock, then hand the phone around.":join?"Get the code from your host.":"You play too! Invite friends once you’re in."}</p>
    <form id="entry" data-type="${type}">
      ${join?`<label for="room-code">Room code</label><input id="room-code" name="room" autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="off" inputmode="text" required maxlength="5" minlength="5" value="${esc(code)}" placeholder="ABCDE">`:""}
      ${pass?`<div class="names">${localNames.map(nameField).join("")}</div>
        ${localNames.length<limit?button(icon("plus")+"Add player","add","plain"):""}
        ${optionsPanel(options)}
        ${editingGame?"<small>Keep the same nicknames to carry scores into the next round.</small>":""}`:`<label>Nickname</label>${nameField(nick)}`}
      <p class="form-error" role="alert"></p>
      ${actionText(join?"Join room":pass?"Deal the cards":"Create room")}
    </form>
    ${button("Back","home","plain")}
  </section>`);
}

function playerList(manage=false) {
  const offline=state.offline || [];
  return `<ul class="players">${state.players.map(p=>`<li>
    ${avatar(p)}<strong>${esc(p.name)}${!local && p.id===state.me?" (you)":""}</strong>
    ${offline.includes(p.id)?'<small>Offline</small>':""}
    ${!local && p.id===state.host?`<span class="badge">${icon("crown")}Host</span>`:""}
    ${manage && isHost() && p.id!==state.me?button(icon("close"),"remove","round",`data-id="${p.id}" aria-label="Remove ${esc(p.name)}"`):""}
  </li>`).join("")}</ul>`;
}
function startLabel(n) {
  return n<3 ? "Waiting for "+(3-n)+" more" : "Start round";
}
function lobby() {
  const n=state.players.length;
  return `<h1>Room code</h1>
    <div class="pin">${credentials.code}</div>
    <div class="invites">
      ${button(icon("share")+"Invite friends","invite","small")}
      ${button(icon("copy")+"Copy link","copy","small")}
    </div>
    <div class="section-name"><h2>Players · ${n}/${limit}</h2>${button("Manage","manage","plain")}</div>
    ${playerList()}
    ${optionsPanel(state.options,isHost())}
    ${isHost()?button(startLabel(n),"start","primary",n<3?"disabled":""):`<p class="waiting">Waiting for ${name(state.host)} to start…</p>`}`;
}

function countText() {
  const ready=state.phase==="deal";
  return `${ready?state.ready.length:state.votes} of ${state.players.length} ${ready?"ready":"votes in"}`;
}

function hiddenCard() {
  const ready=state.ready.length;
  if (!local && state.ready.includes(state.me)) {
    return `${duck}<h1>Card hidden</h1><p>Everyone will see who goes first when all the cards are hidden.</p>
      <p class="count" role="status">${countText()}</p>
      ${button(icon("eye")+"Peek again","peek","plain")}`;
  }
  if (privateCard) {
    const label=local ? (ready+1===state.players.length?"Hide & see who starts":"Hide & pass") : "Hide & ready";
    return secret(privateCard)+button(label,"ready");
  }
  return `<h1>${local?"Pass to "+name(state.me):"Your secret card"}</h1>
    <p>${local?"Only "+name(state.me)+" should look.":"Keep your screen to yourself."}</p>
    <button data-do="flip" class="card-back">${duck}<span>Tap to reveal</span></button>
    <p class="count" role="status">${countText()}</p>`;
}

function categoryTag(label) {
  return label ? `<div class="category"><span>Category</span><strong>${esc(label)}</strong></div>` : "";
}

function secret(data) {
  return `<div class="secret ${data.imposter?"odd":""}">
    <p class="eyebrow">For ${name(state.me)} only</p>
    ${duck}${categoryTag(data.category)}
    <h1>${data.imposter?"You’re the imposter!":esc(data.word)}</h1>
    <p>${data.imposter?"Bluff with a clue that fits the category.":"Keep this secret. Hint at it with just one word."}</p>
  </div>`;
}

function speakerLine() {
  const speaker=state.players.find(p=>p.id===state.order[state.turn]);
  return speaker.name+(state.turn===0?" goes first!":" is up!");
}

function clueEntry(who) {
  return `<div class="clue-entry">
      <label for="clue-word">${local?name(who)+"’s clue":"Your clue"} <small>Optional</small></label>
      <input id="clue-word" name="clue" maxlength="${clueLimit}" autocomplete="off" autocorrect="off"
        spellcheck="false" enterkeyhint="done" placeholder="Type what you said" aria-describedby="clue-note">
      <small id="clue-note">Leave blank or save it for the recap.</small>
    </div>
    ${button(state.turn+1===state.order.length?"Ready · Vote now":"Ready","next")}`;
}

function clue() {
  const who=state.order[state.turn],first=state.turn===0,yours=!local && who===state.me;
  const speaker=state.players.find(p=>p.id===who);
  return `<p class="eyebrow">${first?'<span class="random-pick">Random pick · </span>':""}<span>Clue ${state.turn+1} of ${state.order.length}</span></p>
    ${avatar(speaker,true)}
    <h1>${esc(speakerLine())}</h1>
    <p>${yours?"That’s you! ":""}Give a one-word clue out loud.</p>
    <ol class="order">${state.order.map((id,i)=>`<li class="${i===state.turn?"now":i<state.turn?"done":""}">${i<state.turn?icon("check"):i+1} ${name(id)}</li>`).join("")}</ol>
    ${local || yours ? clueEntry(who):`<p class="waiting">Waiting for ${name(who)}…</p>`}
    <div class="inline">
      ${!local?button(icon("eye")+"My card","peek","plain"):""}
      ${"speechSynthesis" in window?button(icon("sound")+"Announce","announce","plain"):""}
    </div>
    ${!local && isHost() && !yours?button("Skip this turn","skip","plain"):""}`;
}

function vote() {
  if (local && !handed) return `${duck}<h1>Pass to ${name(state.me)}</h1>
    <p>${state.votes===0?"Discuss the clues together first. ":""}Keep your vote secret.</p>
    ${button("I’m "+name(state.me)+" · Vote","hand")}`;
  if (state.voted) return `${duck}<h1>Vote locked!</h1><p>The flock is deciding…</p><p class="count" role="status">${countText()}</p>`;
  return `<h1>Who’s bluffing?</h1>
    <p>${local?name(state.me)+", choose a suspect.":"Talk it out, then vote in private."}</p>
    <div class="ballot">${state.players.filter(p=>p.id!==state.me).map(p=>button(avatar(p)+esc(p.name),"pick","option",`data-id="${p.id}" aria-pressed="${p.id===pick}"`)).join("")}</div>
    ${button("Lock vote","vote","primary",pick?"":"disabled")}
    <p class="count" role="status">${countText()}</p>`;
}

function guess() {
  const who=name(state.imposter);
  if (local && !handed) return `${duck}<h1>${who} got caught!</h1><p>Hand the phone to ${who} for one last guess.</p>${button("Show my choices","hand")}`;
  return `<h1>Last quack!</h1>
    <p>${who} got caught. ${state.choices?"Guess the word to steal the win.":"One correct guess can still steal the win."}</p>
    ${state.choices?`<div class="ballot">${state.choices.map((word,i)=>button(esc(word),"pick","option",`data-id="${i}" aria-pressed="${String(i)===pick}"`)).join("")}</div>
      ${button("Lock guess","guess","primary",pick!==null?"":"disabled")}`:`<p class="waiting">Waiting for ${who}…</p>`}`;
}

function clueRecap() {
  if (!state.recap) return "";
  return `<section class="recap" aria-labelledby="recap-title">
    <h2 id="recap-title">What everyone said</h2>
    <ol>${state.recap.map(({id,clue})=>{
      const odd=id===state.imposter;
      return `<li class="${odd?"bluff":""}">
        <div><strong>${name(id)}</strong>${odd?"<small>Imposter</small>":""}</div>
        ${clue?`<bdi>${esc(clue)}</bdi>`:"<small>No typed clue</small>"}
      </li>`;
    }).join("")}</ol>
  </section>`;
}

function result() {
  const lines={tie:"A tie lets the imposter escape.",wrong:"The flock picked the wrong duck.",caught:"The flock saw through the bluff.",stolen:"A correct guess stole the win!",missed:"The last guess was wrong."};
  const rows=state.players.slice().sort((a,b)=>state.scores[b.id]-state.scores[a.id]);
  return `<h1>${state.escaped?"Imposter wins!":"Flock wins!"}</h1>
    <p>${lines[state.reason]}</p>
    <div class="reveal">${duck}<div><small>The imposter</small><strong>${name(state.imposter)}</strong></div>
      <div><small>The word</small><strong>${esc(state.word)}</strong></div></div>
    ${state.guess?`<p>Guess · ${esc(state.guess)}</p>`:""}
    ${clueRecap()}
    <table><thead><tr><th>Player</th><th>Votes</th><th>Round</th><th>Total</th></tr></thead><tbody>
    ${rows.map(p=>`<tr><th>${esc(p.name)}</th><td>${state.counts[p.id]}</td><td>+${state.gains[p.id]}</td><td>${state.scores[p.id]}</td></tr>`).join("")}
    </tbody></table>
    ${isHost()?button("Play again","start")+button(local?"Change players & rules":"Back to lobby","reset","plain"):`<p class="waiting">Waiting for ${name(state.host)}…</p>`}`;
}

// Keep native inputs, focus and the on-screen keyboard intact when other
// players join, ready up or vote. Only a new screen needs fresh controls.
function updateLobby(rosterChanged) {
  if (rosterChanged) {
    $(".section-name h2").textContent="Players · "+state.players.length+"/"+limit;
    app.querySelector(".players").outerHTML=playerList();
  }
  if (!isHost()) {
    $(".guest-settings").textContent=optionsText(state.options);
    return;
  }
  const start=$("[data-do=start]");
  start.disabled=state.players.length<3;
  start.textContent=startLabel(state.players.length);
  if (!pendingSettings) {
    $("[name=deck]").value=state.options.deck;
    $("[name=steal]").checked=state.options.steal;
  }
}

function controlsChanged(previous) {
  // A host change affects available actions, except when it's our turn
  // to speak. Keep that draft even if we take over for a missing host.
  const speaking=state.phase==="clue" && state.order[state.turn]===state.me;
  return (!speaking && previous.host!==state.host) ||
    previous.voted!==state.voted ||
    previous.ready?.includes(state.me)!==state.ready?.includes(state.me);
}

function updateRoom(previous) {
  const rosterChanged=previous.host!==state.host ||
    previous.players.length!==state.players.length ||
    state.players.some((p,i)=>p.id!==previous.players[i].id) ||
    previous.offline.join()!==state.offline.join();
  $("[data-do=takeover]").hidden=!state.offline.includes(state.host);
  if (state.phase==="lobby") updateLobby(rosterChanged);
  const count=app.querySelector(".count");
  if (count && count.textContent!==countText()) count.textContent=countText();
  if (modal==="manage" && rosterChanged) manage();
}

function show(next) {
  const previous=state;
  if (next.version && next.version===previous?.version) return;
  const handoff=!previous || previous.phase!==next.phase || previous.round!==next.round ||
    previous.me!==next.me || previous.turn!==next.turn;
  state=next;
  changedAt=performance.now();
  if (handoff) {
    hideModal();
    privateCard=null; pick=null; handed=false;
    frozenUntil=changedAt+260;
  } else if (credentials && !controlsChanged(previous) && $(".round-head")) {
    return updateRoom(previous);
  }
  render(handoff);
}

function render(handoff=false) {
  if (!state) return;
  const body=({lobby,deal:hiddenCard,clue,vote,guess,result})[state.phase]();
  const takeover=state.offline?.includes(state.host);
  const info=state.round && state.phase!=="lobby"?"Round "+state.round:local?"One phone":"Waiting room";
  page(state.phase,`<section class="sheet">
    <div class="round-head"><span>${info}</span>
      ${button(icon("group")+(local?"Players":credentials.code),"manage","plain")}
    </div>
    ${local?"":button("Host offline · Take over","takeover","small",takeover?"":"hidden")}
    ${state.phase==="deal"?"":categoryTag(state.category)}
    ${body}
  </section>`,handoff);
  if (modal==="manage") manage();
}


// One phone keeps a single in-tab game. Choose the next private seat only
// after the preceding player has covered their card or locked their ballot.
function passView() {
  const g=local;
  let id=g.host;
  if (g.phase==="deal") id=g.players[g.play.ready.length].id;
  if (g.phase==="clue") id=g.play.order[g.play.turn];
  if (g.phase==="vote") id=g.players.find(p=>!g.play.votes[p.id]).id;
  if (g.phase==="guess") id=g.play.imposter;
  session(g);
  show(view(g,id));
}

function locationFor(code) {
  return new URL("?room="+code,location.href).href;
}
function pauseSync() {
  clearTimeout(pollTimer);
  activePoll?.abort();
  activePoll=null;
}

function stop() {
  pauseSync();
  if (credentials) write("localStorage","seat",null);
  if (local) session(null);
  credentials=local=state=privateCard=pick=editingGame=pendingSettings=pendingJoin=null;
  retryDelay=saveAfter=0;
  connection.hidden=true;
  handed=false;
  hideModal();
  history.replaceState(null,"",location.pathname);
  home();
}

function remember() {
  const time=Date.now();
  if (time<saveAfter) return;
  write("localStorage","seat",{...credentials,time});
  saveAfter=time+60000;
}

function schedule(delay) {
  clearTimeout(pollTimer);
  if (credentials && !document.hidden && !busy && !activePoll) {
    pollTimer=setTimeout(refresh,delay ?? syncDelay(state,performance.now()-changedAt));
  }
}

async function refresh() {
  if (!credentials || document.hidden || busy || activePoll) return;
  const poll=new AbortController();
  activePoll=poll;
  try {
    const reply=await request(credentials,{type:"sync",version:state.version},poll);
    if (poll!==activePoll) return;
    connection.hidden=true;
    retryDelay=0;
    if (reply) show(reply.state);
    remember();
  } catch (err) {
    if (poll!==activePoll) return;
    if ([403,404].includes(err.status)) {stop();notify(err.message);return;}
    connection.textContent="Reconnecting to the room…";
    connection.hidden=false;
    retryDelay=Math.min(retryDelay*2 || 1500,10000);
  } finally {
    if (poll===activePoll) {
      activePoll=null;
      schedule(retryDelay || undefined);
    }
  }
}

async function enter(type,code,nickname) {
  // The room may have accepted a join even if its response never arrived.
  // Reuse the same seat key when retrying that nickname in that room.
  if (type==="join" && (pendingJoin?.code!==code || pendingJoin?.name!==nickname)) {
    pendingJoin={token:seatKey(),code,name:nickname};
  }
  const seat=type==="resume" ? saved() : type==="join" ? pendingJoin : {token:seatKey()};
  if (!seat) return home();
  const reply=await request(seat,{type:type==="resume"?"sync":type,name:nickname});
  pendingJoin=null;
  credentials={token:seat.token,code:reply.code || seat.code};
  if (nickname) write("localStorage","name",nickname);
  remember();
  history.replaceState(null,"",locationFor(credentials.code));
  show(reply.state);
}

async function move(type,args={}) {
  const data={type,phase:state.phase,round:state.round,...args};
  if (local) {
    act(local,state.me,data);
    return passView();
  }
  return run(async()=>{
    const reply=await request(credentials,data);
    if (reply.left) return stop();
    show(reply.state);
  });
}

async function reveal(again) {
  const version=privacyVersion;
  const reply=local ? {card:card(local,state.me)} :
    await request(credentials,{type:"card",round:state.round});
  if (document.hidden || version!==privacyVersion) return;
  if (reply.state) show(reply.state);
  if (again || state.phase!=="deal" || state.ready.includes(state.me)) {
    dialog("peek","Your card",secret(reply.card)+button("Hide card","dismiss"));
  }
  else {privateCard=reply.card;render();}
}

// A move supersedes a background read. Local interactions (opening help,
// picking a suspect, etc.) leave the room's update schedule alone.
async function run(task) {
  if (busy) return;
  busy=true;
  pauseSync();
  app.setAttribute("aria-busy","true");
  const error=$(".form-error");
  if (error) error.textContent="";
  const timer=setTimeout(()=>{
    connection.textContent="Connecting to the room…";
    connection.hidden=false;
  },850);
  let resync=false;
  try {
    await task();
    retryDelay=0;
  } catch (e) {
    if (e.status===404 && credentials) stop();
    resync=true;
    if (error && error.isConnected) error.textContent=e.message;
    else notify(e.message);
  } finally {
    clearTimeout(timer);
    connection.hidden=true;
    busy=false;
    app.removeAttribute("aria-busy");
    schedule(resync ? 0 : undefined);
  }
}

function manage() {
  const live=!["lobby","result"].includes(state.phase);
  dialog("manage",local?"The flock":"Room "+credentials.code,`
    ${playerList(!local)}
    ${isHost() && live?button("End this round","abort","secondary"):""}
    ${button(local?"End game":"Leave room","leave","plain")}`);
}
function confirmAction(question,detail,yes,action,id="") {
  dialog("confirm",question,`<p>${detail}</p>${button(yes,action,"primary",`data-id="${id}"`)}${button("Cancel","dismiss","plain")}`);
}

async function copyLink() {
  const url=locationFor(credentials.code);
  try {
    await navigator.clipboard.writeText(url);
    const result=$("#share-status");
    if (result) result.textContent="Invite link copied!";
    else notify("Invite link copied!");
  } catch {
    dialog("copy","Copy invite link",`<input aria-label="Room link" value="${esc(url)}" readonly>${button("Done","dismiss")}`);
    popup.querySelector("input").select();
  }
}
async function invite() {
  const url=locationFor(credentials.code);
  dialog("invite","Join "+credentials.code,`<p>Scan with a phone camera or send the link.</p>
    <canvas id="qr" aria-label="QR code for this room" role="img"></canvas>
    ${button(icon("copy")+"Copy link","copy","secondary")}
    ${navigator.share?button(icon("share")+"Share invite","share","primary"):""}
    <p role="status" id="share-status"></p>`);
  const {default:qrcode}=await import("./qr.mjs");
  const canvas=$("#qr");
  if (!canvas) return;
  const qr=qrcode(0,"M");
  qr.addData(url);qr.make();
  const n=qr.getModuleCount(),scale=8;
  canvas.width=canvas.height=(n+8)*scale;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle="#10293b";
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) if (qr.isDark(y,x)) ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale);
}

function draftNames() {
  return [...document.querySelectorAll("input[name=player]")].map(i=>i.value);
}
function fields() {
  return {deck:$("select[name=deck]").value,steal:$("[name=steal]").checked};
}

document.addEventListener("keydown",e=>{
  if (e.target.id!=="clue-word" || e.key!=="Enter" || e.isComposing) return;
  e.preventDefault();
  if (!e.repeat) app.querySelector('[data-do="next"]').click();
});
document.addEventListener("input",e=>{
  if (e.target.id==="room-code") e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,"");
});
document.addEventListener("change",e=>{
  if (!e.target.closest(".settings")) return;
  if (state) {
    // Keep the latest selection when the host changes options quickly.
    pendingSettings=fields();
    run(async()=>{
      const start=$("[data-do=start]");
      start.disabled=true;
      start.textContent="Saving options…";
      let latest;
      try {
        while (pendingSettings) {
          const changes=pendingSettings;
          pendingSettings=null;
          latest=await request(credentials,{type:"settings",phase:"lobby",round:state.round,...changes});
        }
      } finally {
        pendingSettings=null;
        if (latest) show(latest.state);
        else updateLobby(false);
      }
    });
  } else options=fields();
});
document.addEventListener("submit",e=>{
  e.preventDefault();
  run(async()=>{
    const type=e.target.dataset.type;
    const names=draftNames();
    if (type==="pass") {
      localNames=names;
      options=fields();
      const game=newGame();
      for (const n of names) addPlayer(game,n);
      if (editingGame) {
        const previous=new Map(editingGame.players.map(p=>[p.name,p.id]));
        for (const p of game.players) {
          const oldId=previous.get(p.name);
          if (oldId) game.scores[p.id]=editingGame.scores[oldId];
          if (oldId===editingGame.first) game.first=p.id;
        }
        game.used=editingGame.used;
        game.round=editingGame.round;
        editingGame=null;
      }
      game.options={...options};
      act(game,game.host,{type:"start",phase:"lobby",round:game.round});
      local=game;
      history.replaceState(null,"",location.pathname+"#pass");
      passView();
    } else {
      await enter(type,$("#room-code")?.value.trim().toUpperCase(),cleanName(names[0]));
    }
  });
});
async function handle(btn) {
  const action=btn.dataset.do, id=btn.dataset.id;
  const live=state && !["lobby","result"].includes(state.phase);
  switch (action) {
    case "help": return howTo();
    case "dismiss": return hideModal();
    case "join":
    case "create":
    case "pass": return setup(action);
    case "resume": return run(resume);
    case "home": return stop();
    case "add":
      localNames=draftNames();localNames.push("");setup("pass");
      $(".names .name-field:last-child input").focus();return;
    case "delete":
      localNames=draftNames();localNames.splice(Number(btn.dataset.i),1);setup("pass");return;
    case "dice": {
      const available=nicknames.filter(n=>!draftNames().includes(n));
      btn.parentElement.querySelector("input").value=available[Math.floor(Math.random()*available.length)];
      return;
    }
    case "manage": return manage();
    case "copy": return copyLink();
    case "invite": return invite();
    case "share":
      try {await navigator.share({title:"Play Odd Duck",text:"Join my Odd Duck room · "+credentials.code,url:locationFor(credentials.code)});}
      catch(e) {if (e.name!=="AbortError") return copyLink();}
      return;
    case "remove": return confirmAction("Remove "+name(id)+"?",live?"This ends the round. Everyone else keeps their points.":"They’ll leave this room.","Remove","kick",id);
    case "kick": hideModal();return move("remove",{target:id});
    case "leave": return confirmAction(local?"End the game?":"Leave the room?",local?"Your scores will be cleared.":live?"Leaving ends this round for everyone.":"Your score in this room will be cleared.",local?"End game":"Leave","exit");
    case "exit": hideModal();return local?stop():move("leave");
    case "abort": return confirmAction("End this round?","No points will be awarded for this round.","End round","reset");
    case "reset": {
      hideModal();
      if (!local) return move("reset");
      const previous=local;
      localNames=local.players.map(p=>p.name);options=local.options;stop();
      editingGame=previous;
      return setup("pass");
    }
    case "takeover":
    case "start": return move(action);
    case "flip":
    case "peek": return run(()=>reveal(action==="peek"));
    case "ready":
      privateCard=null;
      if (local) return move("ready");
      page("deal",`<section class="sheet">${duck}<h1>Card hidden</h1><p>Marking you ready…</p></section>`);
      await move("ready");
      if (!$(".round-head")) render();
      return;
    case "skip": return confirmAction("Skip "+name(state.order[state.turn])+"?","The next player will get the turn.","Skip turn","next");
    case "next": {
      hideModal();
      const input=$("#clue-word");
      if (input) input.readOnly=true;
      try {await move("next",{turn:state.turn,clue:input?.value});}
      finally {if (input) input.readOnly=false;}
      return;
    }
    case "announce": {
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(speakerLine()));
      return;
    }
    case "hand": handed=true;render();return;
    case "pick":
      pick=id;
      document.querySelectorAll(".ballot button").forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
      $(".ballot + .primary").disabled=false;return;
    case "vote": return move("vote",{target:pick});
    case "guess": return move("guess",{target:state.choices[Number(pick)]});
    case "forget": write("localStorage","seat",null);return stop();
  }
}
document.addEventListener("click",e=>{
  const btn=e.target.closest("[data-do]");
  if (!btn || btn.disabled || busy) return;
  // A second tap at the point of handoff must not flip the next card or
  // skip a turn. A fresh tap elsewhere and keyboard input stay responsive.
  if (e.detail && lastTap && performance.now()<frozenUntil && btn.closest("main")
    && performance.now()-lastTap.at<430 && Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<40) return;
  lastTap=e.detail ? {at:performance.now(),x:e.clientX,y:e.clientY} : null;
  handle(btn).catch(e=>notify(e.message));
});

async function resume() {
  page("resume",`<section class="sheet">${duck}<h1>Rejoining…</h1>
    <p class="form-error" role="alert"></p>${button("Retry","resume","primary")}${button("Forget this seat","forget","plain")}</section>`);
  try {await enter("resume");}
  catch (err) {
    if ([403,404].includes(err.status)) {write("localStorage","seat",null);stop();notify(err.message);}
    else $(".form-error").textContent=err.message;
  }
}

function conceal() {
  pauseSync();
  privacyVersion++;
  if (modal==="peek") hideModal();
  if (privateCard || handed || pick!==null) {
    privateCard=null;handed=false;pick=null;
    if (state) render();
  }
}
popup.addEventListener("cancel",e=>{e.preventDefault();hideModal();});
document.addEventListener("visibilitychange",()=>{
  if (document.hidden) conceal();
  else schedule(0);
});
window.addEventListener("pagehide",conceal);
window.addEventListener("pageshow",()=>schedule(0));
window.addEventListener("online",()=>schedule(0));

const code=(new URLSearchParams(location.search).get("room")||"").toUpperCase();
const previous=read("sessionStorage","pass");
if (/^[A-Z]{5}$/.test(code)) {
  if (saved()?.code===code) run(resume);
  else setup("join",code);
} else if (location.hash==="#pass" && previous?.play) {
  local=previous;
  passView();
} else home();
