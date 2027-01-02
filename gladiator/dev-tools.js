/* Rome Wants Blood — Developer Tools Sandbox
   Loaded only when ?dev=1 / ?devtools=1 (or __RWB_DEV_FORCE__).
   Every UI control is a thin wrapper around window.RWBDev. */
(function (root) {
  "use strict";

  if (!root.__RWB_DEV_ACTIVE__ && !root.__RWB_DEV_FORCE__) return;

  var PREFIX = root.__RWB_DEV_PREFIX__ || "rwb_dev_sandbox_";
  var CP_PREFIX = root.__RWB_DEV_CP_PREFIX__ || (PREFIX + "cp_");
  var storage = root.__RWB_DEV_STORAGE__ || null;

  var SEAT_IDS = ["needle", "rat", "ironwall", "architect", "peacock", "goldenson"];
  var ORIGINAL_RIVALS = ["sabina", "titus", "decimus", "quintus", "drusus", "aurelius"];
  var HANDCRAFTED = ["valeria", "musca", "marius", "euclid", "cassian", "lucius"];
  var TOWN_NPCS = ["smith", "healer", "yard", "market", "tavern", "bookie", "leader"];
  var FATE_ORIGINALS = ["sabina", "titus", "decimus", "quintus", "aurelius"];

  var CHAMPION_CATALOG = [
    { id: "sabina", label: "Sabina · The Needle", group: "original" },
    { id: "titus", label: "Titus · The Rat", group: "original" },
    { id: "decimus", label: "Decimus · The Iron Wall", group: "original" },
    { id: "quintus", label: "Quintus · The Architect", group: "original" },
    { id: "drusus", label: "Drusus · The Peacock", group: "original" },
    { id: "aurelius", label: "Aurelius · The Golden Son", group: "original" },
    { id: "valeria", label: "Valeria · The Widow", group: "handcrafted" },
    { id: "musca", label: "Musca · The Fly", group: "handcrafted" },
    { id: "marius", label: "Marius · The Anvil", group: "handcrafted" },
    { id: "euclid", label: "Euclid · The Compass", group: "handcrafted" },
    { id: "cassian", label: "Cassian · The Script", group: "handcrafted" },
    { id: "lucius", label: "Lucius · The Heir", group: "handcrafted" },
    { id: "act5-executioner", label: "Rigged Executioner", group: "finale" },
    { id: "act5-varro", label: "Varro Phase 1", group: "finale" },
    { id: "varro-phase2", label: "Varro Phase 2 (spawn+reveal)", group: "finale" },
    { id: "ng-masked-ruler", label: "NG+ Masked Ruler", group: "finale" },
    { id: "procedural", label: "Fresh Procedural (needle)", group: "procedural" },
  ];

  /* ---------- helpers ---------- */
  function story() { return root.GS_STORY; }
  function career() { return root.GS_CAREER; }
  function seats() { return root.GS_SEATS; }
  function brotherhood() { return root.GS_BROTHERHOOD; }
  function hooks() { return root.__RWB_DEV_HOOKS__ || null; }
  function st() {
    var S = story();
    return S && S.getState ? S.getState() : null;
  }
  function saveStory(state) {
    var S = story();
    if (S && S.ensureCampaignDomains) S.ensureCampaignDomains(state || st());
    if (S && S.save) S.save(state || st());
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function createDevRun(opts) {
    var C = career();
    var run = C.createRun({
      name: opts.name || "Dev",
      hp: opts.hp != null ? opts.hp : 100,
      gold: opts.gold != null ? opts.gold : 500,
    });
    C.saveRun(run);
    story().beginCareer(run);
    return run;
  }

  function ensureRun() {
    var h = hooks();
    if (h && h.ensureCareer) return h.ensureCareer("Dev");
    return career().loadRun() || createDevRun({});
  }

  function patchFighter(changes,create=false) {
    // The fighter may be a disposable build, or a spectator with no purse.
    // Only edit a stored career directly when no live run owns the scene.
    const h = hooks();
    if (h?.snapshot().run) return h.patchRun(changes);
    const run = career().loadRun() || (create && ensureRun());
    if (!run) return false;
    career().saveRun(Object.assign(run,changes));
    return true;
  }

  function reloadGame(fight) {
    var h = hooks();
    if (h && h.reloadFromStorage) h.reloadFromStorage(fight);
    if (root.__RWB_DEV_UI__) root.__RWB_DEV_UI__.onReload();
  }

  function saveMeta(meta) {
    career().save(meta);
    var h = hooks();
    if (h && h.refreshMeta) h.refreshMeta();
  }

  function setActFlags(arenaAct, worldAct) {
    var state = st();
    if (!state) return;
    state.flags = state.flags || {};
    state.worldFlags = state.worldFlags || {};
    var order = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
    var a = String(arenaAct || "I").toUpperCase();
    var w = String(worldAct || a).toUpperCase();
    /* Clear ladder act flags then re-apply. */
    ["act3", "act4", "act5", "act5-crowned"].forEach(function (k) { delete state.flags[k]; });
    if (a === "II") {
      if ((state.prisonerNumber | 0) > 1) state.prisonerWins = Math.max(state.prisonerWins | 0, 2);
      else state.runNumber = Math.max(state.runNumber | 0, 3);
    }
    if (order[a] >= 3) state.flags.act3 = true;
    if (order[a] >= 4) state.flags.act4 = true;
    if (order[a] >= 5) state.flags.act5 = true;
    state.worldAct = w;
    if (order[w] >= 3) { state.worldFlags.act3 = true; state.flags["world-act3"] = true; }
    if (order[w] >= 4) { state.worldFlags.act4 = true; state.flags["world-act4"] = true; }
    if (order[w] >= 5) { state.worldFlags.act5 = true; state.flags["world-act5"] = true; }
    saveStory(state);
  }

  function unlockMissionsThrough(act) {
    var state = st();
    if (!state || !state.missions) return;
    var order = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
    var n = order[act] || 1;
    ["smith", "healer", "yard", "market", "tavern", "bookie"].forEach(function (id) {
      var m = state.missions[id];
      if (!m) return;
      if (n >= 2) m.unlocked = true;
      if (n >= 3) m.act3 = true;
      if (n >= 4) m.act4 = true;
      if (n >= 5) m.act5 = true;
    });
  }

  function resolveFate(rivalId, blood) {
    var S = story();
    if (S && S.applyAct4Fate) return S.applyAct4Fate(rivalId, !!blood);
    return null;
  }

  function resolveDrusus() {
    var S = story();
    if (S && S.resolveDrususDeath) return S.resolveDrususDeath();
    return resolveFate("drusus", true);
  }

  function bumpTrustBond(id, trust, personal) {
    var state = st();
    var B = brotherhood();
    if (!state) return;
    state.brotherhoodTrust = state.brotherhoodTrust || (B && B.emptyTrust ? B.emptyTrust() : {});
    state.personalBonds = state.personalBonds || (B && B.emptyPersonalBonds ? B.emptyPersonalBonds() : {});
    if (trust != null) state.brotherhoodTrust[id] = clamp(trust | 0, 0, 4);
    if (personal != null) state.personalBonds[id] = clamp(personal | 0, 0, 4);
    if (state.characters && state.characters[id] && personal != null) {
      state.characters[id].bond = clamp(personal | 0, 0, 4);
    }
  }

  /* ---------- smoke check ---------- */
  function runSmokeCheck() {
    var errors = [];
    var warnings = [];
    var state = st();
    var C = career();
    var T = seats();
    var S = story();

    if (!state) errors.push("No story state");
    if (!S) errors.push("GS_STORY missing");
    if (!C) errors.push("GS_CAREER missing");

    if (state) {
      if ((state.version | 0) < 13) warnings.push("story version < 13");
      if (!state.seats || !state.champions || !state.rivalOutcomes) {
        errors.push("Missing seats/champions/rivalOutcomes domains");
      } else if (T && T.validateSeats) {
        var fixed = T.validateSeats(state.seats, state.champions, state.rivalOutcomes);
        SEAT_IDS.forEach(function (seatId) {
          var occ = fixed.seats[seatId] && fixed.seats[seatId].occupantId;
          if (!occ) errors.push("Seat " + seatId + " has no occupant");
          else if (!fixed.champions[occ]) errors.push("Seat " + seatId + " occupant " + occ + " missing from registry");
          else {
            var meta = fixed.champions[occ];
            if (meta.alive === false || meta.retired === true) {
              errors.push("Seat " + seatId + " occupied by dead/retired " + occ);
            }
          }
        });
      }

      var arena = S.arenaAct ? S.arenaAct() : null;
      var world = S.worldAct ? S.worldAct() : null;
      if (!["I", "II", "III", "IV", "V"].includes(arena)) {
        errors.push("Invalid arenaAct: " + arena);
      }
      if (!world || ["I", "II", "III", "IV", "V"].indexOf(world) < 0) {
        errors.push("Invalid worldAct: " + world);
      }

      var rep = state.reputation || {};
      ["defiant", "pragmatic", "kind", "greedy"].forEach(function (k) {
        if (typeof rep[k] === "number" && Number.isNaN(rep[k])) errors.push("NaN reputation." + k);
      });

      var run = C && C.loadRun && C.loadRun();
      if (run) {
        ["hp", "gold", "fame", "str", "spd", "sta"].forEach(function (k) {
          if (typeof run[k] === "number" && Number.isNaN(run[k])) errors.push("NaN run." + k);
        });
        if (run.hp < 0) errors.push("run.hp < 0");
        if (run.gold < 0) warnings.push("run.gold < 0");
      }
    }

    if (!storage) errors.push("Sandbox storage unavailable");
    var h = hooks();
    if (h && h.snapshot && C && h.snapshot().meta.points !== C.load().points) {
      errors.push("Live Legend points disagree with the sandbox save");
    }

    var summary = errors.length
      ? ("FAIL · " + errors.length + " error(s), " + warnings.length + " warning(s)")
      : ("OK · " + warnings.length + " warning(s)");

    return { ok: errors.length === 0, errors: errors, warnings: warnings, summary: summary };
  }

  /* ---------- presets ---------- */
  var PRESETS = {
    act1_fresh: {
      id: "act1_fresh",
      label: "Act I · Bout 1",
      blurb: "Fresh prisoner, Act I climb.",
      apply: function () {
        resetCampaignBase();
        return { arenaAct: "I", bout: 1, prisoner: true };
      },
    },
    cage_opening: {
      id: "cage_opening",
      label: "Cage wagon · Cold open",
      blurb: "Play the night-road opening into Fight I.",
      apply: function () {
        resetCampaignBase();
        return { arenaAct: "I", bout: 1, opening: true };
      },
    },
    fight5_drusus: {
      id: "fight5_drusus",
      label: "Fight 5 · Drusus",
      blurb: "Mandatory Drusus kill encounter ready.",
      apply: function () {
        var run = resetCampaignBase({ name: "Dev Peacock", gold: 180, hp: 100 });
        setActFlags("II", "II");
        unlockMissionsThrough("II");
        run.wins = 4;
        ["sabina", "titus", "decimus", "quintus"].forEach(function (id) { run.beaten[id] = true; });
        career().saveRun(run);
        var state = st();
        state.prisonerWins = Math.max(state.prisonerWins | 0, 4);
        state.runNumber = Math.max(state.runNumber | 0, 5);
        ensureRivalMet("drusus");
        saveStory(state);
        return { fight: "drusus" };
      },
    },
    act3_foreshadow: {
      id: "act3_foreshadow",
      label: "Act III · Foreshadow",
      blurb: "Leader salute / glove beats unlocked.",
      apply: function () {
        resetCampaignBase({ name: "Dev Gilded", gold: 220, hp: 100 });
        setActFlags("III", "III");
        unlockMissionsThrough("III");
        var state = st();
        state.flags["gilded-salute"] = true;
        state.flags["left-glove"] = true;
        state.clues = state.clues || {};
        state.clues["gilded-salute"] = true;
        state.clues["left-glove"] = true;
        state.clues["high-box"] = true;
        bumpTrustBond("leader", 2, 1);
        saveStory(state);
        return { arenaAct: "III" };
      },
    },
    act4_blood_games: {
      id: "act4_blood_games",
      label: "Act IV · Blood Games",
      blurb: "Blood Games unlocked; rival rematches ready.",
      apply: function () {
        var run = resetCampaignBase({ name: "Dev Games", gold: 320, hp: 100 });
        setActFlags("IV", "IV");
        unlockMissionsThrough("IV");
        var S = story();
        if (S.announceBloodGames) S.announceBloodGames();
        FATE_ORIGINALS.forEach(function (id) { ensureRivalMet(id); });
        saveStory(st());
        run.wins = 6;
        career().saveRun(run);
        return { arenaAct: "IV", bloodGames: true };
      },
    },
    act4_rigged_dive: {
      id: "act4_rigged_dive",
      label: "Act IV · Rigged Dive",
      blurb: "Felix Fix ready to throw or refuse.",
      apply: function () {
        PRESETS.act4_blood_games.apply();
        var state = st();
        state.flags["felix-fix-accepted"] = true;
        state.flags["bookie-act4-the-fix"] = true;
        if (state.missions && state.missions.bookie) {
          state.missions.bookie.fixAccepted = true;
          state.missions.bookie.act4 = true;
        }
        delete state.flags["act4-fix-done"];
        delete state.flags["felix-betrayed"];
        saveStory(state);
        var run = career().loadRun();
        if (run && root.GS_BETTING && root.GS_BETTING.placeDive && career().card) {
          var card = career().card(run);
          var target = card && card[0];
          if (target) root.GS_BETTING.placeDive(run, target);
        }
        return { fixReady: !!(story().fixReady && story().fixReady()) };
      },
    },
    act5_executioner_allies: {
      id: "act5_executioner_allies",
      label: "Act V · Executioner (allies)",
      blurb: "Spared Sabina, Titus, Quintus, Aurelius.",
      apply: function () {
        resetCampaignBase({ name: "Dev Allies", gold: 400, hp: 100 });
        setActFlags("V", "V");
        unlockMissionsThrough("V");
        story().announceBloodGames && story().announceBloodGames();
        resolveFate("sabina", false);
        resolveFate("titus", false);
        resolveFate("quintus", false);
        resolveFate("aurelius", false);
        resolveDrusus();
        resolveFate("decimus", true);
        prepAct5Flags();
        return { fight: "act5-executioner", allies: true };
      },
    },
    act5_executioner_solo: {
      id: "act5_executioner_solo",
      label: "Act V · Executioner (solo)",
      blurb: "Killed rivals; Decimus keepsake path.",
      apply: function () {
        resetCampaignBase({ name: "Dev Solo", gold: 400, hp: 100 });
        setActFlags("V", "V");
        unlockMissionsThrough("V");
        story().announceBloodGames && story().announceBloodGames();
        FATE_ORIGINALS.forEach(function (id) { resolveFate(id, true); });
        resolveDrusus();
        prepAct5Flags();
        return { fight: "act5-executioner", allies: false };
      },
    },
    varro_phase1: {
      id: "varro_phase1",
      label: "Varro · Phase 1",
      blurb: "Executioner cleared; Varro P1 ready.",
      apply: function () {
        PRESETS.act5_executioner_allies.apply();
        var state = st();
        state.flags["act5-executioner-done"] = true;
        saveStory(state);
        return { fight: "act5-varro", phase: 1 };
      },
    },
    varro_phase2: {
      id: "varro_phase2",
      label: "Varro · Phase 2",
      blurb: "0%-HP reveal complete; Phase 2 unleashed.",
      apply: function () {
        PRESETS.varro_phase1.apply();
        return { fight: "act5-varro", phase: 2 };
      },
    },
    ng_plus_ruler: {
      id: "ng_plus_ruler",
      label: "NG+ · Masked Ruler",
      blurb: "Cycle 2; Rufus in Yard, Cassius at books.",
      apply: function () {
        resetCampaignBase({ name: "Helia Crown", gold: 500, hp: 100 });
        setActFlags("V", "V");
        unlockMissionsThrough("V");
        story().announceBloodGames && story().announceBloodGames();
        FATE_ORIGINALS.forEach(function (id) { resolveFate(id, false); });
        resolveDrusus();
        prepAct5Flags();
        var state = st();
        state.flags["act5-executioner-done"] = true;
        state.flags["act5-varro-defeated"] = true;
        state.flags["act5-crowned"] = true;
        state.flags["felix-fate-done"] = true;
        state.felixFate = "pit";
        state.fighterName = "Helia Crown";
        state.crownComplete = true;
        state.endings = { kaeso: true, livia: true, bran: true, nix: true, mara: true };
        state.hasSeenVarroReveal = true;
        saveStory(state);
        story().startNewCycle({ force: true });
        state = st();
        /* Ensure NG+ identities */
        state.bookieIdentity = state.bookieIdentity || "cassius";
        state.yardIdentity = state.yardIdentity || "rufus";
        state.previousCrownName = state.previousCrownName || "Helia Crown";
        state.flags["ng-plus"] = true;
        saveStory(state);
        var C = career();
        if (C && C.clearRun) C.clearRun();
        createDevRun({ name: "Dev Cycle2", gold: 80 });
        return {
          cycle: (st().cycleCount | 0) + 1,
          bookie: st().bookieIdentity,
          yard: st().yardIdentity,
          crown: st().previousCrownName,
        };
      },
    },
  };

  function ensureRivalMet(id) {
    var state = st();
    if (!state) return;
    state.rivals = state.rivals || {};
    if (!state.rivals[id]) {
      state.rivals[id] = {
        id: id, met: true, act: "", beaten: 1, spared: 0, romance: 0,
        mercyGrudge: false, notes: false, ending: "", seenBeats: [],
        lastFightRun: 1, recovering: false, fallen: false, fate: "", perk: "",
      };
    } else {
      state.rivals[id].met = true;
      state.rivals[id].beaten = Math.max(1, state.rivals[id].beaten | 0);
    }
  }

  function prepAct5Flags() {
    var state = st();
    // These fates are backstory. Their queued Act IV dialogue would otherwise
    // open over the new fight on the next town tick and freeze combat.
    state.pendingRivalBeat = null;
    state.flags = state.flags || {};
    state.flags.act4 = true;
    state.flags.act5 = true;
    state.flags["act4-fix-done"] = true;
    state.flags["house-cap-lifted"] = true;
    state.flags["felix-betrayed"] = true;
    state.flags["act5-trap-set"] = true;
    state.worldAct = "V";
    state.worldFlags = state.worldFlags || {};
    state.worldFlags.act5 = true;
    saveStory(state);
  }

  function resetCampaignBase(opts) {
    /* Build in sandbox saves first, keeping Legend and checkpoints. The story
       loader creates fresh campaign domains when there is no story save. */
    storage.rawRemove(storage.sandboxKey("gs-story-v1"));
    career().clearRun();
    story().load();
    if (opts) return createDevRun(opts);
    saveStory(st());
  }

  function spawnFight(fightId) {
    var h = hooks();
    if (h && h.startFight) return h.startFight(fightId);
    if (typeof root.__GS_SPAWN_RIVAL_FIGHT === "function") {
      ensureRun();
      var run = career().loadRun();
      if (run) {
        run.currentId = fightId;
        career().saveRun(run);
      }
      return root.__GS_SPAWN_RIVAL_FIGHT(fightId);
    }
    var run2 = ensureRun();
    if (run2) {
      run2.currentId = fightId;
      career().saveRun(run2);
    }
    return fightId;
  }

  function checkpointName(name, fallback) {
    return String(name || fallback).replace(/[^\w-]+/g, "_").slice(0, 48);
  }

  function checkpoint(name) {
    var h = hooks();
    return {
      v: 2, at: Date.now(), name: name,
      keys: storage.snapshotSandbox(),
      fight: h && h.captureFight ? h.captureFight() : null,
    };
  }

  // Loading and importing share one preflight. Never write an unchecked
  // import over a good slot or clear sandbox keys for an empty object.
  function checkCheckpoint(payload) {
    const keys = payload?.keys;
    const current = ["gs-run-v2","gs-story-v1","gs-legend-v2"];
    const progress = [...current,"gs-run-v1","gs-legend-v1"];
    // A genuine blank title snapshot still lists all current save keys.
    if (!keys || typeof keys !== "object" || Array.isArray(keys) ||
        (!progress.some(k=>keys[k] != null) && !current.every(k=>Object.hasOwn(keys,k)))) {
      throw Error("bad-payload");
    }
    let champions = {};
    for (const key of storage.gameKeys) {
      const raw = keys[key];
      if (raw == null) continue;
      if (typeof raw !== "string") throw Error("Invalid checkpoint entry " + key);
      if (key === "gs-music" || key === "gs-mute") continue;
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data) ||
          (key.startsWith("gs-run-") && typeof data.name !== "string")) {
        throw Error("Invalid checkpoint entry " + key);
      }
      if (key === "gs-story-v1") champions = data.champions || {};
    }
    if (payload.fight && !hooks()?.validFight(payload.fight,champions)) {
      throw Error("Invalid encounter. Checkpoint was not loaded.");
    }
  }

  function writeKeys(keys) {
    for (const key of storage.gameKeys) {
      const sk = storage.sandboxKey(key);
      if (keys[key] == null) storage.rawRemove(sk);
      else storage.rawSet(sk,keys[key]);
    }
  }

  function restoreCheckpoint(name,raw,importing) {
    // Fighters are mutable. Parse a private copy for the arena and keep
    // the original bytes for the slot and the caller's comparison.
    const payload = JSON.parse(raw);
    checkCheckpoint(payload);
    const before = checkpoint();
    try {
      writeKeys(payload.keys);
      story().load();
      reloadGame(payload.fight);
      const smoke = runSmokeCheck();
      if (!smoke.ok) throw Error(smoke.errors.join(" · "));
      if (importing) storage.rawSet(CP_PREFIX + name,raw);
      return {ok:true,name,fight:!!payload.fight,smoke};
    } catch (err) {
      writeKeys(before.keys);
      story().load();
      reloadGame(before.fight);
      throw err;
    }
  }

  function setOverride(flag, action, on) {
    api._flags[flag] = !!on;
    if (root.document) root.document.querySelectorAll('[data-dev="' + action + '"]').forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(!!on));
    });
    return !!on;
  }

  /* ---------- public API ---------- */
  var api = {
    version: 1,
    active: true,
    prefix: PREFIX,

    /* Combat */
    setGodMode: function (on) {
      var h = hooks();
      if (h && h.setGodMode) h.setGodMode(!!on);
      return setOverride("godMode", "god-mode", on);
    },
    setUnlimitedStamina: function (on) {
      var h = hooks();
      if (h && h.setUnlimitedStamina) h.setUnlimitedStamina(!!on);
      return setOverride("unlimitedStamina", "unlimited-stamina", on);
    },
    setAutoWin: function (on) {
      var h = hooks();
      if (h && h.setAutoWin) h.setAutoWin(!!on);
      return setOverride("autoWin", "auto-win", on);
    },
    instantWin: function () {
      var h = hooks();
      if (h && h.instantWin) return h.instantWin();
      if (root.__GS_DEBUG && root.__GS_DEBUG.forceWinJudge) return root.__GS_DEBUG.forceWinJudge();
      return false;
    },
    instantDefeat: function () {
      var h = hooks();
      if (h && h.instantDefeat) return h.instantDefeat();
      if (root.__GS_DEBUG && root.__GS_DEBUG.forceLossJudge) return root.__GS_DEBUG.forceLossJudge();
      return false;
    },
    listWeapons: function () {
      return Object.values(career().WEAPONS).map(function (w) {
        return { id:w.id, name:w.name, style:w.style };
      });
    },
    equipWeapon: function (id, refit) {
      var h = hooks();
      refit = refit || "standard";
      if (!h || !h.equipWeapon(id, refit)) return {ok:false,reason:"Pick a valid weapon in a career or prisoner bout."};
      return {ok:true,weapon:id,refit:refit};
    },
    setStats: function (patch) {
      patch = patch || {};
      var h = hooks();
      const changes = {};
      for (const key of ["gold","fame"]) {
        if (patch[key] != null) changes[key] = Math.max(0,patch[key] | 0);
      }
      if (h) {
        if (patch.maxHp != null) h.setPlayerMaxHp(patch.maxHp);
        if (patch.hp != null) {
          const hp = h.setPlayerHp(patch.hp);
          if (h.snapshot().mode === "hub") changes.hp = Math.max(1,hp);
        }
        if (patch.enemyHp != null) h.setEnemyHp(patch.enemyHp);
        if (patch.hype != null) h.setHype(patch.hype);
      } else if (patch.hp != null) changes.hp = patch.hp | 0;
      if (Object.keys(changes).length) patchFighter(changes);
      var meta = career() && career().load && career().load();
      if (patch.legend != null && meta) {
        meta.points = Math.max(0, patch.legend | 0);
        saveMeta(meta);
      }
      return api.getState();
    },
    triggerVerdict: function (kind) {
      var blood = String(kind || "").toLowerCase() !== "mercy";
      var h = hooks();
      if (h && h.triggerVerdict) return h.triggerVerdict(blood ? "blood" : "mercy");
      if (root.__GS_DEBUG && root.__GS_DEBUG.pickRivalFate) return root.__GS_DEBUG.pickRivalFate(blood);
      return { ok: false, reason: "no-hooks" };
    },

    /* Jump & Spawn */
    listPresets: function () {
      return Object.keys(PRESETS).map(function (id) {
        var p = PRESETS[id];
        return { id: p.id, label: p.label, blurb: p.blurb };
      });
    },
    loadPreset: function (presetId) {
      var p = PRESETS[presetId];
      if (!Object.prototype.hasOwnProperty.call(PRESETS, presetId)) return { ok: false, reason: "unknown-preset", id: presetId };
      if (!storage) return { ok: false, reason: "no-storage" };
      var result = p.apply();
      /* Nested presets share setup, but only the requested bout should start. */
      reloadGame();
      var h = hooks();
      if (result.opening && h && h.startOpening) h.startOpening();
      else if (result.prisoner && h) h.startPrisoner();
      if (result.fight && !spawnFight(result.fight)) return { ok: false, reason: "fight-not-started" };
      if (result.phase === 2) {
        if (!h) story().markVarroRevealSeen();
        else if (!h.forceVarroPhase2()) return { ok: false, reason: "phase-not-started" };
      }
      var smoke = runSmokeCheck();
      return { ok: smoke.ok, preset: presetId, result: result, smoke: smoke };
    },
    jumpTo: function (opts) {
      opts = opts || {};
      ensureRun();
      if (opts.worldAct || opts.arenaAct) {
        setActFlags(opts.arenaAct || opts.worldAct, opts.worldAct || opts.arenaAct);
        unlockMissionsThrough(opts.arenaAct || opts.worldAct || "I");
      }
      if (opts.bout != null) {
        var run = career().loadRun();
        if (run) {
          run.wins = Math.max(0, (opts.bout | 0) - 1);
          career().saveRun(run);
        }
      }
      if (opts.phase === 2) {
        var h = hooks();
        if (h && h.forceVarroPhase2) h.forceVarroPhase2();
      }
      return { ok: true, state: api.getState() };
    },
    listChampions: function () {
      return CHAMPION_CATALOG.slice();
    },
    spawnChampion: function (championIdOrProcedural) {
      var id = championIdOrProcedural;
      if (id === "procedural" || id === "proc") {
        var state = st();
        var T = seats();
        if (!state || !T || !T.generateProceduralChampion) return { ok: false, reason: "no-seats" };
        var bag = { seats: state.seats, champions: state.champions, outcomes: state.rivalOutcomes };
        /* Kill current needle occupant then mint procedural via replaceChampion. */
        var occ = state.seats.needle && state.seats.needle.occupantId;
        if (occ && occ !== "sabina") {
          var res = T.replaceChampion(bag, occ, true, state.prisonerNumber | 0, "dev-tools");
          state.seats = bag.seats;
          state.champions = bag.champions;
          state.rivalOutcomes = bag.outcomes;
          saveStory(state);
          if (res && res.ok) {
            spawnFight(res.successorId);
            return { ok: true, id: res.successorId, procedural: true };
          }
        }
        /* Resolve original then replace successor to force procedural. */
        if (story().announceBloodGames) story().announceBloodGames();
        resolveFate("sabina", true);
        state = st();
        bag = { seats: state.seats, champions: state.champions, outcomes: state.rivalOutcomes };
        var valeria = state.seats.needle && state.seats.needle.occupantId;
        var res2 = T.replaceChampion(bag, valeria, true, state.prisonerNumber | 0, "dev-tools");
        state.seats = bag.seats;
        state.champions = bag.champions;
        state.rivalOutcomes = bag.outcomes;
        saveStory(state);
        if (res2 && res2.ok) {
          spawnFight(res2.successorId);
          return { ok: true, id: res2.successorId, procedural: true };
        }
        return { ok: false, reason: "proc-failed" };
      }
      if (id === "varro-phase2") {
        return api.loadPreset("varro_phase2");
      }
      if (id === "ng-masked-ruler") {
        api.loadPreset("ng_plus_ruler");
        setActFlags("V", "V");
        prepAct5Flags();
        var s = st();
        s.flags["act5-executioner-done"] = true;
        saveStory(s);
        spawnFight("act5-varro");
        return { ok: true, id: "act5-varro", masked: true };
      }
      if (HANDCRAFTED.indexOf(id) >= 0) {
        /* Ensure successor occupies seat. */
        var seatMap = {
          valeria: "sabina", musca: "titus", marius: "decimus",
          euclid: "quintus", cassian: "drusus", lucius: "aurelius",
        };
        if (story().announceBloodGames) story().announceBloodGames();
        if (id === "cassian") resolveDrusus();
        else resolveFate(seatMap[id], true);
      }
      spawnFight(id);
      return { ok: true, id: id };
    },

    /* World & Cast */
    setSeat: function (seatId, opts) {
      opts = opts || {};
      var state = st();
      var T = seats();
      if (!state || !T || SEAT_IDS.indexOf(seatId) < 0) return { ok: false, reason: "bad-seat" };
      var seat = T.SEATS[seatId];
      var original = seat.originalId;
      var status = String(opts.status || "alive").toLowerCase();
      var occupant = opts.occupant || "original";

      if (occupant === "original" || occupant === original) {
        /* Reset this seat to original if possible. */
        state.seats[seatId].occupantId = original;
        if (!state.champions[original] && T.ORIGINALS[original]) {
          state.champions[original] = Object.assign({}, T.ORIGINALS[original], {
            alive: true, retired: false,
            record: Object.assign({}, T.ORIGINALS[original].authoredRecord),
            prisonersKilled: 0,
          });
        }
        if (state.rivalOutcomes[original]) {
          state.rivalOutcomes[original] = {
            status: "unresolved", byPrisoner: 0, successorId: "", resolvedAt: 0, rewardGranted: false,
          };
        }
        if (state.champions[original]) {
          state.champions[original].alive = true;
          state.champions[original].retired = false;
        }
      } else if (occupant === "handcrafted" || occupant === seat.successorId || HANDCRAFTED.indexOf(occupant) >= 0) {
        var hid = occupant === "handcrafted" ? seat.successorId : occupant;
        if (story().announceBloodGames) story().announceBloodGames();
        /* Default succession path kills the original unless status is explicitly "spared". */
        var bloodOriginal = status !== "spared";
        if (original === "drusus") resolveDrusus();
        else if (state.rivalOutcomes[original] && state.rivalOutcomes[original].status === "unresolved") {
          resolveFate(original, bloodOriginal);
        }
        state = st();
        state.seats[seatId].occupantId = hid;
      } else if (occupant === "procedural" || String(occupant).indexOf("proc-") === 0) {
        if (story().announceBloodGames) story().announceBloodGames();
        if (state.rivalOutcomes[original] && state.rivalOutcomes[original].status === "unresolved") {
          if (original === "drusus") resolveDrusus();
          else resolveFate(original, true);
        }
        state = st();
        var bag = { seats: state.seats, champions: state.champions, outcomes: state.rivalOutcomes };
        var cur = state.seats[seatId].occupantId;
        if (cur && T.replaceChampion) {
          T.replaceChampion(bag, cur, true, state.prisonerNumber | 0, "dev-seat");
          state.seats = bag.seats;
          state.champions = bag.champions;
          state.rivalOutcomes = bag.outcomes;
        }
      } else {
        state.seats[seatId].occupantId = occupant;
      }

      if (status === "killed" || status === "spared") {
        state = st();
        var occ2 = state.seats[seatId].occupantId;
        if (occ2 && state.champions[occ2]) {
          if (status === "killed") {
            state.champions[occ2].alive = false;
            state.champions[occ2].retired = false;
          } else {
            state.champions[occ2].alive = true;
            state.champions[occ2].retired = true;
          }
        }
      }

      state = st();
      if (T.validateSeats) {
        var fixed = T.validateSeats(state.seats, state.champions, state.rivalOutcomes);
        state.seats = fixed.seats;
        state.champions = fixed.champions;
        state.rivalOutcomes = fixed.outcomes;
      }
      saveStory(state);
      return { ok: true, seatId: seatId, occupant: state.seats[seatId].occupantId };
    },

    setRelationship: function (npcOrRivalId, opts) {
      opts = opts || {};
      var state = st();
      if (!state) return { ok: false };
      if (opts.trust != null || opts.personalBond != null) {
        bumpTrustBond(npcOrRivalId, opts.trust, opts.personalBond);
      }
      if (opts.romance != null && npcOrRivalId === "sabina") {
        ensureRivalMet("sabina");
        state = st();
        state.rivals.sabina.romance = clamp(opts.romance | 0, 0, 3);
        if ((opts.romance | 0) > 0) {
          state.romancePartnerId = "sabina";
          state.romancePrisonerId = state.prisoner && state.prisoner.id || ("p" + (state.prisonerNumber | 0));
        } else {
          state.romancePartnerId = "";
          state.romancePrisonerId = "";
        }
      }
      if (opts.griefCooldown != null) {
        state = st();
        state.sabinaGriefCooldown = Math.max(0, opts.griefCooldown | 0);
        if (state.sabinaGriefCooldown > 0) state.flags["sabina-mourning"] = true;
      }
      saveStory(st());
      return { ok: true, id: npcOrRivalId };
    },

    setPersonality: function (traits) {
      traits = traits || {};
      var state = st();
      if (!state) return { ok: false };
      state.reputation = state.reputation || { defiant: 0, pragmatic: 0, kind: 0, greedy: 0 };
      ["defiant", "pragmatic", "kind", "greedy"].forEach(function (k) {
        if (traits[k] != null) state.reputation[k] = Math.max(0, traits[k] | 0);
      });
      saveStory(state);
      return { ok: true, reputation: Object.assign({}, state.reputation) };
    },

    simulateDeaths: function (count) {
      count = Math.max(1, count | 0);
      ensureRun();
      var results = [];
      for (var i = 0; i < count; i++) {
        var state = st();
        var name = (state && state.prisoner && state.prisoner.name) || (state && state.fighterName) || ("Dev#" + i);
        var summary = story().noteDeath({
          name: name,
          wins: (state && state.prisonerWins) | 0,
          cause: "dev-tools simulateDeaths",
          opponent: "the sand",
        });
        results.push(summary);
        /* Refresh run for next prisoner. */
        var C = career();
        if (C) {
          if (C.clearRun) C.clearRun();
          var run = C.createRun({ name: "Prisoner Dev", hp: 100, gold: 40 });
          if (C.saveRun) C.saveRun(run);
          if (story().beginCareer) story().beginCareer(run);
        }
      }
      reloadGame();
      return { ok: true, count: count, last: results[results.length - 1], fallen: (st().fallenPrisoners || []).length };
    },

    startNewGamePlus: function (options) {
      options = options || {};
      var state = st();
      if (!state) return { ok: false };
      if (options.fighterName) state.fighterName = options.fighterName;
      if (options.felixFate) state.felixFate = options.felixFate;
      state.crownComplete = true;
      state.flags = state.flags || {};
      state.flags["act5-crowned"] = true;
      state.flags["felix-fate-done"] = true;
      state.endings = Object.assign({ kaeso: true, livia: true, bran: true, nix: true, mara: true }, options.endings || {});
      saveStory(state);
      var ok = story().startNewCycle({ force: true });
      if (options.bookieIdentity) { st().bookieIdentity = options.bookieIdentity; }
      if (options.yardIdentity) { st().yardIdentity = options.yardIdentity; }
      if (options.previousCrownName) { st().previousCrownName = options.previousCrownName; }
      saveStory(st());
      var C = career();
      if (C && C.clearRun) C.clearRun();
      createDevRun({ name: options.newName || "NG+ Dev", gold: 80 });
      reloadGame();
      return { ok: !!ok, cycle: (st().cycleCount | 0) + 1, state: api.getState() };
    },

    /* Scenes */
    listScenes: function () {
      var out = [];
      var data = root.GS_STORY_DATA;
      if (data && data.BEATS) {
        Object.keys(data.BEATS).forEach(function (id) {
          var b = data.BEATS[id];
          out.push({ id: id, type: "beat", who: b.who || b.char || "", title: b.title || id });
        });
      }
      if (story() && story().listStreetEvents) {
        story().listStreetEvents().forEach(function (ev) {
          var id = typeof ev === "string" ? ev : (ev && ev.id);
          if (id) out.push({ id: id, type: "street", title: id });
        });
      }
      [
        { id: "blood-games-announce", type: "system", title: "Announce Blood Games" },
        { id: "crown-finale", type: "system", title: "Trigger Crown Finale" },
        { id: "crown-epilogue", type: "system", title: "Paint Crown Epilogue" },
        { id: "act5-accession", type: "system", title: "Act V Accession" },
      ].forEach(function (x) { out.push(x); });
      return out;
    },
    triggerScene: function (sceneId) {
      var S = story();
      if (!S) return { ok: false };
      if (sceneId === "blood-games-announce") return { ok: !!S.announceBloodGames(), id: sceneId };
      if (sceneId === "crown-finale") return { ok: !!S.triggerCrownFinale({}), id: sceneId };
      if (sceneId === "crown-epilogue") {
        if (S.paintCrownEpilogue) S.paintCrownEpilogue();
        return { ok: true, id: sceneId };
      }
      if (sceneId === "act5-accession") return { ok: !!S.beginAct5Accession({}), id: sceneId };
      if (String(sceneId).indexOf("event-") === 0) {
        return { ok: !!S.triggerStreetEvent(sceneId), id: sceneId };
      }
      return { ok: !!S.forceBeat(sceneId), id: sceneId };
    },

    /* Checkpoints & State */
    saveCheckpoint: function (name) {
      name = checkpointName(name,"quick");
      if (!storage) return { ok: false, reason: "no-storage" };
      try {
        var payload = checkpoint(name);
        storage.rawSet(CP_PREFIX + name, JSON.stringify(payload));
        return { ok: true, name: name, fight: !!payload.fight };
      } catch (err) {
        return { ok: false, reason: err.message };
      }
    },
    loadCheckpoint: function (name) {
      name = checkpointName(name,"quick");
      if (!storage) return { ok: false, reason: "no-storage" };
      var raw = storage.rawGet(CP_PREFIX + name);
      if (!raw) return { ok: false, reason: "missing" };
      try {
        return restoreCheckpoint(name,raw,false);
      } catch (err) {
        return { ok: false, reason: String(err && err.message || err) };
      }
    },
    deleteCheckpoint: function (name) {
      name = checkpointName(name,"");
      if (!storage || !name) return { ok: false };
      storage.rawRemove(CP_PREFIX + name);
      return { ok: true, name: name };
    },
    listCheckpoints: function () {
      if (!storage) return [];
      return storage.listSandboxKeys()
        .filter(function (k) { return k.indexOf(CP_PREFIX) === 0; })
        .map(function (k) {
          var name = k.slice(CP_PREFIX.length);
          var raw = storage.rawGet(k);
          var at = 0;
          try { at = JSON.parse(raw).at || 0; } catch (err) { /* ignore */ }
          return { name: name, at: at };
        });
    },
    exportCheckpoint: function (name) {
      name = checkpointName(name,"quick");
      if (!storage) return null;
      var raw = storage.rawGet(CP_PREFIX + name);
      if (!raw) {
        /* Export current sandbox as unnamed blob. */
        return JSON.stringify(checkpoint(name), null, 2);
      }
      try { return JSON.stringify(JSON.parse(raw), null, 2); } catch (err) { return raw; }
    },
    importCheckpoint: function (name, json) {
      name = checkpointName(name,"import");
      if (!storage) return { ok: false };
      try {
        const data = typeof json === "string" ? JSON.parse(json) : json;
        return restoreCheckpoint(name,JSON.stringify({ ...data, name, at:Date.now() }),true);
      } catch (err) {
        return { ok: false, reason: String(err && err.message || err) };
      }
    },

    cloneRealSaveToSandbox: function () {
      if (!storage) return { ok: false, reason: "no-storage" };
      var before = storage.snapshotReal();
      var copied = storage.cloneRealToSandbox();
      if (story() && story().load) story().load();
      reloadGame();
      var untouched = storage.realUntouched(before);
      return { ok: untouched.ok, copied: copied, realUntouched: untouched, smoke: runSmokeCheck() };
    },
    resetSandbox: function () {
      if (!storage) return { ok: false, reason: "no-storage" };
      var before = storage.snapshotReal();
      var removed = storage.resetSandbox();
      api.setGodMode(false);
      api.setUnlimitedStamina(false);
      api.setAutoWin(false);
      if (story() && story().load) story().load();
      reloadGame();
      var untouched = storage.realUntouched(before);
      return { ok: untouched.ok, removed: removed, realUntouched: untouched };
    },

    getState: function () {
      var state = st();
      var run = career() && career().loadRun && career().loadRun();
      var meta = career() && career().load && career().load();
      var h = hooks() && hooks().snapshot && hooks().snapshot();
      var S = story();
      return {
        meta: {
          legendPoints: meta && meta.points | 0,
          owned: meta && meta.owned || null,
          hallLen: meta && meta.hall && meta.hall.length | 0,
          cycleCount: state && state.cycleCount | 0,
          previousCrownName: state && state.previousCrownName || "",
          bookieIdentity: state && state.bookieIdentity || "",
          yardIdentity: state && state.yardIdentity || "",
          hasSeenVarroReveal: !!(state && state.hasSeenVarroReveal),
        },
        campaign: {
          worldAct: S && S.worldAct && S.worldAct(),
          arenaAct: S && S.arenaAct && S.arenaAct(),
          bloodGames: state && state.bloodGames || null,
          seats: state && state.seats || null,
          rivalOutcomes: state && state.rivalOutcomes || null,
          brotherhoodTrust: state && state.brotherhoodTrust || null,
          barracksLevel: state && state.brotherhood && state.brotherhood.barracksLevel | 0,
          fallenWall: state && state.fallenPrisoners && state.fallenPrisoners.length | 0,
          flags: state && state.flags || null,
        },
        prisoner: {
          identity: state && state.prisoner || null,
          number: state && state.prisonerNumber | 0,
          wins: state && state.prisonerWins | 0,
          personalBonds: state && state.personalBonds || null,
          romancePartnerId: state && state.romancePartnerId || "",
          reputation: state && state.reputation || null,
          run: run ? {
            name: run.name, gold: run.gold, fame: run.fame, hp: run.hp,
            wins: run.wins, currentId: run.currentId || null,
          } : null,
        },
        live: h || null,
      };
    },

    patchState: function (domain, partialObject) {
      partialObject = partialObject || {};
      var state = st();
      if (!state) return { ok: false };
      if (domain === "meta") {
        var meta = career().load();
        if (partialObject.legendPoints != null) meta.points = partialObject.legendPoints | 0;
        if (partialObject.cycleCount != null) state.cycleCount = partialObject.cycleCount | 0;
        if (partialObject.previousCrownName != null) state.previousCrownName = String(partialObject.previousCrownName);
        if (partialObject.bookieIdentity != null) state.bookieIdentity = String(partialObject.bookieIdentity);
        if (partialObject.yardIdentity != null) state.yardIdentity = String(partialObject.yardIdentity);
        if (partialObject.hasSeenVarroReveal != null) state.hasSeenVarroReveal = !!partialObject.hasSeenVarroReveal;
        saveMeta(meta);
        saveStory(state);
      } else if (domain === "campaign") {
        if (partialObject.worldAct || partialObject.arenaAct) {
          setActFlags(partialObject.arenaAct || partialObject.worldAct, partialObject.worldAct || partialObject.arenaAct);
        }
        if (partialObject.bloodGames != null) {
          state = st();
          if (partialObject.bloodGames === true || (partialObject.bloodGames && partialObject.bloodGames.announced)) {
            story().announceBloodGames && story().announceBloodGames();
          } else {
            state.bloodGames = { announced: false, districtAck: false };
            delete state.flags["blood-games"];
            delete state.flags["blood-games-announced"];
            saveStory(state);
          }
        }
        if (partialObject.flags && typeof partialObject.flags === "object") {
          state = st();
          Object.assign(state.flags, partialObject.flags);
          saveStory(state);
        }
      } else if (domain === "prisoner") {
        if (partialObject.reputation) api.setPersonality(partialObject.reputation);
        if (partialObject.personalBonds) {
          Object.keys(partialObject.personalBonds).forEach(function (id) {
            bumpTrustBond(id, null, partialObject.personalBonds[id]);
          });
          saveStory(st());
        }
        if (partialObject.run && !patchFighter(partialObject.run,true)) return {ok:false, reason:"no-fighter"};
        if (partialObject.wins != null) {
          st().prisonerWins = partialObject.wins | 0;
          saveStory(st());
        }
      } else {
        return { ok: false, reason: "bad-domain" };
      }
      return { ok: true, state: api.getState(), smoke: runSmokeCheck() };
    },

    runSmokeCheck: runSmokeCheck,

    /* Internals exposed for tests / agents */
    _flags: { godMode: false, unlimitedStamina: false, autoWin: false },
    _presets: PRESETS,
    _storage: storage,
  };

  root.RWBDev = api;

  /* ---------- UI ---------- */
  function $(id) { return root.document.getElementById(id); }

  function status(el, msg, kind) {
    if (!el) return;
    el.textContent = typeof msg === "string" ? msg : JSON.stringify(msg, null, 2);
    el.className = "rwb-dev-status" + (kind ? " " + kind : "");
  }

  function bindAction(node, action, fn) {
    if (!node) return;
    node.setAttribute("data-dev", action);
    node.addEventListener("click", function (ev) {
      ev.preventDefault();
      try {
        var result = fn();
        if (root.__RWB_DEV_UI__ && root.__RWB_DEV_UI__.onAction) {
          root.__RWB_DEV_UI__.onAction(action, result);
        }
      } catch (err) {
        console.error("[RWBDev]", action, err);
        if (root.__RWB_DEV_UI__ && root.__RWB_DEV_UI__.onError) {
          root.__RWB_DEV_UI__.onError(action, err);
        }
      }
    });
  }

  function buildUI() {
    if (!root.document || !root.document.body) return;
    if ($("rwb-dev-badge")) return;

    var badge = root.document.createElement("button");
    badge.type = "button";
    badge.id = "rwb-dev-badge";
    badge.setAttribute("data-dev", "toggle-drawer");
    badge.innerHTML = '<span class="dot" aria-hidden="true"></span>DEV SANDBOX';
    badge.setAttribute("aria-expanded", "false");
    badge.setAttribute("aria-controls", "rwb-dev-drawer");
    badge.title = "Toggle Dev Tools (` or F9)";

    var quick = root.document.createElement("div");
    quick.id = "rwb-dev-quickbar";
    quick.innerHTML = [
      '<button type="button" data-dev="god-mode" title="God Mode">GOD</button>',
      '<button type="button" data-dev="auto-win" title="Auto-Win">AUTO</button>',
      '<button type="button" data-dev="instant-win" title="Instant Win" class="ok">WIN</button>',
      '<button type="button" data-dev="instant-defeat" title="Instant Die" class="danger">DIE</button>',
      '<button type="button" data-dev="quick-save" title="Quick Save">QS</button>',
      '<button type="button" data-dev="quick-load" title="Quick Load">QL</button>',
    ].join("");

    var drawer = root.document.createElement("aside");
    drawer.id = "rwb-dev-drawer";
    drawer.setAttribute("aria-label", "Rome Wants Blood Dev Tools");
    drawer.innerHTML = [
      '<div class="rwb-dev-head">',
      '  <div><h2>RWB Dev Tools</h2><p>Sandbox · window.RWBDev · ` / F9</p></div>',
      '  <button type="button" class="rwb-dev-close" data-dev="toggle-drawer" aria-label="Close">×</button>',
      '</div>',
      '<div id="rwb-dev-tabs" role="tablist">',
      '  <button type="button" role="tab" aria-selected="true" data-tab="combat">Combat</button>',
      '  <button type="button" role="tab" aria-selected="false" data-tab="jump">Jump &amp; Spawn</button>',
      '  <button type="button" role="tab" aria-selected="false" data-tab="world">World &amp; Cast</button>',
      '  <button type="button" role="tab" aria-selected="false" data-tab="scenes">Scenes</button>',
      '  <button type="button" role="tab" aria-selected="false" data-tab="state" title="Checkpoints">Checkpoints</button>',
      '</div>',
      '<div id="rwb-dev-body">',
      '  <section class="rwb-dev-section is-active" data-section="combat"></section>',
      '  <section class="rwb-dev-section" data-section="jump"></section>',
      '  <section class="rwb-dev-section" data-section="world"></section>',
      '  <section class="rwb-dev-section" data-section="scenes"></section>',
      '  <section class="rwb-dev-section" data-section="state"></section>',
      '</div>',
    ].join("");

    root.document.body.appendChild(badge);
    root.document.body.appendChild(quick);
    root.document.body.appendChild(drawer);

    fillCombat(drawer.querySelector('[data-section="combat"]'));
    fillJump(drawer.querySelector('[data-section="jump"]'));
    fillWorld(drawer.querySelector('[data-section="world"]'));
    fillScenes(drawer.querySelector('[data-section="scenes"]'));
    fillState(drawer.querySelector('[data-section="state"]'));

    var open = false;
    function syncLiveStats() {
      var snap = hooks() && hooks().snapshot && hooks().snapshot();
      var run = snap && snap.run || (career() && career().loadRun && career().loadRun());
      var meta = snap && snap.meta || (career() && career().load && career().load());
      var player = snap && snap.player;
      var enemy = snap && snap.enemy;
      var values = {
        hp: player ? Math.round(player.hp) : (run && run.hp != null ? run.hp | 0 : ""),
        maxHp: player ? Math.round(player.hpMax) : "",
        enemyHp: enemy ? Math.round(enemy.hp) : "",
        hype: snap && snap.hype != null ? Math.round(snap.hype) : "",
        gold: run && run.gold != null ? run.gold | 0 : "",
        fame: run && run.fame != null ? run.fame | 0 : "",
        legend: meta && meta.points != null ? meta.points | 0 : "",
      };
      drawer.querySelectorAll("[data-stat]").forEach(function (input) {
        var key = input.getAttribute("data-stat");
        var value = values[key];
        input.value = value === "" || value == null ? "" : String(value);
        if (key === "legend") input.placeholder = String(meta && meta.points != null ? meta.points | 0 : "");
      });
    }
    function setOpen(next) {
      const closing = open && !next;
      open = !!next;
      drawer.inert = !open;
      drawer.classList.toggle("is-open", open);
      quick.classList.toggle("is-visible", !open);
      badge.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) syncLiveStats();
      if (closing) badge.focus({preventScroll:true});
    }
    setOpen(false);

    function toggle() { setOpen(!open); }

    badge.addEventListener("click", toggle);
    drawer.querySelector(".rwb-dev-close").addEventListener("click", toggle);

    drawer.querySelectorAll("#rwb-dev-tabs button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tab = btn.getAttribute("data-tab");
        drawer.querySelectorAll("#rwb-dev-tabs button").forEach(function (b) {
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        drawer.querySelectorAll(".rwb-dev-section").forEach(function (sec) {
          sec.classList.toggle("is-active", sec.getAttribute("data-section") === tab);
        });
      });
    });

    root.document.addEventListener("keydown", function (ev) {
      if (ev.key === "`" || ev.key === "F9") {
        if (ev.target && /input|textarea|select/i.test(ev.target.tagName)) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (!ev.repeat) toggle();
      } else if (ev.key === "Escape" && open && (drawer.contains(ev.target) || ev.target === badge)) {
        ev.preventDefault();
        ev.stopPropagation();
        setOpen(false);
      } else if ((ev.key === " " || ev.key === "Enter") &&
                 (drawer.contains(ev.target) || quick.contains(ev.target) || ev.target === badge)) {
        // Closing the drawer leaves focus on the badge. Keep Space available
        // for combat even if a quick action was the last thing clicked.
        if (!open && ev.key === " " && ["intro","fight"].includes(hooks()?.snapshot().mode)) return;
        ev.stopPropagation();
      }
    });

    /* Quick bar */
    bindAction(quick.querySelector('[data-dev="god-mode"]'), "god-mode", function () { return api.setGodMode(!api._flags.godMode); });
    bindAction(quick.querySelector('[data-dev="auto-win"]'), "auto-win", function () { return api.setAutoWin(!api._flags.autoWin); });
    bindAction(quick.querySelector('[data-dev="instant-win"]'), "instant-win", function () { return api.instantWin(); });
    bindAction(quick.querySelector('[data-dev="instant-defeat"]'), "instant-defeat", function () { return api.instantDefeat(); });
    bindAction(quick.querySelector('[data-dev="quick-save"]'), "quick-save", function () { return api.saveCheckpoint("quick"); });
    bindAction(quick.querySelector('[data-dev="quick-load"]'), "quick-load", function () { return api.loadCheckpoint("quick"); });

    root.__RWB_DEV_UI__ = {
      toggle: toggle,
      setOpen: setOpen,
      syncLiveStats: syncLiveStats,
      onReload: function () {
        // Refresh Live Stats from the active fighter so Apply matches the bout.
        syncLiveStats();
        var inspector = $("rwb-dev-state-json");
        if (inspector && inspector.value) {
          inspector.value = JSON.stringify(api.getState()[$("rwb-dev-domain").value], null, 2);
        }
      },
      onAction: function (action, result) {
        var log = $("rwb-dev-log");
        if (log) status(log, action + " → " + (result && result.summary ? result.summary : JSON.stringify(result)), result && result.ok === false ? "err" : "ok");
        if (open) syncLiveStats();
      },
      onError: function (action, err) {
        var log = $("rwb-dev-log");
        if (log) status(log, action + " ERROR: " + err, "err");
      },
    };
  }

  function el(html) {
    var d = root.document.createElement("div");
    d.innerHTML = html;
    return d;
  }

  function fillCombat(section) {
    section.appendChild(el("<h3>Toggles</h3>").firstChild);
    var row = root.document.createElement("div");
    row.className = "rwb-dev-row";
    row.innerHTML = [
      '<button type="button" class="rwb-dev-btn" data-dev="god-mode">God Mode</button>',
      '<button type="button" class="rwb-dev-btn" data-dev="unlimited-stamina">Unlimited Stamina</button>',
      '<button type="button" class="rwb-dev-btn" data-dev="auto-win">Auto-Win</button>',
    ].join("");
    section.appendChild(row);

    section.appendChild(el("<h3>Instant</h3>").firstChild);
    var row2 = root.document.createElement("div");
    row2.className = "rwb-dev-row";
    row2.innerHTML = [
      '<button type="button" class="rwb-dev-btn ok" data-dev="instant-win">Instant Win</button>',
      '<button type="button" class="rwb-dev-btn danger" data-dev="instant-defeat">Instant Die</button>',
      '<button type="button" class="rwb-dev-btn" data-dev="verdict-blood">Verdict · Blood</button>',
      '<button type="button" class="rwb-dev-btn" data-dev="verdict-mercy">Verdict · Mercy</button>',
    ].join("");
    section.appendChild(row2);

    var armory = root.document.createElement("div");
    armory.className = "rwb-dev-row";
    armory.innerHTML = '<label class="rwb-dev-field"><span>Weapon</span><select id="rwb-weapon"></select></label>' +
      '<label class="rwb-dev-field"><span>Refit</span><select id="rwb-refit"></select></label>' +
      '<button type="button" class="rwb-dev-btn primary" data-dev="equip-weapon">Equip</button>';
    var weapon = armory.querySelector("#rwb-weapon");
    var refit = armory.querySelector("#rwb-refit");
    api.listWeapons().forEach(function (w) {weapon.add(new Option(w.name,w.id));});
    Object.entries(root.GS_ARMORY.refits).forEach(function (pair) {refit.add(new Option(pair[1].name,pair[0]));});
    bindAction(armory.querySelector("button"), "equip-weapon", function () {
      return api.equipWeapon(weapon.value,refit.value);
    });
    section.appendChild(armory);

    section.appendChild(el("<h3>Live Stats</h3>").firstChild);
    var fields = root.document.createElement("div");
    fields.className = "rwb-dev-row";
    fields.innerHTML = ["hp", "maxHp", "enemyHp", "hype", "gold", "fame", "legend"].map(function (k) {
      return '<label class="rwb-dev-field"><span>' + k + '</span><input data-stat="' + k + '" type="number"></label>';
    }).join("") + '<button type="button" class="rwb-dev-btn primary" data-dev="apply-stats">Apply</button>';
    section.appendChild(fields);

    var log = root.document.createElement("div");
    log.id = "rwb-dev-log";
    log.className = "rwb-dev-status";
    log.textContent = "Sandbox active. Real saves are untouched.";
    section.appendChild(log);

    bindAction(section.querySelector('[data-dev="god-mode"]'), "god-mode", function () {
      return api.setGodMode(!api._flags.godMode);
    });
    bindAction(section.querySelector('[data-dev="unlimited-stamina"]'), "unlimited-stamina", function () {
      return api.setUnlimitedStamina(!api._flags.unlimitedStamina);
    });
    bindAction(section.querySelector('[data-dev="auto-win"]'), "auto-win", function () {
      return api.setAutoWin(!api._flags.autoWin);
    });
    bindAction(section.querySelector('[data-dev="instant-win"]'), "instant-win", function () { return api.instantWin(); });
    bindAction(section.querySelector('[data-dev="instant-defeat"]'), "instant-defeat", function () { return api.instantDefeat(); });
    bindAction(section.querySelector('[data-dev="verdict-blood"]'), "verdict-blood", function () { return api.triggerVerdict("blood"); });
    bindAction(section.querySelector('[data-dev="verdict-mercy"]'), "verdict-mercy", function () { return api.triggerVerdict("mercy"); });
    bindAction(section.querySelector('[data-dev="apply-stats"]'), "apply-stats", function () {
      var patch = {};
      section.querySelectorAll("[data-stat]").forEach(function (input) {
        if (input.value !== "") patch[input.getAttribute("data-stat")] = Number(input.value);
      });
      return api.setStats(patch);
    });
  }

  function fillJump(section) {
    section.appendChild(el("<h3>Scenario Presets</h3>").firstChild);
    var grid = root.document.createElement("div");
    grid.className = "rwb-dev-preset-grid";
    api.listPresets().forEach(function (p) {
      var btn = root.document.createElement("button");
      btn.type = "button";
      btn.className = "rwb-dev-btn";
      btn.setAttribute("data-dev", "preset:" + p.id);
      btn.textContent = p.label;
      btn.title = p.blurb;
      bindAction(btn, "preset:" + p.id, function () { return api.loadPreset(p.id); });
      grid.appendChild(btn);
    });
    section.appendChild(grid);

    section.appendChild(el("<h3>Champion Spawner</h3>").firstChild);
    var spawnRow = root.document.createElement("div");
    spawnRow.className = "rwb-dev-row";
    spawnRow.innerHTML = '<label class="rwb-dev-field"><span>Champion</span><select id="rwb-dev-champ"></select></label>' +
      '<button type="button" class="rwb-dev-btn primary" data-dev="spawn-champion">Spawn</button>';
    section.appendChild(spawnRow);
    var sel = spawnRow.querySelector("#rwb-dev-champ");
    api.listChampions().forEach(function (c) {
      var opt = root.document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.label;
      sel.appendChild(opt);
    });
    bindAction(spawnRow.querySelector('[data-dev="spawn-champion"]'), "spawn-champion", function () {
      return api.spawnChampion(sel.value);
    });

    section.appendChild(el("<h3>Jump</h3>").firstChild);
    var jump = root.document.createElement("div");
    jump.className = "rwb-dev-row";
    jump.innerHTML = [
      '<label class="rwb-dev-field"><span>Arena</span><select id="rwb-dev-arena"><option>I</option><option>II</option><option>III</option><option>IV</option><option>V</option></select></label>',
      '<label class="rwb-dev-field"><span>World</span><select id="rwb-dev-world"><option>I</option><option>II</option><option>III</option><option>IV</option><option>V</option></select></label>',
      '<label class="rwb-dev-field"><span>Bout</span><input id="rwb-dev-bout" type="number" min="1" value="1"></label>',
      '<button type="button" class="rwb-dev-btn primary" data-dev="jump-to">Jump</button>',
    ].join("");
    section.appendChild(jump);
    bindAction(jump.querySelector('[data-dev="jump-to"]'), "jump-to", function () {
      return api.jumpTo({
        arenaAct: jump.querySelector("#rwb-dev-arena").value,
        worldAct: jump.querySelector("#rwb-dev-world").value,
        bout: Number(jump.querySelector("#rwb-dev-bout").value || 1),
      });
    });
  }

  function fillWorld(section) {
    section.appendChild(el("<h3>Six Seats</h3>").firstChild);
    SEAT_IDS.forEach(function (seatId) {
      var row = root.document.createElement("div");
      row.className = "rwb-dev-seat";
      row.innerHTML = "<strong>" + seatId + "</strong>" +
        '<select data-seat-occ="' + seatId + '"><option value="original">Original</option><option value="handcrafted">2nd-gen</option><option value="procedural">Procedural</option></select>' +
        '<select data-seat-status="' + seatId + '"><option value="alive">Alive</option><option value="spared">Spared</option><option value="killed">Killed</option></select>';
      section.appendChild(row);
    });
    var applySeats = root.document.createElement("button");
    applySeats.type = "button";
    applySeats.className = "rwb-dev-btn primary";
    applySeats.setAttribute("data-dev", "apply-seats");
    applySeats.textContent = "Apply Seat Edits";
    section.appendChild(applySeats);
    bindAction(applySeats, "apply-seats", function () {
      var results = [];
      SEAT_IDS.forEach(function (seatId) {
        var occ = section.querySelector('[data-seat-occ="' + seatId + '"]').value;
        var status = section.querySelector('[data-seat-status="' + seatId + '"]').value;
        results.push(api.setSeat(seatId, { occupant: occ, status: status }));
      });
      return results;
    });

    section.appendChild(el("<h3>Relationships</h3>").firstChild);
    var rel = root.document.createElement("div");
    rel.className = "rwb-dev-row";
    rel.innerHTML = [
      '<label class="rwb-dev-field"><span>NPC / Rival</span><select id="rwb-dev-rel-id"></select></label>',
      '<label class="rwb-dev-field"><span>Trust</span><input id="rwb-dev-trust" type="number" min="0" max="4" value="2"></label>',
      '<label class="rwb-dev-field"><span>Bond</span><input id="rwb-dev-bond" type="number" min="0" max="4" value="2"></label>',
      '<label class="rwb-dev-field"><span>Romance</span><input id="rwb-dev-romance" type="number" min="0" max="3" value="0"></label>',
      '<button type="button" class="rwb-dev-btn primary" data-dev="set-rel">Set</button>',
    ].join("");
    section.appendChild(rel);
    var relSel = rel.querySelector("#rwb-dev-rel-id");
    TOWN_NPCS.concat(ORIGINAL_RIVALS).forEach(function (id) {
      var opt = root.document.createElement("option");
      opt.value = id; opt.textContent = id; relSel.appendChild(opt);
    });
    bindAction(rel.querySelector('[data-dev="set-rel"]'), "set-rel", function () {
      return api.setRelationship(relSel.value, {
        trust: Number(rel.querySelector("#rwb-dev-trust").value),
        personalBond: Number(rel.querySelector("#rwb-dev-bond").value),
        romance: Number(rel.querySelector("#rwb-dev-romance").value),
      });
    });

    section.appendChild(el("<h3>Personality</h3>").firstChild);
    var pers = root.document.createElement("div");
    pers.className = "rwb-dev-row";
    pers.innerHTML = ["defiant", "pragmatic", "kind", "greedy"].map(function (k) {
      return '<label class="rwb-dev-field"><span>' + k + '</span><input data-trait="' + k + '" type="number" min="0" value="0"></label>';
    }).join("") + '<button type="button" class="rwb-dev-btn primary" data-dev="set-personality">Set Traits</button>';
    section.appendChild(pers);
    bindAction(pers.querySelector('[data-dev="set-personality"]'), "set-personality", function () {
      var traits = {};
      pers.querySelectorAll("[data-trait]").forEach(function (input) {
        traits[input.getAttribute("data-trait")] = Number(input.value || 0);
      });
      return api.setPersonality(traits);
    });

    section.appendChild(el("<h3>Simulate &amp; NG+</h3>").firstChild);
    var sim = root.document.createElement("div");
    sim.className = "rwb-dev-row";
    sim.innerHTML = [
      '<button type="button" class="rwb-dev-btn" data-dev="deaths-1">Deaths ×1</button>',
      '<button type="button" class="rwb-dev-btn" data-dev="deaths-5">Deaths ×5</button>',
      '<button type="button" class="rwb-dev-btn" data-dev="deaths-10">Deaths ×10</button>',
      '<button type="button" class="rwb-dev-btn primary" data-dev="ng-plus">Start NG+</button>',
      '<button type="button" class="rwb-dev-btn" data-dev="blood-games">Toggle Blood Games</button>',
    ].join("");
    section.appendChild(sim);
    bindAction(sim.querySelector('[data-dev="deaths-1"]'), "deaths-1", function () { return api.simulateDeaths(1); });
    bindAction(sim.querySelector('[data-dev="deaths-5"]'), "deaths-5", function () { return api.simulateDeaths(5); });
    bindAction(sim.querySelector('[data-dev="deaths-10"]'), "deaths-10", function () { return api.simulateDeaths(10); });
    bindAction(sim.querySelector('[data-dev="ng-plus"]'), "ng-plus", function () { return api.startNewGamePlus({ force: true }); });
    bindAction(sim.querySelector('[data-dev="blood-games"]'), "blood-games", function () {
      var state = st();
      var on = !(state && state.bloodGames && state.bloodGames.announced);
      return api.patchState("campaign", { bloodGames: on });
    });
  }

  function fillScenes(section) {
    section.appendChild(el("<h3>Scenes &amp; Endings</h3>").firstChild);
    var search = root.document.createElement("input");
    search.id = "rwb-dev-scene-search";
    search.placeholder = "Search beats, streets, endings…";
    section.appendChild(search);
    var list = root.document.createElement("div");
    list.className = "rwb-dev-list";
    section.appendChild(list);

    function render(filter) {
      list.innerHTML = "";
      var q = String(filter || "").toLowerCase();
      api.listScenes().filter(function (s) {
        if (!q) return true;
        return (s.id + " " + (s.title || "") + " " + (s.type || "")).toLowerCase().indexOf(q) >= 0;
      }).slice(0, 80).forEach(function (s) {
        var btn = root.document.createElement("button");
        btn.type = "button";
        btn.className = "rwb-dev-btn";
        btn.setAttribute("data-dev", "scene:" + s.id);
        btn.textContent = "[" + s.type + "] " + (s.title || s.id);
        bindAction(btn, "scene:" + s.id, function () { return api.triggerScene(s.id); });
        list.appendChild(btn);
      });
    }
    search.addEventListener("input", function () { render(search.value); });
    render("");
  }

  function fillState(section) {
    section.appendChild(el("<h3>Named Checkpoints</h3>").firstChild);
    var cp = root.document.createElement("div");
    cp.className = "rwb-dev-row";
    cp.innerHTML = [
      '<label class="rwb-dev-field"><span>Name</span><input id="rwb-dev-cp-name" value="quick"></label>',
      '<button type="button" class="rwb-dev-btn primary" data-dev="cp-save">Save</button>',
      '<button type="button" class="rwb-dev-btn" data-dev="cp-load">Load</button>',
      '<button type="button" class="rwb-dev-btn danger" data-dev="cp-delete">Delete</button>',
      '<button type="button" class="rwb-dev-btn" data-dev="cp-export">Export</button>',
    ].join("");
    section.appendChild(cp);
    var importArea = root.document.createElement("label");
    importArea.className = "rwb-dev-field";
    importArea.innerHTML = "<span>Import JSON</span><textarea id=\"rwb-dev-cp-import\" placeholder=\"Paste checkpoint JSON\"></textarea>";
    section.appendChild(importArea);
    var importBtn = root.document.createElement("button");
    importBtn.type = "button";
    importBtn.className = "rwb-dev-btn";
    importBtn.setAttribute("data-dev", "cp-import");
    importBtn.textContent = "Import Checkpoint";
    section.appendChild(importBtn);

    bindAction(cp.querySelector('[data-dev="cp-save"]'), "cp-save", function () {
      return api.saveCheckpoint($("rwb-dev-cp-name").value || "quick");
    });
    bindAction(cp.querySelector('[data-dev="cp-load"]'), "cp-load", function () {
      return api.loadCheckpoint($("rwb-dev-cp-name").value || "quick");
    });
    bindAction(cp.querySelector('[data-dev="cp-delete"]'), "cp-delete", function () {
      return api.deleteCheckpoint($("rwb-dev-cp-name").value || "quick");
    });
    bindAction(cp.querySelector('[data-dev="cp-export"]'), "cp-export", function () {
      var json = api.exportCheckpoint($("rwb-dev-cp-name").value || "quick");
      $("rwb-dev-cp-import").value = json || "";
      return { ok: !!json };
    });
    bindAction(importBtn, "cp-import", function () {
      return api.importCheckpoint($("rwb-dev-cp-name").value || "import", $("rwb-dev-cp-import").value);
    });

    section.appendChild(el("<h3>Sandbox</h3>").firstChild);
    var sand = root.document.createElement("div");
    sand.className = "rwb-dev-row";
    sand.innerHTML = [
      '<button type="button" class="rwb-dev-btn primary" data-dev="clone-real">Clone Real Save → Sandbox</button>',
      '<button type="button" class="rwb-dev-btn danger" data-dev="reset-sandbox">Reset Sandbox</button>',
      '<button type="button" class="rwb-dev-btn ok" data-dev="smoke-check">Run Smoke Check</button>',
    ].join("");
    section.appendChild(sand);
    bindAction(sand.querySelector('[data-dev="clone-real"]'), "clone-real", function () { return api.cloneRealSaveToSandbox(); });
    bindAction(sand.querySelector('[data-dev="reset-sandbox"]'), "reset-sandbox", function () { return api.resetSandbox(); });
    bindAction(sand.querySelector('[data-dev="smoke-check"]'), "smoke-check", function () { return api.runSmokeCheck(); });

    section.appendChild(el("<h3>Domain Inspector</h3>").firstChild);
    var domainRow = root.document.createElement("div");
    domainRow.className = "rwb-dev-row";
    domainRow.innerHTML = [
      '<label class="rwb-dev-field"><span>Domain</span><select id="rwb-dev-domain"><option>meta</option><option>campaign</option><option>prisoner</option></select></label>',
      '<button type="button" class="rwb-dev-btn" data-dev="inspect-state">Load JSON</button>',
      '<button type="button" class="rwb-dev-btn primary" data-dev="patch-state">Apply Patch</button>',
    ].join("");
    section.appendChild(domainRow);
    var area = root.document.createElement("label");
    area.className = "rwb-dev-field";
    area.innerHTML = "<span>JSON</span><textarea id=\"rwb-dev-state-json\"></textarea>";
    section.appendChild(area);
    bindAction(domainRow.querySelector('[data-dev="inspect-state"]'), "inspect-state", function () {
      var snap = api.getState();
      var domain = $("rwb-dev-domain").value;
      $("rwb-dev-state-json").value = JSON.stringify(snap[domain], null, 2);
      return snap[domain];
    });
    bindAction(domainRow.querySelector('[data-dev="patch-state"]'), "patch-state", function () {
      var domain = $("rwb-dev-domain").value;
      var partial = JSON.parse($("rwb-dev-state-json").value || "{}");
      return api.patchState(domain, partial);
    });
  }

  /* game.js loads this script once its assets, title and hooks are ready. */
  function start() {
    buildUI();
    var params = new URLSearchParams(root.location.search);
    var preset = params.get("preset");
    if (preset) {
      var result = api.loadPreset(preset);
      root.__RWB_DEV_UI__.onAction("preset:" + preset, result);
    }
  }

  if (root.document && hooks()) start();
})(typeof window !== "undefined" ? window : globalThis);
