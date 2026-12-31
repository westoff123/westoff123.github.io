import {puckFace} from "./puck-art.mjs";

// The top edge connects two courts facing each other. Only the receiving
// phone resolves a shot. Its return animation never waits for a round trip.
const W=360, R=12, PORTAL=29, CONTACT=539, HALF=51;
const colors=["#ff5368","#3bdbe8"], ink="#0b0a22", gold="#ffdb45", cream="#fff9e8";
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const speed=turn=>Math.min(720,405+27*turn);
const limitPad=x=>clamp(x,HALF+6,W-HALF-6);
const pleas=[
  "I miss being a coaster.", "Do I get a lunch break?",
  "I can feel my eyebrows.", "I said ONE bounce.",
  "My dentist is gonna kill me.", "I’ll walk back, thanks.",
  "Are we there yet?", "Can we play chess instead?"
];

// Folding the path at the walls gives the same exit position and direction
// whether we animate a single frame or project the entire flight at impact.
function flight({x,vx},dt) {
  const span=W-2*R;
  const u=((x-R+vx*dt)%(span*2)+span*2)%(span*2);
  if (u===0) return {x:R,vx:Math.abs(vx)};
  if (u===span) return {x:W-R,vx:-Math.abs(vx)};
  return u<span ? {x:R+u,vx} : {x:R+2*span-u,vx:-vx};
}

export function createRelay({me,send,sound=()=>{},reduced=false,round=1}) {
  const mine=colors[me], theirs=colors[1-me];
  const face=puckFace(reduced);
  let turn=-1, ball=null, missed=false, pad=W/2,target=pad,dir=0;
  const trail=[];

  function receive(shot) {
    if (!shot || !Number.isSafeInteger(shot.turn) || shot.turn<=turn) return;
    if (![0,1].includes(shot.player) || !Number.isFinite(shot.x) || !Number.isFinite(shot.vx)) return;
    turn=shot.turn;
    missed=false;
    if (shot.player!==me) {
      // An acknowledgement can arrive while our return is still visible.
      if (ball?.vy>0) ball=null;
      return;
    }
    trail.length=0;
    ball={x:clamp(shot.x,R,W-R),y:PORTAL,vx:clamp(shot.vx,-400,400),vy:speed(turn)};
  }

  function advance(dt) {
    const next=flight(ball,dt);
    if (next.vx!==ball.vx) {
      face.bonk();
      sound("bounce");
    }
    ball.x=next.x;
    ball.vx=next.vx;
    ball.y+=ball.vy*dt;
  }

  function tick(dt) {
    if (!(dt>0)) return;
    face.tick(dt);
    if (!ball) return;
    if (dir) target=limitPad(pad+dir*530*dt);
    const dx=clamp(target-pad,-1150*dt,1150*dt);
    pad+=dx;
    if (!reduced) {
      trail.push({x:ball.x,y:ball.y});
      if (trail.length>9) trail.shift();
    }

    let reply;
    const t=(CONTACT-ball.y)/ball.vy;
    if (ball.vy>0 && !ball.passed && t>=0 && t<=dt) {
      advance(t);
      ball.passed=true;
      const atImpact=pad-dx*(1-t/dt);
      const offset=(ball.x-atImpact)/(HALF+R*.55);
      if (Math.abs(offset)<=1) {
        face.bonk();
        sound("hit");
        ball.vy=-speed(turn+1);
        const steer=offset*310+ball.vx*.18+dx/dt*.12;
        // A dead-center hit mustn't leave two idle phones rallying forever.
        ball.vx=(steer<0?-1:1)*clamp(Math.abs(steer),45,400);
        const exit=flight(ball,(CONTACT-PORTAL)/-ball.vy);
        // Turning the other phone around reverses both screen axes.
        reply={turn,x:W-exit.x,vx:-exit.vx};
      }
      dt-=t;
    }
    advance(dt);
    if (ball.vy<0 && ball.y<=PORTAL) ball=null;
    else if (ball.y>=609) {
      ball=null;
      missed=true;
      reply={turn,miss:true};
    }
    if (reply) send(reply);
  }

  function draw(ctx) {
    ctx.save();
    court(ctx,mine,theirs,pad);
    if (ball) {
      ctx.fillStyle=gold;
      for (let i=0;i<trail.length;i++) {
        ctx.globalAlpha=.035*(i+1);
        dot(ctx,trail[i].x,trail[i].y,3+i);
      }
      ctx.globalAlpha=1;
      face.draw(ctx,ball.x,ball.y,ball.vx,ball.vy);
    } else {
      // The puck gets a close-up only while there's no live shot to track.
      ctx.save();
      ctx.translate(W/2,259);
      ctx.scale(2.3,2.3);
      face.draw(ctx,0,0,0,-440);
      ctx.restore();
      ctx.textAlign="center";
      ctx.fillStyle=missed?mine:theirs;
      ctx.font="32px Poster, sans-serif";
      ctx.fillText(missed?"MISSED":turn<0?"GET READY":"ON THEIR COURT",W/2,337);
      ctx.fillStyle=cream;
      ctx.font="14px Heavy, sans-serif";
      const caption=pleas[(round-1+Math.floor(Math.max(0,turn)/2))%pleas.length];
      ctx.fillText(missed?"“I’m free!”":turn<0?"Drag to guard your goal":"“"+caption+"”",W/2,368,310);
    }
    ctx.restore();
  }

  function aim(i,x) { target=limitPad(x); }
  return {draw,tick,receive,down:aim,move:aim,up(){},key(i,d){dir=d;}};
}

function dot(ctx,x,y,r) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,2*Math.PI);
  ctx.fill();
}

function court(ctx,mine,theirs,pad) {
  const bar=(x,y,w,h,color)=>{
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,h/2);
    ctx.fill();
  };
  ctx.fillStyle="#111229";
  ctx.fillRect(0,0,W,640);
  ctx.fillStyle="#ffffff0a";
  for (let x=20;x<W;x+=40) ctx.fillRect(x,0,1,640);
  for (let y=0;y<=640;y+=40) ctx.fillRect(0,y,W,1);
  for (const x of [0,W-4]) {
    for (let i=0;i<18;i++) {
      ctx.fillStyle=(i<9?theirs:mine)+(i%3?"55":"b0");
      ctx.fillRect(x,52+i*30,4,23);
    }
  }
  // Portal lip and chevrons mark the other player's end of the court.
  bar(0,4,W,49,theirs+"22");
  bar(4,11,W-8,35,theirs+"55");
  bar(4,18,W-8,21,ink);
  bar(7,23,W-14,11,theirs);
  bar(11,27,W-22,3,cream);
  for (const y of [76,95]) {
    ctx.strokeStyle=theirs+"88";
    ctx.lineWidth=4;
    ctx.beginPath();
    ctx.moveTo(161,y);
    ctx.lineTo(180,y+9);
    ctx.lineTo(199,y);
    ctx.stroke();
  }
  ctx.lineWidth=2;
  ctx.strokeStyle="#9c80ff33";
  ctx.beginPath();
  ctx.arc(180,320,111,0,Math.PI*2);
  ctx.stroke();
  ctx.strokeStyle=mine+"55";
  ctx.beginPath();
  ctx.arc(180,607,124,Math.PI,2*Math.PI);
  ctx.stroke();
  bar(12,610,W-24,13,mine+"33");
  for (let i=0;i<21;i++) bar(19+15*i,613,8,7,mine+"88");
  bar(pad-HALF-3,548,2*HALF+6,27,ink);
  bar(pad-HALF,551,2*HALF,20,mine);
  bar(pad-HALF+7,553,2*HALF-14,3,cream);
  for (const side of [-1,1]) {
    ctx.fillStyle=ink;
    dot(ctx,pad+side*39,563,3);
  }
  ctx.fillStyle=ink+"77";
  for (let i=-2;i<=2;i++) ctx.fillRect(pad+i*5-1,559,2,7);
}
