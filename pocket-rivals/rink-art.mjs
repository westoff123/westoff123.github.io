const ink="#12142f",white="#f9ffff",red="#e74d6c",blue="#3783ce";

function box(c,x,y,w,h,r,fill) {
  c.fillStyle=fill;
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  c.fill();
}

function circle(c,x,y,r,fill,stroke,width) {
  c.beginPath();
  c.arc(x,y,r,0,2*Math.PI);
  if (fill) { c.fillStyle=fill; c.fill(); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}

function ice(c) {
  const light=c.createLinearGradient(6,0,354,0);
  light?.addColorStop(0,"#a5dbf4");
  light?.addColorStop(.11,"#d4f3ff");
  light?.addColorStop(.5,"#eefcff");
  light?.addColorStop(.89,"#d4f3ff");
  light?.addColorStop(1,"#a5dbf4");
  c.fillStyle=light??"#d4f3ff";
  c.fillRect(6,0,348,640);
  c.fillStyle="#ffffff50";
  for (const y of [165,463,489,703]) {
    const wide=y===489?66:13;
    c.beginPath();
    c.moveTo(6,y);
    c.lineTo(354,y-198);
    c.lineTo(354,y-198+wide);
    c.lineTo(6,y+wide);
    c.fill();
  }
  // Paired skate marks stay fixed as the players move.
  c.lineWidth=.85;
  c.strokeStyle="#4187b81b";
  c.beginPath();
  for (let i=0;i<48;i++) {
    const x=22+(i*83)%316,y=65+(i*137)%510;
    const dx=(i*43)%126-63,dy=(i*61)%162-81;
    for(const d of [0,3]) {
      c.moveTo(x+d,y);
      c.quadraticCurveTo(x+dx*.7+d,y+dy*.3,x+dx+d,y+dy);
    }
  }
  c.stroke();
}

function faceoff(c,x,y) {
  const paint="#e55570ac";
  circle(c,x,y,33,null,paint,2);
  circle(c,x,y,5,red);
  c.lineWidth=2;
  c.strokeStyle=paint;
  c.beginPath();
  for(const s of [-1,1]) {
    for(const t of [-1,1]) {
      c.moveTo(x+20*s,y+6*t);
      c.lineTo(x+8*s,y+6*t);
      c.lineTo(x+8*s,y+17*t);
      c.moveTo(x+33*s,y+4*t);
      c.lineTo(x+39*s,y+4*t);
    }
  }
  c.stroke();
}

function frame(c) {
  c.beginPath();
  c.moveTo(62,45);
  c.lineTo(73,15);
  c.quadraticCurveTo(76,6,89,6);
  c.lineTo(271,6);
  c.quadraticCurveTo(284,6,287,15);
  c.lineTo(298,45);
}

function net(c,color) {
  // The two six-unit posts leave a 224-unit opening on the goal line.
  c.fillStyle=color+"30";
  c.beginPath();
  c.moveTo(91,45);
  c.lineTo(91,64);
  c.bezierCurveTo(91,130,269,130,269,64);
  c.lineTo(269,45);
  c.fill();
  c.lineWidth=2.5;
  c.strokeStyle=red+"ac";
  c.stroke();
  c.fillStyle=red+"ae";
  c.fillRect(6,44,348,2);
  frame(c);
  c.fillStyle="#182246";
  c.fill();
  c.save();
  c.clip();
  c.beginPath();
  for(let x=20;x<350;x+=13) {
    for(const direction of [-1,1]) {
      c.moveTo(x,0);
      c.lineTo(x+direction*34,45);
    }
  }
  c.strokeStyle="#d8f7ff78";
  c.lineWidth=1.35;
  c.stroke();
  c.restore();
  frame(c);
  c.lineWidth=10;
  c.strokeStyle=ink;
  c.stroke();
  c.lineWidth=5;
  c.strokeStyle=color;
  c.stroke();
  for(const post of [62,298]) {
    circle(c,post,45,6,color,ink,2.5);
    circle(c,post,44,2.5,white);
  }
}

function end(c,color) {
  c.fillStyle=blue+"bd";
  c.fillRect(6,216,348,6);
  for(const x of [72,288]) {
    faceoff(c,x,156);
    circle(c,x,244,4,red+"c0");
  }
  for (const x of [0,354]) {
    c.fillStyle=ink;
    c.fillRect(x,0,6,320);
    c.fillStyle=color;
    for (let i=0;i<8;i++) c.fillRect(x+1,58+i*34,4,23);
  }
  c.fillStyle=ink;
  c.fillRect(0,0,360,8);
  for(const x of [0,298]) {
    box(c,x,40,62,9,3,ink);
    box(c,x+2,42,58,4,2,color);
  }
  net(c,color);
}

export function drawRink(c,topColor,bottomColor) {
  c.save();
  c.lineJoin="round";
  c.fillStyle=ink;
  c.fillRect(0,0,360,640);
  ice(c);
  c.fillStyle=red+"c9";
  c.fillRect(6,317,348,6);
  c.fillStyle=white;
  for(let x=10;x<350;x+=14) c.fillRect(x,319,8,2);
  circle(c,180,320,55,blue+"0f",blue+"bb",3);
  circle(c,180,320,50,null,blue+"66",1);
  circle(c,180,320,8,blue,white,2);
  end(c,topColor);
  c.translate(0,640);
  c.scale(1,-1);
  end(c,bottomColor);
  c.restore();
}

export function drawStick(c,x,top,half,color,flash=0) {
  c.save();
  c.translate(x,top?79:561);
  if(!top) c.scale(1,-1);
  const width=half*2;
  box(c,-half-3,-9,width+6,25,12,"#23367245");
  box(c,-half-2,-12,width+4,24,12,ink);
  box(c,-half+1,-9,width-2,18,9,color);
  box(c,-half+6,-8,width-12,4,2,"#ffffff80");
  box(c,-half+5,4,width-10,4,2,"#251c5f55");
  // Bright tape wrapping the blade keeps the tips visible over the crease.
  for(const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    c.beginPath();
    for(const i of [4,10]) {
      c.moveTo(half-12-i,-9);
      c.lineTo(half-8-i,-9);
      c.lineTo(half-12-i,9);
      c.lineTo(half-16-i,9);
    }
    c.fillStyle=white;
    c.fill();
    c.restore();
  }
  if(flash>0) {
    c.globalAlpha=.72*flash;
    box(c,-half+1,-9,width-2,18,9,white);
  }
  c.restore();
}
