// No personal details or account are needed. A random per-seat key is kept
// on the player's own phone. Share URLs only carry the five-letter room code.
const endpoint="https://eastons-odd-duck.bouncy-drake-1293.chatgpt.site/api/room";

export function seatKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
}

// Poll quickly when another player can hand us the turn. Slow down when
// we're the one holding up play or the room has been quiet for a while.
export function syncDelay(state,quietMs) {
  const {phase,me,turn,order}=state;
  if (phase==="lobby") return quietMs>12000 ? 2800 : 1300;
  if (phase==="result" && me===state.host) return 4000;
  if (quietMs>20000) return 2000;
  if (phase==="clue") {
    if (me===order[turn]) return 3000;
    if (me===order[turn+1]) return 500;
    return 1200;
  }
  if (phase==="deal") return state.ready.includes(me) ? 900 : 2200;
  if (phase==="vote") return state.voted ? 900 : 2200;
  return 1200;
}

export async function request(credentials,move,cancel=new AbortController()) {
  const timeout=setTimeout(()=>cancel.abort(),12000);
  try {
    const res=await fetch(endpoint,{
      method:"POST",credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",
      headers:{"Content-Type":"text/plain;charset=UTF-8"},
      body:JSON.stringify({...credentials,...move}),signal:cancel.signal
    });
    if (res.status===204 && move.type==="sync" && move.version) {
      // Drain the response so Chromium finishes the fetch before we poll again.
      await res.text();
      return null;
    }
    const result=await res.json();
    if (!res.ok) throw Object.assign(new Error(result.error || "Try that move again."),{status:res.status});
    if (!result.state && !result.left) throw Error();
    return result;
  } catch (e) {
    if (e.status) throw e;
    throw new Error("Can’t reach the room. Check your connection and try again.");
  } finally { clearTimeout(timeout); }
}

export function read(store,key) {
  try {return JSON.parse(window[store].getItem("odd-duck:"+key))} catch {return null}
}
export function write(store,key,value) {
  try {
    if (value===null) window[store].removeItem("odd-duck:"+key);
    else window[store].setItem("odd-duck:"+key,JSON.stringify(value));
  } catch { /* Private browsing may only allow this tab to remember the room. */ }
}
