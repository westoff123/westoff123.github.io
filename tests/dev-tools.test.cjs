// Run with: node --test tests/*.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "../gladiator");

function makeStorage() {
  const map = new Map();
  const storage = {
    get length() { return map.size; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(String(k), String(v)); },
    removeItem(k) { map.delete(String(k)); },
    clear() { map.clear(); },
    key(i) { return Array.from(map.keys())[i] || null; },
    keys() { return map.keys(); },
    forEach(fn) { map.forEach(fn); },
  };
  return { map, storage };
}

function el() {
  return {
    style: { setProperty() {}, removeProperty() {} },
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    appendChild() {},
    removeAttribute() {},
    setAttribute() {},
    addEventListener() {},
    removeEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
  };
}

function loadSandbox(context) {
  vm.runInContext(
    fs.readFileSync(path.join(root, "dev-sandbox.js"), "utf8"),
    context,
    { filename: "dev-sandbox.js" }
  );
}

function loadGameModules(context) {
  for (const file of [
    "glory", "armory", "career", "seats", "brotherhood", "story-data",
    "district", "story", "betting",
  ]) {
    vm.runInContext(
      fs.readFileSync(path.join(root, file + ".js"), "utf8"),
      context,
      { filename: file + ".js" }
    );
  }
}

function loadDevTools(context) {
  vm.runInContext(
    fs.readFileSync(path.join(root, "dev-tools.js"), "utf8"),
    context,
    { filename: "dev-tools.js" }
  );
}

/** Fresh sandbox campaign: real keys empty, sandbox proxy installed, modules + RWBDev loaded. */
function sandboxCampaign(opts = {}) {
  const { storage } = makeStorage();
  const realSeed = opts.realSeed || null;

  const context = vm.createContext({
    document: {
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: el,
      body: el(),
      head: el(),
      documentElement: el(),
      addEventListener() {},
      readyState: "complete",
    },
    localStorage: storage,
    location: { search: "?dev=1", hash: "" },
    setTimeout: () => 0,
    clearTimeout() {},
    console,
    URLSearchParams,
  });
  // In a browser the window and the global scope share one localStorage binding.
  context.window = context;
  loadSandbox(context);
  const install = context.window.__RWB_INSTALL_SANDBOX__;
  assert.equal(typeof install, "function", "dev-sandbox should export install");
  const handle = context.window.__RWB_DEV_STORAGE__;
  assert.equal(typeof handle.snapshotReal, "function");
  assert.equal(install(context.localStorage), handle);

  if (realSeed) {
    Object.keys(realSeed).forEach((k) => {
      if (realSeed[k] != null) handle.rawSet(k, realSeed[k]);
    });
  }

  loadGameModules(context);
  loadDevTools(context);

  const { GS_CAREER: C, GS_STORY: S, GS_SEATS: T, RWBDev: D } = context.window;
  assert.ok(D, "RWBDev should exist when forced");
  return { C, S, T, D, storage, handle, context, window: context.window };
}

test("sandbox writes never touch real save keys", () => {
  const realSeed = {
    "gs-story-v1": JSON.stringify({ version: 13, fighterName: "REAL_PLAYER", flags: {} }),
    "gs-run-v2": JSON.stringify({ name: "REAL_PLAYER", gold: 999, hp: 88 }),
    "gs-legend-v2": JSON.stringify({ v: 2, points: 42, owned: {}, hall: [], endlessBest: 0 }),
  };
  const { D, handle, S, C } = sandboxCampaign({ realSeed });

  const before = handle.snapshotReal();
  assert.equal(before["gs-run-v2"].includes("REAL_PLAYER"), true);

  D.resetSandbox();
  D.loadPreset("act1_fresh");
  assert.equal(C.loadRun(), null, "a prisoner has not yet earned a career");
  assert.equal(S.getState().careerTagged, false);
  D.loadPreset("act3_foreshadow");
  S.save(S.getState());
  const run = C.loadRun();
  if (run) {
    run.gold = 1234;
    C.saveRun(run);
  }

  const check = handle.realUntouched(before);
  assert.equal(check.ok, true, check.errors.join("; "));
  assert.equal(handle.rawGet("gs-run-v2").includes("REAL_PLAYER"), true);
  assert.ok(handle.rawGet(handle.sandboxKey("gs-run-v2")));
});

test("a fresh page ignores stringified legacy sandbox handles and keeps checkpoints isolated", () => {
  const { storage } = makeStorage();
  storage.setItem("__rwbSandboxInstalled", "true");
  storage.setItem("__rwbSandboxHandle", "[object Object]");
  storage.setItem("gs-legend-v2", "normal");
  storage.setItem("other-game", "untouched");
  function open() {
    const ctx = vm.createContext({ localStorage: storage, location: { search: "?devtools=1" }, URLSearchParams });
    ctx.window = ctx;
    loadSandbox(ctx);
    return ctx;
  }
  const first = open();
  first.localStorage.setItem("gs-legend-v2", "sandbox");
  first.localStorage.setItem("rwb_dev_sandbox_cp_quick", "checkpoint");
  const second = open();
  assert.equal(second.localStorage.getItem("gs-legend-v2"), "sandbox");
  assert.equal(second.__RWB_DEV_STORAGE__.snapshotReal()["gs-legend-v2"], "normal");
  second.localStorage.clear();
  assert.equal(storage.getItem("rwb_dev_sandbox_cp_quick"), null);
  assert.equal(storage.getItem("gs-legend-v2"), "normal");
  assert.equal(storage.getItem("other-game"), "untouched");
});

test("Clone Real Save → Sandbox is non-destructive", () => {
  const realSeed = {
    "gs-story-v1": JSON.stringify({
      version: 13, fighterName: "CloneMe", flags: { act3: true },
      prisonerNumber: 2, runNumber: 4, worldAct: "III",
    }),
    "gs-run-v2": JSON.stringify({ name: "CloneMe", gold: 77, hp: 90, wins: 3 }),
    "gs-legend-v2": JSON.stringify({ v: 2, points: 11, owned: { blade: true }, hall: [], endlessBest: 1 }),
  };
  const { D, handle, S, C } = sandboxCampaign({ realSeed });

  const before = handle.snapshotReal();
  const cloned = D.cloneRealSaveToSandbox();
  assert.equal(cloned.ok, true);
  assert.equal(cloned.realUntouched.ok, true);

  S.load();
  const st = S.getState();
  assert.equal(st.fighterName, "CloneMe");
  const run = C.loadRun();
  assert.equal(run.name, "CloneMe");
  assert.equal(run.gold, 77);

  /* Mutate sandbox */
  st.fighterName = "SandboxOnly";
  S.save(st);
  run.gold = 1;
  C.saveRun(run);

  assert.equal(handle.realUntouched(before).ok, true);
  assert.equal(JSON.parse(handle.rawGet("gs-run-v2")).gold, 77);
  assert.equal(JSON.parse(handle.rawGet(handle.sandboxKey("gs-run-v2"))).gold, 1);
});

test("every built-in preset passes runSmokeCheck with zero errors", () => {
  const { D } = sandboxCampaign();
  const presets = D.listPresets();
  assert.ok(presets.length >= 10, "expected rich preset list");
  for (const p of presets) {
    D.resetSandbox();
    const result = D.loadPreset(p.id);
    assert.equal(result.ok, true, p.id + " → " + JSON.stringify(result.smoke && result.smoke.errors));
    const smoke = D.runSmokeCheck();
    assert.equal(smoke.ok, true, p.id + " smoke: " + smoke.errors.join("; "));
    assert.equal(smoke.errors.length, 0, p.id);
  }
});

test("checkpoint save / load / delete round-trip", () => {
  const { D, handle, S, C } = sandboxCampaign();
  D.loadPreset("act4_blood_games");
  const beforeName = S.getState().fighterName || C.loadRun().name;
  const saved = D.saveCheckpoint("roundtrip");
  assert.equal(saved.ok, true);

  D.loadPreset("act1_fresh");
  assert.notEqual(S.arenaAct(), "IV");

  const loaded = D.loadCheckpoint("roundtrip");
  assert.equal(loaded.ok, true);
  assert.equal(S.arenaAct(), "IV");
  assert.ok(S.getState().bloodGames.announced);

  const list = D.listCheckpoints();
  assert.ok(list.some((c) => c.name === "roundtrip"));

  const exported = D.exportCheckpoint("roundtrip");
  const { v, keys } = JSON.parse(exported);
  assert.equal(v, 2);
  D.loadPreset("act1_fresh");
  assert.equal(D.importCheckpoint("legacy", { v: 1, keys }).ok, true);
  assert.equal(S.arenaAct(), "IV");
  assert.equal(S.getState().fighterName || C.loadRun().name, beforeName);
  assert.equal(C.loadRun().gold, 320);

  D.deleteCheckpoint("roundtrip");
  assert.equal(D.listCheckpoints().some((c) => c.name === "roundtrip"), false);
  assert.equal(handle.rawGet(handle.checkpointPrefix + "roundtrip"), null);
});

test("simulateDeaths, NG+, seat and relationship mutations", () => {
  const { D, S, T } = sandboxCampaign();
  D.loadPreset("act4_blood_games");

  const deaths = D.simulateDeaths(5);
  assert.equal(deaths.ok, true);
  assert.equal(deaths.count, 5);
  assert.ok((S.getState().fallenPrisoners || []).length >= 5);
  assert.equal(S.arenaAct(), "I"); /* climb resets */

  D.setSeat("needle", { occupant: "handcrafted", status: "alive" });
  const st = S.getState();
  assert.equal(st.seats.needle.occupantId, "valeria");
  assert.equal(st.rivalOutcomes.sabina.status, "killed");

  D.setRelationship("sabina", { trust: 3, personalBond: 2, romance: 2 });
  D.setRelationship("smith", { trust: 4, personalBond: 1 });
  const after = S.getState();
  assert.equal(after.brotherhoodTrust.sabina, 3);
  assert.equal(after.personalBonds.smith, 1);
  assert.equal(after.romancePartnerId, "sabina");

  D.setPersonality({ defiant: 3, pragmatic: 0, kind: 1, greedy: 0 });
  assert.equal(S.getState().reputation.defiant, 3);

  const ng = D.startNewGamePlus({
    fighterName: "Crown Dev",
    felixFate: "pit",
    previousCrownName: "Crown Dev",
  });
  assert.equal(ng.ok, true);
  assert.ok((S.getState().cycleCount | 0) >= 1);
  assert.ok(S.getState().flags["ng-plus"]);
  assert.equal(S.getState().bookieIdentity, "cassius");
  /* Seats reset to originals on NG+ */
  const fixed = T.validateSeats(
    S.getState().seats, S.getState().champions, S.getState().rivalOutcomes
  );
  assert.equal(fixed.seats.needle.occupantId, "sabina");

  const smoke = D.runSmokeCheck();
  assert.equal(smoke.ok, true, smoke.errors.join("; "));
});

test("dev-sandbox is inert without ?dev=1 force flag", () => {
  const { storage } = makeStorage();
  const context = vm.createContext({
    window: {},
    document: { head: el(), body: el(), createElement: el, addEventListener() {}, readyState: "complete" },
    localStorage: storage,
    location: { search: "", hash: "" },
    setTimeout: () => 0,
    console,
    URLSearchParams,
  });
  context.window.location = context.location;
  context.window.document = context.document;
  context.window.localStorage = storage;
  context.globalThis = context;

  loadSandbox(context);
  assert.equal(context.window.__RWB_DEV_ACTIVE__, false);
  assert.equal(storage.__rwbSandboxInstalled, undefined);
  assert.equal(typeof context.window.__RWB_INSTALL_SANDBOX__, "function");

  storage.setItem("gs-run-v2", '{"name":"Normal"}');
  assert.equal(storage.getItem("gs-run-v2"), '{"name":"Normal"}');
  /* No sandbox key created */
  assert.equal(storage.getItem("rwb_dev_sandbox_gs-run-v2"), null);
});

test("Invalid checkpoint imports leave the existing slot and sandbox intact",()=>{
  const {D,handle}=sandboxCampaign();
  D.loadPreset("act4_blood_games");
  D.saveCheckpoint("safe");
  const prior=D.exportCheckpoint("safe");
  const before=handle.snapshotSandbox();
  for (const keys of [{},{"gs-run-v2":null},{"gs-run-v2":"bad JSON"},{...before,"gs-run-v2":"[]"},
      {...before,"gs-story-v1":"null"}, {...before,"gs-legend-v2":123}]) {
    assert.equal(D.importCheckpoint("safe",{v:2,keys}).ok,false);
    assert.deepEqual(handle.snapshotSandbox(),before);
    assert.equal(D.exportCheckpoint("safe"),prior);
  }
  assert.equal(D.importCheckpoint("safe",{v:2,keys:before,fight:{phase:"fight"}}).ok,false);
  assert.equal(D.exportCheckpoint("safe"),prior);
});
