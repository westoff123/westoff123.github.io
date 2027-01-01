// Run with: node --test tests/successors.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const HEIRS = ["valeria", "musca", "marius", "euclid", "cassian", "lucius"];
const root = path.join(__dirname, "../gladiator");

function loadStory() {
  const storage = new Map();
  const el = () => ({
    style: { setProperty() {}, removeProperty() {} },
    dataset: {},
    classList: { add() {}, remove() {} },
    appendChild() {},
    removeAttribute() {},
    setAttribute() {},
    querySelector() { return null; },
  });
  const context = vm.createContext({
    window: {},
    document: {
      getElementById: () => null,
      querySelector: () => null,
      createElement: el,
      body: el(),
    },
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
    setTimeout: () => 0,
    clearTimeout: () => {},
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
  });
  for (const file of ["glory", "armory", "career", "seats", "brotherhood", "story-data", "district", "story", "betting"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file + ".js"), "utf8"), context, { filename: file });
  }
  const story = context.window.GS_STORY;
  const seats = context.window.GS_SEATS;
  const career = context.window.GS_CAREER;
  const data = context.window.GS_STORY_DATA;
  const run = career.createRun({ name: "Helia", gold: 240, hp: 93 });
  story.beginCareer(run);
  career.saveRun(run);
  return { story, seats, career, data, run, storage, context };
}

test("every handcrafted successor has beats, fate copy, victory lines, and killer taunts", () => {
  const { data, seats } = loadStory();
  for (const id of HEIRS) {
    assert.ok(seats.HANDCRAFTED[id], id + " handcrafted");
    assert.ok(data.RIVALS[id], id + " RIVALS");
    assert.ok(data.RIVAL_VICTORY_LINES[id]?.line, id + " victory");
    assert.ok(data.RIVAL_KILLER_TAUNTS[id], id + " killer");
    const fate = data.RIVAL_FATE_COPY[id];
    assert.ok(fate?.spare?.toast && fate?.spare?.ledger && fate?.spare?.btn, id + " spare copy");
    assert.ok(fate?.kill?.toast && fate?.kill?.ledger && fate?.kill?.btn, id + " kill copy");
    assert.ok((fate.kill.purse | 0) > 0, id + " kill purse");
    assert.ok((fate.spare.fans | 0) > 0, id + " spare fans");
    const beats = data.RIVAL_BEATS.filter((b) => b.rival === id);
    assert.ok(beats.length >= 5, id + " beat depth " + beats.length);
    assert.ok(beats.some((b) => /act4-spare$/.test(b.id)), id + " spare beat");
    assert.ok(beats.some((b) => /act4-kill$/.test(b.id)), id + " kill beat");
  }
});

test("successor fate no longer falls back to the generic toast", () => {
  const { story } = loadStory();
  story.announceBloodGames();
  story.debugSet({ flags: { ...(story.getState().flags || {}), act4: true } });
  for (const original of ["sabina", "titus", "decimus", "quintus", "aurelius"]) {
    story.applyAct4Fate(original, true);
  }
  story.resolveDrususDeath();

  const before = (story.getState().brotherhood.chest | 0);
  const spare = story.rivalFateCopy("valeria", false);
  assert.equal(spare.toastTitle, "Valeria · Spared");
  assert.doesNotMatch(spare.toast, /They leave the sand\. A successor waits/);
  const kill = story.rivalFateCopy("musca", true);
  assert.equal(kill.toastTitle, "Musca · Fallen");
  assert.doesNotMatch(kill.toast, /The seat opens\. Rome pays/);

  const res = story.applyAct4Fate("valeria", false);
  assert.ok(res && res.successor);
  assert.ok(res.copy && res.copy.toastTitle === "Valeria · Spared");
  assert.ok((story.getState().brotherhood.chest | 0) > before);
  assert.equal(!!story.getState().flags["valeria-clinic-drill"], true);
  assert.notEqual(story.seatOccupantId("sabina"), "valeria");

  const killRes = story.applyAct4Fate("musca", true);
  assert.ok(killRes && killRes.copy && killRes.copy.toastTitle === "Musca · Fallen");
  assert.ok(story.getState().brotherhood.armory.trophies.some((t) => t.id === "musca-trophy"));
});

test("Crown Ledger rows cover Quintus, Drusus, and all six successors", () => {
  const src = fs.readFileSync(path.join(root, "story.js"), "utf8");
  for (const name of ["Quintus", "Drusus", "Valeria", "Musca", "Marius", "Euclid", "Cassian", "Lucius"]) {
    assert.match(src, new RegExp('\\["' + name + '"'), "ledger " + name);
  }
});

test("Lucius arms Pride's Fury when hit and the AI spends prideReady", () => {
  const gameSrc = fs.readFileSync(path.join(root, "game.js"), "utf8");
  assert.match(
    gameSrc,
    /kind === "aurelius" \|\| e\.kind === "lucius"/,
    "game.js must arm prideReady for Lucius"
  );
  const { career } = loadStory();
  assert.equal(
    career.pick({ kind: "lucius", prideReady: true, hp: 40 }, { hp: 0.4, swings: 0, blocking: false, dist: 40 }),
    "aureliusFury"
  );
  assert.equal(
    career.pick({ kind: "aurelius", prideReady: true, hp: 40 }, { hp: 0.4, swings: 0, blocking: false, dist: 40 }),
    "aureliusFury"
  );
});

test("procedural successor fate copy is sharper than the old generic toast", () => {
  const { story, seats } = loadStory();
  story.announceBloodGames();
  const bag = {
    seats: story.getState().seats,
    champions: story.getState().champions,
    outcomes: story.getState().rivalOutcomes,
  };
  seats.resolveOriginalOutcome(bag, "sabina", true, 1);
  seats.replaceChampion(bag, "valeria", true, 1, "test");
  story.debugSet({
    seats: bag.seats,
    champions: bag.champions,
    rivalOutcomes: bag.outcomes,
    flags: { ...(story.getState().flags || {}), act4: true, "blood-games-announced": true },
  });
  const procId = story.seatOccupantId("sabina");
  assert.match(procId, /^proc-/);
  const copy = story.rivalFateCopy(procId, true);
  assert.doesNotMatch(copy.toast, /The seat opens\. Rome pays/);
  assert.ok(copy.banner && copy.ledger && copy.choiceBlurb);
});
