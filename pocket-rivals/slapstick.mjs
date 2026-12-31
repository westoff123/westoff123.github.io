// The same two team mascots appear on the scorecard and in the pie booth.
const ink="#100b28",paper="#fff9e8",gold="#ffdb45",pink="#ff637c";
const paths=new Map();
function path(c,d,fill,w=4,stroke=ink) {
  if(!paths.has(d)) paths.set(d,new Path2D(d));
  const p=paths.get(d);
  if(fill) {c.fillStyle=fill;c.fill(p);}
  if(w){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p);}
}
function dot(c,x,y,r,color,w=0,ry=r) {
  c.fillStyle=color;
  c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.fill();
  if(w){c.lineWidth=w;c.strokeStyle=ink;c.stroke();}
}
function begin(c,x,y,s,rot) {
  c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);
  c.lineJoin=c.lineCap="round";
}
export function mascot(c,x,y,i,face,look=0,s=1,rot=0,champ=false) {
  begin(c,x,y,s,rot);
  const skin=i?"#3cdeef":"#ff5368",shade=i?"#239bcd":"#cb2d62";
  if(i) c.scale(-1,1);
  path(c,"M-41 -27Q-60 -50 -77 -33L-61 -28L-68 -15Q-53 -25 -41 -18M-37 -24Q-57 -41 -51 -55Q-32 -44 -31 -26",skin);
  path(c,"M-53 8Q-50 -46 -9 -51Q29 -59 48 -19Q69 27 32 43Q12 53 -29 43Q-55 37 -53 8Z",skin,5);
  path(c,"M-50 2Q-46 27 -11 31Q36 40 52 -4Q63 45 0 45Q-57 43 -50 2",shade,0);
  path(c,"M-48 -19Q-7 -32 52 -10L45 -26Q4 -44 -41 -32Z",paper);
  path(c,"M-20 -40l11-2",null,5,"#ffffffb8");
  for(const k of [-1,1]) {
    const xx=k*20+6;
    if(face==="bonk") {
      c.save();c.translate(xx,7);
      path(c,"M-7 -7L7 7M7 -7L-7 7",null,5);c.restore();
    } else if(face==="laugh") {
      c.save();c.translate(xx,5);
      path(c,"M-11 -5L8 1L-10 7",null,5);c.restore();
    } else {
      const r=face==="gasp"?17:14;
      dot(c,xx,4,r,paper,3,r+1);
      dot(c,xx+look*(i?-1:1)*7,face==="sad"?9:5,face==="gasp"?3.5:6,ink);
    }
  }
  if(face==="smug") {
    path(c,"M-34 -11L1 -1M13 -1L42 -10",null,6);
    path(c,"M0 24Q17 31 27 18",null);
  } else if(face==="laugh") {
    path(c,"M-12 14Q9 22 29 11Q14 49 -12 14",ink);
    path(c,"M2 26Q10 21 19 25Q12 33 2 26",pink,0);
    path(c,"M-37 5Q-54 1 -52 13Q-48 21 -37 5","#56e4ff",3);
  } else if(face==="gasp") dot(c,7,29,8,ink,0,9);
  else if(face==="sad") {
    path(c,"M-32 -5L-11 -14M17 -14L38 -5M-6 29Q6 15 22 27",null,5);
    path(c,"M-24 16Q-41 37 -27 38Q-14 38 -24 16","#57bcff",2);
  } else {
    path(c,"M-9 22Q5 32 21 22",null);
    path(c,"M6 27Q4 44 14 43Q23 42 19 24Z",pink,3);
  }
  for(const k of [-1,1]) {
    c.save();c.translate(k*43,33);c.scale(k,1);
    path(c,"M-12 5Q-12 -11 -4 -11Q4 -19 9 -11Q22 -11 16 5Q11 19 -5 14Z",skin);
    path(c,"M8 -10L6 -4M-3 -10L-4 -5",null,2.5);c.restore();
  }
  if(champ) {
    path(c,"M-28 -44L-40 -74 -16 -63 -8 -84 6 -64 26 -78 23 -48Z",gold);
    dot(c,-6,-56,5,pink,2);
  }
  c.restore();
}

export const props=["pie","fish","plunger"];
export function prop(c,kind,x,y,s=1,rot=0) {
  begin(c,x,y,s,rot);
  if(kind==="pie") {
    path(c,"M-34 9Q-46 -5 -28 -9Q-31 -22 -10 -20Q0 -19 4 -31Q14 -28 11 -17Q28 -19 28 -6Q46 -6 35 9Z",paper);
    path(c,"M-35 10H35L25 25H-26Z","#85b2d5");
    path(c,"M-14 16L-12 21M0 16V21M14 16L12 21",null,2.5);
    path(c,"M-12 -23Q-15 -36 -6 -38",null,3);
    dot(c,-12,-21,8,"#ff3a61",3);
    path(c,"M-20 4Q-4 5 3 -5",null,4,"#edab70");
  } else if(kind==="fish") {
    path(c,"M-9 -12L0 -26Q18 -24 23 -10M-8 12L0 22 15 18Z","#ffb843");
    path(c,"M-21 -2L-43 -20 -40 3 -43 20 -19 7Q16 33 42 1Q25 -29 -21 -2Z","#65dec9");
    path(c,"M-14 -5Q19 -23 36 -1Q21 -8 -14 -1","#38a8ba",0);
    path(c,"M-4 0Q-19 17 3 9M32 4L39 6","#ffb843",3);
    dot(c,20,-2,11,paper,3);dot(c,24,-1,5,ink);
  } else {
    path(c,"M-6 7V-32Q0 -41 6 -32V7Z","#ffbf5b");
    path(c,"M-27 21Q-22 -7 -10 -7V-12H10V-7Q23 -7 27 21Z","#fb405d");
    path(c,"M-32 21V30H32V21Z","#ff7894");
    path(c,"M-14 10L-11 4",null,4,paper);
  }
  c.restore();
}

export function cream(c,x,y,s,age) {
  begin(c,x,y,s,0);
  path(c,"M-29 -17Q-16 -37 4 -25Q31 -36 30 -16Q54 0 33 11Q39 33 18 29Q-4 43 -11 26Q-43 33 -34 7Q-54 -10 -29 -17Z",paper,3);
  path(c,"M-18 0Q-13 -19 4 -12Q27 -14 15 7Q10 21 -3 10",null,4,"#e2cbb8");
  dot(c,4,-26,9,"#ff365d",2);
  for(const k of [-1,1]) dot(c,k*20,24+Math.min(1,age)*8,4,paper,0,10);
  c.restore();
}

function impact(c,item,x,y,dir,t) {
  if(t<0) {
    const f=t/.32+1;
    prop(c,item,x-dir*(1-f)*138,y-60*Math.sin(f*Math.PI),.84,dir*(f-1)*Math.PI*2);
    return;
  }
  if(t<.28) {
    for(let k=0;k<9;k++) {
      const a=k*2.4,r=37+t*190;
      dot(c,x+Math.sin(a)*r,y+Math.cos(a)*r,6*(1-t/.28),k%2?paper:gold,1);
    }
  }
  const wobble=t<.75?Math.sin(t*21)*Math.exp(-t*4):0;
  if(item==="pie") cream(c,x,y+4,1.1+wobble*.3,t);
  if(item==="fish") prop(c,item,x,y+12+Math.min(t,1)*9,1.33,.13+dir*wobble);
  if(item==="plunger") prop(c,item,x+dir*5,y-17,1.1,dir*(.56+wobble));
}

// A throw lasts less than a second. Draw once at rest, never keep a frame
// loop running on a waiting phone. Each object tracks one impact sound.
const animations=new WeakMap();
export function animateDuel(canvas,{winner,crown,events,play}) {
  const ctx=canvas.getContext("2d");
  animations.set(canvas,events);
  ctx.setTransform(canvas.width/360,0,0,canvas.height/170,0,0);
  function frame() {
    if(!canvas.isConnected || canvas.closest("[hidden]") || animations.get(canvas)!==events) return;
    ctx.clearRect(0,0,360,170);
    const now=performance.now();
    const ages=events.map(event=>event?(now-event.at)/1000:Infinity);
    for(const i of [0,1]) {
      const x=i?267:93,d=i?-1:1;
      const age=ages[1-i],hit=events[1-i] && age>=0;
      const kick=hit && age<.36?Math.sin(age*30)*Math.exp(-age*8):0;
      dot(ctx,x,145,54,"#100a2877",0,10);
      const face=hit?"bonk":ages[i]<1.35?"laugh":age<0?"gasp":
        winner===i?"laugh":winner===-1?"gasp":winner===null?"smug":"sad";
      mascot(ctx,x-d*14*kick,96,i,face,d*.6,1,-d*kick*.48,crown && winner===i);
    }
    ctx.save();ctx.translate(180,88);ctx.rotate(-.13);
    path(ctx,"M-5 -28L-19 5H-4L-9 30 19 -9H3L13 -28Z",gold);
    ctx.restore();
    events.forEach((event,i)=>{
      if(!event) return;
      const t=ages[i];
      if(t>=0 && !event.landed){event.landed=true;play(event.item);}
      impact(ctx,event.item,i?93:267,98,i?-1:1,t);
    });
    if(ages.some(t=>t<1.4)) requestAnimationFrame(frame);
  }
  frame();
}

// A very convincing substitute referee. Never appears on a green light.
export function heckler(c,x,y,fish,age,reduced) {
  begin(c,x,y,1,reduced?0:.13*Math.sin(age*24));
  if(fish){
    c.scale(1.65,1.65);
    prop(c,"fish",0,0,1,0);
    dot(c,43,-20,6,paper,2);dot(c,53,-29,3,paper,2);
  }else{
    path(c,"M-42 34Q-13 19 -18 -9C-30 -59 51 -52 38 -11Q34 7 10 7Q18 29 -3 33Z",paper);
    path(c,"M-16 -25Q-39 -33 -31 -42L-10 -35L-17 -46Q-3 -47 4 -38",paper,3);
    dot(c,17,-22,10,paper,3);dot(c,21,-21,4,ink);
    path(c,"M5 -36L28 -30",null,5);
    path(c,"M32 -16L69 -12 40 -4 60 11Q25 10 25 -2Z","#ff972d");
    path(c,"M-46 9L-63 4M-44 -5L-58 -16M74 1L88 6M77 -10L92 -12",null,5,paper);
  }
  c.restore();
}
