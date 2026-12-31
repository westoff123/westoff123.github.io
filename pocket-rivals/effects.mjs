// Short pitch sweeps and filtered noise for cartoon hits. All effects
// go through the same mute control as the countdown and tap sounds.
let noise;
export function effect(audio,name) {
  const start=audio.currentTime;
  function play(source,level,at,length,filter) {
    const gain=audio.createGain();
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.linearRampToValueAtTime(level,at+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,at+length);
    if(filter) source.connect(filter).connect(gain);
    else source.connect(gain);
    gain.connect(audio.destination);
    source.start(at);source.stop(at+length);
  }
  function swoop(type,hz,peak,end,len,delay=0,level=.07) {
    const osc=audio.createOscillator(),at=start+delay;
    osc.type=type;
    osc.frequency.setValueAtTime(hz,at);
    osc.frequency.exponentialRampToValueAtTime(peak,at+len*.24);
    osc.frequency.exponentialRampToValueAtTime(end,at+len);
    play(osc,level,at,len);
  }
  function puff(hz,len,delay=0) {
    if(!noise){
      noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.4),audio.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    }
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
    source.buffer=noise;
    filter.type="bandpass";filter.frequency.value=hz;filter.Q.value=.7;
    play(source,.16,start+delay,len,filter);
  }
  switch(name){
    case "quack":
      swoop("sawtooth",395,680,231,.22,0,.045);puff(1300,.12);break;
    case "oink":
      swoop("sawtooth",108,234,80,.26);swoop("triangle",154,481,160,.16);break;
    case "croak":
      swoop("square",106,167,50,.27,0,.036);swoop("sine",180,77,130,.19,.085);break;
    case "meow":
      swoop("triangle",520,973,335,.38,0,.09);swoop("sawtooth",522,976,326,.33,0,.023);break;
    case "honk":
      swoop("sawtooth",230,385,235,.32,0,.06);swoop("square",366,533,340,.3,.015,.04);break;
    case "bubble":
      swoop("sine",420,780,1350,.14);swoop("sine",570,1020,1690,.14,.09);break;
    case "fling":swoop("sine",270,720,1250,.23);break;
    case "pie":
      puff(1750,.26);swoop("sine",290,95,43,.24,0,.16);
      swoop("sine",550,880,1710,.13,.105);break;
    case "fish":
      puff(990,.2);swoop("triangle",360,110,36,.22,0,.14);
      swoop("triangle",300,84,36,.23,.105,.1);break;
    case "plunger":
      swoop("sine",830,186,53,.17,0,.14);swoop("triangle",90,497,900,.3,.1,.11);break;
    case "boom":puff(570,.35);swoop("triangle",220,71,26,.33,0,.17);break;
    default: {
      const hz={go:920,hit:620,miss:145,jump:310,bounce:280,win:760}[name]||410;
      swoop("triangle",hz,hz,hz*(name==="jump"||name==="win"?2:.6),.15,0,.085);
    }
  }
}
