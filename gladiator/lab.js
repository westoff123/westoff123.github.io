/* Rome Wants Blood — Combat Lab
   Isolated prototypes for feel experiments. Never loads career modules and
   never reads/writes gs-run / gs-legend / gs-story / rwb-riot saves.
   A–C are the original comparisons. D and E test single-press combat. */
(function () {
  "use strict";

  const W = 320;
  const H = 180;
  const ARENA = { cx: 160, cy: 116, rx: 94, ry: 36 };
  const art = window.GS_ASSETS;
  const motion = window.GS_MOTION;
  const SCALE = art?.scale || 3;
  const { roster, patterns } = window.LAB_PRISONERS;
  let opponent = roster[0];
  const schemeNames = { A: "Posture", B: "Snappy", C: "Momentum", D: "Riposte", E: "Openings" };
  const schemeIds = Object.keys(schemeNames);
  const gearNames = { knife: "Knife", shield: "Knife & shield", club: "Club", spear: "Spear" };

  const HINTS = {
    A: "Block or parry to break their posture. Follow the break with a heavy strike.",
    B: "Watch your stamina. Dodge to cut recovery short, or parry to regain stamina.",
    C: "Mix strikes, dodges and blocks to build momentum. Repeat a move and they can read you.",
    D: "No stamina · They catch your third rapid strike. Block or dodge on gold, then click for a stronger counter.",
    E: "No stamina · They guard until you see OPEN. Parry or dodge on gold to earn a stronger counter.",
  };

  const tune = {
    bufferMs: 150,
    windupMs: 50,
    recoveryMs: 160,
    parryMs: 160,
    hitstopMs: 45,
    postureRate: 1,
    momentumRate: 1,
    aiAggression: 1,
  };

  const singlePressDefaults = { windupMs: 30, recoveryMs: 150, parryMs: 240, hitstopMs: 25, bufferMs: 170 };
  const counterWindow = .8;
  const dodgeWindow = .24;
  const schemeDefaults = {
    A: { windupMs: 55, recoveryMs: 170, parryMs: 170, hitstopMs: 40, bufferMs: 120 },
    B: { windupMs: 40, recoveryMs: 120, parryMs: 140, hitstopMs: 55, bufferMs: 150 },
    C: { windupMs: 45, recoveryMs: 140, parryMs: 150, hitstopMs: 40, bufferMs: 140 },
    D: singlePressDefaults,
    E: singlePressDefaults,
  };

  let scheme = "A";
  let aiEnabled = true;
  let time = 0;
  let hitstop = 0;
  let shake = 0;
  let shakeX = 0;
  let shakeY = 0;
  let hype = 0;
  let last = 0;
  let statusText = "";
  let statusT = 0;
  let floaters = [];
  let particles = [];
  let lastLatencyMs = null;
  let trial;

  const key = {};
  const mouse = { wx: 160, wy: 110, aimOk: false, left: false, right: false };
  let pending = null;
  let player = null;
  let enemy = null;

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function angDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function isFinePointer() {
    try { return matchMedia("(pointer: fine)").matches; } catch (e) { return true; }
  }

  function gateDesktop() {
    const gate = $("desktop-gate");
    if (!gate) return;
    gate.hidden = isFinePointer();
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

  function tryMove(ent, dx, dy) {
    const next = clampToPit(ent.x + dx, ent.y + dy, ent.r);
    ent.x = next.x;
    ent.y = next.y;
  }

  function floater(x, y, text, color) {
    floaters.push({ x, y, text, color: color || "#f4efe6", life: 0.7, max: 0.7 });
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < (n || 6); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (speed || 30) * (0.4 + Math.random());
      particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 10,
        life: 0.28 + Math.random() * 0.2, max: 0.4, color, s: 1 + Math.random(),
      });
    }
  }

  function bump(stop, sh) {
    hitstop = Math.max(hitstop, stop);
    shake = Math.min(1.4, shake + sh);
    shakeX = (Math.random() - 0.5) * sh * 4;
    shakeY = (Math.random() - 0.5) * sh * 3;
  }

  function setStatus(text, dur) {
    statusText = text;
    statusT = dur == null ? 1.2 : dur;
  }

  function makeFighter(side) {
    const isPlayer = side === "player";
    return {
      side,
      x: isPlayer ? 128 : 196,
      y: 116,
      r: isPlayer ? 8 : 9,
      facing: isPlayer ? 0 : Math.PI,
      hp: 100,
      hpMax: 100,
      stam: 100,
      stamMax: 100,
      stamDelay: 0,
      posture: 0,
      postureMax: 100,
      momentum: 0,
      momentumMax: 100,
      action: "none",
      actionT: 0,
      alive: true,
      flash: 0,
      iFrames: 0,
      hitstun: 0,
      guardLock: 0,
      attackHit: false,
      blockStart: -10,
      dodgeDir: 0,
      vx: 0,
      vy: 0,
      speed: isPlayer ? 78 : opponent.speed,
      dmg: isPlayer ? 12 : 0,
      walked: 0,
      moving: false,
      kind: isPlayer ? "hero" : "prisoner",
      style: "gladius",
      // Fields motion.js reads when present — keep harmless defaults.
      attackProf: { id: "gladius" },
      counterT: 0,
      swings: [],
      lastMove: null,
      moveHistory: [],
      attackCd: 0,
      heavyCd: 0,
      finisherOpen: 0,
      staggered: 0,
      broken: false,
      thinkT: .95,
      cycle: 0,
      stepSide: 1,
      reactCd: 0,
      pattern: null,
      phase: 0,
      phaseT: 0,
      phaseEntered: false,
      parryOpen: false,
      guarding: false,
      readSpam: 0,
      counterReady: 0,
      trail: [],
      heavy: false,
    };
  }

  function resetFight() {
    player = makeFighter("player");
    enemy = makeFighter("enemy");
    $("prisoner-select").value = opponent.id;
    $("prisoner-index").textContent = String(roster.indexOf(opponent) + 1).padStart(2, "0") + " / " + roster.length;
    updateTrialHint();
    $("foe-name").textContent = aiEnabled ? opponent.label : "Dummy";
    hype = 0;
    hitstop = 0;
    shake = 0;
    shakeX = shakeY = 0;
    floaters = [];
    particles = [];
    resetTrial();
    statusText = "";
    time = 0;
    motion?.reset?.();
    setStatus(schemeNames[scheme], 1);
  }

  function selectOpponent(id) {
    const choice = roster.find((entry) => entry.id === id);
    if (!choice) return;
    opponent = choice;
    resetFight();
  }

  function cycleOpponent(delta) {
    selectOpponent(roster[(roster.indexOf(opponent) + delta + roster.length) % roster.length].id);
  }

  function clearEnemyIntent() {
    enemy.pattern = null;
    enemy.guarding = enemy.parryOpen = false;
    enemy.counterReady = enemy.reactCd = enemy.readSpam = 0;
    enemy.thinkT = .55;
    player.moveHistory = [];
    player.swings = [];
  }

  function setAi(enabled) {
    aiEnabled = !!enabled;
    clearEnemyIntent();
    if (singlePress()) resetTrial();
    $("foe-name").textContent = aiEnabled ? opponent.label : "Dummy";
    $("btn-dummy").textContent = aiEnabled ? "Pause AI" : "Resume AI";
    setStatus(aiEnabled ? "AI on" : "Dummy", 1);
  }

  function applySchemeDefaults(id) {
    const d = schemeDefaults[id] || {};
    Object.assign(tune, d);
    syncSliders();
  }

  function setScheme(id) {
    if (!HINTS[id]) return;
    scheme = id;
    document.getElementById("lab").dataset.scheme = id;
    $("scheme-hint").textContent = HINTS[id];
    $("debug-scheme").textContent = id;
    $("trial-stats").hidden = !singlePress();
    updateTrialHint();
    document.querySelectorAll(".scheme-switch button").forEach((btn) => {
      const on = btn.dataset.scheme === id;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    applySchemeDefaults(id);
    // Keep positions and health for mid-fight comparisons.
    if (player) {
      player.action = "none";
      player.actionT = 0;
      player.stam = player.stamMax;
      player.posture = Math.min(player.posture, 40);
      player.momentum = scheme === "C" ? player.momentum : 0;
      player.attackCd = 0;
      player.finisherOpen = 0;
      player.staggered = 0;
      player.broken = false;
      player.hitstun = 0;
      player.guardLock = 0;
      player.iFrames = 0;
    }
    if (enemy) {
      enemy.action = "none";
      clearEnemyIntent();
      enemy.hitstun = 0;
      enemy.posture = Math.min(enemy.posture, 35);
      enemy.staggered = 0;
      enemy.broken = false;
      enemy.finisherOpen = 0;
    }
    resetTrial();
    setStatus(schemeNames[id], 1.1);
  }

  function syncSliders() {
    const map = {
      "t-buffer": "bufferMs",
      "t-windup": "windupMs",
      "t-recovery": "recoveryMs",
      "t-parry": "parryMs",
      "t-hitstop": "hitstopMs",
      "t-posture": "postureRate",
      "t-momentum": "momentumRate",
      "t-ai": "aiAggression",
    };
    Object.keys(map).forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.value = String(tune[map[id]]);
      const span = document.querySelector('[data-for="' + id + '"]');
      if (span) span.textContent = Number(el.value).toFixed(id.startsWith("t-") && (id === "t-posture" || id === "t-momentum" || id === "t-ai") ? 1 : 0);
    });
  }

  function singlePress() { return scheme === "D" || scheme === "E"; }
  function updateTrialHint() {
    $("prisoner-focus").textContent = singlePress() ? "One click per swing" : "Try with " + schemeNames[opponent.focus];
  }
  function windup() { return tune.windupMs / 1000; }
  function recovery() { return tune.recoveryMs / 1000; }
  function attackTotal() { return windup() + 0.11 + recovery(); }
  function lockEnd() {
    if (singlePress()) return 0;
    // B unlocks cancel earlier so dodge can cut recovery.
    if (scheme === "B") return windup() + 0.08;
    return windup() + 0.11 + recovery() * 0.35;
  }
  function bufferWindow() { return tune.bufferMs / 1000; }
  function parryWindow() { return tune.parryMs / 1000; }

  function usesStamina() { return scheme === "B"; }
  function attackStamCost() { return scheme === "B" ? 26 : 0; }
  function dodgeStamCost() { return scheme === "B" ? 22 : 0; }
  function attackCooldown() { return scheme === "B" ? 0.22 : 0; }

  function recordMove(ent, move) {
    ent.lastMove = move;
    ent.moveHistory.push({ move, t: time });
    ent.moveHistory = ent.moveHistory.filter((m) => time - m.t < 1.6);
  }

  function recentSame(ent, move) {
    const recent = ent.moveHistory.filter((m) => time - m.t < 1.15);
    if (recent.length < 2) return 0;
    return recent.filter((m) => m.move === move).length;
  }

  function acceptMove(move) {
    if (pending?.move === move) {
      lastLatencyMs = Math.round((performance.now() - pending.stamp) * 10) / 10;
      $("latency-label").textContent = move === "attack" ? (pending.heavy ? "Heavy" : "Light") :
        move === "block" ? "Block" : "Dodge";
      $("latency-readout").textContent = lastLatencyMs + " ms";
    }
    pending = null;
  }

  function queueMove(move) {
    // A late click must not overwrite a defensive input before the next frame.
    if (singlePress() && pending && (pending.move === "dodge" ||
        (pending.move === "block" && move === "attack"))) return;
    pending = { move, stamp: performance.now(), fresh: true, until: time + bufferWindow() };
    if (move === "attack") {
      pending.heavy = !!(key.ShiftLeft || key.ShiftRight);
    }
    if (move === "dodge") {
      const { mx, my } = readAxes();
      if (mx || my) pending.dir = Math.atan2(my, mx);
    }
  }

  function readAxes() {
    let mx = 0, my = 0;
    if (key.KeyW || key.ArrowUp) my -= 1;
    if (key.KeyS || key.ArrowDown) my += 1;
    if (key.KeyA || key.ArrowLeft) mx -= 1;
    if (key.KeyD || key.ArrowRight) mx += 1;
    if (mx && my) {
      const l = Math.hypot(mx, my);
      mx /= l; my /= l;
    }
    return { mx, my };
  }

  function gather() {
    const axes = readAxes();
    const input = {
      mx: axes.mx,
      my: axes.my,
      attack: !singlePress() && mouse.left,
      heavy: !!(key.ShiftLeft || key.ShiftRight),
      block: mouse.right && !(singlePress() && (player.action === "attack" || pending?.move === "attack")),
      dodge: false,
      aimOk: mouse.aimOk,
      aimX: mouse.wx,
      aimY: mouse.wy,
      dodgeDir: null,
    };
    // Even a zero-length buffer gets one frame to act on a fresh press.
    if (pending && !pending.fresh && time > pending.until) pending = null;
    if (pending) {
      pending.fresh = false;
      input[pending.move] = true;
      if (pending.move === "attack") input.heavy = pending.heavy;
      input.dodgeDir = pending.dir;
    } else if (singlePress() && player.action === "block" && time - player.blockStart <= parryWindow()) {
      // A quick right-click covers the parry window even after button release.
      input.block = true;
    }
    return input;
  }

  function canAct(ent) {
    return ent.alive && ent.hitstun <= 0 && ent.staggered <= 0 && ent.guardLock <= 0;
  }

  function canAttack(ent) {
    if (!canAct(ent)) return false;
    if (ent.action === "dodge" || ent.action === "hurt" || ent.action === "dead") return false;
    if (ent.attackCd > 0) return false;
    if (ent.action === "attack" && ent.actionT < lockEnd()) return false;
    if (usesStamina() && ent.stam < attackStamCost()) return false;
    return true;
  }

  function canDodge(ent) {
    if (!canAct(ent)) return false;
    if (ent.action === "dodge" || ent.action === "hurt" || ent.action === "dead") return false;
    if (ent.action === "attack") {
      // B: dodge cancel once contact/lock window opens.
      if (scheme === "B") {
        if (ent.actionT < windup() + 0.04) return false;
      } else if (ent.actionT < lockEnd()) {
        return false;
      }
    }
    if (usesStamina() && ent.stam < dodgeStamCost()) return false;
    return true;
  }

  function canBlock(ent) {
    if (!ent.alive || ent.staggered > 0 || ent.guardLock > 0) return false;
    if (ent.action === "dodge" || ent.action === "hurt" || ent.action === "dead") return false;
    if (ent.action === "attack" && ent.actionT < lockEnd()) return false;
    if (usesStamina() && ent.stam <= 6 && ent.action !== "block") return false;
    return true;
  }

  function beginDodge(ent, inp) {
    const mag = Math.hypot(inp.mx, inp.my);
    let dir = inp.dodgeDir;
    if (dir == null) dir = mag > 0.2 ? Math.atan2(inp.my, inp.mx) : ent.facing + Math.PI;
    if (singlePress()) rememberDodge();
    if (usesStamina()) {
      ent.stam -= dodgeStamCost();
      ent.stamDelay = 0.28;
    }
    acceptMove("dodge");
    recordMove(ent, "dodge");
    applyMomentum(ent, "dodge");
    ent.dodgeDir = dir;
    ent.facing = dir;
    ent.action = "dodge";
    ent.actionT = 0;
    ent.iFrames = singlePress() ? dodgeWindow : scheme === "B" ? .24 : .18;
    ent.trail = [];
    burst(ent.x, ent.y, "#6a5038", 4, 22);
  }

  function beginBlock(ent) {
    if (ent.action !== "block") {
      ent.blockStart = !singlePress() || pending?.move === "block" ? time : -10;
      recordMove(ent, "block");
    }
    if (pending?.move === "block") acceptMove("block");
    if (singlePress()) ent.facing = Math.atan2(enemy.y - ent.y, enemy.x - ent.x);
    ent.action = "block";
    if (usesStamina()) ent.stamDelay = 0.2;
  }

  function beginAttack(ent, heavy) {
    const cost = attackStamCost() + (heavy && usesStamina() ? 8 : 0);
    if (usesStamina()) {
      if (ent.stam < cost) return;
      ent.stam -= cost;
      ent.stamDelay = 0.35;
      ent.attackCd = attackCooldown() + (heavy ? 0.18 : 0);
    }
    if (singlePress()) {
      trial.swings++;
      // An attack started inside the opening counts even if its wind-up ends just after it.
      trial.counter = trial.counterUntil > time;
      trial.open = trial.counter || recovering();
    }
    acceptMove("attack");
    const move = heavy ? "heavy" : "attack";
    recordMove(ent, move);
    applyMomentum(ent, move);
    ent.action = "attack";
    ent.actionT = 0;
    ent.attackHit = false;
    ent.heavy = !!heavy;
    ent.swings.push(time);
    ent.swings = ent.swings.filter((t) => time - t < 1.25);
    try { motion?.attack?.(ent); } catch (err) { /* lab poses are best-effort */ }
  }

  function applyMomentum(ent, move) {
    if (scheme !== "C" || ent !== player) return;
    const same = recentSame(ent, move);
    const rate = tune.momentumRate;
    if (same >= 3) {
      ent.momentum = Math.max(0, ent.momentum - 18 * rate);
      hype = Math.max(0, hype - 4);
      floater(ent.x, ent.y - 28, "READABLE", "#ff6a7a");
      if (aiEnabled) {
        enemy.readSpam = Math.min(3, enemy.readSpam + 1);
        enemy.counterReady = .55;
      }
    } else if (same >= 2) {
      ent.momentum = Math.max(0, ent.momentum - 6 * rate);
      if (aiEnabled) enemy.readSpam = Math.min(3, enemy.readSpam + .5);
    } else {
      const gain = (move === "heavy" ? 14 : move === "dodge" || move === "block" ? 10 : 8) * rate;
      ent.momentum = Math.min(ent.momentumMax, ent.momentum + gain);
      hype = Math.min(100, hype + (move === "heavy" ? 4 : 2));
    }
  }

  function addPosture(target, amount, reason) {
    if (scheme !== "A") return;
    const add = amount * tune.postureRate;
    target.posture = clamp(target.posture + add, 0, target.postureMax);
    if (target.posture >= target.postureMax && !target.broken) {
      target.broken = true;
      target.staggered = 1.5;
      target.finisherOpen = 1.6;
      target.pattern = null;
      target.action = "hurt";
      target.actionT = 0;
      target.guarding = false;
      floater(target.x, target.y - 30, "POSTURE BREAK", "#2ef0e0");
      setStatus(target === player ? "Guard broken" : "Finisher open — heavy attack", 1.6);
      bump(0.1, 0.7);
      hype = Math.min(100, hype + 12);
    } else if (reason) {
      // quiet build
    }
  }

  function updateFacing(ent, inp) {
    if (ent.action === "dodge" || ent.action === "hurt" || ent.action === "dead") return;
    if (ent.action === "attack" && ent.actionT >= 0.035) return;
    if (singlePress() && ent.action === "attack" && trial.counter) {
      ent.facing = Math.atan2(enemy.y - ent.y, enemy.x - ent.x);
      return;
    }
    let ang = null;
    if (inp.aimOk) ang = Math.atan2(inp.aimY - ent.y, inp.aimX - ent.x);
    else {
      const foe = ent === player ? enemy : player;
      if (foe) ang = Math.atan2(foe.y - ent.y, foe.x - ent.x);
    }
    if (ang != null) ent.facing = ang;
  }

  function inArc(attacker, target, range, arc) {
    const d = dist(attacker, target);
    if (d > range + target.r) return false;
    const ang = Math.atan2(target.y - attacker.y, target.x - attacker.x);
    return Math.abs(angDiff(ang, attacker.facing)) <= arc * 0.5;
  }

  function facingGuard(blocker, attacker) {
    const to = Math.atan2(attacker.y - blocker.y, attacker.x - blocker.x);
    return Math.abs(angDiff(to, blocker.facing)) < 1.35;
  }

  function damageMul(attacker, finisher) {
    let mul = 1;
    if (scheme === "C" && attacker === player) {
      mul += attacker.momentum / 100 * 0.85;
    }
    if (attacker.heavy) mul *= 1.55;
    if (finisher) mul *= 2.4;
    if (singlePress() && attacker === player && trial.counter) mul *= 1.75;
    return mul;
  }

  // Riposte and Openings use the same defense. Only their neutral guard differs.
  function resetTrial() {
    pending = null;
    mouse.left = mouse.right = false;
    lastLatencyMs = null;
    $("latency-readout").textContent = "—";
    $("latency-label").textContent = "Input → action";
    trial = {
      swings: 0, counters: 0, caught: 0, pressure: 0, lastContact: -10,
      counterUntil: 0, counter: false, open: false, dodged: null, spoiled: null,
    };
  }

  function recovering() {
    const pat = enemy.pattern;
    return pat && pat !== trial.spoiled && pat.phases[enemy.phase].tag === "recover";
  }

  // Test range before the dodge moves the player away. Only this strike can
  // grant a counter, even when the prisoner has a second cut in the same move.
  function rememberDodge() {
    trial.dodged = null;
    const pat = enemy.pattern;
    if (!pat) return;
    const ph = pat.phases[enemy.phase];
    const loading = ph.tag === "windup";
    if (!loading && (ph.tag !== "strike" || enemy.phaseEntered)) return;
    const index = enemy.phase + (loading ? 1 : 0);
    const hit = pat.phases[index]?.hit;
    const step = ph.step ? ph.step * Math.min(1, (ph.t - enemy.phaseT) / ph.flare) : 0;
    if (hit && inArc(enemy, player, hit.range + step, hit.arc)) trial.dodged = { pat, index };
  }

  function earnCounter(label) {
    trial.counterUntil = time + counterWindow;
    trial.pressure = 0;
    enemy.pattern = null;
    enemy.parryOpen = enemy.guarding = false;
    enemy.staggered = counterWindow;
    enemy.action = "hurt";
    hype = Math.min(100, hype + 8);
    floater(player.x, player.y - 26, label, "#2ef0e0");
    bump(tune.hitstopMs / 1000, .35);
  }

  function coveredReply() {
    const pat = enemy.pattern;
    return pat?.id === "answer" && pat.phases[enemy.phase].tag !== "recover";
  }

  function pressureLimit() { return scheme === "D" ? 3 : 2; }

  function prisonerCatchesStrike() {
    if (!aiEnabled) return false;
    if (trial.counter || trial.open || recovering()) return false;
    if (!facingGuard(enemy, player)) return false;
    const answering = coveredReply();
    const threshold = pressureLimit();
    trial.pressure = Math.min(threshold, trial.pressure + 1);
    trial.lastContact = time;
    const caught = trial.pressure >= threshold;
    if (scheme === "D" && !caught && !answering && !enemy.guarding) return false;
    // The reply is a real wind-up and strike, so the player can still defend.
    // More clicks cannot keep restarting it or interrupt the committed swing.
    const reply = !answering && (caught || (enemy.guarding && opponent.id === "reply"));
    if (reply && startEnemyPattern("answer")) {
      trial.caught++;
      floater(enemy.x, enemy.y - 30, "CAUGHT", "#ffe14a");
    } else {
      floater(enemy.x, enemy.y - 26, "GUARDED", "#9ad0ff");
    }
    safeImpact(player, enemy, "guard", .9);
    burst(enemy.x, enemy.y - 10, "#9ad0ff", 5, 36);
    bump(tune.hitstopMs / 1000, .25);
    return true;
  }

  function safeImpact(a, b, kind, power) {
    try { motion?.impact?.(a, b, kind, power); } catch (err) { /* visual only */ }
  }

  function hitTarget(attacker, target, hit) {
    if (!target.alive) return;
    if (target.iFrames > 0) {
      if (singlePress() && target === player && trial.dodged && trial.dodged.pat === enemy.pattern &&
          trial.dodged.index === enemy.phase) earnCounter("EVADE");
      return;
    }
    if (hit && !inArc(attacker, target, hit.range, hit.arc)) return;
    const heavy = hit ? hit.heavy : attacker.heavy;
    const finisher = scheme === "A" && attacker === player && target.finisherOpen > 0 && heavy;

    if (singlePress()) {
      if (target === enemy && prisonerCatchesStrike()) return;
      if (target === player && target.action === "block") {
        if (time - target.blockStart <= parryWindow()) {
          safeImpact(attacker, target, "parry", 1.1);
          earnCounter("PARRY");
        } else {
          safeImpact(attacker, target, "guard", .7);
          floater(target.x, target.y - 22, "BLOCK", "#9ad0ff");
          bump(tune.hitstopMs / 1000, .2);
        }
        return;
      }
      if (target === player) {
        trial.spoiled = enemy.pattern;
        trial.counterUntil = 0;
      }
    } else if (target === enemy && target.guarding && facingGuard(target, attacker)) {
      safeImpact(attacker, target, "guard", 0.9);
      bump(0.04, 0.25);
      burst(target.x, target.y - 10, "#9ad0ff", 7, 36);
      addPosture(target, attacker.heavy ? 22 : 14, "block");
      addPosture(attacker, attacker.heavy ? 8 : 12, "whiff-guard");
      floater(target.x, target.y - 24, "GUARDED", "#9ad0ff");
      if (opponent.id === "reply" || rapidSwings()) tryRiposte();
      return;
    }

    if (scheme === "A" && target.action === "block" && facingGuard(target, attacker)) {
      const perfect = (time - target.blockStart) <= parryWindow() && (time - target.blockStart) >= 0;
      if (perfect) {
        safeImpact(attacker, target, "parry", 1.2);
        bump(tune.hitstopMs / 1000, 0.55);
        floater(target.x, target.y - 26, "PARRY", "#2ef0e0");
        addPosture(attacker, 38, "parry");
        attacker.staggered = Math.max(attacker.staggered, 0.55);
        attacker.action = "hurt";
        attacker.actionT = 0;
        attacker.pattern = null;
        hype = Math.min(100, hype + 10);
        if (target === player) setStatus("Perfect parry", 0.9);
        return;
      }
      addPosture(attacker, 16, "block");
      bump(0.03, 0.2);
      floater(target.x, target.y - 22, "BLOCK", "#c8d8ff");
      return;
    }

    // Momentum scheme: readable spam gets auto-countered.
    if (scheme === "C" && target === enemy && enemy.counterReady > 0 &&
        recentSame(player, player.lastMove) >= 3 && tryRiposte()) return;

    // Pattern damage already includes the weight of the weapon.
    const raw = hit ? hit.dmg : Math.round(attacker.dmg * damageMul(attacker, finisher));
    if (singlePress() && attacker === player && trial.counter) {
      trial.counters++;
      trial.counterUntil = 0;
      enemy.staggered = 0;
      floater(enemy.x, enemy.y - 32, "COUNTER", "#2ef0e0");
    }
    let dmg = raw;
    if (target.action === "block" && facingGuard(target, attacker)) {
      const perfect = (time - target.blockStart) <= parryWindow();
      if (perfect) {
        safeImpact(attacker, target, "parry", 1.1);
        bump(tune.hitstopMs / 1000, 0.5);
        floater(target.x, target.y - 26, "PARRY", "#2ef0e0");
        attacker.hitstun = Math.max(attacker.hitstun, 0.35);
        attacker.pattern = null;
        attacker.action = "hurt";
        attacker.actionT = 0;
        if (scheme === "B" && target === player) {
          target.stam = Math.min(target.stamMax, target.stam + 10);
          target.counterT = 0.7;
        }
        if (scheme === "C" && target === player) {
          target.momentum = Math.min(target.momentumMax, target.momentum + 16 * tune.momentumRate);
          hype = Math.min(100, hype + 8);
        }
        hype = Math.min(100, hype + 6);
        return;
      }
      dmg = Math.max(1, Math.round(dmg * 0.28));
      if (usesStamina() && target === player) {
        target.stam = Math.max(0, target.stam - (heavy ? 16 : 10));
        if (target.stam <= 0) {
          target.guardLock = 0.55;
          target.action = "hurt";
          floater(target.x, target.y - 24, "GUARD BREAK", "#ff6a7a");
        }
      }
      if (scheme === "C" && target === player) applyMomentum(target, "block");
      safeImpact(attacker, target, "guard", 0.7);
    } else {
      safeImpact(attacker, target, "hit", heavy ? 1.2 : 0.85);
    }

    target.hp = Math.max(0, target.hp - dmg);
    target.flash = 1;
    const ang = Math.atan2(target.y - attacker.y, target.x - attacker.x);
    const knockback = singlePress() && attacker === player && !trial.counter ? (heavy ? 54 : 36)
      : hit?.knockback ?? (heavy ? 120 : 80);
    target.vx += Math.cos(ang) * knockback;
    target.vy += Math.sin(ang) * knockback;
    target.hitstun = Math.max(target.hitstun, heavy ? 0.28 : 0.14);
    if (target.pattern && !target.broken) {
      target.pattern = null;
      target.guarding = target.parryOpen = false;
    }
    floater(target.x, target.y - 20, String(dmg), heavy ? "#ffe14a" : "#f4efe6");
    burst(target.x, target.y - 8, heavy ? "#ffe14a" : "#f4efe6", heavy ? 10 : 6, 40);
    bump(tune.hitstopMs / 1000 * (heavy ? 1.35 : 1), heavy ? 0.55 : 0.32);
    hype = Math.min(100, hype + (heavy ? 5 : 3));

    if (scheme === "A") {
      addPosture(target, heavy ? 18 : 10, "hit");
      if (finisher) {
        target.finisherOpen = 0;
        target.hp = Math.max(0, target.hp - 18);
        floater(target.x, target.y - 38, "FINISHER", "#ff3db8");
        bump(0.12, 0.85);
        hype = Math.min(100, hype + 15);
      }
    }
    if (scheme === "C" && attacker === player) {
      player.momentum = Math.min(player.momentumMax, player.momentum + 5 * tune.momentumRate);
    }

    if (target.hp <= 0) {
      target.alive = false;
      target.action = "dead";
      setStatus(target === enemy ? "Down — R to reset" : "You fell — R to reset", 3);
      try { motion?.drop?.(target, attacker); } catch (err) { /* visual only */ }
    }
  }

  function stepAttack(ent, dt) {
    const total = attackTotal() * (ent.heavy ? 1.25 : 1);
    const wu = windup() * (ent.heavy ? 1.35 : 1);
    const hitStart = wu;
    const hitEnd = wu + 0.11;
    const t = ent.actionT;
    if (singlePress() && trial.counter && !ent.attackHit && t < hitEnd) {
      // Close the space created by a short dodge without teleporting to the foe.
      const step = Math.min(255 * dt, Math.max(0, dist(ent, enemy) - 28));
      tryMove(ent, Math.cos(ent.facing) * step, Math.sin(ent.facing) * step);
    }
    if (t < hitEnd && t + dt >= hitStart && !ent.attackHit) {
      const foe = ent === player ? enemy : player;
      const range = ent.heavy ? 34 : 30;
      const arc = ent.heavy ? 1.4 : 1.75;
      if (foe && inArc(ent, foe, range, arc)) {
        ent.attackHit = true;
        try { motion?.strike?.(ent); } catch (err) { /* visual only */ }
        hitTarget(ent, foe);
      } else if (t + dt >= hitEnd) {
        ent.attackHit = true; // whiff committed
      }
    }
    // Step-in during contact.
    if (t >= hitStart && t < hitEnd) {
      tryMove(ent, Math.cos(ent.facing) * 34 * dt, Math.sin(ent.facing) * 34 * dt);
    }
    ent.actionT += dt;
    if (ent.actionT >= total) {
      ent.action = "none";
      ent.heavy = false;
    }
  }

  function applyMove(ent, inp, dt, mul) {
    const mag = Math.hypot(inp.mx, inp.my);
    if (mag < 0.12 || !ent.alive) return;
    const sp = ent.speed * mul;
    const ox = ent.x, oy = ent.y;
    tryMove(ent, (inp.mx / mag) * sp * dt, (inp.my / mag) * sp * dt);
    const travel = Math.hypot(ent.x - ox, ent.y - oy);
    if (travel > 0.001) {
      ent.moving = true;
      ent.walked += travel;
    }
  }

  function stepPlayer(inp, dt) {
    player.moving = false;
    player.iFrames = Math.max(0, player.iFrames - dt);
    player.flash = Math.max(0, player.flash - dt * 7);
    player.hitstun = Math.max(0, player.hitstun - dt);
    player.staggered = Math.max(0, player.staggered - dt);
    player.guardLock = Math.max(0, player.guardLock - dt);
    player.finisherOpen = Math.max(0, player.finisherOpen - dt);
    player.attackCd = Math.max(0, player.attackCd - dt);
    player.vx *= Math.pow(0.02, dt);
    player.vy *= Math.pow(0.02, dt);
    tryMove(player, player.vx * dt, player.vy * dt);
    if (scheme === "C") player.momentum = Math.max(0, player.momentum - dt * 4);

    if (!player.alive) return;
    updateFacing(player, inp);

    if (player.staggered > 0 || player.hitstun > 0) {
      player.action = "hurt";
      player.actionT += dt;
      return;
    }
    if (player.broken) {
      player.broken = false;
      player.posture = 0;
    }
    if (player.action === "hurt" && !player.guardLock) player.action = "none";

    // A successful last-frame dodge may still have its full travel left.
    // Let a deliberate counter cancel that travel as soon as the cue appears.
    if (singlePress() && player.action === "dodge" &&
        ((trial.counterUntil > time && inp.attack) || (player.iFrames <= 0 && (inp.block || inp.dodge)))) {
      player.action = "none";
      player.iFrames = 0;
    }
    if (player.action === "dodge") {
      const dur = singlePress() ? .26 : .28;
      const spd = singlePress() ? 104 : scheme === "B" ? 210 : 196;
      const from = player.actionT / dur;
      const to = Math.min(1, (player.actionT + dt) / dur);
      const travel = spd * dur * (to - from) * (1 + 0.45 * (1 - from - to));
      tryMove(player, Math.cos(player.dodgeDir) * travel, Math.sin(player.dodgeDir) * travel);
      player.trail.push({ x: player.x, y: player.y, facing: player.facing, a: 0.3 });
      if (player.trail.length > 6) player.trail.shift();
      player.actionT += dt;
      if (player.actionT >= dur) player.action = "none";
    } else if (player.action === "attack") {
      // Allow cancel checks mid-attack for scheme B.
      if (scheme === "B" && inp.dodge && canDodge(player)) {
        beginDodge(player, inp);
      } else if (player.actionT >= lockEnd()) {
        if (inp.dodge && canDodge(player)) beginDodge(player, inp);
        else if (inp.block && canBlock(player)) beginBlock(player);
      }
      if (player.action === "attack") {
        const recover = clamp((player.actionT - lockEnd()) / Math.max(0.01, attackTotal() - lockEnd()), 0, 1);
        applyMove(player, inp, dt, singlePress() ? .85 : 0.35 + 0.65 * recover * recover);
        stepAttack(player, dt);
        if (player.action === "none" && inp.attack && !inp.block && canAttack(player)) {
          // B only chains within this frame on a fresh or buffered press.
          if (scheme !== "B" || pending?.move === "attack") {
            updateFacing(player, inp);
            beginAttack(player, inp.heavy);
          }
        }
      }
    } else if (inp.dodge && canDodge(player)) {
      beginDodge(player, inp);
    } else if (inp.block && canBlock(player)) {
      beginBlock(player);
      applyMove(player, inp, dt, 0.55);
      if (usesStamina()) {
        player.stam -= 18 * dt;
        if (player.stam <= 0) {
          player.guardLock = 0.5;
          player.action = "hurt";
          floater(player.x, player.y - 22, "GUARD BREAK", "#ff6a7a");
        }
      }
    } else {
      if (player.action === "block") player.action = "none";
      applyMove(player, inp, dt, 1);
      if (inp.attack && canAttack(player)) beginAttack(player, inp.heavy);
    }

    if (usesStamina()) {
      if (player.stamDelay > 0) player.stamDelay -= dt;
      else if (player.action !== "block" && player.action !== "dodge" && player.action !== "attack") {
        player.stam = Math.min(player.stamMax, player.stam + 32 * dt);
      }
      player.stam = clamp(player.stam, 0, player.stamMax);
    }
  }

  /* ---------- prisoner AI ---------- */
  function startEnemyPattern(id) {
    const e = enemy;
    if (!aiEnabled || !e.alive || e.staggered > 0 || e.hitstun > 0 || e.broken) return false;
    e.pattern = { id, phases: patterns[id] };
    e.phase = e.phaseT = 0;
    e.phaseEntered = e.parryOpen = e.guarding = false;
    if (id === "circle") e.stepSide *= -1;
    return true;
  }

  function rapidSwings() {
    return player.swings.length >= 3 && time - player.swings.at(-3) < 1.15;
  }

  function tryRiposte() {
    if (enemy.reactCd > 0 || !startEnemyPattern("riposte")) return false;
    enemy.reactCd = 2.5;
    enemy.counterReady = 0;
    return true;
  }

  function tickEnemyPattern(dt) {
    const e = enemy;
    const pat = e.pattern;
    const ph = pat.phases[e.phase];
    e.guarding = ph.tag === "guard";
    if (!e.phaseEntered) {
      e.phaseEntered = true;
      if (ph.tag === "strike") {
        hitTarget(e, player, ph.hit);
        if (e.pattern !== pat) return; // Parry or posture break interrupted the move.
      }
    }

    // Once a weapon is committed, the player can step out of its line.
    const remain = ph.t - e.phaseT;
    if (ph.tag === "side" || (ph.tag === "windup" && e.phaseT < ph.track)) {
      e.facing = Math.atan2(player.y - e.y, player.x - e.x);
    }
    // Signal only when either defense can still beat this strike. The weapon
    // step itself retains its original timing regardless of the tuning slider.
    const cue = singlePress() ? Math.min(ph.t * .6, parryWindow(), dodgeWindow) : ph.flare;
    e.parryOpen = ph.tag === "windup" && remain <= cue;
    if (ph.tag === "back" || ph.tag === "side") {
      const turn = ph.tag === "side" ? e.stepSide * Math.PI / 2 : Math.PI;
      const dir = e.facing + turn;
      applyMove(e, { mx: Math.cos(dir), my: Math.sin(dir) }, Math.min(dt, remain), ph.speed / e.speed);
    } else if (ph.tag === "windup" && ph.step) {
      // Only the part of this frame inside the final flash counts toward a lunge.
      const travelT = Math.max(0, Math.min(ph.flare, remain) - Math.max(0, remain - dt));
      const amt = Math.min(ph.step * travelT / ph.flare, Math.max(0, dist(e, player) - 15));
      tryMove(e, Math.cos(e.facing) * amt, Math.sin(e.facing) * amt);
    }

    e.phaseT += dt;
    if (e.phaseT >= ph.t) {
      e.phase++;
      e.phaseT = 0;
      e.phaseEntered = e.guarding = e.parryOpen = false;
      if (e.phase >= pat.phases.length) {
        e.pattern = null;
        e.thinkT = opponent.pause / tune.aiAggression;
      }
    }
  }

  function stepEnemy(dt) {
    const e = enemy;
    e.moving = false;
    e.flash = Math.max(0, e.flash - dt * 7);
    e.hitstun = Math.max(0, e.hitstun - dt);
    e.staggered = Math.max(0, e.staggered - dt);
    e.iFrames = Math.max(0, e.iFrames - dt);
    e.finisherOpen = Math.max(0, e.finisherOpen - dt);
    e.counterReady = Math.max(0, e.counterReady - dt);
    e.reactCd = Math.max(0, e.reactCd - dt);
    e.readSpam = Math.max(0, e.readSpam - dt * .55);
    e.vx *= Math.pow(.02, dt);
    e.vy *= Math.pow(.02, dt);
    tryMove(e, e.vx * dt, e.vy * dt);
    if (scheme === "A" && !e.broken && !e.guarding) {
      e.posture = Math.max(0, e.posture - dt * 6);
    }
    if (e.broken && e.staggered <= 0) {
      e.broken = false;
      e.posture = 0;
    }
    if (!e.alive) return;
    if (e.staggered > 0 || e.hitstun > 0) {
      e.action = "hurt";
      return;
    }
    e.action = "none";
    if (!aiEnabled) return;
    if (e.pattern) {
      tickEnemyPattern(dt);
      return;
    }
    if (!player.alive) return;
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const d = Math.hypot(dx, dy);
    e.facing = Math.atan2(dy, dx);
    e.thinkT -= dt;
    if (d > opponent.distance + 2) {
      applyMove(e, { mx: dx, my: dy }, dt, 1);
      return;
    }
    if (d < 16) applyMove(e, { mx: -dx, my: -dy }, dt, .7);
    if (e.thinkT > 0) return;

    // A short-lived response to rapid attacks, never a permanent change of style.
    if (!singlePress() && d <= 32 && rapidSwings() && e.reactCd <= 0) {
      if (opponent.gear === "shield") {
        startEnemyPattern("guard");
        e.reactCd = 1.4;
      } else {
        tryRiposte();
      }
      return;
    }
    startEnemyPattern(opponent.cycle[e.cycle]);
    e.cycle = (e.cycle + 1) % opponent.cycle.length;
  }

  function stepWorld(dt) {
    if (trial.pressure && time - trial.lastContact > .95) trial.pressure = 0;
    statusT = Math.max(0, statusT - dt);
    if (statusT <= 0) statusText = "";
    floaters.forEach((f) => { f.life -= dt; f.y -= 18 * dt; });
    floaters = floaters.filter((f) => f.life > 0);
    particles.forEach((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 40 * dt;
    });
    particles = particles.filter((p) => p.life > 0);
    shake = Math.max(0, shake - dt * 4);
    if (shake <= 0.02) { shakeX = 0; shakeY = 0; }
    hype = Math.max(0, hype - dt * 1.5);
  }

  function updateHud() {
    const hp = clamp(player.hp / player.hpMax, 0, 1);
    const ehp = clamp(enemy.hp / enemy.hpMax, 0, 1);
    $("hp-fill").style.transform = "scaleX(" + hp + ")";
    $("ehp-fill").style.transform = "scaleX(" + ehp + ")";
    $("hype-value").textContent = String(Math.round(hype));
    let status = statusText;

    let pLabel = "—", eLabel = "—", pVal = 0, eVal = 0;
    if (scheme === "A") {
      pLabel = "POSTURE"; eLabel = "POSTURE";
      pVal = player.posture / player.postureMax;
      eVal = enemy.posture / enemy.postureMax;
    } else if (scheme === "B") {
      pLabel = "STAMINA"; eLabel = "GUARD";
      pVal = player.stam / player.stamMax;
      eVal = enemy.guarding ? 1 : 0;
    } else if (scheme === "C") {
      pLabel = "MOMENTUM"; eLabel = "READ";
      pVal = player.momentum / player.momentumMax;
      eVal = clamp(enemy.readSpam / 3, 0, 1);
    } else {
      $("trial-swings").textContent = String(trial.swings);
      $("trial-good").textContent = String(trial.counters);
      $("trial-bad").textContent = String(trial.caught);
      pLabel = "COUNTER WINDOW";
      pVal = (trial.counterUntil - time) / counterWindow;
      const threshold = pressureLimit();
      eVal = trial.pressure / threshold;
      eLabel = trial.pressure >= threshold - 1 ? "EXPECTING A STRIKE" : "PRESSURE";
      if (aiEnabled && player.alive && enemy.alive) {
        if (pVal > 0) status = "COUNTER NOW";
        else if (recovering()) status = "OPEN";
        else if (coveredReply()) status = "DEFEND";
      }
    }
    $("status-tag").textContent = status;
    $("player-meter-label").textContent = pLabel;
    $("enemy-meter-label").textContent = eLabel;
    $("player-meter-fill").style.transform = "scaleX(" + clamp(pVal, 0, 1) + ")";
    $("enemy-meter-fill").style.transform = "scaleX(" + clamp(eVal, 0, 1) + ")";
  }

  function spriteKey(ent, isPlayer) {
    if (isPlayer) {
      let pose = ent.moving && Math.floor(ent.walked / 9) % 2 ? 1 : 0;
      if (ent.action === "dodge") pose = 1;
      if (ent.action === "attack") {
        const wu = windup() * (ent.heavy ? 1.35 : 1);
        pose = ent.actionT < wu ? 2 : ent.actionT < wu + 0.14 ? 3 : 0;
      }
      if (ent.action === "block") pose = 0;
      if (!ent.alive) pose = 0;
      const key = ent.style + pose;
      if (art?.get?.(key)) return key;
      return art?.get?.("hero") ? "hero" : null;
    }
    const ph = ent.pattern?.phases?.[ent.phase];
    let pose = "";
    if (!ent.alive) pose = "Down";
    else if (ent.action === "hurt" || ent.hitstun > 0) pose = "Hurt";
    else if (ph?.tag === "strike") pose = "Strike";
    else if (ph?.tag === "windup") pose = "Load";
    else if (ent.moving) pose = Math.floor(ent.walked / 8) % 2 ? "Run" : "Pass";
    if (pose && art?.get?.(ent.kind + pose)) return ent.kind + pose;
    if (art?.get?.(ent.kind)) return ent.kind;
    return art?.get?.("enemyFast") ? "enemyFast" : null;
  }

  function drawActor(g, ent, isPlayer) {
    const key = spriteKey(ent, isPlayer);
    const faceRight = Math.cos(ent.facing) >= 0;
    const bob = ent.alive && ent.action !== "dodge" ? Math.sin(time * (ent.moving ? 14 : 3)) * (ent.moving ? 0.7 : 0.3) : 0;
    // Soft contact ellipse
    g.save();
    g.globalAlpha = 0.25;
    g.fillStyle = "#000";
    g.beginPath();
    g.ellipse(ent.x, ent.y + 1, ent.r + 3, ent.r * 0.45, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    if (ent.action === "dodge" && ent.trail) {
      ent.trail.forEach((tr, i) => {
        if (!key || !art) return;
        art.drawSprite(g, key, tr.x, tr.y, {
          facingRight: Math.cos(tr.facing) >= 0,
          alpha: 0.15 + i * 0.06,
          tint: "#ff3db8",
          tintAlpha: 0.4,
        });
      });
    }

    if (key && art) {
      art.drawSprite(g, key, ent.x, ent.y + bob, {
        facingRight: faceRight,
        flash: ent.flash,
        rim: isPlayer && ent.alive ? "#84fff5" : (ent.parryOpen ? "#fffcdd" : null),
        tint: ent.staggered > 0 ? "#2ef0e0" : null,
        tintAlpha: ent.staggered > 0 ? 0.2 : 0,
      });
      if (!isPlayer) window.drawLabGear(g, key, ent.x, ent.y + bob, faceRight, opponent.gear, ent.guarding);
    } else if (window.GS_SPRITES) {
      window.GS_SPRITES.draw(g, isPlayer ? "hero" : "prisoner", ent.x, ent.y + bob, {
        scale: 2,
        flip: !faceRight,
        flash: ent.flash,
      });
    } else {
      g.fillStyle = isPlayer ? "#ffe14a" : "#ff2d4a";
      g.beginPath();
      g.arc(ent.x, ent.y - 8, ent.r, 0, Math.PI * 2);
      g.fill();
    }

    const strike = ent.pattern?.phases[ent.phase];
    if (strike?.tag === "strike") {
      const { range, arc, heavy } = strike.hit;
      g.save();
      g.globalAlpha = .62 * (1 - ent.phaseT / strike.t);
      g.strokeStyle = heavy ? "#ffe14a" : "#f4efe6";
      g.lineWidth = heavy ? 1.3 : .8;
      g.beginPath();
      g.arc(ent.x, ent.y - 8, range, ent.facing - arc / 2, ent.facing + arc / 2);
      g.stroke();
      g.restore();
    }

    if (singlePress() && !isPlayer && ent.alive && player.alive && aiEnabled &&
        (trial.counterUntil > time || recovering())) {
      const counter = trial.counterUntil > time;
      g.save();
      g.font = "bold 5px monospace";
      g.textAlign = "center";
      g.fillStyle = "#050308";
      g.fillRect(ent.x - 14, ent.y + 3, 28, 7);
      g.fillStyle = counter ? "#2ef0e0" : "#ffe14a";
      g.fillText(counter ? "COUNTER" : "OPEN", ent.x, ent.y + 8);
      g.restore();
    }

    // Guard ring / posture flash
    const covered = !isPlayer && aiEnabled && ent.alive && player.alive && singlePress() &&
      (scheme === "E" || coveredReply()) && !recovering() && time >= trial.counterUntil;
    if (ent.guarding || ent.action === "block" || covered) {
      g.save();
      g.strokeStyle = "#9ad0ff";
      g.globalAlpha = 0.7;
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(ent.x, ent.y - 10, ent.r + 6, ent.facing - 1.1, ent.facing + 1.1);
      g.stroke();
      g.restore();
    }
    if (ent.parryOpen) {
      g.save();
      g.strokeStyle = "#ffe14a";
      g.globalAlpha = 0.85;
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(ent.x, ent.y - 10, ent.r + 8, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  }

  function drawArena(g) {
    // Floor
    const bg = art?.get?.("arenaBg") || art?.get?.("pit");
    if (bg) {
      g.drawImage(bg, 0, 0, W, H);
    } else {
      const grad = g.createRadialGradient(ARENA.cx, ARENA.cy, 20, ARENA.cx, ARENA.cy, 120);
      grad.addColorStop(0, "#3a2a22");
      grad.addColorStop(1, "#12080e");
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
    }
    g.save();
    g.strokeStyle = "rgba(244,239,230,0.12)";
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(ARENA.cx, ARENA.cy, ARENA.rx, ARENA.ry, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  function draw() {
    const rw = W * SCALE;
    const rh = H * SCALE;
    if (canvas.width !== rw || canvas.height !== rh) {
      canvas.width = rw;
      canvas.height = rh;
    }
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.save();
    if (shake > 0.01) ctx.translate(shakeX * shake, shakeY * shake);
    drawArena(ctx);
    // Order by y
    const actors = [enemy, player].filter(Boolean).sort((a, b) => a.y - b.y);
    actors.forEach((ent) => drawActor(ctx, ent, ent === player));
    particles.forEach((p) => {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.s, p.s);
    });
    ctx.globalAlpha = 1;
    floaters.forEach((f) => {
      ctx.globalAlpha = clamp(f.life / f.max, 0, 1);
      ctx.fillStyle = f.color;
      ctx.font = "bold 5px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(f.text, f.x, f.y);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
    updateHud();
  }

  function frame(now) {
    if (!last) last = now;
    let dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (hitstop > 0) {
      hitstop -= dt;
      dt *= 0.15;
    }
    time += dt;
    const inp = gather();
    stepPlayer(inp, dt);
    stepEnemy(dt);
    stepWorld(dt);
    try {
      if (motion?.tick) motion.tick(dt, "fight", player, enemy, null, []);
    } catch (err) { /* visual only */ }
    draw();
    requestAnimationFrame(frame);
  }

  function canvasToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  }

  function bindInput() {
    window.addEventListener("keydown", (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target?.tagName === "SELECT") return;
      if (e.code === "BracketLeft" || e.code === "BracketRight") {
        cycleOpponent(e.code === "BracketLeft" ? -1 : 1);
        e.preventDefault();
        return;
      }
      key[e.code] = true;
      const number = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
      if (number && schemeIds[number[1] - 1]) {
        setScheme(schemeIds[number[1] - 1]);
        e.preventDefault();
      }
      if (e.code === "KeyR") { resetFight(); e.preventDefault(); }
      if (e.code === "Space") {
        queueMove("dodge");
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => { delete key[e.code]; });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    function setButtons(left, right) {
      if (left && !mouse.left) queueMove("attack");
      if (right && !mouse.right) queueMove("block");
      mouse.left = left;
      mouse.right = right;
    }
    canvas.addEventListener("pointerdown", (e) => {
      canvas.focus?.();
      canvas.setPointerCapture?.(e.pointerId);
      const w = canvasToWorld(e.clientX, e.clientY);
      mouse.wx = w.x; mouse.wy = w.y; mouse.aimOk = true;
      setButtons(e.button === 0 || mouse.left, e.button === 2 || mouse.right);
    });
    canvas.addEventListener("pointermove", (e) => {
      const w = canvasToWorld(e.clientX, e.clientY);
      mouse.wx = w.x; mouse.wy = w.y; mouse.aimOk = true;
      // Chording right-click while holding left updates buttons via pointermove.
      if (e.buttons != null && (mouse.left || mouse.right)) setButtons(!!(e.buttons & 1), !!(e.buttons & 2));
    });
    canvas.addEventListener("pointerup", (e) => {
      if (e.button === 0) mouse.left = false;
      if (e.button === 2) mouse.right = false;
    });
    canvas.addEventListener("pointercancel", () => { mouse.left = mouse.right = false; pending = null; });
    window.addEventListener("blur", () => {
      for (const k in key) delete key[k];
      mouse.left = mouse.right = false;
      pending = null;
    });
  }

  function bindUi() {
    document.querySelectorAll(".scheme-switch button").forEach((btn) => {
      btn.addEventListener("click", () => setScheme(btn.dataset.scheme));
    });
    const select = $("prisoner-select");
    roster.forEach((entry) => {
      const option = document.createElement("option");
      option.value = entry.id;
      option.textContent = entry.label + " · " + gearNames[entry.gear];
      select.append(option);
    });
    select.addEventListener("change", () => {
      selectOpponent(select.value);
      select.blur();
    });
    $("prisoner-prev").addEventListener("click", () => cycleOpponent(-1));
    $("prisoner-next").addEventListener("click", () => cycleOpponent(1));
    $("btn-reset").addEventListener("click", resetFight);
    $("btn-dummy").addEventListener("click", () => setAi(!aiEnabled));
    const map = {
      "t-buffer": "bufferMs",
      "t-windup": "windupMs",
      "t-recovery": "recoveryMs",
      "t-parry": "parryMs",
      "t-hitstop": "hitstopMs",
      "t-posture": "postureRate",
      "t-momentum": "momentumRate",
      "t-ai": "aiAggression",
    };
    Object.keys(map).forEach((id) => {
      const el = $(id);
      el.addEventListener("input", () => {
        const keyName = map[id];
        tune[keyName] = Number(el.value);
        const span = document.querySelector('[data-for="' + id + '"]');
        if (span) {
          span.textContent = (keyName.endsWith("Rate") || keyName === "aiAggression")
            ? Number(el.value).toFixed(1)
            : String(el.value);
        }
      });
    });
  }

  // Test / debug surface — no career hooks.
  window.__COMBAT_LAB__ = {
    get opponents() { return roster; },
    get opponent() { return opponent; },
    selectOpponent,
    get scheme() { return scheme; },
    setScheme,
    resetFight,
    get tune() { return tune; },
    get player() { return player; },
    get enemy() { return enemy; },
    get hype() { return hype; },
    get latencyMs() { return lastLatencyMs; },
    get trial() { return trial; },
    get aiEnabled() { return aiEnabled; },
    setAi,
    hints: HINTS,
    // Prove we never touch career keys from this page.
    saveKeysTouched: () => {
      const banned = ["gs-run-v2", "gs-run-v1", "gs-legend-v2", "gs-legend-v1", "gs-story-v1", "rwb-riot-v1"];
      return banned.filter((k) => localStorage.getItem(k) != null && window.__LAB_SAVE_PROBE__?.[k] !== localStorage.getItem(k));
    },
  };

  function linkedScheme() {
    const hash = window.location?.hash;
    return hash === "#riposte" ? "D" : hash === "#openings" ? "E" : "A";
  }

  function boot() {
    gateDesktop();
    // Snapshot career keys so tests can prove we didn't mutate them.
    window.__LAB_SAVE_PROBE__ = {};
    ["gs-run-v2", "gs-run-v1", "gs-legend-v2", "gs-legend-v1", "gs-story-v1", "rwb-riot-v1"].forEach((k) => {
      window.__LAB_SAVE_PROBE__[k] = localStorage.getItem(k);
    });
    bindInput();
    bindUi();
    resetFight();
    setScheme(linkedScheme());
    window.addEventListener("hashchange", () => setScheme(linkedScheme()));
    const start = () => requestAnimationFrame(frame);
    if (art?.loadAll) {
      // Mirror game.js: kick the atlas load, then start once frames are ready.
      if (art.whenReady) art.whenReady(start);
      art.loadAll().then(null, start);
    } else {
      start();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
