import {rinkView} from "./rink-view.mjs";

const mid=320,contact=219,goal=275,half=36;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const slapSpeed=300;
const pace=(turn,vx=0)=>Math.min(740,460+turn*40)*(Math.abs(vx)>=slapSpeed?1.16:1);
const team=["#ff5368","#3bdbe8"];

// Each shot has one pair of targets. Choose them in the shooter's frame
// so both phones see the same effect, including after reloading a room.
const powers=["rocket","hook","freeze"];
export function gates(seed,turn,defender) {
  const n=(seed+turn-1)%3;
  const left=defender===0?92:268;
  return [{x:left,kind:powers[n]},{x:360-left,kind:powers[(n+1)%3]}];
}

// Advance through any side-board contact. A hook bends over the second
// half of the ice. Reflect its acceleration with the puck on a bank.
function glide(b,dt) {
  b.x+=dt*(b.vx+.5*b.ax*dt);
  b.vx+=b.ax*dt;
  b.y+=b.vy*dt;
  if (b.x<18 || b.x>342) {
    b.x=(b.x<18?36:684)-b.x;
    b.vx=-b.vx;
    b.ax=-b.ax;
    return true;
  }
  return false;
}

// Hitting the edge of the blade aims a bank shot. A quick lateral sweep
// carries some of the stick's momentum into the shot.
function steer(b,x,stick) {
  const offset=(b.x-x)/(stick.half+7);
  if (Math.abs(offset)>1) return null;
  const vx=offset*345+stick.swing*.19+b.vx*.12;
  return (vx<0?-1:1)*clamp(Math.abs(vx),34,400);
}

export function createPuck({point,sound=()=>{},random=Math.random,reduced=false,me,pass,seed}) {
  const online=!!pass;
  const colors=online?[team[1-me],team[me]]:team;
  const sticks=colors.map(color=>({color,x:180,target:180,key:0,dx:0,swing:0,flash:0,half}));
  const view=rinkView(colors,reduced);
  let ball,targets,done=false,waiting=0;
  const limit=x=>clamp(x,half+6,354-half);

  function launch(turn,defender,x,vx) {
    const dir=defender?1:-1;
    // A save comes back from the exact contact point. A return farther
    // along the trajectory took a detour off the end boards.
    const bank=ball?.phase==="away" && turn===ball.turn+1 && Math.abs(ball.x-x)>.01;
    sticks[0].half=sticks[1].half=half;
    ball={turn,defender,dir,x:clamp(x,18,342),vx:clamp(vx,-400,400),ax:0,
      y:mid-dir*(turn?contact:0),vy:dir*(turn?pace(turn,vx):350+seed%73),
      slap:turn>0 && Math.abs(vx)>=slapSpeed,
      phase:turn?"attack":"defend",power:null};
    if (!turn && vx && seed%5===2) {
      // Mix in a banked face-off. Keep it reachable on the original
      // side of the rink and give the defender time to read the bounce.
      const offset=62+seed%33;
      ball.vy=dir*320;
      ball.vx=Math.sign(vx)*(324-offset)*320/contact;
    }
    targets=gates(seed,turn||1,turn?defender:1-defender);
    waiting=0;
    // Show the rival's confirmed contact. Never guess their live finger
    // position or let a stale paddle on this phone block a real goal.
    if (bank) {
      view.hit({x:ball.x,y:mid-goal},"#ffca35");
      sound("board");
    } else if (online && defender===1 && turn>0) {
      sticks[0].x=sticks[0].target=limit(ball.x);
      strike(0);
    }
  }

  if (!online) {
    seed=Math.floor(random()*0x100000000);
    launch(0,random()<.5?0:1,180,random()<.5?-130:130);
  } else seed??=0;

  function strike(i) {
    sticks[i].flash=1;
    sound("stick");
    view.hit(ball,sticks[i].color);
  }

  function sendBack(vx) {
    const {turn,defender,x}=ball;
    launch(turn+1,1-defender,x,vx);
    pass?.(x,vx);
  }

  function crossCenter() {
    const gate=targets.find(g=>Math.abs(g.x-ball.x)<=34);
    if (gate) {
      ball.power=gate.kind;
      if (gate.kind==="rocket") {
        ball.vy*=1.55;
        ball.vx*=1.55;
      } else if (gate.kind==="hook") {
        const flight=contact/ball.vy;
        ball.ax=(gate.x<180?1:-1)*2*100/(flight*flight);
      } else sticks[ball.defender].half=22;
      view.activate(ball);
      sound(gate.kind);
    }
    ball.phase="defend";
    targets=gates(seed,ball.turn+1,1-ball.defender);
  }

  function resolveLine(rest,dt) {
    const {defender,dir,phase}=ball;
    if (phase==="attack") return crossCenter();
    if (phase==="rebound") return sendBack(ball.vx);
    if (phase==="defend") {
      if (online && defender===0) {
        ball.phase="away";
        return;
      }
      const p=sticks[defender];
      const vx=steer(ball,p.x-p.dx*rest/dt,p);
      if (vx===null) {
        ball.phase="past";
        return;
      }
      strike(defender);
      return sendBack(vx);
    }

    // Only shots between the posts count. The angled boards outside the
    // net kick the puck back toward the opposite crease.
    if (Math.abs(ball.x-180)<=104) {
      done=true;
      point(1-defender,ball.power?ball.power+" goal":ball.turn?ball.turn+" return"+(ball.turn===1?"":"s"):"Clean face-off");
    } else {
      view.hit(ball,"#ffca35");
      sound("board");
      ball.phase="rebound";
      ball.ax=0;
      ball.power=null;
      ball.vy=-dir*pace(ball.turn+1);
      // Vary the kick so a parked blade can't trap the puck in a loop.
      const target=83+(seed+ball.turn*17)%42;
      const corner=ball.x<180?target:360-target;
      ball.vx=(corner-ball.x)*Math.abs(ball.vy)/(2*goal);
      sticks[defender].half=half;
    }
  }

  function tick(dt) {
    if (done || !ball || !(dt>0)) return;
    view.tick(dt,ball);
    for (const p of sticks) {
      if (p.key) p.target=limit(p.x+p.key*600*dt);
      p.dx=clamp(p.target-p.x,-1050*dt,1050*dt);
      p.x+=p.dx;
      p.swing+=(p.dx/dt-p.swing)*(1-Math.exp(-dt*22));
      if(Math.abs(p.swing)<1) p.swing=0;
      p.flash=Math.max(0,p.flash-4*dt);
    }
    // Split at the center line, blade and goal, so even the fastest
    // powered shot gets exactly one collision test per crossing.
    let rest=dt;
    while (rest>0 && !done) {
      if (ball.phase==="away") { waiting+=rest; break; }
      const line=ball.phase==="attack"?0:ball.phase==="past"?goal:contact;
      const t=Math.max(0,(mid+ball.dir*line-ball.y)/ball.vy);
      const step=Math.min(t,rest);
      if (glide(ball,step)) {
        sound("bounce");
        view.hit(ball,"#65baff");
      }
      rest-=step;
      if (step===t) resolveLine(rest,dt);
    }
  }

  // Preview the outgoing angle only while the player is lined up for
  // a save. The guide never moves the blade or changes the shot.
  function aimGuide() {
    if (ball.phase!=="defend" || (online && !ball.defender)) return;
    const b={...ball},stick=sticks[b.defender];
    glide(b,(mid+b.dir*contact-b.y)/b.vy);
    const vx=steer(b,stick.x,stick);
    if (vx===null) return;
    b.vx=vx;b.ax=0;b.vy=-b.dir*pace(b.turn+1,vx);
    return b;
  }

  function draw(ctx) {
    if(ball) view.draw(ctx,ball,targets,sticks,online,waiting,aimGuide(),glide);
  }
  function aim(i,x) { sticks[i].target=limit(x); }
  return {tick,draw,launch,down:aim,move:aim,up(){},key(i,dir){sticks[i].key=dir;}};
}
