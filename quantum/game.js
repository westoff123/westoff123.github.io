/* The Uncertainty Grant — bench UI. Simulation lives in sim.js. */
(function () {
  "use strict";

  var Sim = window.QuantumSim;
  var LEVELS = window.QUANTUM_LEVELS;
  var SAVE_KEY = "uncertainty-grant-v1";
  var COLS = Sim.COLS;
  var ROWS = Sim.ROWS;

  var RANKS = [
    "Intern of Holding Still",
    "Person Allowed Near the Laser",
    "Mirror Custodian",
    "Both-Paths Associate",
    "Certified Non-Observer",
    "Slit Technician",
    "Paperwork for Two",
    "Magnet Sommelier",
    "Grant Survivor",
    "Chair of Please Do Not Look"
  ];

  var GEAR = [
    { need: 0, name: "Mirrors", line: "Same angle out as in. Issued on day one, along with a hopeful tone." },
    { need: 1, name: "Beam splitter", line: "One particle, two errands. Both of them count." },
    { need: 2, name: "Tunnel foil", line: "A wall with a shrug. Some of the particle strolls through." },
    { need: 3, name: "Which-path detector", line: "Look at one path and the other one leaves the building." },
    { need: 4, name: "Adjustable slit", line: "Pinch the gap and the particle gets opinions about direction." },
    { need: 5, name: "Entanglement permit", line: "Two particles, one rumor. The paperwork is strangely short." },
    { need: 6, name: "Magnet coil", line: "A charged particle takes the curve. Flip the coil, flip the curve." }
  ];

  var UPGRADES = [
    { id: "notes", cost: 50, name: "Lab notebook", blurb: "Sensors show the exact percent, not just a glow." },
    { id: "fast", cost: 40, name: "Impatient switch", blurb: "Run the experiment at double speed. The committee pretends not to notice." },
    { id: "coffee", cost: 30, name: "Questionable coffee", blurb: "Reputation-adjacent. The particles decline a cup." },
    { id: "poster", cost: 25, name: "Safety poster", blurb: "It says LOOK LATER in very confident letters." }
  ];

  var TOOLS = {
    mirror: { name: "Mirror", blurb: "Bounces. Same angle out as in." },
    splitter: { name: "Splitter", blurb: "Both paths at once, half each." },
    foil: { name: "Foil", blurb: "Thin. Some of it gets through." },
    observer: { name: "Observer", blurb: "Looks. The other path was never there." },
    magnet: { name: "Magnet", blurb: "Curves a charged particle. Tap again to flip." }
  };
  var TOOL_ORDER = ["mirror", "splitter", "foil", "observer", "magnet"];

  var save = loadSave();
  var view = "title";
  var level = null;
  var placed = [];
  var selection = null;
  var tool = null;
  var sim = null;
  var running = false;
  var hover = null;
  var effects = [];
  var shredArmed = false;
  var fastOn = false;
  var cssW = 768;
  var cssH = 480;
  var dpr = 1;
  var cell = 48;
  var reduceMotion = false;

  var screenTitle = document.getElementById("screen-title");
  var screenLab = document.getElementById("screen-lab");
  var screenPlay = document.getElementById("screen-play");
  var hud = document.getElementById("hud-stats");
  var kicker = document.getElementById("kicker");
  var canvas = document.getElementById("board");
  var ctx = canvas.getContext("2d");
  var boardWrap = document.getElementById("board-wrap");
  var statusEl = document.getElementById("status");
  var toolsEl = document.getElementById("tools");
  var modal = document.getElementById("modal");
  var btnRun = document.getElementById("btn-run");
  var btnReset = document.getElementById("btn-reset");
  var btnRotate = document.getElementById("btn-rotate");
  var btnRemove = document.getElementById("btn-remove");
  var btnClear = document.getElementById("btn-clear");
  var btnHint = document.getElementById("btn-hint");
  var btnFast = document.getElementById("btn-fast");
  var btnLab = document.getElementById("btn-lab");

  try {
    reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (err) { reduceMotion = false; }

  function freshSave() {
    return { v: 1, money: 0, clears: {}, upgrades: {}, newGear: null };
  }

  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return freshSave();
      var data = JSON.parse(raw);
      if (!data || data.v !== 1) return freshSave();
      data.clears = data.clears && typeof data.clears === "object" ? data.clears : {};
      data.upgrades = data.upgrades && typeof data.upgrades === "object" ? data.upgrades : {};
      data.money = Math.max(0, Math.round(Number(data.money) || 0));
      return data;
    } catch (err) {
      return freshSave();
    }
  }

  function store() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* private mode */ }
  }

  function clearCount() {
    var n = 0;
    for (var i = 0; i < LEVELS.length; i++) if (save.clears[LEVELS[i].id]) n++;
    return n;
  }

  function rankName() {
    var n = clearCount();
    return RANKS[Math.min(n, RANKS.length - 1)];
  }

  function nextLevel() {
    for (var i = 0; i < LEVELS.length; i++) {
      if (!save.clears[LEVELS[i].id]) return LEVELS[i];
    }
    return null;
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function setStatus(text) {
    statusEl.textContent = text || "";
  }

  function goalLine(lv) {
    return Sim.goalsOf(lv).map(function (g) {
      return g.label + " needs " + Math.round(g.min * 100) + "%";
    }).join(" · ");
  }

  function show(which) {
    view = which;
    screenTitle.hidden = which !== "title";
    screenLab.hidden = which !== "lab";
    screenPlay.hidden = which !== "play";
    paintHud();
  }

  function paintHud() {
    if (!clearCount() && !save.money && view === "title") {
      hud.textContent = "";
      return;
    }
    hud.textContent = "$" + save.money + " · " + clearCount() + "/" + LEVELS.length;
  }

  function showTitle() {
    running = false;
    sim = null;
    show("title");
    kicker.textContent = "Easton's Games · prototype";
    screenTitle.innerHTML = "";
    var sheet = el("div", "sheet");
    sheet.appendChild(el("p", "eyebrow", "A physics puzzle with a funding problem"));
    sheet.appendChild(el("h1", null, "The Uncertainty Grant"));
    sheet.appendChild(el("p", "lede", "You run a very small lab. Place the apparatus, press run, and let the particles do the physics. Try not to look unless the grant depends on it."));
    sheet.appendChild(el("p", "muted", "Pick a tool, tap a square, tap a piece to turn it. Run watches the experiment. Reset lets you change your mind. A finger works the same as a mouse."));
    var row = el("div", "stack");
    var open = el("button", "primary", clearCount() ? "Back to the lab" : "Open the lab");
    open.type = "button";
    open.addEventListener("click", showLab);
    row.appendChild(open);
    sheet.appendChild(row);
    if (clearCount()) {
      var nxt = nextLevel();
      sheet.appendChild(el("p", "fine", nxt
        ? "Saved on this browser. Next up: " + nxt.name + ". You are " + rankName() + "."
        : "Saved on this browser. The folder is finished. You are " + rankName() + "."));
    }
    sheet.appendChild(el("p", "fine", "Working title. Easton picks the real one. The particles abstain."));
    screenTitle.appendChild(sheet);
    paintHud();
  }

  function showLab() {
    running = false;
    sim = null;
    modal.hidden = true;
    show("lab");
    kicker.textContent = "The lab";
    shredArmed = false;
    renderLab();
  }

  function renderLab() {
    screenLab.innerHTML = "";
    var sheet = el("div", "sheet wide");
    var top = el("div", "lab-top");
    top.appendChild(el("p", "eyebrow", "Department of Mildly Impossible Physics"));
    top.appendChild(el("h1", null, rankName()));
    var done = clearCount();
    top.appendChild(el("p", "lede", done >= LEVELS.length
      ? "The committee has gone quiet. That is the review you wanted."
      : "Solve an experiment, get paid, unlock the next awkward piece of gear."));
    top.appendChild(el("p", "fine", "$" + save.money + " in the drawer · " + done + " of " + LEVELS.length + " funded"));
    if (save.upgrades.coffee) {
      top.appendChild(el("p", "fine", "The mug is out. The particles declined."));
    }
    if (save.upgrades.poster) {
      top.appendChild(el("p", "banner", "LOOK LATER — Management"));
    }
    sheet.appendChild(top);

    if (save.newGear) {
      var gear = null;
      for (var g = 0; g < GEAR.length; g++) if (GEAR[g].need === save.newGear) gear = GEAR[g];
      if (gear) {
        var banner = el("div", "banner");
        banner.appendChild(el("strong", null, "New in the lab: " + gear.name));
        banner.appendChild(el("p", null, gear.line));
        var dismiss = el("button", "texty", "Noted");
        dismiss.type = "button";
        dismiss.addEventListener("click", function () {
          save.newGear = null;
          store();
          renderLab();
        });
        banner.appendChild(dismiss);
        sheet.appendChild(banner);
      }
    }

    var grid = el("div", "lab-grid");
    var left = el("div");
    left.appendChild(el("h2", null, "Experiments"));
    var nxt = nextLevel();
    for (var i = 0; i < LEVELS.length; i++) {
      left.appendChild(experimentRow(LEVELS[i], nxt));
    }
    var right = el("div");
    right.appendChild(el("h2", null, "The drawer"));
    for (var u = 0; u < UPGRADES.length; u++) right.appendChild(upgradeRow(UPGRADES[u]));
    right.appendChild(el("h2", null, "Apparatus"));
    for (var a = 0; a < GEAR.length; a++) {
      if (done < GEAR[a].need) continue;
      var item = el("div", "gear-item");
      item.appendChild(el("strong", null, GEAR[a].name));
      item.appendChild(el("p", null, GEAR[a].line));
      right.appendChild(item);
    }
    var shred = el("button", "texty", shredArmed ? "Really shred the save on this browser?" : "Shred the grant");
    shred.type = "button";
    shred.addEventListener("click", function () {
      if (!shredArmed) {
        shredArmed = true;
        renderLab();
        return;
      }
      save = freshSave();
      store();
      shredArmed = false;
      fastOn = false;
      renderLab();
    });
    right.appendChild(shred);
    grid.appendChild(left);
    grid.appendChild(right);
    sheet.appendChild(grid);
    screenLab.appendChild(sheet);
    paintHud();
  }

  function experimentRow(lv, nxt) {
    var cleared = !!save.clears[lv.id];
    var open = cleared || (nxt && nxt.id === lv.id);
    var row = el("article", "exp" + (cleared ? " done" : open ? "" : " locked"));
    var text = el("div");
    text.appendChild(el("h3", null, lv.id + ". " + lv.name));
    text.appendChild(el("p", null, (cleared ? "Funded · " : "") + lv.teach + " · $" + lv.grant));
    row.appendChild(text);
    var btn = el("button", open && !cleared ? "primary" : "", cleared ? "Replay" : open ? "Open" : "Locked");
    btn.type = "button";
    btn.disabled = !open;
    btn.addEventListener("click", function () { enterLevel(lv.id); });
    row.appendChild(btn);
    return row;
  }

  function upgradeRow(item) {
    var owned = !!save.upgrades[item.id];
    var row = el("article", "shop-item");
    var text = el("div");
    text.appendChild(el("h3", null, item.name + (owned ? " · in the lab" : " · $" + item.cost)));
    text.appendChild(el("p", null, item.blurb));
    row.appendChild(text);
    if (!owned) {
      var btn = el("button", null, save.money >= item.cost ? "Buy" : "Too pricey");
      btn.type = "button";
      btn.disabled = save.money < item.cost;
      btn.addEventListener("click", function () {
        if (save.upgrades[item.id] || save.money < item.cost) return;
        save.money -= item.cost;
        save.upgrades[item.id] = 1;
        store();
        renderLab();
      });
      row.appendChild(btn);
    }
    return row;
  }

  function enterLevel(id) {
    var src = null;
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) src = LEVELS[i];
    if (!src) return;
    level = JSON.parse(JSON.stringify(src));
    placed = [];
    selection = null;
    tool = null;
    sim = null;
    running = false;
    effects = [];
    hover = null;
    modal.hidden = true;
    show("play");
    kicker.textContent = level.teach;
    document.getElementById("teach").textContent = level.teach;
    document.getElementById("which").textContent = "Experiment " + level.id + " of " + LEVELS.length;
    document.getElementById("level-name").textContent = level.name;
    document.getElementById("level-blurb").textContent = level.blurb;
    var legend = document.getElementById("level-legend");
    legend.hidden = !level.legend;
    legend.textContent = level.legend || "";
    canvas.setAttribute("aria-label", level.name + ". " + level.blurb);
    buildTools();
    btnFast.hidden = !save.upgrades.fast;
    btnFast.classList.toggle("on-fast", fastOn);
    setStatus(goalLine(level));
    updateActions();
    requestAnimationFrame(fit);
  }

  function toolLeft(type) {
    var max = (level.tools && level.tools[type]) || 0;
    var used = 0;
    for (var i = 0; i < placed.length; i++) if (placed[i].type === type) used++;
    return Math.max(0, max - used);
  }

  function magnetAnchor(cx, cy) {
    if (!level) return { x: cx, y: cy };
    for (var i = 0; i < level.pieces.length; i++) {
      var sock = level.pieces[i];
      if (sock.type !== "socket") continue;
      var sw = sock.w || 3;
      var sh = sock.h || 3;
      if (cx >= sock.x && cx < sock.x + sw && cy >= sock.y && cy < sock.y + sh) {
        return { x: sock.x, y: sock.y };
      }
    }
    return { x: cx, y: cy };
  }

  function buildTools() {
    if (tool && toolLeft(tool) <= 0) tool = null;
    toolsEl.innerHTML = "";
    var slit = slitPiece();
    if (slit) {
      var slitBtn = el("button", "tool", slit.mode === "narrow" ? "Slit: narrow" : "Slit: wide");
      slitBtn.type = "button";
      slitBtn.addEventListener("click", function () {
        if (running) return;
        slit.mode = slit.mode === "narrow" ? "wide" : "narrow";
        touchLayout();
        buildTools();
        setStatus(slit.mode === "narrow"
          ? "Narrow slit. It will fan out."
          : "Wide slit. It will stay sure of itself.");
      });
      toolsEl.appendChild(slitBtn);
    }
    for (var i = 0; i < TOOL_ORDER.length; i++) {
      var type = TOOL_ORDER[i];
      var max = (level.tools && level.tools[type]) || 0;
      if (!max) continue;
      var left = toolLeft(type);
      var btn = el("button", "tool" + (tool === type ? " on" : ""), TOOLS[type].name + " " + left);
      btn.type = "button";
      btn.disabled = running || left <= 0;
      btn.title = TOOLS[type].blurb;
      btn.setAttribute("aria-pressed", tool === type ? "true" : "false");
      (function (t, b) {
        b.addEventListener("click", function () {
          if (running) return;
          tool = tool === t ? null : t;
          selection = null;
          buildTools();
          if (tool) setStatus(TOOLS[t].blurb);
        });
      })(type, btn);
      toolsEl.appendChild(btn);
    }
  }

  function slitPiece() {
    if (!level) return null;
    for (var i = 0; i < level.pieces.length; i++) {
      if (level.pieces[i].type === "slit" && level.pieces[i].toggle) return level.pieces[i];
    }
    return null;
  }

  function updateActions() {
    btnRun.disabled = running;
    btnRun.textContent = running ? "Running" : "Run";
    btnRotate.disabled = running || !selection || selection.locked && !selection.toggle;
    if (selection && selection.type === "magnet") btnRotate.textContent = "Flip field";
    else if (selection && selection.type === "slit") btnRotate.textContent = "Toggle slit";
    else btnRotate.textContent = "Rotate";
    btnRemove.disabled = running || !selection || !!selection.locked;
    btnClear.disabled = running || !placed.length;
    btnFast.hidden = !save.upgrades.fast;
    btnFast.textContent = fastOn ? "2× on" : "2×";
    btnFast.classList.toggle("on-fast", fastOn);
  }

  function touchLayout() {
    if (!running) sim = null;
    updateActions();
  }

  function rotateSelection() {
    if (!selection || running) return;
    var p = selection;
    if (p.type === "mirror" || p.type === "splitter") p.rot = ((p.rot || 0) + 45) % 180;
    else if (p.type === "foil") p.rot = ((p.rot || 0) + 90) % 180;
    else if (p.type === "magnet") p.sign = -((p.sign == null ? 1 : p.sign));
    else if (p.type === "slit") {
      p.mode = p.mode === "narrow" ? "wide" : "narrow";
      buildTools();
    } else return;
    touchLayout();
  }

  function removeSelection() {
    if (!selection || selection.locked || running) return;
    var idx = placed.indexOf(selection);
    if (idx >= 0) placed.splice(idx, 1);
    selection = null;
    touchLayout();
    buildTools();
  }

  function clearPlaced() {
    if (running) return;
    placed = [];
    selection = null;
    tool = null;
    touchLayout();
    buildTools();
    setStatus(goalLine(level));
  }

  function placeTool(type, x, y) {
    if (running || !level) return;
    if (!Sim.canPlace(level, placed, type, x, y)) {
      setStatus("That square is taken, or the grant did not pay for another " + (TOOLS[type] ? TOOLS[type].name.toLowerCase() : "piece") + ".");
      return;
    }
    var piece = { type: type, x: x, y: y };
    if (type === "mirror" || type === "splitter") piece.rot = 45;
    if (type === "foil") {
      piece.rot = 0;
      piece.p = level.foilP == null ? 0.5 : level.foilP;
    }
    if (type === "magnet") {
      var size = level.magnetSize || 3;
      piece.w = size;
      piece.h = size;
      piece.B = level.magnetB == null ? 3.5 : level.magnetB;
      piece.sign = 1;
    }
    placed.push(piece);
    selection = piece;
    touchLayout();
    buildTools();
    setStatus(goalLine(level));
  }

  function pieceAt(cx, cy) {
    var i;
    for (i = placed.length - 1; i >= 0; i--) {
      if (Sim.overlapsCell(placed[i], cx, cy)) return placed[i];
    }
    for (i = 0; i < level.pieces.length; i++) {
      var p = level.pieces[i];
      if (p.toggle && Sim.overlapsCell(p, cx, cy)) return p;
    }
    return null;
  }

  function canvasCell(event) {
    var rect = canvas.getBoundingClientRect();
    var x = ((event.clientX - rect.left) / rect.width) * COLS;
    var y = ((event.clientY - rect.top) / rect.height) * ROWS;
    return { x: x, y: y, cx: Math.floor(x), cy: Math.floor(y) };
  }

  var activePointer = null;

  function applyCell(pt, button) {
    if (pt.cx < 0 || pt.cy < 0 || pt.cx >= COLS || pt.cy >= ROWS) return;
    var hit = pieceAt(pt.cx, pt.cy);
    if (button === 2) {
      if (hit && !hit.locked) {
        selection = hit;
        removeSelection();
      }
      return;
    }
    if (hit && hit.toggle) {
      selection = hit;
      rotateSelection();
      return;
    }
    if (hit && !hit.locked) {
      if (selection === hit) rotateSelection();
      else {
        selection = hit;
        tool = null;
        buildTools();
        updateActions();
      }
      return;
    }
    if (tool) {
      var spot = tool === "magnet" ? magnetAnchor(pt.cx, pt.cy) : { x: pt.cx, y: pt.cy };
      placeTool(tool, spot.x, spot.y);
    }
    else {
      selection = null;
      updateActions();
    }
  }

  function onPointerDown(event) {
    if (view !== "play" || !level || running) return;
    if (event.button != null && event.button !== 0 && event.button !== 2) return;
    event.preventDefault();
    try { canvas.setPointerCapture(event.pointerId); } catch (err) { /* already gone */ }
    activePointer = { id: event.pointerId, button: event.button || 0 };
    hover = canvasCell(event);
  }

  function onPointerMove(event) {
    if (view !== "play" || !level) return;
    var pt = canvasCell(event);
    hover = pt;
  }

  function onPointerUp(event) {
    if (!activePointer || event.pointerId !== activePointer.id) return;
    var button = activePointer.button;
    activePointer = null;
    if (view !== "play" || !level || running) return;
    applyCell(canvasCell(event), button);
  }

  function runExperiment() {
    if (view !== "play" || running || !level || !modal.hidden) return;
    var pieces = level.pieces.concat(placed);
    sim = Sim.createState(pieces, { maxT: level.maxT || 11 });
    running = true;
    effects = [];
    selection = null;
    buildTools();
    updateActions();
    setStatus("Running. " + goalLine(level));
  }

  function resetRun() {
    if (view !== "play") return;
    running = false;
    sim = null;
    effects = [];
    buildTools();
    updateActions();
    setStatus(goalLine(level));
  }

  function showHint() {
    if (!level) return;
    setStatus(level.hint);
  }

  function onWin() {
    running = false;
    setStatus("Funded.");
    updateActions();
    buildTools();
    var already = !!save.clears[level.id];
    if (!already) {
      save.clears[level.id] = 1;
      save.money += level.grant;
      var unlocks = false;
      for (var i = 0; i < GEAR.length; i++) if (GEAR[i].need === level.id) unlocks = true;
      if (unlocks) save.newGear = level.id;
      else if (save.newGear && save.newGear < level.id) save.newGear = null;
      store();
    }
    paintHud();
    var gear = null;
    for (var g = 0; g < GEAR.length; g++) if (GEAR[g].need === level.id) gear = GEAR[g];
    document.getElementById("modal-title").textContent = already ? "Still funded" : "Funded";
    var text = already
      ? "The committee already paid for this one. They do not pay twice, which feels personal."
      : "They wired $" + level.grant + " and one awkward compliment.";
    if (!already && gear) text += " New in the lab: " + gear.name + ". " + gear.line;
    if (!already && level.id === LEVELS.length) {
      text += " That was the last folder in the pile. The lab stays open if you want to show off.";
    }
    document.getElementById("modal-copy").textContent = text;
    modal.hidden = false;
    document.getElementById("modal-lab").focus();
  }

  function onFail() {
    running = false;
    updateActions();
    buildTools();
    var report = Sim.scoreReport(level, sim.scores);
    setStatus("Not yet. " + (report || "The particle missed.") + " The grant remains unconvinced.");
  }

  function consumeEvents() {
    if (!sim) return;
    for (var i = 0; i < sim.events.length; i++) {
      var ev = sim.events[i];
      if (ev.type === "collapse") effects.push({ kind: "ring", x: ev.x, y: ev.y, age: 0, color: "#ff5d7a" });
      else if (ev.type === "split") effects.push({ kind: "ring", x: ev.x, y: ev.y, age: 0, color: "#ff6ad5" });
      else if (ev.type === "score") effects.push({ kind: "ring", x: ev.x, y: ev.y, age: 0, color: "#5dffb0" });
    }
  }

  function stepPlay(dt) {
    for (var i = effects.length - 1; i >= 0; i--) {
      effects[i].age += dt;
      if (effects[i].age > 0.7) effects.splice(i, 1);
    }
    if (!running || !sim) return;
    var scale = fastOn && save.upgrades.fast ? 2 : 1;
    var acc = (stepPlay.acc || 0) + dt * scale;
    var guard = 0;
    while (acc >= Sim.DT && guard < 6) {
      Sim.step(sim, Sim.DT);
      consumeEvents();
      acc -= Sim.DT;
      guard++;
      if (Sim.goalsMet(level, sim.scores)) {
        stepPlay.acc = 0;
        onWin();
        return;
      }
      if (sim.done) {
        stepPlay.acc = 0;
        onFail();
        return;
      }
    }
    stepPlay.acc = acc;
    if (save.upgrades.notes) setStatus(Sim.scoreReport(level, sim.scores) || "Running.");
  }

  function fit() {
    if (!boardWrap) return;
    var rect = boardWrap.getBoundingClientRect();
    var aspect = COLS / ROWS;
    var w = rect.width;
    var h = rect.height;
    if (w < 8 || h < 8) return;
    if (h > w / aspect) h = w / aspect;
    else w = h * aspect;
    cssW = Math.max(160, Math.floor(w));
    cssH = Math.max(100, Math.floor(h));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    cell = cssW / COLS;
    if (view === "play") draw();
  }

  function px(v) { return v * cell; }

  function roundRect(x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawLabel(text, x, y, color, size) {
    ctx.fillStyle = color || "rgba(210, 224, 245, 0.8)";
    ctx.font = (size || Math.max(11, Math.min(14, cell * 0.26))) + "px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  }

  function foilCovers(wall) {
    if (!wall.mount) return false;
    for (var i = 0; i < placed.length; i++) {
      if (placed[i].type === "foil" && placed[i].x === wall.x && placed[i].y === wall.y) return true;
    }
    return false;
  }

  function drawBoard() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = "#080b12";
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.strokeStyle = "rgba(140, 170, 220, 0.07)";
    ctx.lineWidth = 1;
    var gx, gy;
    for (gx = 1; gx < COLS; gx++) {
      ctx.beginPath();
      ctx.moveTo(px(gx) + 0.5, 0);
      ctx.lineTo(px(gx) + 0.5, cssH);
      ctx.stroke();
    }
    for (gy = 1; gy < ROWS; gy++) {
      ctx.beginPath();
      ctx.moveTo(0, px(gy) + 0.5);
      ctx.lineTo(cssW, px(gy) + 0.5);
      ctx.stroke();
    }

    if (level.notes) {
      ctx.font = Math.max(11, Math.min(13, cell * 0.24)) + "px system-ui, sans-serif";
      for (var n = 0; n < level.notes.length; n++) {
        drawLabel(level.notes[n].text, px(level.notes[n].x), px(level.notes[n].y), "rgba(180, 198, 230, 0.55)", Math.max(11, cell * 0.22));
      }
    }

    var pieces = level.pieces.concat(placed);
    for (var i = 0; i < pieces.length; i++) drawPiece(pieces[i], pieces[i] === selection);

    if (!running && hover && tool && hover.cx >= 0 && hover.cy >= 0 && hover.cx < COLS && hover.cy < ROWS) {
      var spot = tool === "magnet" ? magnetAnchor(hover.cx, hover.cy) : { x: hover.cx, y: hover.cy };
      var ok = Sim.canPlace(level, placed, tool, spot.x, spot.y);
      var size = tool === "magnet" ? (level.magnetSize || 3) : 1;
      ctx.strokeStyle = ok ? "rgba(126, 240, 255, 0.8)" : "rgba(255, 93, 122, 0.8)";
      ctx.lineWidth = 2;
      ctx.strokeRect(px(spot.x) + 3, px(spot.y) + 3, px(size) - 6, px(size) - 6);
    }

    if (sim) drawParticles();
    drawEffects();

    if (running || (sim && sim.t > 0)) {
      var frac = Math.max(0, Math.min(1, sim.t / (sim.maxT || 11)));
      ctx.fillStyle = "rgba(126, 240, 255, 0.85)";
      ctx.fillRect(0, 0, cssW * frac, 3);
    }
  }

  function drawPiece(p, selected) {
    if (p.type === "wall") {
      if (foilCovers(p)) return;
      var x = px(p.x), y = px(p.y), w = px(p.w || 1), h = px(p.h || 1);
      ctx.fillStyle = p.mount ? "rgba(255, 200, 87, 0.05)" : "#121826";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = p.mount ? "rgba(255, 200, 87, 0.85)" : "rgba(160, 186, 220, 0.28)";
      ctx.lineWidth = p.mount ? 1.5 : 1;
      if (p.mount) ctx.setLineDash([4, 4]);
      ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      ctx.setLineDash([]);
      if (p.mount && (p.w || 1) === 1) drawLabel("foil?", x + w / 2, y + h / 2, "rgba(255, 200, 87, 0.8)", Math.max(10, cell * 0.2));
      return;
    }
    if (p.type === "absorber") {
      var ax = px(p.x), ay = px(p.y), aw = px(p.w || 1), ah = px(p.h || 1);
      ctx.fillStyle = "#241018";
      ctx.fillRect(ax, ay, aw, ah);
      ctx.save();
      ctx.beginPath();
      ctx.rect(ax, ay, aw, ah);
      ctx.clip();
      ctx.strokeStyle = "rgba(255, 93, 122, 0.35)";
      ctx.lineWidth = 1;
      var step = 7;
      for (var s = -ah; s < aw; s += step) {
        ctx.beginPath();
        ctx.moveTo(ax + s, ay);
        ctx.lineTo(ax + s + ah, ay + ah);
        ctx.stroke();
      }
      ctx.restore();
      if (aw > 20) drawLabel("bin", ax + aw / 2, ay + ah / 2, "rgba(255, 160, 176, 0.75)", Math.max(10, cell * 0.2));
      return;
    }
    if (p.type === "socket") {
      ctx.strokeStyle = "rgba(195, 176, 255, 0.7)";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px(p.x) + 4, px(p.y) + 4, px(p.w || 3) - 8, px(p.h || 3) - 8);
      ctx.setLineDash([]);
      return;
    }
    if (p.type === "sg") {
      ctx.fillStyle = "rgba(126, 240, 255, 0.06)";
      ctx.fillRect(px(p.x), px(p.y), px(p.w || 1), px(p.h || 1));
      ctx.strokeStyle = "rgba(126, 240, 255, 0.35)";
      ctx.strokeRect(px(p.x) + 2, px(p.y) + 2, px(p.w || 1) - 4, px(p.h || 1) - 4);
      drawLabel("spin", px(p.x + (p.w || 1) / 2), px(p.y) + 11, "rgba(180, 236, 255, 0.75)", Math.max(10, cell * 0.18));
      return;
    }
    if (p.type === "block" || p.type === "pair" || p.type === "label") {
      if (p.type === "pair") drawPair(p);
      return;
    }
    if (p.type === "emitter") {
      drawSource(p.x + 0.5, p.y + 0.5, p.rot || 0, "#ffe08a");
      return;
    }
    if (p.type === "mirror" || p.type === "splitter") {
      var seg = Sim.pieceSegment(p);
      ctx.strokeStyle = p.type === "splitter" ? "rgba(255, 106, 213, 0.35)" : "rgba(190, 244, 255, 0.35)";
      ctx.lineWidth = Math.max(5, cell * 0.14);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px(seg.x1), px(seg.y1));
      ctx.lineTo(px(seg.x2), px(seg.y2));
      ctx.stroke();
      ctx.strokeStyle = p.type === "splitter" ? "#ff8adf" : "#e9fbff";
      ctx.lineWidth = Math.max(2, cell * 0.055);
      ctx.stroke();
      if (selected) strokeCell(p.x, p.y, p.type === "splitter" ? "#ff6ad5" : "#7ef0ff");
      return;
    }
    if (p.type === "foil") {
      var vertical = (p.rot || 0) % 180 === 0;
      ctx.fillStyle = "rgba(255, 200, 87, 0.9)";
      if (vertical) ctx.fillRect(px(p.x + 0.4), px(p.y + 0.08), Math.max(3, px(0.2)), px(0.84));
      else ctx.fillRect(px(p.x + 0.08), px(p.y + 0.4), px(0.84), Math.max(3, px(0.2)));
      if (selected) strokeCell(p.x, p.y, "#ffc857");
      return;
    }
    if (p.type === "magnet") {
      var mx = px(p.x), my = px(p.y), mw = px(p.w || 3), mh = px(p.h || 3);
      ctx.fillStyle = "rgba(150, 120, 255, 0.13)";
      roundRect(mx + 2, my + 2, mw - 4, mh - 4, 12);
      ctx.fill();
      ctx.strokeStyle = selected ? "#efe7ff" : "#c3b0ff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      var up = (p.B == null ? 1 : p.B) * (p.sign == null ? 1 : p.sign) > 0;
      ctx.beginPath();
      ctx.arc(mx + mw / 2, my + mh / 2, Math.min(mw, mh) * 0.18, up ? 0.4 : 2.2, up ? 2.3 : 4.2);
      ctx.stroke();
      drawLabel(up ? "curl up" : "curl down", mx + mw / 2, my + 16, "#ddd4ff", Math.max(11, cell * 0.22));
      return;
    }
    if (p.type === "slit") {
      strokeCell(p.x, p.y, "#7ef0ff");
      drawLabel(p.mode === "narrow" ? "narrow" : "wide", px(p.x + 0.5), px(p.y + 0.5), "#d8f7ff", Math.max(10, cell * 0.2));
      return;
    }
    if (p.type === "observer") {
      var ox = px(p.cx != null ? p.cx : p.x + 0.5);
      var oy = px(p.cy != null ? p.cy : p.y + 0.5);
      var orad = px(p.r || 0.5);
      ctx.strokeStyle = selected ? "#ffd0d8" : "#ff5d7a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox, oy, orad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ox - orad, oy);
      ctx.lineTo(ox + orad, oy);
      ctx.moveTo(ox, oy - orad);
      ctx.lineTo(ox, oy + orad);
      ctx.stroke();
      drawLabel("look", ox, oy - orad - 8, "#ff8da0", 11);
      if (selected) strokeCell(p.x, p.y, "#ff5d7a");
      return;
    }
    if (p.type === "detector") {
      var dx = px(p.cx != null ? p.cx : p.x + (p.w || 1) / 2);
      var dy = px(p.cy != null ? p.cy : p.y + (p.h || 1) / 2);
      var dr = px(p.r || 0.68);
      var score = sim && p.id ? (sim.scores[p.id] || 0) : 0;
      var met = typeof p.min === "number" && score + 1e-6 >= p.min;
      ctx.strokeStyle = met ? "#5dffb0" : (p.min == null ? "rgba(180, 198, 220, 0.45)" : "rgba(93, 255, 176, 0.45)");
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.stroke();
      if (typeof p.min === "number" && p.min > 0) {
        var frac = Math.max(0, Math.min(1, score / p.min));
        ctx.strokeStyle = met ? "#b8ffd9" : "#5dffb0";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(dx, dy, dr - 4, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.stroke();
      }
      drawLabel(p.label || "sensor", dx, dy - dr - 9, met ? "#b8ffd9" : "#c9ffe4", Math.max(10, Math.min(13, cell * 0.22)));
      if (sim && save.upgrades.notes && p.id) {
        drawLabel(Math.round(score * 100) + "%", dx, dy, "#f4fff9", Math.max(11, cell * 0.24));
      }
    }
  }

  function strokeCell(x, y, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(px(x) + 3, px(y) + 3, cell - 6, cell - 6);
  }

  function drawSource(x, y, rot, color) {
    var ang = (rot || 0) * Math.PI / 180;
    var cx = px(x);
    var cy = px(y);
    var len = cell * 0.34;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(len, 0);
    ctx.lineTo(-len * 0.7, len * 0.55);
    ctx.lineTo(-len * 0.7, -len * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(255, 224, 138, 0.2)";
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPair(p) {
    drawSource(p.ax + 0.5, p.ay + 0.5, p.arot || 0, "#9af7ff");
    drawSource(p.bx + 0.5, p.by + 0.5, p.brot || 0, "#ffb4ea");
    drawLabel("linked", px(p.ax + 0.5), px(p.ay + 0.5) + cell * 0.42, "rgba(154, 247, 255, 0.75)", 11);
    drawLabel("linked", px(p.bx + 0.5), px(p.by + 0.5) + cell * 0.42, "rgba(255, 180, 234, 0.75)", 11);
  }

  function bodyColor(body) {
    if (body.spin > 0) return "#9af7ff";
    if (body.spin < 0) return "#ffb020";
    return "#bffbff";
  }

  function strokeTrail(trail, color, width, alpha) {
    if (trail.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(px(trail[0].x), px(trail[0].y));
    for (var t = 1; t < trail.length; t++) ctx.lineTo(px(trail[t].x), px(trail[t].y));
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  function drawParticles() {
    var cap = reduceMotion ? 24 : 400;
    for (var s = 0; s < sim.scenarios.length; s++) {
      var sc = sim.scenarios[s];
      var alpha = Math.max(0.35, Math.min(1, 0.45 + sc.w));
      for (var b = 0; b < sc.bodies.length; b++) {
        var body = sc.bodies[b];
        var color = bodyColor(body);
        var trail = body.trail;
        var start = Math.max(0, trail.length - cap);
        var shown = trail.slice(start);
        if (!shown.length || shown[shown.length - 1].x !== body.x || shown[shown.length - 1].y !== body.y) {
          shown.push({ x: body.x, y: body.y });
        }
        strokeTrail(shown, color, Math.max(7, cell * 0.2), alpha * 0.28);
        strokeTrail(shown, color, Math.max(2.2, cell * 0.065), alpha);
        ctx.globalAlpha = alpha * 0.28;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px(body.x), px(body.y), Math.max(8, cell * 0.26), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(px(body.x), px(body.y), Math.max(3.5, cell * 0.09), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawEffects() {
    for (var i = 0; i < effects.length; i++) {
      var fx = effects[i];
      var k = fx.age / 0.7;
      ctx.strokeStyle = fx.color;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px(fx.x), px(fx.y), cell * (0.2 + k * 0.8), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function draw() {
    if (view !== "play" || !level) return;
    drawBoard();
  }

  btnRun.addEventListener("click", runExperiment);
  btnReset.addEventListener("click", resetRun);
  btnRotate.addEventListener("click", rotateSelection);
  btnRemove.addEventListener("click", removeSelection);
  btnClear.addEventListener("click", clearPlaced);
  btnHint.addEventListener("click", showHint);
  btnLab.addEventListener("click", showLab);
  btnFast.addEventListener("click", function () {
    fastOn = !fastOn;
    updateActions();
  });
  document.getElementById("modal-lab").addEventListener("click", showLab);

  canvas.addEventListener("pointerdown", onPointerDown, { passive: false });
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", function () { activePointer = null; });
  canvas.addEventListener("pointerleave", function () { if (!activePointer) hover = null; });
  canvas.addEventListener("contextmenu", function (event) { event.preventDefault(); });

  window.addEventListener("keydown", function (event) {
    if (view !== "play") return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    var tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (event.key === " " || event.key === "Enter") {
      if (tag === "BUTTON") return;
      event.preventDefault();
      runExperiment();
    } else if (event.key === "Escape") {
      if (!modal.hidden) return;
      resetRun();
    } else if (event.key === "r" || event.key === "R" || event.key === "f" || event.key === "F") {
      rotateSelection();
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      removeSelection();
    } else if (event.key === "h" || event.key === "H") {
      showHint();
    }
  });

  window.addEventListener("resize", fit);

  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (view === "play") {
      stepPlay(dt);
      draw();
    }
    requestAnimationFrame(loop);
  }

  if (!Sim || !LEVELS) {
    setStatus("The lab files did not load.");
  } else {
    showTitle();
    requestAnimationFrame(loop);
  }
})();
