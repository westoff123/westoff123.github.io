// Run with: node --test tests/brotherhood.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadStory() {
  const storage = new Map();
  const context = vm.createContext({
    window: {},
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    parseInt,
    parseFloat,
    setTimeout: () => 0,
    clearTimeout: () => {},
    document: {
      createElement: (tag) => {
        const kids = [];
        const node = {
          tagName: String(tag || "div").toUpperCase(),
          className: "",
          id: "",
          style: { setProperty() {}, removeProperty() {} },
          dataset: {},
          children: kids,
          firstChild: null,
          textContent: "",
          hidden: false,
          innerHTML: "",
          appendChild(c) { kids.push(c); node.firstChild = kids[0] || null; return c; },
          removeChild(c) {
            const i = kids.indexOf(c);
            if (i >= 0) kids.splice(i, 1);
            node.firstChild = kids[0] || null;
            return c;
          },
          replaceChildren(...args) {
            kids.length = 0;
            args.forEach((c) => kids.push(c));
            node.firstChild = kids[0] || null;
          },
          setAttribute() {},
          removeAttribute() {},
          getAttribute() { return null; },
        };
        return node;
      },
      getElementById: () => null,
      querySelector: () => null,
      body: { appendChild() {} },
    },
  });
  context.window.window = context.window;
  const root = path.join(__dirname, "../gladiator");
  for (const file of [
    "armory.js", "seats.js", "brotherhood.js", "story-data.js", "story.js",
  ]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  }
  return { storage, story: context.window.GS_STORY, seats: context.window.GS_SEATS,
    brotherhood: context.window.GS_BROTHERHOOD, data: context.window.GS_STORY_DATA };
}

test("VERSION is 13", () => {
  const { data } = loadStory();
  assert.equal(data.VERSION, 13);
});

test("Story scenes have unique IDs, valid prerequisites, characters and clues", () => {
  const { data } = loadStory();
  const scenes = [...data.BEATS,...data.RIVAL_BEATS,...data.STREET_EVENTS];
  const ids = new Set(scenes.map(scene => scene.id));
  assert.equal(ids.size,scenes.length);
  function checkClues(node,id) {
    if (!node || typeof node !== "object") return;
    for (const key of ["clue","clue2","requireClue"]) {
      if (node[key]) assert.ok(data.CLUES[node[key]],id+" references "+node[key]);
    }
    for (const child of Object.values(node)) checkClues(child,id);
  }
  for (const scene of scenes) {
    assert.ok(scene.id && scene.lines?.length,scene.id);
    const who=scene.character;
    if (who && who!=="leader") assert.ok(data.CHARACTERS[who] || data.RIVALS[who],scene.id);
    for (const id of scene.when?.requireSeen || []) assert.ok(ids.has(id),scene.id+" needs "+id);
    checkClues(scene,scene.id);
  }
});

test("SCENARIO 1 — early death yields new prisoner at Act I with originals active", () => {
  const { story, seats } = loadStory();
  const st = story.getState();
  assert.equal(st.prisonerNumber, 1);
  assert.equal(story.arenaAct(), "I");
  assert.equal(story.outcomeStatus("sabina"), "unresolved");

  const summary = story.noteDeath({
    name: "Testius", wins: 0, cause: "Cassia the Net", killedBy: "Cassia the Net",
  });
  assert.equal(summary.nextPrisoner, 2);
  assert.equal(story.getState().prisonerNumber, 2);
  assert.equal(story.arenaAct(), "I");
  assert.equal(story.outcomeStatus("sabina"), "unresolved");
  assert.equal(story.seatOccupantId("sabina"), "sabina");
  assert.ok(story.getState().fallenPrisoners.length >= 1);
  assert.ok(story.getState().brotherhood);
  assert.ok(story.getState().prisoner);
  assert.equal(story.getState().prisoner.number, 2);
});

test("SCENARIO 2 — protected victory does not permanently kill Sabina", () => {
  const { story } = loadStory();
  story.noteRivalBout({
    fightId: "sabina", storyRival: "sabina", won: true, blood: false,
  });
  assert.equal(story.outcomeStatus("sabina"), "unresolved");
  assert.equal(story.rivalFallen("sabina"), false);
  story.noteDeath({ name: "A", wins: 1, cause: "sand" });
  assert.equal(story.outcomeStatus("sabina"), "unresolved");
  assert.equal(story.seatOccupantId("sabina"), "sabina");
});

test("SCENARIO 3 — partial Blood Games outcomes persist across death", () => {
  const { story } = loadStory();
  story.announceBloodGames();
  story.debugSet({ flags: { act4: true, act3: true } });
  /* Force beaten so fate applies. */
  story.noteRivalBout({ fightId: "sabina", storyRival: "sabina", won: true, blood: false });
  story.applyAct4Fate("sabina", false);
  story.noteRivalBout({ fightId: "titus", storyRival: "titus", won: true, blood: false });
  story.applyAct4Fate("titus", true);
  story.noteRivalBout({ fightId: "decimus", storyRival: "decimus", won: true, blood: false });
  story.applyAct4Fate("decimus", true);

  assert.equal(story.outcomeStatus("sabina"), "spared");
  assert.equal(story.outcomeStatus("titus"), "killed");
  assert.equal(story.outcomeStatus("decimus"), "killed");
  assert.equal(story.outcomeStatus("quintus"), "unresolved");
  assert.equal(story.seatOccupantId("sabina"), "valeria");
  assert.equal(story.seatOccupantId("titus"), "musca");
  assert.equal(story.seatOccupantId("decimus"), "marius");
  assert.equal(story.seatOccupantId("quintus"), "quintus");

  story.noteDeath({ name: "Blooded", wins: 6, cause: "Quintus", killerRivalId: "quintus" });

  assert.equal(story.outcomeStatus("sabina"), "spared");
  assert.equal(story.outcomeStatus("titus"), "killed");
  assert.equal(story.outcomeStatus("decimus"), "killed");
  assert.equal(story.outcomeStatus("quintus"), "unresolved");
  assert.equal(story.seatOccupantId("sabina"), "valeria");
  assert.equal(story.seatOccupantId("titus"), "musca");
  assert.equal(story.arenaAct(), "I");
  assert.ok(story.getState().rivalPerks.streetCaptain || story.getState().flags["titus-street-captain"] ||
    story.getState().flags["outcome-titus-killed"]);
  assert.ok(story.hasRivalPerk("throneCompanion") || story.getState().flags["sabina-throne"] ||
    story.getState().flags["outcome-sabina-spared"]);
});

test("SCENARIO 4 — Drusus mandatory death is one-time; Cassian takes the seat", () => {
  const { story } = loadStory();
  story.noteRivalBout({
    fightId: "drusus", storyRival: "drusus", won: true, blood: true,
  });
  assert.equal(story.outcomeStatus("drusus"), "killed");
  assert.equal(story.seatOccupantId("drusus"), "cassian");
  assert.ok((story.getState().crowdColdBouts | 0) >= 1);
  assert.ok(story.getState().rivalPerks.showboatFlourish ||
    story.getState().flags["showboat-unlocked"] ||
    (story.getState().brotherhood && story.getState().brotherhood.showboatUnlocked));

  const cold = story.getState().crowdColdBouts | 0;
  story.noteDeath({ name: "Show", wins: 5, cause: "sand" });
  assert.equal(story.outcomeStatus("drusus"), "killed");
  assert.equal(story.seatOccupantId("drusus"), "cassian");
  /* Cold stands persist — not re-applied, not erased. */
  assert.equal(story.getState().crowdColdBouts | 0, cold);
  /* Re-fighting Drusus must not re-resolve. */
  story.noteRivalBout({ fightId: "drusus", storyRival: "drusus", won: true, blood: true });
  assert.equal(story.outcomeStatus("drusus"), "killed");
});

test("SCENARIO 5 — successor death yields stable procedural replacement across reload", () => {
  const { story, seats, storage } = loadStory();
  story.announceBloodGames();
  story.applyAct4Fate("sabina", true);
  assert.equal(story.seatOccupantId("sabina"), "valeria");
  const res = story.applyAct4Fate("valeria", true);
  assert.ok(res && res.ok !== false);
  const nextId = story.seatOccupantId("sabina");
  assert.notEqual(nextId, "sabina");
  assert.notEqual(nextId, "valeria");
  assert.ok(story.getState().champions[nextId]);

  story.noteDeath({ name: "X", wins: 3, cause: "sand" });
  assert.equal(story.seatOccupantId("sabina"), nextId);

  /* Reload from storage. */
  const raw = storage.get("gs-story-v1");
  assert.ok(raw);
  const again = loadStory();
  again.storage.set("gs-story-v1", raw);
  const st2 = again.story.load();
  assert.equal(again.story.seatOccupantId("sabina"), nextId);
  assert.ok(st2.champions[nextId]);
  assert.equal(st2.champions[nextId].name, story.getState().champions[nextId].name);
});

test("SCENARIO 6 — romance does not transfer; trust persists", () => {
  const { story, brotherhood } = loadStory();
  story.announceBloodGames();
  story.debugSet({ flags: { act4: true, act3: true } });
  story.noteRivalBout({ fightId: "sabina", storyRival: "sabina", won: true, blood: false });
  story.applyAct4Fate("sabina", false);
  assert.equal(story.getState().romancePartnerId, "sabina");
  const trustBefore = (story.getState().brotherhoodTrust.sabina | 0);

  story.noteDeath({ name: "Lover", wins: 4, cause: "sand" });
  assert.equal(story.getState().romancePartnerId, "");
  assert.ok((story.getState().sabinaGriefCooldown | 0) >= 1);
  assert.equal(story.outcomeStatus("sabina"), "spared");
  assert.ok((story.getState().brotherhoodTrust.sabina | 0) >= trustBefore);
  /* Personal bonds reset. */
  assert.equal((story.getState().personalBonds.sabina | 0) <= 1, true);
});

test("SCENARIO 7 — Varro Phase 2 death keeps knowledge; arena resets", () => {
  const { story } = loadStory();
  story.markVarroRevealSeen();
  assert.ok(story.getState().hasSeenVarroReveal);
  story.noteDeath({
    name: "Almost", wins: 12, cause: "Varro", reachedVarroPhase2: true,
  });
  assert.ok(story.getState().hasSeenVarroReveal);
  assert.ok(story.getState().brotherhood.knownVarro);
  assert.equal(story.arenaAct(), "I");
  assert.equal(story.getState().flags["act5"], undefined);
});

test("SCENARIO 8 — all originals killed → successors occupy seats", () => {
  const { story } = loadStory();
  story.announceBloodGames();
  ["sabina", "titus", "decimus", "quintus", "aurelius"].forEach((id) => {
    story.applyAct4Fate(id, true);
  });
  story.noteRivalBout({ fightId: "drusus", storyRival: "drusus", won: true, blood: true });
  assert.equal(story.seatOccupantId("sabina"), "valeria");
  assert.equal(story.seatOccupantId("titus"), "musca");
  assert.equal(story.seatOccupantId("decimus"), "marius");
  assert.equal(story.seatOccupantId("quintus"), "euclid");
  assert.equal(story.seatOccupantId("drusus"), "cassian");
  assert.equal(story.seatOccupantId("aurelius"), "lucius");
  /* Dead originals never active. */
  assert.ok(story.rivalFallen("sabina"));
  assert.ok(story.rivalFallen("titus"));
});

test("SCENARIO 9 — all spared → allies + successors", () => {
  const { story } = loadStory();
  story.announceBloodGames();
  ["sabina", "titus", "decimus", "quintus", "aurelius"].forEach((id) => {
    story.applyAct4Fate(id, false);
  });
  assert.equal(story.outcomeStatus("sabina"), "spared");
  assert.equal(story.seatOccupantId("sabina"), "valeria");
  assert.ok(story.hasRivalPerk("throneCompanion") || story.getState().flags["sabina-throne"]);
  assert.ok(story.hasRivalPerk("streetCaptain") || story.getState().flags["titus-street-captain"]);
  assert.ok(story.hasRivalPerk("arenaSaboteur") || story.getState().flags["quintus-arena-sabotage"]);
  /* Spared still count as fallen for arena occupancy (seat vacated). */
  assert.ok(story.rivalFallen("sabina"));
});

test("SCENARIO 10 — VERSION 12 migration preserves meta; does not invent history", () => {
  const v12 = {
    version: 12,
    runNumber: 4,
    deaths: 2,
    lifetimeWins: 8,
    prisonerNumber: 3,
    fallenPrisoners: [
      { number: 1, name: "First", killedBy: "Sabina", wins: 1 },
      { number: 2, name: "Second", killedBy: "Titus", wins: 2 },
    ],
    rivals: {
      sabina: { id: "sabina", met: true, fallen: true, fate: "kill", beaten: 2 },
      titus: { id: "titus", met: true, fallen: false, fate: "", beaten: 1 },
      decimus: { id: "decimus", met: false, fallen: false, fate: "" },
      quintus: { id: "quintus", met: false, fallen: false, fate: "" },
      drusus: { id: "drusus", met: false, fallen: false, fate: "" },
      aurelius: { id: "aurelius", met: false, fallen: false, fate: "" },
    },
    rivalPerks: { gildedTrophy: false, throneCompanion: false },
    flags: { "sabina-fallen": true, "sabina-act4-killed": true },
    characters: { smith: { bond: 2, seen: [], lastBeatRun: 0 } },
    missions: {},
    clues: { "torn-shackle": true },
    attitude: { spite: 1, humor: 0, grit: 0, mercy: 0 },
    reputation: { defiant: 0, pragmatic: 0, kind: 0, greedy: 0 },
    fanTier: 1,
    cycleCount: 0,
    streetSeen: {},
    streetLog: [],
  };
  /* Seed storage BEFORE constructing the story engine so migrate runs on V12. */
  const storage = new Map();
  storage.set("gs-story-v1", JSON.stringify(v12));
  const context = vm.createContext({
    window: {},
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
    console, Date, Math, JSON, Object, Array, String, Number, Boolean,
    parseInt, parseFloat, setTimeout: () => 0, clearTimeout: () => {},
    document: {
      createElement: () => ({
        className: "", style: { setProperty() {}, removeProperty() {} },
        dataset: {}, children: [], firstChild: null, textContent: "", hidden: false,
        innerHTML: "", appendChild() {}, removeChild() {}, replaceChildren() {},
        setAttribute() {}, removeAttribute() {},
      }),
      getElementById: () => null, querySelector: () => null, body: { appendChild() {} },
    },
  });
  context.window.window = context.window;
  const root = path.join(__dirname, "../gladiator");
  for (const file of ["armory.js", "seats.js", "brotherhood.js", "story-data.js", "story.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  }
  const story = context.window.GS_STORY;
  const st = story.getState();
  assert.equal(st.version, 13);
  assert.ok(st.legacyBackup);
  assert.equal(st.legacyBackup.version, 12);
  assert.equal(story.outcomeStatus("sabina"), "killed");
  assert.equal(story.seatOccupantId("sabina"), "valeria");
  assert.equal(story.outcomeStatus("titus"), "unresolved");
  assert.ok(st.brotherhoodTrust.smith >= 1);
  assert.ok(st.clues["torn-shackle"]);
});

test("SCENARIO 11 — NG+ archives campaign and resets seats", () => {
  const { story } = loadStory();
  story.announceBloodGames();
  story.applyAct4Fate("sabina", true);
  story.markVarroRevealSeen();
  story.debugSet({ crownComplete: true, flags: { "act5-crowned": true, "felix-fate-done": true } });
  const st = story.getState();
  st.crownComplete = true;
  st.endings = { bran: true, kaeso: true, livia: true, nix: true, mara: true };
  story.save(st);
  const ok = story.startNewCycle({ force: true });
  assert.ok(ok);
  const next = story.getState();
  assert.ok(next.cycleCount >= 1);
  assert.ok(next.campaignArchive.length >= 1);
  assert.equal(story.outcomeStatus("sabina"), "unresolved");
  assert.equal(story.seatOccupantId("sabina"), "sabina");
  assert.equal(next.bloodGames.announced, false);
  assert.ok(next.flags["ng-plus"]);
});

test("SCENARIO 12 — stress: 100 deaths with mixed outcomes", () => {
  const { story, seats } = loadStory();
  story.announceBloodGames();
  const originals = ["sabina", "titus", "decimus", "quintus", "aurelius"];
  for (let i = 0; i < 100; i++) {
    if (i === 5) story.applyAct4Fate("sabina", i % 2 === 0);
    if (i === 10) story.applyAct4Fate("titus", true);
    if (i === 20) {
      story.noteRivalBout({ fightId: "drusus", storyRival: "drusus", won: true, blood: true });
    }
    if (i === 40 && story.seatOccupantId("sabina") !== "sabina") {
      const occ = story.seatOccupantId("sabina");
      if (occ !== "valeria" || story.outcomeStatus("sabina") !== "unresolved") {
        story.applyAct4Fate(occ, true);
      }
    }
    story.noteDeath({
      name: "P" + i, wins: i % 7, cause: "sand",
      killerRivalId: i % 3 === 0 ? "sabina" : "",
    });
    /* Validate seats every 10 deaths. */
    if (i % 10 === 0) {
      const fixed = seats.validateSeats(
        story.getState().seats,
        story.getState().champions,
        story.getState().rivalOutcomes
      );
      const seen = {};
      seats.SEAT_ORDER.forEach((sid) => {
        const occ = fixed.seats[sid].occupantId;
        assert.ok(occ, "missing occupant for " + sid);
        assert.ok(!seen[occ], "duplicate occupant " + occ);
        seen[occ] = sid;
        const meta = seats.championMeta(occ, fixed.champions);
        assert.ok(meta, "missing champion meta " + occ);
        assert.notEqual(meta.alive, false);
        assert.notEqual(meta.retired, true);
      });
      /* Resolved originals never occupy. */
      originals.forEach((id) => {
        if (story.outcomeStatus(id) !== "unresolved") {
          seats.SEAT_ORDER.forEach((sid) => {
            assert.notEqual(fixed.seats[sid].occupantId, id);
          });
        }
      });
    }
  }
  assert.equal(story.getState().prisonerNumber, 101);
  assert.ok(story.getState().fallenPrisoners.length > 0);
  assert.ok(story.getState().brotherhood.tier >= 1);
});

test("SCENARIO 13 — first-prisoner path can unlock Blood Games without deaths", () => {
  const { story, brotherhood } = loadStory();
  assert.equal(story.getState().deaths, 0);
  /* Skilled climb: announce Blood Games via world progression without dying. */
  story.announceBloodGames();
  assert.ok(story.bloodGamesActive());
  const tier = brotherhood.computeBrotherhoodTier({
    deaths: 0,
    prisonerNumber: 1,
    worldAct: "IV",
    lifetimeWins: 20,
    bloodGamesAnnounced: true,
  });
  assert.ok(tier >= 2);
  /* Brotherhood tier also advances from world milestones without deaths. */
  const st = story.getState();
  st.worldAct = "IV";
  st.lifetimeWins = 20;
  story.getState().brotherhood = brotherhood.syncBrotherhoodTier(st.brotherhood, {
    deaths: 0, prisonerNumber: 1, worldAct: "IV", lifetimeWins: 20, bloodGamesAnnounced: true,
  });
  assert.ok((story.getState().brotherhood.tier | 0) >= 2);
});

test("rewards are idempotent", () => {
  const { story } = loadStory();
  story.announceBloodGames();
  story.applyAct4Fate("decimus", true);
  const chest1 = story.getState().brotherhood.chest | 0;
  const bp = (story.getState().brotherhood.armory.blueprints || []).length;
  /* Second apply is no-op. */
  const again = story.applyAct4Fate("decimus", true);
  assert.equal(again, null);
  assert.equal(story.getState().brotherhood.chest | 0, chest1);
  assert.equal((story.getState().brotherhood.armory.blueprints || []).length, bp);
});

test("prisoner identities are distinct from the cast and have modest traits", () => {
  const { brotherhood, seats, data } = loadStory();
  const reserved = new Set([
    ...Object.values(seats.ORIGINALS).map(c => c.name),
    ...Object.values(seats.HANDCRAFTED).map(c => c.name),
    data.LEADER.realName, "Livia", "Cassia", "Marcia",
  ]);
  const names = new Set();
  for (let i = 1; i <= 500; i++) {
    const p = brotherhood.generatePrisoner(i, [...names], "t" + i);
    assert.ok(p.name);
    assert.equal(reserved.has(p.name), false, p.name);
    if (i <= 40) assert.equal(names.has(p.name), false);
    assert.ok(p.trait);
    assert.ok(p.age >= 17 && p.age <= 60);
    names.add(p.name);
    /* No trait should be a huge power spike. */
    if (p.trait.heavyBonus) assert.ok(p.trait.heavyBonus <= 0.1);
    if (p.trait.hpBonus) assert.ok(p.trait.hpBonus <= 12);
  }
});

test("District flags, personal bonds and the Fallen summary agree across reloads",()=>{
  const {story:S}=loadStory();
  const s=S.getState();
  s.worldAct="IV";
  s.worldFlags={act3:true,act4:true};
  s.brotherhoodTrust.smith=3;
  s.characters.smith.bond=4;
  s.characters.healer.bond=3;
  S.save(s);
  const loaded=S.load();
  assert.ok(loaded.worldFlags.act3 && loaded.worldFlags.act4);
  const death=S.noteDeath({name:"Tullus",killedBy:"Varro",reachedVarroPhase2:true,rivalsKilled:2,rivalsSpared:1});
  const next=S.load();
  assert.equal(next.characters.smith.bond,1);
  assert.equal(next.characters.healer.bond,0);
  assert.equal(next.brotherhoodTrust.smith,3);
  assert.equal(next.lastDeathSummary.succession,death.succession);
  assert.equal(next.lastDeathSummary.reachedVarroPhase2,true);
  assert.equal(next.lastDeathSummary.rivalsSpared,1);
  assert.equal(next.lastDeathSummary.rivalsKilled,2);
});

test("A missing seat cannot bring a resolved rival back, even with incomplete champion history",()=>{
  const {story:S}=loadStory();
  S.announceBloodGames();
  S.applyAct4Fate("sabina",true);
  const s=S.getState();
  delete s.seats.needle;
  delete s.champions.sabina;
  delete s.champions.valeria;
  S.save(s);
  const restored=S.load();
  assert.equal(restored.seats.needle.occupantId,"valeria");
  assert.equal(restored.seats.needle.history.at(-1).championId,"valeria");
  assert.equal(restored.champions.sabina.alive,false);
  assert.ok(restored.champions.valeria.alive);
  assert.equal(S.load().seats.needle.history.length,restored.seats.needle.history.length);
});

test("A retired successor can neither change seats twice nor lose the final result in the Ledger",()=>{
  const {seats:T}=loadStory();
  const bag={champions:T.emptyChampionsRegistry(),seats:T.emptySeatsState(),outcomes:T.emptyOutcomes()};
  const losses=bag.champions.sabina.record.losses;
  T.resolveOriginalOutcome(bag,"sabina",false,1);
  assert.equal(bag.seats.needle.history[0].record.losses,losses+1);
  const first=T.replaceChampion(bag,"valeria",false,1);
  assert.equal(first.ok,true);
  assert.equal(bag.seats.needle.history[1].record.losses,bag.champions.valeria.record.losses);
  assert.equal(T.replaceChampion(bag,"valeria",true,2).ok,false);
  assert.equal(bag.seats.needle.occupantId,first.successorId);
});

test("Sub-second wins count for Fast Steel and the Yard, while the contract deadline is exclusive",()=>{
  const {story:S}=loadStory();
  const s=S.getState();
  s.runNumber=3;
  s.flags["mission-yard"]=s.flags["mission-tavern"]=true;
  s.missions.tavern.contractIdx=1;
  const win=seconds=>S.noteBout({won:true,seconds,hp:80,max:100,blood:true,tier:"provincial"});
  win(.75);
  assert.ok(s.missions.tavern.contractsDone.includes("fast-steel"));
  assert.equal(s.missions.yard.leaveSigned,true);
  s.missions.tavern.contractsDone=[];
  s.missions.tavern.contractIdx=1;
  win(45);
  assert.equal(s.missions.tavern.contractsDone.includes("fast-steel"),false);
});
