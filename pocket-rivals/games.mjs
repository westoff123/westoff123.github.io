import {drawEcho,drawStar,drawBomb} from "./grid-art.mjs";
import {mascot,prop,cream as splat,heckler} from "./slapstick.mjs";

// Identical challenges on both phones. Only the result is sent over the
// network, so a slow trip to the server never gets added to a reaction time.
export const colors=["#ff5368","#3bdbe8"];
export const names=["Coral","Cyan"];
export const games={
  puck:{name:"Puck Rush",rule:"Slide to defend. Aim through the power-ups at center ice. Wide shots bounce back!",online:"Drag to guard your net. Hit with the edge of your stick to aim through a power-up."},
  flash:{name:"Flash Tap",rule:"Tap only on green GO! Watch out for impostors. Fastest wins."},
  dash:{name:"Hazard Dash",rule:"Tap left to duck, right to jump. First crash loses.",online:"Tap left to duck, right to jump. Clear more of the 40 hazards than your rival."},
  stars:{name:"Star Grab",rule:"Grab 6 stars first. Tapping a bomb freezes you briefly."},
  aim:{name:"Bullseye",rule:"Tap to fling your pie. Closest to your rival’s nose wins."},
  echo:{name:"Echo Race",rule:"Copy the 5 animal calls in order. A miss resets your taps."}
};

export function seeded(seed) {
  let n=seed;
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
export function shuffled(random=Math.random) {
  const ids=Object.keys(games);
  for(let i=ids.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [ids[i],ids[j]]=[ids[j],ids[i]];
  }
  return ids;
}

const cream="#fff8e7",gold="#ffcf45",ink="#0b0a22",mint="#56fda3";
function label(c,text,y,size,color=cream,x=180) {
  c.font=size+"px Heavy,sans-serif";
  c.textAlign="center";
  c.textBaseline="middle";
  c.fillStyle=color;
  c.fillText(text,x,y,330);
}
function box(c,x,y,w,h,r,fill) {
  c.beginPath();c.roundRect(x,y,w,h,r);
  c.fillStyle=fill;c.fill();
}
function disc(c,x,y,r,fill) {
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
const padColors=["#3bdbe8","#ff5368","#ffcf45","#a484ff"];
const animals=["quack","oink","croak","meow"];
function pad(index,cols) {
  return [20+index%cols*320/cols,65+Math.floor(index/cols)*103,320/cols-7,94];
}
export function padCenter(index,cols) {
  const [x,y,w,h]=pad(index,cols);
  return [x+w/2,y+h/2];
}
function getPad(x,y,cols) {
  for(let k=0;k<2*cols;k++){
    const [a,b,w,h]=pad(k,cols);
    if(x>=a && x<=a+w && y>=b && y<=b+h) return k;
  }
  return -1;
}
function grid(c,echo,active,frozen,s,t,reduced) {
  const cols=echo?2:3;
  for(let k=0;k<cols*2;k++) {
    const [x,y,w,h]=pad(k,cols);
    const cx=x+w/2,cy=y+h/2-2;
    const lit=k===active;
    box(c,x,y+4,w,h,18,ink);
    box(c,x,y,w,h,18,lit?cream:echo?padColors[k]:frozen?"#862941":"#46406a");
    box(c,x+4,y+4,w-8,h-12,15,lit?echo?padColors[k]:"#ffe784":"#15103972");
    const bad=frozen && k===s.wrong;
    if(echo) drawEcho(c,cx,cy,k,lit,bad,t,reduced);
    else if(lit) drawStar(c,cx,cy,s.hits,t,reduced);
    else drawBomb(c,cx,cy,bad,t,reduced);
  }
}

function pieBooth(c,s,i,t,marker,reduced) {
  const shot=s.thrown!==undefined;
  const x=180+marker*151;
  const age=shot?t-s.thrown:0;
  const hit=shot && age>=.23 && s.value>=60;
  const kick=hit && !reduced?Math.sin((age-.23)*26)*Math.exp(-6*(age-.23)):0;
  for(const [k,col] of [ink,colors[i],cream,colors[i],cream,gold].entries()) disc(c,180,120,98-k*16,col);
  mascot(c,180+kick*18,121,1-i,hit?"bonk":shot?age<.23?"gasp":"laugh":"smug",marker,1.17,kick*.36);
  disc(c,180,133,12,ink);
  disc(c,180,133,9,"#ff324e");
  disc(c,177,130,3,cream);
  if(!shot) {
    box(c,19,239,322,8,4,ink);
    box(c,168,233,24,20,6,gold);
    c.fillStyle=cream;
    c.beginPath();c.moveTo(x,186);c.lineTo(x-11,202);c.lineTo(x+11,202);c.fill();
  }
  if(shot && age>=.23) {
    splat(c,x,120,hit?1.4+kick*.3:.86,reduced?1:age-.23);
    label(c,s.value+"%   "+(s.value===100?"RIGHT IN THE NOSE":hit?"SPLAT!":"WHOOSH!"),247,21,gold);
  } else {
    const flight=shot && !reduced?age/.23:0;
    prop(c,"pie",x,244-124*flight,1-.22*Math.cos(flight*Math.PI),flight*2*Math.PI);
  }
}

export function pretty(id,v) {
  if (v<0) return id==="flash"?"No hit":"Time up";
  if(id==="dash") return v+" cleared";
  if(id==="aim") return v+"%";
  return id==="flash"?v+" ms":(v/1000).toFixed(2)+" s";
}

export function challenge(id,{random,sound,point,me,finish,reduced=false}) {
  const single=me!==undefined,echo=id==="echo",aim=id==="aim",flash=id==="flash";
  const pattern=[];
  const n=echo?4:6;
  while(pattern.length<(echo?5:6)){
    // Guarantee a different next pad without retrying on a repeating seed.
    let k=Math.floor(random()*(pattern.length?n-1:n));
    if(k>=pattern.at(-1)) k++;
    pattern.push(k);
  }
  const start=flash?1.2+random()*2.7:echo?3.2:0;
  const deadline=start+(aim?6:flash?2:echo?12:14);
  const phase=random()*Math.PI*2;
  const decoy=flash && random()<.83 ? .42+random()*(start-1.1) : Infinity;
  const fish=flash && random()<.4;
  const participants=single?[me]:[0,1];
  const seats=[0,1].map(()=>({hits:0,value:null,lit:-1,until:0}));
  let t=0,done=false,firstAt=null;

  function lock(i,v) {
    seats[i].value=v;
    firstAt??=t;
    if(single && !aim){done=true;finish(v,seats[i].bait);}
  }
  function tick(dt) {
    if(done) return;
    const prev=t;
    t+=dt;
    if(start>prev && start<=t) sound("go");
    if(prev<decoy && t>=decoy) sound(fish?"bubble":"honk");
    if(echo && t<3 && Math.floor((prev-.1)/.6)!==Math.floor((t-.1)/.6)) {
      sound(animals[pattern[Math.floor((t-.1)/.6)]]);
    }
    if(t>=deadline) {
      for(const i of participants) if(seats[i].value===null) lock(i,aim?0:-1);
    }
    if(aim) {
      let waiting=false;
      for(const i of participants) {
        const s=seats[i],age=s.thrown===undefined?-1:t-s.thrown;
        if(age>=.23 && !s.landed) {
          s.landed=true;
          sound(s.value>=60?"pie":"miss");
        }
        if(s.value===null || (age>=0 && age<.82)) waiting=true;
      }
      if(waiting) return;
      if(single){done=true;finish(seats[me].value);return;}
    }
    if(single || firstAt===null) return;
    const [a,b]=seats.map(s=>s.value);
    // Leave a frame for simultaneous local touches. Accuracy needs both attempts.
    if((a===null || b===null) && (aim || t-firstAt<.018)) return;
    const winner=a===b?-1:a===null||a<0?1:b===null||b<0?0:(aim?a>b:a<b)?0:1;
    const best=seats[winner]?.value;
    done=true;
    const bait=seats.find(s=>s.bait)?.bait;
    point(winner,winner<0?"Try again":best===null?"Early tap":pretty(id,best),[a,b],bait);
  }
  const pointer=()=>Math.sin(phase+t*4.6);
  function down(i,x,y) {
    const s=seats[i];
    if(done || s.value!==null || (single && me!==i)) return;
    if(flash) {
      if(t>=decoy && t<decoy+.5) s.bait=fish?"goldfish":"goose";
      return lock(i,t<start?-1:Math.round((t-start)*1000));
    }
    if(aim) {
      s.thrown=t;s.marker=pointer();
      sound("fling");
      return lock(i,Math.round(100*(1-Math.abs(s.marker))));
    }
    if(t<start || (t<s.until && s.lit===-1)) return;
    const k=getPad(x,y,echo?2:3);
    if(k<0) return;
    if(k!==pattern[s.hits]) {
      s.lit=-1;s.wrong=k;s.until=t+.38;
      if(echo) s.hits=0;
      sound(echo?"miss":"boom");
    } else {
      s.lit=k;s.until=t+.16;
      sound(echo?animals[k]:"hit");
      if(++s.hits===pattern.length) lock(i,Math.round((t-start)*1000));
    }
  }

  function drawSide(c,i) {
    const s=seats[i],color=colors[i];
    c.fillStyle=color+"17";c.fillRect(0,0,360,300);
    if(s.value!==null && !aim) {
      label(c,pretty(id,s.value),130,40,color);
      label(c,"LOCKED IN",176,17);return;
    }
    if(flash) {
      const go=t>=start;
      c.fillStyle=go?"#12533e":"#392341";c.fillRect(0,0,360,300);
      disc(c,180,150,114,ink);
      disc(c,180,150,105,go?mint:"#ff5269");
      disc(c,180,148,92,go?"#38df86":"#d72c51");
      if(t>=decoy && t<decoy+.5) {
        disc(c,180,149,104,"#ffa537");
        heckler(c,176,121,fish,t-decoy,reduced);
        label(c,fish?"GOLDFISH!":"GOOSE!",182,fish?25:31,ink);
        label(c,"WAIT",218,15,ink);
      } else label(c,go?"GO!":"WAIT",152,go?69:48,go?ink:cream);
      return;
    }
    const remaining=Math.max(0,(deadline-t)/(deadline-start));
    if(t>=start) box(c,20,284,320*remaining,5,2,remaining<.2?"#ff7989":color);
    if(aim) return pieBooth(c,s,i,t,s.marker??pointer(),reduced);
    const frozen=s.lit<0 && s.until>t;
    const step=(t-.1)/.6;
    const lit=step>=0 && step%1<.73?pattern[Math.floor(step)]:-1;
    const active=t<start?lit:echo?s.until>t?s.lit:-1:pattern[s.hits];
    label(c,t<start?"WATCH":frozen?echo?"START AGAIN":"FROZEN!":echo?"REPEAT":"GRAB",34,21,color,112);
    for(let j=0;j<pattern.length;j++) disc(c,215+j*19,33,7,j<s.hits?gold:"#ffffff52");
    grid(c,echo,active,frozen,s,t,reduced);
  }
  return {tick,down,drawSide};
}
