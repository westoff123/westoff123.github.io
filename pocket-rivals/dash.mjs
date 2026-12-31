const ink="#0b0a22", white="#fff8e7", gold="#ffcf45";
const team=["#ff5368","#3bdbe8"], shade=["#c9275c","#178aa9"];
const lane=236, runnerX=74, air=.62, first=1.16, goal=15;

// Place barriers by the time their centers will pass the runners. Even at
// maximum speed the shortest gap allows a full jump and a grounded beat.
function distance(seconds) {
  const t=Math.min(seconds,12);
  return 216*t+7.5*t*t+396*(seconds-t);
}

function elevation(age) {
  const f=age/air;
  return f<1 ? 360*f*(1-f) : 0;
}

export function createDash({point,me,finish,sound,random=Math.random,reduced=false}) {
  const solo=typeof finish==="function";
  const runners=Array.from({length:solo?1:2},()=>({jump:-1,buffered:false,hit:false}));
  const barriers=[{at:first,width:32,height:28,number:1}];
  let time=0, ended=false, cleared=0, clearedAt=-Infinity;

  function jump(r) {
    r.jump=time;
    r.buffered=false;
    sound("jump");
  }

  function down(i) {
    if (ended || (solo && i!==me)) return;
    const r=runners[solo?0:i], remaining=r.jump+air-time;
    if (remaining<=0) jump(r);
    else if (remaining<=.08) r.buffered=true;
  }

  const position=b=>runnerX+distance(b.at)-distance(time);
  function tick(dt) {
    if (ended || dt<=0) return;
    time+=dt;
    const next=barriers.at(-1);
    if ((!solo || next.number<goal) && position(next)<400) {
      const gap=.91-.16*Math.min(1,next.at/10)+random()*.4;
      // A tall barrier is also narrow so both kinds have a useful timing window.
      const high=random()<.5;
      barriers.push({at:next.at+gap,width:high?26:48,height:high?44:27,number:next.number+1});
    }
    if (position(barriers[0]) < -30) barriers.shift();
    const obstacle=barriers[0];
    const dx=position(obstacle)-runnerX, reach=obstacle.width/2+16;
    const overlap=Math.abs(dx)<reach;
    for (const r of runners) {
      if (r.buffered && time>=r.jump+air) jump(r);
      // Inset the collision box slightly. Shoes and the headband can graze.
      r.hit=overlap && elevation(time-r.jump)<obstacle.height-2;
    }
    // Only lose a sneaker after passing the back edge. A descending
    // runner can still clip a hazard while directly above it.
    if (dx<=-reach && cleared!==obstacle.number) {
      cleared=obstacle.number;
      clearedAt=time;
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
      point(winner,Math.round(distance(time)/24)+" m dash",[obstacle.number-1,obstacle.number-1]);
    }
  }

  function drawSide(ctx,i) {
    ctx.save();
    ctx.lineJoin=ctx.lineCap="round";
    const scroll=reduced ? 0 : distance(time);
    city(ctx,scroll);
    for (const b of barriers) {
      const x=position(b);
      if (x<390) hurdle(ctx,x,b,scroll);
    }
    const r=runners[solo?0:i];
    runner(ctx,i,time-r.jump,scroll,r.hit,reduced ? Infinity : time-clearedAt);
    if (solo) {
      box(ctx,92,13,176,39,10,ink);
      ctx.font="15px Heavy, Arial, sans-serif";
      ctx.textAlign="center";
      ctx.textBaseline="middle";
      ctx.fillStyle=white;
      ctx.fillText("CLEARED  "+cleared+" / "+goal,180,29);
      for (let n=0;n<goal;n++) {
        ctx.fillStyle=n<cleared ? team[me] : "#443d69";
        ctx.fillRect(98+11*n,41,9,4);
      }
    }
    ctx.restore();
  }

  return {tick,down,drawSide};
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

function city(c,scroll) {
  const sky=c.createLinearGradient(0,0,0,lane);
  sky.addColorStop(0,"#211948");
  sky.addColorStop(.37,"#603586");
  sky.addColorStop(.78,"#ff798c");
  c.fillStyle=sky;
  c.fillRect(0,0,360,lane);
  c.fillStyle="#f3e4ffb0";
  for (let i=1;i<22;i++) c.fillRect(i*127%360,i*39%93,2,2);
  box(c,207,44,116,116,58,"#ffa06926");
  box(c,218,55,94,94,47,"#ffdb76");
  for (let i=0;i<5;i++) box(c,217,103+i*9,96,1+i,0,"#ff917f");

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

function shoe(c,i,x,y) {
  box(c,x-7,y-11,17,11,5,white,3);
  box(c,x-5,y-4,14,3,1,shade[i]);
}

function runner(c,i,age,scroll,hit,sinceClear) {
  const height=elevation(age), airborne=age<air;
  const stride=scroll*.06+.78, step=airborne ? 1 : Math.sin(stride);
  const panic=sinceClear<.38 && !hit;
  c.save();
  c.translate(runnerX,lane);
  box(c,-20+height*.1,-1,40-height*.2,5,3,"#110e2ba0");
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
