import {games} from "./games.mjs";

export const $=selector=>document.querySelector(selector);
export const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
export const title=id=>id==="cup"?"Shuffle Cup":games[id].name;
export function read(key) {
  try {return JSON.parse(sessionStorage.getItem("rivals:"+key));} catch {return null;}
}
export function save(key,data) {
  try {
    if(data===null) sessionStorage.removeItem("rivals:"+key);
    else sessionStorage.setItem("rivals:"+key,JSON.stringify(data));
  } catch { /* Still playable if storage is disabled. */ }
}
export function record(winner) {
  const wins=winner===-1?[0,0]:read("record") || [0,0];
  if(winner>=0) wins[winner]++;
  save("record",wins);
  $("#record").hidden=!wins.some(Boolean);
  $("#coral").textContent="Coral "+wins[0];
  $("#cyan").textContent="Cyan "+wins[1];
}

let audio;
let enabled=read("sound")!==false;
export function unlock() {
  if(!enabled || !window.AudioContext) return;
  try {
    audio??=new AudioContext();
    if(audio.state==="suspended") audio.resume().catch(()=>{});
  } catch { /* Sound is optional. */ }
}
export function sound(name) {
  if(!enabled || !audio || document.hidden) return;
  const hz={go:920,hit:620,miss:145,jump:310,bounce:280,win:760}[name] || 410;
  const start=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
  osc.type="triangle";
  osc.frequency.setValueAtTime(hz,start);
  osc.frequency.exponentialRampToValueAtTime(hz*(name==="jump"||name==="win"?2:.6),start+.1);
  gain.gain.setValueAtTime(.085,start);
  gain.gain.exponentialRampToValueAtTime(.001,start+.13);
  osc.connect(gain).connect(audio.destination);
  osc.start();osc.stop(start+.14);
}
export function updateSound(toggle=false) {
  if(toggle){enabled=!enabled;save("sound",enabled);unlock();sound("hit");}
  for(const button of [$("#sound"),$("#volume")]) {
    button.setAttribute("aria-pressed",String(enabled));
    button.querySelector("use").setAttribute("href",enabled?"#audio":"#mute");
  }
  const option=$("#sound-toggle");
  if(option) option.textContent=enabled?"Sound on":"Sound off";
}
export function surface(canvas,height) {
  const ratio=Math.min(devicePixelRatio||1,3);
  canvas.width=Math.round(360*ratio);
  canvas.height=Math.round(height*ratio);
  const c=canvas.getContext("2d");
  c.setTransform(canvas.width/360,0,0,canvas.height/height,0,0);
  return c;
}

// One fixed physics step across displays. Never catch up a backgrounded tab.
export function runFrames(update,paint) {
  const step=1/120;
  let last=performance.now(),bank=0,id,active=true;
  function frame(now) {
    bank+=Math.max(0,Math.min((now-last)/1000,.1));
    last=now;
    while(active && bank>=step) {
      bank-=step;
      update(step);
    }
    if(!active) return;
    paint();
    id=requestAnimationFrame(frame);
  }
  id=requestAnimationFrame(frame);
  return ()=>{active=false;cancelAnimationFrame(id);};
}
