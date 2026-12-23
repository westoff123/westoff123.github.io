/* Gladiator Secret — zero-dependency Web Audio synthesizer. */
(function () {
  "use strict";

  let actx = null;
  let muted = false;
  let master = null;
  let crowdGain = null;
  let crowdNodes = null;
  let crowdLevel = 0;

  try {
    muted = sessionStorage.getItem("gs-mute") === "1";
  } catch (err) {
    muted = false;
  }

  function ctx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!actx) {
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0.85;
      master.connect(actx.destination);
      crowdGain = actx.createGain();
      crowdGain.gain.value = 0;
      crowdGain.connect(master);
    }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }

  function now(a) {
    const t = a && a.currentTime;
    return Number.isFinite(t) ? t : 0;
  }

  function env(g, audioCtx, attack, peak, dur, end) {
    const t = now(audioCtx);
    const atk = Math.max(0.004, attack || 0.004);
    try {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + atk);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, end || 0.0001), t + Math.max(atk + 0.01, dur));
    } catch (err) { /* ignore unstable audio clocks */ }
  }

  function osc(type, freq, dur, vol, freq2, dest) {
    if (muted) return;
    const a = ctx();
    if (!a) return;
    const t = now(a);
    if (!Number.isFinite(freq) || !Number.isFinite(vol)) return;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type || "square";
    try {
      o.frequency.setValueAtTime(Math.max(20, freq), t);
      if (freq2) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq2), t + dur);
      env(g, a, 0.004, vol, dur, 0.0001);
      o.connect(g);
      g.connect(dest || master);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch (err) { /* ignore */ }
  }

  function noiseBurst(dur, vol, type, freq, q, dest) {
    if (muted) return;
    const a = ctx();
    if (!a) return;
    const n = Math.max(1, Math.floor(a.sampleRate * dur));
    const buffer = a.createBuffer(1, n, a.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = a.createBufferSource();
    src.buffer = buffer;
    const filter = a.createBiquadFilter();
    filter.type = type || "bandpass";
    filter.frequency.value = freq || 1200;
    filter.Q.value = q || 0.8;
    const g = a.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(dest || master);
    src.start();
  }

  function metal(freq, dur, vol) {
    osc("square", freq, dur * 0.55, vol * 0.55, freq * 0.45);
    osc("triangle", freq * 1.5, dur, vol * 0.28, freq * 0.7);
    noiseBurst(dur * 0.7, vol * 0.22, "bandpass", freq * 2.2, 1.4);
  }

  function ensureCrowd() {
    const a = ctx();
    if (!a || crowdNodes || muted) return;
    crowdNodes = [];
    for (let i = 0; i < 3; i++) {
      const o = a.createOscillator();
      const g = a.createGain();
      const f = a.createBiquadFilter();
      o.type = "sawtooth";
      o.frequency.value = 70 + i * 18;
      f.type = "lowpass";
      f.frequency.value = 280 + i * 40;
      g.gain.value = 0.045;
      o.connect(f);
      f.connect(g);
      g.connect(crowdGain);
      o.start();
      crowdNodes.push({ o, g, f });
    }
    noiseBurst(0.01, 0.001, "lowpass", 200, 0.5, crowdGain);
  }

  function setCrowd(level) {
    crowdLevel = Math.max(0, Math.min(1, Number(level) || 0));
    if (muted || !crowdGain) return;
    ensureCrowd();
    const a = ctx();
    if (!a) return;
    const t = now(a);
    const target = crowdLevel * 0.22;
    try {
      crowdGain.gain.cancelScheduledValues(t);
      crowdGain.gain.setValueAtTime(Number.isFinite(crowdGain.gain.value) ? crowdGain.gain.value : 0, t);
      crowdGain.gain.linearRampToValueAtTime(target, t + 0.18);
      if (crowdNodes) {
        crowdNodes.forEach((n, i) => {
          n.f.frequency.setTargetAtTime(220 + crowdLevel * 420 + i * 50, t, 0.2);
          n.o.frequency.setTargetAtTime(55 + crowdLevel * 40 + i * 14, t, 0.25);
        });
      }
    } catch (err) { /* ignore */ }
  }

  function roar(intensity) {
    if (muted) return;
    const a = ctx();
    if (!a) return;
    ensureCrowd();
    const t = now(a);
    const peak = 0.12 + (Number(intensity) || 0) * 0.28;
    try {
      const cur = Number.isFinite(crowdGain.gain.value) ? crowdGain.gain.value : 0;
      crowdGain.gain.cancelScheduledValues(t);
      crowdGain.gain.setValueAtTime(Math.max(cur, 0.04), t);
      crowdGain.gain.linearRampToValueAtTime(peak, t + 0.08);
      crowdGain.gain.linearRampToValueAtTime(crowdLevel * 0.22, t + 0.55);
    } catch (err) { /* ignore */ }
    noiseBurst(0.35, 0.08 + (Number(intensity) || 0) * 0.1, "lowpass", 500, 0.6);
    osc("sawtooth", 90, 0.28, 0.04 + (Number(intensity) || 0) * 0.04, 40);
  }

  function gasp(intensity) {
    if (muted) return;
    const a = ctx();
    if (!a) return;
    ensureCrowd();
    const i = Number(intensity) || 0.5;
    noiseBurst(0.12, 0.05 + i * 0.06, "bandpass", 1400, 1.2);
    osc("triangle", 420, 0.08, 0.025 + i * 0.02, 180);
    try {
      const t = now(a);
      const cur = Number.isFinite(crowdGain.gain.value) ? crowdGain.gain.value : 0;
      crowdGain.gain.cancelScheduledValues(t);
      crowdGain.gain.setValueAtTime(Math.max(cur, 0.03), t);
      crowdGain.gain.linearRampToValueAtTime(0.08 + i * 0.1, t + 0.04);
      crowdGain.gain.linearRampToValueAtTime(crowdLevel * 0.22, t + 0.28);
    } catch (err) { /* ignore */ }
  }

  function stomp(intensity) {
    if (muted) return;
    const i = Number(intensity) || 0.4;
    osc("sine", 55, 0.08, 0.04 + i * 0.05, 40);
    noiseBurst(0.06, 0.04 + i * 0.04, "lowpass", 160, 0.7);
    osc("triangle", 90, 0.05, 0.015 + i * 0.02, 60);
  }

  function boo(intensity) {
    if (muted) return;
    const a = ctx();
    if (!a) return;
    ensureCrowd();
    const i = Number(intensity) || 0.5;
    osc("sawtooth", 110, 0.35, 0.035 + i * 0.03, 70);
    osc("sawtooth", 85, 0.4, 0.025 + i * 0.02, 50);
    noiseBurst(0.3, 0.05 + i * 0.04, "lowpass", 320, 0.5);
    try {
      const t = now(a);
      crowdGain.gain.cancelScheduledValues(t);
      crowdGain.gain.setValueAtTime(0.06 + i * 0.08, t);
      crowdGain.gain.linearRampToValueAtTime(crowdLevel * 0.14, t + 0.5);
      if (crowdNodes) {
        crowdNodes.forEach((n, idx) => {
          n.o.frequency.setTargetAtTime(40 + idx * 8, t, 0.15);
          n.f.frequency.setTargetAtTime(160 + idx * 20, t, 0.15);
        });
      }
    } catch (err) { /* ignore */ }
  }

  function horn() {
    osc("sawtooth", 220, 0.35, 0.06, 180);
    osc("square", 330, 0.42, 0.035, 260);
    setTimeout(() => {
      osc("sawtooth", 277, 0.4, 0.055, 220);
      osc("square", 415, 0.45, 0.03, 330);
    }, 120);
  }

  function fanfare() {
    [262, 330, 392, 523].forEach((f, i) => {
      setTimeout(() => {
        osc("square", f, 0.18, 0.045);
        osc("triangle", f * 2, 0.2, 0.02);
      }, i * 110);
    });
  }

  function coin() {
    osc("square", 980, 0.05, 0.035, 1400);
    osc("triangle", 1480, 0.08, 0.02, 900);
  }

  function play(name, arg) {
    if (name === "swing") {
      noiseBurst(0.045, 0.05, "highpass", 900, 0.7);
      osc("square", 240, 0.06, 0.028, 70);
    } else if (name === "hit") {
      metal(160, 0.09, 0.07);
      noiseBurst(0.04, 0.05, "bandpass", 400, 0.9);
    } else if (name === "crit") {
      metal(210, 0.12, 0.09);
      osc("square", 520, 0.1, 0.04, 260);
      noiseBurst(0.06, 0.06, "bandpass", 800, 1.1);
    } else if (name === "heavy") {
      osc("sawtooth", 70, 0.18, 0.07, 35);
      metal(110, 0.14, 0.08);
      noiseBurst(0.1, 0.08, "lowpass", 300, 0.7);
    } else if (name === "skid") {
      osc("square", 260, 0.04, 0.02, 140);
      noiseBurst(0.03, 0.03, "highpass", 1600, 0.8);
    } else if (name === "hurt") {
      osc("sawtooth", 130, 0.16, 0.055, 42);
      noiseBurst(0.08, 0.04, "bandpass", 220, 0.6);
    } else if (name === "block") {
      metal(480, 0.07, 0.055);
      osc("triangle", 620, 0.05, 0.025);
    } else if (name === "perfect") {
      osc("sine", 660, 0.09, 0.055);
      osc("square", 990, 0.14, 0.04);
      osc("triangle", 1320, 0.18, 0.025, 880);
      noiseBurst(0.05, 0.03, "bandpass", 2400, 2);
    } else if (name === "dodge") {
      noiseBurst(0.1, 0.06, "highpass", 700, 0.6);
      osc("triangle", 180, 0.08, 0.02, 90);
    } else if (name === "die") {
      osc("sawtooth", 200, 0.5, 0.06, 28);
      noiseBurst(0.25, 0.05, "lowpass", 180, 0.5);
    } else if (name === "roar") {
      osc("sawtooth", 78, 0.42, 0.055, 34);
      roar(0.7);
    } else if (name === "break") {
      noiseBurst(0.12, 0.08, "bandpass", 260, 0.8);
      osc("square", 90, 0.16, 0.05, 40);
    } else if (name === "empty") {
      osc("square", 78, 0.05, 0.03);
    } else if (name === "ui") {
      osc("square", 620, 0.04, 0.03);
    } else if (name === "special") {
      osc("sawtooth", 140, 0.12, 0.05, 90);
      metal(320, 0.1, 0.05);
      noiseBurst(0.08, 0.05, "bandpass", 600, 1);
    } else if (name === "gift") {
      coin();
      osc("sine", 740, 0.12, 0.03);
    } else if (name === "frenzy") {
      horn();
      roar(1);
    } else if (name === "horn") {
      horn();
    } else if (name === "win") {
      fanfare();
    } else if (name === "coin") {
      coin();
    } else if (name === "crowd") {
      roar(arg == null ? 0.5 : arg);
    } else if (name === "gasp") {
      gasp(arg == null ? 0.55 : arg);
    } else if (name === "stomp") {
      stomp(arg == null ? 0.4 : arg);
    } else if (name === "boo") {
      boo(arg == null ? 0.5 : arg);
    } else if (name === "bash") {
      metal(140, 0.1, 0.07);
      osc("square", 90, 0.1, 0.04, 50);
    } else if (name === "lunge") {
      noiseBurst(0.08, 0.06, "bandpass", 500, 0.9);
      osc("sawtooth", 200, 0.1, 0.04, 80);
    } else if (name === "flurry") {
      for (let i = 0; i < 3; i++) {
        setTimeout(() => {
          noiseBurst(0.03, 0.04, "highpass", 1100, 0.8);
          osc("square", 280 + i * 40, 0.04, 0.025, 120);
        }, i * 55);
      }
    } else if (name === "cleave") {
      osc("sawtooth", 60, 0.22, 0.08, 30);
      metal(100, 0.16, 0.09);
      noiseBurst(0.14, 0.09, "lowpass", 220, 0.6);
    }
  }

  function setMuted(v) {
    muted = !!v;
    try {
      sessionStorage.setItem("gs-mute", muted ? "1" : "0");
    } catch (err) { /* private mode */ }
    if (muted && crowdGain && actx) {
      try {
        const t = now(actx);
        crowdGain.gain.cancelScheduledValues(t);
        crowdGain.gain.setValueAtTime(0, t);
      } catch (err) { /* ignore */ }
    } else if (!muted) {
      setCrowd(crowdLevel);
    }
  }

  window.GS_AUDIO = {
    resume: ctx,
    play: play,
    setMuted: setMuted,
    isMuted: function () { return muted; },
    setCrowd: setCrowd,
    roar: roar,
    gasp: gasp,
    stomp: stomp,
    boo: boo,
  };
})();
