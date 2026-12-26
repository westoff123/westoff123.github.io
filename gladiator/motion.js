/* Desktop fight animation. Only the simulation moves colliders, resolves
   damage and spends stamina. These tracks read it in world coordinates. */
(function () {
  "use strict";
  const art = window.GS_ASSETS;
  if (!art?.desktop) return;
  let still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = n => Math.max(0,Math.min(1,n));
  const ease = n => { const x=clamp(n); return x*x*(3-2*x); };
  const pulse = n => n<=0 || n>=1 ? 0 : Math.sin(Math.PI*n);
  // Resolve the same support foot at exact stride boundaries across frame rates.
  const phaseOf = pace => pace+1e-8-Math.floor(pace+1e-8);
  // Story fighters share a rig through their career sprite. A fighter with a
  // dedicated set (such as Vesper) takes precedence over that fallback.
  const bodyFor = e => e.spriteOverride || (art.DRAW[e.kind+"Load"] ? e.kind : e.sprite || e.kind);
  const beast = e => bodyFor(e)==="hound" || bodyFor(e)==="lion";
  // The fighter backed by player AI in Felix's Pit still wears the booked kit.
  const pitPose = {0:"",2:"Load",3:"Strike",Step0:"Run",Step1:"Pass",Step2:"Run",Step3:"Pass",
    Dip:"Pass",Dash:"Run",Drive:"Strike",Guard:"",Low:"Pass",High:"Load",Salute:"Load",Hurt:"Hurt"};
  const stepFrames = ["Step0","Step1","Step2","Step3"];
  const ghostLife = 0.14;
  let actors = new WeakMap();
  let prints = [], ghosts = [], hits = [];
  let clock = 0;

  function reset() {
    actors = new WeakMap();
    prints = [];
    ghosts = [];
    hits = [];
    clock = 0;
  }

  function track(e) {
    let s=actors.get(e);
    if (!s) {
      s={x:e.x,y:e.y,right:Math.cos(e.facing)>=0,pace:0,walking:false,
        impact:Infinity,guard:Infinity,parry:false,
        strike:Infinity,active:false,fall:null,release:0,lastGhost:-1};
      actors.set(e,s);
    }
    return s;
  }

  // Mark actual contact. A blocked hit moves the guard, an unarmored hit
  // moves the body. Heavy armor can absorb a hit without abandoning a tell.
  function impact(source,target,kind,power=1) {
    const s=track(target);
    const dx=target.x-source.x, dy=target.y-source.y;
    const gap=Math.hypot(dx,dy)||1;
    const block=kind==="guard" || kind==="parry";
    s.impact=0;
    s.nx=dx/gap;
    s.ny=dy/gap;
    s.force=power;
    if (block) {
      s.guard=0;
      s.parry=kind==="parry";
    }
    if (!still) {
      const plane = block ? Math.min(gap*0.55,14) : Math.min(gap*0.45,target.r*0.83);
      hits.push({x:target.x-plane*s.nx,y:target.y-plane*s.ny-(beast(target)?8:13),
        angle:Math.atan2(dy,dx),age:0,kind,power});
    }
  }

  function attack(p) {
    const s=track(p);
    s.active=false;
    s.riposte=p.counterT>0;
    s.reverse=!s.riposte && p.attackProf.id!=="spear" && p.swings.length>1 && !s.reverse;
  }

  function strike(e) {
    const s=track(e);
    s.active=true;
    s.strike=0;
    return s.reverse;
  }

  function drop(e,source) {
    const s=track(e);
    const dx=e.x-source.x,dy=e.y-source.y;
    const len=Math.hypot(dx,dy)||1;
    // The distance is visual only, so a body never shoves a surviving fighter.
    const distance=e.action==="dead" ? 3 : Math.min(12,5+Math.hypot(e.vx,e.vy)*0.04);
    s.fall={age:0,dx:dx/len*distance,dy:dy/len*distance,latched:false};
    if (Math.abs(dx)>2) s.right=dx<0;
  }

  function scuff(x,y,nx,ny,weight) {
    if (!still) prints.push({x,y,nx,ny,weight,age:0});
  }

  function tickActor(e,dt,hero,settling) {
    const s=track(e);
    const dx=e.x-s.x,dy=e.y-s.y;
    s.x=e.x; s.y=e.y;
    s.impact+=dt;
    s.strike+=dt;
    s.guard+=dt;
    if (s.fall) {
      const f=s.fall;
      f.age+=dt;
      if (f.age>=0.32 && !f.latched) {
        f.latched=true;
        scuff(e.x+f.dx,e.y+f.dy,0,0,2.1);
      }
      return;
    }
    if (settling) {
      s.release+=dt;
      s.walking=false;
      return;
    }
    const dir=Math.cos(e.facing);
    // Keep the previous facing for near-vertical aim. Tiny mouse movements
    // through the center line shouldn't mirror the fighter back and forth.
    if (Math.abs(dir)>0.11) s.right=dir>0;
    else if (!hero && Math.abs(dir)<0.001 && !s.walking) s.right=false;
    const dist=Math.hypot(dx,dy);
    const retreat=e.pattern?.phases[e.phase]?.retreat;
    const walk=hero ? e.moving && e.action==="none" : (!e.pattern || retreat) && e.hitstun<=0 && s.impact>0.16;
    if (hero && e.action==="dodge") {
      if (!still && clock-s.lastGhost>=0.045 && dist>0.01) {
        s.lastGhost=clock;
        ghosts.push({x:e.x,y:e.y,right:s.right,pose:dash(e.actionT),override:e.spriteOverride,age:0});
      }
      s.dashing=true;
    } else if (s.dashing) {
      s.dashing=false;
      scuff(e.x,e.y,Math.cos(e.dodgeDir),Math.sin(e.dodgeDir),1.45);
    }
    if (dt<=0) return;
    if (!walk || dist<0.05 || dist>12) {
      s.walking=false;
      return;
    }

    // A foot changes support after a distance, not a number of frames.
    // Backpedaling reverses the gait without turning away from the target.
    const backward=dx*Math.cos(e.facing)+dy*Math.sin(e.facing)<-0.1;
    const stride=hero || e.echo ? 31 : beast(e) ? 25 : 20;
    const previous=s.pace;
    s.pace+=(backward ? -dist : dist)/stride;
    s.walking=true;
    s.dx=dx/dist;
    s.dy=dy/dist;
    if (Math.floor((previous+1e-8)*2)!==Math.floor((s.pace+1e-8)*2)) {
      scuff(e.x-s.dx*4,e.y-s.dy*4,s.dx,s.dy,beast(e)?0.65:0.9);
    }
  }

  function age(list,dt,limit) {
    for (let i=list.length-1;i>=0;i--) {
      list[i].age+=dt;
      if (list[i].age>=limit) list.splice(i,1);
    }
  }

  function tick(dt,mode,player,enemy,partner,corpses) {
    const settling=mode==="judging" || mode==="victory";
    if (!settling && mode!=="fight" && mode!=="intro" && mode!=="hub") return;
    clock+=dt;
    age(prints,dt,0.33);
    age(hits,dt,0.19);
    age(ghosts,dt,ghostLife);
    tickActor(player,dt,true,settling);
    if (mode==="hub") return;
    if (enemy) tickActor(enemy,dt,false,settling);
    if (partner) tickActor(partner,dt,false,settling);
    for (const body of corpses) tickActor(body,dt,false,settling);
  }

  function dash(t) {
    return t<0.04 ? "Dip" : t<0.19 ? "Dash" : t<0.245 ? "Drive" : "Dip";
  }

  function gait(s,armed,animal,out) {
    const cycle=phaseOf(s.pace);
    const phase=cycle*2%1;
    if (armed) out.pose=stepFrames[Math.floor(cycle*4)];
    else if (animal) out.pose=phase<0.53?"Run":"Pass";
    else out.pose=phase<0.43?"Run":phase<0.81?"Pass":"";
    if (still) return;
    // Small counter-motion while a boot is loaded. The cast shadow stays
    // under the supporting foot when both feet leave the ground.
    const plant=phase<0.5 ? 1.2-4.8*phase : 4.8*phase-3.6;
    out.dx+=s.dx*plant;
    out.dy+=s.dy*plant;
    out.lift=animal ? 2.3*pulse(phase) : 0.8*pulse(phase);
  }

  function sword(e,s,out) {
    const ap=e.attackProf;
    const t=e.actionT;
    const prep=clamp(t/ap.hitStart);
    const recovery=clamp((t-ap.hitStart)/(ap.total-ap.hitStart));
    const hammer=ap.id==="hammer" || ap.id==="greatsword", spear=ap.id==="spear" || ap.id==="trident";
    if (!s.active) {
      out.pose=s.riposte?"Guard":s.reverse?"Low":prep<0.7?"2":"High";
      out.reach=-(s.riposte?0.7:hammer?2.6:1.4)*ease(prep);
      return;
    }
    const follow=s.reverse ? "High" : "Low";
    out.pose=recovery<0.34 ? "3" : recovery<0.68 ? (spear?"Drive":follow) :
      recovery<0.9 ? (spear?"0":"Guard") : "0";
    const drive=s.riposte?4:hammer?3.3:spear?4.2:2.7;
    out.reach=drive*(1-ease((recovery-0.23)/0.72));
  }

  function special(e,out) {
    const t=e.actionT;
    switch (e.specialKind) {
      case "bash":
        out.pose=t<0.08?"Guard":t<0.215?"Drive":t<0.28?"Dip":"Guard";
        out.reach=4.2*ease(t/0.08)*(1-ease((t-0.135)/0.16));
        break;
      case "lunge":
        out.pose=t<0.06?"Drive":t<0.22?"3":"Drive";
        out.reach=3*pulse(t/0.28);
        break;
      case "flurry":
        // Strike frames correspond to the three actual damage beats.
        out.pose=e.flurryHit===0?"2":e.flurryHit===1?(t<0.094?"3":"Low"):
          e.flurryHit===2?(t<0.17?"High":"Drive"):t<0.25?"3":t<0.31?"Low":"Guard";
        out.reach=1.2+2.3*pulse(t/0.32);
        break;
      case "net":
        out.pose=t<.08?"High":t<.25?"Drive":"Guard";
        out.reach=5*pulse(t/.38);
        break;
      case "circle":
        out.pose=t<.14?"Low":t<.26?"High":t<.46?"3":t<.58?"Drive":"Low";
        out.reach=t<.26?-3*pulse(t/.26):4*pulse((t-.26)/.46);
        break;
      case "pass":
        out.pose=t<.06?"Dip":t<.19?"3":t<.25?"Dash":"Guard";
        out.reach=4*pulse(t/.34);
        break;
      case "uppercut":
        out.pose=t<.1?"Dip":t<.21?"High":"Guard";
        out.lift=still?0:4*pulse((t-.06)/.23);
        out.reach=3*pulse(t/.32);
        break;
      case "break":
      case "cleave":
        out.pose=t<0.09?"2":t<0.16?"High":t<0.23?"3":t<0.395?"Low":"Drive";
        out.reach=t<0.16 ? -2.2*pulse(t/0.16) : 4*(1-ease((t-0.25)/0.23));
        break;
    }
  }

  function fighter(e,s,out) {
    switch(e.action) {
      case "attack": sword(e,s,out); break;
      case "special": special(e,out); break;
      case "dodge":
        out.pose=dash(e.actionT);
        out.lift=still ? 0 : 2.7*pulse(e.actionT/0.245);
        break;
      case "salute":
        out.pose=e.actionT<0.09?"2":e.actionT<0.54?"Salute":"High";
        break;
      case "block":
        out.pose=s.guard<0.11 && s.parry?"Drive":"Guard";
        out.reach=s.guard<0.16?(s.parry?2:-1.5)*pulse(s.guard/0.16):0;
        break;
      case "hurt":
        out.pose=s.guard<0.13 ? "Guard" : e.actionT<0.15 ? "Hurt" : "Dip";
        break;
      default:
        if (s.walking) gait(s,true,false,out);
    }
  }

  function opponent(e,ph,s,out) {
    const echo=!!e.echo, animal=beast(e);
    const cock=echo?"2":"Load", extend=echo?"3":"Strike";
    if (e.hitstun>0 || ph?.tag==="stagger") {
      out.pose="Hurt";
      out.reach=-1.6;
      return;
    }
    if (!ph) {
      if (s.walking) gait(s,echo,animal,out);
      return;
    }
    const u=clamp(e.phaseT/ph.t);
    switch(ph.tag) {
      case "guard": case "brace":
        out.pose=echo?"Guard":"";
        out.rim=ph.telegraph?.color;
        out.reach=ph.tag==="brace" ? 1.2 : -1.2;
        break;
      case "pose":
        out.pose=cock;
        out.rim=ph.telegraph?.color;
        out.reach=-2*pulse(u);
        break;
      case "windup":
        if (ph.guardRaise) {
          out.pose=echo?"Guard":u<0.55?"Pass":"";
          out.reach=-1.2*ease(u);
          break;
        }
        if (ph.mirrorWindup) out.rim=ph.telegraph?.color;
        if (u>0.13 || ph.t<0.28) out.pose=cock;
        out.reach=-2.25*ease(u/0.75)+1.2*ease((u-0.85)/0.15);
        break;
      case "strike":
        out.pose=ph.hit?.sandBlind ? "Run" : extend;
        out.reach=2.8+1.1*pulse(u);
        out.lift=animal && !still ? 6.5*pulse(u) : 0;
        break;
      case "spin":
        out.pose=Math.abs(Math.cos(e.facing))<0.45?cock:extend;
        out.reach=2;
        break;
      case "roar":
        out.pose=cock;
        break;
      case "recover": case "gap":
        if (ph.retreat) {
          if (s.walking) gait(s,echo,animal,out);
          break;
        }
        if (ph.bait || (ph.tag==="gap" && e.pattern?.measuredFeint)) {
          out.pose=u<0.35?"Pass":"";
          out.reach=2.2*pulse(u*2)-1.4*ease(u);
          break;
        }
        if (s.strike<0.23 && u<0.42) {
          out.pose=echo?"Low":animal?"Load":"Strike";
          out.reach=2.8*(1-ease(u/0.42));
        }
        break;
    }
  }

  // A defeated fighter first absorbs the hit, loses their footing, then
  // settles. The landing and winner's follow-through continue under the vote.
  function fall(e,s,out,style) {
    const f=s.fall, t=still ? 1 : f.age;
    const slide=ease(t/0.43);
    out.dx=f.dx*slide;
    out.dy=f.dy*slide;
    if (t<0.115) {
      out.pose="Hurt";
      out.lift=1.1*pulse(t/0.23);
    } else {
      const body=e.spriteOverride || (style ? style==="gladius"?"shield":"hero" : bodyFor(e));
      out.key=body+(t<0.32?"Fall":"Down");
      out.lift=t<0.32 ? 4*(1-clamp((t-0.115)/0.205)**2) : 0.95*pulse((t-0.32)/0.105);
      out.prone=true;
    }
  }

  function pose(e,hero,style,ph) {
    const s=track(e);
    const out={pose:style?"0":"",right:s.right,reach:0,dx:0,dy:0,lift:0};
    if (s.fall) fall(e,s,out,style);
    else if (s.release>0.06) {
      if (s.release<0.18) {
        out.pose=style ? (style==="spear"?"Drive":"Low") : "Strike";
        out.reach=2*(1-ease(s.release/0.18));
      } else if (style && s.release<0.31) out.pose="Guard";
    } else if (hero) fighter(e,s,out);
    else opponent(e,ph,s,out);
    if (s.release===0 && s.impact<0.17 && !s.fall && !still) {
      const kick=1.8*s.force*(1-ease(s.impact/0.17));
      out.dx+=s.nx*kick;
      out.dy+=s.ny*kick;
    }
    if (still) out.reach=0;
    out.dx+=out.reach*Math.cos(e.facing);
    out.dy+=out.reach*Math.sin(e.facing);
    out.key=out.key || (e.spriteOverride ? e.spriteOverride+pitPose[out.pose] : (style || bodyFor(e))+out.pose);
    return out;
  }

  function ground(g,style) {
    if (!prints.length && !ghosts.length) return;
    g.save();
    for (const p of prints) {
      const t=p.age/0.33;
      g.globalAlpha=0.63*(1-t);
      for(let i=0;i<7;i++) {
        const a=i*2.4, r=(1+t*6)*p.weight;
        g.fillStyle=i%2?"#e6c6a2":"#a98364";
        g.fillRect(p.x+Math.cos(a)*r-p.nx*t*6,p.y+Math.sin(a)*r*0.35-p.ny*t*6-3*pulse(t),1.1,0.68);
      }
    }
    g.restore();
    for(const a of ghosts) {
      const key=a.override ? a.override+pitPose[a.pose] : style+a.pose;
      art.drawSprite(g,key,a.x,a.y,{facingRight:a.right,
        tint:"#c63c77",tintAlpha:0.54,alpha:0.25*(1-a.age/ghostLife)});
    }
  }

  function sparks(g) {
    if (!hits.length) return;
    g.save();
    g.globalCompositeOperation="lighter";
    for(const hit of hits) {
      const t=hit.age/0.19;
      const parry=hit.kind==="parry";
      const count=parry?17:8;
      const color=parry?"#74fffa":hit.kind==="hit"?"#ff7046":"#ffcd5e";
      g.globalAlpha=(1-t)**1.5;
      for(let i=0;i<count;i++) {
        const a=hit.angle+(i-3.5)*0.41+(parry?Math.PI:0);
        const speed=(12+(i*11)%9)*hit.power;
        const r=0.7+speed*t;
        const tail=r-(2+speed*0.25)*(1-t);
        g.strokeStyle=i%3 ? color:"#fff6c9";
        g.lineWidth=i%2 ? 0.42:0.23;
        g.beginPath();
        g.moveTo(hit.x+Math.cos(a)*tail,hit.y+Math.sin(a)*tail+6*t*t);
        g.lineTo(hit.x+Math.cos(a)*r,hit.y+Math.sin(a)*r+6*t*t);
        g.stroke();
      }
    }
    g.restore();
  }

  window.GS_MOTION={ setReducedMotion(value) { still=!!value; },reset,tick,pose,ground,sparks,attack,strike,impact,drop,bodyFor};
})();
