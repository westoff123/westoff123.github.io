import {puckFace} from "./puck-art.mjs";

const W=360, H=640, RAIL=10, R=12;
const PAD_Y=79, HALF=51, DEPTH=10, CONTACT=PAD_Y+DEPTH+R;
const coral="#ff5368", cyan="#3bdbe8", ink="#0b0a22", gold="#ffcf45", cream="#fff8e7";
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x));
const padLimit=x=>clamp(x,RAIL+HALF,W-RAIL-HALF);

export function createPuck({point,sound,random=Math.random,reduced=false}) {
  const pads=[coral,cyan].map(color=>({color,x:W/2,target:W/2,key:0,dx:0,flash:0}));
  // Aim away from idle paddles. Both ends get about a second to react.
  const angle=(.37+random()*.22)*(random()<.5?-1:1);
  let x=W/2,y=H/2,speed=250,returns=0,done=false;
  let vx=speed*Math.sin(angle),vy=speed*Math.cos(angle)*(random()<.5?-1:1);
  const sparks=[], trail=[];
  const face=puckFace(reduced);

  function burst(tx,ty,dir,color) {
    if (reduced) return;
    for (let i=-4;i<=4;i++) {
      const a=dir+i*.32, v=100+(i*i*67)%140;
      sparks.push({x:tx,y:ty,vx:v*Math.cos(a),vy:v*Math.sin(a),age:0,color:i%3?color:cream});
    }
  }

  function advance(dt) {
    x+=vx*dt;
    y+=vy*dt;
    const edge=RAIL+R;
    if (x<edge || x>W-edge) {
      const left=x<edge;
      x=2*(left?edge:W-edge)-x;
      vx=-vx;
      face.bonk();
      sound("bounce");
      burst(left?RAIL:W-RAIL,y,left?0:Math.PI,gold);
    }
  }

  function tick(dt) {
    if (done || dt<=0) return;
    face.tick(dt);
    for (const p of pads) {
      if (p.key) p.target=padLimit(p.x+p.key*530*dt);
      p.dx=clamp(p.target-p.x,-1150*dt,1150*dt);
      p.x+=p.dx;
      p.flash=Math.max(0,p.flash-dt*7);
    }
    if (!reduced) {
      trail.push({x,y});
      if (trail.length>10) trail.shift();
      for (let i=sparks.length-1;i>=0;i--) {
        const s=sparks[i];
        s.age+=dt;
        if (s.age>=.18) sparks.splice(i,1);
        else { s.x+=s.vx*dt; s.y+=s.vy*dt; }
      }
    }

    // Sample both the puck and the moving paddle at the instant they meet.
    // Missing this plane commits the shot, even if the paddle moves behind it.
    const defender=vy<0?0:1, p=pads[defender];
    const t=((defender===0?CONTACT:H-CONTACT)-y)/vy;
    if (t>=0 && t<dt) {
      advance(t);
      const atImpact=p.x-p.dx*(1-t/dt);
      const offset=(x-atImpact)/(HALF+R*.55);
      if (Math.abs(offset)<=1) {
        const steer=offset*.88+p.dx/dt*.00024+vx/speed*.14;
        const shot=clamp(steer,-1.04,1.04);
        speed=Math.min(650,speed+44);
        vx=speed*Math.sin(shot);
        vy=(defender===0?1:-1)*speed*Math.cos(shot);
        returns++;
        p.flash=reduced?0:1;
        face.bonk();
        sound("hit");
        burst(x,y,Math.sign(vy)*Math.PI/2,p.color);
      }
      advance(dt-t);
    } else advance(dt);

    if (y<=33 || y>=H-33) {
      done=true;
      point(y<H/2?1:0,returns?returns+" return"+(returns===1?"":"s"):"Clean serve");
    }
  }

  function draw(ctx) {
    ctx.save();
    drawEnd(ctx,pads[0]);
    ctx.save();
    ctx.translate(0,H);
    ctx.scale(1,-1);
    drawEnd(ctx,pads[1]);
    ctx.restore();
    ctx.fillStyle=gold;
    for (let i=0;i<trail.length;i++) {
      ctx.globalAlpha=(i+1)*.032;
      disc(ctx,trail[i].x,trail[i].y,3+i*.82);
    }
    ctx.globalAlpha=1;
    for (const s of sparks) {
      const k=1-s.age/.18;
      ctx.strokeStyle=s.color;
      ctx.lineWidth=3*k;
      ctx.beginPath();
      ctx.moveTo(s.x,s.y);
      ctx.lineTo(s.x+s.vx*k*.05,s.y+s.vy*k*.05);
      ctx.stroke();
    }
    // The defender sees the puck staring back at them.
    face.draw(ctx,x,y,vx,vy,vy<0);
    ctx.restore();
  }

  function aim(i,tx) { pads[i].target=padLimit(tx); }
  return {tick,draw,down:aim,move:aim,up(){},key(i,dir){pads[i].key=dir;}};
}

function disc(ctx,x,y,r) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
}

function drawEnd(ctx,p) {
  const color=p.color;
  ctx.fillStyle=color+"0b";
  ctx.fillRect(RAIL,0,W-2*RAIL,H/2);
  ctx.strokeStyle=color+"47";
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.arc(W/2,22,105,0,Math.PI);
  ctx.moveTo(W/2+61,H/2);
  ctx.arc(W/2,H/2,61,Math.PI*2,Math.PI,true);
  ctx.stroke();
  ctx.fillStyle=color+"60";
  for (let i=0;i<18;i++) ctx.fillRect(14+i*19,H/2-1,10,1);
  for (const cx of [72,W-72]) {
    ctx.beginPath();
    ctx.arc(cx,199,22,0,Math.PI*2);
    ctx.stroke();
    disc(ctx,cx,199,4);
  }
  for (const edge of [RAIL-5,W-RAIL]) {
    ctx.fillStyle=color+"55";
    ctx.fillRect(edge,15,5,H/2-28);
    ctx.fillStyle=color;
    for (let j=0;j<4;j++) ctx.fillRect(edge,162+j*22,5,15);
  }
  // Striped goal mouth and a bright bumper with a short impact pulse.
  ctx.fillStyle=color+"55";
  ctx.beginPath();
  for (let i=0;i<31;i++) {
    ctx.moveTo(22+i*10,14);
    ctx.lineTo(28+i*10,14);
    ctx.lineTo(37+i*10,27);
    ctx.lineTo(31+i*10,27);
  }
  ctx.fill();
  ctx.save();
  ctx.translate(p.x,PAD_Y-p.flash*3);
  const bar=(left,top,width,height,fill)=>{
    ctx.beginPath();
    ctx.roundRect(left,top,width,height,height/2);
    ctx.fillStyle=fill;
    ctx.fill();
  };
  bar(-HALF-3,-DEPTH-4,2*HALF+6,2*DEPTH+7,ink);
  bar(-HALF,-DEPTH,2*HALF,2*DEPTH,color);
  bar(-HALF+7,4,2*HALF-14,3,cream);
  for (const side of [-1,1]) {
    ctx.fillStyle=ink;
    disc(ctx,side*39,-2,3);
  }
  ctx.fillStyle=ink+"77";
  for (let i=-2;i<=2;i++) ctx.fillRect(i*5-1,-6,2,7);
  if (p.flash>0) {
    ctx.globalAlpha=p.flash*.8;
    bar(-HALF,-DEPTH,2*HALF,2*DEPTH,cream);
  }
  ctx.restore();
}
