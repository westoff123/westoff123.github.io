// No personal details or account are needed. A random per-seat key is kept
// on the player's own phone. Share URLs only carry the five-letter room code.
const endpoint="https://eastons-odd-duck.bouncy-drake-1293.chatgpt.site/api/room";

export function seatKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
}

export async function request(credentials,move) {
  const cancel=new AbortController();
  const timeout=setTimeout(()=>cancel.abort(),12000);
  try {
    const res=await fetch(endpoint,{
      method:"POST",credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",
      headers:{"Content-Type":"text/plain;charset=UTF-8"},
      body:JSON.stringify({...credentials,...move}),signal:cancel.signal
    });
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
