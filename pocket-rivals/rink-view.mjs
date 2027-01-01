import {drawRink,drawStick} from "./rink-art.mjs";
import {puckFace} from "./puck-art.mjs";

const ink="#12142f",white="#fffaf0";
const tint={rocket:"#ff643c",hook:"#ac73ff",freeze:"#55e5ff"};

function disk(c,x,y,r,color) {
  c.fillStyle=color;
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.fill();
}

function symbol(c,kind) {
  c.strokeStyle=c.fillStyle=ink;
  c.lineJoin=c.lineCap="round";
  if (kind==="freeze") {
    c.lineWidth=2.4;
    c.beginPath();
    for(let i=0;i<6;i++) {
      c.moveTo(0,0);c.lineTo(0,-12);
      c.moveTo(-3.5,-8.5);c.lineTo(0,-5);c.lineTo(3.5,-8.5);
      c.rotate(Math.PI/3);
    }
    c.stroke();
  } else if (kind==="hook") {
    c.lineWidth=4.5;
    c.beginPath();
    c.moveTo(-8,9);c.lineTo(-8,0);c.quadraticCurveTo(-8,-6,-2,-6);
    c.lineTo(9,-6);c.moveTo(4,-11);c.lineTo(9,-6);c.lineTo(4,-1);
    c.stroke();
  } else {
    c.beginPath();
    c.moveTo(1,-13);c.lineTo(-10,2);c.lineTo(-2,2);c.lineTo(-5,14);
    c.lineTo(10,-3);c.lineTo(3,-3);c.lineTo(7,-13);
    c.fill();
  }
}

// Same glyphs on the ready card and at center ice.
export function drawPower(c,kind) {
  c.save();
  disk(c,0,3,22,ink);
  disk(c,0,0,22,ink);
  disk(c,0,0,19,tint[kind]);
  c.strokeStyle=white;
  c.lineWidth=2;
  c.beginPath();
  c.arc(0,0,16,3.38,5);
  c.stroke();
  symbol(c,kind);
  c.restore();
}

function netLabel(c,top,text,color,flip) {
  c.save();
  c.translate(180,top?24:616);
  if (flip) c.rotate(Math.PI);
  c.fillStyle=ink;
  c.beginPath();
  c.roundRect(-77,-13,154,26,10);
  c.fill();
  c.textAlign="center";
  c.textBaseline="middle";
  c.font="14px Heavy, sans-serif";
  c.fillStyle=color;
  c.fillText(text,0,1,144);
  c.restore();
}

export function rinkView(colors,reduced) {
  const face=puckFace(reduced),trail=[],sparks=[];
  let ice,time=0,collected=-Infinity;

  function backdrop(c) {
    // One paint per round for the netting, skate marks and face-off circles.
    if (!c.canvas?.ownerDocument) return drawRink(c,...colors);
    if (!ice) {
      ice=c.canvas.ownerDocument.createElement("canvas");
      ice.width=c.canvas.width;
      ice.height=c.canvas.height;
      const ctx=ice.getContext("2d");
      ctx.scale(ice.width/360,ice.height/640);
      drawRink(ctx,...colors);
    }
    c.drawImage(ice,0,0,360,640);
  }

  function hit(b,color) {
    face.bonk();
    if (reduced) return;
    for (let i=0;i<10;i++) {
      const a=i*Math.PI/5;
      sparks.push({x:b.x,y:b.y,dx:Math.cos(a),dy:Math.sin(a),color,age:0});
    }
  }
  function tick(dt,b) {
    time+=dt;
    face.tick(dt);
    if (reduced) return;
    if (b.phase!=="away") trail.push({x:b.x,y:b.y,t:time,color:tint[b.power]||"#ff901b"});
    while(trail.length && time-trail[0].t>.105) trail.shift();
    for(let i=sparks.length-1;i>=0;i--) {
      sparks[i].age+=dt;
      if(sparks[i].age>.19) sparks.splice(i,1);
    }
  }

  function draw(c,b,targets,sticks,online,waiting,guide,glide) {
    c.save();
    backdrop(c);
    const status=b.power?b.power.toUpperCase()+"!":
      b.phase==="rebound"?"OFF THE BOARDS":b.slap?"SLAP SHOT!":!b.turn?"FACE-OFF":"RALLY  "+b.turn;
    netLabel(c,true,waiting>.45?"RIVAL’S END":status,tint[b.power]||white,!online);
    netLabel(c,false,online?(b.defender?"DEFEND":"ON ATTACK"):status,online?colors[1]:tint[b.power]||white);
    if (guide) {
      const dt=219/Math.abs(guide.vy)/14;
      for(let i=1;i<=14;i++) {
        glide(guide,dt);
        disk(c,guide.x,guide.y,i===14?4:2.2,ink+"8c");
      }
    }
    for (const {x,kind} of targets) {
      c.save();
      c.translate(x,320);
      if(!reduced && time-collected<.14) {
        const scale=(time-collected)/.14;
        c.scale(scale,scale);
      }
      if (!reduced) disk(c,0,0,25+Math.sin(5*time)*2,tint[kind]+"40");
      if (kind==="hook" && x>180) c.scale(-1,1);
      drawPower(c,kind);
      c.restore();
    }
    sticks.forEach(({x,color,half,flash},i)=>{
      // The remote blade is an impact animation, never a second simulation.
      if (online && i===0 && flash<=0) return;
      c.save();
      if (online && i===0) c.globalAlpha=Math.min(1,flash*2);
      drawStick(c,x,i===0,half,color,reduced?0:flash);
      if (half===22) {
        for(const d of [-1,1]) {
          const y=i===0?79:561;
          disk(c,x+d*half,y,5,ink);
          disk(c,x+d*half,y,3,tint.freeze);
        }
      }
      c.restore();
    });
    for(const s of sparks) {
      const k=s.age/.19;
      c.strokeStyle=s.color;
      c.lineWidth=4*(1-k);
      c.beginPath();
      c.moveTo(s.x+s.dx*(12+20*k),s.y+s.dy*(12+20*k));
      c.lineTo(s.x+s.dx*(19+23*k),s.y+s.dy*(19+23*k));
      c.stroke();
    }
    for(const p of trail) {
      const k=1-(time-p.t)/.105;
      c.globalAlpha=.54*k;
      disk(c,p.x,p.y,3+9*k,p.color);
    }
    c.globalAlpha=1;
    if (b.power) disk(c,b.x,b.y,18,tint[b.power]);
    if (waiting && !reduced) disk(c,b.x,b.y,18+4*Math.sin(time*13),colors[0]+"55");
    face.draw(c,b.x,b.y,b.vx,b.vy,!online && !b.defender);
    c.restore();
  }
  return {draw,tick,hit,activate(b){collected=time;hit(b,tint[b.power]);}};
}
