// Identical challenges on both phones. Only the result is sent over the
// network, so a slow trip to the server never gets added to a reaction time.
export const colors=["#ff5368","#3bdbe8"];
export const names=["Coral","Cyan"];
export const games={
  puck:{name:"Puck Rush",rule:"Drag left or right to defend your end. A miss costs a point.",online:"Slide to return the puck through the portal to your rival’s phone. Don’t miss!"},
  flash:{name:"Flash Tap",rule:"Tap when the light says GO. Fastest wins. An early tap loses."},
  dash:{name:"Hazard Dash",rule:"Tap to jump the striped barriers. First crash loses.",online:"Tap to jump. Clear more barriers than your rival, up to 15."},
  stars:{name:"Star Grab",rule:"Grab 6 stars first. Tapping a bomb freezes you briefly."},
  aim:{name:"Bullseye",rule:"Tap once to stop the arrow. Closest to the center wins."},
  echo:{name:"Echo Race",rule:"Watch 5 flashes, then repeat them first. A miss resets your taps."}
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
function star(c,x,y) {
  c.beginPath();
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/5-Math.PI/2,r=i%2?15:30;
    c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);
  }
  c.closePath();c.lineJoin="round";c.lineWidth=7;c.strokeStyle=ink;c.stroke();
  c.fillStyle=gold;c.fill();
  disc(c,x-6,y-1,2.5,ink);disc(c,x+6,y-1,2.5,ink);
}
const padColors=["#3bdbe8","#ff5368","#ffcf45","#a484ff"];
const symbols=["●","▲","■","✚"];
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
function grid(c,echo,active,frozen) {
  const cols=echo?2:3;
  for(let k=0;k<cols*2;k++) {
    const [x,y,w,h]=pad(k,cols);
    const cx=x+w/2,cy=y+h/2-2;
    const lit=k===active;
    box(c,x,y+4,w,h,18,ink);
    box(c,x,y,w,h,18,lit?cream:echo?padColors[k]:frozen?"#862941":"#46406a");
    box(c,x+4,y+4,w-8,h-12,15,lit?echo?padColors[k]:"#ffe784":"#15103972");
    if(echo) {
      label(c,symbols[k],cy,lit?53:33,lit?ink:"#ffffffbf",cx);
    } else if(lit) star(c,cx,cy);
    else {
      disc(c,cx,cy+4,19,ink);
      label(c,"×",cy+5,24,"#ff778a",cx);
      box(c,cx-3,cy-20,6,10,2,ink);
      disc(c,cx+2,cy-22,3.5,gold);
    }
  }
}

export function pretty(id,v) {
  if (v<0) return id==="flash"?"No hit":"Time up";
  if(id==="dash") return v+" cleared";
  if(id==="aim") return v+"%";
  return id==="flash"?v+" ms":(v/1000).toFixed(2)+" s";
}

export function challenge(id,{random,sound,point,me,finish}) {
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
  const seats=[0,1].map(()=>({hits:0,value:null,lit:-1,until:0}));
  let t=0,done=false,firstAt=null;

  function lock(i,v) {
    seats[i].value=v;
    firstAt??=t;
    if(single){done=true;finish(v);}
  }
  function tick(dt) {
    if(done) return;
    const prev=t;
    t+=dt;
    if(start>prev && start<=t) sound("go");
    if(echo && t<3 && Math.floor((prev-.1)/.6)!==Math.floor((t-.1)/.6)) sound("hit");
    if(t>=deadline) {
      for(const i of single?[me]:[0,1]) if(seats[i].value===null) lock(i,aim?0:-1);
    }
    if(single || firstAt===null) return;
    const [a,b]=seats.map(s=>s.value);
    // Leave a frame for simultaneous local touches. Accuracy needs both attempts.
    if((a===null || b===null) && (aim || t-firstAt<.018)) return;
    const winner=a===b?-1:a===null||a<0?1:b===null||b<0?0:(aim?a>b:a<b)?0:1;
    const best=seats[winner]?.value;
    done=true;
    point(winner,winner<0?"Try again":best===null?"Early tap":pretty(id,best));
  }
  const pointer=()=>Math.sin(phase+t*4.6);
  function down(i,x,y) {
    const s=seats[i];
    if(done || s.value!==null || (single && me!==i)) return;
    if(flash) return lock(i,t<start?-1:Math.round((t-start)*1000));
    if(aim) return lock(i,Math.round(100*(1-Math.abs(pointer()))));
    if(t<start || (t<s.until && s.lit===-1)) return;
    const k=getPad(x,y,echo?2:3);
    if(k<0) return;
    if(k!==pattern[s.hits]) {
      s.lit=-1;s.until=t+.38;
      if(echo) s.hits=0;
      sound("miss");
    } else {
      s.lit=k;s.until=t+.16;
      sound("hit");
      if(++s.hits===pattern.length) lock(i,Math.round((t-start)*1000));
    }
  }

  function drawSide(c,i) {
    const s=seats[i],color=colors[i];
    c.fillStyle=color+"17";c.fillRect(0,0,360,300);
    if(s.value!==null) {
      label(c,pretty(id,s.value),130,40,color);
      label(c,"LOCKED IN",176,17);return;
    }
    if(flash) {
      const go=t>=start;
      c.fillStyle=go?"#12533e":"#392341";c.fillRect(0,0,360,300);
      disc(c,180,150,114,ink);
      disc(c,180,150,105,go?mint:"#ff5269");
      disc(c,180,148,92,go?"#38df86":"#d72c51");
      label(c,go?"GO!":"WAIT",152,go?69:48,go?ink:cream);
      return;
    }
    const remaining=Math.max(0,(deadline-t)/(deadline-start));
    if(t>=start) box(c,20,284,320*remaining,5,2,remaining<.2?"#ff7989":color);
    if(aim) {
      label(c,"TAP TO LOCK",44,20);
      for(const [j,col] of [color,cream,color,cream,gold].entries()) disc(c,180,164,102-j*20,col);
      const x=180+pointer()*151;
      c.lineWidth=4;c.strokeStyle=ink;c.beginPath();c.moveTo(x,88);c.lineTo(x,235);c.stroke();
      for(const dir of [1,-1]){
        c.beginPath();c.moveTo(x,164+dir*51);c.lineTo(x-15,164+dir*81);c.lineTo(x+15,164+dir*81);
        c.closePath();c.fillStyle=gold;c.fill();c.stroke();
      }
      return;
    }
    const frozen=s.lit<0 && s.until>t;
    const step=(t-.1)/.6;
    const lit=step>=0 && step%1<.73?pattern[Math.floor(step)]:-1;
    const active=t<start?lit:echo?s.until>t?s.lit:-1:pattern[s.hits];
    label(c,t<start?"WATCH":frozen?echo?"START AGAIN":"FROZEN!":echo?"REPEAT":"GRAB",34,21,color,112);
    for(let j=0;j<pattern.length;j++) disc(c,215+j*19,33,7,j<s.hits?gold:"#ffffff52");
    grid(c,echo,active,frozen);
  }
  return {tick,down,drawSide};
}
