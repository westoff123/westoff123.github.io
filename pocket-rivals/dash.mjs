const ink="#0b0a22", white="#fff8e7", gold="#ffcf45";
const team=["#ff5368","#3bdbe8"], shade=["#c9275c","#178aa9"];
const lane=236, runnerX=74, air=.62, duckTime=.66;
const mint="#64ffd1";
const stages=[
  {name:"RUSH HOUR",sky:["#211948","#603586","#ff798c"],sun:"#ffdb76",gap:1.01},
  {name:"SNACK ATTACK",sky:["#151747","#11608e","#43e5bf"],sun:"#fff1a2",gap:.91},
  {name:"ALIEN INVASION",sky:["#0a0928","#36237d","#bf70ff"],sun:"#8beaff",gap:.83},
  {name:"HOG WILD",sky:["#43164d","#b52d6f","#ffae54"],sun:"#ffef8c",gap:.76}
];
const stageSize=10,goal=stages.length*stageSize;
const stageFor=n=>Math.min(stages.length-1,Math.floor((n-1)/stageSize));

// Schedule by arrival time. Identical seeds give both phones the same
// course regardless of frame rate, controls or reduced motion. A shared
// screen race can carry on in the final stage until someone crashes.
export function* dashCourse(random=Math.random) {
  let at=0,streak=0,wasFlying=false;
  for(let number=1;;number++) {
    const stage=stageFor(number);
    const inStage=(number-1)%stageSize;
    // Introduce both moves, then build up to quick pairs and reversals.
    // Leave an extra beat to read each new skyline.
    if(number<=3) at=[1.16,2.36,3.46][number-1];
    else at+=inStage===0 ? 1.23 : stages[stage].gap+random()*.22;
    let flying;
    if (number<=3) flying=number===2;
    else if (inStage===0) flying=true;
    else if (streak>=2) flying=!wasFlying;
    else flying=random()<(stage===0 ? .3 : .5);
    streak=wasFlying===flying ? streak+1 : 1;
    wasFlying=flying;
    const high=random()<.5;
    const shape=flying ? {width:56,height:38,variant:stage} :
      number===1 ? {width:32,height:28} : high ? {width:26,height:44} : {width:48,height:27};
    yield {number,at,flying,...shape};
  }
}

function distance(seconds) {
  const t=Math.min(seconds,32);
  return 216*t+2.25*t*t+360*(seconds-t);
}

function elevation(age) {
  const f=age/air;
  return f<1 ? 360*f*(1-f) : 0;
}

export function createDash({point,me,finish,sound,random=Math.random,reduced=false}) {
  const solo=typeof finish==="function";
  const runners=Array.from({length:solo?1:2},()=>({jump:-1,duck:-1,queued:null,hit:false}));
  const course=dashCourse(random);
  const barriers=[course.next().value];
  let time=0,ended=false,cleared=0,clearedAt=-Infinity;

  function act(r,action) {
    r[action]=time;
    r.queued=null;
    sound(action==="jump"?"jump":"fling");
  }

  const busyUntil=r=>Math.max(r.jump+air,r.duck+duckTime);
  function down(i,x=180) {
    if (ended || (solo && i!==me)) return;
    const r=runners[solo?0:i],remaining=busyUntil(r)-time;
    const action=x<180?"duck":"jump";
    if (remaining<=0) act(r,action);
    else if (remaining<=.09) r.queued=action;
  }

  const position=b=>runnerX+distance(b.at)-distance(time);
  function tick(dt) {
    if (ended || dt<=0) return;
    time+=dt;
    const next=barriers.at(-1);
    if ((!solo || next.number<goal) && position(next)<400) barriers.push(course.next().value);
    if (position(barriers[0]) < -35) barriers.shift();
    const obstacle=barriers[0];
    const dx=position(obstacle)-runnerX, reach=obstacle.width/2+16;
    const overlap=Math.abs(dx)<reach;
    for (const r of runners) {
      if (r.queued && time>=busyUntil(r)) act(r,r.queued);
      // Check the entire crossing. Standing up or landing early clips the
      // trailing edge. A jump won't fit under a flyer.
      r.hit=overlap && (obstacle.flying ? time-r.duck>=duckTime :
        elevation(time-r.jump)<obstacle.height-2);
    }
    if (dx<=-reach && cleared!==obstacle.number) {
      cleared=obstacle.number;
      clearedAt=time;
      if (cleared%stageSize===0) sound("win");
    }
    if (solo) {
      const hit=runners[0].hit;
      if (hit || cleared===goal) {
        ended=true;
        if (hit) sound("hit");
        finish(cleared);
      }
      return;
    }
    // Resolve both players on the same simulation step before scoring.
    const [top,bottom]=runners;
    if (top.hit || bottom.hit) {
      ended=true;
      sound("hit");
      const winner=top.hit===bottom.hit ? -1 : top.hit ? 1 : 0;
      point(winner,Math.round(distance(time)/24)+" m dash",[cleared,cleared]);
    }
  }

  function drawSide(ctx,i) {
    ctx.save();
    ctx.lineJoin=ctx.lineCap="round";
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    const scroll=reduced ? 0 : distance(time);
    const stage=stageFor(cleared+1);
    city(ctx,scroll,stages[stage]);
    for (const b of barriers) {
      const x=position(b);
      if (x>390) continue;
      if (b.flying) flyer(ctx,x,b,scroll);
      else hurdle(ctx,x,b,scroll);
      if (x>runnerX+40) {
        const y=lane-(b.flying?72:b.height)-22;
        box(ctx,x-15,y-15,30,30,15,ink);
        arrow(ctx,x,y,b.flying,b.flying?gold:mint);
      }
    }
    const r=runners[solo?0:i];
    runner(ctx,i,time-r.jump,scroll,r.hit,reduced ? Infinity : time-clearedAt,time-r.duck<duckTime);
    hud(ctx,stage,cleared,solo,i,time-r.duck<duckTime,time-r.jump<air);
    ctx.restore();
  }

  return {tick,down,drawSide};
}

function arrow(c,x,y,down,color) {
  const d=down?1:-1;
  polygon(c,color,0,x-3,y-9*d,x+3,y-9*d,x+3,y,x+9,y,x,y+10*d,x-9,y,x-3,y);
}

function hud(c,stage,cleared,solo,i,ducking,jumping) {
  box(c,12,12,336,44,12,ink);
  c.font="15px Heavy, sans-serif";
  c.fillStyle=team[i];
  c.fillText("0"+(stage+1),34,28);
  c.fillStyle=white;
  c.textAlign="left";
  c.fillText(stages[stage].name,55,28);
  c.textAlign="right";
  c.fillText(solo?cleared+" / "+goal:cleared+" CLEAR",332,28);
  for(let n=0;n<stageSize;n++) {
    c.fillStyle=n<cleared-stage*stageSize?team[i]:"#494171";
    c.fillRect(23+n*31.7,42,29,5);
  }
  c.textAlign="center";
  c.font="17px Heavy, sans-serif";
  for (const left of [true,false]) {
    const x=left?91:269,color=left?gold:mint,active=left?ducking:jumping;
    box(c,x-85,258,170,36,10,active?color:ink);
    c.fillStyle=active?ink:color;
    arrow(c,x-35,276,left,c.fillStyle);
    c.fillText(left?"DUCK":"JUMP",x+10,277);
  }
}

function paint(c,fill,stroke=0) {
  c.fillStyle=fill;
  c.fill();
  if (stroke) {
    c.strokeStyle=ink;
    c.lineWidth=stroke;
    c.stroke();
  }
}

function box(c,x,y,w,h,r,fill,stroke) {
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  paint(c,fill,stroke);
}

function polygon(c,fill,stroke,...points) {
  c.beginPath();
  c.moveTo(points[0],points[1]);
  for (let n=2;n<points.length;n+=2) c.lineTo(points[n],points[n+1]);
  c.closePath();
  paint(c,fill,stroke);
}

function city(c,scroll,stage) {
  const sky=c.createLinearGradient(0,0,0,lane);
  sky.addColorStop(0,stage.sky[0]);
  sky.addColorStop(.37,stage.sky[1]);
  sky.addColorStop(.78,stage.sky[2]);
  c.fillStyle=sky;
  c.fillRect(0,0,360,lane);
  c.fillStyle="#f3e4ffb0";
  for (let i=1;i<22;i++) c.fillRect(i*127%360,i*39%93,2,2);
  box(c,207,44,116,116,58,"#ffa06926");
  box(c,218,55,94,94,47,stage.sun);
  for (let i=0;i<5;i++) box(c,217,103+i*9,96,1+i,0,stage.sky[2]);

  // Two independently scrolling skylines, with repeatable window patterns.
  for (const far of [true,false]) {
    const w=far?38:54, offset=scroll*(far ? .08 : .23);
    for (let i=Math.floor(offset/w);i*w-offset<360;i++) {
      const x=Math.floor(i*w-offset), y=(far?83:130)+(i*53+(far?17:8))%63;
      const wall=far?"#593676":"#302557";
      c.fillStyle=wall;
      c.fillRect(x,y,w-2,lane-y);
      c.fillRect(x+7,y-7,w/2,8);
      if (i%3===1) {
        c.fillRect(x+11,y-30,3,27);
        c.fillStyle="#ff8b85";
        c.fillRect(x+10,y-31,5,4);
      }
      c.fillStyle=far?"#915091":"#604980";
      for (let row=0;row<4;row++) {
        c.fillRect(x+5,y+7+row*9,w-12,3);
        if ((row+i)%3===0) {
          c.fillStyle="#ffa484";
          c.fillRect(x+7,y+7+row*9,8,3);
          c.fillStyle=far?"#915091":"#604980";
        }
      }
    }
  }

  c.fillStyle="#171537";
  for (let x=-(scroll*.5%48);x<360;x+=48) c.fillRect(x,201,6,38);
  c.fillRect(0,202,360,5);
  c.fillRect(0,217,360,4);
  c.fillRect(0,lane-3,360,67);
  c.fillStyle="#aca1ec";
  c.fillRect(0,lane,360,4);
  c.fillStyle="#52428b";
  c.fillRect(0,lane+4,360,13);
  for (let x=-(scroll%76);x<360;x+=76) {
    c.fillStyle="#342b62";
    c.fillRect(x,lane+4,4,13);
    polygon(c,"#514778",0,x,269,x+10,269,x+18,278,x+10,287,x,287,x+8,278);
  }
}

function glare(c,x,y) {
  for (const s of [-1,1]) {
    const cx=x+s*4;
    box(c,cx-4,y-4,8,8,4,white,1.8);
    box(c,cx-2.8,y-2,3.6,5,1.8,ink);
    polygon(c,ink,1,x,y-1,cx+4*s,y-4,cx+4*s,y-6,x,y-3);
  }
}

// Each collision shape has its own cast. Choosing by hurdle number keeps
// art independent of the random stream that spaces the course.
function hurdle(c,x,b,scroll) {
  c.save();
  c.translate(x-b.width/2,lane-b.height);
  const twitch=Math.sin(scroll*.09);
  if (b.number===1) {
    // A rubber duck with a grudge.
    box(c,4,10,28,18,9,gold,3);
    box(c,5,0,18,18,8,gold,3);
    box(c,6,13,15,7,3,gold);
    box(c,0,10,13,6,3,"#ff732d",2.5);
    box(c,8,3,9,8,4,white,1.6);
    box(c,9,5,4,5,2,ink);
    polygon(c,ink,1,7,7,7,5,18,1,18,3);
    polygon(c,ink,0,1,12,10,13+twitch,2,14);
    box(c,16,15+twitch*2,13,7,4,"#ffad29",1.8);
  } else if (b.height===44 && b.number%2===0) {
    // Two rolls of toilet paper, neither happy to be here.
    for (const y of [22,0]) {
      box(c,0,y,26,22,4,"#d1c9ff",3);
      box(c,2,y+4,20,15,3,white);
      box(c,0,y,26,8,4,white,2);
      box(c,6,y+2,14,4,2,ink);
      glare(c,12,y+14);
    }
  } else if (b.height===44) {
    // Hot sauce with a permanent case of the hiccups.
    box(c,0,12,26,32,7,"#ff403c",3);
    box(c,7,6,12,10,2,"#ff403c",2);
    box(c,5,0,16,9,2,"#42e8a4",2.5);
    box(c,1,19,24,20,2,gold,2);
    glare(c,13,26);
    box(c,10,31,6,5+2*twitch,3,ink);
  } else if (b.number%2===0) {
    // Dentures chatter without changing the outer silhouette.
    box(c,0,0,48,27,10,"#ff81ab",3);
    box(c,2,6,44,16,5,ink);
    for (let k=0;k<6;k++) {
      const x=4+k*6.8;
      box(c,x,6,6.6,6+twitch,2,white,1);
      box(c,x,15-twitch,6.6,6+twitch,2,white,1);
    }
    box(c,7,2,13,2,1,"#ffd8ed");
  } else {
    box(c,1,0,46,27,12,gold,3);
    box(c,0,6,48,16,8,"#db443e",2);
    polygon(c,"#ffea5c",0,23,10,29,13,34,9,42,13,41,17,34,13,29,17,23,14);
    glare(c,13,12);
    box(c,9,17,7,2,1,ink);
    box(c,23,2,14,2,1,white);
  }
  c.restore();
}

function wing(c,top) {
  polygon(c,white,2.5,30,22,34,top+7,55,top,50,top+8,54,top+8,46,top+15,50,top+15,40,26,33,26);
}

// Keep the gap above a slide consistent, even as the wings flap.
function flyer(c,x,b,scroll) {
  const flap=Math.sin(scroll*.065);
  c.save();
  c.translate(x-b.width/2,lane-34-38);
  box(c,58,13,15+5*flap,2,1,"#fff8e7bb");
  box(c,61,22,26-5*flap,3,2,"#fff8e7aa");
  box(c,56,30,12+4*flap,2,1,"#fff8e788");
  switch (b.variant) {
    case 0: {
      // A goose on a very low approach.
      polygon(c,"#ff852a",2,39,30,56,29,53,33,56,37,38,36);
      box(c,22,18,30,19,10,white,3);
      polygon(c,white,3,16,17,26,12,38,25,28,32);
      box(c,24,23,16,12,5,white);
      box(c,9,5,21,21,9,white,3);
      box(c,0,16,15,7,4,"#ff892d",2.5);
      polygon(c,ink,0,1,18,14,19+flap,2,21);
      box(c,14,10,7,8,4,ink);
      box(c,17,11,2,2,1,white);
      polygon(c,ink,1,11,13,11,10,23,6,23,8);
      wing(c,6+5*flap);
      break;
    }
    case 1: {
      // A pepperoni slice trailing melted cheese.
      polygon(c,gold,3,1,19,46,3,48,34,11,27);
      box(c,15,24,6,11+flap,3,gold,2);
      box(c,33,27,6,10,3,gold,2);
      for (const [px,py] of [[13,18],[31,11],[32,21]]) box(c,px,py,10,10,5,"#ef4535",1.5);
      box(c,42,1,13,36,6,"#dc542c",3);
      box(c,45,3,7,28,4,"#ff9941");
      box(c,46,5,4,10,2,gold);
      glare(c,25,18);
      box(c,22,23,8,4+flap,2,ink);
      break;
    }
    case 2: {
      // Flying saucer, driven by someone who can't see over the rim.
      box(c,10,1,36,33,16,"#84ebff",3);
      box(c,15,7,26,24,12,"#acff52",2.5);
      for (const px of [18,29]) {
        box(c,px,12,8,11,4,ink);
        box(c,px+1,14,3,3,1.5,white);
      }
      box(c,19,6,9,4,2,white);
      box(c,10,25,36,12,6,"#ac87ff",3);
      box(c,1,20,54,12,6,"#f694ff",3);
      for (let j=0;j<5;j++) {
        box(c,5+j*10,23,6,6,3,(j%2===0)===(flap>0)?gold:"#55fff3",1.5);
      }
      break;
    }
    default: {
      // When pigs fly.
      const pink="#ff8bb5";
      for (const px of [14,34]) box(c,px,27,9,10,3,pink,2.5);
      box(c,6,8,43,25,12,pink,3);
      polygon(c,pink,2.5,20,12,24,2,32,5,31,14);
      box(c,14,13,5,7,3,ink);
      polygon(c,ink,1,10,14,10,11,20,9,20,11);
      box(c,0,19,18,12,6,"#ff588f",2.5);
      for (const px of [4,10]) box(c,px,22,3,6,2,ink);
      wing(c,6+5*flap);
      break;
    }
  }
  c.restore();
}

function shoe(c,i,x,y) {
  box(c,x-7,y-11,17,11,5,white,3);
  box(c,x-5,y-4,14,3,1,shade[i]);
}

function slidingRunner(c,i,step) {
  // Feet first, eyes up, holding a very deep breath.
  box(c,-49,-6,19+5*step,3,2,"#fff8e7bb");
  box(c,-60,-2,26-5*step,2,1,gold);
  polygon(c,white,2,-18,-16,-47,-21+step*4,-40,-15,-46,-10,-17,-12);
  box(c,-23,-26,44,25,12,shade[i],3);
  box(c,-21,-24,39,20,10,team[i]);
  box(c,-23,-23,43,6,3,white,2);
  for (const x of [-6,7]) {
    box(c,x-6,-19,13,12,6,white,2);
    box(c,x,-18,5,7,3,ink);
  }
  box(c,-2,-6,9,3,2,ink);
  box(c,-25,-11,13,10,5,team[i],2.5);
  shoe(c,i,22,-5);
  shoe(c,i,16,0);
}

function runner(c,i,age,scroll,hit,sinceClear,ducking) {
  const height=elevation(age), airborne=age<air;
  const stride=scroll*.06+.78, step=airborne ? 1 : Math.sin(stride);
  const panic=sinceClear<.38 && !hit;
  c.save();
  c.translate(runnerX,lane);
  box(c,-20+height*.1,-1,40-height*.2,5,3,"#110e2ba0");
  if (ducking && !hit) {
    slidingRunner(c,i,step);
    c.restore();
    return;
  }
  c.translate(0,-height);
  if (panic) {
    const p=sinceClear/.38;
    c.save();
    c.translate(-14-86*p,-10-93*Math.sin(p*Math.PI));
    c.rotate(-9*p);
    // Exaggerate the ankle and laces so the tiny airborne shoe reads clearly.
    box(c,-10,-9,12,12,3,white,2.5);
    box(c,-10,-3,23,11,5,white,2.5);
    box(c,-8,3,19,4,2,shade[i]);
    box(c,-5,-4,3,5,1,ink);
    box(c,0,-4,3,5,1,ink);
    c.restore();
  }
  if (hit) {
    c.beginPath();
    for (let n=0;n<24;n++) {
      const a=n*Math.PI/12, r=n%2 ? 30 : 48;
      c.lineTo(Math.cos(a)*r,Math.sin(a)*r-25);
    }
    c.closePath();
    paint(c,gold,2);
  }
  for (const side of [-1,1]) {
    const x=side*(2+step*12);
    const y=airborne ? -6+side*3 : -Math.max(0,side*Math.cos(stride)*5);
    if (panic && side<0) {
      box(c,x-6,y-12,13,12,5,"#ff8ebd",2);
      box(c,x-6,y-8,12,3,1,white);
    } else shoe(c,i,x,y);
  }
  c.translate(0,-Math.abs(step)*2);
  c.rotate(hit?-.2:airborne?(age-air/2)*.46:.06);
  // Headband tails, shaded body, two fists and a determined stare.
  polygon(c,white,2,-14,-36,-43,-40+step*4,-37,-32,-43,-27,-14,-31);
  box(c,-21,-48,43,40,15,shade[i],3.5);
  box(c,-19,-46,39,32,13,team[i]);
  box(c,-17,-43,12,4,2,"#ffffff88");
  box(c,-22,-39,45,7,3,white,2);
  for (const side of [-1,1]) {
    const x=6+side*8;
    box(c,side*20-5,(panic?-40:-23)+side*step*4,12,13,6,team[i],3);
    if (hit) {
      c.save();
      c.translate(x,-29);
      c.rotate(Math.PI/4);
      box(c,-6,-2,12,4,2,ink);
      box(c,-2,-6,4,12,2,ink);
      c.restore();
    } else if (panic) {
      box(c,x-10,-37,17,18,8,white,2);
      box(c,x-8,-31,5,6,2,ink);
    } else {
      box(c,x-7,-35,13,14,6,white,2);
      box(c,x,-32,5,9,3,ink);
      polygon(c,ink,1,x-7*side,-30,x+6*side,-36,x+6*side,-39,x-7*side,-34);
    }
  }
  if (panic) {
    box(c,-4,-19,17,11,5,ink);
    box(c,-2,-14,11,12+step*2,5,"#ff7394",2);
  } else box(c,3,-19,8,3,2,ink);
  c.restore();
}
