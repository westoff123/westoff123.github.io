/* Desktop arena painting. All coordinates use the same 320 × 180 space as combat.
   Decorative animation is a function of the clock, independent of game rolls. */
(function () {
  "use strict";
  const assets = window.GS_ASSETS;
  if (!assets?.desktop) return;
  let still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tau = 2 * Math.PI;
  const firelight = {
    pit: [[36,69], [285,69]],
    provincial: [[4,64], [56,59], [115,58], [205,58], [265,59], [316,64]],
    eclipse: [[38,142], [55,80], [115,67], [200,67], [264,80], [280,142]],
    district: [[7,55], [74,55], [119,48], [84,140], [236,140]],
  };

  // Cache only the current location. Resizing the art and painting the vignette
  // on every frame costs more than all of the small animated lights together.
  const backdrop = document.createElement("canvas");
  let locationArt;
  function background(g, image, arena) {
    const pad = arena ? 2 : 0;
    if (locationArt !== image) {
      backdrop.width = g.canvas.width+2*pad*assets.scale;
      backdrop.height = g.canvas.height+2*pad*assets.scale;
      const layer = backdrop.getContext("2d",{alpha:false});
      layer.scale(assets.scale,assets.scale);
      layer.translate(pad,pad);
      layer.imageSmoothingQuality = "high";
      layer.drawImage(image,-pad,-pad,320+2*pad,180+2*pad);
      if (arena) {
        const shade = layer.createRadialGradient(arena.cx,arena.cy,40,arena.cx,arena.cy,158);
        shade.addColorStop(0,"#04020800");
        shade.addColorStop(1,"#04020842");
        layer.fillStyle = shade;
        layer.fillRect(-pad,-pad,320+2*pad,180+2*pad);
        boundary(layer,arena,false);
      }
      locationArt = image;
    }
    g.drawImage(backdrop,-pad,-pad,320+2*pad,180+2*pad);
  }

  function light(g, x, y, r, color, power) {
    const gradient = g.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color + "00");
    g.save();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = power;
    g.fillStyle = gradient;
    g.fillRect(x-r, y-r, r*2, r*2);
    g.restore();
  }

  function flame(g, x, y, t) {
    const pulse = Math.sin(t*11 + x) + 0.5*Math.sin(t*23 + y);
    light(g, x, y, 14 + pulse, "#ff630c", 0.32 + pulse*0.09);
    if (still) return;
    g.save();
    for (let i=1; i<=10; i++) {
      const age = (t*(0.6 + i%4*0.15) + i*0.39 + x) % 1;
      const drift = 2*Math.sin(i*7 + 4*age) + 5*Math.cos(i)*age;
      g.globalAlpha = 1-age;
      g.fillStyle = i%2 ? "#ffb337" : "#fff4b6";
      g.fillRect(x + drift, y - age*(12 + i), 0.4, 1);
    }
    g.restore();
  }

  function rain(g, t, harbor) {
    if (still) return;
    g.save();
    g.lineWidth = 0.23;
    g.strokeStyle = "#d4fdff4d";
    g.beginPath();
    for (let i=0; i<(harbor ? 166 : 46); i++) {
      const y = (t*(86 + i%5*17) + i*37.7) % 190 - 6;
      const x = (i*117.4 + 330 - y*0.24) % 330;
      const length = 2 + (i%4);
      g.moveTo(x, y);
      g.lineTo(x - length*0.24, y + length);
    }
    g.stroke();
    // Tiny rings appear where the rain meets the planks or cobbles.
    for (let i=0; i<32; i++) {
      const age = (t*1.3 + i*0.67) % 1;
      const x = (i*114 + 41*Math.floor(t*1.3 + i*0.67))%309 + 5;
      const y = 92 + (i*37.6)%61;
      g.beginPath();
      g.globalAlpha = 1 - age;
      g.ellipse(x,y,0.4 + 3*age,0.24 + age,0,0,tau);
      g.stroke();
    }
    if (harbor) {
      const storm = Math.max(0, 1 - Math.abs(t%8 - 4)*2);
      if (storm) light(g, 286, 14, 116, "#a0faff", storm*0.5);
    }
    g.restore();
  }

  function atmosphere(g, scene, time, hype, frenzy) {
    const t = still ? 0 : time;
    if (firelight[scene]) {
      for (const [x,y] of firelight[scene]) flame(g,x,y,t);
    }
    if (scene === "district" || scene === "provincial") rain(g,t,scene === "provincial");
    if (scene === "district") {
      light(g,199,48,28,"#ff128a",0.14+Math.sin(t*2)*0.04);
      light(g,278,48,26,"#0dffe0",0.14+Math.cos(t*2)*0.04);
      return;
    }
    if (scene === "pit") {
      const eyes = 0.12 + hype/260 + 0.06*Math.cos(t*4);
      light(g,151,29,7,"#ff2418",eyes);
      light(g,168,29,7,"#ff2418",eyes);
    }
    if (scene === "colosseum") light(g,265,15,76,"#ffac56",0.18);
    // Rose petals fall from the galleries. More spill over the rail as Hype rises.
    if (still) return;
    const count = (scene === "colosseum" ? 28 : 0) + Math.floor(hype*0.38) + (frenzy ? 34 : 0);
    g.save();
    for (let i=0; i<count; i++) {
      const age = (t*(0.12 + i%7*0.013) + i*0.37)%1;
      const x = (i*73.43 + 20 + 13*Math.sin(age*6+i))%320;
      const y = 24 + age*(60 + (i%6)*18);
      g.fillStyle = ["#ff3277","#ffc359","#ff597b"][i%3];
      g.globalAlpha = Math.sin(Math.PI*age)*0.85;
      g.fillRect(x,y,Math.sin(i+t*4)*1.75,0.7);
    }
    g.restore();
  }

  // A scuffed double line marks the true edge of the playable ellipse.
  function boundary(g, arena, frenzy) {
    const {cx,cy,rx,ry} = arena;
    g.save();
    g.translate(cx,cy);
    g.strokeStyle = "#1f090996";
    g.lineWidth = 1.1;
    g.beginPath();
    g.ellipse(0,0,rx,ry,0,0,tau);
    g.stroke();
    g.strokeStyle = frenzy ? "#ffda4b" : "#ffde9887";
    g.lineWidth = 0.42;
    g.stroke();
    g.setLineDash([9,1,3,0.6,0.6,0.5,6,0.4]);
    g.lineWidth = 0.23;
    g.beginPath();
    g.ellipse(0,0,rx+2.4,ry+1.4,0,0,tau);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = g.strokeStyle;
    for (let i=0; i<32; i++) {
      const a = i*tau/32;
      const x = Math.cos(a)*(rx+1.2), y = Math.sin(a)*(ry+0.7);
      const s = i%4 === 0 ? 1.25 : 0.58;
      g.beginPath();
      g.moveTo(x-1.6*s,y);
      g.lineTo(x,y-s);
      g.lineTo(x+1.6*s,y);
      g.lineTo(x,y+s);
      g.fill();
    }
    g.restore();
  }

  function hazard(g, h, t) {
    if (!assets.get(h.kind)) return false;
    const spikes = h.kind === "spikes";
    const warn = spikes && h.phase%2.4 > 1.1;
    g.save();
    contact(g,h.x,h.y+2,h.r,false);
    if (warn) light(g,h.x,h.y,18,"#ff3314",h.on ? 0.95 : 0.4);
    assets.drawSprite(g,h.kind,h.x,h.y + (spikes ? 8 : 4),{
      facingRight:false,
      h:spikes && !h.on ? 14 : undefined,
      tint:warn ? "#ff3015" : null,
      tintAlpha:h.on ? 0.5 : 0.23,
    });
    if (h.kind === "brazier") flame(g,h.x,h.y-14,still ? 0 : t);
    g.restore();
    return true;
  }

  function throwTrail(g,item) {
    if (still || item.landed) return;
    g.save();
    for (let i=1; i<=9; i++) {
      const t=item.fly-i*0.014;
      if (t<0) break;
      const x=item.ox+(item.tx-item.ox)*t;
      const y=item.oy+(item.ty-item.oy)*t-112*t*(1-t);
      g.globalAlpha=0.72-i*0.075;
      g.fillStyle=i%3?"#ffbb4b":"#fffbe7";
      g.fillRect(x,y,1,1);
    }
    g.restore();
  }

  function gift(g, item, bob) {
    const color = {heal:"#bbff36",stam:"#41faff",buff:"#ff3771",gold:"#ffe456",
      rose:"#ff397a",laurel:"#ffce37",steel:"#4bfff5"}[item.kind];
    const x = item.x, y = item.y + bob;
    light(g,x,y,10,color,0.55);
    if (assets.get(item.kind) && assets.drawSprite(g,item.kind,x,y+4)) return;
    g.save();
    g.translate(x,y);
    g.fillStyle = "#190f20";
    g.fillRect(-2,-6,4,5);
    g.beginPath();
    g.arc(0,0,4,0,tau);
    g.fill();
    g.fillStyle = "#f6ac54";
    g.fillRect(-1.45,-5.6,2.9,1.3);
    g.fillStyle = color;
    g.beginPath();
    g.arc(0,0,3.4,0,tau);
    g.fill();
    g.fillStyle = "#fff";
    g.fillRect(-2,-2,1,1.4);
    g.fillRect(-1.4,-3.9,2.8,0.6);
    g.fillStyle = "#291427";
    if (item.kind === "heal") {
      g.fillRect(-1.75,-0.25,3.5,1.2);
      g.fillRect(-0.6,-1.4,1.2,3.5);
    } else {
      g.fillRect(-0.6,-1.4,1.2,3);
    }
    g.restore();
  }

  function contact(g,x,y,r,hero) {
    g.save();
    g.translate(x,y+0.7);
    g.scale(r*1.48,r*0.42);
    const fade = g.createRadialGradient(0,0,0.1,0,0,1);
    fade.addColorStop(0,"#090308ed");
    fade.addColorStop(0.58,"#090308b3");
    fade.addColorStop(1,"#09030800");
    g.fillStyle = fade;
    g.fillRect(-1,-1,2,2);
    g.restore();
    if (!hero) return;
    g.save();
    g.lineWidth = 0.55;
    g.strokeStyle = "#66fff0d6";
    g.beginPath();
    g.ellipse(x,y,r*1.03,r*0.27,0,0.15,Math.PI-0.15);
    g.stroke();
    g.restore();
  }

  const steel = {hammer:"#ff9935",dual:"#ff3383",spear:"#58fff0",gladius:"#ff448a",
    trident:"#55caff",greatsword:"#c790ff",curved:"#78ffae",fists:"#ffda56"};

  // The mesh closes on one opponent. Its bright rim marks the follow-up hit.
  function bindings(g,p,foes) {
    function mesh(x,y,r,bright) {
      g.save();
      g.translate(x,y);
      g.beginPath();
      g.ellipse(0,0,r,r*.84,0,0,tau);
      g.strokeStyle=bright ? "#bcfcff" : "#5296b8";
      g.lineWidth=bright ? .8 : .48;
      g.stroke();
      g.clip();
      g.strokeStyle="#62c4d8ab";
      g.lineWidth=.4;
      for(let i=-4;i<=4;i++) {
        for(const sign of [-1,1]) {
          g.beginPath();
          g.moveTo(i*5-r,sign*r);g.lineTo(i*5+r,-sign*r);g.stroke();
        }
      }
      g.restore();
    }
    if (p.action==="special" && p.specialKind==="net" && p.actionT<.14) {
      const t=p.actionT/.14;
      mesh(p.x+Math.cos(p.facing)*58*t,p.y-12+Math.sin(p.facing)*58*t,3+9*t,true);
    }
    for (const e of foes) {
      if (!e?.alive) continue;
      if (e.netT>0) mesh(e.x,e.y-11,e.r+4,e.snared);
      if (e.crackT>0) {
        g.save();
        g.translate(e.x,e.y-13);
        g.strokeStyle="#ffc779";g.lineWidth=1.2;
        g.beginPath();g.moveTo(2,-9);g.lineTo(-4,0);g.lineTo(2,0);g.lineTo(-3,8);g.stroke();
        g.restore();
      }
    }
  }

  function trail(g, arc, style) {
    const life = arc.life/arc.max;
    const sweep = arc.arc;
    const r = arc.range*(0.94 - 0.19*life);
    const color = steel[style] || steel.gladius;
    g.save();
    g.translate(arc.x, arc.y-9);
    g.rotate(arc.facing);
    if (arc.reverse) g.scale(1,-1);
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = Math.sqrt(life)*0.76;
    if (style === "fists") {
      g.strokeStyle=color;
      g.lineWidth=1.5;
      g.beginPath();
      g.arc(r*.9,0,2+(1-life)*6,0,tau);
      g.stroke();
    } else if ((style === "spear" && !(sweep>1)) || style === "trident") {
      for (const y of style==="trident" ? [-2.5,0,2.5] : [0]) {
        g.fillStyle = y === 0 ? "#fff" : color;
        g.beginPath();
        g.moveTo(6,y);
        g.lineTo(r-5,y-0.65);
        g.lineTo(r + (y === 0 ? 3 : 0),y);
        g.lineTo(r-5,y+0.65);
        g.fill();
      }
    } else {
      // At contact, the edge is already through the center of the arc.
      const head = sweep*(0.5-0.5*life**3);
      const tail = sweep*(-0.5+0.95*(1-life)**2);
      const stroke = (radius,thickness,ink) => {
        g.fillStyle = ink;
        g.beginPath();
        g.arc(0,0,radius,tail,head);
        for (let i=16; i>=0; i--) {
          const a = tail + (head-tail)*i/16;
          const inner = radius - thickness*Math.sin(i*Math.PI/16);
          g.lineTo(inner*Math.cos(a),inner*Math.sin(a));
        }
        g.fill();
      };
      stroke(r,style === "hammer" || style === "greatsword" ? 6 : 4,color+"65");
      stroke(r,1.7,color);
      stroke(r,0.64,"#fff8dc");
      stroke(r+1.15,0.25,color);
      light(g,r*Math.cos(head),r*Math.sin(head),5,color,0.85*life);
    }
    g.restore();
  }

  // A small strip over the painted terraces. One composite per render, even
  // on a high refresh monitor. Leave the sand and combat silhouettes clear.
  let terrace, lastAudience, lastFrame, lastVote;
  function spectators(g,people,s,time,hype,vote,color) {
    const frame=still ? 0 : Math.floor(time*14);
    if (!terrace) {
      const canvas=document.createElement("canvas");
      canvas.width=960;
      canvas.height=99;
      terrace=canvas.getContext("2d");
    }
    const sound=s.current?.sound;
    const loud=sound==="roar" || sound==="chant";
    const key=vote+":"+s.serial+":"+!!sound+":"+still;
    if (s!==lastAudience || frame!==lastFrame || key!==lastVote) {
      lastAudience=s;
      lastFrame=frame;
      lastVote=key;
      const c=terrace, t=frame/14;
      c.clearRect(0,0,960,99);
      const calling=vote!=null;
      const heat=loud ? .92 : sound==="boo" ? .23 : s.tense ? .08 : hype*.005+.035;
      const beat=still ? 1 : Math.cos((sound==="chant" ? s.time-s.lastAt : t)*tau/.48);
      for (let i=0;i<people.length;i++) {
        const p=people[i], x=Math.round(p.x*3);
        const y=92-p.tier*6-(p.h%3);
        const ink=calling ? (x<vote*9.6 ? "#ff5067":"#60ffdb") : color;
        const wave=calling ? (x<480 ? beat : -beat) : sound==="chant" ? beat :
          Math.sin(p.ph+t*(3+p.tint*.24)-p.x*.06);
        const up=calling || (heat>.12 && wave>1.1-heat*1.7);
        // Brief rhythmic flashes of torchlit faces and raised forearms among
        // the dark silhouettes. The back rows lean in at match point.
        if (!up && wave<.8 && !p.banner) continue;
        const lift=up ? 4+Math.round(3*wave) : s.tense ? 3 : 0;
        const top=y-lift-4;
        c.fillStyle="#1b0d13";
        c.fillRect(x-3,top-4,6,y-top+4);
        c.fillStyle=p.odd ? "#cc8353":"#90533b";
        c.fillRect(x-2,top-3,3,4);
        c.fillStyle=ink;
        c.fillRect(x-2,top-4,2,1);
        if (up) {
          const side=p.odd ? 1:-1;
          c.fillStyle="#38181b";
          c.fillRect(x+side*4-1,top-8,3,11);
          c.fillStyle="#cb7752";
          c.fillRect(x+side*4,top-9,2,8);
          c.fillStyle=ink;
          c.fillRect(x+side*4-1,top-10,4,3);
          c.fillRect(x-4,top+2,4,2);
        }
        if (!p.banner || p.tier!==1 || (!calling && !loud && s.house==="pit")) continue;
        // Gold-tipped, forked vexilla. The two sides fly the actual vote.
        const flag=top-24, dir=x<480?1:-1;
        c.fillStyle="#d3964e";
        c.fillRect(x,flag-3,2,27);
        c.fillStyle="#ffe7aa";
        c.fillRect(x-1,flag-5,4,4);
        for (let j=0;j<18;j++) {
          const dy=Math.round(Math.sin(j*.3-t*6+p.ph)*j*.14);
          const height=12-Math.max(0,j-11);
          c.fillStyle=ink;
          c.fillRect(x+dir*j,flag+dy,1,height);
          c.fillStyle="#500e24";
          c.fillRect(x+dir*j,flag+dy+2,1,height-4);
          if (j===6 || j===7) {
            c.fillStyle="#ffda75";
            c.fillRect(x+dir*j,flag+dy+4,1,4);
          }
        }
      }
    }
    g.drawImage(terrace.canvas,0,0,320,33);
  }

  // Two waves of confetti travel down the stands in response to a chant.
  // Work from chant time so this never consumes a combat random number.
  function ovation(g,chant,color) {
    if (still || chant<=0) return;
    const elapsed = 1.65-chant;
    g.save();
    for (let i=0;i<8;i++) {
      const x=14+i*42, y=39+Math.abs(i-3.5)*4;
      const t=elapsed-0.12*Math.abs(i-3.5);
      if (t<0 || t>=1.2) continue;
      light(g,x,y,18,color,0.46*(1-t/1.2));
      for (let n=0;n<12;n++) {
        const age=t-(n%5)*0.08;
        if (age<=0 || age>0.88) continue;
        const a=n*7.28+i*1.6;
        g.globalAlpha=Math.min(1,(0.88-age)*3);
        g.fillStyle=n%4===0?"#ffde88":n%4===1?"#fff6e7":color;
        g.fillRect(x+Math.cos(a)*age*33,y-(42+17*Math.sin(a))*age+61*age*age,
          Math.cos(age*9+a)*1.7,0.95);
      }
    }
    g.restore();
  }

  function salute(g,p) {
    const progress = Math.min(1,p.actionT/0.65);
    g.save();
    g.translate(p.x,p.y+1);
    g.scale(1,0.38);
    g.beginPath();
    g.arc(0,0,13,-tau/4,tau*(progress-0.25));
    g.strokeStyle="#120515";
    g.lineWidth=2.2;
    g.stroke();
    g.lineWidth=1.15;
    g.strokeStyle="#ffe96f";
    g.stroke();
    g.restore();
  }

  // The final impact has a different silhouette for each weapon family.
  function finish(g,target,style,angle,age) {
    if (still || age>=0.5) return;
    const life=1-2*age;
    const reach=1-life**3;
    const color=steel[style] || steel.gladius;
    const line=(x,y,rotation,length,width)=>{
      g.save();
      g.translate(x,y);
      g.rotate(rotation);
      for (const size of [1,0.3]) {
        g.fillStyle=size===1 ? color : "#fffada";
        g.beginPath();
        g.moveTo(-length*0.55,0);
        g.lineTo(0,-width*size);
        g.lineTo(length,0);
        g.lineTo(length*0.25,width*size);
        g.fill();
      }
      g.restore();
    };
    g.save();
    g.translate(target.x,target.y-9);
    g.globalCompositeOperation="lighter";
    light(g,0,0,31,color,life*0.78);
    g.globalAlpha=life;
    if (style==="hammer" || style==="fists") {
      g.translate(0,9);
      g.scale(1,0.53);
      g.strokeStyle=color;
      g.lineWidth=2*life;
      g.beginPath();
      g.arc(0,0,38*reach,0,tau);
      g.stroke();
      for (let i=0;i<11;i++) {
        g.rotate(tau/11);
        line(21*reach,0,0,reach*(14+i%4*4),1.2);
      }
    } else {
      g.rotate(angle);
      if (style==="spear" || style==="trident") {
        for(const y of [-5,0,5]) line(0,y,0,reach*(y?35:45),1.3);
      } else if (style==="dual") {
        line(0,0,0.7,reach*38,2.2);
        line(0,0,-0.7,reach*38,2.2);
      } else {
        g.translate(-25,0);
        g.fillStyle=color;
        g.beginPath();
        g.arc(0,0,25+6*reach,-1.25,1.25);
        g.quadraticCurveTo(38,0,7,-29);
        g.fill();
        line(28,0,1.4,reach*40,1.9);
      }
    }
    g.restore();
  }

  function guard(g,p,frenzy) {
    const bash = p.action === "special" && p.specialKind === "bash";
    const strike = p.action === "special" && p.specialKind === "lunge";
    if (strike) {
      trail(g,{x:p.x,y:p.y,facing:p.facing,range:43,life:1-p.actionT/0.28,max:1},"spear");
      return;
    }
    if (p.action !== "block" && !bash) return;
    const color = frenzy || bash ? "#ffcf51" : "#52fff5";
    const strength = bash ? Math.max(0, 1-p.actionT/0.32) : 1;
    g.save();
    g.translate(p.x,p.y-11);
    g.rotate(p.facing);
    g.globalAlpha = strength;
    const reach = bash ? 14 + 23*(1-strength) : 15;
    const shield = g.createRadialGradient(0,0,reach-7,0,0,reach);
    shield.addColorStop(0,color+"00");
    shield.addColorStop(1,color+"82");
    g.fillStyle = shield;
    g.beginPath();
    g.arc(0,0,reach,-1.12,1.12);
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = 0.6;
    g.stroke();
    g.beginPath();
    g.arc(0,0,reach+1.5,-0.8,0.8);
    g.stroke();
    g.translate(reach,0);
    g.rotate(Math.PI/4);
    g.fillStyle = "#08222c";
    g.fillRect(-2,-2,4,4);
    g.strokeRect(-2,-2,4,4);
    g.fillStyle = "#fff";
    g.fillRect(-0.85,-0.85,1.7,1.7);
    g.restore();
  }

  window.GS_FX = { setReducedMotion(value) { still=!!value; }, spectators, bindings, background, atmosphere, boundary, hazard, gift, throwTrail, contact, trail, guard, ovation, salute, finish };
})();
