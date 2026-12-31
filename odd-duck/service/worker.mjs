import {act,addPlayer,card,limit,newGame,roomCode,RuleError,view} from "../game.mjs";
import {handleDuel} from "../../pocket-rivals/service.mjs";

const website="https://westoff123.github.io";
const home=website+"/odd-duck/";
const lifetime=4*60*60*1000;
const absent=75*1000;
const heartbeat=25*1000;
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
  if (body===null) return new Response(null,{status:204,headers});
  return new Response(JSON.stringify(body),{status,headers});
}
// The database revision also counts heartbeats. This version only changes
// on a game move or a change in presence, including timeouts without writes.
// Always authenticate the seat before comparing a client's version.
function snapshot(room,me,now,known) {
  const offline=room.seats.filter(x=>now-x.seen>=absent).map(x=>x.id);
  const version=[room.version ?? 0,me,...offline].join(".");
  if (version===known) return null;
  return {state:{...view(room.game,me),offline,version}};
}

async function handle(db,request) {
  const {type,token,code}=request;
  if (typeof token!=="string" || !/^[a-f0-9]{32}$/.test(token)) throw new RuleError("Invalid seat.",400);
  if (type==="create") {
    const now=Date.now();
    const game=newGame(),id=addPlayer(game,request.name);
    const room={game,seats:[{id,token,seen:now}]};
    await db.prepare("DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires <= ? LIMIT 100)").bind(now).run();
    for (let i=0;i<5;i++) {
      const key=roomCode();
      const r=await db.prepare("INSERT OR IGNORE INTO rooms VALUES (?,1,?,?)").bind(key,now+lifetime,JSON.stringify(room)).run();
      if (r.meta.changes) return {code:key,...snapshot(room,id,now)};
    }
    throw new RuleError("Couldn’t open a room. Try again.",503);
  }

  if (typeof code!=="string" || !/^[A-Z]{5}$/.test(code)) throw new RuleError("Enter the five letters on your host’s phone.",400);
  // Compare and swap the entire small room. Simultaneous joins and votes
  // retry against the committed revision, never last-writer-wins.
  const known=type==="sync" ? request.version : undefined;
  for (let i=0;i<limit+4;i++) {
    // Stagger conflicting writers so a full room can ready or vote at once.
    if (i) await new Promise(resolve=>setTimeout(resolve,4+Math.random()*Math.min(2**(i+2),100)));
    const now=Date.now();
    const row=await db.prepare("SELECT data,revision FROM rooms WHERE code=? AND expires>?").bind(code,now).first();
    if (!row) throw new RuleError("No open room with that code. Check the letters or start a new room.",404);
    const room=JSON.parse(row.data),g=room.game;
    let seat=room.seats.find(p=>p.token===token);
    const keepAlive=type==="sync" || (type==="join" && !!seat);
    if (type==="join" && !seat) {
      seat={id:addPlayer(g,request.name),token,seen:now};
      room.seats.push(seat);
    } else {
      if (!seat) throw new RuleError("That seat is no longer in this room.",403);
      if (type==="card") {
        if (g.round!==request.round) throw new RuleError("That round has ended.");
        return {card:card(g,seat.id),...snapshot(room,seat.id,now)};
      }
      if (keepAlive) {
        if (now-seat.seen<heartbeat) return snapshot(room,seat.id,now,known);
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
    if (!keepAlive) room.version=row.revision+1;
    const write=room.seats.length ?
      db.prepare("UPDATE rooms SET revision=revision+1,expires=?,data=? WHERE code=? AND revision=?")
        .bind(now+lifetime,JSON.stringify(room),code,row.revision) :
      db.prepare("DELETE FROM rooms WHERE code=? AND revision=?").bind(code,row.revision);
    const saved=await write.run();
    if (saved.meta.changes) return type==="leave" ? {left:true} : snapshot(room,seat.id,now,known);
  }
  throw new RuleError("Everyone tapped at once. Try again.",503);
}

export default {
  async fetch(req,env) {
    const url=new URL(req.url);
    const duel=url.pathname==="/api/duel";
    if (!duel && url.pathname!=="/api/room") return Response.redirect(home,302);
    if (req.method==="OPTIONS") return new Response(null,{status:204,headers});
    if (req.method!=="POST") return response({error:"Open a room from the game."},405);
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
      if (duel) {
        const match=await handleDuel(env.DB,data);
        return response(data.type==="sync" && match.revision===data.revision ? null : match);
      }
      return response(await handle(env.DB,data));
    } catch (err) {
      if (err instanceof RuleError || (duel && [400,403,404,409,503].includes(err.status))) return response({error:err.message},err.status);
      if (duel) return response({error:"Room busy. Try again in a moment."},503);
      return response({error:"The pond is busy. Try again in a moment."},503);
    }
  }
};
