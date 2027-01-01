import {read,save} from "./ui.mjs?v=slide";

const url="https://eastons-odd-duck.bouncy-drake-1293.chatgpt.site/api/duel";
const newKey=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,"0")).join("");

async function post(data,controller) {
  const timeout=setTimeout(()=>controller.abort(),10000);
  try {
    const res=await fetch(url,{method:"POST",body:JSON.stringify(data),signal:controller.signal,
      credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store"});
    if(res.status===204 && data.type==="sync") {
      await res.text();
      return null;
    }
    const result=await res.json();
    if(!res.ok) throw Object.assign(Error(result.error),{status:res.status});
    if(!result.revision && !result.left) throw Error();
    return result;
  } finally { clearTimeout(timeout); }
}

// A single request lane for this tab. Moves supersede reads. A retry always
// carries its original round and shot number, even after a lost response.
export function connect(initial,{change,notice,closed}) {
  const seat={code:initial.code,token:read("seat:"+initial.code)||newKey()};
  let current,pending,poll,retry,shown,queued,delay=0,stopped=false;
  if(initial.code) save("seat:"+initial.code,seat.token);
  const storageKey=()=>"pending:"+seat.code;

  function schedule(ms) {
    clearTimeout(poll);
    if(document.hidden || stopped || pending) return;
    if(queued && !retry) {
      const move=queued;
      queued=null;
      if(move.round===current.round && move.phase===current.phase) return request(move);
    }
    poll=setTimeout(()=>request(retry || {type:"sync",revision:shown}),ms);
  }
  function cadence() {
    if(current.shot && current.shot.player!==current.me) return 210;
    if(current.phase==="point" && current.game==="puck") return 350;
    if((current.phase==="point" || current.phase==="result") && !current.pranks?.[1-current.me]) return 520;
    if(current.phase==="ready" || current.done[current.me] && current.phase==="play") return 540;
    return current.phase==="play"?2200:1100;
  }
  function shutdown() {
    stopped=true;
    clearTimeout(poll);
    pending?.controller.abort();
    pending=null;
    document.removeEventListener("visibilitychange",visibility);
    window.removeEventListener("online",visibility);
  }
  function close(text) {
    shutdown();
    save("seat:"+seat.code,null);
    save(storageKey(),null);
    closed(text);
  }
  function visibility() {
    if(!document.hidden) schedule(0);
    else clearTimeout(poll);
  }

  async function request(move) {
    if(stopped || pending && pending.move.type!=="sync" || retry && retry!==move) return;
    retry=null;
    clearTimeout(poll);
    pending?.controller.abort();
    const controller=new AbortController();
    pending={controller,move};
    const posting=["score","shot"].includes(move.type);
    if(posting) save(storageKey(),move);
    let result;
    try {
      result=await post({...seat,...move},controller);
    } catch(err) {
      if(pending?.controller!==controller) return;
      pending=null;
      if(err.status===403 || err.status===404 || !current && err.status<500) return close(err.message);
      if(err.status && err.status<500) {
        if(posting) save(storageKey(),null);
        schedule(0);
        return;
      }
      if(!current && move.type==="create") return close("Couldn’t open a room. Check your connection and try again.");
      notice("Connection lost. Reconnecting…");
      delay=Math.min(4500,delay*2 || 800);
      if(move.type!=="sync" && move.type!=="prank") retry=move;
      schedule(delay);
      return;
    }
    if(pending?.controller!==controller) return;
    pending=null;
    delay=0;
    notice("");
    if(!result) return schedule(cadence());
    if(!current) {
      seat.code=result.code;
      save("seat:"+seat.code,seat.token);
      const missed=read(storageKey());
      if(missed && missed.round===result.round && result.phase==="play" &&
        (missed.type==="score" && !result.done[result.me] ||
        missed.type==="shot" && result.shot?.turn===missed.turn)) {
        current=result;
        return request(missed);
      }
    }
    save(storageKey(),null);
    if(result.revision!==shown) {
      current=result;
      shown=result.revision;
      change(result);
    }
    schedule(cadence());
  }
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("online",visibility);
  request(initial);
  return {
    act(type,extra) {
      if(!current) return;
      const move={type,round:current.round,phase:current.phase,...extra};
      // Preserve quick successive inputs in either order, without carrying
      // an old tap across a phase change or interrupting a score or shot.
      const sending=pending?.move.type;
      if((sending==="prank" && type!=="prank") || (sending==="ready" && type==="prank")) queued=move;
      else request(move);
    },
    leave() {
      shutdown();
      if(current) {
        save("seat:"+seat.code,null);
        save(storageKey(),null);
        post({...seat,type:"leave"},new AbortController()).catch(()=>{});
      }
    }
  };
}
