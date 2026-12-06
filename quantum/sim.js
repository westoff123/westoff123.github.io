/* Quantum lab simulation.
   Board is COLS x ROWS cells. +x is right, +y is down.
   A "scenario" is one possible story of the experiment, with a weight.
   Splits (mirrors that share, thin foil, slits) replace one story with several.
   An observer keeps the story that reached it and throws the sibling stories out.
   Entangled particles live in the same stories, so looking at one commits the other.
*/
(function (root) {
  "use strict";

  var COLS = 16;
  var ROWS = 10;
  var RAD = 0.055;
  var DT = 1 / 120;
  var seq = 1;

  function uid() { return seq++; }

  function resetSeq() { seq = 1; }

  function dirFromRot(rot) {
    var r = ((rot || 0) * Math.PI) / 180;
    return { x: Math.cos(r), y: Math.sin(r) };
  }

  function hypot(x, y) { return Math.sqrt(x * x + y * y); }

  function rotateV(vx, vy, phi) {
    var c = Math.cos(phi);
    var s = Math.sin(phi);
    return { x: vx * c - vy * s, y: vx * s + vy * c };
  }

  function makeBody(x, y, rot, speed, q, spin) {
    var d = dirFromRot(rot);
    var sp = speed || 5;
    return {
      x: x, y: y,
      vx: d.x * sp, vy: d.y * sp,
      q: q || 0,
      spin: spin || 0,
      alive: true,
      bounces: 0,
      generation: 0,
      gated: {},
      kicked: {},
      trail: [{ x: x, y: y }]
    };
  }

  function copyBody(b, generationBump) {
    return {
      x: b.x, y: b.y, vx: b.vx, vy: b.vy,
      q: b.q, spin: b.spin, alive: b.alive,
      bounces: b.bounces,
      generation: b.generation + (generationBump || 0),
      gated: Object.assign({}, b.gated),
      kicked: Object.assign({}, b.kicked),
      trail: [{ x: b.x, y: b.y }]
    };
  }

  function makeScenario(group, w, bodies) {
    return {
      id: uid(),
      group: group,
      w: w,
      alive: true,
      measured: false,
      scored: {},
      bodies: bodies
    };
  }

  function cloneScenario(sc, w, bumpGen) {
    return {
      id: uid(),
      group: sc.group,
      w: w,
      alive: true,
      measured: sc.measured,
      scored: Object.assign({}, sc.scored),
      bodies: sc.bodies.map(function (b) { return copyBody(b, bumpGen ? 1 : 0); })
    };
  }

  function overlapsCell(piece, cx, cy) {
    var w = piece.w || 1;
    var h = piece.h || 1;
    return cx >= piece.x && cx < piece.x + w && cy >= piece.y && cy < piece.y + h;
  }

  function buildWorld(pieces) {
    var foils = [];
    var i;
    for (i = 0; i < pieces.length; i++) {
      if (pieces[i].type === "foil") foils.push(pieces[i]);
    }
    function mountCovered(wall) {
      if (!wall.mount) return false;
      for (var k = 0; k < foils.length; k++) {
        if (foils[k].x === wall.x && foils[k].y === wall.y) return true;
      }
      return false;
    }

    var blockers = [];
    var fields = [];
    var triggers = [];

    for (i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (p.type === "wall" || p.type === "absorber") {
        if (p.type === "wall" && mountCovered(p)) continue;
        blockers.push({
          id: p.id || ("b" + i),
          kind: "box",
          behavior: p.type === "absorber" ? "absorber" : "wall",
          x: p.x, y: p.y, w: p.w || 1, h: p.h || 1,
          piece: p
        });
      } else if (p.type === "foil") {
        var vertical = (p.rot || 0) % 180 === 0;
        var box = vertical
          ? { x: p.x + 0.38, y: p.y, w: 0.24, h: 1 }
          : { x: p.x, y: p.y + 0.38, w: 1, h: 0.24 };
        blockers.push({
          id: p.id || ("f" + i),
          kind: "box",
          behavior: "foil",
          p: p.p == null ? 0.5 : p.p,
          x: box.x, y: box.y, w: box.w, h: box.h,
          piece: p
        });
      } else if (p.type === "mirror" || p.type === "splitter") {
        var seg = pieceSegment(p);
        blockers.push({
          id: p.id || ("s" + i),
          kind: "seg",
          behavior: p.type === "splitter" ? "splitter" : "mirror",
          x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2,
          nx: seg.nx, ny: seg.ny,
          piece: p
        });
      } else if (p.type === "magnet") {
        fields.push({
          id: p.id || ("m" + i),
          x: p.x, y: p.y, w: p.w || 3, h: p.h || 3,
          B: (p.B == null ? 3.4 : p.B) * (p.sign == null ? 1 : p.sign),
          piece: p
        });
      } else if (p.type === "sg") {
        triggers.push({
          id: p.id || ("sg" + i),
          behavior: "sg",
          x: p.x, y: p.y, w: p.w || 1, h: p.h || 1,
          kick: p.kick == null ? 5 : p.kick,
          piece: p
        });
      } else if (p.type === "slit") {
        triggers.push({
          id: p.id || ("slit" + i),
          behavior: "slit",
          x: p.x, y: p.y, w: p.w || 1, h: p.h || 1,
          spread: p.mode === "narrow"
            ? (p.narrowSpread == null ? 0.52 : p.narrowSpread)
            : (p.wideSpread == null ? 0.12 : p.wideSpread),
          piece: p
        });
      } else if (p.type === "observer") {
        triggers.push({
          id: p.id || ("o" + i),
          behavior: "observer",
          x: (p.cx != null ? p.cx : p.x + 0.5),
          y: (p.cy != null ? p.cy : p.y + 0.5),
          r: p.r || 0.5,
          piece: p
        });
      } else if (p.type === "detector") {
        triggers.push({
          id: p.id || ("d" + i),
          behavior: "detector",
          detId: p.id,
          x: (p.cx != null ? p.cx : p.x + (p.w || 1) / 2),
          y: (p.cy != null ? p.cy : p.y + (p.h || 1) / 2),
          r: p.r || 0.62,
          piece: p
        });
      }
    }
    return { blockers: blockers, fields: fields, triggers: triggers };
  }

  function spawn(pieces) {
    var scenarios = [];
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (p.type === "emitter") {
        var group = uid();
        var body = makeBody(p.x + 0.5, p.y + 0.5, p.rot || 0, p.speed || 5, p.q || 0, p.spin || 0);
        scenarios.push(makeScenario(group, p.weight == null ? 1 : p.weight, [body]));
      } else if (p.type === "pair") {
        var g = uid();
        var speed = p.speed || 5;
        var A = makeBody(p.ax + 0.5, p.ay + 0.5, p.arot || 0, speed, p.q || 0, 1);
        var B = makeBody(p.bx + 0.5, p.by + 0.5, p.brot || 0, speed, p.q || 0, -1);
        var A2 = makeBody(p.ax + 0.5, p.ay + 0.5, p.arot || 0, speed, p.q || 0, -1);
        var B2 = makeBody(p.bx + 0.5, p.by + 0.5, p.brot || 0, speed, p.q || 0, 1);
        scenarios.push(makeScenario(g, 0.5, [A, B]));
        scenarios.push(makeScenario(g, 0.5, [A2, B2]));
      }
    }
    return scenarios;
  }

  function pointInBox(x, y, b, pad) {
    pad = pad || 0;
    return x >= b.x - pad && y >= b.y - pad && x <= b.x + b.w + pad && y <= b.y + b.h + pad;
  }

  function sweepBox(px, py, dx, dy, box) {
    var x1 = box.x - RAD;
    var y1 = box.y - RAD;
    var x2 = box.x + box.w + RAD;
    var y2 = box.y + box.h + RAD;
    var tNear = 0;
    var tFar = 1;
    var nx = 0;
    var ny = 0;
    var has = false;

    function axis(p, d, min, max, axisId) {
      if (Math.abs(d) < 1e-12) {
        return p >= min && p <= max;
      }
      var t1 = (min - p) / d;
      var t2 = (max - p) / d;
      var nEnter = -1;
      if (t1 > t2) {
        var tmp = t1;
        t1 = t2;
        t2 = tmp;
        nEnter = 1;
      }
      if (t1 > tNear) {
        tNear = t1;
        nx = axisId === 0 ? nEnter : 0;
        ny = axisId === 1 ? nEnter : 0;
        has = true;
      }
      if (t2 < tFar) tFar = t2;
      return tNear <= tFar;
    }

    if (!axis(px, dx, x1, x2, 0)) return null;
    if (!axis(py, dy, y1, y2, 1)) return null;
    /* 1e-3 forgives a float step that lands a hair past the face. */
    if (!has || tNear <= 1e-4 || tNear > 1.001) return null;
    if (tNear > 1) tNear = 1;
    return { t: tNear, nx: nx, ny: ny };
  }

  function sweepSeg(px, py, dx, dy, s) {
    var vx = s.x2 - s.x1;
    var vy = s.y2 - s.y1;
    var den = dx * vy - dy * vx;
    if (Math.abs(den) < 1e-10) return null;
    var wx = s.x1 - px;
    var wy = s.y1 - py;
    var t = (wx * vy - wy * vx) / den;
    var u = (wx * dy - wy * dx) / den;
    /* Allow a tiny overshoot. Accumulated timesteps can put the crossing at t = 1 + 1e-12. */
    if (t <= 1e-4 || t > 1.001 || u < -0.02 || u > 1.02) return null;
    if (t > 1) t = 1;
    var nx = s.nx;
    var ny = s.ny;
    var dot = dx * nx + dy * ny;
    if (dot > 0) { nx = -nx; ny = -ny; }
    return { t: t, nx: nx, ny: ny };
  }

  function earliestHit(body, world, timeLeft) {
    var dx = body.vx * timeLeft;
    var dy = body.vy * timeLeft;
    var best = null;
    var list = world.blockers;
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (body.skip === b.id) continue;
      var hit = b.kind === "seg"
        ? sweepSeg(body.x, body.y, dx, dy, b)
        : sweepBox(body.x, body.y, dx, dy, b);
      if (!hit) continue;
      if (!best || hit.t < best.t) {
        best = {
          t: hit.t * timeLeft,
          frac: hit.t,
          nx: hit.nx,
          ny: hit.ny,
          behavior: b.behavior,
          id: b.id,
          p: b.p,
          box: b
        };
      }
    }
    return best;
  }

  function reflect(body, nx, ny) {
    var dot = body.vx * nx + body.vy * ny;
    if (dot > 0) { nx = -nx; ny = -ny; dot = -dot; }
    body.vx -= 2 * dot * nx;
    body.vy -= 2 * dot * ny;
    body.x += nx * 0.035;
    body.y += ny * 0.035;
    body.bounces++;
    pushTrail(body, true);
  }

  function bodyIndex(sc, body) {
    for (var i = 0; i < sc.bodies.length; i++) if (sc.bodies[i] === body) return i;
    return 0;
  }

  function splitReplace(state, sc, body, spawned, variants) {
    /* variants: [{wMul, apply(copyBody)}] weights are fractions of sc.w */
    if (body.generation >= 8) {
      reflect(body, variants.nx || 0, variants.ny || -1);
      return;
    }
    var idx = bodyIndex(sc, body);
    var any = false;
    for (var i = 0; i < variants.length; i++) {
      var mul = variants[i].wMul;
      if (mul <= 0.012) continue;
      var child = cloneScenario(sc, sc.w * mul, true);
      variants[i].apply(child.bodies[idx]);
      spawned.push(child);
      any = true;
    }
    if (any) {
      sc.alive = false;
      state.events.push({ type: "split", x: body.x, y: body.y });
    }
  }

  function transmitPast(body, hit) {
    var box = hit.box;
    var depth = (Math.abs(hit.nx) > 0.5 ? box.w : box.h) + RAD + 0.08;
    body.x -= hit.nx * depth;
    body.y -= hit.ny * depth;
  }

  function pushTrail(body, force) {
    var trail = body.trail;
    var last = trail[trail.length - 1];
    if (force || !last || hypot(body.x - last.x, body.y - last.y) > 0.1) {
      trail.push({ x: body.x, y: body.y });
      if (trail.length > 400) trail.shift();
    }
  }

  function moveBody(state, sc, body, dt, spawned) {
    var fields = state.world.fields;
    var f;
    for (f = 0; f < fields.length; f++) {
      var field = fields[f];
      if (!body.q) continue;
      if (body.x >= field.x && body.x <= field.x + field.w && body.y >= field.y && body.y <= field.y + field.h) {
        var phi = -body.q * field.B * dt;
        var rv = rotateV(body.vx, body.vy, phi);
        body.vx = rv.x;
        body.vy = rv.y;
      }
    }

    var left = dt;
    for (var iter = 0; iter < 5 && left > 1e-5 && body.alive && sc.alive; iter++) {
      var hit = earliestHit(body, state.world, left);
      if (!hit) {
        body.x += body.vx * left;
        body.y += body.vy * left;
        left = 0;
        break;
      }
      /* hit.t is seconds until contact. Stop a hair early so we don't stick. */
      var moveT = Math.max(0, hit.t - 1e-4);
      body.x += body.vx * moveT;
      body.y += body.vy * moveT;
      left -= hit.t;
      if (left < 0) left = 0;
      body.skip = hit.id;

      if (hit.behavior === "absorber") {
        body.alive = false;
        break;
      }
      if (hit.behavior === "wall" || hit.behavior === "mirror") {
        reflect(body, hit.nx, hit.ny);
        if (body.bounces > 24) { body.alive = false; break; }
        continue;
      }
      if (hit.behavior === "foil") {
        var pTune = hit.p == null ? 0.5 : hit.p;
        splitReplace(state, sc, body, spawned, [
          {
            wMul: 1 - pTune,
            apply: function (b) { reflect(b, hit.nx, hit.ny); }
          },
          {
            wMul: pTune,
            apply: function (b) { transmitPast(b, hit); }
          }
        ]);
        return;
      }
      if (hit.behavior === "splitter") {
        var sp = hypot(body.vx, body.vy) || 1;
        var tx = (body.vx / sp) * 0.07;
        var ty = (body.vy / sp) * 0.07;
        splitReplace(state, sc, body, spawned, [
          {
            wMul: 0.5,
            apply: function (b) { reflect(b, hit.nx, hit.ny); }
          },
          {
            wMul: 0.5,
            apply: function (b) { b.x += tx; b.y += ty; }
          }
        ]);
        return;
      }
    }

    if (!(body.x >= -1.2 && body.x <= COLS + 1.2 && body.y >= -1.2 && body.y <= ROWS + 1.2)) {
      body.alive = false;
    }
    if (body.alive) pushTrail(body);
    body.skip = null;
  }

  function applySlitAndSg(state, sc, spawned) {
    var triggers = state.world.triggers;
    var next = [];
    for (var bi = 0; bi < sc.bodies.length; bi++) {
      var body = sc.bodies[bi];
      if (!body.alive || !sc.alive) continue;
      for (var ti = 0; ti < triggers.length; ti++) {
        var tr = triggers[ti];
        if (tr.behavior !== "sg" && tr.behavior !== "slit") continue;
        if (!pointInBox(body.x, body.y, tr, 0)) continue;
        if (tr.behavior === "sg") {
          if (body.kicked[tr.id]) continue;
          body.kicked[tr.id] = true;
          if (body.spin) body.vy += -body.spin * tr.kick;
          state.events.push({ type: "kick", x: body.x, y: body.y });
        } else if (tr.behavior === "slit") {
          if (body.gated[tr.id]) continue;
          if (body.generation >= 8) {
            body.gated[tr.id] = true;
            continue;
          }
          var spread = tr.spread;
          var idx = bi;
          var angles = [
            { a: 0, w: 0.5 },
            { a: spread, w: 0.25 },
            { a: -spread, w: 0.25 }
          ];
          var made = false;
          for (var k = 0; k < angles.length; k++) {
            if (angles[k].w <= 0) continue;
            var child = cloneScenario(sc, sc.w * angles[k].w, true);
            var cb = child.bodies[idx];
            var rv = rotateV(cb.vx, cb.vy, angles[k].a);
            cb.vx = rv.x;
            cb.vy = rv.y;
            cb.gated[tr.id] = true;
            spawned.push(child);
            made = true;
          }
          if (made) {
            sc.alive = false;
            state.events.push({ type: "split", x: body.x, y: body.y });
            return;
          }
        }
      }
    }
    return next;
  }

  function collapseTo(state, sc, x, y) {
    if (!sc.alive || sc.measured) return;
    var sum = 0;
    var group = [];
    for (var i = 0; i < state.scenarios.length; i++) {
      var s = state.scenarios[i];
      if (s.alive && s.group === sc.group) {
        group.push(s);
        sum += s.w;
      }
    }
    for (var j = 0; j < group.length; j++) {
      if (group[j] !== sc) group[j].alive = false;
    }
    sc.w = sum;
    sc.measured = true;
    state.events.push({ type: "collapse", x: x, y: y });
  }

  function passObservers(state) {
    var triggers = state.world.triggers;
    /* If two stories still overlap the same look, the rumors haven't separated.
       That look does nothing. Once only one story reaches it, that story stays. */
    var byGroup = {};
    for (var si = 0; si < state.scenarios.length; si++) {
      var sc = state.scenarios[si];
      if (!sc.alive || sc.measured) continue;
      for (var bi = 0; bi < sc.bodies.length; bi++) {
        var body = sc.bodies[bi];
        if (!body.alive) continue;
        for (var ti = 0; ti < triggers.length; ti++) {
          var tr = triggers[ti];
          if (tr.behavior !== "observer") continue;
          var dx = body.x - tr.x;
          var dy = body.y - tr.y;
          if (dx * dx + dy * dy > tr.r * tr.r) continue;
          if (!byGroup[sc.group]) byGroup[sc.group] = { ids: {}, sample: sc, x: body.x, y: body.y };
          byGroup[sc.group].ids[sc.id] = sc;
        }
      }
    }
    for (var g in byGroup) {
      if (!Object.prototype.hasOwnProperty.call(byGroup, g)) continue;
      var pack = byGroup[g];
      var chosen = null;
      var count = 0;
      for (var id in pack.ids) {
        if (!Object.prototype.hasOwnProperty.call(pack.ids, id)) continue;
        chosen = pack.ids[id];
        count++;
      }
      if (count === 1 && chosen && chosen.alive && !chosen.measured) {
        collapseTo(state, chosen, pack.x, pack.y);
      }
    }
  }

  function passDetectors(state) {
    var triggers = state.world.triggers;
    for (var si = 0; si < state.scenarios.length; si++) {
      var sc = state.scenarios[si];
      if (!sc.alive) continue;
      for (var bi = 0; bi < sc.bodies.length; bi++) {
        var body = sc.bodies[bi];
        if (!body.alive) continue;
        for (var ti = 0; ti < triggers.length; ti++) {
          var tr = triggers[ti];
          if (tr.behavior !== "detector") continue;
          if (sc.scored[tr.detId]) continue;
          var dx = body.x - tr.x;
          var dy = body.y - tr.y;
          if (dx * dx + dy * dy <= tr.r * tr.r) {
            sc.scored[tr.detId] = true;
            state.scores[tr.detId] = (state.scores[tr.detId] || 0) + sc.w;
            state.events.push({ type: "score", id: tr.detId, x: tr.x, y: tr.y, w: sc.w });
          }
        }
      }
    }
  }

  function cleanup(state) {
    var keep = [];
    for (var i = 0; i < state.scenarios.length; i++) {
      var sc = state.scenarios[i];
      if (!sc.alive) continue;
      var bodies = [];
      for (var b = 0; b < sc.bodies.length; b++) if (sc.bodies[b].alive) bodies.push(sc.bodies[b]);
      sc.bodies = bodies;
      if (bodies.length) keep.push(sc);
    }
    state.scenarios = keep;
  }

  function living(state) {
    return state.scenarios.length > 0;
  }

  function createState(pieces, opts) {
    resetSeq();
    opts = opts || {};
    var world = buildWorld(pieces);
    return {
      t: 0,
      maxT: opts.maxT || 12,
      scenarios: spawn(pieces),
      world: world,
      scores: {},
      events: [],
      done: false,
      trace: opts.trace ? [] : null,
      traceAcc: 0
    };
  }

  function step(state, dt) {
    if (state.done) return;
    state.events.length = 0;
    var spawned = [];
    var list = state.scenarios.slice();
    for (var i = 0; i < list.length; i++) {
      var sc = list[i];
      if (!sc.alive) continue;
      for (var b = 0; b < sc.bodies.length; b++) {
        var body = sc.bodies[b];
        if (!body.alive || !sc.alive) continue;
        moveBody(state, sc, body, dt, spawned);
      }
      if (sc.alive) applySlitAndSg(state, sc, spawned);
    }
    if (spawned.length) {
      for (var s = 0; s < spawned.length; s++) state.scenarios.push(spawned[s]);
    }
    passObservers(state);
    passDetectors(state);
    cleanup(state);
    state.t += dt;
    if (state.trace) {
      state.traceAcc += dt;
      if (state.traceAcc >= 0.1) {
        state.traceAcc = 0;
        var sample = [];
        for (var si = 0; si < state.scenarios.length; si++) {
          var scn = state.scenarios[si];
          for (var bi = 0; bi < scn.bodies.length; bi++) {
            var bd = scn.bodies[bi];
            sample.push({
              x: Math.round(bd.x * 100) / 100,
              y: Math.round(bd.y * 100) / 100,
              w: Math.round(scn.w * 100) / 100,
              spin: bd.spin
            });
          }
        }
        state.trace.push({ t: Math.round(state.t * 100) / 100, bodies: sample });
      }
    }
    if (!living(state) || state.t >= state.maxT) state.done = true;
  }

  function goalsOf(level) {
    var goals = [];
    var pieces = level.pieces || [];
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (p.type === "detector" && typeof p.min === "number") {
        goals.push({ id: p.id, min: p.min, label: p.label || "Sensor" });
      }
    }
    return goals;
  }

  function goalsMet(level, scores) {
    var goals = goalsOf(level);
    for (var i = 0; i < goals.length; i++) {
      if ((scores[goals[i].id] || 0) + 1e-6 < goals[i].min) return false;
    }
    return goals.length > 0;
  }

  function simulate(level, playerPieces, opts) {
    opts = opts || {};
    var pieces = (level.pieces || []).concat(playerPieces || []);
    var state = createState(pieces, { trace: !!opts.trace, maxT: opts.maxT || level.maxT || 12 });
    var guard = 0;
    var limit = Math.ceil(state.maxT / DT) + 2;
    while (!state.done && guard < limit) {
      step(state, DT);
      guard++;
    }
    state.won = goalsMet(level, state.scores);
    return state;
  }

  function canPlace(level, placed, type, x, y) {
    var size = type === "magnet" ? (level.magnetSize || 3) : 1;
    var allowance = (level.tools && level.tools[type]) || 0;
    var used = 0;
    var i;
    for (i = 0; i < placed.length; i++) if (placed[i].type === type) used++;
    if (used >= allowance) return false;
    if (x !== (x | 0) || y !== (y | 0)) return false;
    if (type === "magnet") {
      var sockets = [];
      for (i = 0; i < level.pieces.length; i++) {
        if (level.pieces[i].type === "socket") sockets.push(level.pieces[i]);
      }
      if (sockets.length) {
        var aligned = false;
        for (i = 0; i < sockets.length; i++) {
          if (sockets[i].x === x && sockets[i].y === y) aligned = true;
        }
        if (!aligned) return false;
      }
    }
    for (var cy = y; cy < y + size; cy++) {
      for (var cx = x; cx < x + size; cx++) {
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return false;
        var all = level.pieces.concat(placed);
        for (i = 0; i < all.length; i++) {
          var piece = all[i];
          if (piece.type === "label" || piece.type === "socket" || piece.type === "pair") continue;
          if (!overlapsCell(piece, cx, cy)) continue;
          if (piece.mount && type === "foil" && size === 1 && piece.x === cx && piece.y === cy) continue;
          return false;
        }
      }
    }
    return true;
  }

  function scoreReport(level, scores) {
    var goals = goalsOf(level);
    var parts = [];
    for (var i = 0; i < goals.length; i++) {
      var g = goals[i];
      var pct = Math.round((scores[g.id] || 0) * 100);
      var need = Math.round(g.min * 100);
      parts.push(g.label + " " + pct + "% (needs " + need + "%)");
    }
    return parts.join(" · ");
  }

  root.QuantumSim = {
    COLS: COLS,
    ROWS: ROWS,
    DT: DT,
    createState: createState,
    step: step,
    goalsOf: goalsOf,
    goalsMet: goalsMet,
    simulate: simulate,
    buildWorld: buildWorld,
    overlapsCell: overlapsCell,
    canPlace: canPlace,
    scoreReport: scoreReport,
    pieceSegment: pieceSegment
  };

  function pieceSegment(piece) {
    var n = dirFromRot(piece.rot || 0);
    var tx = -n.y;
    var ty = n.x;
    var cx = piece.x + 0.5;
    var cy = piece.y + 0.5;
    var half = 0.64;
    return {
      x1: cx - tx * half,
      y1: cy - ty * half,
      x2: cx + tx * half,
      y2: cy + ty * half,
      nx: n.x,
      ny: n.y
    };
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
