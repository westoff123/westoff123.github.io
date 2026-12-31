const ink="#0b0a22", cream="#fff9e8", gold="#ffcd26";

function oval(c,x,y,rx,ry,color) {
  c.fillStyle=color;
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,2*Math.PI);
  c.fill();
}

// Keep the body exactly the size of the 12-unit puck. Only its expression
// and the droplets trailing behind it change on impact.
export function puckFace(reduced) {
  let ouch=0;
  function draw(c,x,y,vx,vy,flip=false) {
    c.save();
    c.translate(x,y);
    if (flip) {c.rotate(Math.PI);vx=-vx;vy=-vy;}
    if (ouch>0) {
      c.save();
      c.rotate(-Math.atan2(vx,vy));
      const spread=1-ouch;
      for (const side of [-1,1]) {
        oval(c,side*(8+spread*9),-9-spread*15,2.3*ouch,4.2*ouch,"#75f9ff");
      }
      c.restore();
    }
    oval(c,0,0,14,14,ink);
    oval(c,0,0,12,12,"#ff931e");
    oval(c,0,-1.4,11.4,10.5,gold);
    const squint=ouch>.57;
    for (const side of [-1,1]) {
      c.save();
      c.translate(side*4.6,-3);
      if (squint) {
        c.strokeStyle=ink;c.lineWidth=2.4;
        c.lineCap=c.lineJoin="round";
        c.beginPath();
        c.moveTo(side*2,-2.7);
        c.lineTo(-side*2,0);
        c.lineTo(side*2,2.7);
        c.stroke();
      } else {
        oval(c,0,0,5,5.8,ink);
        oval(c,0,0,3.9,4.6,cream);
        oval(c,vx/460,vy/570,2,2.2,ink);
      }
      c.restore();
    }
    if (squint) {
      oval(c,0,5,6,2.7,ink);
      oval(c,0,4.6,4.7,1.3,cream);
    } else {
      oval(c,0,6.2,4.1,4.4,ink);
      oval(c,0,8.2,2.7,1.3,"#ff637f");
    }
    c.restore();
  }
  return {
    draw,
    bonk(){if (!reduced) ouch=1;},
    tick(dt){ouch=Math.max(0,ouch-dt/.27);}
  };
}
