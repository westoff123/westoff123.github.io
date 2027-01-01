/* Rome Wants Blood — pit combat plus the career that starts when the gate opens.
   Top-down fights. Desktop only: WASD, mouse aim, left click attack, right click block, Space dodge. */
(function () {
  "use strict";

  const Riot = window.GS_RIOT;
  const RiotUI = window.GS_RIOT_UI;
  const Crowd = window.GS_CROWD;
  const Glory = window.GS_GLORY;
  const GloryUI = window.GS_GLORY_UI;
  const Favors = window.GS_FAVORS;
  const favorUI = window.GS_FAVORS_UI;
  const W = 320;
  const H = 180;
  // Only the render grid changes. Movement, aim and combat stay in W × H.
  const fx = window.GS_FX;
  const motion = window.GS_MOTION;
  const district=window.GS_DISTRICT;
  const deskName=()=>window.GS_STORY.characterWho("bookie").name;
  const lastCrown=()=>district.chair(window.GS_STORY.getState());
  const SCALE = window.GS_ASSETS?.scale || 3;
  const RW = W * SCALE;
  const RH = H * SCALE;
  /* Pit floor only — keep feet on scarred stone inside the painted walls/gates */
  const ARENA = { cx: 160, cy: 116, rx: 94, ry: 36 };

  const PLAYER = {
    hp: 100,
    stam: 100,
    speed: 74,
    r: 8,
    dmg: 12,
  };
  const ATTACK = { stam: 20, range: 30, arc: 1.75, lock: 0.17, hitStart: 0.05, hitEnd: 0.16, total: 0.34 };
  const DODGE = { stam: 26, dur: 0.28, iframes: 0.22, speed: 196 };
  const BLOCK = { drain: 22, min: 4 };
  const STAM = { regen: 27, delay: 0.35 };
  const COMBO_WINDOW = 1.6;
  const COUNTER_WINDOW = .85;

  const FIGHTS = [
    {
      kind: "prisoner",
      kicker: "Fight I",
      title: "Weak Prisoner",
      sub: (window.GS_OPENING && window.GS_OPENING.FIGHT1_OBJECTIVE
        ? window.GS_OPENING.FIGHT1_OBJECTIVE
        : "Four gates. Then the street.") +
        " · " +
        (window.GS_OPENING && window.GS_OPENING.MERCY_LINE
          ? window.GS_OPENING.MERCY_LINE
          : "Prisoners don’t get Mercy — Blood is sealed."),
      lessons: ["move", "attack"],
    },
    { kind: "brute", kicker: "Fight II", title: "The Brute", sub: "You catch your breath. Shield a hair higher when the line turns white.", lessons: ["block"] },
    { kind: "hound", kicker: "Fight III", title: "Pit Hound", sub: "You catch your breath.", lessons: ["dodge"] },
    { kind: "boss", kicker: "Freedom Fight", title: "The Pit Boss", sub: "No more lessons. Earn the gate.", lessons: ["boss"] },
  ];

  const LESSONS = {
    move: "Move with WASD. Learn the size of the pit.",
    attack: "Aim with the mouse. Left click swings the sword.",
    block: "Right-click when the line under his health turns white. Click during the gold timer to counter. An early block only softens the blow.",
    dodge: "When the hound flares white, use WASD and Space to dodge out of the orange lane. Space alone rolls away from your aim.",
    boss: "He punishes wild swings. Do not hit a raised guard. Dodge orange lanes and red circles. Block when a cut flares white. Spend stamina on purpose.",
  };

  /* Armor below 1 means the hit lands but skids — windups are for reading, not for mashing. */
  const PATTERNS = {
    prisonerSwing: {
      superArmor: false,
      phases: [
        { t: 0.52, tag: "windup", track: 0.36, flare: 0.18, cock: 1, telegraph: { shape: "cone", range: 28, arc: 1.1, color: "#f0c84a" } },
        { t: 0.12, tag: "strike", hit: { shape: "cone", range: 30, arc: 1.25, dmg: 8, kb: 90, hitstun: 0.16, stagger: 0.65 } },
        { t: 0.75, tag: "recover" },
      ],
    },
    bruteSlam: {
      superArmor: true,
      phases: [
        { t: 1.0, tag: "windup", track: 0.72, flare: 0.2, cock: 1.3, armor: 0.3, telegraph: { shape: "cone", range: 38, arc: 1.75, color: "#e23b32" } },
        { t: 0.14, tag: "strike", armor: 0.3, hit: { shape: "cone", range: 42, arc: 1.95, dmg: 34, chip: 8, blockStam: 12, kb: 160, hitstun: 0.36, stagger: 1.15 } },
        { t: 0.95, tag: "recover" },
      ],
    },
    houndLunge: {
      superArmor: true,
      phases: [
        { t: 0.52, tag: "windup", track: 0.28, flare: 0.18, armor: 0.45, telegraph: { shape: "lane", length: 74, width: 20, color: "#f08a3a" } },
        { t: 0.2, tag: "strike", move: 255, armor: 0.45, hit: { shape: "circle", range: 12, persist: true, dmg: 20, kb: 120, hitstun: 0.24, dirty: true, chip: 14, perfectChip: 8, stagger: 0.28 } },
        { t: 0.66, tag: "recover" },
      ],
    },
    bossCleave: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.48, tag: "windup", track: 0.3, flare: 0.16, cock: 1, armor: 0.35, telegraph: { shape: "cone", range: 34, arc: 1.15, color: "#f0c84a" } },
        { t: 0.1, tag: "strike", armor: 0.35, hit: { shape: "cone", range: 36, arc: 1.3, dmg: 10, kb: 80, hitstun: 0.18, stagger: 0.48, blockStam: 8 } },
        { t: 0.2, tag: "gap", armor: 0.4 },
        { t: 0.32, tag: "windup", track: 0.16, flare: 0.14, cock: 1, armor: 0.35, telegraph: { shape: "cone", range: 36, arc: 1.4, color: "#f0c84a" } },
        { t: 0.1, tag: "strike", armor: 0.35, hit: { shape: "cone", range: 38, arc: 1.5, dmg: 11, kb: 90, hitstun: 0.18, stagger: 0.5, blockStam: 8 } },
        { t: 0.22, tag: "gap", armor: 0.4 },
        { t: 0.52, tag: "windup", track: 0.24, flare: 0.18, cock: 1.35, armor: 0.35, telegraph: { shape: "cone", range: 42, arc: 2.0, color: "#e23b32" } },
        { t: 0.12, tag: "strike", armor: 0.35, hit: { shape: "cone", range: 44, arc: 2.15, dmg: 24, kb: 160, hitstun: 0.32, stagger: 1.05, blockStam: 14 } },
        { t: 0.86, tag: "recover" },
      ],
    },
    bossCharge: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.66, tag: "windup", track: 0.38, flare: 0.18, cock: 0.45, armor: 0.35, telegraph: { shape: "lane", length: 120, width: 24, color: "#f08a3a" } },
        { t: 0.3, tag: "strike", move: 255, armor: 0.35, hit: { shape: "circle", range: 14, persist: true, dmg: 20, kb: 170, hitstun: 0.32, guardbreak: true, blockDmg: 12, stagger: 0.5 } },
        { t: 0.72, tag: "recover" },
      ],
    },
    bossSlam: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.74, tag: "windup", track: 0.2, flare: 0.18, armor: 0.35, telegraph: { shape: "circle", range: 52, color: "#e23b32" } },
        { t: 0.12, tag: "strike", armor: 0.35, hit: { shape: "circle", range: 52, dmg: 22, chip: 12, blockStam: 26, kb: 140, hitstun: 0.28, stagger: 0.42 } },
        { t: 0.8, tag: "recover" },
      ],
    },
    bossWhirl: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.42, tag: "windup", flare: 0.16, armor: 0.35, telegraph: { shape: "circle", range: 30, color: "#f4e7c2" } },
        { t: 1.18, tag: "spin", move: 36, tick: 0.32, armor: 0.3, telegraph: { shape: "circle", range: 30, color: "#f4e7c2" }, hit: { shape: "circle", range: 30, dmg: 9, chip: 4, blockStam: 14, kb: 55, hitstun: 0.12 } },
        { t: 0.74, tag: "recover" },
      ],
    },
    bossGuard: {
      superArmor: true,
      phases: [
        { t: 0.26, tag: "windup", track: 0.26, guardRaise: true, armor: 0.45, telegraph: { shape: "ring", range: 18, color: "#8ec2ff" } },
        { t: 1.05, tag: "guard", telegraph: { shape: "ring", range: 22, color: "#e7f3ff" } },
        { t: 0.52, tag: "recover" },
      ],
    },
    bossCounter: {
      superArmor: true,
      phases: [
        { t: 0.13, tag: "windup", flare: 0.13, cock: 0.7, armor: 1, telegraph: { shape: "cone", range: 34, arc: 1.35, color: "#e23b32" } },
        { t: 0.1, tag: "strike", armor: 1, hit: { shape: "cone", range: 36, arc: 1.4, dmg: 16, kb: 180, hitstun: 0.4, stagger: 0.3 } },
        { t: 0.5, tag: "recover" },
      ],
    },
    bossRoar: {
      superArmor: true,
      phases: [{ t: 0.7, tag: "roar" }],
    },
  };

  const KINDS = {
    prisoner: { sprite: "prisoner", hp: 32, speed: 26, r: 8, prefer: 22, think: 0.45, weapon: { len: 12, thick: 1, color: "#a85a3a", edge: "#050308", jagged: true } },
    brute: { sprite: "brute", hp: 96, speed: 22, r: 11, prefer: 28, think: 0.4, weapon: { len: 22, thick: 2, color: "#c48848", edge: "#050308", brutal: true } },
    hound: { sprite: "hound", hp: 104, speed: 64, r: 8, prefer: 52, think: 0.18, weapon: null },
    boss: { sprite: "boss", hp: 250, speed: 34, r: 11, prefer: 34, think: 0.2, weapon: { len: 26, thick: 1, color: "#2ef0e0", edge: "#050308", jagged: true } },
  };

  Object.assign(PATTERNS, window.GS_CAREER.PATTERNS);
  Object.assign(KINDS, window.GS_CAREER.KINDS);

  Object.assign(PATTERNS, Riot.patterns);
  KINDS.vesper = Riot.champion;

  const $ = (id) => document.getElementById(id);
  const app = $("app");
  const screen = $("game");
  const frameEl = $("frame");
  const buf = fx ? screen : document.createElement("canvas");
  buf.width = RW;
  buf.height = RH;
  const ctx = buf.getContext("2d", { alpha: false });
  const screenCtx = fx ? null : screen.getContext("2d");

  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = motionPreference.matches;
  function bindCrowdOptions() {
    // Accessibility preferences are local to this browser, outside campaign
    // snapshots. The sandbox always gets a separate copy.
    const key = (window.__RWB_DEV_ACTIVE__ ? window.__RWB_DEV_PREFIX__ : "")+"gs-crowd-options";
    const volume = $("crowd-volume"), reduced = $("reduce-motion");
    reduced.checked = motionPreference.matches;
    let customMotion = false;
    try {
      const prefs = JSON.parse(localStorage.getItem(key));
      if (Number.isFinite(prefs?.volume)) volume.value = prefs.volume;
      if (typeof prefs?.reduced === "boolean") {
        reduced.checked = prefs.reduced;
        customMotion = true;
      }
    } catch { /* Private storage or old preferences. */ }
    function apply() {
      $("crowd-level").value = volume.value==="0" ? "off" : volume.value+"%";
      window.GS_AUDIO?.setCrowdVolume(volume.valueAsNumber/100);
      reduceMotion = reduced.checked;
      fx?.setReducedMotion(reduceMotion);
      motion?.setReducedMotion(reduceMotion);
      document.body.classList.toggle("low-motion",reduceMotion);
    }
    function change(e) {
      if (e.target===reduced) customMotion=true;
      apply();
      try {
        localStorage.setItem(key, JSON.stringify({volume:volume.valueAsNumber, reduced:customMotion?reduceMotion:undefined}));
      } catch { /* Remains usable this session. */ }
    }
    volume.addEventListener("input",change);
    reduced.addEventListener("change",change);
    motionPreference.addEventListener("change",()=>{
      if (!customMotion) { reduced.checked=motionPreference.matches; apply(); }
    });
    apply();
  }

  let mode = "title";
  let hallFromDeath = false;
  let pausedFrom = "fight";
  let time = 0;
  let fightIndex = 0;
  let fightTime = 0;
  let introT = 0;
  let bannerT = 0;
  let victoryT = 0;
  let riot = null;
  let exhibition = null;
  let spectator = null;
  let bout = null;
  let rally = null;
  let dare = null;
  let arenaEvent = null;
  let hazardClock = 0;
  let verdict = null;
  let verdictT = 0;
  let shake = 0;
  let shakeX = 0;
  let shakeY = 0;
  let joltAge = 1;
  let hitstop = 0;
  let worldFlash = 0;
  let timeScale = 1;
  let slowMoT = 0;
  let hype = 0;
  let frenzyT = 0;
  let comboHits = 0;
  let comboT = 0;
  let giftT = 0;
  let specialCd = 0;
  let waveIndex = 0;
  let waveQueue = null;
  let hazards = [];
  let swingArcs = [];
  let gifts = [];
  let afterimages = [];
  let gateOpen = false;
  let lessonI = 0;
  let hitsAtLesson = 0;
  let last = 0;
  let emptyT = -10;
  let announced = "";

  let stats = { dealt: 0, taken: 0, perfects: 0, cleared: 0 };
  let player = null;
  let enemy = null;
  let partner = null;
  let corpses = [];
  let act = 1;
  let careerIndex = 0;
  let run = null;
  let meta = window.GS_CAREER.load();
  let prisonerName = "";
  let banked = 0;
  let venue = "pit";
  let hubSheet = null;
  let hubNear = null;
  let streetTarget = null;
  const particles = [];
  const numbers = [];
  const decals = [];
  /* Dev sandbox combat flags — only allocated when ?dev=1 (see dev-sandbox.js). */
  const rwbDev = window.__RWB_DEV_ACTIVE__
    ? { godMode: false, unlimitedStamina: false, autoWin: false }
    : null;

  const key = {};
  const mouse = { wx: 160, wy: 90, aimOk: false, left: false, right: false };
  // One deliberate follow-up, measured on the fight clock. A newer press
  // replaces it. Held attack and guard are independent of this short window.
  const INPUT_WINDOW = 0.14;
  let pending = null;

  let floorCanvas = null;
  let crowdMood = 0; /* -1 boo … 1 roar, for visuals */
  let stands = null;
  let throwArcs = [];
  const crowd = [];
  /* Dense tiered stands — push back rows first so front rows paint over them */
  for (let tier = 3; tier >= 0; tier--) {
    const count = 22 + (3 - tier) * 5;
    for (let i = 0; i < count; i++) {
      crowd.push({
        x: 1 + (i / Math.max(1, count - 1)) * (W - 6) + (tier % 2) * 2.5 + ((i % 3) - 1) * 0.6,
        ph: Math.random() * 6,
        h: 4 + (i % 5) + Math.floor(tier * 0.7),
        odd: i % 2 === 0,
        tint: (i + tier * 2) % 7,
        tier,
        banner: i % 6 === 0,
        torch: i % 9 === 0,
        fist: i % 5 === 1,
      });
    }
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function angDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function damp(v, dt) { return v * Math.exp(-10 * dt); }

  function tryMove(ent, dx, dy) {
    if (!dx && !dy) return;
    let x = ent.x + dx, y = ent.y + dy;
    // Slide along a pillar instead of rejecting an entire axis of movement.
    for (const h of hazards) {
      if (!h.solid) continue;
      const d = Math.hypot(x-h.x,y-h.y), reach = ent.r+h.r;
      if (d >= reach) continue;
      if (!d) return;
      x = h.x + (x-h.x) * (reach+.001) / d;
      y = h.y + (y-h.y) * (reach+.001) / d;
    }
    // Project along the ellipse normal. Radial clamping pulls the fighter
    // sideways when moving into the long, shallow sides of the arena.
    const rx = ARENA.rx-ent.r, ry = ARENA.ry-ent.r;
    for (let i=0;i<3;i++) {
      const u = (x-ARENA.cx)/rx, v = (y-ARENA.cy)/ry;
      const excess = u*u+v*v-1;
      if (excess <= 0) break;
      const nx = u/rx, ny = v/ry;
      const offset = (excess+.000001)/(2*(nx*nx+ny*ny));
      x -= nx*offset;
      y -= ny*offset;
    }
    if (!solidBlock(ent,x,y)) { ent.x=x; ent.y=y; }
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildFloor() {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    const rnd = mulberry32(0x51a7);
    /* Deep void — towering walls drawn live each frame */
    g.fillStyle = "#050308";
    g.fillRect(0, 0, W, H);
    /* Scarred stone-and-sand pit floor */
    for (let ty = 16; ty < H; ty += 6) {
      const ox = ((ty / 6) | 0) % 2 ? 4 : 0;
      for (let tx = -8; tx < W; tx += 9) {
        const cx = tx + ox + 4;
        const cy = ty + 3;
        const nx = (cx - ARENA.cx) / ARENA.rx;
        const ny = (cy - ARENA.cy) / ARENA.ry;
        const e = nx * nx + ny * ny;
        if (e > 1.02) continue;
        const sand = rnd() > 0.55;
        const shade = sand
          ? 38 + Math.floor(rnd() * 20) - e * 12
          : 24 + Math.floor(rnd() * 16) - e * 8;
        const r = (shade + (sand ? 10 : 4)) | 0;
        const gg = (shade + (sand ? 4 : 0)) | 0;
        const b = (shade - (sand ? 6 : 2)) | 0;
        g.fillStyle = "rgb(" + r + "," + gg + "," + b + ")";
        g.fillRect(tx + ox, ty, 8, 5);
        g.fillStyle = "#050308";
        g.fillRect(tx + ox, ty + 5, 8, 1);
        g.fillRect(tx + ox + 7, ty, 1, 5);
        if (rnd() > 0.78) {
          g.fillStyle = "rgba(160,150,140,0.2)";
          g.fillRect(tx + ox + 1, ty + 1, 2, 1);
        }
      }
    }
    /* Deep cracks */
    g.strokeStyle = "rgba(5,3,8,0.9)";
    g.lineWidth = 1;
    for (let i = 0; i < 28; i++) {
      const ax = ARENA.cx - 95 + rnd() * 190;
      const ay = ARENA.cy - 42 + rnd() * 84;
      const nx = (ax - ARENA.cx) / ARENA.rx;
      const ny = (ay - ARENA.cy) / ARENA.ry;
      if (nx * nx + ny * ny > 0.92) continue;
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(ax + (rnd() * 32 - 16), ay + (rnd() * 20 - 4));
      g.lineTo(ax + (rnd() * 20 - 10), ay + (rnd() * 28 - 6));
      g.stroke();
    }
    /* Harsh blood pools */
    function bloodPool(bx, by, rw, rh, a) {
      g.fillStyle = "rgba(90,8,18," + a + ")";
      g.beginPath();
      g.ellipse(bx, by, rw, rh, rnd() * 0.4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(140,16,28," + (a * 0.7) + ")";
      g.beginPath();
      g.ellipse(bx - 2, by - 1, rw * 0.55, rh * 0.5, 0, 0, Math.PI * 2);
      g.fill();
    }
    bloodPool(ARENA.cx - 18, ARENA.cy + 6, 22, 10, 0.55);
    bloodPool(ARENA.cx + 28, ARENA.cy - 8, 16, 8, 0.45);
    bloodPool(ARENA.cx + 8, ARENA.cy + 22, 14, 7, 0.4);
    bloodPool(ARENA.cx - 40, ARENA.cy - 14, 12, 6, 0.35);
    g.fillStyle = "rgba(120,12,24,0.5)";
    for (let i = 0; i < 40; i++) {
      const px = ARENA.cx - 80 + rnd() * 160;
      const py = ARENA.cy - 36 + rnd() * 72;
      const nx = (px - ARENA.cx) / ARENA.rx;
      const ny = (py - ARENA.cy) / ARENA.ry;
      if (nx * nx + ny * ny > 0.85) continue;
      g.fillRect(px | 0, py | 0, 1 + ((rnd() * 3) | 0), 1 + ((rnd() * 2) | 0));
    }
    /* Inner scuff ring */
    g.strokeStyle = "rgba(60,40,30,0.5)";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(ARENA.cx, ARENA.cy, 38, 20, 0.1, 0, Math.PI * 2);
    g.stroke();
    /* Pit rim lip */
    g.strokeStyle = "#1a1418";
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(ARENA.cx, ARENA.cy, ARENA.rx + 1, ARENA.ry + 1, 0, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "#3a343c";
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(ARENA.cx, ARENA.cy, ARENA.rx - 1, ARENA.ry - 1, 0, 0, Math.PI * 2);
    g.stroke();
    floorCanvas = c;
  }

  /* ---------- audio (GS_AUDIO synthesizer + music engine) ---------- */
  let muted = window.GS_AUDIO ? window.GS_AUDIO.isMuted() : false;
  let musicMuted = window.GS_AUDIO && window.GS_AUDIO.isMusicMuted ? window.GS_AUDIO.isMusicMuted() : false;
  let bandCueT = 0;

  function audio() {
    if (window.GS_AUDIO) return window.GS_AUDIO.resume();
    return null;
  }

  function sfx(name, arg) {
    if (window.GS_AUDIO) window.GS_AUDIO.play(name, arg);
  }

  function musicTierForFight() {
    if (act === 1 && !run) return "small";
    if (exhibition) return "big";
    if (riot) {
      const card = riot.cards[riot.round];
      if (riot.round >= 3 || (card && (card.kind === "vesper" || card.final || card.kind === "aelia" || card.kind === "varro"))) return "big";
      return "mid";
    }
    const f = typeof currentCareerFight === "function" ? currentCareerFight() : null;
    if (!f) return "mid";
    if (run && run.fire) return "big";
    if (f.final || f.kind === "aelia" || f.kind === "varro" || f.kind === "vesper" ||
        f.kind === "executioner" || f.kind === "firstLegend" ||
        f.tier === "booked" || f.venue === "finals" || f.venue === "rigged") return "big";
    if (run && run.endless && (run.endlessWave | 0) >= 5) return "big";
    return "mid";
  }

  function arenaKey() {
    if (riot || venue === "riot") return "riot";
    if (venue === "finals" || venue === "rigged") return "finals";
    if (venue === "colosseum") return "colosseum";
    if (venue === "provincial") return "provincial";
    if (venue === "street") return "street";
    return venue || "pit";
  }

  function syncMusicScene(forceRestart) {
    if (!window.GS_AUDIO || !window.GS_AUDIO.setScene) return;
    if (mode === "title" || mode === "codex") {
      window.GS_AUDIO.setScene("title", { restart: !!forceRestart });
    } else if (mode === "hub") {
      window.GS_AUDIO.setScene("town", { arena: "street", restart: !!forceRestart });
    } else if (mode === "intro" || mode === "fight") {
      const tier = musicTierForFight();
      window.GS_AUDIO.setScene("fight", {
        tier: tier,
        arena: arenaKey(),
        liveBand: tier === "big",
        restart: !!forceRestart,
      });
    } else if (mode === "victory" || mode === "judging") {
      window.GS_AUDIO.setScene("victory");
    } else if (mode === "paused") {
      /* duck only — scene stays */
    } else if (mode === "dead" || mode === "mercy" || mode === "rival-fate" || mode === "champion" || mode === "free") {
      window.GS_AUDIO.setScene("title");
    }
  }

  function syncMusicFightState() {
    if (!window.GS_AUDIO || !window.GS_AUDIO.setFightState) return;
    if (mode !== "fight" && mode !== "intro" && mode !== "victory") return;
    window.GS_AUDIO.setFightState({
      hype: hype,
      frenzy: frenzyT > 0,
      tier: musicTierForFight(),
      arena: arenaKey(),
    });
  }

  function showBandCue() {
    const el = $("band-cue");
    if (!el) return;
    /* Wait out the fight intro banner so the cue is readable in the HUD. */
    const delayMs = mode === "intro" ? Math.max(400, Math.round((introT || 1.4) * 1000) + 120) : 180;
    if (showBandCue._timer) clearTimeout(showBandCue._timer);
    showBandCue._timer = setTimeout(() => {
      showBandCue._timer = null;
      if (mode !== "intro" && mode !== "fight") return;
      el.hidden = false;
      bandCueT = 2.6;
    }, delayMs);
  }

  function setMuted(v) {
    muted = !!v;
    if (window.GS_AUDIO) window.GS_AUDIO.setMuted(muted);
    const label = muted ? "SFX off" : "SFX";
    const onLabel = muted ? "SFX off" : "SFX on";
    if ($("btn-mute")) {
      $("btn-mute").textContent = label;
      $("btn-mute").setAttribute("aria-pressed", muted ? "true" : "false");
    }
    if ($("btn-mute-title")) $("btn-mute-title").textContent = onLabel;
    if ($("btn-mute-pause")) $("btn-mute-pause").textContent = onLabel;
  }

  function setMusicMuted(v) {
    musicMuted = !!v;
    if (window.GS_AUDIO && window.GS_AUDIO.setMusicMuted) window.GS_AUDIO.setMusicMuted(musicMuted);
    const label = musicMuted ? "MUSIC off" : "MUSIC";
    const onLabel = musicMuted ? "MUSIC off" : "MUSIC on";
    if ($("btn-music")) {
      $("btn-music").textContent = label;
      $("btn-music").setAttribute("aria-pressed", musicMuted ? "true" : "false");
    }
    if ($("btn-music-title")) $("btn-music-title").textContent = onLabel;
    if ($("btn-music-pause")) $("btn-music-pause").textContent = onLabel;
    if (!musicMuted) syncMusicScene(true);
  }

  /* ---------- fx ---------- */
  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.75);
      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.22 + Math.random() * 0.22,
        max: 0.44,
        color,
        s: Math.random() < 0.3 ? 2 : 1,
        g: 0,
      });
    }
    if (particles.length > 220) particles.splice(0, particles.length - 220);
  }

  function ember(x, y) {
    const palette = frenzyT > 0
      ? ["#ff3db8", "#ffe14a", "#2ef0e0", "#ff2d4a"]
      : ["#ffb15a", "#ff6a32", "#ffe14a", "#ff2d4a"];
    particles.push({
      x: x + (Math.random() * 4 - 2),
      y,
      vx: Math.random() * 8 - 4,
      vy: -10 - Math.random() * 14,
      life: 0.5 + Math.random() * 0.4,
      max: 0.9,
      color: palette[(Math.random() * palette.length) | 0],
      s: Math.random() < 0.35 ? 2 : 1,
      g: -8,
    });
  }

  function floater(x, y, text, color) {
    const str = String(text);
    const big = /CRIT|PARRY|STAGGER|FRENZY|ROARS|THUMBS|SURGE|BREAK|COUNTER|RIPOSTE|WHIFF|SNARE|MEASURED FEINT|FEINT|NEEDLE RIPOSTE|NEEDLE|SHOWBOAT|STOLEN|VETERAN'S BRACE|BRACE|SAND KICK|SAND!|PRIDE'S FURY/i.test(str);
    if (motion && player && y>36 && !(x===ARENA.cx && y<=58) && str!=="!") {
      // Keep callouts off the two silhouettes, especially in close quarters.
      const ref = [player,enemy,partner].filter(Boolean).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
      const numeric = /^\d/.test(str);
      const away = Math.cos(ref.facing)>=0 ? -1 : 1;
      const width = str.length*1.5+3;
      x = clamp(ref.x + away*(numeric ? 21 : 6),width,320-width);
      y = ref.y - (numeric ? 26 : 50);
      for (let lane=0; lane<4; lane++) {
        if (!numbers.some(n=>Math.abs(n.x-x)<width+n.text.length*1.5 && Math.abs(n.y-y)<6.5)) break;
        y-=7;
      }
      y = Math.max(24,y);
    }
    numbers.push({
      x: x + (Math.random() * 6 - 3),
      y,
      text: str,
      color,
      life: big ? 0.95 : 0.75,
      vy: big ? -28 : -22,
      big: !!big,
    });
    if (numbers.length > 18) numbers.shift();
  }

  function pitPoint(ang, radFrac) {
    const f = radFrac == null ? 0.55 : radFrac;
    return {
      x: ARENA.cx + Math.cos(ang) * ARENA.rx * f,
      y: ARENA.cy + Math.sin(ang) * ARENA.ry * f,
    };
  }

  function clampToPit(x, y, pad) {
    const p = pad || 0;
    const rx = Math.max(8, ARENA.rx - p);
    const ry = Math.max(8, ARENA.ry - p);
    const nx = (x - ARENA.cx) / rx;
    const ny = (y - ARENA.cy) / ry;
    const d2 = nx * nx + ny * ny;
    if (d2 <= 1) return { x, y };
    const d = Math.sqrt(d2) || 1;
    return { x: ARENA.cx + (nx / d) * rx, y: ARENA.cy + (ny / d) * ry };
  }

  function splatter(x, y, color) {
    for (let i = 0; i < 5; i++) {
      decals.push({
        x: x + Math.random() * 12 - 6,
        y: y + Math.random() * 8 - 4,
        s: Math.random() < 0.4 ? 2 : 1,
        color,
      });
    }
    if (decals.length > 96) decals.splice(0, decals.length - 96);
  }

  function bump(stop, sh, dirX, dirY) {
    hitstop = Math.max(hitstop, stop);
    const add = reduceMotion ? sh * 0.25 : sh;
    shake = Math.min(1.35, shake + add);
    if (motion) {
      // One impulse with a damped return. Stack simultaneous effects by
      // strength so a roar on top of a heavy hit can't wrench the camera.
      if (joltAge<0.04 && Math.hypot(shakeX,shakeY)>add) return;
      const length = Math.hypot(dirX||0,dirY||0);
      shakeX = length ? dirX*add/length : 0;
      shakeY = length ? dirY*add/length : add;
      joltAge = 0;
      return;
    }
    if (dirX != null && dirY != null) {
      const len = Math.hypot(dirX, dirY) || 1;
      shakeX = (dirX / len) * add;
      shakeY = (dirY / len) * add;
    } else {
      shakeX += (Math.random() - 0.5) * add;
      shakeY += (Math.random() - 0.5) * add;
    }
  }

  function sparkBurst(x, y, ang, n) {
    for (let i = 0; i < n; i++) {
      const a = ang + (Math.random() - 0.5) * 1.4;
      const s = 40 + Math.random() * 70;
      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 20,
        life: 0.18 + Math.random() * 0.18,
        max: 0.36,
        color: Math.random() < 0.5 ? "#fff1c4" : "#e8c070",
        s: Math.random() < 0.4 ? 2 : 1,
        g: 40,
      });
    }
  }

  function sandBurst(x, y, n) {
    for (let i = 0; i < n; i++) {
      particles.push({
        x: x + Math.random() * 8 - 4,
        y: y + Math.random() * 4,
        vx: Math.random() * 40 - 20,
        vy: -8 - Math.random() * 20,
        life: 0.3 + Math.random() * 0.25,
        max: 0.55,
        color: Math.random() < 0.5 ? "#c4a078" : "#8a6848",
        s: 1,
        g: 60,
      });
    }
  }

  function addSwingArc(x, y, facing, range, arc, reverse=false) {
    swingArcs.push({ x, y, facing, range, arc, reverse, life: 0.16, max: 0.16 });
    if (swingArcs.length > 8) swingArcs.shift();
  }

  // A spectator owns the ticket, not either fighter.
  function fighterMods() {
    return run && !spectator ? window.GS_CAREER.combatMods(run, riot ? null : meta) : null;
  }

  function addHype(amount, reason) {
    if (mode !== "fight" && mode !== "intro") return;
    let mul = fighterMods()?.hypeMul || 1;
    if (reason === "hit" || reason === "crit") mul *= player?.weaponProfile?.hype || 1;
    /* Cold Stands after Drusus kill — crowd trust broken for a couple bouts. */
    if (!spectator && !riot && !exhibition && window.GS_STORY?.crowdBetrayalMul) {
      mul *= window.GS_STORY.crowdBetrayalMul() || 1;
    }
    const before = hype;
    hype = Math.min(100, hype + amount * mul);
    crowdMood = Math.min(1, crowdMood + Math.max(0.08, amount * 0.02));
    if (hype >= 100 && before < 100) triggerFrenzy();
    if (reason === "parry" || reason === "crit" || reason === "kill")
      crowdReact(reason === "kill" ? 0.85 : 0.55);
    if (hype >= 45 && time - giftT > 7.5) maybeDropGift();
  }

  /* Rival showboat / crowd steal — hype can move either way mid-bout. */
  function stealHype(amount) {
    if (mode !== "fight" && mode !== "intro") return 0;
    const took = Math.min(hype, Math.max(0, amount | 0));
    hype = Math.max(0, hype - took);
    return took;
  }

  function finishShowboat(e) {
    if (!e || (e.kind!=="drusus" && e.kind!=="cassian")) return;
    if (e.kind==="cassian" && hype>=65) {
      floater(e.x,e.y-38,"OFF SCRIPT","#ff83be");
      staggerEnemy(e,.78);
      return;
    }
    const took = stealHype(14 + Math.round(hype * 0.12));
    e.speedBoostT = Math.max(e.speedBoostT || 0, 2.6);
    e.thinkGap = Math.max(0.1, (e.thinkGap || 0.28) * 0.72);
    floater(e.x, e.y - 40, "SHOWBOAT!", "#d4b45a");
    if (took > 0) floater(player.x, player.y - 28, "-" + took + " HYPE", "#9a9088");
    Crowd.action(stands,"steal");
    crowdReact(0.45);
    bump(0.04, 0.25);
  }

  function interruptShowboat(e) {
    if (!e) return;
    addHype(16, "steal");
    floater(e.x, e.y - 38, "STOLEN!", "#ffe14a");
    floater(player.x, player.y - 26, "+HYPE", "#ffe14a");
    Crowd.action(stands,"steal");
    staggerEnemy(e, 0.95);
    bump(0.06, 0.35, e.x - player.x, e.y - player.y);
  }

  function applySandBlind(dur) {
    player.sandBlindT = Math.max(player.sandBlindT || 0, dur || 0.8);
    sandBurst(player.x, player.y - 4, 16);
    sandBurst(player.x + Math.cos(player.facing) * 10, player.y, 10);
    floater(player.x, player.y - 30, "SAND!", "#c4a078");
    sfx("sandkick");
    bump(0.035, 0.2);
  }

  function audience() {
    const story = (act===1 || mainCareer()) && window.GS_STORY;
    return Crowd.begin({
      act,venue,card:currentCard(),run:riot || exhibition ? null : run,riot:!!riot,
      round:riot ? riot.round : act===1 ? fightIndex : run?.endlessWave || 0,
      style:player.weaponProfile?.id || "gladius",tone:player.reputation,
      st:story && story.getState(),legend:meta,rivals:window.GS_STORY_DATA?.RIVALS,
      cold:mainCareer() && story.crowdCold(),
      bloodGames:mainCareer() && story.arenaAct()==="IV" && story.bloodGamesActive(),
    });
  }

  function respond(cry) {
    if (!cry) return;
    const big = cry.sound==="roar" || cry.sound==="chant";
    if (cry.sound==="boo") crowdMood=-.6;
    else if (cry.sound!=="murmur") crowdReact(big ? .8 : .24);
    if (big && rally) rally.chant=1.65;
    if (big && !reduceMotion && cry.key!=="finish" && shake<.18) bump(0,.18);
    window.GS_AUDIO?.react(cry.sound,cry.priority/7,stands.chant===2);
  }

  function updateAudience(step) {
    if (!stands || !enemy || spectator) return;
    // A fresh wave or a second fighter is still a threat. Don't declare
    // the whole encounter nearly over on the first knockout.
    const foe = waveQueue?.length ? 1 :
      (enemy.hp+(partner?.hp||0))/(enemy.hpMax+(partner?.hpMax||0));
    respond(Crowd.tick(stands,step,player.hp/player.hpMax,foe,hype));
  }

  function debate(finish) {
    const voices=$("voices"), odds=verdict.bloodPercent;
    const left=voices.firstElementChild, right=voices.lastElementChild;
    voices.hidden=false;
    voices.style.setProperty("--blood",odds+"%");
    voices.dataset.vote=verdict.act4Fate?"choice":odds===0?"mercy":odds===100?"blood":"split";
    left.textContent=odds ? "“Blood!”" : "“Let them live!”";
    right.textContent=verdict.act4Fate ? "Your call" : odds===100 ? "Thumbs down" :
      odds===0 ? "Thumbs up" : "“Mercy!”";
    if (verdict.won && verdict.storyRival==="drusus" && !verdict.act4Fate && odds===100) {
      // The golden boy is the one forced kill the public begs us to reverse.
      left.textContent="“Spare him!”";
      right.textContent="Blood sealed";
    }
    if (finish && verdict.won && (stands.comeback || comboHits>=4))
      $("banner-kicker").textContent+=" · "+finish.line;
    if (odds>0 && odds<100) window.GS_AUDIO?.debate(odds);
  }

  function crowdReact(amount, dur) {
    crowdMood = Math.min(1, crowdMood + (amount || 0.4));
    /* Brief visual spike — leaning / fists — without changing controls */
    if (dur) crowdMood = Math.min(1, crowdMood + dur * 0.15);
  }

  function crowdBoo(intensity) {
    crowdMood = Math.max(-1, crowdMood - 0.35);
    if (window.GS_AUDIO && window.GS_AUDIO.boo) window.GS_AUDIO.boo(intensity || 0.5);
    else sfx("empty");
    floater(ARENA.cx, 42, "BOOS", "#9a9088");
  }

  function hasCareerPurse() {
    return !!run && !riot && !exhibition && !spectator;
  }

  function awardCrowdGold(amount) {
    if (!hasCareerPurse()) return;
    run.gold += amount;
    if (bout) bout.crowdGold = (bout.crowdGold || 0) + amount;
    floater(player.x, player.y - 28, "+" + amount, "#ffe14a");
    sfx("coin");
  }

  function crowdReward(fallen, bossy) {
    if (hype < 55 && !bossy) return;
    slowMoT = Math.max(slowMoT, bossy ? 0.9 : 0.45);
    timeScale = bossy ? 0.32 : 0.4;
    if (window.GS_AUDIO && window.GS_AUDIO.impactDuck) window.GS_AUDIO.impactDuck("finisher");
    if (hype >= 70 || bossy) {
      awardCrowdGold(bossy ? 18 + Math.floor(hype / 10) : 8 + Math.floor(hype / 20));
      maybeDropGift();
      if (hype >= 80) maybeDropGift();
    }
    worldFlash = Math.max(worldFlash, 0.85);
    bump(0.08, 0.55);
  }

  function triggerFrenzy() {
    frenzyT = player.favor?.encore ? 9.5 : 6.5;
    hype = 100;
    crowdMood = 1;
    floater(player.x, player.y - 34, "FRENZY", "#ff3db8");
    showBanner("Arena Frenzy", "The crowd owns you", "Faster. Meaner. Louder.", 1.2);
    sfx("frenzy");
    Crowd.action(stands,"frenzy");
    syncMusicFightState();
    bump(0.1, 0.7);
    if (hasPower("rush")) player.hp = Math.min(player.hpMax,player.hp + 24);
    if (run && !spectator) run.frenzyStacks = Math.min(4, (run.frenzyStacks | 0) + 1);
    worldFlash = 1;
    maybeDropGift();
  }

  function maybeDropGift(requested) {
    giftT = time;
    const mods = fighterMods();
    const roll = Math.random();
    let kind = hasCareerPurse() ? "gold" : "stam";
    if (roll < 0.42 * (mods?.giftHealBias || 1)) kind = "heal";
    else if (roll < 0.7) kind = "stam";
    else if (roll < 0.85) kind = "buff";
    if (requested && (requested !== "gold" || hasCareerPurse())) kind = requested;
    const ang = Math.random() * Math.PI * 2;
    const land = pitPoint(ang, 0.25 + Math.random() * 0.55);
    const tx = land.x;
    const ty = land.y;
    /* Throw from a random upper-stand spectator */
    const thrower = crowd[(Math.random() * Math.min(40, crowd.length)) | 0] || { x: ARENA.cx, tier: 0 };
    const sx = thrower.x;
    const sy = 8 + (thrower.tier || 0) * 6;
    gifts.push({
      kind,
      x: sx,
      y: sy,
      ox: sx,
      oy: sy,
      tx,
      ty,
      fly: 0,
      flyDur: 0.55 + Math.random() * 0.25,
      life: 10,
      bob: Math.random() * 4,
      landed: false,
      ring: 0,
    });
    throwArcs.push({ x0: sx, y0: sy, x1: tx, y1: ty, life: 0.6, max: 0.6 });
    if (throwArcs.length > 6) throwArcs.shift();
    floater(sx, sy + 8, "!", kind === "heal" ? "#7dce7a" : kind === "buff" ? "#ff2d4a" : "#ffe14a");
    sfx("gift");
    crowdMood = Math.min(1, crowdMood + 0.15);
  }

  function collectGifts(dt, pickup=true) {
    for (let i = gifts.length - 1; i >= 0; i--) {
      const g = gifts[i];
      g.life -= dt;
      if (g.life <= 0) { gifts.splice(i, 1); continue; }
      /* Arc from stands into the pit */
      if (!g.landed && g.flyDur) {
        g.fly = Math.min(1, (g.fly || 0) + dt / g.flyDur);
        const t = g.fly;
        const lift = motion ? 112*t*(1-t) : Math.sin(t * Math.PI) * 28;
        g.x = g.ox + (g.tx - g.ox) * t;
        g.y = g.oy + (g.ty - g.oy) * t - lift;
        if (t >= 1) {
          g.landed = true;
          g.x = g.tx;
          g.y = g.ty;
          g.ring = 1;
          if (pickup) {
            burst(g.x, g.y, "#ffe14a", 6, 30);
            sfx("gift");
          }
        }
        continue;
      }
      if (g.ring > 0) g.ring = Math.max(0, g.ring - dt * 1.2);
      if (!pickup || !player || !player.alive || !g.landed) continue;
      if (Math.hypot(player.x - g.x, player.y - g.y) > 14) continue;
      if (g.kind === "laurel") {
        player.stam = player.stamMax;
        floater(player.x,player.y-22,"FULL STAMINA","#ffdb64");
      } else if (g.kind === "heal" || g.kind === "rose") {
        player.hp = Math.min(player.hpMax, player.hp + 18);
        floater(player.x, player.y - 22, "+HP", "#7dce7a");
      } else if (g.kind === "stam") {
        player.stam = Math.min(player.stamMax, player.stam + 35);
        floater(player.x, player.y - 22, "+ST", "#2ef0e0");
      } else if (g.kind === "buff" || g.kind === "steel") {
        frenzyT = Math.max(frenzyT, 3.2);
        floater(player.x, player.y - 22, "SURGE", "#ff3db8");
      } else {
        awardCrowdGold(8);
      }
      burst(g.x, g.y, "#ffe14a", 8, 40);
      gifts.splice(i, 1);
      sfx("gift");
      addHype(3, "gift");
    }
  }

  function attackProfile() {
    if (spectator && player && player.attackProf) return player.attackProf;
    if (player?.weaponProfile) return player.weaponProfile;
    const style = fighterMods()?.style;
    if (style) return style;
    return window.GS_CAREER && window.GS_CAREER.STYLES
      ? { ...window.GS_CAREER.STYLES.gladius, stam:ATTACK.stam }
      : { stam: ATTACK.stam, range: ATTACK.range, arc: ATTACK.arc, lock: ATTACK.lock, hitStart: ATTACK.hitStart, hitEnd: ATTACK.hitEnd, total: ATTACK.total, step: 36, special: "bash", specialName: "Shield Bash", specialStam: 28, specialCd: 2.4 };
  }

  function resetArenaFx() {
    motion?.reset();
    joltAge = 1;
    stands = bout = rally = null;
    dare = null;
    arenaEvent = null;
    hazardClock = 2.1;
    releaseControls();
    hitstop = 0;
    particles.length = 0;
    numbers.length = 0;
    decals.length = 0;
    swingArcs.length = 0;
    gifts.length = 0;
    throwArcs.length = 0;
    afterimages.length = 0;
    hype = 0;
    verdict = null;
    frenzyT = 0;
    crowdMood = 0;
    comboHits = 0;
    comboT = 0;
    giftT = time;
    specialCd = 0;
    slowMoT = 0;
    timeScale = 1;
    update._lastCrowd=0;
    if (window.GS_AUDIO) window.GS_AUDIO.setCrowd(0);
  }

  function buildHazards(venueName) {
    hazards = [];
    const spec = window.GS_CAREER && window.GS_CAREER.arenaFor
      ? window.GS_CAREER.arenaFor(venueName || "pit")
      : { hazards: [] };
    const list = (spec && spec.hazards) || [];
    const spots = [
      pitPoint(-2.4, 0.72), pitPoint(-0.7, 0.72), pitPoint(0.7, 0.72),
      pitPoint(2.4, 0.72), pitPoint(Math.PI, 0.55), pitPoint(0, 0.55),
    ].map((p) => clampToPit(p.x, p.y, 14));
    list.forEach((kind, i) => {
      const s = spots[i % spots.length];
      if (kind === "pillar") hazards.push({ kind: "pillar", x: s.x, y: s.y, r: 10, solid: true });
      else if (kind === "brazier") hazards.push({ kind: "brazier", x: s.x, y: s.y, r: 12, burn: 0, heat: 6 });
      else if (kind === "spikes") hazards.push({ kind: "spikes", x: s.x, y: s.y, r: 16, phase: 0, on: false, dmg: 10 });
      else if (kind === "trapdoor") {
        hazards.push({
          kind: "trapdoor", x: s.x, y: s.y, r: 18, phase: i * 0.7, on: false, dmg: 14,
          jammed: false, cycles: 0,
        });
      }
    });
  }

  function solidBlock(ent, nx, ny) {
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (!h.solid) continue;
      if (Math.hypot(nx - h.x, ny - h.y) < ent.r + h.r) return true;
    }
    return false;
  }

  /* ---------- entities ---------- */
  function makePlayer() {
    const body = window.GS_CAREER.legendBody(meta);
    return {
      x: 160, y: 136, r: PLAYER.r, facing: -Math.PI / 2,
      hp: PLAYER.hp, hpMax: PLAYER.hp, stam: PLAYER.stam + body.stam, stamMax: PLAYER.stam + body.stam,
      action: "none", actionT: 0, alive: true,
      vx: 0, vy: 0, iFrames: 0, hitstun: 0, flash: 0,
      armedParry: 0, guardLock: 0, stamDelay: 0,
      attackHit: false, blockStart: -10, walked: 0, hitsLanded: 0, blockHits: 0, perfects: 0, dodgeAvoids: 0,
      swings: [], trail: [],
      slowT: 0, sandBlindT: 0, swingFoe: null, counterT: 0, flurryHit: 0, attackProf: null, specialKind: null,
      dmg: PLAYER.dmg + body.dmgBonus,
      def: body.def,
      speed: PLAYER.speed,
      weaponLook: body.blade
        ? { len: 20, thick: 1, color: "#e4e7ee", edge: "#e8c070" }
        : { len: 18, thick: 1, color: "#e4e7ee", edge: "#2a3038" },
      look: null,
    };
  }

  function applyCareerCombat(p) {
    p.favor = null;
    const mods = window.GS_CAREER.combatMods(run, riot ? null : meta);
    p.weaponProfile = mods.style;
    p.attackProf = p.swingFoe = null;
    p.counterT = p.flowT = p.evadeT = 0;
    p.dmg = mods.dmg;
    p.def = mods.def;
    p.speed = mods.speed;
    p.stamMax = mods.stamMax;
    p.stam = mods.stamMax;
    p.hpMax = mods.hpMax;
    p.hp = Math.max(1, Math.min(mods.hpMax, Math.round(run.hp)));
    p.weaponLook = mods.weaponLook;
    p.look = mods.look;
    /* Story missions: Kaeso returned-kit edge bonus (no sprite changes). */
    if (!riot && !exhibition && window.GS_STORY?.missionBonus) {
      p.dmg += window.GS_STORY.missionBonus().dmg | 0;
    }
    if (riot) prepareRiotFighter(p);
    if (run.oil) run.oil = 0;
  }

  function syncStreetLook() {
    if (!run) return;
    const mods = window.GS_CAREER.combatMods(run, meta);
    player.weaponProfile = mods.style;
    player.look = mods.look;
    player.weaponLook = mods.weaponLook;
    player.hp = run.hp;
    player.hpMax = window.GS_CAREER.hpMax(run);
  }

  function spawnEnemy(kind) {
    const k = KINDS[kind];
    const card = (typeof currentCareerFight === "function") ? currentCareerFight() : null;
    const act5 = !!(card && card.act5);
    /* Act V finale uses fixed HP — Phase 1 stays intentionally trivial. */
    const level = (!act5 && run && !riot && !exhibition && !spectator && !run.endless)
      ? window.GS_CAREER.pressure(run) : 0;
    const mod=card?.kind===kind && card.combatMod ? window.GS_SEATS.combatModifier(card.combatMod) : null;
    const hp = Math.round((k.hp+(mod?.hp||0)) * (1 + level * 0.15));
    const grudge = run?.grudge && run.grudge === run.currentId;
    return {
      kind, sprite: k.sprite, weapon: k.weapon, stage:1, turn:0,
      x: 160, y: ARENA.cy - 18, r: k.r,
      hp, hpMax: hp, level, speed: Math.round((k.speed+(mod?.speed||0))*(grudge?1.12:1)), prefer:k.prefer,
      thinkGap: Math.max(.1,k.think+(mod?.think||0)), combatMod:mod?.id,
      facing: Math.PI / 2, alive: true, enraged: false,
      vx: 0, vy: 0, flash: 0, hitstun: 0,
      pattern: null, phase: 0, phaseT: 0, phaseEntered: false, didHit: false,
      parryOpen: false, thinkT: 0.85, lastPat: null, spinT: 0,
      speedBoostT: 0, prideReady: false,
      legendPhase: kind === "firstLegend" ? 1 : 0,
      mirrorAnswered: false,
    };
  }

  function currentPhase(e) {
    if (!e || !e.pattern) return null;
    return e.pattern.phases[e.phase] || null;
  }

  function startPattern(e, id) {
    const src = PATTERNS[id];
    if (!src) return;
    const phases = src.phases.map((p) => ({
      ...p,
      hit: p.hit ? { ...p.hit } : undefined,
      telegraph: p.telegraph ? { ...p.telegraph } : undefined,
    }));
    if (id==="luciusGuard") {
      e.guardTool=player.lastTool || "attack";
      phases[0].sigCall=e.guardTool==="special"?"READS SPECIAL!":"READS CUT!";
    }
    if (id==="euclidRead" && player.repeatDodge) {
      e.facing=Math.atan2(player.y+Math.sin(player.dodgeDir)*19-e.y,player.x+Math.cos(player.dodgeDir)*19-e.x);
    }
    if (e.combatMod==="showy") {
      const first=phases.find(p=>p.tag==="windup");
      if(first){first.t+=.12;first.flare=Math.max(first.flare||0,.20)}
    }
    if (e.level) {
      phases.forEach(p => {
        if (p.hit?.dmg) p.hit.dmg = Math.round(p.hit.dmg * (1 + e.level * 0.08));
      });
    }
    if (e.kind === "varro" && run && run.rivalHeat) {
      const m = Math.max(0.82, 1 - run.rivalHeat * 0.05);
      phases.forEach((p) => { if (p.tag === "windup") p.t *= m; });
    }
    /* Pride's Fury hits harder the lower Aurelius is — ego scales with blood. */
    if (src.prideFury && e.hpMax) {
      const missing = 1 - clamp(e.hp / e.hpMax, 0, 1);
      const mul = 1 + missing * 0.55;
      phases.forEach((p) => {
        if (p.hit?.dmg) p.hit.dmg = Math.max(1, Math.round(p.hit.dmg * mul));
        if (p.hit?.chip) p.hit.chip = Math.max(1, Math.round(p.hit.chip * mul));
        if (p.hit?.blockStam) p.hit.blockStam = Math.max(1, Math.round(p.hit.blockStam * (1 + missing * 0.25)));
      });
    }
    if (e.enraged && src.scales) {
      phases.forEach((p) => {
        if (p.tag === "windup" || p.tag === "recover") p.t *= 0.8;
        else if (p.tag === "gap") p.t *= 0.88;
      });
    }
    e.pattern = {
      id,
      phases,
      superArmor: !!src.superArmor,
      showboat: !!src.showboat,
      measuredFeint: !!src.measuredFeint,
      needleRiposte: !!(src.needleRiposte || src.valeriaNeedle),
      sandKick: !!src.sandKick,
      veteranBrace: !!src.veteranBrace,
      prideFury: !!src.prideFury,
      mirrorSalute: !!src.mirrorSalute,
    };
    e.phase = 0;
    e.phaseT = 0;
    e.phaseEntered = false;
    e.didHit = false;
    e.spinT = 0;
    if (id !== "stagger") e.lastPat = id;
  }

  function staggerEnemy(e, dur) {
    e.pattern = { id: "stagger", phases: [{ t: dur, tag: "stagger" }], superArmor: false };
    e.phase = 0;
    e.phaseT = 0;
    e.phaseEntered = false;
    e.didHit = false;
    e.parryOpen = false;
    e.flash = 1;
    const ang = Math.atan2(e.y - player.y, e.x - player.x);
    e.vx += Math.cos(ang) * 40;
    e.vy += Math.sin(ang) * 40;
  }

  function killEnemy(which) {
    const fallen = which || enemy;
    if (!fallen || !fallen.alive) return;
    fallen.hp = 0;
    fallen.alive = false;
    motion?.drop(fallen,player);
    fallen.pattern = null;
    burst(fallen.x, fallen.y - 8, "#ff2d4a", 18, 70);
    burst(fallen.x, fallen.y - 12, "#ff3db8", 8, 50);
    sandBurst(fallen.x, fallen.y, 10);
    splatter(fallen.x, fallen.y, "#9a1028");
    bump(0.12, 0.85, fallen.x - player.x, fallen.y - player.y);
    sfx("heavy");
    addHype(18, "kill");
    const bossy = fallen.kind === "boss" || fallen.kind === "aelia" || fallen.kind === "varro" ||
      fallen.kind === "lion" || fallen.kind === "executioner" || fallen.kind === "firstLegend";
    if (bossy) {
      slowMoT = 0.85;
      timeScale = 0.35;
      sfx("horn");
      if (window.GS_AUDIO && window.GS_AUDIO.impactDuck) window.GS_AUDIO.impactDuck("finisher");
      crowdReward(fallen, true);
    } else if (hype >= 55 || comboHits >= 4) {
      if (comboHits >= 4) {
        slowMoT = Math.max(slowMoT, 0.35);
        timeScale = 0.45;
        if (window.GS_AUDIO && window.GS_AUDIO.impactDuck) window.GS_AUDIO.impactDuck("finisher");
      }
      crowdReward(fallen, false);
    }
    Crowd.action(stands,"fall");
    if (fallen === partner) {
      corpses.push(fallen);
      partner = null;
      showBanner("One down", "The other remains", "They came as a pair.", 1.15);
      announce("One falls. One remains.");
      return;
    }
    if (partner && partner.alive) {
      corpses.push(fallen);
      enemy = partner;
      partner = null;
      showBanner("One down", "The other remains", "They came as a pair.", 1.15);
      announce("One falls. One remains.");
      return;
    }
    /* Gauntlet / endless waves */
    if (waveQueue && waveQueue.length) {
      corpses.push(fallen);
      spawnWaveEnemy();
      return;
    }
    stats.cleared += 1;
    if (spectator) {
      settleSpectator("hero");
      return;
    }
    if (dare?.event==="survive") meetDare("survive");
    if (act === 1) {
      banked += [8, 12, 14, 40][fightIndex] || 0;
      if (fightIndex === FIGHTS.length - 1) gateOpen = true;
    }
    judgeBout(true);
  }

  // The HUD and the single roll at knockout use the same whole percentages.
  function bloodChance(won=false) {
    if (spectator) return 0;
    if (won && currentCard()?.act5) return 100;
    // The reprieve covers the player alone.
    if (!won && run && window.GS_BETTING && window.GS_BETTING.activePlay(run)?.type === "dive") return 0;
    return act === 1 ? 100 : Math.round(95 - Math.round(hype) * 35 / 100);
  }

  // A salute costs a short window of vulnerability. Hits interrupt it through
  // the normal hurt state. Only a completed salute pays Hype.
  function sing(amount,event="salute") {
    addHype(amount,"salute");
    Crowd.action(stands,event);
    crowdReact(0.65);
  }

  function playToStands(action) {
    if (!bout || mode !== "fight") return;
    if (!Glory.react(bout,action,comboHits)) return;
    maybeDropGift(bout.crowd.gift);
    sing(10,"gift");
    announce(bout.crowd.name + " throw a gift. " + bout.crowd.prize);
  }

  function openExhibition() {
    // Sparring uses the normal opponent moves without any campaign decisions.
    const cards = ["cassia","decimus","varro"].map(id => ({
      ...window.GS_CAREER.fightById(id), storyRival: null,
    }));
    exhibition = {cards,
      weapon:"arena",selected:0,results:[],wins:0,losses:0,glory:Glory.fresh()};
    const echo = Glory.champion(meta);
    if (echo) exhibition.cards.unshift(echo);
    exhibitionMenu();
  }

  function exhibitionMenu() {
    mode = "codex";
    hideBanner();
    hidePrompt();
    showOverlay("exhibition");
    GloryUI.exhibition(exhibition);
    if (window.GS_AUDIO && window.GS_AUDIO.setPaused) window.GS_AUDIO.setPaused(false);
    syncMusicScene(false);
  }

  function exhibitionChoice(button) {
    if (!exhibition || mode !== "codex" || $("panel-exhibition").hidden) return;
    const {pick,steel,play} = button.dataset;
    if (pick != null && exhibition.cards[pick]) exhibition.selected = Number(pick);
    if (steel && Riot.exhibitionWeapons.some(([key])=>key===steel)) exhibition.weapon = steel;
    if (play == null) return GloryUI.exhibition(exhibition);
    const f = exhibition.cards[exhibition.selected];
    act = 2;
    stats = {dealt:0,taken:0,perfects:0,cleared:0};
    run = window.GS_CAREER.createRun({name:"Challenger",hp:100,gold:0});
    run.glory = exhibition.glory;
    run.weapon = exhibition.weapon;
    run.currentId = f.id;
    player = makePlayer();
    beginCareerFight();
  }

  function finishExhibition() {
    const s = verdict.detail;
    if (s.won) exhibition.wins++;
    else exhibition.losses++;
    exhibition.results[exhibition.selected] = s;
    exhibitionMenu();
  }

  function recordBout(f,won,blood) {
    const detail = {won,blood,side:!!f.side,fire:!!run.fire,seconds:fightTime,
      hp:Math.ceil(player.hp),max:player.hpMax,dare:!!dare?.won,parries:player.perfects,
      blocks:player.blockHits,dodges:bout.evasions,uses:bout.uses,combo:bout.peak,
      hype:Math.round(hype),salutes:bout.salutes};
    verdict.detail = detail;
    if (spectator) return;
    if (exhibition) {
      // Keep only the read for a rematch during this visit. No career rewards.
      if (!f.echo) {
        const practice = {glory:Glory.fresh(),season:1,gold:0};
        practice.glory.records = exhibition.glory.records;
        Glory.settle(practice,f,detail);
        const record = exhibition.glory.records[f.id];
        record.fallen = record.open = false;
      }
      return;
    }

    // Lock wins at knockout too. Keep the live fighter and card intact during
    // the reveal, then adopt the *same* paid snapshot in advance().
    const next = won ? structuredClone(run) : run;
    verdict.receipt = Glory.settle(next,f,detail);
    if (!won) return;
    // Apply fate rewards to the durable winner, not the outgoing arena view.
    const credits = [];
    // Tips and coin pickups were already collected during combat.
    if (bout.crowdGold) credits.push(["Crowd tips",bout.crowdGold]);
    for (const item of Favors.rewards(next,detail.dare)) {
      next.gold += item[1];
      credits.push(item);
    }
    const reward=verdict.act4Fate && window.GS_STORY.rivalFateCopy(f.storyRival,blood);
    if (!verdict.act4Fate || window.GS_STORY_DATA.RIVALS[f.storyRival]) {
      const bonus = blood ? (reward ? Math.max(10,reward.purse || 36) : 10) : reward?.purse || 0;
      if (!blood) next.fans += reward?.fans ?? 2;
      next.gold += bonus;
      if (bonus) credits.push([blood ? "Kill bounty" : "Spare reward", bonus]);
    }
    if (verdict.receipt.bonus) credits.push(["Tavern", verdict.receipt.bonus]);
    const desk=window.GS_BETTING;
    const back = desk?.settleBackYourself(next,true);
    if (back) {
      credits.push(["Bet payout", back.payout]);
      verdict.betLine = " " + back.msg;
    }
    const result = window.GS_CAREER.onWin(next,f,player.hp,player.hpMax,credits);
    next.note = result.note;
    if (desk) {
      const play=desk.activePlay(next);
      if (play?.type==="dive") {
        desk.clearPlay(next);
        verdict.betLine=play.fix && window.GS_STORY.refuseFix()
          ? " You defied the Chair. No hush money. The bookie owes the House."
          : " You won. No dive payout.";
        next.note += verdict.betLine;
      }
      desk.resetPitBets(next);
    }
    if (f.final) next.pendingCrown = true;
    if (f.act5Bout === "executioner") next.pendingVarro = true;
    // Lock the draw with the purse. The last duel leads straight to accession.
    if (f.act5Bout !== "varro") Favors.offer(next);
    verdict.winner = next;
    verdict.purse = result.total;
    verdict.payout = result.payout;
    window.GS_CAREER.saveRun(next);
    // Continue only advances the presentation. Reloading during the vote
    // must keep the same Seat, story win, mission drops, purse and draw.
    window.GS_STORY.noteBout({
      ...f, ...detail, opponent:f.title, fightId:f.id, weapon:next.weapon,
      act4Fate:!!verdict.act4Fate, _fateResolved:!!verdict.act4Fate,
    });
  }

  function rivalFatePending(card) {
    const story = window.GS_STORY;
    return story?.needsAct4FateChoice(card.storyRival) || story?.needsSuccessorFateChoice(card.storyRival);
  }

  function openRivalFateChoice(card) {
    const rid = card.storyRival;
    const copyKill = window.GS_STORY.rivalFateCopy ? window.GS_STORY.rivalFateCopy(rid, true) : null;
    const copySpare = window.GS_STORY.rivalFateCopy ? window.GS_STORY.rivalFateCopy(rid, false) : null;
    const who = window.GS_STORY.getState().champions[rid] || (window.GS_STORY.listRivals && window.GS_STORY.listRivals().find((r) => r.id === rid)) || { name: rid };
    $("rival-fate-kicker").textContent = "Act "+window.GS_STORY.arenaAct()+" · Crowd demands blood";
    $("rival-fate-title").textContent = (who.name || rid) + " · Your call";
    $("rival-fate-odds").textContent = stands?.comeback
      ? "“They nearly killed you!”  ·  “And you’re still standing. Spare them!”"
      : stands?.seed%2 ? "“Take the bounty!”  ·  “Let them walk away!”"
        : "“Finish it!”  ·  “They’ve bled enough!”";
    $("rival-fate-blurb").textContent =
      (copyKill && copyKill.choiceBlurb ? ("Kill: " + copyKill.choiceBlurb + " ") : "Kill: purse, roar, fallen. ") +
      (copySpare && copySpare.choiceBlurb ? ("Spare: " + copySpare.choiceBlurb) : "Spare: a different kind of power.");
    $("btn-rival-kill").textContent = (copyKill && copyKill.btn) || "Kill";
    $("btn-rival-spare").textContent = (copySpare && copySpare.btn) || "Spare";
    $("rival-fate-hint").textContent =
      (copyKill && copyKill.hint) || "Kill marks them fallen. Spare keeps a living edge.";
    const patterns = Object.values(window.GS_ARMORY.weapons).filter(w=>w.rival===rid);
    for (const w of patterns) {
      const button = w.fate==="spared" ? "btn-rival-spare" : "btn-rival-kill";
      $(button).textContent += " · " + w.name;
    }
    if (who.generation && who.generation!=="original") {
      $("rival-fate-blurb").textContent="Kill for 28 denarii or spare for 12. The Brotherhood chest receives the money. Either choice passes the Seat to a new challenger.";
      $("btn-rival-kill").textContent="Kill · 28d";
      $("btn-rival-spare").textContent="Retire · 12d";
      $("rival-fate-hint").textContent="This decision survives your death.";
    }
    mode = "rival-fate";
    showOverlay("rival-fate");
    announce("Crowd demands blood. Spare or kill " + (who.name || rid) + ".");
    syncMusicScene(false);
  }

  function resolveRivalFateChoice(blood) {
    if (mode !== "rival-fate" || !verdict || !verdict.won) return;
    const card = currentCard();
    if (!card || !card.storyRival) return;
    sfx("ui");
    verdict.blood = !!blood;
    verdict.odds = blood
      ? "Hype " + Math.round(hype) + " · Thumbs down · You answer with steel"
      : "Hype " + Math.round(hype) + " · Thumbs down · You spare them anyway";
    verdict.act4Fate = true;
    if (window.GS_STORY && window.GS_STORY.applyAct4Fate) {
      window.GS_STORY.applyAct4Fate(card.storyRival, !!blood);
    }
    hideOverlay();
    if (bout) recordBout(card, true, !!blood);
    mode = "judging";
    verdictT = 0.35;
    const deciding = blood ? "Blood. The stands roar." : "Spare. Brief boos — then a different kind of hush.";
    showBanner(card.title + " down", deciding, verdict.odds, verdictT);
    announce(deciding);
  }

  function judgeBout(won) {
    const card = currentCard();
    let odds = bloodChance(won);
    let blood = odds === 100 || Math.random() * 100 < odds;
    /* Rival fights 1–4: crowd mercy / clinic. Fight 5 Drusus: mandatory kill.
       Act IV rematch: player Spare/Kill choice when the crowd demands blood. */
    let fateChoice = false;
    if (won && mainCareer() && card?.storyRival) {
      if (card.storyRival === "drusus" && window.GS_STORY.outcomeStatus("drusus") === "unresolved") {
        blood = true;
        odds = 100;
      } else if (rivalFatePending(card)) {
        fateChoice = true;
        blood = false;
        odds = 100;
      } else {
        /* Protected bout — champion lives; prisoner would not. */
        blood = false;
        odds = 0;
      }
    }
    const wave = run && run.endless ? run.endlessWave + 1 : 0;
    const finish=Crowd.finish(stands,won,comboHits,hype);
    respond(finish);
    const deciding = (won && card && card.storyRival === "drusus")
      ? "The stands beg… you do not."
      : (won && fateChoice)
        ? "Thumbs down. The crowd demands blood — your call."
        : (won && card && card.storyRival)
          ? "Thumbs rise. The crowd spares them."
          : "Rome decides…";
    verdict = {
      won, blood, wave, bloodPercent: odds,
      odds: "Hype " + Math.round(hype) + " · Blood " + odds + "% · Mercy " + (100 - odds) + "%",
      storyRival: card && card.storyRival || null,
      act4Fate: fateChoice,
    };
    if (fateChoice) {
      mode = "judging";
      releaseControls();
      verdictT = 0.55;
      hidePrompt();
      const subject = card.title + " down";
      showBanner(subject, deciding, "", verdictT);
      debate(finish);
      announce(subject + ". " + deciding);
      syncMusicScene(false);
      /* Open choice UI after the short banner — handled in revealVerdict. */
      return;
    }
    mode = "judging";
    if (bout) recordBout(card,won,blood);
    releaseControls();
    verdictT = wave ? 0.45 : 0.8;
    hidePrompt();
    const subject = won ? (wave ? "Wave " + wave + " cleared" : card.title + " down") : "You fell";
    showBanner(subject, deciding, verdict.odds, verdictT);
    debate(finish);
    announce(subject + ". " + deciding + " " + verdict.odds);
    syncMusicScene(false);

    // Commit the loss now, before the reveal, so a reload cannot reroll it.
    if (!won && !riot && !exhibition && !spectator) {
      const lossLine = applyRivalVictoryLine(card);
      if (blood) {
        if (window.GS_BETTING) {
          const back = window.GS_BETTING.settleBackYourself(run, false);
          if (back && window.GS_STORY) window.GS_STORY.showToast(window.GS_STORY.characterWho("bookie").name, back.msg);
          const play = window.GS_BETTING.activePlay(run);
          if (play) window.GS_BETTING.clearPlay(run);
        }
        bankDeath();
        /* Rival victory taunt sits on the killer line — don't erase the New Prisoner blurb. */
        if (lossLine && $("dead-killer")) {
          $("dead-killer").hidden = false;
          $("dead-killer").textContent = lossLine +
            ($("dead-killer").textContent ? (" — " + $("dead-killer").textContent) : "");
        }
      } else {
        let diveLine = "";
        if (window.GS_BETTING) {
          window.GS_BETTING.resetPitBets(run);
          const dive = window.GS_BETTING.settleDive(run);
          if (dive) diveLine = dive.msg;
          else {
            const back = window.GS_BETTING.settleBackYourself(run, false);
            if (back) diveLine = back.msg;
            const play = window.GS_BETTING.activePlay(run);
            if (play && play.type === "edge") window.GS_BETTING.clearPlay(run);
          }
        }
        window.GS_CAREER.onMercy(run, player.hpMax);
        if (diveLine) {run.note = diveLine;window.GS_CAREER.saveRun(run);}
        if (window.GS_STORY && window.GS_STORY.armStreetCheck) window.GS_STORY.armStreetCheck();
        const base = (wave ? "You fell in wave " + wave + ". " : "") + run.note;
        $("mercy-blurb").textContent = lossLine ? (lossLine + " " + base) : base;
      }
    }
  }

  function applyRivalVictoryLine(card) {
    if (!card || !card.storyRival || !window.GS_STORY || !window.GS_STORY.rivalVictoryLine) return "";
    const row = window.GS_STORY.rivalVictoryLine(card.storyRival);
    if (!row || !row.line) return "";
    // Keep the vote visible. The taunt has its own toast and result line.
    floater(ARENA.cx, 52, (row.name || "RIVAL").toUpperCase(), "#ffe14a");
    if (window.GS_STORY.showToast) {
      window.GS_STORY.showToast(row.name || "Rival", "“" + row.line + "”", {
        kind: "", duration: 4200, portrait: card.storyRival,
      });
    }
    return "“" + row.line + "”";
  }

  function revealVerdict() {
    const { won, blood, wave, odds } = verdict;
    hideBanner();
    if (won && verdict.act4Fate && !verdict._fatePicked && !exhibition && !riot) {
      openRivalFateChoice(currentCard());
      return;
    }
    const dareWon = !!dare?.won;
    const riotBonus = riot && Riot.settle(riot,run,won,dareWon,stats,fightTime);
    if (!won && !exhibition && riot) {
      if (blood) riotMenu("blood");
      else {
        riot.hp = 45;
        riot.saves++;
        riot.streak = 0;
        riotMenu("mercy");
      }
      return;
    }
    if (!won && !exhibition) {
      mode = blood ? "dead" : "mercy";
      window.GS_STORY?.dismissToast();
      window.GS_STORY?.dismissHighBoxFlash(true);
      $(mode + "-odds").textContent = odds;
      showOverlay(mode);
      announce("Crowd verdict. " + (blood ? "Blood. " : "Mercy. ") + $(mode + "-blurb").textContent);
      if (blood) sfx("die");
      syncMusicScene(false);
      return;
    }

    mode = "victory";
    syncMusicScene(false);
    victoryT = wave ? 1.45 : 2.35;
    const storyRival = verdict.storyRival || (currentCard() && currentCard().storyRival) || null;
    const fateCopy = (storyRival && window.GS_STORY && window.GS_STORY.rivalFateCopy)
      ? window.GS_STORY.rivalFateCopy(storyRival, !!blood) : null;
    let call = blood ? "Blood!" : "Mercy!";
    let result;
    if (exhibition) {
      result = (won ? "Victory" : "Defeat") + " · " + Math.ceil(fightTime) + "s · Best chain ×" + bout.peak;
    } else if (riot) {
      const points = Riot.award(riot,blood,player.hp,hype,fightTime,dareWon,riotBonus);
      result = (riot.testing ? "Test · " + Math.round(stats.dealt) + " damage" : "+" + points + " points") +
        " · +" + (40+riotBonus) + " denarii" +
        (riot.round < 4 ? " · +" + Math.min(player.hpMax-Math.ceil(player.hp),blood ? 16 : 34) + " HP" : "");
    } else if (act === 1) {
      result = gateOpen ? "The Pit Boss falls. You are free." : "No mercy in the pit. You advance.";
    } else if (currentCard() && currentCard().act5Bout === "executioner") {
      call = "House beaten!";
      result = "The stands realize you beat Rome's rigged house. Nix leads the roar.";
      floater(ARENA.cx, 48, "NUCLEAR", "#ff2d4a");
      crowdReact(1);
    } else if (currentCard() && currentCard().act5Bout === "varro") {
      call = lastCrown() ? "The last Crown falls!" : "The First Legend falls!";
      result = "“I hope you're stronger than I was.”";
      floater(ARENA.cx, 48, (lastCrown()||"Varro").toUpperCase()+" FALLS", "#ffe14a");
      crowdReact(1);
    } else if (storyRival === "drusus" && blood) {
      call = "Blood!";
      result = "They begged for their golden boy. You answered with steel. Crowd betrayed. +10 denarii.";
      crowdBoo(0.95);
      floater(ARENA.cx, 48, "COLD STANDS", "#9a9088");
    } else if (verdict.act4Fate && storyRival && !window.GS_STORY_DATA.RIVALS[storyRival]) {
      call=blood ? "Blood!" : "Retired";
      result="A new challenger takes the Seat. Brotherhood chest +"+(blood ? 28 : 12)+"d.";
    } else if (verdict.act4Fate && storyRival && fateCopy) {
      const purse = fateCopy.purse | 0;
      if (blood) {
        call = "Blood!";
        result = (fateCopy.banner || "Rome pays for blood.") + " Kill bounty +" + Math.max(10, purse || 36) + " denarii.";
        floater(ARENA.cx, 48, "FALLEN", "#ff2d4a");
        crowdReact(1);
      } else {
        call = "Spare!";
        if (storyRival === "titus" || storyRival === "decimus") crowdBoo(0.55);
        else crowdReact(0.7);
        result = fateCopy.banner || "They live. A different kind of debt.";
        floater(ARENA.cx, 48, "SPARED", "#3ecfcf");
      }
    } else if (storyRival && !blood) {
      call = "Mercy!";
      result = "Thumbs up. The crowd spares them. Clinic next. +2 fans.";
      floater(ARENA.cx, 48, "THUMBS UP", "#3ecfcf");
      crowdReact(1);
    } else if (blood) {
      result = "Rome pays for blood. +10 denarii.";
    } else {
      result = "Your rival lives. +2 fans.";
    }
    if (!verdict.act4Fate && verdict.receipt?.invited) result = "They want a rematch. Visit Rivals. +2 fans.";
    if (verdict.act4Fate) {
      const plan = Object.values(window.GS_ARMORY.weapons).find(w=>w.rival===storyRival && w.fate===(blood?"killed":"spared"));
      if (plan) result += " " + plan.name + " unlocked at the Smith.";
    }
    if (verdict.betLine) result+=verdict.betLine;
    if (verdict.receipt?.receipt) result += " " + verdict.receipt.receipt + ".";
    showBanner("Crowd verdict · " + (wave ? "Wave " + wave : won ? "Victory" : "Defeat"), call, result, victoryT);
    $("banner").dataset.verdict = blood ? "blood" : "mercy";
    $("btn-continue").hidden = false;
    announce("Crowd verdict. " + call + " " + result);
    if (!(storyRival === "drusus" && blood) && !(verdict.act4Fate && !blood && (storyRival === "titus" || storyRival === "decimus"))) {
      crowdReact(1);
    }
  }

  function finishWave() {
    corpses.push(enemy);
    run.endlessWave += 1;
    if (run.endlessWave > (meta.endlessBest | 0)) {
      meta.endlessBest = run.endlessWave;
      window.GS_CAREER.save(meta);
    }
    beginEndlessWave();
  }

  function triggerRivalRage(e) {
    e.enraged = true;
    e.speed = Math.round(e.speed * 1.18);
    startPattern(e, "bossRoar");
    const name = e.kind === "aelia" ? window.GS_CAREER.CHAMPION : window.GS_CAREER.RIVAL;
    showBanner("Enraged", name, e.kind === "aelia" ? "The sun gets meaner." : "He stops performing and starts hunting.", 1.3);
    sfx("roar");
    bump(0.08, 0.6);
    announce(name + " is enraged.");
  }

  function killPlayer() {
    if (!player.alive) return;
    player.alive = false;
    player.hp = 0;
    player.action = "dead";
    motion?.drop(player,enemy || {x:player.x,y:player.y-1});
    bump(0.12, 0.9);
    if (spectator) {
      settleSpectator("foe");
      return;
    }
    judgeBout(false);
  }

  function triggerEnrage(e) {
    e.enraged = true;
    e.speed = 48;
    startPattern(e, "bossRoar");
    showBanner("Enraged", "The Pit Boss", "Faster now. He will spin if you stay close.", 1.35);
    sfx("roar");
    bump(0.08, 0.65);
    announce("The Pit Boss is enraged.");
  }

  function facingEnemy(attacker) {
    const to = Math.atan2(attacker.y - player.y, attacker.x - player.x);
    return Math.abs(angDiff(player.facing, to)) <= 1.2;
  }

  function hitOverlaps(e, hit) {
    const d = Math.hypot(player.x - e.x, player.y - e.y);
    if (hit.shape === "cone") {
      if (d > hit.range + player.r) return false;
      const ang = Math.atan2(player.y - e.y, player.x - e.x);
      return Math.abs(angDiff(ang, e.facing)) <= hit.arc * 0.5;
    }
    if (hit.shape === "circle") return d <= hit.range + player.r;
    if (hit.shape === "lane") {
      const length = hit.length || hit.range || 80;
      const width = hit.width || 14;
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const fx = Math.cos(e.facing);
      const fy = Math.sin(e.facing);
      const along = dx * fx + dy * fy;
      if (along < -player.r || along > length + player.r) return false;
      const across = Math.abs(dx * -fy + dy * fx);
      return across <= width * 0.5 + player.r;
    }
    return false;
  }

  function guardBreak() {
    player.stam = 0;
    player.action = "hurt";
    player.actionT = 0;
    player.hitstun = Math.max(player.hitstun, 0.42);
    player.guardLock = 0.6;
    player.armedParry = 0;
    floater(player.x, player.y - 26, "BREAK", "#ffffff");
    sfx("break");
    bump(0.05, 0.45);
  }

  function hurtPlayer(dmg, srcX, srcY, hitstun, kb) {
    if (!player.alive) return;
    if (rwbDev && rwbDev.godMode && !spectator) return;
    player.evadeT = player.flowT = 0;
    if (spectator && enemy && enemy.dmgMul) dmg = Math.max(1, Math.round(dmg * enemy.dmgMul));
    if (dmg > 0 && player.def) dmg = Math.max(1, Math.round(dmg) - player.def);
    if (dmg > 0 && player.favor) dmg = Favors.absorb(player,dmg);
    player.hp = Math.max(0, player.hp - dmg);
    stats.taken += dmg;
    player.flash = 1;
    player.action = "hurt";
    player.actionT = 0;
    player.hitstun = hitstun;
    player.iFrames = Math.max(player.iFrames, 0.25);
    player.armedParry = 0;
    const ang = Math.atan2(player.y - srcY, player.x - srcX);
    player.vx += Math.cos(ang) * kb;
    player.vy += Math.sin(ang) * kb;
    floater(player.x, player.y - 20, String(Math.round(dmg)), "#ff6a5a");
    burst(player.x, player.y - 10, "#e23b32", 8, 46);
    splatter(player.x, player.y, "#6a1414");
    sfx("hurt");
    bump(dmg >= 18 ? 0.07 : 0.05, dmg >= 18 ? 0.55 : 0.32,player.x-srcX,player.y-srcY);
    if (dmg >= 14 || player.hp / player.hpMax < 0.34) {
      crowdReact(0.55, 0.28);
    }
    const save = player.favor && Favors.rescue(player);
    if (save) {
      floater(player.x,player.y-33,save.toUpperCase(),"#aaffcb");
      burst(player.x,player.y-10,"#aaffcb",14,40);
    }
    if (player.hp <= 0) killPlayer();
  }

  function counterDuration() {
    return COUNTER_WINDOW + (player.weaponProfile?.weaponId === "whisper" ? .6 : 0)
      + (player.favor?.patience ? .45 : 0);
  }

  function perfectEffect(e, staggerTime) {
    motion?.impact(e,player,"parry",1.15);
    player.perfects += 1;
    Crowd.action(stands,"parry");
    playToStands("parry");
    if (bout?.title === "iron") player.hp = Math.min(player.hpMax,player.hp+4);
    stats.perfects += 1;
    player.armedParry = 0;
    player.counterT = counterDuration();
    const f = player.favor;
    if (f?.bastion) f.shielded = true;
    if (f?.wave) {
      f.quake = { x:player.x, y:player.y, life:.32 };
      for (const foe of livingFoes()) {
        if (dist(player,foe) <= 46 + foe.r) foe.quake = true;
      }
    }
    if (player.weaponProfile?.weaponId === "whisper") {
      player.hp = Math.min(player.hpMax,player.hp+5);
    }
    if (player.weaponProfile?.weaponId === "rail") addHype(8,"parry");
    if (player.weaponProfile?.weaponId === "brace") {
      player.stam = Math.min(player.stamMax, player.stam + 6);
    }
    sfx("perfect");
    if (window.GS_AUDIO && window.GS_AUDIO.impactDuck) window.GS_AUDIO.impactDuck("perfect");
    worldFlash = 1;
    bump(0.1, 0.5, e.x - player.x, e.y - player.y);
    sparkBurst((player.x + e.x) / 2, (player.y + e.y) / 2 - 6, Math.atan2(e.y - player.y, e.x - player.x), 10);
    burst((player.x + e.x) / 2, (player.y + e.y) / 2 - 6, "#ffe29a", 12, 55);
    player.stam = Math.min(player.stamMax, player.stam + 8);
    const mods = fighterMods();
    if (mods && mods.perfectStam) player.stam = Math.min(player.stamMax, player.stam + mods.perfectStam);
    addHype(player.reputation==="defiant"?17:12, "parry");
    meetDare("parry");
    if (hasPower("counter")) {
      player.hp = Math.min(player.hpMax,player.hp+12);
      player.stam = player.stamMax;
    }
    if (staggerTime > 0) {
      floater((player.x + e.x) / 2, (player.y + e.y) / 2 - 14, "STAGGER", "#ffe29a");
      staggerEnemy(e, staggerTime);
    } else {
      floater(player.x, player.y - 18, "PARRY", "#2ef0e0");
    }
  }

  function resolveEnemyHit(e, hit) {
    if (!player.alive || mode !== "fight") return;
    if (!hitOverlaps(e, hit)) return;
    if (player.iFrames > 0) {
      if (player.action === "dodge") {
        player.dodgeAvoids += 1;
        player.evadeT = 1.8;
        playToStands("dodge");
        burst(player.x, player.y - 6, "#f6f1e6", 5, 28);
        // One refund per roll, even through a spinning blade or a pair of
        // overlapping strikes. A whiff outside the hit area earns nothing.
        if (!player.evadePaid && !spectator) {
          player.evadePaid = true;
          Crowd.action(stands,"evade");
          if (player.favor?.slip) specialCd = 0;
          if (player.favor?.bait) player.counterT = counterDuration();
          const refund = hasPower("flash") ? 4 : 8;
          player.stam = Math.min(player.stamMax,player.stam+refund);
          floater(player.x,player.y-20,"EVADE +"+refund+" ST","#84fff5");
        }
        addHype(7, "dodge");
        meetDare("evade");
      }
      return;
    }
    const blocking = player.action === "block" && facingEnemy(e) && player.guardLock <= 0;
    // A perfect block is a press in the last moment, not a shield held up the whole windup.
    const perfect = blocking && (time - player.blockStart) <= 0.24 && (time - player.blockStart) >= 0;
    const breakCost = freeActions() ? 0 : 16;
    if (!blocking || (hit.guardbreak && (!perfect || player.stam < breakCost))) {
      motion?.impact(e,player,"hit",(hit.kb||80)/90);
    } else if (!perfect || hit.dirty && !hit.guardbreak) {
      motion?.impact(e,player,"guard",0.8);
    }

    if (hit.guardbreak && blocking) {
      if (perfect && player.stam >= breakCost) {
        player.stam -= breakCost;
        perfectEffect(e, hit.stagger || 0.45);
      } else {
        hurtPlayer(hit.blockDmg ?? 10, e.x, e.y, 0.34, hit.kb || 120);
        if (player.alive) guardBreak();
      }
      return;
    }

    if (hit.dirty && blocking) {
      const dmg = perfect ? (hit.perfectChip ?? 6) : (hit.chip ?? 11);
      player.blockHits += 1;
      Crowd.action(stands,"block");
      if (perfect) sfx("perfect");
      else sfx("block");
      applySnare(hit, true, perfect);
      applySandHit(hit, true, perfect);
      hurtPlayer(dmg, e.x, e.y, perfect ? 0.12 : 0.2, perfect ? 36 : 70);
      if (perfect && hit.stagger && enemy && enemy.alive) staggerEnemy(e, hit.stagger);
      player.armedParry = 0;
      return;
    }

    if (blocking) {
      const chip = perfect ? 0 : (hit.chip || 0);
      const stamCost = perfect ? 0 : blockCost(hit.blockStam ?? 8);
      player.stam = Math.max(0, player.stam - stamCost);
      player.blockHits += 1;
      if (!perfect) Crowd.action(stands,"block");
      if (perfect) {
        if (spectator) pitCall("block");
        if (chip) hurtPlayer(chip, e.x, e.y, 0.08, 24);
        if (player.alive) perfectEffect(e, hit.stagger || 0);
        applySandHit(hit, true, true);
      } else {
        sfx("block");
        burst(player.x + Math.cos(player.facing) * 8, player.y - 10, "#d5dbe6", 6, 32);
        bump(0.03, 0.16);
        floater(player.x, player.y - 18, chip ? "CHIP" : "BLOCK", "#d5dbe6");
        if (chip) hurtPlayer(chip, e.x, e.y, 0.12, (hit.kb || 50) * 0.3);
        else {
          const ang = Math.atan2(player.y - e.y, player.x - e.x);
          player.vx += Math.cos(ang) * 36;
          player.vy += Math.sin(ang) * 36;
        }
        applySnare(hit, true, false);
        applySandHit(hit, true, false);
      }
      if (player.alive && player.stam <= 0 && player.action === "block" && !freeActions()) guardBreak();
      return;
    }

    hurtPlayer(hit.dmg, e.x, e.y, hit.hitstun ?? 0.2, hit.kb ?? 80);
    applySnare(hit, false, false);
    applySandHit(hit, false, false);
  }

  function applySnare(hit, blocked, perfect) {
    if (!hit || !hit.snare || perfect) return;
    const dur = blocked ? hit.snare * 0.45 : hit.snare;
    player.slowT = Math.max(player.slowT || 0, dur);
    floater(player.x, player.y - 28, "SNARE", "#f0c84a");
  }

  function applySandHit(hit, blocked, perfect) {
    if (!hit || !hit.sandBlind) return;
    const dur = perfect ? hit.sandBlind * 0.35 : blocked ? hit.sandBlind * 0.55 : hit.sandBlind;
    applySandBlind(dur);
  }

  function onPlayerHitEnemy(opts) {
    opts = opts || {};
    const e = (player.swingFoe && player.swingFoe.alive) ? player.swingFoe : enemy;
    if (!e || !e.alive || e.revealPending) return;
    const ph = currentPhase(e);
    const readGuard=e.pattern?.id==="luciusGuard";
    if (ph?.tag==="guard" && (readGuard ? (opts.special ? "special" : "attack")===e.guardTool : !opts.special)) {
      motion?.impact(player,e,"guard",0.85);
      sfx("block");
      burst(e.x, e.y - 12, "#9ad0ff", 8, 40);
      floater(e.x, e.y - 26, e.pattern && e.pattern.needleRiposte ? "NEEDLE!" : "COUNTER", "#9ad0ff");
      const cid = ph.counter || (e.kind === "boss" ? "bossCounter" : null);
      if (cid) startPattern(e, cid);
      bump(0.05, 0.3, e.x - player.x, e.y - player.y);
      return;
    }
    const braced = ph?.tag === "brace" && !opts.special;
    const rawArmor = ph?.armor ?? (braced ? .12 : 1);
    const style = player.weaponProfile;
    const effect = style ? window.GS_ARMORY.strike(style,run?.ranks,player,e,dist(player,e),
      comboHits,hype,opts.special,rawArmor) :
      {factor:player.counterT > 0 ? 1.45 : 1, stamina:0, cheer:0, armor:rawArmor};
    if (braced) floater(e.x,e.y-30,"BRACE","#c4a078");
    if (effect.stamina) player.stam = Math.min(player.stamMax,player.stam+effect.stamina);
    if (effect.cheer) addHype(effect.cheer,"combo");
    if (e.snared && e.netT > 0) {
      e.snared = false;
      floater(e.x,e.y-32,"CAUGHT","#6efbff");
    }
    if (style?.id === "curved") player.flowT = 1.15;
    player.evadeT = 0;
    const f = player.favor;
    const strike = f && Favors.strike(player,e,{gold:run.gold,combo:comboHits+1,hype,special:opts.special});
    if (strike?.cooldown) specialCd = Math.max(0,specialCd - strike.cooldown);
    let dmg = Math.round((player.dmg || PLAYER.dmg)*effect.factor);
    if (frenzyT > 0) dmg = Math.round(dmg * 1.35);
    if (player.counterT > 0) {
      player.counterT = 0;
      floater(e.x, e.y - 30, "RIPOSTE", "#ffe29a");
    }
    if (bout?.title === "wolf" && comboHits >= 2) dmg = Math.round(dmg*1.12);
    if (opts.mul) dmg = Math.round(dmg * opts.mul);
    if (hasPower("rage") && player.hp < player.hpMax / 2) dmg = Math.round(dmg * 1.6);
    if (hasPower("spark") && comboHits % 3 === 2) {
      dmg *= 2;
      sparkBurst(e.x,e.y-12,-Math.PI/2,16);
      floater(e.x, e.y-40, "DOUBLE", "#9afcff");
    }
    if (strike) dmg = Math.round(dmg * strike.factor);
    const armor = f?.split && effect.armor < 1 ? (1 + effect.armor) / 2 : effect.armor;
    const skid = armor < 0.95 && !opts.special;
    if (skid) dmg = Math.max(1, Math.round(dmg * armor));
    const critChance = 0.08 + Math.min(0.22, comboHits * 0.04) + (hype >= 80 ? 0.08 : 0);
    const crit = !skid && (strike?.forceCrit || Math.random() < critChance + (strike?.crit || 0));
    motion?.impact(player,e,skid ? "armor":"hit",opts.heavy?1.35:crit?1.15:0.84);
    if (crit) dmg = Math.round(dmg * 1.75);
    if (strike) dmg += strike.extra;
    const wasShowboat = !!(e.pattern && e.pattern.showboat && !e.pattern.superArmor);
    e.hp -= dmg;
    e.flash = 1;
    stats.dealt += dmg;
    if (riot) stats.biggest = Math.max(stats.biggest || 0,dmg);
    player.hitsLanded += 1;
    comboHits += 1;
    comboT = comboWindow();
    if (riot) riot.peak = Math.max(riot.peak, comboHits);
    if (hasPower("red") && !skid) player.hp = Math.min(player.hpMax,player.hp+3);
    Crowd.action(stands,"hit",comboHits);
    playToStands("hit");
    if (opts.special) {
      playToStands("specialHit");
      meetDare("special");
    }
    meetDare("hit");
    meetDare("combo");
    const label = crit ? (dmg + "!") : String(dmg);
    floater(e.x, e.y - 22, crit ? "CRIT" : label, skid ? "#9a9088" : crit ? "#ffe14a" : "#f4efe6");
    if (crit) floater(e.x + 8, e.y - 32, String(dmg), "#ff3db8");
    if (spectator) {
      if (crit) pitCall("crit");
      else if (comboHits >= 4) pitCall("combo");
      else if (opts.heavy || dmg >= 18) pitCall("heavy");
    }
    burst(e.x, e.y - 8, skid ? "#9a9088" : crit ? "#ffe14a" : "#f4efe6", skid ? 3 : crit ? 12 : 7, skid ? 20 : 42);
    if (crit) burst(e.x, e.y - 14, "#ff3db8", 6, 55);
    if (!skid) {
      splatter(e.x, e.y, "#6a1414");
      sparkBurst(e.x, e.y - 6, Math.atan2(e.y - player.y, e.x - player.x), crit ? 8 : 4);
      sandBurst(e.x, e.y, 4);
    }
    sfx(skid ? "skid" : crit ? "crit" : opts.heavy ? "heavy" : "hit");
    bump(skid ? 0.02 : crit ? 0.08 : 0.05, skid ? 0.08 : crit ? 0.45 : 0.3, e.x - player.x, e.y - player.y);
    addHype((skid ? 2 : crit ? 10 : 5) + (f?.chorus ? 2 : 0), crit ? "crit" : "hit");
    if (crit && run && !spectator) {
      const mods = fighterMods();
      const heal = (mods.critHeal || 0) + (f?.pulse ? 4 : 0) + (f?.cautery && e.burnHits ? 3 : 0);
      if (heal) {
        player.hp = Math.min(player.hpMax, player.hp + heal);
        floater(player.x, player.y - 26, "+" + heal, "#7dce7a");
      }
    }
    if (strike?.ignite && e.hp > 0) ignite(e);
    const ang = Math.atan2(e.y - player.y, e.x - player.x);
    const kbMul = opts.kb || (crit ? 1.35 : 1);
    if (ph && (ph.tag === "stagger" || ph.tag === "roar")) {
      e.vx += Math.cos(ang) * 14 * kbMul;
      e.vy += Math.sin(ang) * 14 * kbMul;
    } else if (braced || (e.pattern && e.pattern.superArmor && !opts.special)) {
      e.vx += Math.cos(ang) * 22 * kbMul;
      e.vy += Math.sin(ang) * 22 * kbMul;
    } else {
      const stun = opts.special ? .28 : style?.id==="hammer" ? .22 : .12;
      e.hitstun = Math.max(e.hitstun,stun);
      e.vx += Math.cos(ang) * 100 * kbMul;
      e.vy += Math.sin(ang) * 100 * kbMul;
      if (wasShowboat) {
        interruptShowboat(e);
      } else if (e.pattern && e.pattern.mirrorSalute) {
        floater(e.x, e.y - 36, "MIRROR BROKEN", "#3ecfcf");
        e.mirrorOpen = false;
        e.pattern = null;
        e.hitstun = Math.max(e.hitstun, 0.4);
        addHype(10, "hit");
        sfx("crit");
      } else if (e.pattern && !e.pattern.superArmor) {
        e.pattern = null;
      }
    }
    if ((e.kind === "aurelius" || e.kind === "lucius") && !skid && e.hp > 0) e.prideReady = true;
    checkEnemyHealth(e);
  }

  function checkEnemyHealth(e) {
    if (!e.alive || e.revealPending) return;
    if (e.hp <= 0) {
      if (e.kind === "firstLegend" && (e.legendPhase | 0) < 2) {
        beginVarroReveal(e);
        return;
      }
      killEnemy(e);
      return;
    }
    if (e.kind === "vesper") kingPhase(e);
    else if (e.kind === "boss" && !e.enraged && e.hp <= e.hpMax * 0.45) triggerEnrage(e);
    else if (!e.enraged && e.hp <= e.hpMax * 0.4 && (e.kind === "varro" || e.kind === "aelia")) triggerRivalRage(e);
  }

  function ignite(e) {
    if (!e.burnHits) e.burnT = 1;
    e.burnHits = 3;
    burst(e.x,e.y-10,"#ff8a36",7,34);
  }

  // Resolve indirect damage after enemy movement. A quake can't replace the
  // attacking enemy in the middle of its AI update, or strike a fresh wave.
  function tickFavors(dt) {
    const f = player.favor;
    if (!f) return;
    if (f.quake && (f.quake.life -= dt) <= 0) f.quake = null;
    for (const e of livingFoes()) {
      if (mode !== "fight" || e.revealPending) return;
      let damage = 0, color;
      if (e.quake) {
        e.quake = false;
        damage += 10;
        color = "#ffdd95";
        if (f.wildfire) ignite(e);
      }
      if (e.knifeT > 0 && (e.knifeT -= dt) <= 0) {
        damage += 10;
        color = "#cba9ff";
        if (f.smoke) addHype(6,"knife");
        addSwingArc(e.x,e.y,-Math.PI / 4,13,2);
      }
      if (e.burnHits && (e.burnT -= dt) <= 0) {
        e.burnHits--;
        e.burnT += 1;
        damage += 4;
        color = "#ff903d";
      }
      if (damage) {
        e.hp -= damage;
        stats.dealt += damage;
        if (riot) stats.biggest = Math.max(stats.biggest || 0,damage);
        e.flash = 1;
        floater(e.x,e.y-24,String(damage),color);
        burst(e.x,e.y-8,color,9,34);
        checkEnemyHealth(e);
      }
    }
  }

  function foeInSwing(e, rangeMul, arcMul) {
    if (!e || !e.alive) return false;
    const ap = attackProfile();
    const range = (ap.range || ATTACK.range) * (rangeMul || 1);
    const arc = (ap.arc || ATTACK.arc) * (arcMul || 1);
    const d = dist(player, e);
    if (d > range + e.r) return false;
    const ang = Math.atan2(e.y - player.y, e.x - player.x);
    return Math.abs(angDiff(ang, player.facing)) <= arc * 0.5;
  }

  function basicSwing(ap) {
    // Snapshot both targets before a knockout promotes the partner or spawns
    // the next wave. One swing cannot damage a newly spawned enemy.
    const list = livingFoes().filter(e=>foeInSwing(e)).sort((a,b)=>dist(player,a)-dist(player,b));
    if (!list.length) return;
    player.attackHit = true;
    const cleave = ap.id === "greatsword";
    const previous = player.hitsLanded;
    for (const e of cleave ? list : [list[0]]) {
      player.swingFoe = e;
      onPlayerHitEnemy({heavy:cleave || ap.id==="hammer"});
    }
    if (cleave && run?.ranks.wolf && player.hitsLanded - previous > 1) {
      player.stam = Math.min(player.stamMax,player.stam+8);
    }
  }

  /* ---------- player actions ---------- */
  function emptyNotice(cost) {
    if (time - emptyT < 0.45) return;
    emptyT = time;
    floater(player.x, player.y - 24, "NEED " + cost + " ST", "#e8c070");
    sfx("empty");
  }

  function freeActions() { return frenzyT > 0 && player.favor?.revel; }
  function comboWindow() { return COMBO_WINDOW + (player.favor?.rhythm ? .8 : 0); }
  function blockCost(cost) { return freeActions() ? 0 : player.favor?.brace ? cost / 2 : cost; }
  function dodgeCost() {
    if (freeActions()) return 0;
    return (hasPower("flash") ? DODGE.stam / 2 : DODGE.stam) - (player.favor?.step ? 5 : 0);
  }
  function specialCost(ap) {
    return freeActions() ? 0 : Math.max(0,(ap.specialStam || 28) - (player.favor?.tongs ? 6 : 0));
  }

  function enoughStamina(cost) {
    if (player.stam >= cost) return true;
    if (pending && !spectator) emptyNotice(cost);
    return false;
  }

  function canDodge() {
    if (!player.alive) return false;
    if (player.action === "hurt" || player.action === "dodge" || player.action === "dead") return false;
    if (player.action === "attack" && player.actionT < (player.attackProf?.lock || ATTACK.lock)) return false;
    return enoughStamina(dodgeCost());
  }

  function canBlock() {
    if (!player.alive) return false;
    if (player.action === "hurt" || player.action === "dodge" || player.action === "dead") return false;
    if (player.guardLock > 0) return false;
    if (player.action === "attack" && player.actionT < (player.attackProf?.lock || ATTACK.lock)) return false;
    if (player.stam <= BLOCK.min && player.action !== "block" && !freeActions()) return false;
    return true;
  }

  function beginDodge(inp) {
    const cost = dodgeCost();
    const mag = Math.hypot(inp.mx, inp.my);
    let dir;
    if (inp.dodgeDir != null) dir = inp.dodgeDir;
    else if (mag > 0.2) dir = Math.atan2(inp.my, inp.mx);
    else dir = player.facing + Math.PI;
    pending = null;
    player.stam -= cost;
    player.stamDelay = STAM.delay;
    player.repeatDodge=player.dodgeDir!=null && Math.abs(angDiff(player.dodgeDir,dir))<.55;
    player.dodgeDir = dir;
    player.evadePaid = false;
    Crowd.action(stands,"roll");
    if (player.favor?.fang) player.favor.fangT = 1 + DODGE.dur;
    if (player.favor?.shadow) player.favor.roll = (player.favor.roll || 0) + 1;
    player.facing = dir;
    player.action = "dodge";
    player.actionT = 0;
    player.iFrames = DODGE.iframes + (frenzyT > 0 ? 0.06 : 0);
    player.trail = [];
    sandBurst(player.x, player.y, 5);
    sfx("dodge");
  }

  function beginBlock() {
    if (pending?.move === "block" || (spectator && player.action !== "block")) {
      // Returning to a held guard after a roll or a swing is not a new parry.
      player.blockStart = pending ? pending.until - INPUT_WINDOW : time;
      if (enemy && enemy.parryOpen) player.armedParry = 0.48;
    }
    if (pending?.move === "block") pending = null;
    player.action = "block";
    player.stamDelay = STAM.delay;
  }

  function beginAttack() {
    const ap = attackProfile();
    const cost = freeActions() ? 0 : ap.stam || ATTACK.stam;
    if (!enoughStamina(cost)) return;
    player.stam -= cost;
    player.stamDelay = STAM.delay;
    player.repeatedTool=player.lastTool==="attack";
    player.lastTool="attack";
    Crowd.action(stands,"swing");
    player.action = "attack";
    player.actionT = 0;
    player.attackHit = false;
    player.attackProf = ap;
    player.arcStarted = false;
    player.swings.push(time);
    player.swings = player.swings.filter((t) => time - t < 1.25);
    if (pending?.move === "attack") pending = null;
    if (motion) motion.attack(player);
    else addSwingArc(player.x, player.y, player.facing, ap.range || ATTACK.range, ap.arc || ATTACK.arc);
    sfx("swing");
  }

  function canSpecial() {
    if (!player || !player.alive) return false;
    if (mode !== "fight" && mode !== "intro") return false;
    if (specialCd > 0) return false;
    if (player.action === "hurt" || player.action === "dodge" || player.action === "dead") return false;
    if (player.action === "attack" && player.actionT < (player.attackProf || attackProfile()).lock) return false;
    return enoughStamina(specialCost(attackProfile()));
  }

  function beginSpecial(inp) {
    const ap = attackProfile();
    pending = null;
    player.flurryHit = 0;
    player.action = "special";
    player.actionT = 0;
    updateFacing(inp);
    const mods = fighterMods();
    player.stam -= specialCost(ap);
    player.stamDelay = STAM.delay;
    if (bout) bout.uses++;
    specialCd = (ap.specialCd || 2.4) * (hasPower("fury") ? 0.6 : bout?.title === "king" ? 0.85 : 1);
    player.repeatedTool=player.lastTool==="special";
    player.lastTool="special";
    player.attackHit = false;
    player.specialKind = ap.special || "bash";
    player.specialMul = (mods?.specialMul || 1) * (hasPower("fury") ? 1.25 : 1);
    const sound = { uppercut:"bash", pass:"lunge", net:"swing", circle:"cleave", break:"cleave" };
    sfx(sound[player.specialKind] || player.specialKind);
    addHype(6, "special");
    floater(player.x, player.y - 28, ap.specialName || "SPECIAL", "#e8c070");
  }

  function bossResists(e) {
    return ["boss","aelia","vesper","executioner","firstLegend","varro"].includes(e.kind);
  }

  function specialHit(e,mul,kb,heavy=false) {
    if (!e.alive || e.revealPending) return false;
    const before = player.hitsLanded;
    player.swingFoe = e;
    onPlayerHitEnemy({special:true,mul:mul*(player.specialMul || 1),kb,heavy});
    return e.alive && !e.revealPending && player.hitsLanded > before;
  }

  function stepSpecial(dt) {
    const kind = player.specialKind || "bash";
    player.actionT += dt;
    if (kind === "bash") {
      if (!player.attackHit && player.actionT >= 0.08) {
        player.attackHit = true;
        livingFoes().forEach((e) => {
          if (dist(player, e) > 34) return;
          if (specialHit(e,.85,1.6,true)) staggerEnemy(e,bossResists(e) ? .3 : .75);
        });
        bump(0.08, 0.5);
        sandBurst(player.x + Math.cos(player.facing) * 12, player.y, 8);
      }
      tryMove(player, Math.cos(player.facing) * 40 * dt, Math.sin(player.facing) * 40 * dt);
      if (player.actionT >= 0.32) player.action = "none";
    } else if (kind === "lunge") {
      tryMove(player, Math.cos(player.facing) * 220 * dt, Math.sin(player.facing) * 220 * dt);
      player.iFrames = Math.max(player.iFrames, 0.12);
      if (!player.attackHit && player.actionT >= 0.06) {
        const targets = livingFoes().filter(e=>foeInSwing(e,1.35,.7) || foeInSwing(e,.93,3.6));
        if (targets.length) {
          player.attackHit = true;
          addSwingArc(player.x,player.y,player.facing,41,3.06);
          for (const e of targets) specialHit(e,1.35,1.45,true);
        }
      }
      if (player.actionT >= 0.28) player.action = "none";
    } else if (kind === "net") {
      if (!player.attackHit && player.actionT >= .14) {
        player.attackHit = true;
        const e = livingFoes().filter(t=>dist(player,t)<=58 && foeInSwing(t,1.6,1))
          .sort((a,b)=>dist(player,a)-dist(player,b))[0];
        if (e) {
          e.netT = bossResists(e) ? 1.1 : 2.4;
          e.snared = true;
          if (player.favor?.brand) ignite(e);
          floater(e.x,e.y-29,"NETTED","#71f7ff");
          meetDare("special");
          playToStands("specialHit");
        }
      }
      if (player.actionT >= .38) player.action = "none";
    } else if (kind === "circle") {
      if (!player.attackHit && player.actionT >= .26) {
        player.attackHit = true;
        const targets = livingFoes().filter(e=>dist(player,e)<=46+e.r);
        const previous = player.hitsLanded;
        for (const e of targets) specialHit(e,1.5,1.7,true);
        if (player.hitsLanded-previous > 1 && run?.ranks.wolf) player.stam = Math.min(player.stamMax,player.stam+8);
        addSwingArc(player.x,player.y,player.facing,46,Math.PI*2);
        bump(.1,.7);
      }
      if (player.actionT >= .72) player.action = "none";
    } else if (kind === "pass") {
      if (player.actionT < .22) {
        tryMove(player,Math.cos(player.facing)*195*dt,Math.sin(player.facing)*195*dt);
        player.iFrames = Math.max(player.iFrames,.07);
      }
      if (!player.attackHit && player.actionT >= .06) {
        const e = livingFoes().find(t=>foeInSwing(t,1.08,1.2));
        if (e) {
          player.attackHit = true;
          specialHit(e,1.55,.65);
          addSwingArc(player.x,player.y,player.facing,32,2.45,true);
        }
      }
      if (player.actionT >= .34) player.action = "none";
    } else if (kind === "uppercut") {
      if (!player.attackHit && player.actionT >= .1) {
        player.attackHit = true;
        const e = livingFoes().find(t=>foeInSwing(t,1.24,1.2));
        const chained = comboHits >= 2;
        if (e && specialHit(e,chained ? 2.4 : 1.65,1.35,true) && chained) {
          staggerEnemy(e,bossResists(e) ? .25 : .65);
          floater(e.x,e.y-30,"LIFT","#ffdf72");
        }
        addSwingArc(player.x,player.y,player.facing,22,1.1,true);
      }
      if (player.actionT >= .32) player.action = "none";
    } else if (kind === "flurry") {
      const beats = [0.05, 0.12, 0.2];
      beats.forEach((t, i) => {
        if (player.flurryHit > i) return;
        if (player.actionT >= t) {
          player.flurryHit = i + 1;
          const list = livingFoes().filter((e) => foeInSwing(e, 1.05, 1.15));
          if (list.length) {
            specialHit(list[0],.55,.7);
          }
          addSwingArc(player.x, player.y, player.facing + (i - 1) * 0.35, 26, 2.1, i===1);
        }
      });
      if (player.actionT >= 0.36) player.action = "none";
    } else if (kind === "break" || kind === "cleave") {
      if (player.actionT < 0.16) {
        /* wind */
      } else if (!player.attackHit) {
        player.attackHit = true;
        livingFoes().forEach((e) => {
          if (!foeInSwing(e, 1.2, 1.3)) return;
          if (specialHit(e,1.45,1.6,true) && kind === "break") {
            e.crackT = run?.ranks.iron ? 4 : 3;
            staggerEnemy(e,bossResists(e) ? .32 : .78);
            floater(e.x,e.y-30,"ARMOR BREAK","#ffc565");
          }
        });
        bump(0.12, 0.7);
        sandBurst(player.x, player.y, 12);
        addSwingArc(player.x, player.y, player.facing, 38, 2.3);
        shake = Math.min(1.35, shake + 0.4);
      }
      if (player.actionT >= 0.48) player.action = "none";
    } else {
      player.action = "none";
    }
  }

  function updateFacing(inp) {
    if (player.action === "dodge" || player.action === "hurt" || player.action === "dead") return;
    if ((player.action === "attack" || player.action === "special") && player.actionT >= .04) return;
    let ang = null;
    if (inp.aimOk) {
      // Sprites rise above their ground colliders. A click on a fighter's
      // torso should aim at that fighter, including one directly below us.
      const onBody = e => e?.alive && Math.abs(inp.aimX-e.x) <= e.r &&
        inp.aimY <= e.y && inp.aimY >= e.y - (e.r*2.5);
      const target = onBody(partner) && (!onBody(enemy) || partner.y > enemy.y) ? partner :
        onBody(enemy) ? enemy : null;
      ang = target ? Math.atan2(target.y-player.y,target.x-player.x)
        : Math.atan2(inp.aimY-player.y,inp.aimX-player.x);
    }
    else {
      const near = nearestFoe();
      if (near) ang = Math.atan2(near.y - player.y, near.x - player.x);
    }
    if (ang == null) return;
    player.facing = ang;
  }

  function applyMove(inp, dt, mul) {
    const mag = Math.hypot(inp.mx, inp.my);
    if (mag < 0.12 || !player.alive) return;
    const sp = (player.speed || PLAYER.speed) * (player.slowT > 0 ? 0.45 : 1) * mul;
    const x=player.x, y=player.y;
    tryMove(player, (inp.mx / mag) * sp * dt, (inp.my / mag) * sp * dt);
    const travel = Math.hypot(player.x-x,player.y-y);
    if (travel < .001) return;
    player.moving = true;
    player.walked += travel;
    if (Math.random() < dt * 8) {
      particles.push({
        x: player.x, y: player.y, vx: 0, vy: 0,
        life: 0.25, max: 0.25, color: "#6a5038", s: 1, g: 0,
      });
    }
  }

  function stepPlayer(inp, dt) {
    player.moving = false;
    player.iFrames = Math.max(0, player.iFrames - dt);
    player.flash = Math.max(0, player.flash - dt * 7);
    const recovery = player.favor?.salts ? dt * 2 : dt;
    player.slowT = Math.max(0, (player.slowT || 0) - recovery);
    player.sandBlindT = Math.max(0, (player.sandBlindT || 0) - recovery);
    player.armedParry = Math.max(0, player.armedParry - dt);
    player.guardLock = Math.max(0, player.guardLock - dt);
    player.hitstun = Math.max(0, player.hitstun - recovery);
    if (player.favor?.fangT > 0) player.favor.fangT -= dt;
    player.counterT = Math.max(0, (player.counterT || 0) - dt);
    player.evadeT = Math.max(0,(player.evadeT || 0)-dt);
    player.flowT = Math.max(0,(player.flowT || 0)-dt);
    player.vx = damp(player.vx, dt);
    player.vy = damp(player.vy, dt);
    tryMove(player, player.vx * dt, player.vy * dt);
    specialCd = Math.max(0, specialCd - dt);

    if (!player.alive) return;
    updateFacing(inp);

    if (rally && mode === "fight") {
      rally.saluteCd = Math.max(0,rally.saluteCd-dt);
      rally.chant = Math.max(0,rally.chant-dt);
      if (inp.salute && !rally.saluteCd && player.action === "none") {
        pending = null;
        rally.saluteCd = 9;
        player.action = "salute";
        player.actionT = 0;
        player.iFrames = 0;
      }
    }
    if (player.action === "salute") {
      player.actionT += dt;
      if (player.actionT >= 0.65) {
        player.action = "none";
        rally.salutes++;
        if (player.favor?.toast) player.stam = Math.min(player.stamMax,player.stam + 20);
        sing((bout?.title === "star" ? 35 : 20) + (player.favor?.toast ? 8 : 0));
        /* Answer Varro's Mirror Salute mid-windup with Q. */
        if (enemy && enemy.alive && enemy.mirrorOpen) {
          enemy.mirrorAnswered = true;
          floater(player.x, player.y - 34, "ANSWERED", "#3ecfcf");
          floater(enemy.x, enemy.y - 34, "CONTESTED", "#ffe14a");
        }
        /* Act III foreshadow: High Box may silently mirror a marble Q salute. */
        if (!riot && !exhibition && window.GS_STORY?.noteSalute) {
          const cf = (typeof currentCareerFight === "function") ? currentCareerFight() : null;
          window.GS_STORY.noteSalute({
            venue: venue,
            tier: cf && cf.tier,
            match: cf && cf.match,
            final: !!(cf && cf.final),
            hype: Math.round(hype),
            salutes: rally.salutes,
          });
        }
      }
    } else if (player.action === "dodge") {
      const spd = DODGE.speed * (frenzyT > 0 ? 1.15 : 1);
      // Cover the same distance on every display. Push off quickly and ease
      // back onto the feet instead of stopping at full speed.
      const from = player.actionT / DODGE.dur;
      const to = Math.min(1, (player.actionT + dt) / DODGE.dur);
      const travel = spd * DODGE.dur * (to-from) * (1 + .45*(1-from-to));
      tryMove(player, Math.cos(player.dodgeDir) * travel, Math.sin(player.dodgeDir) * travel);
      if (player.favor?.shadow) {
        for (const e of livingFoes()) {
          if (e.knifeRoll === player.favor.roll || dist(player,e) > player.r + e.r - 2) continue;
          e.knifeRoll = player.favor.roll;
          e.knifeT = .25;
          burst(e.x,e.y-12,"#cba9ff",6,28);
        }
      }
      if (!motion) {
        player.trail.push({ x: player.x, y: player.y, a: 0.35 });
        if (player.trail.length > 7) player.trail.shift();
        afterimages.push({ x: player.x, y: player.y, life: 0.22, facing: player.facing });
        if (afterimages.length > 12) afterimages.shift();
      }
      player.actionT += dt;
      if (player.actionT >= DODGE.dur) player.action = "none";
    } else if (player.action === "special") {
      stepSpecial(dt);
    } else if (player.action === "hurt") {
      player.actionT += dt;
      if (player.hitstun <= 0) player.action = "none";
    } else if (inp.special && canSpecial()) {
      beginSpecial(inp);
    } else if (inp.dodge && canDodge()) {
      beginDodge(inp);
    } else if (player.action === "attack") {
      const ap = player.attackProf || attackProfile();
      const t = player.actionT;
      const contact = Math.min(t+dt,ap.hitEnd) - Math.max(t,ap.hitStart);
      if (contact > 0) {
        const step = (ap.step || 36) * (frenzyT > 0 ? 1.1 : 1) * contact;
        tryMove(player, Math.cos(player.facing) * step, Math.sin(player.facing) * step);
        if (motion && !player.arcStarted) {
          player.arcStarted = true;
          addSwingArc(player.x,player.y,player.facing,ap.range,ap.arc,motion.strike(player));
        }
        if (!player.attackHit) basicSwing(ap);
      }
      const freedom = ap.id === "hammer" || ap.id === "greatsword" ? .28 :
        ["dual","curved","fists"].includes(ap.id) ? .66 : .42;
      // Keep the weapon's committed movement during contact. Give the
      // fighter their full stride back progressively during recovery.
      const recover = clamp((t-ap.lock)/(ap.total-ap.lock),0,1);
      applyMove(inp,dt,freedom + (1-freedom)*recover*recover);
      player.actionT += dt;
      if (player.action === "attack" && player.actionT >= (ap.lock || ATTACK.lock)) {
        if (inp.special && canSpecial()) beginSpecial(inp);
        else if (inp.dodge && canDodge()) beginDodge(inp);
        else if (inp.block && canBlock()) { beginBlock(); updateFacing(inp); }
      }
      if (player.action === "attack" && player.actionT >= (ap.total || ATTACK.total)) {
        player.action = "none";
        if (inp.attack && !inp.block && (mode === "fight" || mode === "intro")) {
          updateFacing(inp);
          beginAttack();
        }
      }
    } else if (inp.block && canBlock()) {
      beginBlock();
      applyMove(inp, dt, 0.55);
      player.stam -= blockCost(BLOCK.drain) * dt;
      if (player.stam <= 0 && !freeActions()) guardBreak();
    } else {
      if (player.action === "block") player.action = "none";
      applyMove(inp, dt, frenzyT > 0 ? 1.12 : 1);
      if (inp.attack) beginAttack();
    }

    if (player.stamDelay > 0) player.stamDelay -= dt;
    else if (player.action !== "block" && player.action !== "dodge" && player.action !== "attack" && player.action !== "special") {
      /* High Hype momentum: faster stamina recovery (Frenzy stacks on top) */
      const hypeMul = hype >= 80 ? 1.22 : hype >= 55 ? 1.1 : 1;
      const frenzyMul = frenzyT > 0 ? 1.25 : 1;
      const regen = STAM.regen * (player.favor?.breath ? 1.25 : 1);
      player.stam = Math.min(player.stamMax, player.stam + regen * hypeMul * frenzyMul * dt);
    }
    if (rwbDev && rwbDev.unlimitedStamina) player.stam = player.stamMax;
    player.stam = clamp(player.stam, 0, player.stamMax);
  }

  /* ---------- enemy AI ---------- */
  function onPhaseEnter(e, ph) {
    /* Keep rival callouts and effects in sync with the phase change. */
    if (ph && ph.sigCall) {
      floater(e.x, e.y - 36, ph.sigCall, ph.sigColor || "#ffe14a");
      if (ph.sigSfx) sfx(ph.sigSfx);
    } else if (ph && ph.feintCall && e && (e.kind === "quintus" || e.kind === "firstLegend")) {
      floater(e.x, e.y - 36, "FEINT!", e.kind === "firstLegend" ? "#ffe14a" : "#e8c070");
      sfx("feint");
    }
    if (ph && ph.mirrorWindup && e) {
      if(act5RivalPerks().veteranKeepsake)floater(ARENA.cx,38,"DECIMUS · Q","#ffe14a");
      e.mirrorAnswered = false;
      e.mirrorOpen = true;
      floater(e.x, e.y - 44, "ANSWER WITH Q?", "#ffe14a");
    }
    if (ph && ph.mirrorSteal && e) {
      e.mirrorOpen = false;
      if (e.mirrorAnswered) {
        floater(e.x, e.y - 36, "CONTESTED!", "#3ecfcf");
        const buckle=act5RivalPerks().veteranKeepsake;
        addHype(buckle ? 14 : 8, "salute");
        e.hitstun = Math.max(e.hitstun, buckle ? .6 : .35);
        e.pattern = null;
        e.thinkT = 0.4;
        Crowd.action(stands,"steal");
      } else {
        const stolen = Math.min(28, Math.max(12, Math.round(hype * 0.35)));
        hype = Math.max(0, hype - stolen);
        e.speedBoostT = Math.max(e.speedBoostT || 0, 3.2);
        floater(e.x, e.y - 36, "HYPE STOLEN", "#ff2d4a");
        floater(ARENA.cx, 48, e.previousCrown?"CROWN":"VAR-RO", "#ffe14a");
        Crowd.action(stands,"turn");
      }
    }
    if (ph && ph.showboatFinish) finishShowboat(e);
    if (ph && ph.tag === "strike" && ph.hit && ph.hit.sandBlind) {
      sandBurst(e.x, e.y, 12);
      sandBurst(e.x + Math.cos(e.facing) * 14, e.y + Math.sin(e.facing) * 8, 10);
    }
    if (ph.tag === "strike" || ph.tag === "spin") motion?.strike(e);
    if (ph.tag === "strike" && ph.hit && !ph.hit.persist) {
      e.didHit = true;
      resolveEnemyHit(e, ph.hit);
    }
    if (ph.lunge) tryMove(e, Math.cos(e.facing) * ph.lunge, Math.sin(e.facing) * ph.lunge);
  }

  function tickPattern(e, dt) {
    if (!e.pattern) return;
    const pat = e.pattern;
    const ph = pat.phases[e.phase];
    if (!ph) { e.pattern = null; return; }
    if (!e.phaseEntered) {
      e.phaseEntered = true;
      onPhaseEnter(e, ph);
      if (e.pattern !== pat) return;
    }
    if (ph.tag === "windup" && e.phaseT < (ph.track ?? 0)) {
      e.facing = Math.atan2(player.y - e.y, player.x - e.x);
    }
    if (ph.tag === "spin") {
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = (ph.move || 0) * (e.enraged ? 1.2 : 1);
      tryMove(e, (dx / d) * sp * dt, (dy / d) * sp * dt);
      e.facing += dt * 12;
      e.spinT += dt;
      const every = ph.tick || 0.34;
      if (e.spinT >= every) {
        e.spinT -= every;
        if (ph.hit && player.alive) resolveEnemyHit(e, ph.hit);
      }
    }
    if (ph.move && ph.tag === "strike") {
      const distance = ph.move * Math.min(dt,ph.t-e.phaseT);
      tryMove(e, Math.cos(e.facing) * distance, Math.sin(e.facing) * distance);
      if (ph.hit && ph.hit.persist && !e.didHit && hitOverlaps(e, ph.hit)) {
        e.didHit = true;
        resolveEnemyHit(e, ph.hit);
      }
    }
    /* Titus Sand Kick / range reset — back off during recover after the grit spray. */
    if (ph.retreat && (ph.tag === "recover" || ph.tag === "gap")) {
      const ang = Math.atan2(e.y - player.y, e.x - player.x);
      tryMove(e, Math.cos(ang) * ph.retreat * dt, Math.sin(ang) * ph.retreat * dt);
      e.facing = Math.atan2(player.y - e.y, player.x - e.x);
    }
    const remain = ph.t - e.phaseT;
    e.parryOpen = !!(ph.tag === "windup" && ph.flare && remain <= ph.flare);
    e.phaseT += dt;
    if (e.pattern !== pat) return;
    if (e.phaseT >= ph.t) {
      e.phase += 1;
      e.phaseT = 0;
      e.phaseEntered = false;
      e.didHit = false;
      e.parryOpen = false;
      if (e.phase >= pat.phases.length) {
        e.pattern = null;
        e.thinkT = e.speedBoostT > 0 ? 0.06 : e.combatMod==="patient" ? .24:e.combatMod==="aggressive" ? .1:.16;
      }
    }
  }

  function pickBoss(e) {
    if (!e.lastPat) return "bossCleave";
    const d = dist(e, player);
    const bag = [];
    const add = (id, w) => { if (w > 0) bag.push({ id, w }); };
    add("bossCleave", 5);
    add("bossCharge", d > 52 ? 5 : 2);
    if (e.hp <= e.hpMax * 0.72) add("bossSlam", 4);
    if (e.enraged) add("bossWhirl", 4);
    if (player.action === "block") {
      add("bossCharge", 4);
      if (e.hp <= e.hpMax * 0.72) add("bossSlam", 3);
    }
    const recent = player.swings.filter((t) => time - t < 1.2).length;
    if (recent >= 3 && d < 44) add("bossGuard", 9);
    else add("bossGuard", 1.2);
    if (e.lastPat && bag.length > 1) {
      bag.forEach((b) => { if (b.id === e.lastPat) b.w *= 0.25; });
    }
    let total = 0;
    bag.forEach((b) => { total += b.w; });
    let r = Math.random() * total;
    for (let i = 0; i < bag.length; i++) {
      r -= bag[i].w;
      if (r <= 0) return bag[i].id;
    }
    return "bossCleave";
  }

  function choosePattern(e) {
    if (e.read && e.readTurn++ % 4 === 0) return e.read.pattern;
    if (e.echo) {
      const moves = Glory.echoMoves[e.echo];
      if (!e.enraged && e.hp <= e.hpMax / 2) {
        e.enraged = true;
        e.speed += 10;
        floater(e.x,e.y-32,"SECOND WIND","#ffdb64");
        return "bossWhirl";
      }
      return moves[e.turn++ % moves.length];
    }
    if (e.kind === "vesper") return Riot.attack(e,dist(e,player));
    if (e.kind === "prisoner") return "prisonerSwing";
    if (e.kind === "brute") return "bruteSlam";
    if (e.kind === "hound") return "houndLunge";
    if (e.kind === "boss") return pickBoss(e);
    return window.GS_CAREER.pick(e, {
      hype,repeating:player.repeatDodge,repeatedTool:player.repeatedTool,
      dist: dist(e, player),
      blocking: player.action === "block",
      swings: player.swings.filter((t) => time - t < 1.2).length,
      hp: e.hpMax ? e.hp / e.hpMax : 1,
    });
  }

  function think(e, dt) {
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.facing = Math.atan2(dy, dx);
    if (e.speedBoostT > 0) e.speedBoostT -= dt;
    const sp = e.speed * (e.speedBoostT > 0 ? 1.12 : 1);
    // A ranged rival must close the gap before using a learned melee counter.
    // If the player keeps running, switch back to the regular rotation.
    const counter = e.read && e.readTurn % 4 === 0;
    const range = counter ? (e.read.pattern === "vetLunge" ? 45 : 22) : e.prefer;
    if (d > range + 3) tryMove(e, (dx / d) * sp * dt, (dy / d) * sp * dt);
    else if (d < range - 16) tryMove(e, (-dx / d) * sp * 0.65 * dt, (-dy / d) * sp * 0.65 * dt);
    else if (e.kind === "hound" || e.kind === "lion") tryMove(e, (-dy / d) * sp * dt, (dx / d) * sp * dt);
    e.thinkT -= dt;
    if (e.thinkT > 0) return;
    if (counter && d > range + 4) {
      if (e.thinkT > -1.45) return;
      e.readTurn++;
    }
    startPattern(e, choosePattern(e));
  }

  function updateOneFoe(e, dt) {
    if (!e) return;
    if (e.crackT > 0) e.crackT = Math.max(0,e.crackT-dt);
    if (e.netT > 0) {
      e.netT = Math.max(0,e.netT-dt);
      if (!e.netT) e.snared = false;
      dt *= bossResists(e) ? .75 : .5;
    }
    e.flash = Math.max(0, e.flash - dt * 8);
    e.vx = damp(e.vx, dt);
    e.vy = damp(e.vy, dt);
    tryMove(e, e.vx * dt, e.vy * dt);
    if (!e.alive) return;
    if (e.hitstun > 0) {
      e.hitstun -= dt;
      return;
    }
    if (mode !== "fight") {
      e.facing = Math.atan2(player.y - e.y, player.x - e.x);
      return;
    }
    if (e.pattern) tickPattern(e, dt);
    else think(e, dt);
  }

  function updateEnemy(dt) {
    // Keep ally interventions on the bout clock so a checkpoint also restores
    // any help that hasn't arrived yet.
    if (enemy?.titusIn > 0 && (enemy.titusIn -= dt) <= 0) {
      floater(ARENA.cx, 52, "TITUS · BLIND SPOT", "#ff3db8");
      window.GS_STORY.showToast("Titus", "From the grates — his left after the slam! Take the opening!",
        { duration: 4000 });
      enemy.titusTip = true;
    }
    if (enemy?.sabinaIn > 0 && (enemy.sabinaIn -= dt) <= 0) {
      floater(ARENA.cx, 64, "SABINA · STEADY", "#7ef0f0");
      window.GS_STORY.showToast("Sabina", "She watches from the rail. One crisp look. Your nerve holds.",
        { duration: 3800 });
      hype = Math.min(100, hype + 12);
    }
    if (enemy) updateOneFoe(enemy, dt);
    if (partner) updateOneFoe(partner, dt);
  }

  function pushApart(a, b) {
    if (!a || !b) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const min = a.r + b.r - 1;
    if (d >= min) return;
    const push = (min - d) / 2;
    const nx = d ? dx / d : 1;
    const ny = d ? dy / d : 0;
    tryMove(a,-nx*push,-ny*push);
    tryMove(b,nx*push,ny*push);
  }

  function separate() {
    if (player.action !== "dodge" || !player.favor?.shadow) {
      if (enemy) pushApart(player, enemy);
      if (partner && partner.alive) pushApart(player, partner);
    }
    if (enemy && enemy.alive && partner && partner.alive) pushApart(enemy, partner);
  }

  function livingFoes() {
    const list = [];
    if (enemy && enemy.alive) list.push(enemy);
    if (partner && partner.alive) list.push(partner);
    return list;
  }

  function nearestFoe() {
    let best = null;
    let bd = 1e9;
    livingFoes().forEach((e) => {
      const d = dist(player, e);
      if (d < bd) { bd = d; best = e; }
    });
    return best;
  }

  /* ---------- input ---------- */
  function releaseControls() {
    hubNear = streetTarget = null;
    pending = null;
    mouse.left = mouse.right = mouse.aimOk = false;
    for (const code in key) delete key[code];
  }

  function queueMove(move) {
    if (spectator || (mode !== "fight" && mode !== "intro") || window.GS_STORY?.isOpen()) return;
    pending = { move, until:time + INPUT_WINDOW };
    // A roll should follow the direction at the press, even if the player
    // releases WASD before a hit freeze or the end of a swing.
    if (move === "dodge") {
      const { mx, my } = readHuman();
      if (mx || my) pending.dir = Math.atan2(my,mx);
    }
  }

  function readHuman() {
    let mx = 0;
    let my = 0;
    if (key.KeyW || key.ArrowUp) my -= 1;
    if (key.KeyS || key.ArrowDown) my += 1;
    if (key.KeyA || key.ArrowLeft) mx -= 1;
    if (key.KeyD || key.ArrowRight) mx += 1;
    if (mx && my) {
      const l = Math.hypot(mx, my);
      mx /= l;
      my /= l;
    }
    return {
      mx, my,
      attack: mouse.left,
      block: mouse.right,
      aimOk: mouse.aimOk,
      aimX: mouse.wx,
      aimY: mouse.wy,
    };
  }

  function readSpectatorAI() {
    if (!spectator || !enemy || !player || !player.alive) {
      return { mx: 0, my: 0, attack: false, block: false, dodge: false, special: false, aimOk: false, aimX: 160, aimY: 90 };
    }
    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    const prefer = 28;
    let mx, my;
    if (d > prefer + 6) {
      mx = dx / d;
      my = dy / d;
    } else if (d < prefer - 12) {
      mx = -dx / d;
      my = -dy / d;
    } else {
      // Circle
      mx = -dy / d;
      my = dx / d;
      if ((spectator.aiTick | 0) % 2 === 0) { mx = -mx; my = -my; }
    }
    const foeWindup = !!(enemy.pattern && enemy.pattern.phases &&
      enemy.pattern.phases[enemy.phase] && enemy.pattern.phases[enemy.phase].tag === "windup");
    const foeStrike = !!(enemy.pattern && enemy.pattern.phases &&
      enemy.pattern.phases[enemy.phase] && enemy.pattern.phases[enemy.phase].tag === "strike");
    const attack = d < prefer + 10 && !foeWindup && player.action === "none";
    const block = (foeWindup || foeStrike) && d < prefer + 18 && Math.random() < 0.55;
    const dodge = foeStrike && d < prefer + 14 && Math.random() < 0.35;
    const special = d < prefer + 16 && specialCd <= 0 && Math.random() < 0.08;
    spectator.aiTick = (spectator.aiTick | 0) + 1;
    return {
      mx, my,
      attack: attack && !block,
      block: block && !dodge,
      dodge,
      special,
      aimOk: true,
      aimX: enemy.x,
      aimY: enemy.y,
    };
  }

  function gather() {
    if (spectator && (mode === "fight" || mode === "intro")) return readSpectatorAI();
    const input = readHuman();
    if (pending && time > pending.until) pending = null;
    if (pending) {
      input[pending.move] = true;
      input.dodgeDir = pending.dir;
      // A deliberate click can riposte through a held shield. Holding both
      // buttons never attacks automatically out of a block.
      if (pending.move === "attack" && player.counterT > 0 && (freeActions() || player.stam >= attackProfile().stam)) input.block = false;
    } else if (player.action === "block" && !input.attack && time-player.blockStart < .09) {
      input.block = true;
    }
    return input;
  }

  function ensureSpectatorHud() {
    let hud = $("spectator-hud");
    if (hud) return hud;
    hud = document.createElement("div");
    hud.id = "spectator-hud";
    hud.hidden = true;
    hud.innerHTML =
      '<div class="spec-row spec-fighters">' +
        '<div class="spec-fighter left"><strong id="spec-a-name"></strong>' +
          '<div class="spec-track"><span class="fill" id="spec-a-fill"></span></div></div>' +
        '<div class="spec-vs">VS</div>' +
        '<div class="spec-fighter right"><strong id="spec-b-name"></strong>' +
          '<div class="spec-track"><span class="fill" id="spec-b-fill"></span></div></div>' +
      '</div>' +
      '<div class="spec-row spec-meta">' +
        '<span id="spec-bet-badge"></span>' +
        '<button type="button" id="spec-speed" class="spec-btn">1x</button>' +
        '<button type="button" id="spec-skip" class="spec-btn">Skip to result</button>' +
      '</div>' +
      '<div class="spec-call" id="spec-call" hidden></div>';
    const frame = $("frame") || document.body;
    frame.appendChild(hud);
    $("spec-speed").addEventListener("click", () => {
      if (!spectator) return;
      spectator.speed = spectator.speed === 2 ? 1 : 2;
      $("spec-speed").textContent = spectator.speed + "x";
      sfx("ui");
    });
    $("spec-skip").addEventListener("click", () => {
      if (!spectator || spectator.settling) return;
      sfx("ui");
      skipSpectatorFight();
    });
    return hud;
  }

  function syncSpectatorHud() {
    const hud = ensureSpectatorHud();
    const on = !!(spectator && (mode === "fight" || mode === "intro" || mode === "victory" || mode === "judging"));
    setHidden(hud, !on);
    document.body.classList.toggle("spectator-on", on);
    if (!on || !spectator) return;
    const aName = spectator.spec.fighter.name;
    const bName = spectator.spec.opponent.name;
    setText($("spec-a-name"), aName);
    setText($("spec-b-name"), bName);
    const aHp = player && player.hpMax ? player.hp / player.hpMax : 0;
    const bHp = enemy && enemy.hpMax ? enemy.hp / enemy.hpMax : 0;
    $("spec-a-fill").style.transform = "scaleX(" + Math.max(0, aHp) + ")";
    $("spec-b-fill").style.transform = "scaleX(" + Math.max(0, bHp) + ")";
    const pot = spectator.spec.potential | 0;
    setText($("spec-bet-badge"),
      "Bet " + (spectator.spec.wager | 0) + "d on " + aName + " · payout " + pot + "d" +
      (spectator.spec.trickId ? " · trick" : ""));
    setText($("spec-speed"), (spectator.speed || 1) + "x");
    const call = $("spec-call");
    if (call && spectator.callText) {
      setHidden(call, false);
      setText(call, spectator.callText);
    } else if (call) {
      setHidden(call, !spectator.callText);
    }
  }

  function pitCall(kind) {
    if (!spectator || spectator.settling || !window.GS_BETTING) return;
    const now = time || 0;
    if (spectator.callAt && now - spectator.callAt < 1.15 && kind !== "upset" && kind !== "comeback") return;
    const line = window.GS_BETTING.commentaryLine(kind);
    if (!line) return;
    spectator.callText = line;
    spectator.callAt = now;
    const el = $("spec-call");
    if (el) {
      el.hidden = false;
      el.textContent = line;
      el.classList.remove("flash");
      void el.offsetWidth;
      el.classList.add("flash");
    }
  }

  function dressSpectatorFighter(p, side) {
    const styles = window.GS_CAREER.STYLES || {};
    const weapons = window.GS_CAREER.WEAPONS || {};
    const styleId = side.style || "gladius";
    const style = styles[styleId] || styles.gladius;
    const weaponKey = styleId === "spear" ? "spear"
      : styleId === "dual" ? "dual"
      : styleId === "hammer" ? "hammer"
      : "gladius";
    const w = weapons[weaponKey] || weapons.gladius;
    const cond = side.condMul || 1;
    p.attackProf = Object.assign({}, style);
    p.specialKind = style.special;
    // Keep the Bookie's independent four-fighter damage scale. Wagers
    // should not shift when a career weapon gets a new price or refit.
    const pitHit = {gladius:10,spear:15,dual:16,hammer:20};
    p.dmg = Math.max(6, Math.round(pitHit[weaponKey] * (0.85 + cond * 0.2)));
    p.def = cond >= 1.1 ? 3 : 2;
    p.speed = Math.round(48 * (0.88 + cond * 0.15));
    p.stamMax = 100;
    p.stam = 100;
    const hp = Math.round(100 * cond);
    p.hpMax = hp;
    p.hp = hp;
    p.weaponLook = {
      len: w.len || 18, thick: w.thick || 1,
      color: w.color || "#e4e7ee", edge: w.edge || "#050308",
      jagged: !!w.jagged, barbed: !!w.barbed, brutal: !!w.brutal, shield: !!w.shield,
    };
    p.look = null;
    p.spriteOverride = side.kind;
    p.specName = side.name;
    p.condLabel = side.condition || "";
  }

  function beginSpectatorFight(spec) {
    if (!run || !spec || mode !== "hub") return;
    if (window.GS_BETTING) window.GS_BETTING.ensureHouse(run);
    if (window.GS_BETTING && window.GS_BETTING.pitBetsLeft(run) <= 0) {
      if (window.GS_STORY) {
        const capNow = window.GS_BETTING.houseWagerCap
          ? window.GS_BETTING.houseWagerCap()
          : (window.GS_BETTING.HOUSE_WAGER_CAP || 60);
        window.GS_STORY.showToast(deskName(),
          "House limit's " + capNow + "d and two tickets a bout, champ—earn the next card first.");
      }
      return;
    }
    const wager = spec.wager | 0;
    const trickCost = spec.trickCost | 0;
    const total = wager + trickCost;
    const cap = window.GS_BETTING
      ? (window.GS_BETTING.houseWagerCap ? window.GS_BETTING.houseWagerCap() : window.GS_BETTING.HOUSE_WAGER_CAP)
      : 60;
    if (wager < 10 || wager > cap || (run.gold | 0) < total) {
      if (window.GS_STORY) window.GS_STORY.showToast(deskName(), "Not enough denarii — or over the house max.");
      return;
    }
    if (window.GS_BETTING && !window.GS_BETTING.consumePitBet(run)) {
      if (window.GS_STORY) window.GS_STORY.showToast(deskName(), "No tickets left this bout.");
      return;
    }
    run.gold -= total;
    window.GS_CAREER.saveRun(run);

    spectator = {
      spec: spec,
      speed: 1,
      settling: false,
      savedHp: run.hp,
      savedStats: stats,
      aiTick: 0,
      snapshotDays: run.days,
      snapshotWins: run.wins,
      callText: spec.scoutTip ? ("Scout: " + spec.scoutTip) : deskName()+": “Bell’s up. Don’t blink.”",
      callAt: 0,
      sawComeback: false,
      sawUpset: false,
      lastHeroHp: 1,
      lastFoeHp: 1,
    };
    exhibition = null;
    riot = null;
    bout = null;
    rally = null;
    dare = null;
    act = 2;
    stats = { dealt: 0, taken: 0, perfects: 0, cleared: 0 };
    venue = spec.venue || "pit";
    partner = null;
    corpses = [];
    waveQueue = null;

    player = makePlayer();
    dressSpectatorFighter(player, spec.fighter);
    player.x = 160;
    player.y = 126;
    player.alive = true;
    player.action = "none";
    player.iFrames = 0.45;

    enemy = spawnEnemy(spec.opponent.kind);
    enemy.x = 160;
    enemy.y = ARENA.cy - 18;
    const foeCond = spec.opponent.condMul || 1;
    enemy.hp = enemy.hpMax = Math.max(24, Math.round(enemy.hpMax * foeCond));
    enemy.speed = Math.max(14, Math.round(enemy.speed * (0.88 + foeCond * 0.15)));
    if (spec.enemyHpMul && spec.enemyHpMul !== 1) {
      enemy.hp = enemy.hpMax = Math.max(20, Math.round(enemy.hpMax * spec.enemyHpMul));
    }
    if (spec.enemyDmgMul && spec.enemyDmgMul !== 1) {
      enemy.dmgMul = spec.enemyDmgMul;
    }
    if (spec.enemyStagger > 0) {
      enemy.hitstun = Math.max(enemy.hitstun || 0, spec.enemyStagger);
      enemy.thinkT = Math.max(enemy.thinkT || 0, spec.enemyStagger);
    }

    resetArenaFx();
    hype = 40;
    buildHazards(venue);
    fightTime = 0;
    leaveHubChrome();
    hideOverlay();
    if (window.GS_STORY) window.GS_STORY.clearTownHooks();
    ensureSpectatorHud();
    mode = "intro";
    introT = 1.35;
    const tip = spec.scoutTip ? spec.scoutTip : (spec.matchupLabel || "");
    showBanner(deskName()+"’s Pit", spec.title,
      "Betting " + wager + "d on " + spec.fighter.name + " @ " +
      (window.GS_BETTING ? window.GS_BETTING.formatOdds(spec.odds) : spec.odds + "x") +
      (tip ? " · " + tip : ""),
      introT);
    announce("Pit board. " + spec.fighter.name + " versus " + spec.opponent.name + ".");
    sfx("horn");
    syncMusicScene(true);
    syncSpectatorHud();
    pitCall(spec.trueP >= 0.55 ? "combo" : "upset");
  }

  function settleSpectator(winnerSide) {
    if (!spectator || spectator.settling) return;
    spectator.settling = true;
    const spec = spectator.spec;
    const won = winnerSide === "hero";
    const wager = spec.wager | 0;
    const payout = won ? Math.floor(wager * spec.odds) : 0;
    const profit = won ? payout - wager - (spec.trickCost | 0) : -(wager + (spec.trickCost | 0));
    if (won) run.gold += payout;
    window.GS_CAREER.saveRun(run);
    if (window.GS_BETTING) {
      window.GS_BETTING.recordPitResult(won, profit, {
        underdog: !!(spec && spec.odds >= 2.2),
      });
    }

    const line = window.GS_BETTING
      ? window.GS_BETTING.felixPayoutLine(won, Math.abs(profit), spec)
      : (won ? "Payout." : "Busted.");
    mode = "victory";
    victoryT = 2.4;
    spectator.result = { won, payout, profit, line };
    showBanner(won ? "PAYOUT" : "BUSTED",
      won ? ("+" + payout + " denarii") : ("−" + Math.abs(profit) + " denarii"),
      line, victoryT);
    $("banner").dataset.verdict = won ? "mercy" : "blood";
    announce((won ? "Payout. " : "Busted. ") + line);
    crowdReact(won ? 1 : 0.4);
    syncMusicScene(false);
    syncSpectatorHud();
  }

  function finishSpectator() {
    if (!spectator) return;
    // Restore career body — spectator never mutates streak/days/HP.
    if (spectator.savedStats) stats = spectator.savedStats;
    run.hp = spectator.savedHp;
    run.days = spectator.snapshotDays;
    run.wins = spectator.snapshotWins;
    delete run.currentId;
    window.GS_CAREER.saveRun(run);
    const result = spectator.result;
    spectator = null;
    delete player.spriteOverride;
    hitstop = 0;
    timeScale = 1;
    slowMoT = 0;
    ensureSpectatorHud().hidden = true;
    document.body.classList.remove("spectator-on");
    returnToTown();
    hubSheet = "bookie";
    refreshHub();
    if (result) {
      showBanner(result.won ? "PAYOUT" : "BUSTED",
        result.won ? ("+" + result.payout + "d") : ("Net " + result.profit + "d"),
        result.line, 2.2);
      if (window.GS_STORY) {
        window.GS_STORY.showToast(deskName(), result.line);
      }
    }
  }

  function skipSpectatorFight() {
    if (!spectator || spectator.settling) return;
    const winner = window.GS_BETTING
      ? window.GS_BETTING.resolveSkip(spectator.spec)
      : (Math.random() < 0.5 ? "hero" : "foe");
    if (player) { player.alive = winner === "hero"; player.hp = winner === "hero" ? Math.max(1, player.hp) : 0; }
    if (enemy) { enemy.alive = winner === "foe"; enemy.hp = winner === "foe" ? Math.max(1, enemy.hp) : 0; }
    if (player && enemy) motion?.drop(winner==="hero" ? enemy : player, winner==="hero" ? player : enemy);
    settleSpectator(winner);
  }

  window.__GS_START_SPECTATOR = function (spec) {
    beginSpectatorFight(spec);
  };

  /* ---------- lessons / flow ---------- */
  function hasPower(name) {
    if (spectator) return false;
    if (riot) return riot.perks.includes(name);
    if (!run) return false;
    const ranks = run.ranks;
    return (name === "spark" && ranks.wolf >= 3) || (name === "rage" && ranks.wolf >= 2) ||
      (name === "counter" && ranks.iron >= 3) || (name === "fever" && ranks.idol >= 3);
  }

  function riotMenu(view,build) {
    mode = "codex";
    hideBanner();
    hidePrompt();
    showOverlay("riot");
    RiotUI.panel(riot,view,run,view === "blood" || view === "mercy" ? verdict.odds : "",build);
    announce($("riot-title").textContent + ". " + $("riot-copy").textContent);
    if (window.GS_AUDIO && window.GS_AUDIO.setPaused) window.GS_AUDIO.setPaused(false);
    syncMusicScene(false);
  }

  function openRiot(build = null) {
    leaveHubChrome();
    releaseControls();
    riot = Riot.daily();
    riotMenu("weapon",build);
  }

  function startRiot(weapon,test) {
    const fighter = Riot.start(riot,weapon,test);
    if (!fighter) return;
    act = 2;
    run = fighter;
    player = makePlayer();
    run.currentId = riot.cards[riot.round].id;
    beginCareerFight();
  }

  function riotChoice(id) {
    if (!riot || mode !== "codex" || $("panel-riot").hidden) return;
    const view = $("panel-riot").dataset.view;
    if (id === "replay") return openRiot();
    if (view === "weapon") {
      const test = id === "test" && RiotUI.selection();
      return startRiot(test ? test.weapon : id,test);
    }
    if (id === "review") return reviewFavors();
    if (id === "edit") return openRiot(Riot.testBuild(riot,run,true));
    if (riot.testing && id === "repeat") {
      const test = Riot.testBuild(riot,run,true);
      riot = Riot.daily(riot.day);
      return startRiot(test.weapon,test);
    }
    if (view === "draft") {
      if (!Riot.choose(riot,run,id)) return;
    } else if (!(view === "mercy" && id === "retry") && !(view === "result" && id === "next")) return;
    run.hp = riot.hp;
    run.currentId = riot.cards[riot.round].id;
    beginCareerFight();
  }

  function prepareRiotFighter(p) {
    if (hasPower("lung")) { p.stamMax += 35; p.stam = p.stamMax; }
    if (hasPower("surge")) p.hpMax += 30;
    if (hasPower("plate")) p.def += 3;
    if (hasPower("thorn")) p.dmg += 4;
    if (hasPower("flash")) p.speed *= 1.2;
    p.hp = Math.min(riot.hp, p.hpMax);
  }

  function finishRiotBout() {
    riot.round += 1;
    riot.hp = Math.min(player.hpMax, Math.ceil(player.hp) + 16 + (verdict.blood ? 0 : 18));
    if (!riot.testing) riot.record = Riot.records(riot.day, riot.score);
    riotMenu(riot.round === riot.cards.length ? "champion" : riot.testing ? "result" : "draft");
  }

  // One request per bout. Failed dares have no penalty beyond the missed reward.
  const DARES = [
    ["special","Land a special",1],
    ["combo","Chain 3 hits",3],
    ["evade","Dodge a hit",1],
    ["parry","Perfect block",1],
    ["hit","Land 4 hits",4],
  ];
  function newDare() {
    const index = riot ? [0,1,2,4,3][riot.round] : act === 1 ? [0,3,2,1][fightIndex] :
      (run.wins + (run.endless ? run.endlessWave : 0) + 1) % DARES.length;
    let request = DARES[index];
    if (bout && bout.crowd) {
      // The permanent crowd goal and timed dare should invite different moves.
      const gift = bout.crowd.gift;
      if (gift==="rose" && request[0]==="combo") request=DARES[0];
      if (gift==="laurel" && ["parry","evade"].includes(request[0])) request=DARES[4];
      if (gift==="steel" && request[0]==="special") request=DARES[1];
      if (bout.choice===Glory.deals.nerve && request[0]==="special") request=DARES[2];
    }
    stands = audience();
    if ((mainCareer() && run.wins>=3) || riot) {
      request = Crowd.dare(request,{round:riot ? riot.round : run.wins,
        weapon:player.weaponProfile, stamina:player.stamMax, gift:bout?.crowd.gift,
        nerve:bout?.choice===Glory.deals.nerve,wounded:player.hp<=player.hpMax*.32,foeHp:enemy.hpMax});
    }
    const [event, label, goal] = request;
    dare = { event, label, goal, count:0, left:12, won:false };
  }

  function meetDare(event) {
    if (event==="special") Crowd.action(stands,"signature");
    if (!dare || dare.won || dare.left <= 0 || dare.event !== event || !player.alive) return;
    dare.count = event === "combo" ? comboHits : dare.count + 1;
    if (dare.count < dare.goal) return;
    dare.won = true;
    Crowd.action(stands,"dare");
    player.hp = Math.min(player.hpMax, player.hp + 8);
    addHype(15, "dare");
    floater(player.x, player.y - 36, "DARE WON", "#8cffc9");
    burst(player.x,player.y-10,"#83ffcf",10,45);
    announce("Dare won. Health and Hype restored.");
  }

  function updateDareHud() {
    const el = $("dare");
    setHidden(el, !dare || (mode !== "intro" && mode !== "fight"));
    if (!el.hidden) {
      const count = dare.event === "combo" ? comboHits : dare.count;
      const remaining = dare.event==="survive" ? dare.left-6 : dare.left;
      const label = dare.won ? "Dare won · +8 HP +15 Hype" : dare.left <= 0 ? "Dare expired" :
        "Dare · " + dare.label + (dare.goal > 1 ? " " + count + "/" + dare.goal : "") + " · " + Math.ceil(remaining) + "s";
      setText($("dare-text"), label);
      setAttr(el, "data-status", dare.won ? "won" : dare.left <= 0 ? "expired" : "open");
      el.lastElementChild.style.transform = "scaleX(" + (dare.won ? 1 : Math.max(0,remaining / (dare.event==="survive"?6:12))) + ")";
    }
    const tag = $("score-tag");
    setHidden(tag, !(mode === "fight" && (riot || comboHits >= 2)));
    if (!tag.hidden) {
      const score = riot?.testing ? "TEST · " + Math.round(stats.dealt) + " DMG" : riot ? RiotUI.scoreText(riot) : "";
      setText(tag, score + (comboHits >= 2 ? "    ×" + comboHits + " Combo" : ""));
      tag.style.setProperty("--chain",comboHits >= 2 ? (comboT/comboWindow()).toFixed(3) : "0");
    }
  }

  function kingPhase(e) {
    const stage = e.hp <= e.hpMax * 0.33 ? 3 : e.hp <= e.hpMax * 0.67 ? 2 : 1;
    if (stage <= e.stage) return;
    e.stage = stage;
    e.speed += 6;
    e.turn = 0;
    startPattern(e,"bossRoar");
    e.hitstun = 0;
    arenaEvent = null;
    hazardClock = 1.15;
    const warning = stage === 2 ? "Firebombs" : "Shockwaves";
    showBanner("Vesper · Phase " + stage, warning, stage === 2 ? "Leave the red circles." : "Dodge through the golden ring.", 1.4);
    announce(warning + ". Phase " + stage);
    burst(e.x,e.y-12,"#ff397a",28,66);
    bump(0.1,0.8);
  }

  /** Act V · 0%-HP fakeout: Phase 1 empty bar → glove/scar reveal → Phase 2 refill. */
  function beginVarroReveal(e) {
    if (!e || e.revealPending) return;
    e.revealPending = true;
    e.burnHits = e.knifeT = 0;
    e.quake = false;
    e.hp = 0;
    e.alive = true;
    e.pattern = null;
    e.hitstun = 0;
    e.vx = e.vy = 0;
    player.action = "none";
    player.vx = player.vy = 0;
    releaseControls();
    slowMoT = 1.1;
    timeScale = 0.28;
    bump(0.14, 1.0);
    sfx("horn");
    if (window.GS_AUDIO) {
      window.GS_AUDIO.gasp(.8);
      if (window.GS_AUDIO.impactDuck) window.GS_AUDIO.impactDuck("finisher");
    }
    showBanner(
      "Empty bar",
      "The Leader of Rome",
      "He does not fall. The gilded left glove starts to come off…",
      2.4
    );
    floater(e.x, e.y - 40, "…?", "#ffe14a");
    announce("The bar is empty. He is not.");
    if (window.GS_STORY) {
      const st = window.GS_STORY.getState && window.GS_STORY.getState();
      if (st) {
        st.flags["act5-varro-revealing"] = true;
        if (window.GS_STORY.save) window.GS_STORY.save(st);
      }
      if (window.GS_STORY.showHighBoxScar) window.GS_STORY.showHighBoxScar();
      window.GS_STORY.onClose(() => {
        finishVarroReveal(e);
      });
      const opened = window.GS_STORY.forceBeat && window.GS_STORY.forceBeat("leader-act5-reveal");
      if (!opened) {
        /* Fallback if beat missing — still enter Phase 2. */
        setTimeout(() => finishVarroReveal(e), 2200);
      }
    } else {
      setTimeout(() => finishVarroReveal(e), 2200);
    }
  }

  function finishVarroReveal(e) {
    if (!e || e !== enemy || (e.legendPhase | 0) >= 2) return;
    e.revealPending = false;
    e.netT = e.crackT = 0;
    e.snared = false;
    e.legendPhase = 2;
    e.stage = 2;
    e.alive = true;
    /* Phase 2 health bar refills from 0% → 100% — bigger, meaner bar. */
    e.hpMax = Math.max(e.hpMax, 340);
    e.hp = e.hpMax;
    e.speed = Math.round(Math.max(e.speed, 26) * 1.55);
    e.thinkGap = 0.14;
    e.prefer = 30;
    e.enraged = true;
    if (e.previousCrown)e.sprite="varro";
    e.pattern = null;
    e.thinkT = 0.55;
    e.weapon = {
      len: 26, thick: 1, color: "#ffe14a", edge: "#ff2d4a", jagged: true,
    };
    if (window.GS_STORY) {
      if (window.GS_STORY.markVarroRevealSeen) {
        window.GS_STORY.markVarroRevealSeen();
      } else {
        const st = window.GS_STORY.getState && window.GS_STORY.getState();
        if (st) {
          st.hasSeenVarroReveal = true;
          st.flags["crown-scar-revealed"] = true;
          st.flags["leader-named"] = true;
          st.flags["act5-varro-phase2"] = true;
          st.leaderName = (window.GS_STORY_DATA && window.GS_STORY_DATA.LEADER &&
            window.GS_STORY_DATA.LEADER.realName) || "Varro";
          if (window.GS_STORY.save) window.GS_STORY.save(st);
        }
      }
      /* Restore default hub-refresh close hook after the reveal. */
      window.GS_STORY.onClose(onStoryClose);
    }
    hideBanner();
    showBanner(
      e.previousCrown ? e.previousCrown.toUpperCase()+" — THE LAST CROWN" : "VARRO — THE FIRST LEGEND",
      e.previousCrown ? "The Brotherhood remembers." : "Champion of Rome — Twenty Years Undefeated",
      e.previousCrown ? "The whole yard answers." : "VAR-RO. VAR-RO. VAR-RO.",
      2.6
    );
    floater(ARENA.cx, 44, e.previousCrown?"CROWN":"VAR-RO", "#ffe14a");
    floater(ARENA.cx, 58, "PHASE 2", "#ff2d4a");
    announce((e.previousCrown||"Varro. The First Legend")+". Phase two.");
    if (stands) {
      stands.close=stands.behind=stands.comeback=false;
      stands.current=stands.pending=null;
      stands.chant=0;
      stands.lastAt=stands.time;
    }
    sfx("crowd",1);
    bump(0.12, 0.9);
    worldFlash = 0.55;
    lessonI = 0;
    e.revealedAt = fightTime;
    mode = "fight";
    syncHud();
  }

  function act5RivalPerks() {
    if (!window.GS_STORY || !window.GS_STORY.missionBonus) {
      return { arenaSaboteur: false, streetCaptain: false, throneCompanion: false };
    }
    try { return window.GS_STORY.missionBonus(); } catch (err) {
      return { arenaSaboteur: false, streetCaptain: false, throneCompanion: false };
    }
  }

  function jamRiggedTraps(reason) {
    let n = 0;
    hazards.forEach((h) => {
      if (h.kind !== "trapdoor") return;
      h.jammed = true;
      h.on = false;
      n += 1;
    });
    if (n) {
      floater(ARENA.cx, 42, reason || "TRAP JAMMED", "#3ecfcf");
      sfx("feint");
      if (window.GS_STORY && window.GS_STORY.showToast) {
        window.GS_STORY.showToast("Quintus", "Gate weights — jammed. Surveyor math.", {
          kind: "", duration: 3600, portrait: "nix",
        });
      }
    }
    return n;
  }

  function spawnAct5Fight(fightId) {
    if (!run || !window.GS_CAREER) return false;
    const f = window.GS_CAREER.fightById(fightId);
    if (!f) return false;
    run.currentId = fightId;
    if (fightId === "act5-varro") delete run.pendingVarro;
    if (window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    beginCareerFight();
    return true;
  }

  // A telegraphed projectile hangs in the air for one second. A wave can hit only once.
  function updateArenaEvent(dt) {
    const card = currentCareerFight();
    let kind = run.fire ? "volley" : card.hazard;
    if (kind === "eclipse") kind = ["","duel","volley","shock"][enemy.stage];
    if (kind === "duel") return;
    if (!arenaEvent) {
      hazardClock -= dt;
      if (hazardClock > 0) return;
      arenaEvent = { kind, age:0, hit:false, x:player.x, y:player.y, from:player.x > 160 ? 48 : 272 };
      if (kind === "shock") { arenaEvent.x = ARENA.cx; arenaEvent.y = ARENA.cy; }
    }
    const a = arenaEvent;
    a.age += dt;
    const range = Math.hypot(player.x-a.x, player.y-a.y);
    const wave = a.kind === "shock";
    const radius = Math.max(0,(a.age - 0.7) * 56);
    if (!a.hit && (wave ? a.age >= 0.7 && Math.abs(range-radius) < 5 : a.age >= 1.1)) {
      a.hit = true;
      if (!wave) {
        burst(a.x,a.y,"#ff6a28",26,80);
        sandBurst(a.x,a.y,15);
        bump(0.035,0.24);
      }
      if (wave || range <= 18) {
        if (player.iFrames <= 0) hurtPlayer(wave ? 10 : 13,a.x,a.y,0.1,40);
        else if (player.action === "dodge") { playToStands("dodge"); addHype(7,"dodge"); meetDare("evade"); }
      }
    }
    if (a.age >= (wave ? 2.55 : 1.2)) {
      arenaEvent = null;
      hazardClock = wave ? 3.4 : 2.8;
    }
  }

  function drawArenaEvent(g) {
    const a = arenaEvent;
    if (!a || mode !== "fight" && mode !== "paused") return;
    g.save();
    g.translate(a.x,a.y);
    function circle(r, color, width) {
      g.beginPath();
      g.arc(0,0,r,0,Math.PI*2);
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    }
    if (a.kind === "shock") {
      const r = a.age < 0.7 ? 14 * (1-a.age/0.7) : (a.age-0.7)*56;
      circle(r,"rgba(255,100,0,.35)",7);
      circle(r,"#ffca37",2);
      circle(Math.max(0,r-1),"#fffadc",0.7);
      if (a.age < 0.7) drawText(g,"WAVE",0,-16,"#ffdc45",1);
    } else {
      const t = Math.min(1,a.age/1.1);
      circle(18,"#ff435c",1);
      g.fillStyle = "rgba(255,18,48,.32)";
      g.fill();
      circle(18*(1-t),"#ffefcc",1.1);
      g.translate((a.from-a.x)*(1-t),(18-a.y)*(1-t)-Math.sin(t*Math.PI)*30);
      circle(2.2,"#ff6f00",2);
      g.fillStyle = "#fff4b3";
      g.fill();
    }
    g.restore();
  }

  function currentCareerFight() {
    if (exhibition) return exhibition.cards[exhibition.selected];
    if (riot) return riot.cards[riot.round] || null;
    if (!run || !window.GS_CAREER) return null;
    if (run.endless) return window.GS_CAREER.endlessCard(run.endlessWave | 0);
    if (!run.currentId) return null;
    if (run.returning) return Glory.returnBout(run,run.currentId);
    const f = window.GS_CAREER.fightById(run.currentId);
    return f && run.glory.records[f.id]?.fallen ? {...f,title:"Heir of " + f.title} : f;
  }

  function currentCard() {
    if (act === 2) {
      if (run && run.endless) return currentCareerFight();
      return currentCareerFight() || { kicker: "The street", title: "the sand", tip: "" };
    }
    return FIGHTS[fightIndex] || FIGHTS[0];
  }

  function lessonId() {
    if (act === 2) {
      const f = currentCareerFight();
      return f && f.tip && lessonI === 0 ? "tip" : null;
    }
    const list = FIGHTS[fightIndex] ? FIGHTS[fightIndex].lessons : [];
    return list[lessonI] || null;
  }

  function refreshLesson() {
    const el = $("prompt");
    const id = lessonId();
    if (!id || (mode !== "fight" && mode !== "intro")) {
      el.hidden = true;
      return;
    }
    if (mode === "intro") { el.hidden = true; return; }
    el.hidden = false;
    if (enemy?.waitingForAttack) {
      el.textContent = "Practice safely · WASD to move · Right-click to block · Space to dodge · Aim and left-click to start fighting.";
      return;
    }
    if (id === "tip") {
      const f = currentCareerFight();
      el.textContent = f?.act5Bout === "varro" && enemy?.legendPhase === 2
        ? "Phase 2 · Dodge the rush. Wait for the last strike before you counter."
        : f?.tip || "";
      return;
    }
    el.textContent = LESSONS[id] || "";
  }

  function hidePrompt() { $("prompt").hidden = true; }

  function checkLesson() {
    const id = lessonId();
    if (!id || mode !== "fight") return;
    let done = false;
    if (id === "move" && player.walked > 30) done = true;
    if (id === "attack" && player.hitsLanded > hitsAtLesson) done = true;
    if (id === "block" && (player.perfects > 0 || (player.blockHits > 0 && fightTime > 6))) done = true;
    if (id === "dodge" && player.dodgeAvoids > 0) done = true;
    if (id === "boss" && fightTime > 8.5) done = true;
    if (id === "tip" && fightTime - (enemy?.revealedAt || 0) > 6.5) done = true;
    if (!done) return;
    lessonI += 1;
    hitsAtLesson = player.hitsLanded;
    refreshLesson();
  }

  function showBanner(kicker, title, sub, dur) {
    $("voices").hidden = true;
    $("banner-kicker").textContent = kicker || "";
    $("banner-title").textContent = title || "";
    $("banner-sub").textContent = sub || "";
    $("banner").hidden = false;
    $("prompt").hidden = true;
    app.classList.add("banner-on");
    bannerT = dur;
  }

  function hideBanner() {
    $("banner").hidden = true;
    $("btn-continue").hidden = true;
    delete $("banner").dataset.verdict;
    app.classList.remove("banner-on");
    bannerT = 0;
    if (mode === "fight") refreshLesson();
  }

  function controlsText() {
    return "WASD moves. Aim with the mouse. Click to strike or hold for a chain. Right-click to block. Space dodges. F or Shift uses your special. Q salutes for 20 Hype while exposed for 0.65s.";
  }

  function syncControlsCopy() {
    const text = controlsText();
    $("title-controls").textContent = text;
    $("pause-controls").textContent = text;
  }

  function showOverlay(which) {
    $("overlay").hidden = false;
    $("overlay").dataset.panel = which;
    ["title", "pause", "dead", "mercy", "rival-fate", "champion", "hall", "legend", "riot", "guide", "replace", "exhibition"].forEach((name) => {
      const panel = $("panel-" + name);
      if (panel) panel.hidden = name !== which;
    });
    if (which === "dead") {
      fillStats($("dead-stats"));
      GloryUI.record($("dead-record"),run);
    }
    if (which === "champion") GloryUI.record($("champ-record"),run);
    syncControlsCopy();
  }

  function hideOverlay() { $("overlay").hidden = true; }

  function fillStats(el) {
    const fights = act === 1 && !run ? stats.cleared + " / " + FIGHTS.length : String(stats.cleared);
    el.innerHTML =
      "<div>Fights cleared<b>" + fights + "</b></div>" +
      "<div>Perfect blocks<b>" + stats.perfects + "</b></div>" +
      "<div>Damage dealt<b>" + Math.round(stats.dealt) + "</b></div>" +
      "<div>Damage taken<b>" + Math.round(stats.taken) + "</b></div>";
  }

  function announce(text) {
    if (text === announced) return;
    announced = text;
    $("sr").textContent = text;
  }

  function beginFight(i) {
    fightIndex = i;
    const f = FIGHTS[i];
    player.x = 160;
    player.y = 126;
    player.hp = player.hpMax;
    player.stam = player.stamMax;
    player.action = "none";
    player.actionT = 0;
    player.alive = true;
    player.vx = player.vy = 0;
    player.iFrames = 0.45;
    player.hitstun = 0;
    player.flash = 0;
    player.armedParry = 0;
    player.guardLock = 0;
    player.facing = -Math.PI / 2;
    player.walked = 0;
    player.hitsLanded = 0;
    player.blockHits = 0;
    player.perfects = 0;
    player.dodgeAvoids = 0;
    player.swings = [];
    player.counterT = player.evadeT = player.flowT = 0;
    player.lastTool=player.dodgeDir=null;
    player.repeatedTool=player.repeatDodge=false;
    player.trail = [];
    player.stamDelay = 0;
    player.attackHit = false;
    player.blockStart = -10;
    enemy = spawnEnemy(f.kind);
    if (i === 0) enemy.waitingForAttack = true;
    partner = null;
    corpses = [];
    venue = "pit";
    resetArenaFx();
    rally = {chant:0,saluteCd:0,salutes:0};
    waveQueue = null;
    waveIndex = 0;
    buildHazards("pit");
    gateOpen = false;
    lessonI = 0;
    hitsAtLesson = 0;
    fightTime = 0;
    newDare();
    mode = "intro";
    introT = 1.5;
    showBanner(f.kicker, f.title, f.sub, 1.5);
    hidePrompt();
    announce(f.kicker + ". " + f.title + ".");
    sfx("horn");
    syncMusicScene(true);
  }

  function newPrisoner() {
    if (window.GS_CAREER.loadRun()) openCodex("replace");
    else startRun();
  }

  function startRun(opts) {
    opts = opts || {};
    favorUI.close();
    exhibition = null;
    riot = null;
    spectator = null;
    document.body.classList.remove("spectator-on");
    const specHud = $("spectator-hud");
    if (specHud) specHud.hidden = true;
    stats = { dealt: 0, taken: 0, perfects: 0, cleared: 0 };
    act = 1;
    run = null;
    window.GS_STORY?.setRun(null);
    careerIndex = 0;
    banked = 0;
    partner = null;
    corpses = [];
    venue = "pit";
    hubSheet = null;
    hubNear = null;
    const districtState=window.GS_STORY?.getState();
    prisonerName = (!districtState?.careerTagged && districtState?.prisoner?.name) || window.GS_CAREER.randomName();
    meta = window.GS_CAREER.load();
    window.GS_CAREER.clearRun();
    player = makePlayer();
    document.body.classList.remove("hub-on","shop-open");
    $("career-strip").hidden = true;
    $("hub-dock").hidden = true;
    hideOverlay();
    sfx("ui");
    const opening = window.GS_OPENING;
    const skipOpening = !!opts.skipOpening;
    if (!skipOpening && opening && typeof opening.play === "function") {
      mode = "opening";
      opening.play({
        plan: opts.openingPlan || null,
        onDone: () => beginFight(0),
      });
      return;
    }
    beginFight(0);
  }

  function leaveHubChrome() {
    document.body.classList.remove("hub-on","shop-open");
    $("career-strip").hidden = true;
    $("hub-dock").hidden = true;
  }

  function onStoryClose() {
    if (mode === "hub") refreshHub();
  }

  function refreshHub() {
    hubNear = streetTarget = null;
    const on = mode === "hub";
    document.body.classList.toggle("hub-on", on);
    document.body.classList.toggle("shop-open", on && !!hubSheet);
    $("career-strip").hidden = !on;
    $("hub-dock").hidden = !on;
    if (!on || !run) return;
    syncStreetLook();
    const dock = $("hub-dock");
    const top = dock.querySelector(".hub-sheet")?.scrollTop || 0;
    const same = dock.dataset.sheet === hubSheet;
    const active = document.activeElement;
    const restoreFocus = active?.matches(".hub-row button[data-arg]") && dock.contains(active);
    window.GS_CAREER.paint(dock, run, hubSheet, meta);
    if (window.GS_STORY) {
      window.GS_STORY.setRun(run);
      window.GS_STORY.decorateHub(dock, run, hubSheet);
    }
    dock.dataset.sheet = hubSheet || "";
    if (restoreFocus) {
      const tab = Array.from(dock.querySelectorAll(".hub-row button[data-arg]"))
        .find(btn=>btn.dataset.arg === active.dataset.arg);
      tab?.focus({preventScroll:true});
    }
    if (same && dock.querySelector(".hub-sheet")) dock.querySelector(".hub-sheet").scrollTop = top;
    window.GS_CAREER.saveRun(run);
  }

  function claimFavor(then) {
    if (!run.favorOffer?.length) return then();
    const recipient = run;
    releaseControls();
    favorUI.open(recipient, id => {
      if (run !== recipient || !Favors.take(run,id)) return;
      window.GS_CAREER.saveRun(run);
      sfx("win");
      announce("Favor gained. " + Favors.powers[id].name);
      then();
    });
  }

  function reviewFavors() {
    if (!run || window.GS_STORY?.isOpen()) return;
    if (riot ? !["paused","codex"].includes(mode) : !mainCareer() || !["hub","paused"].includes(mode)) return;
    releaseControls();
    favorUI.open(run,null,!!riot);
  }

  function enterCareerFromPit() {
    const hurt = player.hp < player.hpMax * 0.5;
    run = window.GS_CAREER.createRun({
      name: prisonerName,
      hp: Math.max(1, player.hp),
      gold: banked,
    });
    if (hurt) run.deepCut = true;
    run.hp = Math.min(run.hp, window.GS_CAREER.hpMax(run));
    act = 2;
    careerIndex = 0;
    run._index = 0;
    if (window.GS_STORY) window.GS_STORY.beginCareer(run);
    Favors.offer(run);
    window.GS_CAREER.saveRun(run);
    claimFavor(() => {
      returnToTown();
      showBanner("You are free", run.name, "Build Hype for a shot at Mercy. Even at full Hype, Blood is 60% likely.", 3.2);
      announce("You are free. The career begins.");
    });
  }

  function spawnWaveEnemy() {
    if (!waveQueue || !waveQueue.length) return;
    const kind = waveQueue.shift();
    enemy = spawnEnemy(kind);
    enemy.x = 160 + (Math.random() * 40 - 20);
    enemy.y = ARENA.cy - 18;
    partner = null;
    showBanner("Wave", kind.toUpperCase(), "They keep coming.", 0.9);
    sfx("horn");
    addHype(4, "wave");
  }

  function beginEndlessWave() {
    verdict = null;
    const card = window.GS_CAREER.endlessCard(run.endlessWave | 0);
    venue = card.venue;
    buildHazards(venue);
    enemy = spawnEnemy(card.kind);
    partner = null;
    if (card.duo) {
      enemy.x = 132;
      partner = spawnEnemy(card.kind === "twin" ? "twin" : "rusher");
      partner.x = 188;
      partner.y = ARENA.cy - 16;
    }
    const scale = 1 + (run.endlessWave | 0) * 0.08;
    [enemy, partner].forEach((e) => {
      if (!e) return;
      e.hp = Math.round(e.hp * scale);
      e.hpMax = e.hp;
    });
    newDare();
    mode = "intro";
    introT = 0.9;
    showBanner(card.kicker, card.title, "Best wave " + (meta.endlessBest | 0) + ".", 0.9);
    sfx("horn");
    syncMusicScene(true);
  }

  function mainCareer() {
    return act === 2 && hasCareerPurse() && !run.endless;
  }

  function beginCareerFight() {
    player.lastTool=player.dodgeDir=null;
    player.repeatedTool=player.repeatDodge=false;
    const f = currentCareerFight();
    if ((!f || !run) && !(run && run.endless)) return;
    if (run.endless) {
      corpses = [];
      waveQueue = null;
      window.GS_CAREER.saveRun(run);
      applyCareerCombat(player);
      player.x = 160;
      player.y = 126;
      player.action = "none";
      player.alive = true;
      player.vx = player.vy = 0;
      player.iFrames = 0.45;
      resetArenaFx();
      if (hasPower("fever")) hype = 50;
      leaveHubChrome();
      hideOverlay();
      beginEndlessWave();
      announce("Arena Challenge.");
      return;
    }

    if (!riot && !exhibition) {
      window.GS_CAREER.saveRun(run);
      window.GS_STORY?.clearTownHooks();
    }
    const paid = !!(run.heatPending && f.id !== "varro" && f.id !== "aelia");
    const oiled = run.oil > 0;
    venue = f.venue;
    partner = null;
    corpses = [];
    player.x = 160;
    player.y = 126;
    player.action = "none";
    player.actionT = 0;
    player.alive = true;
    player.vx = player.vy = 0;
    player.iFrames = 0.45;
    player.hitstun = 0;
    player.flash = 0;
    player.armedParry = 0;
    player.guardLock = 0;
    player.facing = -Math.PI / 2;
    player.walked = 0;
    player.hitsLanded = 0;
    player.blockHits = 0;
    player.perfects = 0;
    player.dodgeAvoids = 0;
    player.swings = [];
    player.trail = [];
    player.stamDelay = 0;
    player.attackHit = false;
    player.blockStart = -10;
    player.slowT = 0;
    player.sandBlindT = 0;
    applyCareerCombat(player);
    resetArenaFx();
    if (hasPower("fever")) hype = 50;
    if (riot) {
      stats = {dealt:0,taken:0,perfects:0,cleared:0,biggest:0};
      // Allow salutes (including Raise a Cup) without creating a career bout.
      rally = {chant:0,saluteCd:0,salutes:0};
    } else {
      bout = rally = Glory.begin(run,f);
      const choice = bout.choice;
      hype += choice?.hype || 0;
      player.dmg += choice?.damage || 0;
      player.def += choice?.defense || 0;
      player.stamMax += (choice?.stamina || 0) + (bout.title === "ghost" ? 10 : 0);
      player.stam = player.stamMax;
    }
    if (!riot && !exhibition) hype=clamp(hype+district.prepare(player,window.GS_STORY.getState()),0,100);
    if (riot || mainCareer()) hype = Math.min(100,hype + Favors.begin(player,run));
    if (riot || f.kind === "vesper") hazards = [];
    else buildHazards(venue);
    waveQueue = null;
    waveIndex = 0;
    if (f.match === "gauntlet" && f.waves && f.waves.length) {
      waveQueue = f.waves.slice();
      const first = waveQueue.shift();
      enemy = spawnEnemy(first);
      enemy.role = "jab";
    } else {
      enemy = spawnEnemy(f.kind);
      enemy.role = "jab";
      if (f.duo) {
        enemy.x = 132;
        partner = spawnEnemy(f.kind);
        partner.role = "sweep";
        partner.x = 188;
        partner.y = ARENA.cy - 16;
      }
    }
    if (bout?.memory) {
      enemy.read = bout.memory.read;
      enemy.readTurn = 0;
    }
    if (!riot && !exhibition && window.GS_BETTING) {
      const edge = window.GS_BETTING.applyEdgeToFight(run, {
        enemy,
        addHype: n => { hype=clamp(hype+n,0,100); },
      });
      if (edge && edge.msg) {
        /* Applied after spawn; banner sub can mention it below via run.note */
        run.note = edge.msg;
      }
    }
    if (f.side) {
      enemy.hp = enemy.hpMax = Math.ceil(enemy.hpMax * 1.18);
      enemy.speed += 4;
    }
    if (f.echo) enemy.echo = f.echo;
    if (paid) {
      [enemy, partner].forEach((e) => {
        if (!e) return;
        e.hp = Math.round(e.hp * 1.15);
        e.hpMax = e.hp;
      });
      run.heatPending = false;
    }
    gateOpen = false;
    lessonI = 0;
    hitsAtLesson = 0;
    fightTime = 0;
    newDare();
    mode = "intro";
    introT = 1.6;
    leaveHubChrome();
    hideOverlay();
    if (player.favor?.ovation && hype >= 100) triggerFrenzy();
    const taunt = riot ? "" : window.GS_CAREER.taunt(run, f);
    let sub = taunt || f.sub;
    if (oiled) sub = "Oil on the blade. " + sub;
    if (paid) sub = window.GS_CAREER.RIVAL + " paid them. " + sub;
    if (f.match === "gauntlet") sub = f.waves.length + " waves. " + sub;
    if (run.grudge === f.id) {
      sub = "Grudge match. They move faster. Win for 25 extra denarii.";
    }
    if (run.fire) sub = "Firebombs! Leave the red targets. +" + Math.ceil(f.purse/2) + " denarii on a win.";
    if (bout?.memory) {
      sub = "“" + bout.memory.voice + "” " + bout.memory.read.tip;
      introT = 2.45;
    }
    if (!riot && !exhibition && window.GS_STORY?.crowdCold()) {
      sub = "Cold Stands. Hype crawls. " + sub;
    }
    const occupant=f.storyRival && window.GS_STORY?.getState().champions[f.storyRival];
    if (occupant?.generation==="procedural") sub=occupant.hook+" · "+occupant.tip;
    if (occupant?.generation==="handcrafted") {
      const script=window.GS_SEATS.HANDCRAFTED[f.storyRival];
      const fate=window.GS_STORY.outcomeStatus(script.predecessorId);
      sub="“"+(script.lines.entrance[fate]||script.lines.entrance.killed)+"”";
    }
    if (f.storyRival === "drusus") {
      sub = "The golden boy takes the sand. Listen to them. " + sub;
    }
    if (f.act5Bout === "executioner") {
      sub = deskName()+"’s last proxy. Rigged sand. " + sub;
      introT = 2.2;
    }
    if (f.act5Bout === "varro") {
      sub = "Gilded glove on. Holding back. " + sub;
      introT = 2.2;
    }
    if (f.act5Bout==="varro" && act5RivalPerks().veteranKeepsake) {
      sub="Scratched into Decimus’ buckle from Varro’s reign · Answer the raised glove with Q.";
    }
    if (f.act5Bout==="executioner" && act5RivalPerks().drugWreck) {
      for (const h of hazards) if (h.kind === "trapdoor") h.leaked = true;
      sub="Aurelius slipped you the gate schedule. Red marks warn of a trap one second early.";
    }
    showBanner(f.kicker, f.title, sub, introT);
    announce(f.kicker + ". " + f.title + ".");
    if (!riot && !exhibition && window.GS_STORY?.crowdCold()) {
      floater(ARENA.cx, 44, "COLD STANDS", "#9a9088");
      crowdMood=-.35;
    }
    if (f.act5Bout === "executioner") {
      const perks = act5RivalPerks();
      if (perks.arenaSaboteur) {
        floater(ARENA.cx, 40, "QUINTUS · GATE MATH", "#3ecfcf");
        if (window.GS_STORY && window.GS_STORY.showToast) {
          window.GS_STORY.showToast(
            "Quintus",
            "Trapdoor weights — I know these gates. Wait for the house to tip its hand.",
            { kind: "", duration: 4200 }
          );
        }
      }
      if (perks.streetCaptain) enemy.titusIn = 0.9;
      if (perks.throneCompanion) enemy.sabinaIn = 1.4;
      /* Without Quintus, traps stay dirty. With him, first open gets jammed. */
      if (!perks.arenaSaboteur) {
        floater(120, 70, "WEIGHTED SAND", "#e23b32");
      }
    }
    if (f.act5Bout === "varro" && enemy) {
      enemy.previousCrown=lastCrown();
      enemy.legendPhase = 1;
      enemy.bossTitle = "THE LEADER OF ROME";
      enemy.bossSub = "Gilded Glove On";
    }
    sfx("horn");
    syncMusicScene(true);
  }

  function concludeCareerFight() {
    const f = currentCareerFight();
    if (!f) return;
    const {winner,purse,payout} = verdict;
    run = winner;
    claimFavor(() => afterCareerWin(f,winner,purse,payout));
  }

  function afterCareerWin(f,winner,purse,payout) {
    /* Act V Bout 1 → nuclear crowd → Bout 2 Varro. */
    if (f.act5Bout === "executioner") {
      window.GS_STORY.showToast(
        "Nix · The stands",
        "You beat Rome's rigged house. Nix leads the roar. The High Box has no proxies left.",
        { kind: "highbox", duration: 4800, portrait: "nix" }
      );
      showBanner(
        "House beaten",
        "The stands go nuclear",
        "Nix leads the roar. The Chair steps down.",
        2.4
      );
      floater(ARENA.cx, 44, "HOUSE BEATEN", "#ff2d4a");
      crowdReact(1);
      sfx("crowd",1);
      /* Heal a notch before the real final. */
      if (player) {
        player.hp = Math.min(player.hpMax, Math.max(player.hp, Math.round(player.hpMax * 0.72)));
        if (run) run.hp = Math.ceil(player.hp);
      }
      setTimeout(() => {
        if (run !== winner || mode !== "victory") return;
        spawnAct5Fight("act5-varro");
      }, 2400);
      return;
    }
    /* Act V Bout 2 → accession / Felix judgment. */
    if (f.act5Bout === "varro") {
      showBanner(
        (lastCrown()||"Varro").toUpperCase()+" FALLS",
        "“I hope you're stronger than I was.”",
        "The Chair waits. Take it.",
        2.8
      );
      floater(ARENA.cx, 48, "THE CHAIR", "#ffe14a");
      sfx("horn");
      if (window.GS_AUDIO && window.GS_AUDIO.roar) window.GS_AUDIO.roar(0.7);
      setTimeout(() => {
        if (run !== winner || mode !== "victory") return;
        resetArenaFx();
        hideBanner();
        enemy = null;
        partner = null;
        corpses = [];
        venue = "street";
        mode = "hub";
        hubSheet = "gate";
        player.x = 160;
        player.y = 128;
        player.vx = player.vy = 0;
        player.action = "none";
        player.alive = true;
        if (run) {
          run.hp = Math.ceil(player.hp);
          if (window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
        }
        refreshHub();
        syncMusicScene(true);
        if (window.GS_STORY && window.GS_STORY.beginAct5Accession) {
          window.GS_STORY.beginAct5Accession();
        } else if (window.GS_STORY && window.GS_STORY.forceBeat) {
          window.GS_STORY.forceBeat("leader-act5-accession");
        }
      }, 2800);
      return;
    }
    if (f.final) {
      finishChampion();
      return;
    }
    returnToTown();
    const earned = run.glory.last.unlocked;
    showBanner("Total +" + purse + " denarii", earned.length ? "Earned · " + earned.join(" / ") : f.title,
      payout, 2.8);
  }

  function returnToTown() {
    resetArenaFx();
    hideBanner();
    hideOverlay();
    enemy = null;
    partner = null;
    corpses = [];
    venue = "street";
    mode = "hub";
    hubSheet = "gate";
    hubNear = null;
    player.x = 160;
    player.y = 128;
    player.vx = player.vy = 0;
    player.flash = player.hitstun = 0;
    player.action = "none";
    player.alive = true;
    if (window.GS_AUDIO && window.GS_AUDIO.setPaused) window.GS_AUDIO.setPaused(false);
    refreshHub();
    syncMusicScene(true);
  }

  function finishChampion() {
    if (!run.crowned) {
      delete run.pendingCrown;
      run.titles++;
      run.crowned = true;
      run.titlePoints = window.GS_CAREER.score({champion:true, careerWins:Object.keys(run.beaten).length, act1Cleared:4});
      window.GS_CAREER.bank(meta, {
        name:run.name, fate:"Champion of Rome · Season " + run.season, points:run.titlePoints, fame:run.fame, record:Glory.summary(run),
      });
      window.GS_CAREER.saveRun(run);
      meta = window.GS_CAREER.load();
      sfx("win");
    }
    mode = "champion";
    leaveHubChrome();
    showOverlay("champion");
    $("champ-name").textContent = run.name + " · " + Glory.count(run.titles,"title");
    $("champ-copy").textContent = "+" + run.titlePoints + " Legend banked. Defend your crown in season " +
      (run.season + 1) + " with your talents, property and equipment. Stronger opponents and bigger purses await.";
    announce("Champion of Rome. Season " + run.season);
  }

  function continueVerdict() {
    // Only fast-forward a settled result. Leave the vote, rival decisions
    // and the scripted handoff between Act V encounters alone.
    if (mode !== "victory" || victoryT <= 0 || $("btn-continue").hidden) return;
    victoryT = 0;
    advance();
  }

  function advance() {
    hideBanner();
    if (spectator) return finishSpectator();
    if (exhibition) return finishExhibition();
    if (riot) return finishRiotBout();
    if (run && run.endless) {
      finishWave();
      return;
    }
    if (act === 2) {
      concludeCareerFight();
      return;
    }
    if (fightIndex >= FIGHTS.length - 1) enterCareerFromPit();
    else beginFight(fightIndex + 1);
  }

  function paintDeathPanel(summary, pts, endlessWave) {
    const tag = $("dead-prisoner-tag");
    const killer = $("dead-killer");
    const btn = $("btn-again");
    const eyebrow = $("dead-eyebrow");
    const title = $("dead-title");
    if (endlessWave !== null) {
      if (eyebrow) eyebrow.textContent = "Arena Challenge";
      if (title) title.textContent = "Blood";
      if (tag) { tag.hidden = true; tag.textContent = ""; }
      if (killer) { killer.hidden = true; killer.textContent = ""; }
      if (btn) btn.textContent = "From the first fight";
      $("dead-blurb").textContent =
        "Wave " + (endlessWave + 1) + " claimed you. +" + pts + " Legend. Best wave " + (meta.endlessBest | 0) + ".";
      return;
    }
    const n = summary && summary.number ? summary.number : 1;
    const next = summary && summary.nextPrisoner ? summary.nextPrisoner : (n + 1);
    const who = (summary && summary.killedBy) || "the sand";
    if (eyebrow) eyebrow.textContent = "Take Up the Legend";
    if (title) title.textContent = "Fallen";
    if (tag) {
      tag.hidden = false;
      tag.textContent = "Prisoner #" + n + " ends in the sand. The Brotherhood remembers.";
    }
    if (killer) {
      killer.hidden = false;
      killer.textContent = who + " ended the run" +
        (summary && summary.actReached ? (" · Act " + summary.actReached) : "") +
        (summary && summary.wins != null ? (" · " + summary.wins + " wins") : "") + ".";
    }
    const succession = (summary && summary.succession) ||
      ("+" + pts + " Legend banked. The world does not rewind. You lose the ladder — never the impact. No skipping.");
    $("dead-blurb").textContent = succession;
    if (btn) btn.textContent = "Take Up the Legend (Prisoner #" + next + ")";
  }

  function bankDeath() {
    const foe = currentCard();
    const endlessWave = run?.endless ? (run.endlessWave | 0) : null;
    const where = run && run.endless
      ? "fell in Arena Challenge at wave " + (endlessWave + 1)
      : run
        ? "fell to " + (foe ? foe.title : "the sand")
        : "fell in the pit" + (foe ? " to " + foe.title : "");
    /* Always re-load Legend so a stale in-memory meta cannot wipe unlocks. */
    meta = window.GS_CAREER.load();
    let pts = window.GS_CAREER.score({
      champion: false,
      careerWins: run ? Object.keys(run.beaten).length : 0,
      act1Cleared: run ? 4 : stats.cleared,
    });
    if (endlessWave) pts += Math.min(12, Math.floor(endlessWave / 2));
    if (run && run.endless && endlessWave > (meta.endlessBest | 0)) {
      meta.endlessBest = endlessWave;
      window.GS_CAREER.save(meta);
    }
    const record = run ? Glory.summary(run) : null;
    const state = window.GS_STORY?.getState();
    const tribute = Crowd.deed(state,state?.prisonerNumber,window.GS_STORY_DATA?.RIVALS) || Crowd.tribute(record);
    window.GS_CAREER.bank(meta, {
      name: prisonerName || (run && run.name) || "A prisoner",
      fate: where + (run?.titles ? " after " + Glory.count(run.titles,"title") : ""),
      points: pts,
      fame: run ? run.fame : 0,
      record,
    });
    meta = window.GS_CAREER.load();
    let summary = null;
    if (window.GS_STORY) {
      window.GS_STORY.noteHype(hype);
      if (run || foe) {
        summary = window.GS_STORY.noteDeath({
          name: prisonerName || (run && run.name) || "A prisoner",
          wins: run ? (run.wins | 0) : (stats.cleared | 0),
          cause: run?.endless ? "wave " + (endlessWave + 1) : foe?.title || "the sand",
          opponent: foe ? foe.title : "",
          killedBy: foe ? foe.title : "the sand",
          storyRival: foe && foe.storyRival ? foe.storyRival : null,
          killerRivalId: foe && foe.storyRival ? foe.storyRival : null,
          legendPts: pts, tribute,
          tag: null,
          tone: window.GS_STORY.dominantTone ? window.GS_STORY.dominantTone() : null,
        });
        if (!summary && window.GS_STORY.deathSummary) summary = window.GS_STORY.deathSummary();
      }
    }
    window.GS_CAREER.clearRun();
    paintDeathPanel(summary, pts, endlessWave);
  }

  function pause() {
    if (window.GS_STORY && window.GS_STORY.isOpen()) return;
    if (mode !== "fight" && mode !== "intro" && mode !== "hub") return;
    releaseControls();
    pausedFrom = mode;
    mode = "paused";
    $("btn-pause-favors").hidden = !riot && !mainCareer();
    $("btn-pause-favors").textContent = "Favors · " + (run?.favors?.length || 0);
    $("career-rule").hidden = !!(riot || exhibition || spectator);
    $("riot-rule").hidden = !riot && !exhibition && !spectator;
    if (spectator) $("riot-rule").textContent = "Resume to watch the fight or resolve your wager now.";
    if (exhibition) $("riot-rule").textContent = "Exhibition · Your career and Legend are safe.";
    $("btn-exit").hidden = !riot && !exhibition && act === 2 && pausedFrom !== "hub";
    $("btn-exit").textContent = riot ? "End Riot Run" : "Title";
    $("btn-restart").textContent = spectator ? "Resolve wager" : exhibition ? "Choose opponent" : riot?.testing ? "Edit & retry" : riot ? "New Riot Run" : "Restart run";
    if (riot) $("riot-rule").textContent = RiotUI.pauseText(riot,run,stats,fightTime);
    showOverlay("pause");
    if (window.GS_AUDIO && window.GS_AUDIO.setPaused) window.GS_AUDIO.setPaused(true);
  }

  function resume() {
    if (mode !== "paused") return;
    releaseControls();
    mode = pausedFrom || "fight";
    hideOverlay();
    refreshLesson();
    if (mode === "hub") refreshHub();
    if (window.GS_AUDIO && window.GS_AUDIO.setPaused) window.GS_AUDIO.setPaused(false);
    syncMusicScene(false);
  }

  function bootTitle() {
    favorUI.close();
    hallFromDeath = false;
    exhibition = null;
    riot = null;
    resetArenaFx();
    hideBanner();
    hidePrompt();
    const record = Riot.records(new Date().toISOString().slice(0,10));
    $("riot-best").textContent = record.today ? "Best " + record.today + " pts · Test builds" : "Daily card · Test builds";
    mode = "title";
    act = 1;
    run = null;
    enemy = null;
    partner = null;
    corpses = [];
    venue = "pit";
    player = makePlayer();
    player.x = 160;
    player.y = 110;
    gateOpen = false;
    leaveHubChrome();
    showOverlay("title");
    if (window.GS_AUDIO && window.GS_AUDIO.setPaused) window.GS_AUDIO.setPaused(false);
    syncMusicScene(true);
    paintTitleSave();
    announce("Rome Wants Blood. A prisoner, then a career, if the gate opens.");
  }

  function paintTitleSave() {
    const line = $("title-legend");
    if (line) {
      const owned = Object.keys(meta.owned).filter((k) => meta.owned[k]).length;
      const bits = [];
      if (meta.hall.length) bits.push(Glory.count(meta.hall.length,"name") + " in the hall");
      bits.push(meta.points + " Legend to spend");
      if (owned) bits.push(owned + " unlock" + (owned === 1 ? "" : "s") + " carried into the pit");
      if (meta.endlessBest) bits.push("Arena Challenge best wave " + meta.endlessBest);
      line.textContent = bits.join(". ") + ".";
    }
    const saved = window.GS_CAREER.loadRun();
    const resumeBtn = $("btn-resume-career");
    const saveLine = $("title-save");
    if (resumeBtn) {
      resumeBtn.hidden = !saved;
      resumeBtn.textContent = saved ? "Resume " + saved.name : "Resume career";
    }
    if (saveLine) {
      saveLine.hidden = !saved;
      saveLine.textContent = saved
        ? "Riot Run and Exhibition keep your career safe."
        : "";
    }
  }

  function resumeCareer() {
    const saved = window.GS_CAREER.loadRun();
    if (!saved) return;
    stats = { dealt: 0, taken: 0, perfects: 0, cleared: saved.wins || 0 };
    act = 2;
    run = saved;
    careerIndex = 0;
    banked = 0;
    prisonerName = saved.name;
    meta = window.GS_CAREER.load();
    player = makePlayer();
    if (window.GS_STORY) window.GS_STORY.beginCareer(run);
    claimFavor(() => {
      if (run.pendingVarro && !run.beaten["act5-varro"]) {
        mode = "victory";
        victoryT = 0;
        syncStreetLook();
        hideOverlay();
        return afterCareerWin(window.GS_CAREER.fightById("act5-executioner"),run);
      }
      if (run.crowned || run.pendingCrown) return finishChampion();
      returnToTown();
      showBanner("The street", run.name, run.days + (run.days === 1 ? " day" : " days") + " before the gate.", 1.6);
      announce("Career resumed.");
    });
  }

  function openCodex(which) {
    hallFromDeath = which === "hall" && mode === "dead";
    mode = "codex";
    showOverlay(which);
    if (which === "hall") window.GS_CAREER.paintHall($("hall-body"), meta);
    if (which === "legend") window.GS_CAREER.paintLegend($("legend-body"), meta);
    syncMusicScene(false);
  }

  function closeCodex() {
    if (!hallFromDeath) return bootTitle();
    hallFromDeath = false;
    mode = "dead";
    showOverlay("dead");
    syncMusicScene(false);
    $("btn-dead-hall").focus();
  }

  function onHubClick(e) {
    if (!run || mode !== "hub") return;
    if (window.GS_STORY && e.target.closest("[data-story]")) {
      window.GS_STORY.setRun(run);
      if (window.GS_STORY.handleClick(e)) {
        sfx("ui");
        return;
      }
    }
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const res = window.GS_CAREER.perform(run, b.dataset.act, b.dataset.arg || "");
    if (res.open) hubSheet = res.open;
    if (res.close) hubSheet = null;
    if (res.msg) run.note = res.msg;
    if (res.ok && window.GS_STORY && window.GS_STORY.noteGearUpgrade &&
      (b.dataset.act === "weapon" || b.dataset.act === "armor" || b.dataset.act === "refit")) {
      window.GS_STORY.noteGearUpgrade(b.dataset.act);
    }
    /* Livia clinic mission: donated supplies improve rest healing. */
    if (res.ok && b.dataset.act === "rest" && window.GS_STORY && window.GS_STORY.missionBonus) {
      const bonus = window.GS_STORY.missionBonus().healBoost | 0;
      if (bonus) {
        const max = window.GS_CAREER.hpMax(run);
        const before = run.hp;
        run.hp = Math.min(max, run.hp + bonus);
        if (run.hp > before) {
          run.note = (res.msg || "") + " Clinic supplies +" + bonus + ".";
          window.GS_CAREER.saveRun(run);
        }
      }
    }
    sfx(res.ok ? "ui" : "empty");
    announce(res.msg || run.note || "");
    if (res.fight) {
      beginCareerFight();
      return;
    }
    syncStreetLook();
    refreshHub();
    if (res.ok && ["weapon","refit"].includes(b.dataset.act)) {
      const sheet = $("hub-dock").querySelector(".hub-sheet");
      if (sheet) sheet.scrollTop = 0;
    }
  }

  function streetStop(st) {
    return { x:st.id === "market" ? 187 : st.x+st.w/2, y:st.y < 90 ? 110 : 148 };
  }

  function nearbyShop() {
    const direct = window.GS_CAREER.stationAt(player.x,player.y,2);
    if (direct) return direct;
    let best = null, distance = 45;
    for (const st of window.GS_CAREER.STATIONS) {
      const stop = streetStop(st);
      const d = Math.hypot(player.x-stop.x,player.y-stop.y);
      if (d < distance) { distance = d; best = st; }
    }
    return best;
  }

  function visitShop(st) {
    if (!st || st.id === hubSheet) return;
    hubSheet = st.id;
    refreshHub();
  }

  function updateHub(inp, dt) {
    player.flash = Math.max(0, player.flash - dt * 7);
    player.moving = false;
    if (!player.alive || document.activeElement?.tagName === "INPUT") return;
    const walking = !!(inp.mx || inp.my);
    if (walking) streetTarget = null;
    if (!walking && !streetTarget) {
      // Walking past a doorway shouldn't repaint the dock or save the run.
      // Open the nearest shop on arrival. E still opens it mid-stride.
      if (hubNear) visitShop(hubNear);
      hubNear = null;
      return;
    }
    const dx = walking ? inp.mx : streetTarget.x-player.x;
    const dy = walking ? inp.my : streetTarget.y-player.y;
    const distance = Math.hypot(dx,dy);
    const step = walking ? 76*dt : Math.min(distance,86*dt);
    const x = player.x, y = player.y;
    if (distance > 0) {
      player.x = clamp(x+dx/distance*step,22,298);
      player.y = clamp(y+dy/distance*step,108,152);
      player.facing = Math.atan2(dy,dx);
      player.moving = x !== player.x || y !== player.y;
    }
    if (walking) hubNear = nearbyShop();
    else if (step >= distance) streetTarget = null;
  }

  /* ---------- update / draw ---------- */
  function updateHazards(dt) {
    hazards.forEach((h) => {
      if (h.kind === "brazier") {
        h.burn = (h.burn || 0) + dt;
        if (Math.random() < dt * 10) ember(h.x, h.y - 8);
        if (mode === "fight" && player && player.alive && player.iFrames <= 0) {
          if (Math.hypot(player.x - h.x, player.y - h.y) < h.r + player.r - 2) {
            if (!h._tick || time - h._tick > 0.45) {
              h._tick = time;
              hurtPlayer(h.dmg || 6, h.x, h.y, 0.12, 40);
              sandBurst(player.x, player.y, 3);
            }
          }
        }
        livingFoes().forEach((e) => {
          if (Math.hypot(e.x - h.x, e.y - h.y) < h.r + e.r - 2) {
            e.vx += (e.x - h.x) * 48 * dt;
            e.vy += (e.y - h.y) * 48 * dt;
          }
        });
      } else if (h.kind === "spikes") {
        h.phase = (h.phase || 0) + dt;
        h.on = (h.phase % 2.4) > 1.5;
        if (h.on && mode === "fight" && player && player.alive && player.iFrames <= 0) {
          if (Math.hypot(player.x - h.x, player.y - h.y) < h.r) {
            if (!h._tick || time - h._tick > 0.5) {
              h._tick = time;
              hurtPlayer(h.dmg || 10, h.x, h.y, 0.18, 60);
              burst(player.x, player.y, "#e23b32", 6, 30);
            }
          }
        }
      } else if (h.kind === "trapdoor") {
        if (h.jammed) {
          h.on = false;
          return;
        }
        const prev = h.on;
        h.phase = (h.phase || 0) + dt;
        h.on = (h.phase % 3.2) > 2.15;
        if (h.on && !prev) {
          h.cycles = (h.cycles | 0) + 1;
          sandBurst(h.x, h.y, 8);
          floater(h.x, h.y - 18, "TRAPDOOR", "#e23b32");
          /* Quintus arena saboteur: jam after the house tips its hand once. */
          const perks = act5RivalPerks();
          if (perks.arenaSaboteur && h.cycles >= 1 && !hazards.some((x) => x.kind === "trapdoor" && x.jammed)) {
            jamRiggedTraps("QUINTUS · JAMMED");
          }
        }
        if (h.on && mode === "fight" && player && player.alive && player.iFrames <= 0) {
          if (Math.hypot(player.x - h.x, player.y - h.y) < h.r) {
            if (!h._tick || time - h._tick > 0.55) {
              h._tick = time;
              hurtPlayer(h.dmg || 14, h.x, h.y, 0.22, 80);
              burst(player.x, player.y, "#9a1028", 8, 36);
              player.slowT = Math.max(player.slowT || 0, 1.1);
            }
          }
        }
      }
    });
  }

  function updateParticles(dt) {
    if (mode !== "hub" && (venue === "pit" || venue === "finals" || venue === "rigged" || venue === "colosseum")) {
      hazards.forEach((h) => {
        if (h.kind === "brazier" && Math.random() < dt * 8) ember(h.x, h.y - 6);
      });
      if (venue === "pit") {
        if (Math.random() < dt * 7) ember(34, 52);
        if (Math.random() < dt * 7) ember(286, 52);
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.g || 0) * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = numbers.length - 1; i >= 0; i--) {
      const n = numbers[i];
      n.life -= dt;
      n.y += n.vy * dt;
      n.vy *= Math.exp(-1.5 * dt);
      if (n.life <= 0) numbers.splice(i, 1);
    }
    for (let i = swingArcs.length - 1; i >= 0; i--) {
      swingArcs[i].life -= dt;
      if (swingArcs[i].life <= 0) swingArcs.splice(i, 1);
    }
    for (let i = afterimages.length - 1; i >= 0; i--) {
      afterimages[i].life -= dt;
      if (afterimages[i].life <= 0) afterimages.splice(i, 1);
    }
  }

  function update(dt) {
    const before = mode;
    simulate(dt);
    // Use the simulation clock for slow motion. Once a vote starts, finish
    // the animations on the verdict clock without re-running combat.
    if (motion && !(mode==="fight" && window.GS_STORY?.isOpen())) {
      const voting = mode === "judging" || mode === "victory";
      if (voting && before!=="fight") collectGifts(dt,false);
      motion.tick(voting ? dt : dt*timeScale*(spectator?.speed || 1),mode,player,enemy,partner,corpses);
    }
  }

  function simulate(dt) {
    if (slowMoT > 0) {
      slowMoT -= dt;
      timeScale = slowMoT > 0 ? 0.35 : 1;
      if (slowMoT <= 0) timeScale = 1;
    }
    const specMul = spectator && !spectator.settling ? (spectator.speed || 1) : 1;
    const step = dt * timeScale * specMul;
    time += step;
    shake = Math.max(0, shake - dt * 1.7);
    joltAge+=dt;
    shakeX *= Math.exp(-8 * dt);
    shakeY *= Math.exp(-8 * dt);
    worldFlash = Math.max(0, worldFlash - dt * 3.2);
    if (rwbDev && rwbDev.autoWin && mode === "fight" && enemy && enemy.alive && !enemy.revealPending) {
      if (enemy.kind === "firstLegend" && (enemy.legendPhase | 0) < 2) beginVarroReveal(enemy);
      else {
        waveQueue = null;
        partner = null;
        killEnemy(enemy);
      }
    }
    if (frenzyT > 0 && (mode === "fight" || mode === "intro")) {
      frenzyT -= dt;
      if (frenzyT <= 0) hype = Math.max(0, hype - 35);
    } else if (mode === "fight") {
      hype = Math.max(0, hype - dt * (player.favor?.chant ? 1.6 : 3.2));
    }
    crowdMood *= Math.exp(-0.35 * dt);
    if (comboT > 0 && (mode === "fight" || mode === "intro")) {
      comboT -= dt;
      if (comboT <= 0) comboHits = 0;
    }
    for (let i = throwArcs.length - 1; i >= 0; i--) {
      throwArcs[i].life -= dt;
      if (throwArcs[i].life <= 0) throwArcs.splice(i, 1);
    }
    if (bandCueT > 0) {
      bandCueT -= dt;
      if (bandCueT <= 0) {
        bandCueT = 0;
        const cue = $("band-cue");
        if (cue) cue.hidden = true;
      }
    }
    if (window.GS_AUDIO) {
      const fightOn = mode === "fight" || mode === "victory" || mode === "intro";
      const house = stands && Crowd.houses[stands.house];
      const tension = stands?.tense && !stands.ended;
      const targetCrowd = fightOn ? Math.min(1,(house?.noise || 0) + hype/125 +
        (tension ? .18 : 0) + (stands?.champion ? .12 : 0)) : 0;
      if (update._lastCrowd == null || Math.abs(update._lastCrowd - targetCrowd) > 0.02) {
        update._lastCrowd = targetCrowd;
        window.GS_AUDIO.setCrowd(targetCrowd);
      }
    }
    updateParticles(motion && (mode==="judging" || mode==="victory") ? dt : step);

    if (mode === "title") {
      player.facing = -Math.PI / 2 + Math.sin(time * 0.8) * 0.7;
      player.x = 160 + Math.sin(time * 0.55) * 16;
      player.y = 112 + Math.cos(time * 0.4) * 5;
      return;
    }
    if (mode === "dead" || mode === "mercy" || mode === "rival-fate" || mode === "free" || mode === "champion" || mode === "codex") return;

    if (mode === "hub") {
      if (window.GS_STORY?.isOpen()) return;
      if (bannerT > 0) {
        bannerT -= step;
        if (bannerT <= 0) hideBanner();
      }
      updateHub(gather(), step);
      return;
    }

    if (mode === "judging") {
      verdictT -= dt;
      player.flash = Math.max(0, player.flash - step * 8);
      if (enemy) enemy.flash = Math.max(0, enemy.flash - step * 8);
      if (!player.alive) {
        player.vx = damp(player.vx, step);
        player.vy = damp(player.vy, step);
        tryMove(player, player.vx * step, player.vy * step);
      }
      if (verdictT <= 0) revealVerdict();
      return;
    }

    if (mode === "victory") {
      // Act V keeps the victory screen up during the handoff to the next bout.
      if (victoryT > 0 && (victoryT -= dt) <= 0) advance();
      return;
    }

    const inp = gather();
    if (enemy?.waitingForAttack) {
      // Practice stays safe until a strike actually starts. A tap during a
      // roll, a held shield or an empty stamina bar cannot release the foe.
      stepPlayer(inp,step);
      separate();
      const opening = player.action === "attack" || player.action === "special";
      if (opening) enemy.waitingForAttack = false;
      if (mode === "intro") {
        introT -= step;
        bannerT = introT;
      }
      if (mode === "intro" && (opening || introT <= 0)) {
        mode = "fight";
        fightTime = 0;
        hideBanner();
      } else if (opening) refreshLesson();
      if (mode==="fight" && stands?.time<2.5 && !opening) updateAudience(step);
      return;
    }
    if (mode === "intro") {
      // Starting early also releases the opposing fighter.
      if (inp.attack || inp.special) {
        mode = "fight";
        fightTime = 0;
        hideBanner();
        stepPlayer(inp,step);
        return;
      }
      introT -= step;
      if (bannerT > 0) bannerT -= step;
      stepPlayer(inp, step);
      if (mode !== "intro") return;
      updateEnemy(step);
      separate();
      updateHazards(step);
      collectGifts(step);
      if (introT <= 0) {
        mode = "fight";
        fightTime = 0;
        hideBanner();
        refreshLesson();
      }
      return;
    }

    fightTime += step;
    if (riot) riot.time += step;
    if (dare && !dare.won) {
      dare.left -= step;
      if (dare.event==="survive" && dare.left<=6) meetDare("survive");
    }
    if (bannerT > 0) {
      bannerT -= step;
      if (bannerT <= 0) hideBanner();
    }
    stepPlayer(inp, step);
    if (mode !== "fight" || enemy?.revealPending) return;
    updateEnemy(step);
    if (mode !== "fight") return;
    tickFavors(step);
    if (mode !== "fight" || enemy?.revealPending) return;
    separate();
    updateHazards(step);
    if (mode === "fight" && (riot || run?.fire || enemy?.kind === "vesper")) updateArenaEvent(step);
    if (mode !== "fight") return;
    collectGifts(step);
    updateAudience(step);
    checkLesson();
    if (spectator && player && enemy && player.alive && enemy.alive) {
      const hRatio = player.hpMax ? player.hp / player.hpMax : 1;
      const fRatio = enemy.hpMax ? enemy.hp / enemy.hpMax : 1;
      if (!spectator.sawComeback && spectator.lastHeroHp < 0.35 && hRatio > 0.55) {
        spectator.sawComeback = true;
        pitCall("comeback");
      }
      if (!spectator.sawUpset && spectator.spec && spectator.spec.trueP < 0.45 &&
          hRatio > fRatio + 0.2 && fRatio < 0.55) {
        spectator.sawUpset = true;
        pitCall("upset");
      }
      if (hRatio < 0.28 && fRatio < 0.28) pitCall("low");
      spectator.lastHeroHp = hRatio;
      spectator.lastFoeHp = fRatio;
    }
  }

  function drawText(g, text, x, y, color, scale, opt) {
    const str = String(text).toUpperCase();
    const o = opt || {};
    /* Crisp callouts under the logical to physical scale */
    const px = (scale == null ? 5 : (scale <= 1 ? 4.2 : scale >= 2 ? 6.5 : 5.5));
    const size = o.size || px;
    g.save();
    g.font = "700 " + size + "px \"Share Tech Mono\", \"Courier New\", monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.miterLimit = 2;
    g.lineWidth = o.outline == null ? 1.15 : o.outline;
    g.strokeStyle = "rgba(5,3,8,0.92)";
    g.fillStyle = color;
    const tx = Math.round(x * 10) / 10;
    const ty = Math.round(y * 10) / 10;
    if (o.outline !== 0) g.strokeText(str, tx, ty);
    g.fillText(str, tx, ty);
    g.restore();
  }

  function drawWeapon(g, x, y, angle, len, thick, fill, edge, style) {
    const steps = Math.max(1, Math.ceil(len));
    const side = angle + Math.PI / 2;
    for (let pass = 0; pass < 2; pass++) {
      g.fillStyle = pass === 0 ? edge : fill;
      const rad = pass === 0 ? thick + (style && style.brutal ? 1 : 0) : Math.max(0, thick - 1);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = Math.round(x + Math.cos(angle) * len * t);
        const py = Math.round(y + Math.sin(angle) * len * t);
        const size = rad * 2 + 1;
        g.fillRect(px - rad, py - rad, size, size);
        /* Jagged / barbed teeth along the blade */
        if (pass === 1 && style && (style.jagged || style.barbed) && i > 2 && i < steps - 1 && (i % 3 === 0)) {
          const tooth = style.barbed ? 3 : 2;
          const ox = Math.round(Math.cos(side) * tooth);
          const oy = Math.round(Math.sin(side) * tooth);
          g.fillStyle = edge;
          g.fillRect(px + ox - 1, py + oy - 1, 2, 2);
          g.fillStyle = fill;
        }
      }
    }
    /* Hammer head / brutal tip */
    if (style && style.brutal) {
      const tipX = Math.round(x + Math.cos(angle) * len);
      const tipY = Math.round(y + Math.sin(angle) * len);
      g.fillStyle = edge;
      g.fillRect(tipX - 4, tipY - 3, 8, 6);
      g.fillStyle = fill;
      g.fillRect(tipX - 3, tipY - 2, 6, 4);
    } else {
      const tipX = Math.round(x + Math.cos(angle) * (len + 1));
      const tipY = Math.round(y + Math.sin(angle) * (len + 1));
      g.fillStyle = fill;
      g.fillRect(tipX - 1, tipY - 1, 2, 2);
    }
  }

  function weaponAngleFor(ent, isPlayer, ph) {
    if (isPlayer && player.action === "attack") {
      const u = clamp((player.actionT - 0.02) / 0.18, 0, 1);
      return player.facing + (-1.2 + u * 2.35);
    }
    if (isPlayer && player.action === "block") return player.facing + 0.7;
    if (!isPlayer && ph && ph.tag === "spin") return time * 14;
    if (!isPlayer && ph && ph.cock) {
      const u = clamp(ent.phaseT / ph.t, 0, 1);
      return ent.facing - 1.4 * ph.cock * (0.35 + 0.65 * u);
    }
    if (!isPlayer && ph && ph.tag === "strike") return ent.facing + 0.95;
    if (!isPlayer && ph && ph.tag === "stagger") return ent.facing + 1.7;
    return (isPlayer ? player.facing : ent.facing) + 0.5;
  }

  function drawShadow(g, x, y, r, hero = false) {
    if (fx) return fx.contact(g,x,y,r,hero);
    const rx = Math.max(6, r * 1.15);
    const ry = Math.max(2.5, r * 0.42);
    const cx = Math.round(x);
    const cy = Math.round(y) + 1;
    g.save();
    const rad = g.createRadialGradient(cx, cy, 0.5, cx, cy, rx);
    rad.addColorStop(0, "rgba(0,0,0,0.55)");
    rad.addColorStop(0.55, "rgba(0,0,0,0.28)");
    rad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rad;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function artSpriteKey(ent, isPlayer) {
    if (!window.GS_ASSETS) return null;
    if (isPlayer) {
      const ap = attackProfile();
      let pose = ent.moving && Math.floor(ent.walked / 9) % 2 ? 1 : 0;
      if (ent.action === "dodge") pose = 1;
      if (ent.action === "salute") pose = 2;
      if (ent.action === "attack") pose = ent.actionT < ap.hitStart ? 2 : ent.actionT < ap.hitEnd + 0.055 ? 3 : 0;
      if (ent.action === "special") {
        const t = ent.actionT;
        if (ap.special === "flurry") pose = (t * 25 | 0) % 2 ? 3 : 2;
        else {
          const contact = {cleave:.16,break:.16,circle:.26,net:.14,uppercut:.1,bash:.08};
          pose = t < (contact[ap.special] || .06) ? 2 : 3;
        }
      }
      if (!ent.alive) pose = 0;
      if (spectator && ent.spriteOverride) {
        const key = window.GS_ASSETS.spriteKeyFor
          ? window.GS_ASSETS.spriteKeyFor(ent.spriteOverride, false)
          : ent.spriteOverride;
        if (key && window.GS_ASSETS.get(key)) return key;
      }
      if (window.GS_ASSETS.get(ap.id + pose)) return ap.id + pose;
    }
    if (ent?.echo) {
      const tag=currentPhase(ent)?.tag;
      const key=ent.echo+(tag==="windup" ? 2 : tag==="strike" || tag==="spin" ? 3 : 0);
      if (window.GS_ASSETS.get(key)) return key;
    }
    const kind = isPlayer ? "player" : (motion && ent ? motion.bodyFor(ent) : ent?.kind);
    const key = window.GS_ASSETS.spriteKeyFor(kind, isPlayer);
    return window.GS_ASSETS.get(key) ? key : null;
  }

  function drawActor(g, ent, sprite, isPlayer) {
    const ph = isPlayer ? null : currentPhase(ent);
    if (motion) {
      const style = isPlayer ? attackProfile().id : ent.echo;
      const frame = motion.pose(ent,isPlayer,style,ph);
      const art = window.GS_ASSETS;
      const key = art.get(frame.key) ? frame.key : artSpriteKey(ent,isPlayer);
      if (key) {
        const large = !isPlayer && ["boss","aelia","varro","executioner","firstLegend"].includes(ent.kind);
        const flare = ph?.tag==="windup" && ph.flare && ph.t-ent.phaseT<=ph.flare;
        const accent = window.GS_SEATS.HANDCRAFTED[ent.kind] && ent.weapon?.color;
        const rim = flare ? "#fffcdd" : accent && ["windup","strike","gap"].includes(ph?.tag) ? accent : frame.rim ? frame.rim : isPlayer && ent.alive ?
          (frenzyT>0 ? "#ffda5e" : "#84fff5") : ent.echo && ent.alive ? "#ff478b" : null;
        const baseX = frame.prone ? ent.x+frame.dx : ent.x;
        const baseY = frame.prone ? ent.y+frame.dy : ent.y;
        const span = frame.prone ? art.DRAW[key].w*0.48 : ent.r+4;
        fx.contact(g,baseX,baseY,span*(large?1.15:1),isPlayer && ent.alive);
        art.drawSprite(g,key,ent.x+frame.dx,ent.y+frame.dy-frame.lift,{
          facingRight:frame.right,scale:large?1.18:1,flash:frame.prone?0:ent.flash,rim,
          tint:ent.enraged || ph?.tag==="roar" ? "#ff4229" : null,tintAlpha:0.13,
        });
        if (isPlayer && ent.alive && (mode==="fight" || mode==="intro")) fx.guard(g,player,frenzyT>0);
        return;
      }
    }
    const moving = isPlayer
      ? Math.hypot(player.vx, player.vy) > 8
      : Math.hypot(ent.vx || 0, ent.vy || 0) > 6;
    const lift = Math.sin(time * (moving ? 14 : 3));
    const bob = (isPlayer && player.action !== "dodge") || (!isPlayer && ent.alive !== false)
      ? (fx ? lift * (moving ? 0.85 : 0.35) : Math.round(lift)) : 0;
    const face = isPlayer ? player.facing : ent.facing;
    const facingRight = Math.cos(face) >= 0 && !(ph && ph.tag === "spin");
    const flip = !facingRight;
    const dead = isPlayer ? !player.alive : ent.alive === false;
    const scale = 2;
    const frame = (sprite === "hound" || sprite === "lion") ? (Math.floor(time * 8) % 2) : 0;
    let tint = null;
    if (!isPlayer && ent.enraged) tint = "rgba(255,50,30,0.38)";
    if (!isPlayer && ph && ph.tag === "roar") tint = "rgba(255,40,20,0.55)";
    if (!isPlayer && (ent.kind === "boss" || ent.kind === "aelia" || ent.kind === "varro" ||
        ent.kind === "executioner" || ent.kind === "firstLegend")) {
      tint = tint || "rgba(255,225,74,0.18)";
    }
    const flash = isPlayer ? player.flash : ent.flash;
    const side = face + Math.PI / 2;
    const hx = isPlayer ? player.x : ent.x;
    const originY = (isPlayer ? player.y : ent.y) + bob;
    const lunge = (isPlayer && player.action === "attack") ? 3
      : (!isPlayer && ph && ph.tag === "strike") ? 4 : 0;
    const recoil = (isPlayer && player.action === "hurt") ? -2
      : (!isPlayer && ent.flash > 0.4) ? -2 : 0;
    const drawX = hx + Math.cos(face) * (lunge + recoil);
    const hand = originY - (sprite === "hound" || sprite === "lion" ? 8 : sprite === "townHero" ? 22 : 14);
    const holdX = drawX + Math.cos(side) * 7 + Math.cos(face) * 2;
    const holdY = hand + Math.sin(side) * 2;
    let artKey = artSpriteKey(ent, isPlayer);
    // Match the impact pose to the existing damage phase. The grounded
    // stance continues to determine the position of the health bar.
    const striking = !isPlayer && !dead && (ph?.tag === "strike" || ph?.tag === "spin");
    if (fx && striking && !ent.echo && window.GS_ASSETS.get(ent.kind + "Strike")) {
      artKey = ent.kind + "Strike";
    }
    const pounce = fx && !reduceMotion && striking && (ent.kind === "hound" || ent.kind === "lion");
    const air = pounce ? Math.sin(Math.PI * clamp(ent.phaseT / ph.t, 0, 1)) * 7 : 0;
    const windup = fx && !dead && ph?.tag === "windup" && ph.flare && ph.t - ent.phaseT <= ph.flare;
    const bossScale = (!isPlayer && (ent.kind === "boss" || ent.kind === "aelia" || ent.kind === "varro" ||
      ent.kind === "executioner" || ent.kind === "firstLegend")) ? 1.18 : 1;

    if (isPlayer && player.action === "dodge") {
      player.trail.forEach((tr, i) => {
        if (artKey && window.GS_ASSETS) {
          window.GS_ASSETS.drawSprite(g, artKey, tr.x, tr.y, {
            facingRight: Math.cos(tr.facing != null ? tr.facing : face) >= 0,
            alpha: 0.2 + i * 0.08,
            tint: "#ff3db8",
            tintAlpha: 0.55,
          });
        } else {
          window.GS_SPRITES.draw(g, sprite, tr.x, tr.y, { scale, flip, alpha: 0.18 + i * 0.08, frame });
        }
      });
    }

    drawShadow(g, hx, isPlayer ? player.y : ent.y, (ent.r + 4) * (bossScale > 1 ? 1.15 : 1), isPlayer && !dead);

    if (isPlayer && player.look && player.look.cape && !artKey) {
      g.fillStyle = player.look.cape;
      g.fillRect(Math.round(hx) - 7, Math.round(originY) - 22, 4, 12);
      g.fillRect(Math.round(hx) + 3, Math.round(originY) - 20, 4, 10);
    }

    const weapon = isPlayer
      ? (player.weaponLook || { len: 18, thick: 1, color: "#d8dde8", edge: "#050308", jagged: true })
      : ent.weapon;
    const ang = weaponAngleFor(isPlayer ? player : ent, isPlayer, ph);
    /* Art sprites already include weapons — only draw procedural blades as fallback */
    const drawProcWeapon = !artKey;

    if (drawProcWeapon && weapon && ph && ph.cock) {
      drawWeapon(g, holdX, holdY, ang, weapon.len, weapon.thick, weapon.color, weapon.edge, weapon);
    }

    g.save();
    if (dead) {
      g.translate(Math.round(drawX), Math.round(originY));
      g.rotate(1.15);
      g.translate(-Math.round(drawX), -Math.round(originY));
    }
    if (artKey && window.GS_ASSETS) {
      window.GS_ASSETS.drawSprite(g, artKey, drawX, originY, {
        facingRight,
        flash,
        tint,
        tintAlpha: tint ? 0.32 : 0,
        rim: windup ? "#fffcdd" : fx && isPlayer && !dead ? (frenzyT > 0 ? "#ffda5e" : "#84fff5") : null,
        scale: bossScale,
        bob: -air,
      });
    } else {
      window.GS_SPRITES.draw(g, sprite, drawX, originY, { scale, flip, flash, tint, frame });
      if (isPlayer && player.look && player.look.helm) {
        g.fillStyle = player.look.helm;
        g.fillRect(Math.round(drawX) - 4, Math.round(originY) - 32, 8, 2);
      }
    }
    g.restore();

    if (drawProcWeapon && weapon && !(ph && ph.cock)) {
      drawWeapon(g, holdX, holdY, ang, weapon.len, weapon.thick, weapon.color, weapon.edge, weapon);
      if (isPlayer && player.action === "attack") {
        const back = weaponAngleFor(player, true, null) - 0.45;
        g.globalAlpha = 0.55;
        drawWeapon(g, holdX, holdY, back, weapon.len - 2, 1, "#ff3db8", "#050308", weapon);
        g.globalAlpha = 0.35;
        drawWeapon(g, holdX, holdY, back - 0.35, weapon.len - 4, 1, "#2ef0e0", "#050308");
        g.globalAlpha = 1;
      }
    }

    if (isPlayer && fx) fx.guard(g,player,frenzyT > 0);
    else if (isPlayer && player.action === "block") {
      g.strokeStyle = frenzyT > 0 ? "#ffe14a" : "#2ef0e0";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(hx, originY - 12, 13, player.facing - 1.05, player.facing + 1.05);
      g.stroke();
      g.strokeStyle = "#ff2d4a";
      g.lineWidth = 1;
      g.beginPath();
      g.arc(hx, originY - 12, 16, player.facing - 1.15, player.facing + 1.15);
      g.stroke();
      const bx = Math.round(hx + Math.cos(player.facing) * 12);
      const by = Math.round(originY - 12 + Math.sin(player.facing) * 10);
      g.fillStyle = "#5a6478";
      g.fillRect(bx - 4, by - 5, 8, 10);
      g.fillStyle = "#050308";
      g.fillRect(bx - 4, by - 5, 8, 1);
      g.fillRect(bx - 4, by + 4, 8, 1);
      g.fillStyle = "#ffe14a";
      g.fillRect(bx - 1, by - 1, 2, 3);
      /* Spikes on shield */
      g.fillStyle = "#f4efe6";
      g.fillRect(bx - 1, by - 7, 2, 2);
      g.fillRect(bx + 4, by - 1, 2, 2);
      g.fillRect(bx - 6, by - 1, 2, 2);
    }

    if (!isPlayer && ph && (ph.tag === "guard" || ph.guardRaise)) {
      const bright = ph.tag === "guard";
      g.strokeStyle = bright ? "#ffe14a" : "#2ef0e0";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(hx, originY - 14, bright ? 16 : 12, ent.facing - 1.2, ent.facing + 1.2);
      g.stroke();
    }
  }

  // The player judges distance from their feet. Show the actual attack
  // reach, including the player's radius. A rush sweeps a circle along its
  // projected path. Authored feints and guard rings keep their own shapes.
  function threatPath(g, e, ph, rimOnly=false) {
    const tel = ph.telegraph;
    const next = ph.tag === "windup" ? e.pattern.phases[e.phase+1] : ph;
    const hit = next?.hit;
    const strike = hit && hit.shape === tel.shape ? hit : null;
    const r = strike ? player.r : 0;
    const range = (strike?.range ?? tel.range) + r;
    g.save();
    g.translate(e.x,e.y);
    g.rotate(e.facing);
    g.beginPath();
    if (tel.shape === "cone") {
      const half = (strike?.arc ?? tel.arc)/2;
      if (!rimOnly) g.moveTo(0,0);
      g.arc(0,0,range,-half,half);
      if (!rimOnly) g.closePath();
    } else if (tel.shape === "lane") {
      if (hit?.persist && hit.shape === "circle" && next.move) {
        const radius = hit.range + player.r;
        const end = next.move * next.t;
        g.arc(end,0,radius,-Math.PI/2,Math.PI/2);
        g.arc(0,0,radius,Math.PI/2,Math.PI*1.5);
        g.closePath();
      } else {
        const width = (strike?.width ?? tel.width)+2*r;
        const length = strike?.length ?? strike?.range ?? tel.length;
        g.rect(-r,-width/2,length+2*r,width);
      }
    } else {
      g.arc(0,0,range,0,Math.PI*2);
    }
    g.restore();
  }

  function drawTelegraph(g, e) {
    const ph = currentPhase(e);
    if (!ph || !ph.telegraph || !e.alive) return;
    const tel = ph.telegraph;
    const remain = ph.t - e.phaseT;
    const flare = ph.tag === "windup" && ph.flare && remain <= ph.flare;
    if (ph.knife && remain<.19) {
      g.save();g.translate(e.x,e.y-10);g.rotate(e.facing);
      const travel=(1-remain/.19)*Math.min(94,dist(e,player));
      g.translate(travel,0);g.fillStyle="#ff83be";g.fillRect(-11,-.45,10,.9);
      g.fillStyle="#fff8d5";g.beginPath();g.moveTo(6,0);g.lineTo(-2,-1.4);g.lineTo(-2,1.4);g.fill();
      g.restore();
    }
    const progress = clamp(e.phaseT/ph.t,0,1);
    g.save();
    threatPath(g,e,ph);
    if (tel.shape !== "ring") {
      g.globalAlpha = flare ? .4 : .14 + .16*progress;
      g.fillStyle = tel.color;
      g.fill();
    }
    g.globalAlpha = .95;
    g.lineWidth = flare ? 1 : .7;
    g.strokeStyle = flare ? "#fffbea" : tel.color;
    g.stroke();
    g.restore();
    const pattern=e.pattern.id;
    if (!window.GS_SEATS.HANDCRAFTED[e.kind]) return;
    const t=progress;
    g.save();
    g.translate(e.x,e.y);
    g.strokeStyle=flare ? "#fffbea" : tel.color;
    g.lineWidth=1;
    if(pattern==="mariusRush"){
      g.rotate(e.facing);
      for(let i=0;i<3;i++) {
        const x=16+i*20+t*13;
        g.beginPath();g.moveTo(x,-6);g.lineTo(x+5,0);g.lineTo(x,6);g.stroke();
      }
    }else if(pattern==="euclidRead"){
      g.rotate(e.facing);
      g.setLineDash([2,3]);
      g.beginPath();g.moveTo(8,0);g.lineTo(tel.range,0);g.stroke();
      g.setLineDash([]);
      g.strokeRect(tel.range-2.5,-2.5,5,5);
    }else if(ph.tag==="guard" && (pattern==="valeriaNeedle" || pattern==="luciusGuard")){
      // A shrinking arc tracks the live counter window.
      g.beginPath();g.arc(0,0,tel.range+2,-Math.PI/2,Math.PI*(1.5-2*t));g.stroke();
    }else if(pattern==="cassianScript" && ph.tag==="pose"){
      g.fillStyle=hype>=65 ? "#85ffeb" : "#ffba6b";
      for(let i=0;i<10;i++) {
        g.rotate(Math.PI/5);
        g.fillRect(24+t*6,-.5,3,1);
      }
    }
    g.restore();
  }

  function crowdExcited() {
    return hype > 55 || frenzyT > 0 || shake > 0.35 || crowdMood > 0.35 || (enemy && !enemy.alive);
  }

  function drawPitTorch(g, x, y, color) {
    g.fillStyle = "#2a2228";
    g.fillRect(x - 1, y, 3, 7);
    g.fillStyle = "#5a5460";
    g.fillRect(x - 4, y, 9, 2);
    const f = Math.floor(time * (frenzyT > 0 ? 18 : 12) + x) % 3;
    const core = color || (frenzyT > 0 ? "#ff3db8" : "#e24a22");
    g.fillStyle = core;
    g.fillRect(x - 2, y - 5 - f, 5, 5);
    g.fillStyle = f === 2 ? "#fff6d8" : (color === "#2ef0e0" ? "#e8ffff" : "#ffb15a");
    g.fillRect(x - 1, y - 7 - f, 3, 4);
    g.fillStyle = "#fff6d8";
    g.fillRect(x, y - 8 - f, 1, 2);
  }

  function drawCrowdRow(g, yBase, scale) {
    const hypeN = hype / 100;
    const excited = crowdExcited();
    const frenzy = frenzyT > 0;
    const moodUp = crowdMood > 0.2;
    const moodDown = crowdMood < -0.15;
    const strobe = frenzy && ((Math.floor(time * 14) % 2) === 0);
    const tunics = ["#6a1828", "#2a2430", "#1a3a3a", "#4a1830", "#3a2418", "#1a1018", "#2a1828"];
    /* crowd[] is built back-tier-first so rows overlap correctly */
    crowd.forEach((c) => {
      const tier = c.tier || 0;
      const speed = 2.0 + hypeN * 5 + (frenzy ? 5 : 0) + Math.max(0, crowdMood) * 3;
      const leap = (moodUp || frenzy) && Math.sin(time * (4 + hypeN * 6) + c.ph) > 0.72 ? -2 - hypeN * 2 : 0;
      const bob = Math.sin(time * speed + c.ph) * (1 + hypeN * 2.2 + (frenzy ? 2 : 0)) + leap;
      const lean = excited
        ? Math.sin(time * 2.4 + c.ph) * (1.8 + hypeN)
        : moodDown
          ? Math.sin(time * 1.1 + c.ph) * 0.6
          : 0;
      const raise = Math.sin(time * (3 + hypeN * 5) + c.ph * 1.7) > (excited || moodUp ? -0.25 : 0.78);
      const y = yBase - c.h * scale - tier * 5.5 + bob;
      const x = c.x + lean;
      const w = Math.max(4, Math.round(6 * scale) - Math.floor(tier * 0.4));
      let tunic = tunics[c.tint % tunics.length];
      if (strobe && c.odd) tunic = c.tint % 2 ? "#ff3db8" : "#2ef0e0";
      g.fillStyle = tunic;
      g.fillRect(x | 0, y | 0, w, c.h * scale + 4);
      /* Head silhouette */
      g.fillStyle = "#0a0608";
      g.fillRect((x + 1) | 0, (y - 3) | 0, Math.max(3, w - 2), 4);
      if (c.odd) {
        g.fillStyle = frenzy ? "#ff3db8" : "#3a2418";
        g.fillRect((x + 2) | 0, (y - 5) | 0, 2, 2);
      }
      if (raise || (c.fist && (excited || frenzy))) {
        g.fillStyle = frenzy ? "#ffe14a" : (hypeN > 0.65 ? "#ff2d4a" : "#c4b39a");
        g.fillRect((x + w - 1) | 0, (y - 9) | 0, 2, 8);
        if (frenzy || hypeN > 0.75 || moodUp) {
          g.fillRect((x - 1) | 0, (y - 8) | 0, 2, 6);
          /* Fist knob */
          g.fillStyle = frenzy ? "#fff6d8" : "#e8dcc8";
          g.fillRect((x + w - 1) | 0, (y - 10) | 0, 3, 2);
        }
      }
      if (c.banner) {
        const flap = Math.round(Math.sin(time * 6 + c.ph) * 2);
        const bcol = c.tint % 3 === 0 ? "#9a1028" : c.tint % 3 === 1 ? "#ff3db8" : "#1a6a6a";
        g.fillStyle = bcol;
        g.fillRect((x + 1) | 0, (y - 14 + flap) | 0, 5, 9);
        /* Tattered edge */
        g.fillStyle = "#050308";
        g.fillRect((x + 4) | 0, (y - 6 + flap) | 0, 2, 2);
        g.fillStyle = c.tint % 3 === 2 ? "#2ef0e0" : "#ffe14a";
        g.fillRect((x + 2) | 0, (y - 12 + flap) | 0, 3, 2);
      }
      if (c.torch) {
        const col = (c.tint + tier) % 2 ? "#2ef0e0" : "#ff3db8";
        drawPitTorch(g, x + 2, y - 2, col);
      }
    });
  }

  function drawPortcullis(g, x, y, w, h, open) {
    g.fillStyle = "#121018";
    g.fillRect(x - 3, y - 4, w + 6, 6);
    g.fillStyle = "#3a343c";
    g.fillRect(x - 2, y - 3, w + 4, 3);
    /* Arch */
    g.fillStyle = "#1a141c";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#050308";
    g.fillRect(x + 3, y + 2, w - 6, h - 4);
    const lift = open ? -Math.min(16, 10 + Math.sin(time * 2) * 0) : 0;
    const gateY = y + 2 + lift;
    g.fillStyle = "#2a2830";
    for (let i = 0; i < 6; i++) g.fillRect(x + 4 + i * 4, gateY, 2, h - 8);
    for (let i = 0; i < 4; i++) g.fillRect(x + 3, gateY + 3 + i * 5, w - 6, 2);
    /* Spikes on gate */
    g.fillStyle = "#8a8490";
    for (let i = 0; i < 6; i++) g.fillRect(x + 4 + i * 4, gateY - 3, 2, 3);
    g.fillStyle = "#5a5460";
    g.fillRect(x - 2, y, 2, h);
    g.fillRect(x + w, y, 2, h);
  }

  function drawPitEnclosure(g) {
    const cx = ARENA.cx;
    const cy = ARENA.cy;
    const rx = ARENA.rx;
    const ry = ARENA.ry;
    /* Towering stone ring — sample ellipse shell */
    for (let a = 0; a < Math.PI * 2; a += 0.07) {
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const x = cx + cos * (rx + 6);
      const y = cy + sin * (ry + 5);
      const shade = 28 + ((Math.sin(a * 5) * 10) | 0);
      g.fillStyle = "rgb(" + (shade + 4) + "," + shade + "," + (shade + 8) + ")";
      g.fillRect((x - 4) | 0, (y - 10) | 0, 8, 14);
      g.fillStyle = "#0a0608";
      g.fillRect((x - 4) | 0, (y + 3) | 0, 8, 2);
      /* Spikes crowning the ledge */
      g.fillStyle = "#8a8490";
      g.fillRect((x - 1) | 0, (y - 16) | 0, 2, 6);
      g.fillStyle = "#c8c0b8";
      g.fillRect(x | 0, (y - 18) | 0, 1, 2);
    }
    /* Inner wall face */
    g.strokeStyle = "#1a1418";
    g.lineWidth = 6;
    g.beginPath();
    g.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "#3a343c";
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(cx, cy, rx - 1, ry - 1, 0, 0, Math.PI * 2);
    g.stroke();
    /* Hanging chains */
    [[50, 48], [270, 48], [100, 40], [220, 40], [160, 36]].forEach(([hx, hy], i) => {
      g.fillStyle = "#4a4450";
      for (let k = 0; k < 5; k++) {
        const sway = Math.sin(time * 2 + i + k * 0.4) * 1;
        g.fillRect((hx + sway) | 0, hy + k * 5, 2, 4);
      }
    });
    /* Tattered Roman banners on pit walls */
    [[70, 52], [250, 52], [160, 44]].forEach(([bx, by], i) => {
      const flap = Math.round(Math.sin(time * 4 + i) * 2);
      g.fillStyle = i === 1 ? "#ff3db8" : "#9a1028";
      g.fillRect(bx, by, 12, 18 + flap);
      g.fillStyle = "#050308";
      g.fillRect(bx + 9, by + 12 + flap, 3, 4);
      g.fillStyle = "#ffe14a";
      g.fillRect(bx + 3, by + 4, 6, 5);
      g.fillRect(bx + 5, by + 9, 2, 5);
    });
  }

  function drawWoodStands(g) {
    g.fillStyle = "#100c10";
    g.fillRect(0, 0, W, 38);
    drawCrowdRow(g, 20, 1);
    drawPitEnclosure(g);
    /* Spiked rail */
    g.fillStyle = "#1a1418";
    g.fillRect(0, 30, W, 6);
    for (let x = 2; x < W; x += 7) {
      g.fillStyle = "#8a8490";
      g.fillRect(x, 26, 2, 5);
    }
  }

  function drawMarbleStands(g) {
    const finals = venue === "finals" || venue === "rigged";
    g.fillStyle = finals ? "#140810" : "#121018";
    g.fillRect(0, 0, W, 38);
    drawCrowdRow(g, 18, 1);
    drawPitEnclosure(g);
    g.fillStyle = "#1a1418";
    g.fillRect(0, 30, W, 6);
    g.fillStyle = finals ? "#ff3db8" : "#2ef0e0";
    g.fillRect(0, 30, W, 1);
    for (let x = 2; x < W; x += 7) {
      g.fillStyle = "#c8c0b8";
      g.fillRect(x, 26, 2, 5);
    }
    if (finals) {
      g.fillStyle = frenzyT > 0 || hype > 70 ? "#ffe14a" : "#9a1028";
      g.fillRect(132, 2, 56, 12);
      g.fillStyle = "#050308";
      g.fillRect(148, 5, 8, 5);
      g.fillStyle = "#ff2d4a";
      g.fillRect(160, 5, 8, 5);
    }
  }

  function drawBanners(g) {
    /* Extra wall banners between stands and pit */
    const colors = ["#9a1028", "#ff3db8", "#7a0c1c"];
    for (let i = 0; i < 5; i++) {
      const x = 28 + i * 58;
      const flap = Math.round(Math.sin(time * 5 + i) * 2);
      g.fillStyle = colors[i % colors.length];
      g.fillRect(x, 36, 11, 16 + flap);
      g.fillStyle = "#ffe14a";
      g.fillRect(x + 3, 40, 5, 4);
      g.fillStyle = "#5a5460";
      g.fillRect(x + 4, 33, 2, 5);
    }
  }

  function drawStands(g) {
    if (venue === "provincial") { drawWoodStands(g); return; }
    if (venue === "colosseum" || venue === "finals" || venue === "rigged") { drawMarbleStands(g); return; }
    g.fillStyle = "#08060a";
    g.fillRect(0, 0, W, 40);
    drawCrowdRow(g, 18, 1);
    drawPitEnclosure(g);
    for (let x = 2; x < W; x += 8) {
      g.fillStyle = "#121018";
      g.fillRect(x, 28, 4, 10);
      g.fillStyle = "#8a8490";
      g.fillRect(x + 1, 24, 2, 5);
    }
    g.fillStyle = "#ff2d4a";
    g.fillRect(0, 28, W, 1);
    /* Alternating cyan / magenta gallery torches */
    for (let i = 0; i < 8; i++) {
      const tx = 16 + i * 40;
      drawPitTorch(g, tx, 14, i % 2 ? "#2ef0e0" : "#ff3db8");
    }
  }

  function drawTorch(g, x, y) {
    drawPitTorch(g, x, y, frenzyT > 0 ? "#ff3db8" : "#e24a22");
  }

  function drawGate(g) {
    drawPortcullis(g, 146, 148, 28, 30, gateOpen);
    if (gateOpen) {
      const grd = g.createLinearGradient(0, 148, 0, 178);
      grd.addColorStop(0, "rgba(255,61,184,0)");
      grd.addColorStop(1, "rgba(255,225,74,0.75)");
      g.fillStyle = grd;
      g.fillRect(149, 150, 22, 26);
    }
    /* Side gates feel locked */
    drawPortcullis(g, 8, 88, 18, 22, false);
    drawPortcullis(g, 294, 88, 18, 22, false);
  }

  // Lighting buffer reused so we don't allocate a canvas every frame.
  const lightBuf = document.createElement("canvas");
  lightBuf.width = W;
  lightBuf.height = H;
  const lightCtx = lightBuf.getContext("2d");

  function drawLightingFast(g) {
    /* Painted arena already has lighting — keep a light vignette only */
    if (window.GS_ASSETS && window.GS_ASSETS.get("arenaBg")) {
      g.save();
      g.globalCompositeOperation = "source-over";
      const pulse = frenzyT > 0 ? (0.08 + 0.05 * Math.sin(time * 16)) : 0.18;
      const grd = g.createRadialGradient(ARENA.cx, ARENA.cy, 40, ARENA.cx, ARENA.cy, 150);
      grd.addColorStop(0, "rgba(0,0,0,0)");
      grd.addColorStop(1, frenzyT > 0
        ? ("rgba(40,0,24," + pulse.toFixed(2) + ")")
        : "rgba(4,2,8,0.28)");
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
      g.restore();
      return;
    }
    lightCtx.clearRect(0, 0, W, H);
    lightCtx.globalCompositeOperation = "source-over";
    /* Deep vignette — trapped in the pit */
    const night = venue === "pit" ? 0.68 : venue === "finals" ? 0.55 : venue === "colosseum" ? 0.42 : 0.32;
    const dusk = frenzyT > 0
      ? "rgba(48,0,28," + (night * 0.9) + ")"
      : "rgba(4,2,8," + night + ")";
    lightCtx.fillStyle = dusk;
    lightCtx.fillRect(0, 0, W, H);
    lightCtx.globalCompositeOperation = "destination-out";
    const flicker = 4 + Math.sin(time * 11) * 4 + (frenzyT > 0 ? Math.sin(time * 22) * 4 : 0);
    const lights = [
      { x: 36, y: 58, r: 70 + flicker },
      { x: 284, y: 58, r: 68 + Math.sin(time * 9 + 1) * 4 },
      { x: 48, y: 140, r: 40 + flicker * 0.5 },
      { x: 272, y: 140, r: 40 },
      { x: player.x, y: player.y - 6, r: 56 + (frenzyT > 0 ? 12 : 0) },
    ];
    livingFoes().forEach((e) => {
      lights.push({ x: e.x, y: e.y, r: (e.kind === "boss" || e.kind === "aelia" || e.kind === "varro") ? 48 : 28 });
    });
    if (gateOpen) lights.push({ x: 160, y: 170, r: 74 });
    hazards.forEach((h) => {
      if (h.kind === "brazier") lights.push({ x: h.x, y: h.y - 8, r: 40 + Math.sin(time * 13 + h.x) * 4 });
    });
    lights.forEach((L) => {
      const rad = lightCtx.createRadialGradient(L.x, L.y, 4, L.x, L.y, L.r);
      rad.addColorStop(0, "rgba(0,0,0,1)");
      rad.addColorStop(1, "rgba(0,0,0,0)");
      lightCtx.fillStyle = rad;
      lightCtx.beginPath();
      lightCtx.arc(L.x, L.y, L.r, 0, Math.PI * 2);
      lightCtx.fill();
    });
    lightCtx.globalCompositeOperation = "source-over";
    g.drawImage(lightBuf, 0, 0);
    /* Warm brazier glow + punk gallery accents */
    g.save();
    g.globalCompositeOperation = "lighter";
    [
      { x: 36, y: 50, c0: frenzyT > 0 ? "rgba(255,61,184,0.4)" : "rgba(255,150,50,0.32)" },
      { x: 284, y: 50, c0: frenzyT > 0 ? "rgba(46,240,224,0.38)" : "rgba(255,150,50,0.3)" },
      { x: 48, y: 140, c0: "rgba(255,140,40,0.22)" },
      { x: 272, y: 140, c0: "rgba(255,140,40,0.22)" },
    ].forEach((L) => {
      const rad = g.createRadialGradient(L.x, L.y, 2, L.x, L.y, 42);
      rad.addColorStop(0, L.c0);
      rad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rad;
      g.beginPath();
      g.arc(L.x, L.y, 42, 0, Math.PI * 2);
      g.fill();
    });
    if (frenzyT > 0) {
      const pulse = 0.08 + 0.06 * Math.sin(time * 16);
      g.fillStyle = "rgba(255,61,184," + pulse + ")";
      g.fillRect(0, 0, W, 40);
    }
    g.restore();
  }

  /* ---------- High-detail dark pixel-art Town (career hub) ---------- */
  let townStreetCanvas = null;

  function buildTownStreet() {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    const rnd = mulberry32(0xc0bb1e);
    /* Night sky / far wall */
    g.fillStyle = "#08060c";
    g.fillRect(0, 0, W, 62);
    for (let y = 0; y < 62; y += 5) {
      for (let x = -4; x < W; x += 9) {
        const shade = 14 + ((x + y * 3) % 7) + Math.floor(rnd() * 6);
        g.fillStyle = "rgb(" + shade + "," + (shade - 2) + "," + (shade + 4) + ")";
        g.fillRect(x + ((y / 5) % 2) * 3, y, 8, 4);
        g.fillStyle = "#050308";
        g.fillRect(x + ((y / 5) % 2) * 3, y + 4, 8, 1);
      }
    }
    /* Cobblestone street */
    g.fillStyle = "#121018";
    g.fillRect(0, 56, W, H - 56);
    for (let y = 56; y < H; y += 5) {
      const ox = ((y / 5) | 0) % 2 ? 3 : 0;
      for (let x = -6; x < W; x += 7) {
        const n = rnd();
        const base = 28 + Math.floor(n * 22) + ((x + y) % 5);
        const r = base + 2;
        const gg = base;
        const b = base + 6;
        g.fillStyle = "rgb(" + r + "," + gg + "," + b + ")";
        g.fillRect(x + ox, y, 6, 4);
        g.fillStyle = "rgba(5,3,8,0.55)";
        g.fillRect(x + ox, y + 4, 6, 1);
        g.fillRect(x + ox + 5, y, 1, 4);
        if (n > 0.82) {
          g.fillStyle = "rgba(180,190,210,0.18)";
          g.fillRect(x + ox + 1, y + 1, 2, 1);
        }
        if (n > 0.93) {
          g.fillStyle = "rgba(5,3,8,0.7)";
          g.fillRect(x + ox + 2, y + 2, 3, 1);
        }
      }
    }
    /* Wet puddle shapes (color filled dynamically each frame) */
    townStreetCanvas = c;
  }

  function hubPix(g, x, y, col, w, h) {
    g.fillStyle = col;
    g.fillRect(Math.round(x), Math.round(y), w == null ? 1 : w, h == null ? 1 : h);
  }

  function drawTownHero(g) {
    if (!player) return;
    if (motion) {
      // Use the same distance-based stride and weapon poses as the arena.
      const style = attackProfile().id;
      const frame = motion.pose(player,true,style);
      const art = window.GS_ASSETS;
      fx.contact(g,player.x,player.y,11,true);
      art.drawSprite(g,art.get(frame.key) ? frame.key : "hero",
        player.x+frame.dx,player.y+frame.dy-frame.lift,
        {facingRight:frame.right,rim:"#88efef"});
      return;
    }
    const dx = player.x - (player._hx == null ? player.x : player._hx);
    const dy = player.y - (player._hy == null ? player.y : player._hy);
    const walk = Math.hypot(dx, dy) > 0.2;
    player._hx = player.x;
    player._hy = player.y;
    if (walk) player._walkT = time;
    const recentlyWalked = player._walkT != null && (time - player._walkT) < 0.12;
    const facingRight = Math.cos(player.facing) >= 0;
    const bob = recentlyWalked
      ? Math.round(Math.sin(time * 16) * 1)
      : Math.round(Math.sin(time * 2.4) * 1);
    drawShadow(g, player.x, player.y, 10);
    if (window.GS_ASSETS && window.GS_ASSETS.get("hero")) {
      const pose = attackProfile().id + (recentlyWalked ? Math.floor(time * 8) % 2 : 0);
      window.GS_ASSETS.drawSprite(g, window.GS_ASSETS.get(pose) ? pose : "hero", player.x, player.y + bob, {
        facingRight, rim:fx ? "#88efef" : null,
      });
    } else {
      const frame = recentlyWalked ? (Math.floor(time * 8) % 2) : 0;
      window.GS_SPRITES.draw(g, "townHero", player.x, player.y + bob, {
        scale: 2,
        flip: !facingRight,
        frame,
      });
    }
  }

  function drawHubFireFX(g) {
    /* Animated glow + rising sparks on braziers / forge (art already has flames) */
    const sites = [
      { x: 28, y: 150, c: "rgba(255,140,40,0.22)" },
      { x: 292, y: 150, c: "rgba(255,140,40,0.22)" },
      { x: 112, y: 48, c: "rgba(255,120,30,0.2)" },
      { x: 208, y: 42, c: "rgba(255,61,184,0.12)" },
      { x: 278, y: 44, c: "rgba(46,240,224,0.12)" },
    ];
    g.save();
    g.globalCompositeOperation = "lighter";
    sites.forEach((s, i) => {
      const flick = 0.75 + 0.25 * Math.sin(time * (9 + i) + i);
      const a = (0.22 * flick).toFixed(2);
      const col = i === 3 ? ("rgba(255,61,184," + a + ")")
        : i === 4 ? ("rgba(46,240,224," + a + ")")
        : ("rgba(255,140,40," + a + ")");
      const rad = g.createRadialGradient(s.x, s.y, 2, s.x, s.y, 26 + flick * 6);
      rad.addColorStop(0, col);
      rad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rad;
      g.beginPath();
      g.arc(s.x, s.y, 32, 0, Math.PI * 2);
      g.fill();
      if ((Math.floor(time * 12) + i) % 3 === 0) {
        const ex = s.x + Math.sin(time * 7 + i * 2) * 6;
        const ey = s.y - 8 - ((time * 28 + i * 11) % 18);
        g.fillStyle = i % 2 ? "#ffe14a" : "#ff6a2a";
        g.fillRect(ex | 0, ey | 0, 1, 2);
      }
    });
    g.restore();
  }

  // Extend the click targets through the signs and counters in the new artwork.
  function districtAt(x, y) {
    if (x < 0 || x > W || y < 0 || y > H) return null;
    if (y >= 4 && y <= 78) {
      const index = x < 77 ? 0 : x < 153 ? 1 : x < 233 ? 2 : 3;
      return window.GS_CAREER.STATIONS[index];
    }
    return window.GS_CAREER.stationAt(x,y,2);
  }

  function drawHubScene(g) {
    const district = fx && window.GS_ASSETS.get("district");
    const townBg = district || window.GS_ASSETS?.get("townBg");
    if (district) fx.background(g,district);
    else if (townBg) {
      g.imageSmoothingEnabled = true;
      g.drawImage(townBg, 0, 0, W, H);
      g.imageSmoothingEnabled = false;
    } else {
      if (!townStreetCanvas) buildTownStreet();
      g.drawImage(townStreetCanvas, 0, 0);
    }

    const stations = window.GS_CAREER.STATIONS;
    if (district) {
      fx.atmosphere(g, "district", time);
      const hover = screen.matches(":hover") && districtAt(mouse.wx, mouse.wy);
      screen.style.cursor = hover ? "pointer" : "default";
      for (const s of stations) {
        const active = (hubNear ? hubNear.id : hubSheet) === s.id;
        const selected = hover === s || active;
        const color = active ? "#dcff32" : hover === s ? "#5dffed" : "#f8f2e5";
        const upper = s.y < 90;
        const x = s.id === "market" ? 187 : s.x + s.w/2;
        const y = upper ? 22 : s.y + s.h/2;
        if (!upper) {
          g.fillStyle = selected ? color : "#10090bef";
          g.beginPath();
          g.moveTo(x-15,y-5);
          g.lineTo(x+17,y-5);
          g.lineTo(x+15,y+5);
          g.lineTo(x-17,y+5);
          g.fill();
          drawText(g, s.label, x, y+0.4, selected ? "#130913" : color, 1, {size:5.3,outline:0});
        }
        if (!selected) continue;
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(x-2.6,y+6);
        g.lineTo(x+2.6,y+6);
        g.lineTo(x,y+9);
        g.fill();
      }
      drawTownHero(g);
      return;
    }
    /* Painted YARD plaque (SMITH/MARKET/HEAL already have signs in the art) */
    (function drawYardSign() {
      const sx = 28, sy = 58;
      g.fillStyle = "#2a1c14";
      g.fillRect(sx, sy, 36, 12);
      g.fillStyle = "#5a4434";
      g.fillRect(sx + 1, sy + 1, 34, 10);
      g.fillStyle = "#050308";
      g.fillRect(sx, sy, 36, 1);
      g.fillRect(sx, sy + 11, 36, 1);
      drawText(g, "YARD", sx + 18, sy + 6, hubSheet === "yard" ? "#ffe14a" : "#e8dcc8", 1, { size: 4.2, outline: 0.9 });
    })();
    /* Proximity / selection highlight — signs are already in the art */
    stations.forEach((s) => {
      const here = hubSheet === s.id;
      const cx = s.x + s.w / 2;
      const cy = s.y > 90 ? s.y + s.h / 2 : 118;
      const near = player && Math.hypot(player.x - cx, player.y - cy) < 48;
      if (!here && !near) return;
      g.save();
      if (s.y > 90) {
        g.globalAlpha = here ? 0.55 : 0.25;
        g.strokeStyle = here ? "#ffe14a" : "#2ef0e0";
        g.lineWidth = here ? 2 : 1;
        g.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
      } else {
        /* Upper shops: soft floor wash + thin top rim — no big empty box over art */
        const gx = s.x + s.w / 2;
        const gy = 78;
        const rad = g.createRadialGradient(gx, gy, 2, gx, gy, 28);
        rad.addColorStop(0, here ? "rgba(255,225,74,0.22)" : "rgba(46,240,224,0.12)");
        rad.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = rad;
        g.beginPath();
        g.ellipse(gx, gy, 30, 10, 0, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = here ? 0.7 : 0.35;
        g.strokeStyle = here ? "#ffe14a" : "#2ef0e0";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(s.x + 4, s.y + s.h - 2);
        g.lineTo(s.x + s.w - 4, s.y + s.h - 2);
        g.stroke();
      }
      g.restore();
      if (s.id === "home" || s.id === "court" || s.id === "gate") {
        const labelY = s.y - 5;
        hubPix(g, s.x + s.w / 2 - 14, labelY - 1, "rgba(5,3,8,0.65)", 28, 7);
        drawText(g, s.label, s.x + s.w / 2, labelY, here ? "#ffe14a" : "#f4efe6", 1, { size: 4 });
      }
    });

    drawHubFireFX(g);
    drawTownHero(g);
  }

  function drawingHub() {
    return mode === "hub" || (mode === "paused" && pausedFrom === "hub");
  }

  function drawArenaCrowdOverlay(g) {
    const hypeN = hype / 100;
    const frenzy = frenzyT > 0;
    const voting=mode==="judging" && verdict;
    const live = mode==="fight" || mode==="intro" || voting || mode==="victory";
    if (fx && stands && live) {
      const vote = voting && !verdict.act4Fate ? verdict.bloodPercent :
        verdict && (mode==="victory" || verdict._fatePicked) ? (verdict.blood ? 100 : 0) : null;
      fx.spectators(g,crowd,stands,time,hype,vote,Crowd.houses[stands.house].color);
    }
    const verdictColor = verdict && mode === "victory"
      ? (verdict.blood ? "rgba(255,32,50," : "rgba(46,240,224,") : null;
    /* Soft torch glows over the painted upper stands — no chunky silhouette bars */
    g.save();
    g.globalCompositeOperation = "lighter";
    const torches = [
      { x: 36, y: 18 }, { x: 72, y: 14 }, { x: 108, y: 16 }, { x: 148, y: 12 },
      { x: 188, y: 12 }, { x: 228, y: 16 }, { x: 264, y: 14 }, { x: 296, y: 18 },
    ];
    torches.forEach((t, i) => {
      const glow = verdictColor || (i % 2 === 0 ? "rgba(46,240,224," : "rgba(255,61,184,");
      const a = (verdictColor ? 0.85 : 0.14 + hypeN * 0.22 + (frenzy ? 0.16 : 0)) * (0.65 + 0.35 * Math.sin((reduceMotion ? 0 : time) * 7.5 + i * 0.9));
      const r = 11 + hypeN * 6 + (frenzy ? 4 : 0);
      const rad = g.createRadialGradient(t.x, t.y, 1, t.x, t.y, r);
      rad.addColorStop(0, glow + a.toFixed(2) + ")");
      rad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rad;
      g.beginPath();
      g.arc(t.x, t.y, r, 0, Math.PI * 2);
      g.fill();
    });
    /* Hype rim-light / vignette pulse along the upper stands */
    if (hypeN > 0.15 || frenzy) {
      const pulse = (0.04 + hypeN * 0.1) * (0.7 + 0.3 * Math.sin((reduceMotion ? 0 : time) * (frenzy ? 14 : 5)));
      const band = g.createLinearGradient(0, 0, 0, 36);
      band.addColorStop(0, frenzy
        ? ("rgba(255,61,184," + (pulse + 0.08).toFixed(2) + ")")
        : ("rgba(46,240,224," + pulse.toFixed(2) + ")"));
      band.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = band;
      g.fillRect(0, 0, W, 36);
    }
    g.restore();
  }

  function drawArenaBrazierFX(g) {
    /* Six pit braziers matching the painted arena corners / rim */
    const spots = [
      { x: 52, y: 78 }, { x: 268, y: 78 },
      { x: 42, y: 128 }, { x: 278, y: 128 },
      { x: 96, y: 148 }, { x: 224, y: 148 },
    ];
    g.save();
    g.globalCompositeOperation = "lighter";
    spots.forEach((s, i) => {
      const flick = 0.7 + 0.3 * Math.sin(time * (9.5 + i * 0.8) + i);
      const rad = g.createRadialGradient(s.x, s.y, 1, s.x, s.y, 20 + flick * 4);
      rad.addColorStop(0, "rgba(255,170,50," + (0.32 * flick).toFixed(2) + ")");
      rad.addColorStop(0.45, "rgba(255,90,20," + (0.12 * flick).toFixed(2) + ")");
      rad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rad;
      g.beginPath();
      g.arc(s.x, s.y, 24, 0, Math.PI * 2);
      g.fill();
      /* Rising sparks */
      const sparkN = 2 + ((Math.floor(time * 10) + i) % 2);
      for (let k = 0; k < sparkN; k++) {
        const rise = ((time * 26 + i * 13 + k * 7) % 16);
        const sx = s.x + Math.sin(time * 4 + i + k) * 3;
        const sy = s.y - 4 - rise;
        g.fillStyle = k % 2 ? "#ffe14a" : "#ff8a3a";
        g.globalAlpha = Math.max(0, 1 - rise / 16) * 0.85;
        g.fillRect(sx, sy, 1.2, 1.8);
      }
      g.globalAlpha = 1;
    });
    g.restore();
  }

  function drawCounter(g) {
    if (spectator || mode !== "fight" || player.counterT <= 0 || !player.alive) return;
    const x = player.x, y = player.y+10;
    const ready = freeActions() || player.stam >= attackProfile().stam;
    const color = ready ? "#ffda81" : "#ff9b7a";
    const width = 36;
    g.save();
    g.fillStyle = "#10070bf2";
    g.fillRect(x-width/2,y-3.5,width,8.5);
    g.fillStyle = color;
    g.fillRect(x-width/2,y+4,width*clamp(player.counterT/counterDuration(),0,1),1);
    drawText(g,ready ? "Click · Counter" : "Low stamina",x,y+.4,color,1,{size:3.75,outline:0});
    g.restore();
  }

  function drawFavors(g) {
    const f = player.favor;
    if (!f || mode !== "fight") return;
    g.save();
    if (f.quake) {
      const q = f.quake;
      const fade = q.life / .32;
      g.globalAlpha = fade;
      g.lineWidth = 2 * fade;
      g.strokeStyle = f.wildfire ? "#ff8734" : "#ffdd95";
      g.beginPath();
      g.arc(q.x,q.y,46 - 39 * fade * fade,0,Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
    }
    if (f.shielded || f.fangT > 0) {
      g.lineWidth = 1;
      g.strokeStyle = f.shielded ? "#ffdd95" : "#d786ff";
      g.beginPath();
      g.ellipse(player.x,player.y,11,4,0,0,Math.PI * 2);
      g.stroke();
    }
    for (const e of livingFoes()) {
      if (e.burnHits) {
        for (let i=0;i<9;i++) {
          const t = (i * .37 + time * 1.7) % 1;
          g.fillStyle = t > .6 ? "#ffe597" : "#ff6924";
          g.fillRect(e.x+Math.sin(i*5+t)*9,e.y-t*17,1.6,3-t*2);
        }
      }
      if (e.knifeT > 0) {
        g.save();
        g.translate(e.x-8,e.y-10-e.knifeT*64);
        g.rotate(-.55);
        g.fillStyle = "#c486ff";
        g.fillRect(-4,-4,8,1.5);
        g.fillStyle = "#fce6ff";
        g.beginPath();
        g.moveTo(-1.8,-3);
        g.lineTo(0,8);
        g.lineTo(1.8,-3);
        g.fill();
        g.restore();
      }
    }
    g.restore();
  }

  function drawWorld(g) {
    if (drawingHub()) {
      drawHubScene(g);
      return;
    }
    const eclipse = (riot || venue === "finals") && window.GS_ASSETS?.get("eclipse");
    const scene = eclipse ? "eclipse" : venue;
    const painted = fx && window.GS_ASSETS.get(scene);
    const arenaBg = painted || eclipse || window.GS_ASSETS?.get("arenaBg");
    if (painted) {
      fx.background(g,painted,ARENA);
      drawArenaCrowdOverlay(g);
      fx.atmosphere(g,scene,time,hype,frenzyT > 0);
      if (rally?.chant && stands && mode==="fight") fx.ovation(g,rally.chant,Crowd.houses[stands.house].color);
      if (frenzyT > 0) fx.boundary(g,ARENA,true);
    } else if (arenaBg) {
      g.imageSmoothingEnabled = true;
      g.drawImage(arenaBg, 0, 0, W, H);
      g.imageSmoothingEnabled = false;
      drawArenaCrowdOverlay(g);
      if (!eclipse) drawArenaBrazierFX(g);
    } else {
      g.drawImage(floorCanvas, 0, 0);
      drawStands(g);
      if (venue === "pit") {
        drawTorch(g, 36, 48);
        drawTorch(g, 284, 48);
        drawGate(g);
      } else drawBanners(g);
    }
    if (!painted && venue === "provincial") {
      g.fillStyle = "rgba(255, 225, 74, 0.05)";
      g.fillRect(0, 0, W, H);
    } else if (!painted && venue === "colosseum") {
      g.fillStyle = "rgba(46, 240, 224, 0.04)";
      g.fillRect(0, 0, W, H);
    } else if (!painted && (venue === "finals" || venue === "rigged")) {
      g.fillStyle = "rgba(255, 61, 184, 0.07)";
      g.fillRect(0, 0, W, H);
    }
    if (frenzyT > 0) {
      const pulse = 0.06 + 0.05 * (0.5 + 0.5 * Math.sin(time * 14));
      g.fillStyle = "rgba(255, 61, 184," + pulse + ")";
      g.fillRect(0, 0, W, H);
      if (!painted) {
        g.strokeStyle = "rgba(255, 225, 74, 0.45)";
        g.lineWidth = 2;
        g.setLineDash([5, 4]);
        g.beginPath();
        g.ellipse(ARENA.cx, ARENA.cy, ARENA.rx - 4, ARENA.ry - 3, 0, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }
    }
    decals.forEach((d) => {
      g.fillStyle = d.color;
      g.fillRect(Math.round(d.x), Math.round(d.y), d.s, d.s);
      if (d.s > 1) {
        g.fillStyle = "rgba(5,3,8,0.35)";
        g.fillRect(Math.round(d.x) + 1, Math.round(d.y) + 1, 1, 1);
      }
    });
    drawArenaEvent(g);
    livingFoes().forEach((e) => drawTelegraph(g, e));
    if (enemy && !enemy.alive) drawTelegraph(g, enemy);

    hazards.forEach((h) => {
      // Collision geometry must stay visible even over a painted background.
      g.save();
      g.beginPath();
      g.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      g.fillStyle = h.kind === "pillar" ? (fx ? "#10090a55" : "#10090acc") : "#ff4c1229";
      g.fill();
      g.lineWidth = 0.65;
      g.strokeStyle = h.solid ? "#bfafa575" : h.on ? "#ff3555" : "#ffa23399";
      g.stroke();
      g.restore();
      if (fx && fx.hazard(g,h,time)) return;
      if (h.kind === "pillar") {
        g.fillStyle = "#1a1820";
        g.fillRect(Math.round(h.x - 7), Math.round(h.y - 22), 14, 26);
        g.fillStyle = "#5a6478";
        g.fillRect(Math.round(h.x - 8), Math.round(h.y - 24), 16, 4);
        g.fillStyle = "#050308";
        g.fillRect(Math.round(h.x - 6), Math.round(h.y - 18), 4, 8);
        /* Chains + spikes */
        g.fillStyle = "#9aa3b2";
        g.fillRect(Math.round(h.x - 10), Math.round(h.y - 16), 2, 14);
        g.fillRect(Math.round(h.x + 8), Math.round(h.y - 16), 2, 14);
        g.fillStyle = "#f4efe6";
        g.fillRect(Math.round(h.x - 3), Math.round(h.y - 26), 2, 3);
        g.fillRect(Math.round(h.x + 1), Math.round(h.y - 26), 2, 3);
        g.fillStyle = "#ff2d4a";
        g.fillRect(Math.round(h.x - 8), Math.round(h.y - 24), 16, 1);
      } else if (h.kind === "brazier") {
        g.fillStyle = "#121018";
        g.fillRect(Math.round(h.x - 6), Math.round(h.y - 4), 12, 8);
        g.fillStyle = "#5a6478";
        g.fillRect(Math.round(h.x - 8), Math.round(h.y - 6), 16, 3);
        g.fillStyle = "#ff2d4a";
        g.fillRect(Math.round(h.x - 8), Math.round(h.y - 6), 16, 1);
        drawTorch(g, h.x, h.y - 10);
      } else if (h.kind === "spikes") {
        const on = h.on;
        g.fillStyle = on ? "#ff2d4a" : "#2a1820";
        for (let i = -2; i <= 2; i++) {
          const sx = Math.round(h.x + i * 5);
          const sy = Math.round(h.y + (on ? -6 : -2));
          g.fillRect(sx, sy, 3, on ? 10 : 5);
          if (on) {
            g.fillStyle = "#ffe14a";
            g.fillRect(sx, sy, 3, 2);
            g.fillStyle = "#ff2d4a";
          }
        }
      } else if (h.kind === "trapdoor") {
        const on = h.on && !h.jammed;
        if (h.leaked && !on && !h.jammed && h.phase%3.2>1.15) {
          g.save();
          g.lineWidth=1.2; g.strokeStyle="#ff5376";
          g.beginPath();g.arc(h.x,h.y,h.r,0,Math.PI*2);g.stroke();
          g.restore();
        }
        g.fillStyle = h.jammed ? "#1a3a3a" : (on ? "#3a0810" : "#1a1218");
        g.fillRect(Math.round(h.x - 14), Math.round(h.y - 6), 28, 12);
        g.fillStyle = h.jammed ? "#3ecfcf" : (on ? "#ff2d4a" : "#5a4038");
        g.fillRect(Math.round(h.x - 14), Math.round(h.y - 6), 28, 2);
        g.fillRect(Math.round(h.x - 14), Math.round(h.y + 4), 28, 2);
        if (on) {
          g.fillStyle = "#9a1028";
          g.fillRect(Math.round(h.x - 10), Math.round(h.y - 3), 20, 6);
        }
        if (h.jammed) {
          g.fillStyle = "#3ecfcf";
          g.fillRect(Math.round(h.x - 2), Math.round(h.y - 8), 4, 4);
        }
      }
    });

    /* Visible throw arcs from the stands */
    if (!motion) throwArcs.forEach((arc) => {
      g.save();
      g.globalAlpha = Math.max(0, arc.life / arc.max) * 0.75;
      g.strokeStyle = "#ffe14a";
      g.lineWidth = 1.4;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(arc.x0, arc.y0);
      const mx = (arc.x0 + arc.x1) / 2;
      const my = Math.min(arc.y0, arc.y1) - 28;
      g.quadraticCurveTo(mx, my, arc.x1, arc.y1);
      g.stroke();
      g.fillStyle = "#ffe14a";
      g.globalAlpha = Math.max(0, arc.life / arc.max) * 0.9;
      g.beginPath();
      g.arc(arc.x1, arc.y1, 2.2, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });

    gifts.forEach((gf) => {
      if (gf.landed) return; /* landed gifts Y-sort with fighters */
      if (gf.tx != null) {
        g.save();
        g.globalAlpha = motion ? 0.18:0.4;
        g.strokeStyle = "#ffe14a";
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(gf.tx, gf.ty, 8, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }
      if (motion) fx.throwTrail(g,gf);
      if (fx) return fx.gift(g,gf,0);
      g.fillStyle = gf.kind === "heal" ? "#b8ff3a" : gf.kind === "stam" ? "#2ef0e0" : gf.kind === "buff" ? "#ff2d4a" : "#ffe14a";
      g.beginPath();
      g.arc(gf.x, gf.y, 3, 0, Math.PI * 2);
      g.fill();
    });

    if (!fx) swingArcs.forEach((arc) => {
      const life = Math.max(0, arc.life / arc.max);
      g.save();
      g.lineCap = "round";
      g.lineJoin = "round";
      g.globalAlpha = life * 0.82;
      g.strokeStyle = "#ff3db8";
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(arc.x, arc.y - 8, arc.range * 0.72, arc.facing - arc.arc / 2, arc.facing + arc.arc / 2);
      g.stroke();
      g.strokeStyle = "rgba(46,240,224,0.9)";
      g.lineWidth = 1.1;
      g.beginPath();
      g.arc(arc.x, arc.y - 8, arc.range * 0.62, arc.facing - arc.arc / 2 + 0.08, arc.facing + arc.arc / 2 - 0.08);
      g.stroke();
      /* Fine spark ticks along the slash */
      g.fillStyle = "#ffe14a";
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const a = arc.facing - arc.arc / 2 + arc.arc * t;
        const r = arc.range * 0.7;
        const px = arc.x + Math.cos(a) * r;
        const py = arc.y - 8 + Math.sin(a) * r;
        g.globalAlpha = life * (0.35 + 0.45 * Math.sin(t * Math.PI));
        g.beginPath();
        g.arc(px, py, 0.9, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    });

    if (motion) motion.ground(g,attackProfile().id);
    afterimages.forEach((a) => {
      const facingRight = Math.cos(a.facing) >= 0;
      if (window.GS_ASSETS && window.GS_ASSETS.get("hero")) {
        window.GS_ASSETS.drawSprite(g, artSpriteKey(player,true), a.x, a.y, {
          facingRight,
          alpha: Math.max(0, a.life / 0.22) * 0.45,
          tint: "#ff3db8",
          tintAlpha: 0.65,
        });
      } else {
        g.globalAlpha = Math.max(0, a.life / 0.22) * 0.35;
        window.GS_SPRITES.draw(g, "townHero", a.x, a.y, {
          scale: 2,
          flip: !facingRight,
          alpha: 1,
          tint: frenzyT > 0 ? "rgba(255,61,184,0.55)" : "rgba(46,240,224,0.4)",
        });
        g.globalAlpha = 1;
      }
    });

    const actors = [{ y: player.y, draw: () => drawActor(g, player, "townHero", true) }];
    corpses.forEach((c) => actors.push({ y: c.y, draw: () => drawActor(g, c, c.sprite, false) }));
    if (enemy) actors.push({ y: enemy.y, draw: () => drawActor(g, enemy, enemy.sprite, false) });
    if (partner) actors.push({ y: partner.y, draw: () => drawActor(g, partner, partner.sprite, false) });
    gifts.forEach((gf) => {
      if (!gf.landed) return;
      actors.push({
        y: gf.y,
        draw: () => {
          const bob = motion ? (reduceMotion ? 0 : -3*gf.ring**2*Math.abs(Math.sin((1-gf.ring)*10))) :
            Math.sin(time * 6 + gf.bob) * 2;
          if (gf.ring > 0) {
            g.save();
            g.globalAlpha = Math.min(1, gf.ring) * 0.85;
            g.strokeStyle = gf.kind === "heal" ? "#b8ff3a" : gf.kind === "buff" ? "#ff3db8" : "#ffe14a";
            g.lineWidth = 1.6;
            g.beginPath();
            g.arc(gf.tx || gf.x, gf.ty || gf.y, 10 + (1 - gf.ring) * 8, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }
          if (fx) return fx.gift(g,gf,bob);
          g.fillStyle = gf.kind === "heal" ? "#b8ff3a" : gf.kind === "stam" ? "#2ef0e0" : gf.kind === "buff" ? "#ff2d4a" : "#ffe14a";
          g.beginPath();
          g.arc(gf.x, gf.y + bob, 3.2, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#f4efe6";
          g.fillRect(Math.round(gf.x - 1), Math.round(gf.y - 5 + bob), 2, 2);
        },
      });
    });
    actors.sort((a, b) => a.y - b.y);
    actors.forEach((a) => a.draw());
    drawFavors(g);
    if (fx && (mode === "fight" || mode === "intro")) fx.bindings(g,player,[enemy,partner]);
    motion?.sparks(g);
    if (fx && player.action==="salute") fx.salute(g,player);
    if (fx && mode==="judging" && verdict.won && enemy) {
      const angle = Math.atan2(enemy.y-player.y,enemy.x-player.x);
      fx.finish(g,enemy,attackProfile().id,angle,(verdict.wave ? 0.45 : 0.8)-verdictT);
    }
    if (fx && swingArcs.length) {
      const style = attackProfile().id;
      swingArcs.forEach(arc => fx.trail(g,arc,style));
    }

    particles.forEach((p) => {
      g.globalAlpha = Math.max(0, p.life / p.max);
      g.fillStyle = p.color;
      g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
      g.globalAlpha = 1;
    });

    if (!painted) drawLightingFast(g);

    livingFoes().forEach((foe) => {
      const ph = currentPhase(foe);
      const boss = ["boss","varro","aelia","vesper","executioner","firstLegend"].includes(foe.kind);
      const spec = window.GS_ASSETS?.DRAW[artSpriteKey(foe,false)];
      const barW = boss ? 34 : 22;
      const headH = Math.ceil((spec?.h || 32) * (boss && foe.kind !== "vesper" ? 1.18 : 1)) + 6;
      const bx = Math.round(foe.x - barW / 2);
      const by = Math.round(foe.y - headH);
      g.fillStyle = "#0a0409";
      if (fx) {
        g.fillRect(bx-0.7,by-0.7,barW+1.4,4.4);
        g.fillStyle = boss ? "#ffe082" : "#ff7799";
        g.fillRect(bx,by+3.2,barW,0.2);
      } else g.fillRect(bx - 2, by - 2, barW + 4, 6);
      g.fillStyle = "#2a1018";
      g.fillRect(bx, by, barW, 3);
      g.fillStyle = (foe.kind === "boss" || foe.kind === "aelia") ? "#ffe14a" : "#ff2d4a";
      g.fillRect(bx, by, Math.max(0, Math.round(barW * (foe.hp / foe.hpMax))), 3);
      if (ph?.tag !== "windup" || !ph.telegraph || !ph.flare) return;
      const flare = ph.t-foe.phaseT <= ph.flare;
      const progress = clamp(foe.phaseT/ph.t,0,1);
      // A steady white edge replaces a strobe. The notch marks when the
      // final warning begins, even if the floor is obscured by other fighters.
      g.fillStyle = "#100911";
      g.fillRect(bx-.7,by+3.6,barW+1.4,2.5);
      g.fillStyle = flare ? "#fffbea" : ph.telegraph.color;
      g.fillRect(bx,by+4.1,barW*progress,1.4);
      g.fillStyle = "#fffbea";
      g.fillRect(bx+barW*clamp(1-ph.flare/ph.t,0,1),by+3.8,.5,2);
      if (!flare) return;
      g.save();
      threatPath(g,foe,ph,true);
      g.globalAlpha = .9;
      g.strokeStyle = "#fffbea";
      g.lineWidth = .8;
      g.stroke();
      g.restore();
    });

    drawCounter(g);
    numbers.forEach((n) => {
      const life = n.big ? 0.95 : 0.75;
      g.globalAlpha = Math.max(0, n.life / life);
      drawText(g, n.text, n.x, n.y, n.color, n.big ? 2 : 1,
        {size:motion ? (n.big ? 5.2:4.35) : (n.big?6.8:5),outline:fx ? 1.3 : 1.15});
      g.globalAlpha = 1;
    });

    if (player.alive && player.hp / player.hpMax < 0.34 && (mode === "fight" || mode === "intro")) {
      const a = (0.34 - player.hp / player.hpMax) / 0.34;
      const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 6));
      const rad = g.createRadialGradient(W / 2, H / 2, 36, W / 2, H / 2, 120);
      rad.addColorStop(0, "rgba(90,0,0,0)");
      rad.addColorStop(1, "rgba(80,0,0," + (a * pulse * 0.75) + ")");
      g.fillStyle = rad;
      g.fillRect(0, 0, W, H);
    }

    if (worldFlash > 0 && !(motion && reduceMotion)) {
      g.fillStyle = frenzyT > 0
        ? ("rgba(255,61,184," + (worldFlash * (motion?0.11:0.28)) + ")")
        : ("rgba(255,244,220," + (worldFlash * (motion?0.09:0.22)) + ")");
      g.fillRect(0, 0, W, H);
    }

    /* Titus Sand Kick vision scramble — brief grit spray overlay, no control lock. */
    if (player && player.sandBlindT > 0 && (mode === "fight" || mode === "intro")) {
      const a = Math.min(1, player.sandBlindT / 0.55);
      g.save();
      g.globalAlpha = 0.22 + a * 0.38;
      g.fillStyle = "rgba(140,100,60,0.55)";
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 28; i++) {
        const sx = (Math.sin(time * 17 + i * 2.1) * 0.5 + 0.5) * W;
        const sy = (Math.cos(time * 13 + i * 1.7) * 0.5 + 0.5) * H;
        g.fillStyle = i % 2 ? "#c4a078" : "#8a6848";
        g.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }
      g.restore();
    }
  }

  function draw() {
    const mag = motion ? (reduceMotion || joltAge>0.32 ? 0 : 2.1*Math.cos(joltAge*38)*Math.exp(-5*joltAge))
      : shake * shake * (reduceMotion ? 2 : 5);
    const offset = dir => motion ? Math.round(dir*mag*SCALE)/SCALE :
      mag ? dir * mag * 4 + (Math.random() - 0.5) * mag : 0;
    const ox = offset(shakeX), oy = offset(shakeY);
    /* Render in logical W×H space scaled up to RW×RH for crisp art */
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#050308";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(ox, oy);
    drawWorld(ctx);
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (fx) return;
    if (screen.width !== RW || screen.height !== RH) {
      screen.width = RW;
      screen.height = RH;
    }
    screenCtx.imageSmoothingEnabled = false;
    screenCtx.clearRect(0, 0, screen.width, screen.height);
    screenCtx.drawImage(buf, 0, 0);
  }

  // Replacing identical labels every frame rebuilds text nodes and generates
  // hundreds of needless attribute and accessibility updates each second.
  function setText(el, value) {
    if (el.textContent !== value) el.textContent = value;
  }
  function setAttr(el, name, value) {
    if (el.getAttribute(name) !== value) el.setAttribute(name,value);
  }
  function setHidden(el, hidden) {
    if (el.hidden !== hidden) el.hidden = hidden;
  }

  function syncHud() {
    if (app.dataset.mode === "hub" && mode !== "hub") screen.style.cursor = "";
    setAttr(app, "data-mode", mode);
    syncSpectatorHud();
    updateDareHud();
    GloryUI.stands(mode,rally,bout,player,fightTime,hype,dare,stands);
    setText($("hp-num"), "HP " + Math.ceil(player.hp));
    const stamina = String(Math.floor(player.stam));
    setText($("st-num"), "ST " + stamina);
    setAttr(app, "data-fight", String(fightIndex + 1));
    setAttr(app, "data-hp", String(Math.ceil(player.hp)));
    setAttr(app, "data-stam", stamina);
    setAttr(app, "data-act", String(act));
    setAttr(app, "data-ehp", enemy && enemy.alive ? String(Math.ceil(enemy.hp)) : "0");
    setAttr(app, "data-pattern", enemy && enemy.pattern ? enemy.pattern.id : "");
    setAttr(app, "data-lesson", lessonId() || "");
    const level = String(Math.round(hype));
    // A dive ticket is consumed on settlement. Keep the actual roll on the
    // HUD through the verdict instead of recalculating it from a cleared ticket.
    const scriptedWin = !verdict && act === 2 && !spectator && currentCard()?.act5;
    const odds = verdict?.act4Fate
      ? (verdict._fatePicked ? (verdict.blood ? "Killed" : "Spared") : "Your call")
      : (scriptedWin ? "Win · " : "") + "Blood " + (verdict?.bloodPercent ?? bloodChance(scriptedWin)) + "%";
    if (app.dataset.hype !== level || $("blood-odds").textContent !== odds) {
      setAttr(app, "data-hype", level);
      setText($("hype-value"), level);
      setText($("blood-odds"), odds);
      setAttr($("hy-bar"), "aria-valuenow", level);
      setAttr($("hy-bar"), "aria-valuetext", level + " Hype. " + odds);
    }
    setAttr(app, "data-frenzy", frenzyT > 0 ? "1" : "0");
    const hpP = player.hpMax ? player.hp / player.hpMax : 0;
    const stP = player.stamMax ? player.stam / player.stamMax : 0;
    const hyP = hype / 100;
    $("hp-fill").style.transform = "scaleX(" + Math.max(0, hpP) + ")";
    $("st-fill").style.transform = "scaleX(" + Math.max(0, stP) + ")";
    $("hy-fill").style.transform = "scaleX(" + hyP + ")";
    setAttr($("hp-bar"), "aria-valuenow", String(Math.ceil(player.hp)));
    setAttr($("hp-bar"), "aria-valuemax", String(player.hpMax));
    setAttr($("st-bar"), "aria-valuemax", String(player.stamMax));
    setAttr($("st-bar"), "aria-valuenow", stamina);
    $("st-bar").classList.toggle("low", mode === "fight" && player.stam < dodgeCost());
    $("hy-bar").classList.toggle("hot", hype >= 70);
    const f = currentCard();
    if (mode === "hub" && run) setText($("fight-name"), window.GS_CAREER.fameTitle(run.fame) + " — " + run.name);
    else if (f) setText($("fight-name"), f.kicker + " — " + f.title);
    const pips = $("pips").children;
    for (let i = 0; i < pips.length; i++) {
      pips[i].classList.toggle("now", act === 1 && i === fightIndex && mode !== "free" && mode !== "hub");
      pips[i].classList.toggle("done", act === 1 && (i < fightIndex || (mode === "free" && i <= fightIndex)));
    }
    const bossEl = $("boss-bar");
    const bossy = enemy && enemy.alive && (enemy.kind === "boss" || enemy.kind === "aelia" || enemy.kind === "varro" ||
      enemy.kind === "lion" || enemy.kind === "vesper" || enemy.kind === "executioner" || enemy.kind === "firstLegend" ||
      (run && run.endless && (run.endlessWave | 0) >= 5));
    if (bossEl) {
      setHidden(bossEl, !(bossy && (mode === "fight" || mode === "intro" || (enemy && enemy.revealPending))));
      if (!bossEl.hidden) {
        let label = Math.ceil(Math.max(0, enemy.hp)) + " HP";
        if (enemy.kind === "vesper") label = "Phase " + enemy.stage + " · " + label;
        else if (enemy.kind === "executioner") label = "HIGH BOX EXECUTIONER · " + label;
        else if (enemy.kind === "firstLegend") {
          if ((enemy.legendPhase | 0) >= 2) {
            label = (enemy.previousCrown ? enemy.previousCrown.toUpperCase()+" — THE LAST CROWN" : "VARRO — THE FIRST LEGEND")+" · "+label;
            setAttr(bossEl, "data-phase", "2");
          } else {
            label = "THE LEADER OF ROME · " + label;
            setAttr(bossEl, "data-phase", "1");
          }
        } else {
          bossEl.removeAttribute("data-phase");
        }
        setText($("boss-name"), label);
        const sub = $("boss-sub");
        if (sub) {
          if (enemy.kind === "firstLegend" && (enemy.legendPhase | 0) >= 2) {
            setHidden(sub, false);
            setText(sub, enemy.previousCrown ? "Former Brotherhood champion" : "Champion of Rome — Twenty Years Undefeated");
          } else if (enemy.kind === "firstLegend") {
            setHidden(sub, false);
            setText(sub, "Gilded Glove On");
          } else if (enemy.kind === "executioner") {
            setHidden(sub, false);
            setText(sub, "Praetorian Brute · Rigged House");
          } else {
            setHidden(sub, true);
            setText(sub, "");
          }
        }
        $("boss-fill").style.transform = "scaleX(" + Math.max(0, enemy.hp / enemy.hpMax) + ")";
      }
    }
    const frenzy = $("frenzy-tag");
    if (frenzy) setHidden(frenzy, !(frenzyT > 0 && (mode === "fight" || mode === "intro")));
    const hint = $("special-hint");
    if (hint && (mode === "fight" || mode === "intro")) {
      const ap = attackProfile();
      const ready = specialCd <= 0;
      const short = ready && player.stam < specialCost(ap);
      hint.classList.toggle("charging", !ready);
      hint.classList.toggle("exhausted", short);
      const cost = (short ? " · Need " : " · ") + specialCost(ap) + " STA";
      setText(hint, (ap.specialName || "Special") + (ready ? cost : " " + (Math.ceil(specialCd*10)/10).toFixed(1) + "s") +
        (ap.id === "curved" && (player.evadeT || player.flowT) ? (player.evadeT ? " · EVADE" : " · FLOW") : ""));
    } else if (hint) setText(hint, "");
  }

  function layout() {
    const stage = document.querySelector(".stage");
    const rect = stage.getBoundingClientRect();
    // Fit the whole arena to the desktop window, including intermediate sizes.
    const scale = Math.floor(Math.min(rect.width / W, rect.height / H));
    const fit = fx
      ? Math.min(rect.width / W, rect.height / H)
      : scale >= 2 && !document.body.classList.contains("hub-on") ? scale : Math.min((rect.width - 8) / W, (rect.height - 6) / H);
    const cssW = Math.max(1, Math.floor(W * fit));
    const cssH = Math.max(1, Math.floor(H * fit));
    // Assigning even the same backing size erases the last painted frame.
    if (screen.width !== RW) screen.width = RW;
    if (screen.height !== RH) screen.height = RH;
    screen.style.width = cssW + "px";
    screen.style.height = cssH + "px";
    frameEl.style.width = cssW + "px";
    frameEl.style.height = cssH + "px";
  }

  function toWorld(clientX, clientY) {
    const r = screen.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * W,
      y: ((clientY - r.top) / r.height) * H,
    };
  }

  /* ---------- boot ---------- */
  function desktopCapable() {
    return matchMedia("(hover: hover) and (pointer: fine)").matches;
  }

  function syncDesktopGate() {
    const ok = desktopCapable();
    const gate = $("desktop-gate");
    if (gate) gate.hidden = ok;
    document.body.classList.toggle("desktop-blocked", !ok);
    if (ok) syncControlsCopy();
    layout();
    return ok;
  }

  function bind() {
    bindCrowdOptions();
    syncDesktopGate();
    matchMedia("(hover: hover) and (pointer: fine)").addEventListener("change", syncDesktopGate);
    window.addEventListener("pointerdown", () => {
      try { audio(); } catch (err) { /* ignore */ }
    }, true);

    window.addEventListener("keydown", (e) => {
      if (favorUI.isOpen()) return;
      if (e.target.tagName === "INPUT" && !(mode==="paused" && e.code==="Escape")) return;
      if (window.GS_STORY && window.GS_STORY.isOpen()) {
        const surface=$("story-overlay").dataset.open;
        if (surface==="barracks" || surface==="ledger") {
          if (e.code==="Tab") {
            const fields=[...$("story-overlay").querySelectorAll("button:enabled:not([tabindex='-1']),article[tabindex]")];
            const i=fields.indexOf(document.activeElement);
            if(fields.length)fields[(i+(e.shiftKey?-1:1)+fields.length)%fields.length].focus();
            e.preventDefault();return;
          }
          if (e.target.closest?.("#story-overlay button") && ["Space","Enter"].includes(e.code)) return;
          if (["ArrowDown","ArrowUp","PageDown","PageUp"].includes(e.code)) return;
        }
        e.preventDefault();
        if (!e.repeat) window.GS_STORY.handleKey(e);
        return;
      }
      if (mode === "champion" && (e.code === "Space" || e.code === "Enter") && e.target.tagName !== "BUTTON") {
        e.preventDefault();
        if (!e.repeat) $("btn-defend").click();
        return;
      }
      if (mode === "victory" && e.code === "Enter" && e.target.tagName !== "BUTTON") {
        e.preventDefault();
        if (!e.repeat) continueVerdict();
        return;
      }
      if (mode==="hub" && e.code==="KeyB" && !e.repeat) {
        $("hub-dock").querySelector('[data-story=barracks]')?.click();
        return;
      }
      if (mode === "title" && e.code === "KeyR" && !e.repeat) { openRiot(); return; }
      if (mode === "codex" && e.code === "Escape") { closeCodex(); return; }
      if (e.target.closest?.("#overlay button") && (e.code === "Space" || e.code === "Enter")) return;
      if (mode === "mercy" && (e.code === "Space" || e.code === "Enter")) {
        e.preventDefault();
        if (!e.repeat) returnToTown();
        return;
      }
      /* Cage-wagon opening owns keys until Fight I starts. */
      if (mode === "opening" || (window.GS_OPENING && window.GS_OPENING.isPlaying && window.GS_OPENING.isPlaying())) {
        return;
      }
      const onHubButton = mode === "hub" && e.target && e.target.closest && e.target.closest("#hub-dock button, .show-favors");
      if (onHubButton && (e.code === "Space" || e.code === "Enter")) return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      key[e.code] = true;
      if (e.code === "Space") queueMove("dodge");
      if (["KeyF","ShiftLeft","ShiftRight"].includes(e.code)) queueMove("special");
      if (e.code === "Space" && (mode === "title" || mode === "dead" || mode === "free" || mode === "champion")) {
        if (mode === "title" && !$("btn-resume-career").hidden) resumeCareer();
        else startRun();
        return;
      }
      if (e.code === "KeyQ" && mode === "fight" && rally) queueMove("salute");
      if (e.code === "KeyE" && mode === "hub") {
        visitShop(nearbyShop());
      }
      if (e.code === "Escape") {
        if (mode === "paused") resume();
        else pause();
      } else if (e.code === "Enter") {
        if (e.target && e.target.tagName === "BUTTON") return;
        if (mode === "title" && !$("btn-resume-career").hidden) resumeCareer();
        else if (mode === "title" || mode === "dead" || mode === "free" || mode === "champion") startRun();
        else if (mode === "paused") resume();
      } else if (e.code === "KeyP") {
        if (mode === "paused") resume();
        else pause();
      } else if ((e.code === "KeyM") && (mode === "title" || mode === "paused")) {
        setMuted(!muted);
      }
    });
    window.addEventListener("keyup", (e) => { key[e.code] = false; });
    window.addEventListener("blur", releaseControls);
    document.addEventListener("visibilitychange", () => {
      releaseControls();
      if (document.hidden && (mode === "fight" || mode === "intro")) pause();
    });

    window.addEventListener("contextmenu", (e) => e.preventDefault());

    screen.addEventListener("mousedown", (e) => {
      if (spectator || (mode !== "fight" && mode !== "intro") || window.GS_STORY?.isOpen()) return;
      if (e.button === 0) { mouse.left = true; queueMove("attack"); }
      if (e.button === 2) { mouse.right = true; queueMove("block"); e.preventDefault(); }
      if (e.clientX || e.clientY) pointMouse(e);
    });
    screen.addEventListener("pointerdown", (e) => {
      if (mode !== "hub" || e.button !== 0 || window.GS_STORY?.isOpen()) return;
      const p = toWorld(e.clientX, e.clientY);
      const st = fx && window.GS_ASSETS.get("district") ? districtAt(p.x,p.y)
        : window.GS_CAREER.stationAt(p.x, p.y, 2);
      visitShop(st);
      hubNear = null;
      streetTarget = st ? streetStop(st) : { x:clamp(p.x,22,298), y:clamp(p.y,108,152) };
    });
    window.addEventListener("mouseup", (e) => {
      if (e.button === 0) mouse.left = false;
      if (e.button === 2) mouse.right = false;
    });
    function pointMouse(e) {
      const p = toWorld(e.clientX, e.clientY);
      mouse.wx = p.x;
      mouse.wy = p.y;
      mouse.aimOk = p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H;
    }
    window.addEventListener("mousemove", pointMouse);

    $("btn-exhibition").addEventListener("click",openExhibition);
    $("btn-ring-back").addEventListener("click",bootTitle);
    $("ring-card").addEventListener("click",e=>{
      const button = e.target.closest("button");
      if (button) exhibitionChoice(button);
    });
    $("btn-start").addEventListener("click", newPrisoner);
    $("btn-continue").addEventListener("click",continueVerdict);
    $("btn-guide").addEventListener("click", () => openCodex("guide"));
    $("btn-riot").addEventListener("click", () => openRiot());
    $("btn-replace").addEventListener("click", () => {
      const saved = window.GS_CAREER.loadRun();
      if (saved) window.GS_STORY.retirePrisoner(saved.name);
      startRun();
    });
    ["btn-keep","btn-guide-back","btn-riot-back","btn-exit"].forEach(id => $(id).addEventListener("click",bootTitle));
    $("panel-riot").addEventListener("click", e => {
      const button = e.target.closest("[data-choice]");
      if (button) riotChoice(button.dataset.choice);
    });
    $("btn-resume-career").addEventListener("click", () => { sfx("ui"); resumeCareer(); });
    $("btn-resume").addEventListener("click", () => { sfx("ui"); resume(); });
    $("btn-restart").addEventListener("click", () => {
      if (spectator) { resume(); skipSpectatorFight(); return; }
      if (exhibition) exhibitionMenu();
      else if (riot) openRiot(riot.testing ? Riot.testBuild(riot,run,false) : null);
      else newPrisoner();
    });
    $("btn-town").addEventListener("click", returnToTown);
    const killBtn = $("btn-rival-kill");
    const spareBtn = $("btn-rival-spare");
    if (killBtn) killBtn.addEventListener("click", () => {
      if (verdict) verdict._fatePicked = true;
      resolveRivalFateChoice(true);
    });
    if (spareBtn) spareBtn.addEventListener("click", () => {
      if (verdict) verdict._fatePicked = true;
      resolveRivalFateChoice(false);
    });
    $("career-strip").addEventListener("click", e => {
      if (e.target.closest(".show-favors")) reviewFavors();
    });
    $("btn-pause-favors").addEventListener("click", reviewFavors);
    $("btn-again").addEventListener("click", () => { sfx("ui"); startRun(); });
    $("btn-dead-title").addEventListener("click", () => { sfx("ui"); bootTitle(); });
    $("btn-pause").addEventListener("click", () => { sfx("ui"); pause(); });
    $("hub-dock").addEventListener("click", onHubClick);
    $("hub-dock").addEventListener("ticket-change", refreshHub);
    window.addEventListener("new-brotherhood-cycle",startRun);
    const storyRoot = $("story-overlay");
    if (storyRoot) {
      storyRoot.addEventListener("click", (e) => {
        if (window.GS_STORY && window.GS_STORY.handleClick(e)) sfx("ui");
      });
      if (window.GS_STORY) {
        window.GS_STORY.onClose(onStoryClose);
      }
    }
    $("hub-dock").addEventListener("submit", e => {
      e.preventDefault();
      if (mode !== "hub" || !run) return;
      const name = e.target.elements.fighter.value.trim().replace(/\s+/g," ").slice(0,24);
      if (!name) return;
      prisonerName = run.name = name;
      run.note = "The announcer has your name. " + name + ".";
      refreshHub();
    });
    $("btn-hall").addEventListener("click", () => { sfx("ui"); openCodex("hall"); });
    $("btn-legend").addEventListener("click", () => { sfx("ui"); openCodex("legend"); });
    $("btn-hall-back").addEventListener("click", () => { sfx("ui"); closeCodex(); });
    $("btn-legend-back").addEventListener("click", () => { sfx("ui"); bootTitle(); });
    $("btn-dead-hall").addEventListener("click", () => { sfx("ui"); openCodex("hall"); });
    $("btn-defend").addEventListener("click", () => {
      if (mode === "champion" && run && window.GS_CAREER.defend(run)) returnToTown();
    });
    $("btn-champ-again").addEventListener("click", newPrisoner);
    $("btn-champ-title").addEventListener("click", () => { sfx("ui"); bootTitle(); });
    $("legend-body").addEventListener("click", (e) => {
      const b = e.target.closest("[data-act='unlock']");
      if (!b) return;
      const res = window.GS_CAREER.buyUnlock(meta, b.dataset.arg);
      meta = window.GS_CAREER.load();
      window.GS_CAREER.paintLegend($("legend-body"), meta);
      sfx(res.ok ? "ui" : "empty");
      announce(res.msg || "");
    });
    const toggleMute = () => { audio(); setMuted(!muted); };
    const toggleMusic = () => { audio(); setMusicMuted(!musicMuted); };
    $("btn-mute").addEventListener("click", toggleMute);
    $("btn-mute-title").addEventListener("click", toggleMute);
    if ($("btn-mute-pause")) $("btn-mute-pause").addEventListener("click", toggleMute);
    if ($("btn-music")) $("btn-music").addEventListener("click", toggleMusic);
    if ($("btn-music-title")) $("btn-music-title").addEventListener("click", toggleMusic);
    if ($("btn-music-pause")) $("btn-music-pause").addEventListener("click", toggleMusic);
    if (window.GS_AUDIO && window.GS_AUDIO.onBandCue) window.GS_AUDIO.onBandCue(showBandCue);

    window.addEventListener("resize", layout);
    if (window.ResizeObserver) new ResizeObserver(layout).observe(document.querySelector(".stage"));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = clamp((now - last) / 1000 || 0, 0, 1/12);
    last = now;
    if (favorUI.isOpen()) return;
    // The opaque poster and draft panels do not need continuous canvas paints.
    if (mode === "title" || (mode === "codex" && (exhibition || !$("panel-riot").hidden))) {
      if (app.dataset.mode !== mode) syncHud();
      return;
    }
    // No combat clocks (including parries, input expiry and hitstop) run
    // beneath a pause screen or a conversation.
    if (mode === "paused" || window.GS_STORY?.isOpen()) {
      if (app.dataset.mode !== mode) { draw(); syncHud(); }
      return;
    }
    // Small, bounded physics steps keep weapon contacts and fast dashes
    // consistent on slow displays. Paint and update the HUD once per frame.
    // Divide the frame evenly so a tiny leftover step cannot reset a stride
    // to idle. Spectator fights keep their own speed and decision cadence.
    const combat = (mode === "intro" || mode === "fight") && !spectator;
    const slices = combat ? Math.max(1,Math.round(dt*120)) : 1;
    if (spectator) dt = Math.min(dt,.034);
    const slice = dt/slices;
    while (dt > 1e-7) {
      if (hitstop > 0) {
        const stopped = Math.min(dt,hitstop);
        hitstop -= stopped;
        dt -= stopped;
        continue;
      }
      const step = Math.min(slice,dt);
      update(step);
      dt -= step;
      if (favorUI.isOpen() || window.GS_STORY?.isOpen()) break;
    }
    syncMusicFightState();
    draw();
    syncHud();
  }

  function startGameLoop() {
    document.documentElement.classList.remove("gs-booting");
    buildFloor();
    bind();
    setMuted(muted);
    setMusicMuted(musicMuted);
    bootTitle();
    if (location.hash === "#exhibition" && desktopCapable()) openExhibition();
    if (location.hash === "#riot-test" && desktopCapable()) openRiot({});
    layout();
    last = performance.now();
    requestAnimationFrame(frame);
    // Direct preset links must run after bootTitle, even on a slow asset load.
    if (rwbDev) {
      const tools = document.createElement("script");
      tools.src = "dev-tools.js?v=round3";
      document.body.appendChild(tools);
    }
  }

  /* Debug: GS_STORY.spawnRivalFight → beginCareerFight for a named rival card. */
  window.__GS_SPAWN_RIVAL_FIGHT = function (fightId) {
    if (!fightId || !window.GS_CAREER) return false;
    const f = window.GS_CAREER.fightById(fightId);
    if (!f) return false;
    if (!run) {
      run = window.GS_CAREER.loadRun && window.GS_CAREER.loadRun();
    }
    if (!run) return false;
    run.currentId = fightId;
    if (window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    if (mode === "town" || mode === "title" || mode === "hub") {
      beginCareerFight();
      return fightId;
    }
    beginCareerFight();
    return fightId;
  };

  /* Debug helpers for rival signature / first-five arc verification (headless / QA). */
  window.__GS_DEBUG = {
    mode: () => mode,
    hype: () => hype,
    verdict: () => verdict ? {
      won: !!verdict.won,
      blood: !!verdict.blood,
      storyRival: verdict.storyRival || null,
      odds: verdict.odds || null,
    } : null,
    enemy: () => enemy ? {
      kind: enemy.kind,
      hp: enemy.hp,
      hpMax: enemy.hpMax,
      patternId: enemy.pattern && enemy.pattern.id,
      phaseTag: enemy.pattern && enemy.pattern.phases[enemy.phase] && enemy.pattern.phases[enemy.phase].tag,
      speedBoostT: enemy.speedBoostT || 0,
      prideReady: !!enemy.prideReady,
      legendPhase: enemy.legendPhase | 0,
      revealPending: !!enemy.revealPending,
      mirrorOpen: !!enemy.mirrorOpen,
    } : null,
    player: () => player ? {
      hp: player.hp,
      sandBlindT: player.sandBlindT || 0,
      slowT: player.slowT || 0,
      action: player.action,
    } : null,
    floaters: () => numbers.map((n) => n.text),
    forcePattern: (id) => {
      if (!enemy || !PATTERNS[id]) return false;
      startPattern(enemy, id);
      return id;
    },
    ensureRun: () => {
      if (!run) {
        run = window.GS_CAREER.createRun({ name: "QA", hp: 100, gold: 40 });
        if (window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
        player = makePlayer();
        act = 2;
      }
      return !!run;
    },
    /* Simulate knockout → judge for current card (mercy streak / Drusus kill / Act IV fate). */
    forceWinJudge: () => {
      if (!run || !enemy) return null;
      enemy.hp = 0;
      enemy.alive = false;
      judgeBout(true);
      return window.__GS_DEBUG.verdict();
    },
    forceLossJudge: () => {
      if (!run || !player) return null;
      player.hp = 0;
      judgeBout(false);
      return window.__GS_DEBUG.verdict();
    },
    pickRivalFate: (blood) => {
      if (mode === "rival-fate") {
        if (verdict) verdict._fatePicked = true;
        resolveRivalFateChoice(!!blood);
      }
      return { mode: mode, verdict: window.__GS_DEBUG.verdict() };
    },
    revealNow: () => {
      if (mode === "judging") revealVerdict();
      return {
        mode: mode,
        banner: $("banner") ? {
          kicker: $("banner-kicker") && $("banner-kicker").textContent,
          title: $("banner") && $("banner").querySelector("h2") && $("banner").querySelector("h2").textContent,
          sub: $("banner") && $("banner").querySelector(".sub") && $("banner").querySelector(".sub").textContent,
          verdict: $("banner").dataset.verdict || null,
        } : null,
        floaters: numbers.map((n) => n.text),
        fatePanel: $("panel-rival-fate") && !$("panel-rival-fate").hidden ? {
          title: $("rival-fate-title") && $("rival-fate-title").textContent,
          blurb: $("rival-fate-blurb") && $("rival-fate-blurb").textContent,
        } : null,
        mercyBlurb: $("mercy-blurb") && $("mercy-blurb").textContent,
        deadBlurb: $("dead-blurb") && $("dead-blurb").textContent,
      };
    },
    /* Act V finale QA helpers. */
    spawnAct5: (id) => spawnAct5Fight(id || "act5-executioner"),
    forceVarroReveal: () => {
      if (!enemy || enemy.kind !== "firstLegend") return false;
      beginVarroReveal(enemy);
      return true;
    },
    finishVarroReveal: () => {
      if (!enemy || enemy.kind !== "firstLegend") return false;
      finishVarroReveal(enemy);
      return true;
    },
    jamTraps: () => jamRiggedTraps("DEBUG JAM"),
    bossHud: () => ({
      name: $("boss-name") && $("boss-name").textContent,
      sub: $("boss-sub") && !$("boss-sub").hidden ? $("boss-sub").textContent : null,
      phase: $("boss-bar") && $("boss-bar").dataset.phase || null,
      hp: enemy ? enemy.hp : null,
      hpMax: enemy ? enemy.hpMax : null,
      legendPhase: enemy ? enemy.legendPhase : null,
    }),
    /* New Prisoner season QA. */
    deathPanel: () => ({
      eyebrow: $("dead-eyebrow") && $("dead-eyebrow").textContent,
      title: $("dead-title") && $("dead-title").textContent,
      tag: $("dead-prisoner-tag") && !$("dead-prisoner-tag").hidden
        ? $("dead-prisoner-tag").textContent : null,
      killer: $("dead-killer") && !$("dead-killer").hidden
        ? $("dead-killer").textContent : null,
      blurb: $("dead-blurb") && $("dead-blurb").textContent,
      again: $("btn-again") && $("btn-again").textContent,
      visible: $("panel-dead") && !$("panel-dead").hidden,
    }),
    storySeason: () => {
      if (!window.GS_STORY || !window.GS_STORY.getState) return null;
      const st = window.GS_STORY.getState();
      const rivals = window.GS_STORY.listRivals ? window.GS_STORY.listRivals() : [];
      return {
        version: st.version,
        prisonerNumber: st.prisonerNumber | 0,
        prisonerWins: st.prisonerWins | 0,
        hasSeenVarroReveal: !!st.hasSeenVarroReveal,
        act: window.GS_STORY.actNumber ? window.GS_STORY.actNumber() : null,
        fallenWall: (st.fallenPrisoners || []).length,
        lastDeath: st.lastDeathSummary || null,
        lastKillerRival: st.lastKillerRival || "",
        rivalsAlive: rivals.filter((r) => !r.fallen).length,
        rivalsFallen: rivals.filter((r) => r.fallen).length,
        rivalPerks: st.rivalPerks || null,
        crowdColdBouts: st.crowdColdBouts | 0,
        act5ExecDone: !!st.flags["act5-executioner-done"],
        act5VarroPhase2: !!st.flags["act5-varro-phase2"],
        flagsAct: {
          act3: !!st.flags["act3"],
          act4: !!st.flags["act4"],
          act5: !!st.flags["act5"],
        },
      };
    },
  };

  /* Dev Tools bridge — only when ?dev=1. RWBDev UI wraps these hooks. */
  if (rwbDev) {
    // Normal career saves intentionally strip booking and arena state. Only
    // sandbox checkpoints carry a running bout alongside those storage keys.
    function captureFight() {
      const phase = mode === "paused" ? pausedFrom : mode;
      if (phase !== "fight" && phase !== "intro") return null;
      return {
        phase, paused: mode === "paused", act, fightIndex, time, fightTime, introT,
        run, prisonerName, banked, stats, careerIndex, venue, gateOpen,
        player: { ...player, swingFoe: null },
        target: player.swingFoe === enemy ? "enemy" : partner && player.swingFoe === partner ? "partner" : null,
        enemy, partner, corpses, riot, exhibition, spectator,
        bout, rally: bout ? null : rally, dare, arenaEvent, hazardClock, hazards,
        waveIndex, waveQueue, gifts, giftT, throwArcs, frenzyT, hype, comboHits, comboT,
        specialCd, slowMoT, timeScale, hitstop, crowdMood, stands,
        lessonI, hitsAtLesson, emptyT,
        banner: !$("banner").hidden && bannerT > 0
          ? { kicker: $("banner-kicker").textContent, title: $("banner-title").textContent,
              sub: $("banner-sub").textContent, left: bannerT } : null,
      };
    }

    function validFight(s, champions) {
      if (!["intro","fight"].includes(s.phase) || !s.player?.alive || !s.enemy?.alive ||
          !Object.hasOwn(KINDS,s.enemy.kind) || !s.stats ||
          ![s.time,s.fightTime,s.player.hp,s.player.stam,s.enemy.hp].every(Number.isFinite) ||
          ![s.hazards,s.corpses,s.gifts,s.throwArcs,s.player.swings,s.player.trail].every(Array.isArray)) return false;
      if (s.stands && (!Object.hasOwn(Crowd.houses,s.stands.house) ||
          !Number.isFinite(s.stands.time) || !s.stands.counts || typeof s.stands.counts!=="object" ||
          !s.stands.cooldown || typeof s.stands.cooldown!=="object")) return false;
      if (s.act === 1) return !s.run && FIGHTS[s.fightIndex]?.kind === s.enemy.kind;
      if (s.act !== 2 || !s.run?.glory || !s.run.ranks || !s.run.beaten) return false;
      const practice = s.riot || s.exhibition;
      if (practice) {
        const {cards} = practice;
        const index = s.riot ? practice.round : practice.selected;
        if (!Array.isArray(cards) || !cards.every(c=>c?.id && c.kind) ||
            !Number.isInteger(index) || cards[index]?.id !== s.run.currentId) return false;
        if (s.riot && (cards.length !== 5 || !Array.isArray(s.riot.deck) ||
            !Array.isArray(s.riot.perks) || !s.dare)) return false;
      }
      if (s.spectator) return !!(s.spectator.spec?.fighter && s.spectator.spec.opponent);
      if (s.run.endless || s.riot) return true;
      return !!s.bout && !!Glory.crowds[s.venue] &&
        (!!s.exhibition || !!window.GS_CAREER.fightById(s.run.currentId,champions));
    }

    function restoreFight(s) {
      // Restore the paid-for fight directly. Starting a new bout here would
      // consume oil and tickets again, roll new hazards and reset both fighters.
      ({ act, fightIndex, time, fightTime, introT, run, prisonerName, banked, stats, careerIndex,
        venue, gateOpen, player, enemy, partner, corpses, riot, exhibition, spectator,
        bout, rally, dare, arenaEvent, hazardClock, hazards, waveIndex, waveQueue, gifts,
        giftT, throwArcs, frenzyT, hype, comboHits, comboT, specialCd, slowMoT, timeScale,
        hitstop, crowdMood, stands, lessonI, hitsAtLesson, emptyT } = s);
      mode = s.phase;
      if (riot) {
        // Pre-armory checkpoints have a four-weapon deck and no salute timer.
        riot.favorDeck ??= Riot.daily(riot.day).favorDeck;
        rally ??= {chant:0,saluteCd:0,salutes:0};
        for (const card of riot.cards) card.storyRival = null;
      }
      if (run && !spectator) {
        window.GS_CAREER.normalizeArms(run);
        Favors.normalize(run);
        if (!player.weaponProfile) player.weaponProfile = window.GS_CAREER.combatMods(run,meta).style;
      }
      player.swingFoe = s.target === "enemy" ? enemy : s.target === "partner" ? partner : null;
      if (exhibition) {
        exhibition.glory = run.glory;
        for (const card of exhibition.cards) card.storyRival = null;
      }
      if (bout) {
        // Glory checks object identity for wagers and crowd challenges.
        bout.choice = Glory.deals[run.glory.choice];
        bout.crowd = Glory.crowds[venue];
        rally = bout;
      }
      if (spectator) ensureSpectatorHud();
      else if (!stands) {
        // Pre-crowd checkpoints resume quietly, preserving the original dare.
        stands = audience();
        stands.arrival="";
        stands.lastAt=stands.time=fightTime;
      }
      window.GS_STORY.setRun(riot || exhibition ? null : run);
      hideOverlay();
      if (s.banner) showBanner(s.banner.kicker, s.banner.title, s.banner.sub, s.banner.left);
      else refreshLesson();
      if (enemy.revealPending) {
        const revealing = enemy;
        window.GS_STORY.onClose(() => finishVarroReveal(revealing));
        if (!window.GS_STORY.forceBeat("leader-act5-reveal")) finishVarroReveal(revealing);
      }
      syncMusicScene(true);
      if (s.paused) pause();
      syncHud();
    }

    window.__RWB_DEV_HOOKS__ = {
      captureFight, validFight,
      /* Combat presets skip the wagon; use opening preset / Enter the pit for the cold open. */
      startPrisoner: (opts) => startRun(Object.assign({ skipOpening: true }, opts || {})),
      startOpening: (opts) => startRun(Object.assign({ skipOpening: false }, opts || {})),
      flags: rwbDev,
      setGodMode: (on) => { rwbDev.godMode = !!on; return rwbDev.godMode; },
      setUnlimitedStamina: (on) => { rwbDev.unlimitedStamina = !!on; return rwbDev.unlimitedStamina; },
      setAutoWin: (on) => { rwbDev.autoWin = !!on; return rwbDev.autoWin; },
      snapshot: () => ({
        mode,
        hype,
        act,
        run,
        meta,
        player: player ? { hp: player.hp, hpMax: player.hpMax, stam: player.stam, alive: player.alive } : null,
        enemy: enemy ? {
          kind: enemy.kind, hp: enemy.hp, hpMax: enemy.hpMax,
          legendPhase: enemy.legendPhase | 0, alive: enemy.alive,
        } : null,
      }),
      setHype: (n) => { hype = clamp(+n || 0, 0, 100); return hype; },
      setPlayerHp: (n) => {
        if (!player) return false;
        player.hp = clamp(+n || 0, 0, player.hpMax);
        return player.hp;
      },
      setPlayerMaxHp: (n) => {
        if (!player) return false;
        player.hpMax = Math.max(1, +n || player.hpMax);
        player.hp = clamp(player.hp, 0, player.hpMax);
        return player.hpMax;
      },
      setEnemyHp: (n) => {
        if (!enemy) return false;
        enemy.hp = clamp(+n || 0, 0, enemy.hpMax);
        return enemy.hp;
      },
      patchRun: (patch) => {
        if (!run || !patch || spectator) return false;
        const target = verdict?.winner || run;
        Object.assign(target,patch);
        if (mode === "hub") refreshHub();
        else if (hasCareerPurse() && mode !== "dead") window.GS_CAREER.saveRun(target);
        return true;
      },
      equipWeapon: (id,refit) => {
        const C = window.GS_CAREER;
        if (!Object.hasOwn(C.WEAPONS,id) || !Object.hasOwn(window.GS_ARMORY.refits,refit)) return false;
        if (spectator || riot || exhibition) return false;
        if (mode==="title") window.__RWB_DEV_HOOKS__.ensureCareer();
        if (!["hub","intro","fight","paused"].includes(mode)) return false;
        const gear = run || C.createRun({name:prisonerName,hp:player.hp,gold:0});
        const old = C.combatMods(gear,meta);
        if (!gear.locker.weapon.includes(id)) gear.locker.weapon.push(id);
        gear.weapon = id;
        gear.refits[id] = refit;
        const next = C.combatMods(gear,meta);
        if (run) C.saveRun(run);
        if (mode==="hub" || (mode==="paused" && pausedFrom==="hub")) {
          if (mode==="hub") refreshHub();
          return true;
        }
        // Preserve the actual damage, health, stamina, consumables and timers
        // already in this bout, including one-time district and tavern bonuses.
        if (run) {
          for (const stat of ["dmg","def","speed"]) player[stat] += next[stat]-old[stat];
        } else {
          player.dmg=next.dmg; player.def=next.def; player.speed=next.speed;
        }
        player.weaponLook=next.weaponLook;
        player.weaponProfile=next.style;
        if (stands) stands.style=next.style.id;
        if (dare?.event==="special" && dare.label!=="Land a special") dare.label="Land "+next.style.specialName;
        player.attackProf=player.swingFoe=null;
        player.evadeT=player.flowT=0;
        if (player.action==="attack" || player.action==="special") player.action="none";
        syncHud();
        return true;
      },
      ensureCareer: (name) => {
        if (run && act === 2) return run;
        const saved = window.GS_CAREER.loadRun && window.GS_CAREER.loadRun();
        if (saved) { resumeCareer(); return run; }
        run = window.GS_CAREER.createRun({ name: name || "Dev", hp: 100, gold: 500 });
        prisonerName = run.name;
        act = 2;
        player = makePlayer();
        if (window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
        if (window.GS_STORY && window.GS_STORY.beginCareer) window.GS_STORY.beginCareer(run);
        returnToTown();
        return run;
      },
      startFight: (id) => {
        if (!window.GS_CAREER || !window.GS_CAREER.fightById(id)) return false;
        if (riot || exhibition || spectator) window.__RWB_DEV_HOOKS__.reloadFromStorage();
        if (!run) window.__RWB_DEV_HOOKS__.ensureCareer();
        if (!run) return false;
        if (window.GS_STORY?.isOpen()) window.GS_STORY.close();
        exhibition = null;
        riot = null;
        spectator = null;
        Object.assign(run, { currentId: id, endless: false, returning: false, fire: false });
        if (window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
        beginCareerFight();
        return id;
      },
      instantWin: () => {
        if (!enemy || (mode !== "fight" && mode !== "intro")) return false;
        mode = "fight";
        if (enemy.kind === "firstLegend" && (enemy.legendPhase | 0) < 2 && !enemy.revealPending) {
          beginVarroReveal(enemy);
          return true;
        }
        waveQueue = null;
        partner = null;
        killEnemy(enemy);
        return true;
      },
      instantDefeat: () => {
        if (!player || !player.alive || (mode !== "fight" && mode !== "intro")) return false;
        mode = "fight";
        killPlayer();
        return true;
      },
      triggerVerdict: (kind) => {
        const blood = String(kind || "").toLowerCase() !== "mercy";
        if (mode === "rival-fate") {
          if (verdict) verdict._fatePicked = true;
          resolveRivalFateChoice(!!blood);
        }
        return { mode, blood };
      },
      forceVarroReveal: () => {
        if (!enemy || enemy.kind !== "firstLegend") return false;
        beginVarroReveal(enemy);
        return true;
      },
      finishVarroReveal: () => {
        if (!enemy || enemy.kind !== "firstLegend") return false;
        finishVarroReveal(enemy);
        return true;
      },
      forceVarroPhase2: () => {
        if (!enemy || enemy.kind !== "firstLegend") {
          window.__RWB_DEV_HOOKS__.startFight("act5-varro");
        }
        if (!enemy || enemy.kind !== "firstLegend") return false;
        if ((enemy.legendPhase | 0) < 2) finishVarroReveal(enemy);
        return true;
      },
      refreshMeta: () => {
        meta = window.GS_CAREER.load();
        paintTitleSave();
        if (mode === "codex" && !$("panel-legend").hidden) window.GS_CAREER.paintLegend($("legend-body"), meta);
        if (mode === "codex" && !$("panel-hall").hidden) window.GS_CAREER.paintHall($("hall-body"), meta);
      },
      reloadFromStorage: (fight) => {
        // Discard the previous scene without committing its run or reveal.
        mode = "title";
        window.GS_STORY.onClose(onStoryClose);
        window.GS_STORY.close();
        window.GS_STORY.dismissToast();
        window.GS_STORY.setRun(null);
        spectator = null;
        document.body.classList.remove("spectator-on");
        const specHud = $("spectator-hud");
        if (specHud) specHud.hidden = true;
        meta = window.GS_CAREER.load();
        bootTitle();
        if (fight) restoreFight(fight);
        else if (window.GS_CAREER.loadRun()) resumeCareer();
        return true;
      },
      hub: () => { if (run) returnToTown(); },
      title: () => bootTitle(),
    };
  }

  document.documentElement.classList.add("gs-booting");
  if (window.GS_ASSETS && window.GS_ASSETS.loadAll) {
    window.GS_ASSETS.loadAll().then(startGameLoop,startGameLoop);
  } else {
    startGameLoop();
  }
})();
