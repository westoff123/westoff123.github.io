/* Rome Wants Blood — zero-dependency Web Audio: SFX + living crowd + tiered pit music. */
(function () {
  "use strict";

  let actx = null;
  let muted = false;       /* SFX */
  let musicMuted = false;  /* Music + continuous ambiance */
  let unlocked = false;

  let master = null;
  let compressor = null;
  let limiter = null;
  let sfxBus = null;
  let musicBus = null;
  let musicDuck = null;
  let ambiBus = null;
  let crowdBus = null;
  let crowdGain = null;
  let crowdNodes = null;
  let crowdLevel = 0;

  /* Music engine state */
  let scene = "none";
  let fightTier = "mid";
  let arenaFlavor = "pit";
  let hypeNorm = 0;
  let frenzyOn = false;
  let pausedDuck = false;
  let musicAlive = false;
  let schedulerId = null;
  let nextNoteTime = 0;
  let beatIndex = 0;
  let bpm = 108;
  let liveBandOn = false;
  let bandCueCb = null;
  let beds = null; /* persistent ambient oscillators */
  let lastImpactT = 0;

  try {
    muted = (window.__RWB_DEV_ACTIVE__ ? localStorage : sessionStorage).getItem("gs-mute") === "1";
  } catch (err) {
    muted = false;
  }
  try {
    const saved = localStorage.getItem("gs-music");
    musicMuted = saved === "0";
  } catch (err) {
    musicMuted = false;
  }

  function now(a) {
    const t = a && a.currentTime;
    return Number.isFinite(t) ? t : 0;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function ctx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!actx) {
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0.92;

      compressor = actx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.2;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.18;

      limiter = actx.createDynamicsCompressor();
      limiter.threshold.value = -3.5;
      limiter.knee.value = 2;
      limiter.ratio.value = 14;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.08;

      master.connect(compressor);
      compressor.connect(limiter);
      limiter.connect(actx.destination);

      sfxBus = actx.createGain();
      sfxBus.gain.value = 0.9;
      sfxBus.connect(master);

      musicDuck = actx.createGain();
      musicDuck.gain.value = 1;
      musicBus = actx.createGain();
      musicBus.gain.value = 0;
      musicBus.connect(musicDuck);
      musicDuck.connect(master);

      ambiBus = actx.createGain();
      ambiBus.gain.value = 0;
      ambiBus.connect(musicDuck);

      crowdGain = actx.createGain();
      crowdGain.gain.value = 0;
      crowdBus = actx.createGain();
      crowdBus.gain.value = 1;
      crowdGain.connect(crowdBus);
      crowdBus.connect(master);
    }
    if (actx.state === "suspended") actx.resume();
    unlocked = true;
    return actx;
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

  function rampTo(g, value, sec) {
    if (!g || !actx) return;
    const t = now(actx);
    const cur = Number.isFinite(g.gain.value) ? g.gain.value : 0;
    try {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(Math.max(0.0001, cur || 0.0001), t);
      g.gain.linearRampToValueAtTime(Math.max(0, value), t + Math.max(0.02, sec || 0.25));
    } catch (err) { /* ignore */ }
  }

  function destSfx() {
    return sfxBus || master;
  }

  function makeShaper(amount) {
    const a = ctx();
    if (!a) return null;
    const n = 256;
    const curve = new Float32Array(n);
    const k = amount || 18;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    const sh = a.createWaveShaper();
    sh.curve = curve;
    sh.oversample = "2x";
    return sh;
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
      g.connect(dest || destSfx());
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch (err) { /* ignore */ }
  }

  function noiseBurst(dur, vol, type, freq, q, dest) {
    if (muted && dest !== crowdGain && dest !== ambiBus) return;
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
    g.connect(dest || destSfx());
    src.start();
  }

  function noiseBurstFree(dur, vol, type, freq, q, dest, force) {
    if (musicMuted && !force) return;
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
    try {
      env(g, a, 0.004, vol, dur, 0.0001);
    } catch (err) {
      g.gain.value = vol;
    }
    src.connect(filter);
    filter.connect(g);
    g.connect(dest || musicBus);
    try {
      src.start();
      src.stop(now(a) + dur + 0.04);
    } catch (err) { /* ignore */ }
  }

  function metal(freq, dur, vol) {
    osc("square", freq, dur * 0.55, vol * 0.55, freq * 0.45);
    osc("triangle", freq * 1.5, dur, vol * 0.28, freq * 0.7);
    noiseBurst(dur * 0.7, vol * 0.22, "bandpass", freq * 2.2, 1.4);
  }

  /* ---------- Crowd bed (continuous, follows music mute for bed) ---------- */
  function ensureCrowd() {
    const a = ctx();
    if (!a || crowdNodes || musicMuted) return;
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
  }

  function stopCrowdNodes() {
    if (!crowdNodes) return;
    crowdNodes.forEach((n) => {
      try { n.o.stop(); } catch (err) { /* ignore */ }
      try { n.o.disconnect(); n.g.disconnect(); n.f.disconnect(); } catch (err) { /* ignore */ }
    });
    crowdNodes = null;
  }

  function setCrowd(level) {
    crowdLevel = clamp(Number(level) || 0, 0, 1);
    if (!crowdGain) return;
    if (musicMuted) {
      rampTo(crowdGain, 0, 0.12);
      return;
    }
    ensureCrowd();
    const a = ctx();
    if (!a) return;
    const t = now(a);
    const target = crowdLevel * 0.2;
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
    if (!musicMuted) ensureCrowd();
    const t = now(a);
    const peak = 0.12 + (Number(intensity) || 0) * 0.28;
    if (crowdGain && !musicMuted) {
      try {
        const cur = Number.isFinite(crowdGain.gain.value) ? crowdGain.gain.value : 0;
        crowdGain.gain.cancelScheduledValues(t);
        crowdGain.gain.setValueAtTime(Math.max(cur, 0.04), t);
        crowdGain.gain.linearRampToValueAtTime(peak, t + 0.08);
        crowdGain.gain.linearRampToValueAtTime(crowdLevel * 0.2, t + 0.55);
      } catch (err) { /* ignore */ }
    }
    noiseBurst(0.35, 0.08 + (Number(intensity) || 0) * 0.1, "lowpass", 500, 0.6);
    osc("sawtooth", 90, 0.28, 0.04 + (Number(intensity) || 0) * 0.04, 40);
  }

  function gasp(intensity) {
    if (muted) return;
    const a = ctx();
    if (!a) return;
    if (!musicMuted) ensureCrowd();
    const i = Number(intensity) || 0.5;
    noiseBurst(0.12, 0.05 + i * 0.06, "bandpass", 1400, 1.2);
    osc("triangle", 420, 0.08, 0.025 + i * 0.02, 180);
    if (crowdGain && !musicMuted) {
      try {
        const t = now(a);
        const cur = Number.isFinite(crowdGain.gain.value) ? crowdGain.gain.value : 0;
        crowdGain.gain.cancelScheduledValues(t);
        crowdGain.gain.setValueAtTime(Math.max(cur, 0.03), t);
        crowdGain.gain.linearRampToValueAtTime(0.08 + i * 0.1, t + 0.04);
        crowdGain.gain.linearRampToValueAtTime(crowdLevel * 0.2, t + 0.28);
      } catch (err) { /* ignore */ }
    }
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
    if (!musicMuted) ensureCrowd();
    const i = Number(intensity) || 0.5;
    osc("sawtooth", 110, 0.35, 0.035 + i * 0.03, 70);
    osc("sawtooth", 85, 0.4, 0.025 + i * 0.02, 50);
    noiseBurst(0.3, 0.05 + i * 0.04, "lowpass", 320, 0.5);
    if (crowdGain && !musicMuted) {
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
      if (!musicMuted) musicFrenzyHit();
    } else if (name === "horn") {
      horn();
      if (!musicMuted && liveBandOn) brassStab(0.7);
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
    } else if (name === "feint") {
      /* Quintus Measured Feint — crisp geometric click + soft hold */
      osc("triangle", 740, 0.08, 0.035, 420);
      osc("square", 520, 0.1, 0.022, 280);
      noiseBurst(0.05, 0.03, "bandpass", 1800, 1.4);
    } else if (name === "needle") {
      /* Sabina Needle Riposte — sharp guard chime */
      metal(620, 0.07, 0.05);
      osc("sine", 980, 0.09, 0.03, 1400);
      osc("triangle", 1320, 0.06, 0.018);
    } else if (name === "showboat") {
      /* Drusus Showboat Flourish — gilt whoosh + stand tease */
      noiseBurst(0.12, 0.05, "highpass", 600, 0.7);
      osc("sawtooth", 180, 0.16, 0.04, 320);
      osc("triangle", 440, 0.14, 0.025, 660);
      if (!musicMuted) roar(0.35);
    } else if (name === "brace") {
      /* Decimus Veteran's Brace — heavy plant */
      osc("sine", 48, 0.14, 0.06, 32);
      osc("square", 90, 0.1, 0.035, 50);
      noiseBurst(0.08, 0.05, "lowpass", 180, 0.8);
      metal(140, 0.08, 0.04);
    } else if (name === "sandkick") {
      /* Titus Sand Kick — grit spray */
      noiseBurst(0.14, 0.07, "bandpass", 900, 0.6);
      noiseBurst(0.1, 0.05, "highpass", 1600, 0.9);
      osc("triangle", 160, 0.08, 0.02, 70);
    } else if (name === "pride") {
      /* Aurelius Pride's Fury — royal brass sting */
      osc("sawtooth", 220, 0.12, 0.05, 180);
      osc("square", 330, 0.14, 0.03, 280);
      metal(280, 0.1, 0.055);
      setTimeout(() => {
        osc("sawtooth", 277, 0.1, 0.04, 220);
      }, 70);
    }
  }

  /* ========== MUSIC ENGINE ========== */

  function beatSec() {
    return 60 / bpm;
  }

  function stopScheduler() {
    if (schedulerId != null) {
      clearTimeout(schedulerId);
      schedulerId = null;
    }
    musicAlive = false;
  }

  function killBeds() {
    if (!beds) return;
    const list = beds;
    beds = null;
    list.forEach((n) => {
      try {
        if (n.g) rampTo(n.g, 0, 0.12);
      } catch (err) { /* ignore */ }
      setTimeout(() => {
        try { if (n.o) n.o.stop(); } catch (err) { /* ignore */ }
        try {
          if (n.o) n.o.disconnect();
          if (n.g) n.g.disconnect();
          if (n.f) n.f.disconnect();
          if (n.sh) n.sh.disconnect();
        } catch (err) { /* ignore */ }
      }, 180);
    });
  }

  function addBed(parts) {
    if (!beds) beds = [];
    beds.push(parts);
    return parts;
  }

  function startBedsForScene() {
    killBeds();
    const a = ctx();
    if (!a || musicMuted) return;

    if (scene === "title") {
      /* Moody dark-punk pulse: bass drone + distant rumble */
      const drone = a.createOscillator();
      const dg = a.createGain();
      const df = a.createBiquadFilter();
      drone.type = "sawtooth";
      drone.frequency.value = 46;
      df.type = "lowpass";
      df.frequency.value = 140;
      dg.gain.value = 0.0001;
      drone.connect(df);
      df.connect(dg);
      dg.connect(ambiBus);
      drone.start();
      rampTo(dg, 0.07, 1.2);
      addBed({ o: drone, g: dg, f: df });

      const drone2 = a.createOscillator();
      const d2g = a.createGain();
      drone2.type = "triangle";
      drone2.frequency.value = 69;
      d2g.gain.value = 0.0001;
      drone2.connect(d2g);
      d2g.connect(ambiBus);
      drone2.start();
      rampTo(d2g, 0.03, 1.4);
      addBed({ o: drone2, g: d2g });

      /* Colosseum rumble */
      const rumble = a.createOscillator();
      const rg = a.createGain();
      const rf = a.createBiquadFilter();
      rumble.type = "sawtooth";
      rumble.frequency.value = 28;
      rf.type = "lowpass";
      rf.frequency.value = 70;
      rg.gain.value = 0.0001;
      rumble.connect(rf);
      rf.connect(rg);
      rg.connect(ambiBus);
      rumble.start();
      rampTo(rg, 0.045, 1.6);
      addBed({ o: rumble, g: rg, f: rf });
    } else if (scene === "town") {
      /* Soft forge/drone underscore */
      const drone = a.createOscillator();
      const dg = a.createGain();
      const df = a.createBiquadFilter();
      drone.type = "triangle";
      drone.frequency.value = 55;
      df.type = "lowpass";
      df.frequency.value = 180;
      dg.gain.value = 0.0001;
      drone.connect(df);
      df.connect(dg);
      dg.connect(ambiBus);
      drone.start();
      rampTo(dg, 0.028, 1.4);
      addBed({ o: drone, g: dg, f: df });

      const hum = a.createOscillator();
      const hg = a.createGain();
      hum.type = "sine";
      hum.frequency.value = 110;
      hg.gain.value = 0.0001;
      hum.connect(hg);
      hg.connect(ambiBus);
      hum.start();
      rampTo(hg, 0.012, 1.6);
      addBed({ o: hum, g: hg });
    } else if (scene === "fight") {
      /* Arena flavor beds */
      if (arenaFlavor === "provincial") {
        /* Harbor: soft wave/gull hint */
        const wave = a.createOscillator();
        const wg = a.createGain();
        const wf = a.createBiquadFilter();
        wave.type = "sine";
        wave.frequency.value = 38;
        wf.type = "lowpass";
        wf.frequency.value = 90;
        wg.gain.value = 0.0001;
        wave.connect(wf);
        wf.connect(wg);
        wg.connect(ambiBus);
        wave.start();
        rampTo(wg, 0.022, 1.0);
        addBed({ o: wave, g: wg, f: wf });
      } else if (arenaFlavor === "colosseum") {
        /* Marble hall: airy reverb-ish tone */
        const air = a.createOscillator();
        const ag = a.createGain();
        air.type = "sine";
        air.frequency.value = 174;
        ag.gain.value = 0.0001;
        air.connect(ag);
        ag.connect(ambiBus);
        air.start();
        rampTo(ag, 0.01, 1.2);
        addBed({ o: air, g: ag });
      } else if (arenaFlavor === "finals" || arenaFlavor === "riot" || arenaFlavor === "eclipse") {
        /* Eclipse eerie wind */
        const wind = a.createOscillator();
        const wg = a.createGain();
        const wf = a.createBiquadFilter();
        wind.type = "sawtooth";
        wind.frequency.value = 42;
        wf.type = "bandpass";
        wf.frequency.value = 220;
        wf.Q.value = 0.6;
        wg.gain.value = 0.0001;
        wind.connect(wf);
        wf.connect(wg);
        wg.connect(ambiBus);
        wind.start();
        rampTo(wg, 0.03, 1.2);
        addBed({ o: wind, g: wg, f: wf });
      } else {
        /* Pit echo rumble */
        const pit = a.createOscillator();
        const pg = a.createGain();
        const pf = a.createBiquadFilter();
        pit.type = "sawtooth";
        pit.frequency.value = 36;
        pf.type = "lowpass";
        pf.frequency.value = 95;
        pg.gain.value = 0.0001;
        pit.connect(pf);
        pf.connect(pg);
        pg.connect(ambiBus);
        pit.start();
        rampTo(pg, 0.035, 0.9);
        addBed({ o: pit, g: pg, f: pf });
      }
    }
  }

  /* Scheduled one-shots for the music bus (ignore SFX mute) */
  function mOsc(when, type, freq, dur, vol, freq2) {
    if (musicMuted || !actx) return;
    const a = actx;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type || "square";
    try {
      o.frequency.setValueAtTime(Math.max(20, freq), when);
      if (freq2) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq2), when + dur);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.02, dur));
      o.connect(g);
      g.connect(musicBus);
      o.start(when);
      o.stop(when + dur + 0.04);
    } catch (err) { /* ignore */ }
  }

  function mNoise(when, dur, vol, type, freq, q) {
    if (musicMuted || !actx) return;
    const a = actx;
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
    try {
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    } catch (err) {
      g.gain.value = vol;
    }
    src.connect(filter);
    filter.connect(g);
    g.connect(musicBus);
    try {
      src.start(when);
      src.stop(when + dur + 0.03);
    } catch (err) { /* ignore */ }
  }

  function kick(when, power) {
    const p = power || 1;
    mOsc(when, "sine", 95, 0.14, 0.14 * p, 38);
    mOsc(when, "triangle", 70, 0.1, 0.05 * p, 32);
    mNoise(when, 0.04, 0.04 * p, "lowpass", 180, 0.6);
  }

  function snare(when, power) {
    const p = power || 1;
    mNoise(when, 0.09, 0.1 * p, "bandpass", 1800, 0.9);
    mOsc(when, "triangle", 180, 0.05, 0.03 * p, 90);
  }

  function hat(when, open, power) {
    const p = power || 1;
    mNoise(when, open ? 0.08 : 0.03, (open ? 0.035 : 0.025) * p, "highpass", open ? 7000 : 9000, 0.5);
  }

  function chainRattle(when) {
    mNoise(when, 0.07, 0.04, "bandpass", 3200, 1.6);
    mOsc(when, "square", 880, 0.03, 0.012, 440);
  }

  function clap(when, power) {
    mNoise(when, 0.05, 0.055 * (power || 1), "bandpass", 1600, 1.4);
    mNoise(when + 0.012, 0.04, 0.03 * (power || 1), "bandpass", 2200, 1.2);
  }

  function bassNote(when, midi, dur, vol) {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    mOsc(when, "sawtooth", f, dur, vol || 0.07, f * 0.92);
    mOsc(when, "square", f * 0.5, dur * 0.9, (vol || 0.07) * 0.45, f * 0.48);
  }

  function powerChord(when, rootMidi, dur, vol) {
    if (musicMuted || !actx) return;
    const a = actx;
    const freqs = [0, 7, 12].map((semi) => 440 * Math.pow(2, (rootMidi + semi - 69) / 12));
    const sh = makeShaper(28);
    const g = a.createGain();
    const f = a.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 2400 + hypeNorm * 1200;
    try {
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.055), when + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    } catch (err) { /* ignore */ }
    freqs.forEach((freq) => {
      const o = a.createOscillator();
      o.type = "sawtooth";
      try {
        o.frequency.setValueAtTime(freq, when);
        o.connect(sh || g);
        o.start(when);
        o.stop(when + dur + 0.03);
      } catch (err) { /* ignore */ }
    });
    if (sh) {
      sh.connect(f);
      f.connect(g);
    } else {
      f.connect(g);
    }
    g.connect(musicBus);
  }

  function brassStab(intensity, when) {
    const a = ctx();
    if (!a || musicMuted) return;
    const t = when != null ? when : now(a);
    const i = intensity || 0.6;
    mOsc(t, "sawtooth", 220, 0.28, 0.05 * i, 196);
    mOsc(t, "square", 330, 0.32, 0.03 * i, 277);
    mOsc(t + 0.08, "sawtooth", 277, 0.3, 0.045 * i, 220);
  }

  function cymbalCrash(when, power) {
    mNoise(when, 0.45, 0.07 * (power || 1), "highpass", 4500, 0.4);
    mNoise(when, 0.2, 0.04 * (power || 1), "bandpass", 2800, 0.7);
  }

  function chantHit(when) {
    mOsc(when, "sawtooth", 130, 0.12, 0.025 + hypeNorm * 0.02, 90);
    mNoise(when, 0.1, 0.035 + hypeNorm * 0.02, "lowpass", 500, 0.5);
  }

  /* Town ambient one-shots (anvil, crackle) */
  function townAmbiPulse(when) {
    if (Math.random() < 0.18) {
      /* Anvil */
      mOsc(when, "triangle", 620, 0.08, 0.025, 310);
      mNoise(when, 0.05, 0.02, "bandpass", 2400, 1.5);
    } else if (Math.random() < 0.35) {
      /* Forge crackle */
      mNoise(when, 0.12, 0.018, "bandpass", 900, 0.8);
    } else if (Math.random() < 0.25) {
      /* Soft pluck */
      const midi = [48, 50, 53, 55, 58][(Math.random() * 5) | 0];
      const f = 440 * Math.pow(2, (midi - 69) / 12);
      mOsc(when, "triangle", f, 0.35, 0.018, f * 0.98);
    } else {
      /* Street murmur puff */
      mNoise(when, 0.2, 0.012, "lowpass", 400, 0.5);
    }
  }

  function scheduleBeat(beat, when) {
    if (scene === "title") {
      /* Sparse war-drum heartbeat every 2 beats, building */
      if (beat % 2 === 0) {
        const build = 0.55 + Math.min(0.45, beatIndex * 0.002);
        kick(when, build * 0.7);
        if (beat % 8 === 4) mNoise(when, 0.15, 0.03, "lowpass", 200, 0.5);
      }
      if (beat % 16 === 8) mOsc(when, "triangle", 55, 0.4, 0.03, 40);
      return;
    }

    if (scene === "town") {
      if (beat % 4 === 0) townAmbiPulse(when);
      if (beat % 8 === 0) mOsc(when, "sine", 55, 0.2, 0.012, 50);
      return;
    }

    if (scene !== "fight") return;

    const h = hypeNorm;
    const frenzy = frenzyOn;
    const tier = fightTier;
    const doubleTime = frenzy || (tier === "big" && h >= 0.8);
    const power = 0.75 + h * 0.45 + (frenzy ? 0.25 : 0);

    if (tier === "small") {
      /* Raw pit: war drums + chains + stomps */
      if (beat % 2 === 0) kick(when, power * 0.95);
      if (beat % 4 === 2) {
        mOsc(when, "sine", 70, 0.12, 0.08 * power, 40);
        clap(when, 0.5 + h * 0.4);
      }
      if (beat % 2 === 1) chainRattle(when);
      if (h > 0.3 && beat % 4 === 0) stompMusic(when, 0.3 + h * 0.4);
      if (beat % 8 === 4) mNoise(when, 0.08, 0.03, "bandpass", 600, 1);
      return;
    }

    /* Mid + Big: punk kit */
    const step = beat % 8;
    if (doubleTime) {
      kick(when, power);
      if (step % 2 === 1) hat(when, false, power * 0.7);
      if (step === 2 || step === 6) snare(when, power);
      if (step === 4) snare(when, power * 1.05);
    } else {
      if (step === 0 || step === 4) kick(when, power);
      if (step === 2 || step === 6) snare(when, power);
      if (step % 2 === 1) hat(when, step === 7 && h > 0.5, power * (0.6 + h * 0.4));
      if (h >= 0.5 && (step === 0 || step === 4)) stompMusic(when, 0.2 + h * 0.35);
    }

    /* Bass riff — A minor punk groove */
    const bassPat = tier === "big"
      ? [33, 33, 36, 33, 31, 31, 28, 31]
      : [33, 0, 33, 36, 31, 0, 28, 31];
    const midi = bassPat[step];
    if (midi) {
      const dur = doubleTime ? beatSec() * 0.85 : beatSec() * 1.1;
      bassNote(when, midi, dur, 0.055 + h * 0.04 + (tier === "big" ? 0.015 : 0));
    }

    /* Live band layers */
    if (liveBandOn || tier === "big") {
      const chordRoots = [33, 33, 36, 31, 33, 28, 31, 33];
      if (step === 0 || step === 4 || (frenzy && step % 2 === 0)) {
        powerChord(when, chordRoots[step], beatSec() * (frenzy ? 1.6 : 1.85), 0.04 + h * 0.035 + (frenzy ? 0.02 : 0));
      }
      if (step === 0 && (beatIndex % 16 === 0 || frenzy)) brassStab(0.55 + h * 0.4, when);
      if (h >= 0.55 && (step === 0 || step === 4)) chantHit(when);
      if (frenzy && step === 0) cymbalCrash(when, 0.7 + h * 0.3);
    } else if (tier === "mid" && h >= 0.8 && step === 0 && beatIndex % 8 === 0) {
      /* High-hype mid fights get a hint of chord */
      powerChord(when, 33, beatSec() * 1.5, 0.028);
    }
  }

  function stompMusic(when, intensity) {
    mOsc(when, "sine", 55, 0.07, 0.03 + intensity * 0.04, 40);
    mNoise(when, 0.05, 0.025 + intensity * 0.03, "lowpass", 160, 0.7);
  }

  /* Fixed 8th-note grid; bpm encodes tempo (and frenzy push). */
  function advanceBeat() {
    const step = scene === "title" ? beatSec() * 1.15 : beatSec();
    nextNoteTime += step;
    beatIndex += 1;
  }

  function scheduler() {
    if (!musicAlive || !actx || musicMuted) {
      schedulerId = null;
      return;
    }
    const horizon = actx.currentTime + 0.12;
    while (nextNoteTime < horizon) {
      scheduleBeat(beatIndex % 8, nextNoteTime);
      advanceBeat();
    }
    schedulerId = setTimeout(scheduler, 25);
  }

  function computeBpm() {
    if (scene === "title") return 72;
    if (scene === "town") return 64;
    if (fightTier === "small") return 96 + Math.round(hypeNorm * 12);
    if (fightTier === "big") return 128 + Math.round(hypeNorm * 18) + (frenzyOn ? 12 : 0);
    return 112 + Math.round(hypeNorm * 16) + (frenzyOn ? 10 : 0);
  }

  function musicLevels() {
    if (musicMuted || !musicBus) return;
    let musicVol = 0;
    let ambiVol = 0;
    if (scene === "title") {
      musicVol = 0.55;
      ambiVol = 0.7;
    } else if (scene === "town") {
      musicVol = 0.28;
      ambiVol = 0.55;
    } else if (scene === "fight") {
      musicVol = fightTier === "small" ? 0.62 : fightTier === "big" ? 0.72 : 0.66;
      musicVol += hypeNorm * 0.12 + (frenzyOn ? 0.08 : 0);
      ambiVol = 0.4;
    } else if (scene === "victory") {
      musicVol = 0.35;
      ambiVol = 0.25;
    } else {
      musicVol = 0;
      ambiVol = 0;
    }
    if (pausedDuck) {
      musicVol *= 0.18;
      ambiVol *= 0.22;
    }
    rampTo(musicBus, musicVol, 0.35);
    rampTo(ambiBus, ambiVol, 0.4);
  }

  function startMusicClock() {
    stopScheduler();
    const a = ctx();
    if (!a || musicMuted || (scene !== "title" && scene !== "town" && scene !== "fight" && scene !== "victory")) {
      return;
    }
    bpm = computeBpm();
    beatIndex = 0;
    nextNoteTime = now(a) + 0.06;
    musicAlive = true;
    scheduler();
  }

  function applyScene(next, opts) {
    opts = opts || {};
    const a = ctx();
    if (!a) return;

    const prev = scene;
    const nextTier = opts.tier || fightTier;
    const nextArena = opts.arena || arenaFlavor;
    const wantBand = !!(opts.liveBand || nextTier === "big");

    fightTier = nextTier;
    arenaFlavor = nextArena;
    scene = next;

    if (musicMuted) {
      stopScheduler();
      killBeds();
      rampTo(musicBus, 0, 0.2);
      rampTo(ambiBus, 0, 0.2);
      liveBandOn = false;
      return;
    }

    bpm = computeBpm();
    startBedsForScene();
    musicLevels();

    if (next === "title" || next === "town" || next === "fight" || next === "victory") {
      if (!musicAlive || prev !== next || (next === "fight" && opts.restart)) {
        startMusicClock();
      }
    } else {
      stopScheduler();
      rampTo(musicBus, 0, 0.4);
      rampTo(ambiBus, 0, 0.4);
    }

    if (next === "fight" && wantBand && !liveBandOn) {
      liveBandOn = true;
      brassStab(0.85);
      cymbalCrash(now(a) + 0.02, 0.8);
      if (typeof bandCueCb === "function") {
        try { bandCueCb(); } catch (err) { /* ignore */ }
      }
    } else if (next !== "fight") {
      liveBandOn = false;
    } else if (wantBand) {
      liveBandOn = true;
    } else {
      liveBandOn = false;
    }
  }

  function setScene(name, opts) {
    applyScene(name || "none", opts || {});
  }

  function setFightState(state) {
    state = state || {};
    const prevH = hypeNorm;
    const prevF = frenzyOn;
    hypeNorm = clamp((Number(state.hype) || 0) / 100, 0, 1);
    frenzyOn = !!state.frenzy;
    if (state.arena) arenaFlavor = state.arena;
    if (state.tier) fightTier = state.tier;

    const newBpm = computeBpm();
    if (Math.abs(newBpm - bpm) >= 2) bpm = newBpm;
    musicLevels();

    /* Soft escalate when crossing hype thresholds */
    if (!musicMuted && scene === "fight" && actx) {
      if (prevH < 0.5 && hypeNorm >= 0.5) brassStab(0.4);
      if (prevH < 0.8 && hypeNorm >= 0.8 && fightTier !== "small") {
        cymbalCrash(now(actx), 0.55);
      }
      if (!prevF && frenzyOn) musicFrenzyHit();
    }
  }

  function musicFrenzyHit() {
    if (musicMuted || !actx) return;
    const t = now(actx);
    cymbalCrash(t, 1);
    brassStab(1, t);
    powerChord(t, 33, 0.5, 0.08);
    kick(t, 1.2);
  }

  function setPaused(on) {
    pausedDuck = !!on;
    if (!actx || !musicDuck) return;
    const t = now(actx);
    const target = pausedDuck ? 0.22 : 1;
    try {
      musicDuck.gain.cancelScheduledValues(t);
      musicDuck.gain.setValueAtTime(Number.isFinite(musicDuck.gain.value) ? musicDuck.gain.value : 1, t);
      musicDuck.gain.linearRampToValueAtTime(target, t + (pausedDuck ? 0.12 : 0.22));
    } catch (err) { /* ignore */ }
    musicLevels();
  }

  function impactDuck(kind) {
    if (musicMuted || !actx || !musicDuck) return;
    const t = now(actx);
    if (t - lastImpactT < 0.12) return;
    lastImpactT = t;
    const deep = kind === "finisher" || kind === "perfect";
    try {
      const cur = Number.isFinite(musicDuck.gain.value) ? musicDuck.gain.value : 1;
      musicDuck.gain.cancelScheduledValues(t);
      musicDuck.gain.setValueAtTime(cur, t);
      musicDuck.gain.linearRampToValueAtTime(deep ? 0.08 : 0.22, t + 0.02);
      musicDuck.gain.linearRampToValueAtTime(pausedDuck ? 0.22 : 1, t + (deep ? 0.28 : 0.18));
    } catch (err) { /* ignore */ }
    /* Sub-bass impact */
    mOsc(t, "sine", 48, 0.22, deep ? 0.14 : 0.08, 28);
    mNoise(t, 0.08, deep ? 0.06 : 0.035, "lowpass", 120, 0.5);
  }

  function setMuted(v) {
    muted = !!v;
    try {
      (window.__RWB_DEV_ACTIVE__ ? localStorage : sessionStorage).setItem("gs-mute", muted ? "1" : "0");
    } catch (err) { /* private mode */ }
  }

  function setMusicMuted(v) {
    musicMuted = !!v;
    try {
      localStorage.setItem("gs-music", musicMuted ? "0" : "1");
    } catch (err) { /* private mode */ }
    if (musicMuted) {
      stopScheduler();
      killBeds();
      stopCrowdNodes();
      if (musicBus) rampTo(musicBus, 0, 0.15);
      if (ambiBus) rampTo(ambiBus, 0, 0.15);
      if (crowdGain) rampTo(crowdGain, 0, 0.12);
      liveBandOn = false;
    } else {
      ctx();
      setCrowd(crowdLevel);
      applyScene(scene, { tier: fightTier, arena: arenaFlavor, liveBand: liveBandOn || fightTier === "big", restart: true });
    }
  }

  function onBandCue(cb) {
    bandCueCb = typeof cb === "function" ? cb : null;
  }

  window.GS_AUDIO = {
    resume: ctx,
    play: play,
    setMuted: setMuted,
    isMuted: function () { return muted; },
    setMusicMuted: setMusicMuted,
    isMusicMuted: function () { return musicMuted; },
    setCrowd: setCrowd,
    roar: roar,
    gasp: gasp,
    stomp: stomp,
    boo: boo,
    setScene: setScene,
    setFightState: setFightState,
    setPaused: setPaused,
    impactDuck: impactDuck,
    onBandCue: onBandCue,
    isLiveBand: function () { return liveBandOn; },
    isUnlocked: function () { return unlocked; },
  };
})();
