/* Rome Wants Blood — Six Seats of Rome + champion succession.
   Seats are permanent positions. Occupants change. Dead champions never return
   as active opponents within a campaign. Procedural successors stay stable
   across prisoner deaths until legitimately replaced. */
(function () {
  "use strict";

  const SEAT_ORDER = ["needle", "rat", "ironwall", "architect", "peacock", "goldenson"];

  const SEATS = {
    needle: {
      id: "needle",
      title: "The Needle",
      discipline: "Precision, counters, ripostes",
      originalId: "sabina",
      successorId: "valeria",
      kindBase: "sabina",
      fightOrder: 1,
    },
    rat: {
      id: "rat",
      title: "The Rat",
      discipline: "Speed, mobility, dirty fighting",
      originalId: "titus",
      successorId: "musca",
      kindBase: "titus",
      fightOrder: 2,
    },
    ironwall: {
      id: "ironwall",
      title: "The Iron Wall",
      discipline: "Defense, endurance, heavy attacks",
      originalId: "decimus",
      successorId: "marius",
      kindBase: "decimus",
      fightOrder: 3,
    },
    architect: {
      id: "architect",
      title: "The Architect",
      discipline: "Geometry, positioning, feints",
      originalId: "quintus",
      successorId: "euclid",
      kindBase: "quintus",
      fightOrder: 4,
    },
    peacock: {
      id: "peacock",
      title: "The Peacock",
      discipline: "Showmanship, crowd manipulation, aggression",
      originalId: "drusus",
      successorId: "cassian",
      kindBase: "drusus",
      fightOrder: 5,
    },
    goldenson: {
      id: "goldenson",
      title: "The Golden Son",
      discipline: "Power, technical mastery, imperial resources",
      originalId: "aurelius",
      successorId: "lucius",
      kindBase: "aurelius",
      fightOrder: 6,
    },
  };

  /* Handcrafted successors — own identity + combat flavor, seat discipline preserved. */
  const HANDCRAFTED = {
    valeria: {
      id: "valeria",
      name: "Valeria",
      epithet: "The Widow",
      title: "The Widow",
      role: "Fencing Instructor",
      seatId: "needle",
      kind: "valeria",
      spriteKind: "sabina",
      generation: "handcrafted",
      predecessorId: "sabina",
      specialMove: "Delayed Riposte",
      hook: "Former fencing instructor to aristocrats. Cold. Calculating. Punishes Sabina-timing habits.",
      portrait: "valeria",
      accent: "clinic",
      purse: 48,
      tier: "provincial",
      venue: "provincial",
      risk: "Cold",
      tagline: "Aristocrat steel. Delayed counters. The Needle's new edge.",
      tip: "DELAYED RIPOSTE! Sabina timing will get you stabbed — wait longer, then punish.",
      lines: {
        entrance: {
          killed: "She was better than me. That's what concerns me.",
          spared: "I hear my predecessor has taken a particular interest in your little club.",
        },
        victory: "Precision outlasts grief. Next.",
        defeat: "Interesting. Recalculating.",
      },
      authoredRecord: { wins: 19, losses: 3 },
    },
    musca: {
      id: "musca",
      name: "Musca",
      epithet: "The Little Bastard",
      title: "The Little Bastard",
      role: "Street Criminal",
      seatId: "rat",
      kind: "musca",
      spriteKind: "titus",
      generation: "handcrafted",
      predecessorId: "titus",
      specialMove: "Fake Retreat",
      hook: "Street criminal who idolized Titus. Loud. Disrespectful. Fake retreats and throwing knives.",
      portrait: "musca",
      accent: "neon",
      purse: 44,
      tier: "provincial",
      venue: "provincial",
      risk: "Annoying",
      tagline: "Fake retreats. Concealed knives. Titus would be proud — or furious.",
      tip: "FAKE RETREAT! Don't chase the bait. Watch for the throw when he 'runs.'",
      lines: {
        entrance: {
          killed: "I've been practicing that sand trick of his. Want to see?",
          spared: "Titus told me your weaknesses. For three coins. Should've offered him four.",
        },
        victory: "Little bastard wins again!",
        defeat: "Ow. Ok. Ow.",
      },
      authoredRecord: { wins: 11, losses: 6 },
    },
    marius: {
      id: "marius",
      name: "Marius",
      epithet: "The Centurion",
      title: "The Centurion",
      role: "Disgraced Officer",
      seatId: "ironwall",
      kind: "marius",
      spriteKind: "decimus",
      generation: "handcrafted",
      predecessorId: "decimus",
      specialMove: "Shield Charge",
      hook: "Disgraced Roman officer. Considers the arena an undisciplined circus. Shield charges.",
      portrait: "marius",
      accent: "torch",
      purse: 58,
      tier: "colosseum",
      venue: "colosseum",
      risk: "Disciplined",
      tagline: "Shield charges. Attack sequences. The circus gets a drill sergeant.",
      tip: "SHIELD CHARGE! Don't eat the rush — sidestep the line, punish the recover.",
      lines: {
        entrance: {
          killed: "A proper death for a proper soldier. I respect that.",
          spared: "Twenty years of service, and now he spends his afternoons drinking with a gate guard.",
        },
        victory: "Discipline beats improvisation.",
        defeat: "The circus learns.",
      },
      authoredRecord: { wins: 22, losses: 5 },
    },
    euclid: {
      id: "euclid",
      name: "Euclid",
      epithet: "The Impossible",
      title: "The Impossible",
      role: "Mathematician",
      seatId: "architect",
      kind: "euclid",
      spriteKind: "quintus",
      generation: "handcrafted",
      predecessorId: "quintus",
      specialMove: "Predictive Cut",
      hook: "Arrogant mathematician. Believes Quintus misunderstood combat geometry. Punishes repeats.",
      portrait: "euclid",
      accent: "forge",
      purse: 60,
      tier: "colosseum",
      venue: "colosseum",
      risk: "Calculated",
      tagline: "Predictive attacks. Repeated patterns get corrected.",
      tip: "PREDICTIVE CUT! Mix your movement. Repeating the same dodge is homework for him.",
      lines: {
        entrance: {
          killed: "His calculations were remarkably accurate. Unfortunately, you were an outlier.",
          spared: "Tell Quintus I corrected his work.",
        },
        victory: "As predicted.",
        defeat: "Recalibrate.",
      },
      authoredRecord: { wins: 14, losses: 4 },
    },
    cassian: {
      id: "cassian",
      name: "Cassian",
      epithet: "The People's Champion",
      title: "The People's Champion",
      role: "Manufactured Celebrity",
      seatId: "peacock",
      kind: "cassian",
      spriteKind: "drusus",
      generation: "handcrafted",
      predecessorId: "drusus",
      specialMove: "Scripted Flourish",
      hook: "Felix's newest manufactured celebrity. Expensive armor. Rehearsed celebrations. A written script of Drusus's lines.",
      portrait: "cassian",
      accent: "gilt",
      purse: 66,
      tier: "colosseum",
      venue: "colosseum",
      risk: "Rehearsed",
      tagline: "Crowd-dependent. Desperate when the stands turn. Felix wrote his jokes.",
      tip: "SCRIPTED FLOURISH! Steal the crowd — when they turn, he panics into punishable swings.",
      lines: {
        entrance: {
          killed: "The previous Peacock entertained. I sell out.",
          spared: "Felix says the old act still tests well. I improved the delivery.",
        },
        victory: "And scene!",
        defeat: "...that wasn't in the script.",
      },
      authoredRecord: { wins: 8, losses: 1 },
      mandatoryDeath: false,
    },
    lucius: {
      id: "lucius",
      name: "Lucius",
      epithet: "The Emperor's Hound",
      title: "The Emperor's Hound",
      role: "Imperial Gladiator",
      seatId: "goldenson",
      kind: "lucius",
      spriteKind: "aurelius",
      generation: "handcrafted",
      predecessorId: "aurelius",
      specialMove: "Adaptive Guard",
      hook: "Imperial gladiator from outside the district. Earned his reputation. No interest in fame.",
      portrait: "lucius",
      accent: "gilded",
      purse: 100,
      tier: "booked",
      venue: "finals",
      risk: "Imperial",
      tagline: "Adapts to your signature habits. Readable — if you watch.",
      tip: "ADAPTIVE GUARD! Mix your signature tools. He learns what you spam.",
      lines: {
        entrance: {
          killed: "The last man who stood here wanted you to fear him. I have no such requirements.",
          spared: "The last man who stood here wanted you to fear him. I have no such requirements.",
        },
        victory: "Efficient.",
        defeat: "Noted.",
      },
      authoredRecord: { wins: 31, losses: 2 },
    },
  };

  const ORIGINALS = {
    sabina: {
      id: "sabina", name: "Sabina", epithet: "House Debt", title: "House Debt", role: "Debt-Fighter",
      seatId: "needle", kind: "sabina", spriteKind: "sabina", generation: "original",
      specialMove: "Needle Riposte", portrait: "sabina", accent: "clinic",
      purse: 44, tier: "provincial", venue: "provincial",
      authoredRecord: { wins: 12, losses: 4 }, romance: true,
    },
    titus: {
      id: "titus", name: "Titus", epithet: "Hungry Kid", title: "Hungry Kid", role: "Street Climber",
      seatId: "rat", kind: "titus", spriteKind: "titus", generation: "original",
      specialMove: "Sand Kick", portrait: "titus", accent: "neon",
      purse: 40, tier: "provincial", venue: "provincial",
      authoredRecord: { wins: 9, losses: 7 },
    },
    decimus: {
      id: "decimus", name: "Decimus", epithet: "Old Iron", title: "Old Iron", role: "Veteran",
      seatId: "ironwall", kind: "decimus", spriteKind: "decimus", generation: "original",
      specialMove: "Veteran's Brace", portrait: "decimus", accent: "torch",
      purse: 54, tier: "colosseum", venue: "colosseum",
      authoredRecord: { wins: 47, losses: 8 },
    },
    quintus: {
      id: "quintus", name: "Quintus", epithet: "Wax Tablet", title: "Wax Tablet", role: "Surveyor",
      seatId: "architect", kind: "quintus", spriteKind: "quintus", generation: "original",
      specialMove: "Measured Feint", portrait: "quintus", accent: "forge",
      purse: 58, tier: "colosseum", venue: "colosseum",
      authoredRecord: { wins: 18, losses: 6 },
    },
    drusus: {
      id: "drusus", name: "Drusus", epithet: "Crowd's Darling", title: "Crowd's Darling", role: "Showman",
      seatId: "peacock", kind: "drusus", spriteKind: "drusus", generation: "original",
      specialMove: "Showboat Flourish", portrait: "drusus", accent: "gilt",
      purse: 62, tier: "colosseum", venue: "colosseum",
      authoredRecord: { wins: 28, losses: 3 }, mandatoryDeath: true,
    },
    aurelius: {
      id: "aurelius", name: "Aurelius", epithet: "King's Favorite", title: "King's Favorite", role: "Golden Boy",
      seatId: "goldenson", kind: "aurelius", spriteKind: "aurelius", generation: "original",
      specialMove: "Pride's Fury", portrait: "aurelius", accent: "gilded",
      purse: 95, tier: "booked", venue: "finals",
      authoredRecord: { wins: 33, losses: 2 },
    },
  };

  const PROC_NAMES = [
    "Cassius", "Severus", "Flavia", "Nero", "Livia", "Horace", "Prisca", "Cato",
    "Octavia", "Remus", "Silva", "Bruno", "Helena", "Varro", "Piso", "Claudia",
    "Rufus", "Antonia", "Maximus", "Diana", "Corvinus", "Lucia", "Petronius", "Aelia",
  ];
  const PROC_ORIGINS = [
    "Roma", "Capua", "Hispania", "Gaul", "Thrace", "Syria", "Egypt", "Britannia",
    "Germania", "Africa", "Greece", "Illyria", "Dacia", "Asia Minor",
  ];
  const PROC_EPITHETS = {
    needle: ["The Point", "Glass Edge", "Quiet Blade", "Second Needle"],
    rat: ["Alley Spark", "Grate Ghost", "Pocket Knife", "Sand Flea"],
    ironwall: ["The Brace", "Stone Knee", "Shield Law", "Old Post"],
    architect: ["Angle Keeper", "Wax Hand", "False Measure", "Line Cutter"],
    peacock: ["Stage Gold", "Crowd Sugar", "Second Act", "Borrowed Roar"],
    goldenson: ["Box Steel", "Quiet Gold", "Imperial Shade", "Crown Dog"],
  };
  const PROC_ARCHETYPES = ["arrogant", "quiet", "vicious", "theatrical", "methodical", "desperate"];
  const PROC_MODIFIERS = [
    { id: "faster", label: "Quick feet", speed: 6, hp: -6 },
    { id: "tougher", label: "Thick hide", speed: -4, hp: 14 },
    { id: "aggressive", label: "Hungry", think: -0.04, hp: 0 },
    { id: "patient", label: "Patient", think: 0.06, hp: 4 },
    { id: "showy", label: "Showy", speed: 2, hp: -4 },
  ];

  function seatByOriginal(rivalId) {
    for (let i = 0; i < SEAT_ORDER.length; i++) {
      const s = SEATS[SEAT_ORDER[i]];
      if (s.originalId === rivalId) return s;
    }
    return null;
  }

  function seatByChampionId(champId) {
    if (!champId) return null;
    if (ORIGINALS[champId]) return SEATS[ORIGINALS[champId].seatId] || null;
    if (HANDCRAFTED[champId]) return SEATS[HANDCRAFTED[champId].seatId] || null;
    return null;
  }

  function emptySeatState(seatId) {
    const meta = SEATS[seatId];
    return {
      seatId: seatId,
      title: meta.title,
      discipline: meta.discipline,
      occupantId: meta.originalId,
      history: [{
        championId: meta.originalId,
        name: ORIGINALS[meta.originalId].name,
        record: Object.assign({}, ORIGINALS[meta.originalId].authoredRecord),
        prisonersKilled: 0,
        leftHow: "current",
        byPrisoner: 0,
        generation: "original",
      }],
    };
  }

  function emptySeatsState() {
    const out = {};
    SEAT_ORDER.forEach((id) => { out[id] = emptySeatState(id); });
    return out;
  }

  function emptyOutcomes() {
    const out = {};
    SEAT_ORDER.forEach((id) => {
      const orig = SEATS[id].originalId;
      out[orig] = {
        status: "unresolved", /* unresolved | killed | spared */
        byPrisoner: 0,
        successorId: "",
        resolvedAt: 0,
        rewardGranted: false,
      };
    });
    return out;
  }

  function emptyChampionsRegistry() {
    const out = {};
    Object.keys(ORIGINALS).forEach((id) => {
      out[id] = Object.assign({}, ORIGINALS[id], {
        alive: true,
        retired: false,
        record: Object.assign({}, ORIGINALS[id].authoredRecord),
        prisonersKilled: 0,
      });
    });
    return out;
  }

  function uid(prefix) {
    return (prefix || "c") + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e6).toString(36);
  }

  function hashSeed(str) {
    let h = 2166136261;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededPick(seed, list) {
    if (!list || !list.length) return null;
    return list[seed % list.length];
  }

  function generateProceduralChampion(seatId, predecessorId, avoidNames, campaignSeed) {
    const seat = SEATS[seatId];
    if (!seat) return null;
    const seed = hashSeed((campaignSeed || "rome") + "|" + seatId + "|" + (predecessorId || "") + "|" + Date.now());
    const names = (PROC_NAMES || []).filter((n) => !(avoidNames || []).includes(n));
    const pool = names.length ? names : PROC_NAMES;
    const name = seededPick(seed, pool);
    const origin = seededPick(seed >>> 3, PROC_ORIGINS);
    const epithet = seededPick(seed >>> 5, PROC_EPITHETS[seatId] || ["Of the Sand"]);
    const archetype = seededPick(seed >>> 7, PROC_ARCHETYPES);
    const mod = seededPick(seed >>> 9, PROC_MODIFIERS);
    const id = uid("proc");
    return {
      id: id,
      name: name,
      epithet: epithet,
      title: epithet,
      role: seat.title + " Challenger",
      seatId: seatId,
      kind: seat.kindBase,
      spriteKind: seat.kindBase,
      generation: "procedural",
      predecessorId: predecessorId || seat.originalId,
      specialMove: seat.discipline.split(",")[0].trim(),
      hook: origin + " · " + archetype + " · " + (mod && mod.label),
      portrait: seat.originalId,
      accent: "neon",
      purse: 36 + (seed % 20),
      tier: seat.fightOrder <= 2 ? "provincial" : (seat.fightOrder >= 6 ? "booked" : "colosseum"),
      venue: seat.fightOrder <= 2 ? "provincial" : (seat.fightOrder >= 6 ? "finals" : "colosseum"),
      risk: archetype,
      tagline: seat.title + " · " + epithet + ". " + (mod && mod.label) + ".",
      tip: "Seat discipline: " + seat.discipline + ". Watch the tell.",
      origin: origin,
      archetype: archetype,
      combatMod: mod ? mod.id : "faster",
      alive: true,
      retired: false,
      record: { wins: 3 + (seed % 12), losses: 1 + (seed % 5) },
      prisonersKilled: 0,
      lines: {
        entrance: {
          killed: "Another body under " + seat.title + ". My turn.",
          spared: "Your predecessor left the seat warm. I prefer it hot.",
        },
        victory: "The " + seat.title + " holds.",
        defeat: "Replace me if you can.",
      },
      uniqueRewardGranted: false,
    };
  }

  function championMeta(id, champions) {
    if (!id) return null;
    if (champions && champions[id]) return champions[id];
    if (ORIGINALS[id]) return ORIGINALS[id];
    if (HANDCRAFTED[id]) return HANDCRAFTED[id];
    return null;
  }

  function resolveOccupant(seats, seatId) {
    const seat = seats && seats[seatId];
    if (!seat || !seat.occupantId) return SEATS[seatId] && SEATS[seatId].originalId;
    return seat.occupantId;
  }

  function validateSeats(seats, champions, outcomes) {
    const fixed = seats || emptySeatsState();
    const champs = champions || emptyChampionsRegistry();
    const outs = outcomes || emptyOutcomes();
    const used = {};
    SEAT_ORDER.forEach((seatId) => {
      if (!fixed[seatId]) fixed[seatId] = emptySeatState(seatId);
      let occ = fixed[seatId].occupantId;
      let meta = championMeta(occ, champs);
      /* Dead/retired champions must not occupy a seat. */
      if (meta && (meta.alive === false || meta.retired === true)) {
        occ = null;
        meta = null;
      }
      if (outs[SEATS[seatId].originalId] &&
          outs[SEATS[seatId].originalId].status !== "unresolved" &&
          occ === SEATS[seatId].originalId) {
        occ = null;
        meta = null;
      }
      if (!occ || !championMeta(occ, champs)) {
        /* Prefer latest living history entry (procedural successors) before authored successor. */
        const hist = Array.isArray(fixed[seatId].history) ? fixed[seatId].history : [];
        for (let h = hist.length - 1; h >= 0; h--) {
          const hid = hist[h] && hist[h].championId;
          const hm = championMeta(hid, champs);
          if (hid && hm && hm.alive !== false && !hm.retired) {
            occ = hid;
            meta = hm;
            break;
          }
        }
      }
      if (!occ || !championMeta(occ, champs)) {
        const prefer = outs[SEATS[seatId].originalId] && outs[SEATS[seatId].originalId].successorId;
        occ = prefer || SEATS[seatId].successorId || SEATS[seatId].originalId;
        if (!champs[occ] && HANDCRAFTED[occ]) {
          champs[occ] = Object.assign({}, HANDCRAFTED[occ], {
            alive: true, retired: false,
            record: Object.assign({}, HANDCRAFTED[occ].authoredRecord || { wins: 0, losses: 0 }),
            prisonersKilled: 0,
          });
        }
        if (!champs[occ] && ORIGINALS[occ]) {
          champs[occ] = Object.assign({}, ORIGINALS[occ], {
            alive: true, retired: false,
            record: Object.assign({}, ORIGINALS[occ].authoredRecord),
            prisonersKilled: 0,
          });
        }
        /* If authored successor is also dead/retired, mint a procedural champion. */
        const check = championMeta(occ, champs);
        if (check && (check.alive === false || check.retired)) {
          const proc = generateProceduralChampion(seatId, occ, Object.keys(champs), "validate-replace");
          if (proc) {
            champs[proc.id] = proc;
            occ = proc.id;
          }
        }
      }
      /* Avoid duplicate active occupants across seats. */
      if (used[occ]) {
        const proc = generateProceduralChampion(seatId, occ, Object.keys(used), "validate");
        if (proc) {
          champs[proc.id] = proc;
          occ = proc.id;
        }
      }
      used[occ] = seatId;
      fixed[seatId].occupantId = occ;
      if (!Array.isArray(fixed[seatId].history) || !fixed[seatId].history.length) {
        fixed[seatId].history = [{
          championId: occ,
          name: (championMeta(occ, champs) || {}).name || occ,
          record: Object.assign({}, (championMeta(occ, champs) || {}).record || { wins: 0, losses: 0 }),
          prisonersKilled: 0,
          leftHow: "current",
          byPrisoner: 0,
          generation: (championMeta(occ, champs) || {}).generation || "original",
        }];
      }
    });
    return { seats: fixed, champions: champs, outcomes: outs };
  }

  /**
   * Resolve a permanent kill/spare for an original champion.
   * Idempotent: already-resolved originals are no-ops.
   * Assigns handcrafted successor (or keeps existing) and records history.
   */
  function resolveOriginalOutcome(stateBag, rivalId, blood, prisonerNumber) {
    const seat = seatByOriginal(rivalId);
    if (!seat) return { ok: false, reason: "not-original" };
    stateBag.outcomes = stateBag.outcomes || emptyOutcomes();
    stateBag.seats = stateBag.seats || emptySeatsState();
    stateBag.champions = stateBag.champions || emptyChampionsRegistry();
    const outcome = stateBag.outcomes[rivalId] || {
      status: "unresolved", byPrisoner: 0, successorId: "", resolvedAt: 0, rewardGranted: false,
    };
    if (outcome.status !== "unresolved") {
      return { ok: false, reason: "already-resolved", outcome: outcome };
    }
    const champ = stateBag.champions[rivalId] || Object.assign({}, ORIGINALS[rivalId], {
      alive: true, retired: false, record: Object.assign({}, ORIGINALS[rivalId].authoredRecord), prisonersKilled: 0,
    });
    const successorId = seat.successorId;
    if (!stateBag.champions[successorId] && HANDCRAFTED[successorId]) {
      stateBag.champions[successorId] = Object.assign({}, HANDCRAFTED[successorId], {
        alive: true, retired: false,
        record: Object.assign({}, HANDCRAFTED[successorId].authoredRecord || { wins: 0, losses: 0 }),
        prisonersKilled: 0,
      });
    }
    if (blood) {
      champ.alive = false;
      champ.retired = false;
      champ.record = champ.record || { wins: 0, losses: 0 };
      champ.record.losses = (champ.record.losses | 0) + 1;
    } else {
      champ.alive = true;
      champ.retired = true;
    }
    stateBag.champions[rivalId] = champ;
    outcome.status = blood ? "killed" : "spared";
    outcome.byPrisoner = Math.max(1, prisonerNumber | 0);
    outcome.successorId = successorId;
    outcome.resolvedAt = Date.now();
    stateBag.outcomes[rivalId] = outcome;

    const seatState = stateBag.seats[seat.id] || emptySeatState(seat.id);
    const hist = Array.isArray(seatState.history) ? seatState.history.slice() : [];
    /* Close current entry. */
    if (hist.length) {
      const last = Object.assign({}, hist[hist.length - 1]);
      last.leftHow = blood ? "killed" : "spared";
      last.byPrisoner = outcome.byPrisoner;
      hist[hist.length - 1] = last;
    }
    hist.push({
      championId: successorId,
      name: (HANDCRAFTED[successorId] || {}).name || successorId,
      record: Object.assign({}, (HANDCRAFTED[successorId] || {}).authoredRecord || { wins: 0, losses: 0 }),
      prisonersKilled: 0,
      leftHow: "current",
      byPrisoner: 0,
      generation: "handcrafted",
    });
    seatState.history = hist.slice(-12);
    seatState.occupantId = successorId;
    stateBag.seats[seat.id] = seatState;
    return { ok: true, outcome: outcome, successorId: successorId, seatId: seat.id };
  }

  /** Replace a non-original champion (handcrafted or procedural) after kill/retire. */
  function replaceChampion(stateBag, championId, blood, prisonerNumber, campaignSeed) {
    const champ = stateBag.champions && stateBag.champions[championId];
    if (!champ) return { ok: false, reason: "missing" };
    if (champ.generation === "original") {
      return resolveOriginalOutcome(stateBag, championId, blood, prisonerNumber);
    }
    const seatId = champ.seatId;
    if (!seatId || !SEATS[seatId]) return { ok: false, reason: "no-seat" };
    if (blood) {
      champ.alive = false;
      champ.retired = false;
    } else {
      champ.alive = true;
      champ.retired = true;
    }
    champ.record = champ.record || { wins: 0, losses: 0 };
    champ.record.losses = (champ.record.losses | 0) + 1;
    stateBag.champions[championId] = champ;

    const avoid = Object.keys(stateBag.champions || {}).map((id) => (stateBag.champions[id] || {}).name);
    const next = generateProceduralChampion(seatId, championId, avoid, campaignSeed);
    if (!next) return { ok: false, reason: "proc-failed" };
    stateBag.champions[next.id] = next;

    const seatState = stateBag.seats[seatId] || emptySeatState(seatId);
    const hist = Array.isArray(seatState.history) ? seatState.history.slice() : [];
    if (hist.length) {
      const last = Object.assign({}, hist[hist.length - 1]);
      last.leftHow = blood ? "killed" : "retired";
      last.byPrisoner = Math.max(1, prisonerNumber | 0);
      hist[hist.length - 1] = last;
    }
    hist.push({
      championId: next.id,
      name: next.name,
      record: Object.assign({}, next.record),
      prisonersKilled: 0,
      leftHow: "current",
      byPrisoner: 0,
      generation: "procedural",
    });
    seatState.history = hist.slice(-12);
    seatState.occupantId = next.id;
    stateBag.seats[seatId] = seatState;
    return { ok: true, successorId: next.id, seatId: seatId, procedural: true };
  }

  function noteChampionKillPrisoner(stateBag, championId) {
    if (!stateBag.champions || !stateBag.champions[championId]) return;
    const c = stateBag.champions[championId];
    c.prisonersKilled = (c.prisonersKilled | 0) + 1;
    c.record = c.record || { wins: 0, losses: 0 };
    c.record.wins = (c.record.wins | 0) + 1;
    const seat = stateBag.seats && stateBag.seats[c.seatId];
    if (seat && Array.isArray(seat.history) && seat.history.length) {
      const last = seat.history[seat.history.length - 1];
      if (last && last.championId === championId) {
        last.prisonersKilled = (last.prisonersKilled | 0) + 1;
        last.record = Object.assign({}, c.record);
      }
    }
  }

  function isOriginalUnresolved(outcomes, rivalId) {
    const o = outcomes && outcomes[rivalId];
    return !o || o.status === "unresolved";
  }

  function originalStatus(outcomes, rivalId) {
    const o = outcomes && outcomes[rivalId];
    return (o && o.status) || "unresolved";
  }

  function fightCardForChampion(champ, seatId) {
    if (!champ) return null;
    const seat = SEATS[seatId || champ.seatId] || {};
    return {
      id: champ.id,
      match: "rival",
      kind: champ.kind || champ.spriteKind || seat.kindBase || "sabina",
      tier: champ.tier || "provincial",
      venue: champ.venue || "provincial",
      kicker: "Rival",
      title: champ.name + " · " + (champ.title || champ.epithet || seat.title || "Champion"),
      risk: champ.risk || "Mean",
      tagline: champ.tagline || champ.hook || "",
      sub: (seat.title || "") + (champ.specialMove ? (" · " + champ.specialMove) : ""),
      tip: champ.tip || "",
      purse: champ.purse | 0 || 40,
      storyRival: champ.id,
      seatId: seatId || champ.seatId,
      championGeneration: champ.generation || "original",
      predecessorId: champ.predecessorId || null,
      specialMove: champ.specialMove || null,
      combatMod: champ.combatMod || null,
    };
  }

  window.GS_SEATS = {
    SEAT_ORDER: SEAT_ORDER,
    SEATS: SEATS,
    HANDCRAFTED: HANDCRAFTED,
    ORIGINALS: ORIGINALS,
    emptySeatsState: emptySeatsState,
    emptyOutcomes: emptyOutcomes,
    emptyChampionsRegistry: emptyChampionsRegistry,
    seatByOriginal: seatByOriginal,
    seatByChampionId: seatByChampionId,
    championMeta: championMeta,
    resolveOccupant: resolveOccupant,
    validateSeats: validateSeats,
    resolveOriginalOutcome: resolveOriginalOutcome,
    replaceChampion: replaceChampion,
    noteChampionKillPrisoner: noteChampionKillPrisoner,
    isOriginalUnresolved: isOriginalUnresolved,
    originalStatus: originalStatus,
    fightCardForChampion: fightCardForChampion,
    generateProceduralChampion: generateProceduralChampion,
    combatModifier: id => PROC_MODIFIERS.find(m=>m.id===id),
  };
})();
