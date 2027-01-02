const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Drive the lab's real frame loop with a fixed clock, no game assets or saves.
function sandbox(scheme) {
  let frame, now = 0;
  const noop = () => {};
  const drawing = new Proxy({ createRadialGradient: () => ({ addColorStop: noop }) },
    { get: (ctx, key) => ctx[key] ?? noop });
  function element() {
    const handlers = {};
    return {
      dataset: {}, style: {}, append: noop, replaceChildren: noop, setAttribute: noop,
      getContext: () => drawing,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 180 }),
      addEventListener(type, fn) { handlers[type] = fn; },
      fire(type, data) { handlers[type]({ preventDefault: noop, ...data }); }
    };
  }
  const nodes = {};
  const window = element();
  const document = {
    getElementById: id => nodes[id] ??= element(),
    createElement: element, querySelectorAll: () => [], querySelector: () => null,
  };
  const context = vm.createContext({
    window, document, localStorage: { getItem: () => null },
    requestAnimationFrame(fn) { frame = fn; }, performance: { now: () => now },
  });
  vm.runInContext("Math.random = () => 0.5", context);
  const read = name => fs.readFileSync(path.join(__dirname, "../gladiator", name), "utf8");
  for (const [, file] of read("lab.html").matchAll(/src="(lab[-\w]*\.js)/g)) {
    vm.runInContext(read(file), context, { filename: file });
  }
  const lab = window.__COMBAT_LAB__;
  lab.setScheme(scheme);
  function tick(count = 1) {
    for (let i = 0; i < count; i++) frame(now += 16);
  }
  tick();
  return { lab, tick, window, canvas: nodes.game };
}

const light = { range: 32, arc: 1.4, dmg: 12, heavy: false };
const heavy = { range: 36, arc: 1.6, dmg: 20, heavy: true };

// Supply only the attack, leaving timers and hit resolution to the lab.
function windup({ lab, tick, canvas }, hit, holdBlock = false) {
  lab.resetFight();
  const { player, enemy } = lab;
  enemy.x = player.x + 31;
  enemy.facing = Math.PI;
  enemy.pattern = { id: hit.heavy ? "heavy" : "swing", phases: [
    { t: holdBlock ? .25 : .032, tag: "windup", track: 0 },
    { t: .12, tag: "strike", hit: { ...hit } },
  ] };
  if (holdBlock) canvas.fire("pointerdown", { button: 2, clientX: enemy.x, clientY: enemy.y });
  tick(holdBlock ? 16 : 2);
  assert.equal(player.hp, player.hpMax);
  return { player, enemy };
}

for (const scheme of ["A", "B", "C"]) {
  test("lab " + scheme + " checks reach and facing at contact after committing a swing", () => {
    const s = sandbox(scheme);
    for (const [dx, dy] of [[-50, 0], [25, 0], [-12, 21]]) {
      const { player, enemy } = windup(s, light);
      player.x = enemy.x + dx;
      player.y = enemy.y + dy;
      s.tick(8);
      assert.equal(player.hp, player.hpMax, "unexpected hit at " + [dx, dy]);
      assert.equal(player.hitstun, 0);
    }
  });

  test("lab " + scheme + " applies each strike's own damage once, including heavy hits", () => {
    const s = sandbox(scheme);
    for (const hit of [light, heavy]) {
      const { player } = windup(s, hit);
      s.tick(8);
      assert.equal(player.hp, player.hpMax - hit.dmg);
    }
  });

  test("lab " + scheme + " respects dodge invulnerability inside weapon reach", () => {
    const s = sandbox(scheme);
    const { player } = windup(s, heavy);
    s.window.fire("keydown", { code: "Space" });
    s.tick();
    assert.ok(player.iFrames > 0);
    assert.equal(player.hp, player.hpMax);
    s.tick(7);
    assert.equal(player.hp, player.hpMax);
  });
}

test("weapon reach and arc come from the individual swing", () => {
  const s = sandbox("B");
  // Keep distance and angle identical and change one strike property at a time.
  for (const [hit, lands] of [[light, true], [{ ...light, range: 18 }, false], [{ ...light, arc: .5 }, false]]) {
    const { player, enemy } = windup(s, hit);
    enemy.facing += .45;
    s.tick();
    assert.equal(player.hp, player.hpMax - (lands ? hit.dmg : 0));
  }
});

test("lab C rewards a held block on contact without counting each frame as a repeat", () => {
  const s = sandbox("C");
  const { player, enemy } = windup(s, light, true);
  assert.equal(player.momentum, 0);
  s.tick();
  assert.ok(player.momentum > 0);
  assert.equal(enemy.readSpam, 0);
  assert.ok(player.hp < player.hpMax && player.hp > player.hpMax - light.dmg);
});

test("lab B charges more stamina to guard against a heavy hit", () => {
  const s = sandbox("B");
  for (const hit of [light, heavy]) {
    const { player } = windup(s, hit, true);
    const before = player.stam;
    s.tick();
    // Includes the continuous stamina drain during this 16 ms guard frame.
    assert.equal(Math.round(before - player.stam), hit.heavy ? 16 : 10);
    assert.equal(player.hpMax - player.hp, Math.round(hit.dmg * .28));
  }
});

test("lab A rewards a parry that breaks posture with a single heavy finisher", () => {
  const s = sandbox("A");
  const { player, enemy } = windup(s, light);
  const aim = { clientX: enemy.x, clientY: enemy.y };
  enemy.posture = enemy.postureMax - 1;
  s.canvas.fire("pointerdown", { button: 2, ...aim });
  s.tick();
  s.canvas.fire("pointerup", { button: 2 });
  assert.equal(player.hp, player.hpMax);
  assert.ok(enemy.staggered > 0 && enemy.finisherOpen > 0);
  s.window.fire("keydown", { code: "ShiftLeft" });
  s.canvas.fire("pointerdown", { button: 0, ...aim });
  s.canvas.fire("pointerup", { button: 0 });
  s.tick(20);
  assert.ok(enemy.hpMax - enemy.hp > Math.round(player.dmg * 1.55), "finisher beats a normal heavy");
  assert.equal(enemy.finisherOpen, 0);
});

function until(s, condition, message, limit = 360) {
  for (let frame = 0; frame < limit; frame++) {
    if (condition()) return frame;
    s.tick();
  }
  assert.fail(message);
}

function tap(s, button = 0) {
  const { x, y } = s.lab.enemy;
  s.canvas.fire("pointerdown", { button, clientX: x, clientY: y });
  s.canvas.fire("pointerup", { button });
}

for (const scheme of ["D", "E"]) {
  function practice() {
    const s = sandbox(scheme);
    assert.equal(s.lab.scheme, scheme);
    s.lab.setAi(false);
    return s;
  }

  function press(s, button = 0) {
    const { x, y } = s.lab.enemy;
    s.canvas.fire("pointerdown", { button, clientX: x, clientY: y });
  }

  for (const defense of ["dodge", "block"]) {
    test("lab " + scheme + " accepts " + defense + " next frame at 96 ms into a light swing", () => {
      const s = practice();
      const { player } = s.lab;
      // Give the buffered attack a distinct latency so stale measurements fail.
      player.hitstun = .04;
      press(s);
      s.canvas.fire("pointerup", { button: 0 });
      until(s, () => player.action === "attack", "light press was lost", 6);
      assert.ok(s.lab.latencyMs > 16);
      s.tick(6);
      assert.equal(player.action, "attack");
      if (defense === "block") press(s, 2);
      else s.window.fire("keydown", { code: "Space" });
      s.tick();
      assert.equal(player.action, defense);
      assert.equal(s.lab.latencyMs, 16);
    });
  }

  test("lab " + scheme + " starts just one swing per held attack", () => {
    const s = practice();
    press(s);
    s.tick(62);
    assert.equal(s.lab.player.swings.length, 1);
    assert.equal(s.lab.player.action, "none");
  });

  test("lab " + scheme + " remembers Shift on a buffered heavy after key release", () => {
    const s = practice();
    const { player, tune } = s.lab;
    // 40 ms wind-up + 110 ms contact + 170 ms recovery = 320 ms.
    Object.assign(tune, { windupMs: 40, recoveryMs: 170, bufferMs: 120 });
    press(s);
    s.canvas.fire("pointerup", { button: 0 });
    s.tick(16); // Start, then advance 240 ms. The swing has 80 ms left.
    assert.equal(player.action, "attack");
    assert.equal(player.heavy, false);
    s.window.fire("keydown", { code: "ShiftLeft" });
    press(s);
    s.canvas.fire("pointerup", { button: 0 });
    s.window.fire("keyup", { code: "ShiftLeft" });
    until(s, () => player.swings.length === 2, "queued swing was lost", 9);
    assert.equal(player.heavy, true);
  });

  test("lab " + scheme + " accepts a fresh Space press with buffering off", () => {
    const s = practice();
    s.lab.tune.bufferMs = 0;
    s.window.fire("keydown", { code: "Space" });
    s.tick();
    assert.equal(s.lab.player.action, "dodge");
  });

  for (const defend of ["parry", "dodge"]) {
    test("lab " + scheme + " rewards a " + defend + " at both ends of every prisoner's cue", () => {
      const s = sandbox(scheme);
      for (const op of s.lab.opponents) {
        for (const late of [false, true]) {
          s.lab.selectOpponent(op.id);
          const { player, enemy, trial } = s.lab;
          const cue = () => late
            ? enemy.pattern?.phases[enemy.phase].tag === "strike" && !enemy.phaseEntered
            : enemy.parryOpen;
          until(s, cue, op.id + " had no defense cue");
          if (defend === "parry") tap(s, 2);
          else {
            s.window.fire("keydown", { code: "Space" });
            s.window.fire("keyup", { code: "Space" });
          }
          until(s, () => trial.counterUntil > 0, op.id + " missed defense", 20);
          assert.equal(player.hp, 100);
          tap(s);
          until(s, () => trial.counters === 1, op.id + " lost immediate follow-up", 20);
          assert.equal(enemy.hp, 79, "one 1.75× light counter");
          assert.equal(trial.counterUntil, 0);
          assert.equal(player.stam, 100);
        }
      }
    });
  }

  test("lab " + scheme + " lets the player defend against the reply to rapid swings", () => {
    for (const defend of [false, true]) {
      const s = sandbox(scheme);
      const { player, enemy, trial } = s.lab;
      enemy.x = player.x + 22;
      enemy.thinkT = 5;
      const limit = scheme === "D" ? 3 : 2;
      for (let i = 0; i < limit; i++) {
        tap(s);
        s.tick();
        if (i < limit - 1) until(s, () => player.action === "none", "swing never finished");
      }
      until(s, () => enemy.pattern?.id === "answer", "missing punishment", 10);
      assert.equal(trial.caught, 1);
      assert.equal(enemy.hp, scheme === "D" ? 76 : 100);
      assert.equal(player.hp, 100, "the reply must be telegraphed");
      until(s, () => enemy.parryOpen, "no gold cue for the reply", 30);
      if (defend) tap(s, 2);
      else tap(s);
      s.tick(22);
      assert.equal(player.hp, defend ? 100 : 88);
      assert.equal(trial.caught, 1);
      assert.equal(trial.counterUntil > 0, defend);
      s.lab.resetFight();
      assert.equal(s.lab.trial.caught + s.lab.trial.pressure + s.lab.trial.counterUntil, 0);
    }
  });

  test("lab " + scheme + " lets defense cancel even the first frame of a heavy swing", () => {
    for (const block of [false, true]) {
      const s = sandbox(scheme);
      const { player, enemy, trial } = s.lab;
      until(s, () => enemy.parryOpen, "no strike cue");
      s.window.fire("keydown", { code: "ShiftLeft" });
      tap(s);
      s.tick();
      assert.equal(player.action, "attack");
      if (block) tap(s, 2);
      else s.window.fire("keydown", { code: "Space" });
      tap(s); // A stray left-click in the same frame cannot erase the defense.
      s.tick();
      assert.equal(player.action, block ? "block" : "dodge");
      s.tick(18);
      assert.equal(player.hp, 100);
      assert.equal(enemy.hp, 100);
      assert.ok(trial.counterUntil > 0);
    }
  });
}

test("Openings rewards waiting for a shield to drop and respects an early held block", () => {
  const s = sandbox("E");
  s.lab.selectOpponent("guard");
  const { enemy, player, trial } = s.lab;
  until(s, () => enemy.guarding, "no shield");
  tap(s);
  s.tick(20);
  assert.equal(enemy.hp, 100);
  until(s, () => enemy.pattern?.phases[enemy.phase].tag === "recover", "no recovery");
  tap(s);
  s.tick(10);
  assert.equal(enemy.hp, 88);
  assert.equal(trial.counters, 0);
  s.canvas.fire("pointerdown", { button: 2, clientX: player.x - 40, clientY: player.y });
  until(s, () => enemy.parryOpen, "no strike to guard");
  s.tick(20);
  assert.equal(player.hp, 100);
  assert.equal(trial.counterUntil, 0, "holding early should not grant a timed bonus");
});

for (const scheme of ["A", "B", "C"]) {
  test("lab " + scheme + " gives each prisoner a readable and reachable opener", () => {
    const s = sandbox(scheme);
    const { lab } = s;
    assert.equal(new Set(lab.opponents.map(p => p.cycle.join("/"))).size, 10);
    for (const entry of lab.opponents) {
      lab.selectOpponent(entry.id);
      const { enemy, player } = lab;
      assert.equal(player.hp, 100);
      assert.equal(enemy.hp, 100);
      let windupFrames = 0, flashed = false;
      const frames = until(s, () => {
        if (enemy.pattern?.phases[enemy.phase].tag === "windup") windupFrames++;
        if (enemy.parryOpen) flashed = true;
        return player.hp < player.hpMax;
      }, entry.id + " never reached a stationary player");
      assert.ok(frames * .016 >= 1.2, entry.id + " hit before the player could react");
      assert.ok(windupFrames * .016 >= .35 && flashed, entry.id + " needs a warning");
      assert.ok(player.hp >= 85, entry.id + " dealt over 15 damage");
      until(s, () => enemy.pattern?.phases[enemy.phase].tag === "recover", entry.id + " needs an opening", 16);
    }
  });

  test("lab " + scheme + " lets the player dodge between two cuts", () => {
    const s = sandbox(scheme);
    const { lab } = s;
    for (const dodge of [false, true]) {
      lab.selectOpponent("pair");
      until(s, () => lab.player.hp < 100, "first cut missed");
      assert.equal(lab.player.hp, 95);
      until(s, () => lab.enemy.parryOpen, "second swing never signalled");
      if (dodge) s.window.fire("keydown", { code: "Space" });
      s.tick(25);
      assert.equal(lab.player.hp, dodge ? 95 : 90);
    }
  });

  test("lab " + scheme + " cancels a shield counter cleanly in dummy mode", () => {
    const s = sandbox(scheme);
    const { lab } = s;
    lab.selectOpponent("reply");
    until(s, () => lab.enemy.guarding, "shield never raised");
    s.canvas.fire("pointerdown", { button: 0, clientX: lab.enemy.x, clientY: lab.enemy.y });
    until(s, () => lab.enemy.pattern?.id === "riposte", "counter never started", 15);
    assert.equal(lab.enemy.hp, 100);
    lab.setAi(false);
    assert.equal(lab.enemy.pattern, null);
    assert.equal(lab.enemy.guarding, false);
    s.tick(90);
    assert.equal(lab.player.hp, 100);
    assert.ok(lab.enemy.hp < 100);
    assert.equal(lab.enemy.counterReady, 0);
    assert.equal(lab.enemy.pattern, null);
  });
}
