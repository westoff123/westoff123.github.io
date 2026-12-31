// All drawings are centered in logical pad coordinates. Reuse the fixed ink
// paths across frames and both players. No draws consume the challenge seed.
const ink="#100c29",cream="#fff9e9",gold="#ffcf39",rose="#ff5c74";
const paths=new Map();
function path(c,d,fill,width=0,stroke=ink) {
  if(!paths.has(d)) paths.set(d,new Path2D(d));
  const p=paths.get(d);
  if(fill) {c.fillStyle=fill;c.fill(p);}
  if(width) {c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p);}
}
function oval(c,x,y,w,h,fill,width=0) {
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,2*Math.PI);
  c.fillStyle=fill;c.fill();
  if(width) {c.lineWidth=width;c.strokeStyle=ink;c.stroke();}
}
function center(c,x,y) {
  c.save();c.translate(x,y);
  c.lineCap=c.lineJoin="round";
}
function eyes(c,gap,y,big,failed) {
  for(const side of [-1,1]) {
    const x=side*gap;
    if(failed) {
      c.save();c.translate(x,y);
      path(c,"M-4 -4L4 4M4 -4L-4 4",null,3.6);
      c.restore();
    } else if(big) {
      oval(c,x,y,8,9,cream,2.5);
      oval(c,x-side*2,y+1,3.5,4,ink);
    } else {
      oval(c,x,y,3.5,5,ink);
      oval(c,x+1,y-2,1.1,1.2,cream);
    }
  }
}
function mouth(c,y,h) {
  oval(c,0,y,11,h,ink,2);
  oval(c,0,y+h*.5,7,h*.36,rose);
}
function duck(c,lit,bad,h) {
  path(c,"M-29 5Q-28 -18 -7 -20L-13 -28Q0 -28 5 -20L10 -28L11 -19Q29 -13 29 5C29 32 -29 32 -29 5Z",gold,4);
  path(c,"M-21 -5Q-19 -11 -14 -12",null,3,cream);
  eyes(c,10,-5,lit,bad);
  if(lit) {
    oval(c,0,15,17,h+2,"#ff9132",3);
    mouth(c,15,h);
    c.scale(1,.62);
  }
  path(c,"M-20 11Q-7 1 0 3Q7 1 20 11Q18 20 0 16Q-18 20 -20 11Z","#ff8e23",3);
  path(c,"M-12 12Q0 14 12 12",null,2);
}
function pig(c,lit,bad,h) {
  path(c,"M-27 0L-36 -21Q-31 -29 -13 -18Q0 -23 13 -18Q31 -29 36 -21L27 0Z","#ff7296",4);
  oval(c,0,2,30,23,"#ffa4bd",4);
  for(const side of [-1,1]) oval(c,side*21,6,5,3,rose);
  if(lit) mouth(c,15,h);
  const y=lit?2:9;
  eyes(c,14,y-12,lit,bad);
  oval(c,0,y,14,9,"#ff7296",3);
  for(const side of [-1,1]) oval(c,side*5,y,2.8,4,ink);
}
function frog(c,lit,bad,h) {
  path(c,"M-28 -4C-35 -26 -12 -33 -6 -17Q0 -19 6 -17C12 -33 35 -26 28 -4C50 34 -50 34 -28 -4Z","#86ed7c",4);
  eyes(c,17,-12,true,bad);
  if(lit) {
    oval(c,0,6,24,h,ink);
    path(c,"M-6 6Q-2 35 21 27Q35 21 28 14Q24 10 19 16Q10 22 8 6Z",rose,3);
  } else path(c,"M-22 3Q0 17 22 3",null,3.5);
}
function cat(c,lit,bad,h) {
  path(c,"M-28 0L-27 -27L-11 -16Q0 -19 11 -16L27 -27L28 0C38 34 -38 34 -28 0Z","#ffb951",4);
  path(c,"M-7 -15L-5 -9M0 -16V-8M7 -15L5 -9",null,3.5,"#c85933");
  path(c,"M-21 7L-37 3M-21 12L-36 15M21 7L37 3M21 12L36 15",null,3);
  eyes(c,12,-3,lit,bad);
  if(lit) {
    mouth(c,14,h);
    path(c,"M-10 7L-6 14L-3 6M10 7L6 14L3 6",cream);
  } else path(c,"M-10 9Q-6 17 0 8Q6 17 10 9",null,3);
  path(c,"M-4 4H4L0 8Z",ink,1.5);
}
const animals=[duck,pig,frog,cat];

export function drawEcho(c,x,y,k,lit,failed,time,reduced) {
  center(c,x,y);
  const wobble=reduced?0:Math.sin(time*28);
  if(lit) {
    path(c,"M-40 -6L-35 -3M-39 6L-35 4M40 -6L35 -3M39 6L35 4",null,4,cream);
    c.scale(1+.035*wobble,1-.035*wobble);
  } else {
    if(failed) c.rotate(.1*wobble);
    c.scale(.78,.78);
  }
  animals[k](c,lit,failed,10+2*wobble);
  c.restore();
}

export function drawStar(c,x,y,hits,time,reduced) {
  center(c,x,y+2);
  const panic=hits>=3;
  if(!reduced) c.rotate((panic ? .11 : .06)*Math.sin(time*(panic?23:8)));
  path(c,"M-4 -30Q0 -37 4 -30L12 -15L31 -11Q38 -10 33 -5L19 9L21 26Q22 33 15 29L0 22L-15 29Q-22 33 -21 26L-19 9L-33 -5Q-38 -10 -31 -11L-12 -15Z","#ff9f26",4.5);
  path(c,"M0 -31L10 -13L31 -9L15 6L18 22L0 15L-18 22L-15 6L-31 -9L-10 -13Z","#ffdf37");
  path(c,"M-20 -7L-9 -9L-4 -18",null,3.5,cream);
  eyes(c,10,-3,hits>=2,false);
  if(!hits) path(c,"M-6 6Q0 14 6 6",null,3);
  else if(hits===1) path(c,"M-6 10L6 7",null,3);
  else {
    const size=hits-1;
    oval(c,0,11,4+size,2+size,ink);
    if(panic) {
      oval(c,0,13,size+1,1.8,rose);
      path(c,"M25 -22Q14 -14 21 -10Q30 -7 25 -22Z","#62e8ff",2);
      if(hits===5) path(c,"M-24 -23Q-14 -14 -20 -11Q-27 -8 -24 -23Z","#62e8ff",2);
    }
  }
  c.restore();
}

export function drawBomb(c,x,y,exploded,time,reduced) {
  center(c,x,y);
  if(exploded) {
    if(!reduced) c.rotate(.1*Math.sin(time*33));
    path(c,"M0 -33L9 -17L28 -24L21 -7L38 1L20 9L28 30L8 22L0 35L-8 22L-28 30L-20 9L-38 1L-21 -7L-28 -24L-9 -17Z",rose,3);
    oval(c,0,2,22,20,"#ffbd45");
    eyes(c,10,-3,false,true);
    oval(c,0,10,6,5,ink);
  } else {
    path(c,"M5 -9Q1 -28 15 -24",null,6);
    path(c,"M5 -9Q1 -28 15 -24",null,2,"#c89682");
    path(c,"M-3 -12L-2 -19L9 -19L10 -11Z","#777096",3);
    oval(c,0,6,20,20,"#353254",3.5);
    path(c,"M-15 1Q-13 -5 -7 -7",null,3,"#8a88b4");
    path(c,"M-12 4L-3 6Q-6 15 -12 4ZM12 4L3 6Q6 15 12 4Z","#ff8693",1,"#ff8693");
    path(c,"M-3 16Q0 12 3 16",null,2.5);
    c.translate(16,-24);
    if(!reduced) c.rotate(time*3+x);
    path(c,"M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z",gold,1.5,"#ff9550");
  }
  c.restore();
}
