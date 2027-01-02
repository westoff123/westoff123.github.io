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
