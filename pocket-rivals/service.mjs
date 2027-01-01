// Two phones share a small, revisioned record. The pr: prefix keeps these
// rooms separate from Odd Duck, even if their five-letter codes coincide.
const duelGames=["puck","flash","dash","stars","aim","echo"];
const duelLifetime=4*60*60*1000;
const goalBreakMs=2200;

function duelCheck(condition,message,status=409) {
  if (!condition) throw Object.assign(new Error(message),{status});
}

function duelPick(size) {
  return Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*size);
}

function duelMode(room,mode) {
  duelCheck(mode==="cup" || duelGames.includes(mode),"Choose a game.",400);
  if (room.mode!==mode) {
    room.mode=mode;
    room.game=mode;
    room.deck=[];
  }
}

function duelBegin(room) {
  room.phase="play";
  delete room.pranks;
  if (room.game==="puck") room.shot={turn:0,player:duelPick(2),x:180,vx:duelPick(2)?130:-130};
}

function duelRound(room) {
  if (room.mode==="cup" && room.winner!==-1) {
    if (!room.deck.length) room.deck=duelGames.slice();
    // Carry the bag across rematches. Avoid a repeat at the refill boundary.
    const choices=room.deck.filter(game=>game!==room.game);
    room.game=choices[duelPick(choices.length)];
    room.deck.splice(room.deck.indexOf(room.game),1);
  }
  const seed=1+duelPick(0xffffffff);
  room.seed=seed===room.seed ? seed%0xffffffff+1 : seed;
  room.round++;
  room.phase=room.seats.length===2 ? "ready" : "waiting";
  room.ready=[false,false];
  room.values=[null,null];
  room.shot=null;
  room.returns=0;
  room.winner=null;
  delete room.advanceAt;
  // Only the first serve of a match needs Ready. A Cup game change
  // still gets its own instructions and ready screen.
  if (room.mode==="puck" && room.score.some(Boolean)) {
    room.ready=[true,true];
    duelBegin(room);
  }
}

function duelView(room,code,me,revision) {
  const {mode,game,phase,round,seed,score,ready,values,winner,shot}=room;
  const closed=phase==="point" || phase==="result";
  return {code,me,mode,game,phase,round,seed,score,ready,revision,shot,winner,
    ...(room.pranks?{pranks:room.pranks}:{}),
    ...(closed && game==="puck"?{returns:room.returns ?? 0}:{}),
    done:values.map(value=>value!==null || closed),
    values:closed ? values : [null,null]};
}

function duelFinish(room,winner) {
  room.shot=null;
  room.winner=winner;
  if (winner!==-1) room.score[winner]++;
  room.phase=room.score.includes(3) ? "result" : "point";
  if (room.phase==="point" && room.game==="puck") room.advanceAt=Date.now()+goalBreakMs;
}

function duelScore(room,me,value) {
  duelCheck(room.game!=="puck","Return the puck or report a miss.");
  const timed=room.game!=="dash" && room.game!=="aim";
  const maximum=timed ? 60000 : room.game==="dash" ? 40 : 100;
  duelCheck(Number.isInteger(value) && value>=(timed?-1:0) && value<=maximum,
    "Invalid challenge score.",400);
  if (room.values[me]!==null) {
    duelCheck(room.values[me]===value,"Your score is already locked.");
    return false;
  }
  duelCheck(room.phase==="play","Both players need to be ready.");
  room.values[me]=value;
  if (!room.values.includes(null)) {
    // A false start or timeout (-1) loses to every valid time.
    const [a,b]=room.values.map(n=>timed ? (n===-1 ? -Infinity : -n) : n);
    duelFinish(room,a===b ? -1 : a>b ? 0 : 1);
  }
  return true;
}

function duelMove(room,me,move) {
  const {type,round,turn,x,vx,miss}=move;
  // The point screen and the following ready screen form one break.
  // An opponent can advance while a throw is in flight. It still belongs
  // to this break, and will never arrive over live gameplay.
  if (type==="prank") {
    const ready=room.phase==="ready";
    duelCheck(ready || room.phase==="point" || room.phase==="result","Wait for a break.");
    duelCheck(round===room.round || (ready && room.round>1 && round===room.round-1),"That break has ended.");
    duelCheck(["pie","fish","plunger"].includes(move.item),"Pick a prop.",400);
    room.pranks??=[null,null];
    if (room.pranks[me]) return false;
    room.pranks[me]=move.item;
    return true;
  }
  duelCheck(round===room.round,"That round has ended.");
  switch (type) {
    case "ready":
      if (room.ready[me]) return false;
      duelCheck(room.phase==="ready","Wait for the second player.");
      room.ready[me]=true;
      if (room.ready.every(Boolean)) duelBegin(room);
      break;
    case "score":
      return duelScore(room,me,move.value);
    case "shot":
      duelCheck(room.phase==="play" && room.shot?.turn===turn && room.shot?.player===me,
        "It’s not your turn to hit the puck.");
      if (miss===true) {
        room.returns=turn;
        duelFinish(room,1-me);
      } else {
        duelCheck((miss===undefined || miss===false) && Number.isFinite(x) && x>=12 && x<=348 &&
          Number.isFinite(vx) && Math.abs(vx)<=400,"Invalid puck return.",400);
        room.shot={turn:turn+1,player:1-me,x,vx};
      }
      break;
    case "next":
    case "rematch":
      duelCheck(room.phase===(type==="next"?"point":"result"),"Finish this round first.");
      if (type==="rematch") {
        duelCheck(me===0,"Only the host can start a rematch.");
        if (move.game!==undefined) duelMode(room,move.game);
        room.score=[0,0];
      }
      duelRound(room);
      break;
    default:
      duelCheck(false,"Unknown move.",400);
  }
  return true;
}

async function duelCreate(db,token,mode) {
  const room={seats:[token],round:0,score:[0,0]};
  duelMode(room,mode);
  duelRound(room);
  const now=Date.now();
  await db.prepare("DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires<=? AND code LIKE 'pr:%' LIMIT 100)").bind(now).run();
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ";
  for (let i=0;i<6;i++) {
    const code=Array.from({length:5},()=>alphabet[duelPick(alphabet.length)]).join("");
    const saved=await db.prepare("INSERT OR IGNORE INTO rooms VALUES (?,1,?,?)")
      .bind("pr:"+code,now+duelLifetime,JSON.stringify(room)).run();
    if (saved.meta.changes) return duelView(room,code,0,1);
  }
  duelCheck(false,"Couldn’t open a match. Try again.",503);
}

export async function handleDuel(db,request) {
  const {type,token,code}=request ?? {};
  duelCheck(typeof token==="string" && /^[a-f0-9]{32}$/.test(token),"Invalid seat.",400);
  if (type==="create") return duelCreate(db,token,request.game);
  duelCheck(typeof code==="string" && /^[A-Z]{5}$/.test(code),"Enter the five-letter code.",400);
  const key="pr:"+code;
  // Compare and swap so simultaneous ready taps, scores and rematches
  // re-check the latest state before committing. The first phone to sync
  // after a goal break starts a single shared round, even on reconnect.
  for (let i=0;i<6;i++) {
    const now=Date.now();
    const row=await db.prepare("SELECT data,revision FROM rooms WHERE code=? AND expires>?").bind(key,now).first();
    duelCheck(row,"Match not found. Check the code or start a new match.",404);
    const room=JSON.parse(row.data);
    let me=room.seats.indexOf(token);
    if (type==="join" && me===-1) {
      duelCheck(room.phase==="waiting","Both players have already joined.");
      me=1;
      room.seats.push(token);
      room.phase="ready";
    } else {
      duelCheck(me!==-1,"That seat isn’t in this match.",403);
      if (type==="sync" || type==="join") {
        // Older rooms parked at a goal have no deadline and can resume now.
        if (room.phase!=="point" || room.game!=="puck" || now<(room.advanceAt??0)) {
          return duelView(room,code,me,row.revision);
        }
        duelRound(room);
      } else if (type!=="leave" && !duelMove(room,me,request)) {
        return duelView(room,code,me,row.revision);
      }
    }
    const write=type==="leave"
      ? db.prepare("DELETE FROM rooms WHERE code=? AND revision=?").bind(key,row.revision)
      : db.prepare("UPDATE rooms SET revision=revision+1,expires=?,data=? WHERE code=? AND revision=?")
        .bind(now+duelLifetime,JSON.stringify(room),key,row.revision);
    if ((await write.run()).meta.changes) {
      return type==="leave" ? {left:true} : duelView(room,code,me,row.revision+1);
    }
  }
  duelCheck(false,"Match is busy. Try again.",503);
}
