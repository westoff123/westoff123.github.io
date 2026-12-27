import {act,addPlayer,card,newGame,roomCode,RuleError,view} from "../game.mjs";

const website="https://westoff123.github.io";
const home=website+"/odd-duck/";
const lifetime=4*60*60*1000;
const absent=75*1000;
const headers={
  "Content-Type":"application/json; charset=utf-8",
  "Access-Control-Allow-Origin": website,
  "Access-Control-Allow-Methods":"POST, OPTIONS",
  "Access-Control-Allow-Headers":"Content-Type",
  "Cache-Control":"no-store, private",
  "X-Content-Type-Options":"nosniff",
  "Referrer-Policy":"no-referrer"
};

function response(body,status=200) {
  return new Response(JSON.stringify(body),{status,headers});
}
function expose(room,me,now) {
  const state=view(room.game,me);
  state.offline=room.seats.filter(x=>now-x.seen>=absent).map(x=>x.id);
  return state;
}

async function handle(db,request) {
  const now=Date.now();
  const {type,token,code}=request;
  if (typeof token!=="string" || !/^[a-f0-9]{32}$/.test(token)) throw new RuleError("Invalid seat.",400);
  if (type==="create") {
    const game=newGame(),id=addPlayer(game,request.name);
    const room={game,seats:[{id,token,seen:now}]};
    await db.prepare("DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires <= ? LIMIT 100)").bind(now).run();
    for (let i=0;i<5;i++) {
      const key=roomCode();
      const r=await db.prepare("INSERT OR IGNORE INTO rooms VALUES (?,1,?,?)").bind(key,now+lifetime,JSON.stringify(room)).run();
      if (r.meta.changes) return {code:key,state:expose(room,id,now)};
    }
    throw new RuleError("Couldn’t open a room. Try again.",503);
  }

  if (typeof code!=="string" || !/^[A-Z]{5}$/.test(code)) throw new RuleError("Enter the five letters on your host’s phone.",400);
  // Compare and swap the entire small room. Simultaneous joins and votes
  // retry against the committed revision, never last-writer-wins.
  for (let i=0;i<8;i++) {
    const row=await db.prepare("SELECT data,revision FROM rooms WHERE code=? AND expires>?").bind(code,now).first();
    if (!row) throw new RuleError("No open room with that code. Check the letters or start a new room.",404);
    const room=JSON.parse(row.data),g=room.game;
    let seat=room.seats.find(p=>p.token===token);
    if (type==="join" && !seat) {
      seat={id:addPlayer(g,request.name),token,seen:now};
      room.seats.push(seat);
    } else {
      if (!seat) throw new RuleError("That seat is no longer in this room.",403);
      if (type==="card") {
        if (g.round!==request.round) throw new RuleError("That round has ended.");
        return {card:card(g,seat.id),state:expose(room,seat.id,now)};
      }
      if (type==="sync" || type==="join") {
        if (now-seat.seen<25000) return {state:expose(room,seat.id,now)};
      } else if (type==="takeover") {
        const current=room.seats.find(p=>p.id===g.host);
        if (now-current.seen<absent) throw new RuleError("The host is still online.");
        g.host=seat.id;
      } else {
        act(g,seat.id,request);
        if (type==="remove" || type==="leave") room.seats=room.seats.filter(x=>g.players.some(p=>p.id===x.id));
      }
      seat.seen=now;
    }
    const write=room.seats.length ?
      db.prepare("UPDATE rooms SET revision=revision+1,expires=?,data=? WHERE code=? AND revision=?")
        .bind(now+lifetime,JSON.stringify(room),code,row.revision) :
      db.prepare("DELETE FROM rooms WHERE code=? AND revision=?").bind(code,row.revision);
    const saved=await write.run();
    if (saved.meta.changes) return type==="leave" ? {left:true} : {state:expose(room,seat.id,now)};
  }
  throw new RuleError("Everyone tapped at once. Try again.",503);
}

export default {
  async fetch(req,env) {
    const url=new URL(req.url);
    if (url.pathname!=="/api/room") return Response.redirect(home,302);
    if (req.method==="OPTIONS") return new Response(null,{status:204,headers});
    if (req.method!=="POST") return response({error:"Use the Odd Duck game to open a room."},405);
    const origin=req.headers.get("Origin");
    if (origin && origin!==website && origin!==url.origin) return response({error:"Open the game at Easton’s Games."},403);
    if (Number(req.headers.get("Content-Length"))>2048) return response({error:"Move too large."},413);
    let data;
    try {
      const raw=await req.text();
      if (raw.length>2048) return response({error:"Move too large."},413);
      data=JSON.parse(raw);
      if (!data || typeof data!=="object" || Array.isArray(data)) throw new TypeError();
    } catch { return response({error:"Check your game data."},400); }
    try {
      return response(await handle(env.DB,data));
    } catch (err) {
      if (err instanceof RuleError) return response({error:err.message},err.status);
      return response({error:"The pond is busy. Try again in a moment."},503);
    }
  }
};
