/* Rome Wants Blood — narrative engine + dialogue / ledger / missions UI.
   Persists across careers in localStorage. Combat stays untouched.
   Act V · The Crown = Rigged Executioner + two-phase Varro finale + accession / NG+. */
(function () {
  "use strict";

  const Data = () => window.GS_STORY_DATA;
  const KEY = "gs-story-v1";
  const ATTITUDE = ["spite", "humor", "grit", "mercy"];
  const REPUTATION = ["defiant", "pragmatic", "kind", "greedy"];
  const TONE_TO_REP = {
    defiant: "defiant", spite: "defiant",
    dry: "pragmatic", pragmatic: "pragmatic", grit: "pragmatic",
    kind: "kind", curious: "kind", mercy: "kind",
    greedy: "greedy", cocky: "greedy", humor: "greedy",
  };

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function emptyMissions() {
    return {
      smith: {
        unlocked: false, held: [], returned: [], edge: 0,
        act3: false, act4: false, act5: false, centerpiece: false, finaleForged: false,
      },
      healer: {
        unlocked: false, donated: 0, spared: 0, healBoost: 0, stories: 0,
        act3: false, act4: false, act5: false,
      },
      yard: {
        unlocked: false, funded: false, leaveSigned: false,
        awayLeft: 0, returned: false, keepsake: false, cleanWins: 0,
        act3: false, act4: false, act5: false, favorDone: false, promoted: false,
      },
      market: { unlocked: false, held: [], returned: [], act3: false, act4: false, act5: false },
      tavern: {
        unlocked: false, vipHeld: 0, vipDelivered: 0,
        contractIdx: 0, contractsDone: [], intel: 0,
        act3: false, act4: false, act5: false, palaceReady: false,
      },
      bookie: {
        unlocked: false, wealthSeen: 0, act3: false, act4: false, act5: false,
        paydayTease: false, fixAccepted: false, fixDone: false, betrayed: false,
        fateDone: false, fate: "",
      },
      leader: {
        acknowledged: false, decreePosted: false,
        mirrorDone: false, gloveRumor: false, mercyDone: false,
        scarRevealed: false, named: false, yielded: false,
      },
    };
  }

  function emptyLastEvent() {
    return {
      bout: null,
      boutLabel: "",
      opponent: "",
      bet: null,
      fameTier: 0,
      gearUpgraded: false,
      streak: 0,
      salutes: 0,
      hpRatio: 1,
    };
  }

  function emptyReputation() {
    return { defiant: 0, pragmatic: 0, kind: 0, greedy: 0 };
  }

  function emptyRivalSlot(id) {
    return {
      id: id,
      met: false,
      act: "",
      beaten: 0,
      spared: 0,
      romance: 0,
      mercyGrudge: false,
      notes: false,
      ending: "",
      seenBeats: [],
      lastFightRun: 0,
      recovering: false,
      /* VERSION 9+ — Drusus fight 5 mandatory kill. */
      fallen: false,
      /* VERSION 10+ — Act IV rematch Spare/Kill fate + perk flags. */
      fate: "",
      perk: "",
    };
  }

  function emptyRivals() {
    const out = {};
    const roster = (Data().RIVALS) || {};
    Object.keys(roster).forEach((id) => { out[id] = emptyRivalSlot(id); });
    return out;
  }

  function emptyState() {
    const chars = {};
    Object.keys(Data().CHARACTERS).forEach((id) => {
      chars[id] = { bond: 0, seen: [], lastBeatRun: 0 };
    });
    /* Synthetic slot so Leader Act V beats can track seen/bond like townsfolk. */
    chars.leader = { bond: 0, seen: [], lastBeatRun: 0 };
    /* Rival dialogue slots (not hub NPCs). */
    Object.keys(Data().RIVALS || {}).forEach((id) => {
      chars[id] = { bond: 0, seen: [], lastBeatRun: 0 };
    });
    return {
      version: Data().VERSION,
      runNumber: 0,
      deaths: 0,
      lifetimeWins: 0,
      hypePeak: 0,
      pendingDeathTalk: false,
      pendingWinTalk: false,
      pendingEcho: false,
      deathTalkChars: {},
      winTalkChars: {},
      echoTalkChars: {},
      reactiveTalkChars: {},
      careerTagged: false,
      attitude: { spite: 0, humor: 0, grit: 0, mercy: 0 },
      reputation: emptyReputation(),
      flags: {},
      callbacks: {},
      clues: {},
      fanTier: 0,
      characters: chars,
      seenIds: {},
      missions: emptyMissions(),
      betting: { betsWon: 0, betsLost: 0, netProfit: 0, divesTaken: 0 },
      fallenRunners: [],
      runHistory: [],
      lastEvent: emptyLastEvent(),
      runTags: [],
      fighterName: "",
      activeBeatId: null,
      lineIndex: 0,
      choiceMade: false,
      /* Act V / NG+ continuity (VERSION 6+) */
      cycleCount: 0,
      bookieIdentity: "felix",
      yardIdentity: "bran",
      felixFate: "",
      leaderName: "",
      previousCrownName: "",
      endings: {},
      crownComplete: false,
      /* VERSION 7+ — district street events (once per cycle, act-gated) */
      streetSeen: {},
      streetLog: [],
      pendingStreetCheck: false,
      /* VERSION 8+ — six named rivals (clinic recovery; permadeath deferred) */
      rivals: emptyRivals(),
      pendingRivalBeat: null,
      pendingRivalFight: null,
      /* VERSION 9+ — Cold Stands after killing Drusus (fight 5 crowd betrayal). */
      crowdColdBouts: 0,
      /* VERSION 10+ — Act IV rival fate payoffs (keepsakes / street captain / odds edge). */
      rivalPerks: emptyRivalPerks(),
      /* VERSION 12+ — New Prisoner, New Season: Yard Wall + ladder reset on death. */
      prisonerNumber: 1,
      fallenPrisoners: [],
      hasSeenVarroReveal: false,
      prisonerWins: 0,
      lastKillerRival: "",
      pendingPredecessorEcho: false,
      lastDeathSummary: null,
      /* VERSION 13+ — Brotherhood / Six Seats / world vs arena progression. */
      worldAct: "I",
      worldFlags: {},
      brotherhood: null,
      brotherhoodTrust: null,
      seats: null,
      champions: null,
      rivalOutcomes: null,
      bloodGames: { announced: false, districtAck: false },
      campaignArchive: [],
      prisoner: null,
      personalBonds: null,
      romancePartnerId: "",
      romancePrisonerId: "",
      sabinaGriefCooldown: 0,
      legacyBackup: null,
      coldStandsTotal: 0,
      _domains: true,
    };
  }

  function ensureCampaignDomains(st) {
    st = st || state;
    // Most calls inspect a live campaign. Only allocate the starter roster
    // and its history when bootstrapping or filling a partial save.
    const domains = (!st.brotherhood || !st.brotherhoodTrust || !st.seats ||
      !st.champions || !st.rivalOutcomes || !st.personalBonds || !st.prisoner)
      ? emptyCampaignDomains() : null;
    if (!st.brotherhood) st.brotherhood = domains.brotherhood;
    if (!st.brotherhoodTrust) st.brotherhoodTrust = domains.brotherhoodTrust;
    if (!st.seats) st.seats = domains.seats;
    if (!st.champions) st.champions = domains.champions;
    if (!st.rivalOutcomes) st.rivalOutcomes = domains.rivalOutcomes;
    if (!st.bloodGames || typeof st.bloodGames !== "object") {
      st.bloodGames = { announced: false, districtAck: false };
    }
    if (!Array.isArray(st.campaignArchive)) st.campaignArchive = [];
    if (!st.worldFlags || typeof st.worldFlags !== "object") st.worldFlags = {};
    if (!st.worldAct) st.worldAct = "I";
    if (!st.personalBonds) st.personalBonds = domains.personalBonds;
    if (!st.prisoner) {
      const B = Brotherhood();
      st.prisoner = B
        ? B.generatePrisoner(Math.max(1, st.prisonerNumber | 0), [], "boot")
        : domains.prisoner;
    }
    /* Validate seats after any load. */
    const S = Seats();
    if (S && S.validateSeats) {
      const fixed = S.validateSeats(st.seats, st.champions, st.rivalOutcomes);
      st.seats = fixed.seats;
      st.champions = fixed.champions;
      st.rivalOutcomes = fixed.outcomes;
    }
    return st;
  }

  function applyPerkFlags(flags,perks) {
    if (!perks) return;
    const keys = {
      throneCompanion: "sabina-throne", streetCaptain: "titus-street-captain",
      veteranKeepsake: "decimus-keepsake", cornerRefused: "decimus-corner-refused",
      oddsHacker: "quintus-odds-hacker", arenaSaboteur: "quintus-arena-sabotage",
      gildedTrophy: "aurelius-gilded-trophy", drugWreck: "aurelius-drug-wreck",
      debtTorn: "sabina-debt-torn",
    };
    for (const [perk,flag] of Object.entries(keys)) if (perks[perk]) flags[flag] = true;
  }

  function emptyRivalPerks() {
    return {
      throneCompanion: false,
      streetCaptain: false,
      veteranKeepsake: false,
      cornerRefused: false,
      oddsHacker: false,
      arenaSaboteur: false,
      gildedTrophy: false,
      drugWreck: false,
      debtTorn: false,
      /* VERSION 13+ — Brotherhood armory / alliance unlocks from permanent outcomes. */
      masterworkRiposte: false,
      concealedWeapon: false,
      ironWallPlate: false,
      advancedFeint: false,
      imperialPlate: false,
      showboatFlourish: false,
      sabinaTraining: false,
      titusIntel: false,
      decimusKnowledge: false,
      highBoxIntel: false,
    };
  }

  function Seats() {
    return window.GS_SEATS || null;
  }

  function Brotherhood() {
    return window.GS_BROTHERHOOD || null;
  }

  function emptyCampaignDomains() {
    const S = Seats();
    const B = Brotherhood();
    return {
      worldAct: "I",
      worldFlags: {},
      brotherhood: B ? B.emptyBrotherhood() : {
        tier: 0, resources: 0, chest: 0, journal: [], armory: { blueprints: [], trophies: [], techniques: [] },
        techniques: [], barracksLevel: 0, knownVarro: false, bloodGamesAnnounced: false,
        bloodGamesDistrictAck: false, showboatUnlocked: false, showboatDesc: "",
        campaignAlliances: {}, campaignConsequences: {}, secrets: [], evidence: [],
      },
      brotherhoodTrust: B ? B.emptyTrust() : {},
      seats: S ? S.emptySeatsState() : {},
      champions: S ? S.emptyChampionsRegistry() : {},
      rivalOutcomes: S ? S.emptyOutcomes() : {},
      bloodGames: { announced: false, districtAck: false },
      campaignArchive: [],
      prisoner: B ? B.emptyPrisonerIdentity() : null,
      personalBonds: B ? B.emptyPersonalBonds() : {},
      romancePartnerId: "",
      romancePrisonerId: "",
      sabinaGriefCooldown: 0,
      legacyBackup: null,
    };
  }

  function migrateMissions(raw) {
    const base = emptyMissions();
    if (!raw || typeof raw !== "object") return base;
    ["smith", "healer", "yard", "market", "tavern", "bookie", "leader"].forEach((key) => {
      const src = raw[key];
      if (!src || typeof src !== "object") return;
      const dst = base[key];
      Object.keys(dst).forEach((field) => {
        if (src[field] == null) return;
        if (Array.isArray(dst[field])) {
          dst[field] = Array.isArray(src[field]) ? src[field].slice(0, 20) : dst[field];
        } else if (typeof dst[field] === "boolean") {
          dst[field] = !!src[field];
        } else if (typeof dst[field] === "number") {
          dst[field] = Math.max(0, src[field] | 0);
        }
      });
    });
    return base;
  }

  function migrateFallen(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(-24).map((f) => ({
      name: String((f && f.name) || "A prisoner").slice(0, 40),
      runNumber: Math.max(1, (f && f.runNumber) | 0),
      wins: Math.max(0, (f && f.wins) | 0),
      cause: String((f && f.cause) || "the sand").slice(0, 80),
      opponent: String((f && f.opponent) || "").slice(0, 60),
      tag: String((f && f.tag) || "pit meat").slice(0, 40),
      tone: String((f && f.tone) || "grit").slice(0, 20),
      epitaph: String((f && f.epitaph) || "").slice(0, 120),
      number: Math.max(0, (f && (f.number | 0)) || 0),
      killedBy: String((f && (f.killedBy || f.opponent)) || "").slice(0, 60),
      actReached: String((f && f.actReached) || "").slice(0, 8),
      rivalsKilled: Math.max(0, (f && f.rivalsKilled) | 0),
      rivalsSpared: Math.max(0, (f && f.rivalsSpared) | 0),
      reachedVarroPhase2: !!(f && f.reachedVarroPhase2),
      tribute: String(f?.tribute || "").slice(0,60),
      killerRivalId: String((f && f.killerRivalId) || "").slice(0, 24),
    }));
  }

  function migrateFallenPrisoners(list, fallbackFallen) {
    if (Array.isArray(list) && list.length) return migrateFallen(list);
    /* VERSION 11 → 12: promote legacy fallenRunners into Yard Wall entries. */
    return migrateFallen(fallbackFallen || []).map((f, i) => Object.assign({}, f, {
      number: f.number || Math.max(1, f.runNumber || (i + 1)),
      killedBy: f.killedBy || f.opponent || f.cause || "the sand",
    }));
  }

  function migrateLastEvent(raw) {
    const base = emptyLastEvent();
    if (!raw || typeof raw !== "object") return base;
    base.bout = raw.bout || null;
    base.boutLabel = String(raw.boutLabel || "").slice(0, 80);
    base.opponent = String(raw.opponent || "").slice(0, 60);
    base.bet = raw.bet || null;
    base.fameTier = Math.max(0, raw.fameTier | 0);
    base.gearUpgraded = !!raw.gearUpgraded;
    base.streak = Math.max(0, raw.streak | 0);
    base.salutes = Math.max(0, raw.salutes | 0);
    base.hpRatio = typeof raw.hpRatio === "number" ? raw.hpRatio : 1;
    return base;
  }

  function migrate(raw) {
    const base = emptyState();
    if (!raw || typeof raw !== "object") return base;
    base.runNumber = Math.max(0, raw.runNumber | 0);
    base.deaths = Math.max(0, raw.deaths | 0);
    base.lifetimeWins = Math.max(0, raw.lifetimeWins | 0);
    base.hypePeak = Math.max(0, raw.hypePeak | 0);
    base.pendingDeathTalk = !!raw.pendingDeathTalk;
    base.pendingWinTalk = !!raw.pendingWinTalk;
    base.pendingEcho = !!raw.pendingEcho || (!!raw.pendingDeathTalk && (raw.deaths | 0) > 0);
    base.deathTalkChars = raw.deathTalkChars && typeof raw.deathTalkChars === "object" ? raw.deathTalkChars : {};
    base.winTalkChars = raw.winTalkChars && typeof raw.winTalkChars === "object" ? raw.winTalkChars : {};
    base.echoTalkChars = raw.echoTalkChars && typeof raw.echoTalkChars === "object" ? raw.echoTalkChars : {};
    base.reactiveTalkChars = raw.reactiveTalkChars && typeof raw.reactiveTalkChars === "object" ? raw.reactiveTalkChars : {};
    base.careerTagged = !!raw.careerTagged;
    base.fanTier = Math.max(0, Math.min(Data().FAN.length - 1, raw.fanTier | 0));
    base.fighterName = String(raw.fighterName || "").slice(0, 40);
    base.runTags = Array.isArray(raw.runTags) ? raw.runTags.slice(0, 12).map(String) : [];
    ATTITUDE.forEach((k) => {
      base.attitude[k] = Math.max(0, (raw.attitude && raw.attitude[k]) | 0);
    });
    REPUTATION.forEach((k) => {
      base.reputation[k] = Math.max(0, (raw.reputation && raw.reputation[k]) | 0);
    });
    for (const field of ["flags","worldFlags","callbacks","clues","seenIds","streetSeen"]) {
      const saved = raw[field];
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) continue;
      base[field] = Object.fromEntries(Object.keys(saved).filter(k => saved[k]).map(k => [k,true]));
    }
    Object.keys(base.characters).forEach((id) => {
      const src = raw.characters && raw.characters[id];
      if (!src) return;
      base.characters[id].bond = Math.max(0, Math.min(Data().BOND.length - 1, src.bond | 0));
      base.characters[id].seen = Array.isArray(src.seen) ? src.seen.slice(0, 40) : [];
      base.characters[id].lastBeatRun = src.lastBeatRun | 0;
    });
    base.missions = migrateMissions(raw.missions);
    /* VERSION 5 → 6: preserve Act I–IV progress; add cycle fields with safe defaults.
       VERSION 6 → 7: street events (seen/log) default empty; never wipe Act I–V / NG+ progress.
       VERSION 7 → 8: rivals roster defaults empty; preserve street / Act I–V / NG+.
       VERSION 8 → 9: rival.fallen + crowdColdBouts (Drusus fight-5 kill); clinic rivals unchanged.
       VERSION 9 → 10: Act IV Spare/Kill fate + rivalPerks for five surviving rivals.
       VERSION 10 → 11: Act V Rigged Executioner + two-phase Varro finale; Severus→Varro rename.
       VERSION 11 → 12: New Prisoner season — prisonerNumber, fallenPrisoners Yard Wall, hasSeenVarroReveal.
       VERSION 12 → 13: Brotherhood / Six Seats / permanent campaign outcomes / world vs arena acts.
         Critical: do NOT treat historical rival kills from prior V12 prisoners as permanent campaign
         deaths — V12 wiped rivals on every death, so only the ACTIVE climb's unresolved/fated
         rivals may migrate into rivalOutcomes. */
    base.cycleCount = Math.max(0, raw.cycleCount | 0);
    base.bookieIdentity = ["felix", "cassius", "felix-leashed", "felix-zeroed"].indexOf(raw.bookieIdentity) >= 0
      ? raw.bookieIdentity
      : "felix";
    base.yardIdentity = raw.yardIdentity === "rufus" ? "rufus" : "bran";
    base.felixFate = ["pit", "leash", "zero"].indexOf(raw.felixFate) >= 0 ? raw.felixFate : "";
    base.leaderName = String(raw.leaderName || "").slice(0, 40);
    if (base.leaderName === "Severus") base.leaderName = "Varro";
    base.previousCrownName = String(raw.previousCrownName || "").slice(0, 40);
    base.endings = raw.endings && typeof raw.endings === "object" ? Object.assign({}, raw.endings) : {};
    base.crownComplete = !!raw.crownComplete;
    if (base.felixFate === "pit") base.bookieIdentity = "cassius";
    else if (base.felixFate === "leash") base.bookieIdentity = "felix-leashed";
    else if (base.felixFate === "zero") base.bookieIdentity = "felix-zeroed";
    /* Rufus only after a New Cycle that carries Bran's promotion — not mid-Act-V. */
    if (raw.flags && raw.flags["yard-rufus"]) base.yardIdentity = "rufus";
    else if ((base.cycleCount | 0) > 0 && (base.endings && base.endings.bran || raw.flags && raw.flags["bran-promoted"])) {
      base.yardIdentity = "rufus";
      base.flags["yard-rufus"] = true;
    }
    if (raw.betting && typeof raw.betting === "object") {
      base.betting = {
        betsWon: Math.max(0, raw.betting.betsWon | 0),
        betsLost: Math.max(0, raw.betting.betsLost | 0),
        netProfit: raw.betting.netProfit | 0,
        divesTaken: Math.max(0, raw.betting.divesTaken | 0),
      };
    }
    const fallen = migrateFallen(raw.fallenRunners || raw.runHistory);
    base.fallenRunners = fallen;
    base.runHistory = fallen.slice();
    base.fallenPrisoners = migrateFallenPrisoners(raw.fallenPrisoners, fallen);
    base.prisonerNumber = Math.max(
      1,
      raw.prisonerNumber | 0,
      (base.fallenPrisoners.length | 0) + 1,
      (base.deaths | 0) + 1
    );
    base.hasSeenVarroReveal = !!(raw.hasSeenVarroReveal ||
      (raw.flags && (raw.flags["act5-varro-phase2"] || raw.flags["crown-scar-revealed"])) ||
      (raw.flags && raw.flags["leader-named"] && raw.flags["act5-varro-defeated"]));
    base.prisonerWins = Math.max(0, raw.prisonerWins | 0);
    base.lastKillerRival = String(raw.lastKillerRival || "").slice(0, 24);
    base.pendingPredecessorEcho = !!raw.pendingPredecessorEcho ||
      (!!raw.pendingEcho && (base.prisonerNumber | 0) > 1);
    if (raw.lastDeathSummary && typeof raw.lastDeathSummary === "object") {
      base.lastDeathSummary = {
        number: Math.max(1, raw.lastDeathSummary.number | 0),
        name: String(raw.lastDeathSummary.name || "A prisoner").slice(0, 40),
        killedBy: String(raw.lastDeathSummary.killedBy || "the sand").slice(0, 60),
        actReached: String(raw.lastDeathSummary.actReached || "").slice(0, 8),
        wins: Math.max(0, raw.lastDeathSummary.wins | 0),
        nextPrisoner: Math.max(1, raw.lastDeathSummary.nextPrisoner | 0),
        legendPts: Math.max(0, raw.lastDeathSummary.legendPts | 0),
        rivalsKilled: Math.max(0, raw.lastDeathSummary.rivalsKilled | 0),
        rivalsSpared: Math.max(0, raw.lastDeathSummary.rivalsSpared | 0),
        reachedVarroPhase2: !!raw.lastDeathSummary.reachedVarroPhase2,
        succession: String(raw.lastDeathSummary.succession || ""),
        identity: raw.lastDeathSummary.identity || null,
      };
    } else {
      base.lastDeathSummary = null;
    }
    base.lastEvent = migrateLastEvent(raw.lastEvent);
    base.streetLog = Array.isArray(raw.streetLog)
      ? raw.streetLog.slice(-24).map((row) => ({
          id: String((row && row.id) || "").slice(0, 64),
          title: String((row && row.title) || "").slice(0, 80),
          act: String((row && row.act) || "").slice(0, 8),
          choice: String((row && row.choice) || "").slice(0, 120),
          at: Math.max(0, (row && row.at) | 0),
        })).filter((row) => row.id)
      : [];
    base.pendingStreetCheck = !!raw.pendingStreetCheck;
    base.rivals = emptyRivals();
    if (raw.rivals && typeof raw.rivals === "object") {
      Object.keys(base.rivals).forEach((id) => {
        const src = raw.rivals[id];
        if (!src || typeof src !== "object") return;
        const dst = base.rivals[id];
        dst.met = !!src.met;
        dst.act = String(src.act || "").slice(0, 8);
        dst.beaten = Math.max(0, src.beaten | 0);
        dst.spared = Math.max(0, src.spared | 0);
        dst.romance = Math.max(0, Math.min(3, src.romance | 0));
        dst.mercyGrudge = !!src.mercyGrudge;
        dst.notes = !!src.notes;
        dst.ending = String(src.ending || "").slice(0, 40);
        dst.seenBeats = Array.isArray(src.seenBeats) ? src.seenBeats.slice(0, 40).map(String) : [];
        dst.lastFightRun = Math.max(0, src.lastFightRun | 0);
        dst.recovering = !!src.recovering && !src.fallen;
        dst.fallen = !!src.fallen;
        dst.fate = String(src.fate || "").slice(0, 24);
        dst.perk = String(src.perk || "").slice(0, 40);
        if (dst.fallen) {
          dst.recovering = false;
          if (!dst.ending) dst.ending = "fallen";
        }
      });
    }
    base.crowdColdBouts = Math.max(0, Math.min(8, raw.crowdColdBouts | 0));
    if (base.rivals && base.rivals.drusus && base.rivals.drusus.fallen) {
      base.flags["drusus-fallen"] = true;
      base.flags["drusus-killed"] = true;
    }
    base.rivalPerks = emptyRivalPerks();
    if (raw.rivalPerks && typeof raw.rivalPerks === "object") {
      Object.keys(base.rivalPerks).forEach((k) => {
        if (raw.rivalPerks[k]) base.rivalPerks[k] = true;
      });
    }
    Object.keys(base.rivals || {}).forEach((id) => {
      const slot = base.rivals[id];
      if (!slot) return;
      if (slot.fate === "spare" || slot.fate === "act4-spare") base.flags[id + "-act4-spared"] = true;
      if (slot.fate === "kill" || slot.fate === "act4-kill") base.flags[id + "-act4-killed"] = true;
      if (slot.perk) base.flags["perk-" + slot.perk] = true;
    });
    applyPerkFlags(base.flags,base.rivalPerks);
    base.pendingRivalBeat = raw.pendingRivalBeat ? String(raw.pendingRivalBeat).slice(0, 80) : null;
    base.pendingRivalFight = raw.pendingRivalFight ? String(raw.pendingRivalFight).slice(0, 40) : null;
    /* VERSION 13 domains — backup legacy blob once, then migrate carefully. */
    const prevVersion = Math.max(0, raw.version | 0);
    if (prevVersion > 0 && prevVersion < 13 && !raw.legacyBackup) {
      try {
        base.legacyBackup = {
          version: prevVersion,
          at: Date.now(),
          rivals: raw.rivals || null,
          rivalPerks: raw.rivalPerks || null,
          flags: raw.flags || null,
          prisonerNumber: raw.prisonerNumber | 0,
        };
      } catch (err) { base.legacyBackup = { version: prevVersion, at: Date.now() }; }
    } else if (raw.legacyBackup) {
      base.legacyBackup = raw.legacyBackup;
    }

    ensureCampaignDomains(base);

    const B = Brotherhood();
    if (B && B.migrateTrustFromCharacters) {
      if (!raw.brotherhoodTrust) {
        base.brotherhoodTrust = B.migrateTrustFromCharacters(base.characters);
      } else {
        base.brotherhoodTrust = Object.assign(B.emptyTrust(), raw.brotherhoodTrust);
      }
    }
    if (raw.personalBonds && typeof raw.personalBonds === "object") {
      base.personalBonds = Object.assign(B ? B.emptyPersonalBonds() : {}, raw.personalBonds);
    } else {
      base.personalBonds = B ? B.emptyPersonalBonds() : {};
    }
    if (raw.brotherhood && typeof raw.brotherhood === "object") {
      base.brotherhood = Object.assign(B ? B.emptyBrotherhood() : {}, raw.brotherhood);
      if (raw.brotherhood.armory) {
        base.brotherhood.armory = Object.assign(
          { blueprints: [], trophies: [], techniques: [] },
          raw.brotherhood.armory
        );
      }
    }
    base.brotherhood.barracksLevel=Math.min(3,Math.max(0,base.brotherhood.barracksLevel|0));
    if (!["step","chant","steel"].includes(base.brotherhood.drill)) base.brotherhood.drill="step";
    if (raw.bloodGames && typeof raw.bloodGames === "object") {
      base.bloodGames = {
        announced: !!raw.bloodGames.announced,
        districtAck: !!raw.bloodGames.districtAck,
      };
    }
    // Older v13 loads kept the duplicate flags but lost worldFlags.
    for (const key of ["act3","act4","act5"]) {
      if (base.flags["world-" + key]) base.worldFlags[key] = true;
    }
    if (["I","II","III","IV","V"].includes(raw.worldAct)) base.worldAct = raw.worldAct;
    else if (base.flags["act5"] || base.crownComplete) base.worldAct = "V";
    else if (base.flags["act4"]) base.worldAct = "IV";
    else if (base.flags["act3"]) base.worldAct = "III";
    else if ((base.prisonerNumber | 0) > 1 ? (base.prisonerWins | 0) >= 2 : (base.runNumber | 0) >= 3) {
      base.worldAct = "II";
    } else base.worldAct = "I";

    if (Array.isArray(raw.campaignArchive)) base.campaignArchive = raw.campaignArchive.slice(-8);
    base.romancePartnerId = String(raw.romancePartnerId || "").slice(0, 24);
    base.romancePrisonerId = String(raw.romancePrisonerId || "").slice(0, 40);
    base.sabinaGriefCooldown = Math.max(0, raw.sabinaGriefCooldown | 0);
    base.coldStandsTotal = Math.max(base.crowdColdBouts | 0, raw.coldStandsTotal | 0);

    const S = Seats();
    if (S) {
      if (raw.seats && typeof raw.seats === "object") base.seats = raw.seats;
      if (raw.champions && typeof raw.champions === "object") {
        base.champions = Object.assign(S.emptyChampionsRegistry(), raw.champions);
      }
      if (raw.rivalOutcomes && typeof raw.rivalOutcomes === "object") {
        base.rivalOutcomes = Object.assign(S.emptyOutcomes(), raw.rivalOutcomes);
      } else if (prevVersion < 13) {
        /* Active-climb fate only — never invent history from Yard Wall. */
        base.rivalOutcomes = S.emptyOutcomes();
        Object.keys(base.rivals || {}).forEach((id) => {
          const slot = base.rivals[id];
          if (!slot) return;
          const bag = { seats: base.seats, champions: base.champions, outcomes: base.rivalOutcomes };
          if (slot.fallen || slot.fate === "kill" || slot.fate === "act4-kill") {
            const res = S.resolveOriginalOutcome(bag, id, true, base.prisonerNumber | 0);
            if (res && res.ok) {
              base.seats = bag.seats;
              base.champions = bag.champions;
              base.rivalOutcomes = bag.outcomes;
            }
          } else if (slot.fate === "spare" || slot.fate === "act4-spare") {
            const res = S.resolveOriginalOutcome(bag, id, false, base.prisonerNumber | 0);
            if (res && res.ok) {
              base.seats = bag.seats;
              base.champions = bag.champions;
              base.rivalOutcomes = bag.outcomes;
            }
          }
        });
      }
      const fixed = S.validateSeats(base.seats, base.champions, base.rivalOutcomes);
      base.seats = fixed.seats;
      base.champions = fixed.champions;
      base.rivalOutcomes = fixed.outcomes;
    }

    if (raw.prisoner && typeof raw.prisoner === "object") {
      base.prisoner = Object.assign(B ? B.emptyPrisonerIdentity() : {}, raw.prisoner);
    } else if (B) {
      base.prisoner = B.generatePrisoner(
        Math.max(1, base.prisonerNumber | 0),
        (base.fallenPrisoners || []).map((f) => f.name),
        "migrate-" + (base.fighterName || "")
      );
      if (base.fighterName) base.prisoner.name = base.fighterName;
    }

    if (base.hasSeenVarroReveal && base.brotherhood) base.brotherhood.knownVarro = true;
    if (base.bloodGames.announced && base.brotherhood) {
      base.brotherhood.bloodGamesAnnounced = true;
      base.brotherhood.bloodGamesDistrictAck = !!base.bloodGames.districtAck;
    }
    syncBarracks(base);
    base.version = Data().VERSION;
    return base;
  }

  function loadFromStorage() {
    let raw;
    try { raw = localStorage.getItem(KEY); } catch (err) { raw = null; }
    if (!raw) {
      const fresh = emptyState();
      ensureCampaignDomains(fresh);
      return fresh;
    }
    try {
      const loaded = migrate(JSON.parse(raw));
      ensureCampaignDomains(loaded);
      save(loaded);
      return loaded;
    } catch (err) {
      const fresh = emptyState();
      ensureCampaignDomains(fresh);
      return fresh;
    }
  }

  // Apply campaign milestones before play as well as on migration. Otherwise
  // the same drill gains stamina just by loading the saved campaign.
  function syncBarracks(base) {
    const B = Brotherhood();
    if (B && B.syncBrotherhoodTier) {
      base.brotherhood = B.syncBrotherhoodTier(base.brotherhood, {
        deaths: base.deaths,
        prisonerNumber: base.prisonerNumber,
        worldAct: base.worldAct,
        lifetimeWins: base.lifetimeWins,
        bloodGamesAnnounced: base.bloodGames.announced,
        knownVarro: base.hasSeenVarroReveal,
        secretList: (base.brotherhood && base.brotherhood.secrets) || [],
      });
      window.GS_ARMORY?.sync(base,B);
    }
  }

  function save(state) {
    try {
      syncBarracks(state);
      const copy = JSON.parse(JSON.stringify(state));
      copy.activeBeatId = null;
      copy.lineIndex = 0;
      copy.choiceMade = false;
      localStorage.setItem(KEY, JSON.stringify(copy));
    } catch (err) { /* private mode */ }
  }

  let state = loadFromStorage();

  function load() {
    state = loadFromStorage();
    return state;
  }
  let session = {
    beat: null,
    lineIndex: 0,
    closing: false,
    showingReply: false,
    revealDone: true,
    revealTimer: null,
    revealToken: 0,
    streetChoiceLogged: false,
  };
  let onCloseHook = null;
  let toastTimer = null;
  let voiceCtx = null;
  let voiceLastPip = 0;

  /* Soft per-character voice pips during dialogue reveal (respects SFX mute). */
  const VOICE_PIP = {
    smith: { f: 108, type: "triangle", vol: 0.034, jitter: 6 },
    decimus: { f: 102, type: "triangle", vol: 0.034, jitter: 5 },
    healer: { f: 224, type: "sine", vol: 0.026, jitter: 8 },
    sabina: { f: 214, type: "sine", vol: 0.026, jitter: 7 },
    market: { f: 392, type: "square", vol: 0.016, jitter: 18 },
    bookie: { f: 360, type: "square", vol: 0.016, jitter: 16 },
    quintus: { f: 348, type: "square", vol: 0.017, jitter: 14 },
    cassius: { f: 350, type: "square", vol: 0.016, jitter: 14 },
    leader: { f: 82, type: "sine", vol: 0.04, jitter: 3 },
    aurelius: { f: 92, type: "sine", vol: 0.036, jitter: 4 },
    yard: { f: 148, type: "triangle", vol: 0.024, jitter: 5 },
    tavern: { f: 168, type: "triangle", vol: 0.024, jitter: 6 },
    rufus: { f: 156, type: "triangle", vol: 0.024, jitter: 5 },
    drusus: { f: 132, type: "triangle", vol: 0.028, jitter: 9 },
    titus: { f: 300, type: "square", vol: 0.018, jitter: 20 },
  };

  function sfxMuted() {
    try {
      return !!(window.GS_AUDIO && typeof window.GS_AUDIO.isMuted === "function" && window.GS_AUDIO.isMuted());
    } catch (err) {
      return false;
    }
  }

  function ensureVoiceCtx() {
    if (voiceCtx) return voiceCtx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      voiceCtx = new AC();
    } catch (err) {
      voiceCtx = null;
    }
    return voiceCtx;
  }

  function playVoicePip(characterId) {
    if (sfxMuted()) return;
    const a = ensureVoiceCtx();
    if (!a) return;
    if (a.state === "suspended") {
      try { a.resume(); } catch (err) { /* ignore */ }
    }
    const now = a.currentTime;
    if (now - voiceLastPip < 0.028) return;
    voiceLastPip = now;
    const who = characterWho(characterId) || {};
    const key = characterId === "leader" ? "leader"
      : (VOICE_PIP[characterId] ? characterId
        : (who.portrait && VOICE_PIP[who.portrait] ? who.portrait : "yard"));
    const profile = VOICE_PIP[key] || VOICE_PIP.yard;
    try {
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = profile.type || "triangle";
      const f = Math.max(60, (profile.f || 160) + (Math.random() * 2 - 1) * (profile.jitter || 6));
      o.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, profile.vol || 0.02), now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      o.connect(g);
      g.connect(a.destination);
      o.start(now);
      o.stop(now + 0.055);
    } catch (err) { /* ignore */ }
  }

  function stopReveal() {
    if (session.revealTimer) {
      clearTimeout(session.revealTimer);
      session.revealTimer = null;
    }
    session.revealToken = (session.revealToken | 0) + 1;
    session.revealDone = true;
    const bust = document.querySelector("#story-overlay .story-portrait.dialogue-bust");
    if (bust) bust.classList.remove("is-talking");
  }

  /** Split a dialogue line into stage / spoken segments (curly or straight quotes). */
  function parseLineSegments(line) {
    const raw = String(line == null ? "" : line);
    const segs = [];
    const re = /[“"]([^”"]*)[”"]/g;
    let last = 0;
    let m;
    while ((m = re.exec(raw))) {
      if (m.index > last) {
        const stage = raw.slice(last, m.index);
        if (stage) segs.push({ kind: "stage", text: stage });
      }
      segs.push({ kind: "spoken", text: "“" + m[1] + "”" });
      last = m.index + m[0].length;
    }
    if (last < raw.length) segs.push({ kind: "stage", text: raw.slice(last) });
    if (!segs.length) segs.push({ kind: "stage", text: raw });
    return segs;
  }

  function lineHasSpoken(line) {
    return parseLineSegments(line).some((s) => s.kind === "spoken");
  }

  function renderLineContent(p, line, visibleChars, showCaret) {
    p.replaceChildren();
    const segs = parseLineSegments(line);
    let remaining = visibleChars == null ? Infinity : Math.max(0, visibleChars | 0);
    let hasSpoken = false;
    segs.forEach((seg) => {
      if (remaining <= 0) return;
      const take = seg.text.slice(0, remaining);
      remaining -= take.length;
      if (!take) return;
      if (seg.kind === "spoken") hasSpoken = true;
      p.appendChild(el("span", seg.kind === "spoken" ? "seg-spoken" : "seg-stage", take));
    });
    if (hasSpoken || (visibleChars == null && lineHasSpoken(line))) p.classList.add("has-spoken");
    else p.classList.remove("has-spoken");
    if (showCaret) p.appendChild(el("span", "reveal-caret", "▍"));
  }

  function leaderNickname() {
    const list = Data().LEADER_NICKNAMES || [
      "The Gilded Hand", "The Boxman", "The Old Lion", "The First Chair",
      "The High Box", "The Crown", "The Pale Man",
    ];
    const seed = (state.lifetimeWins | 0) + (state.deaths | 0) + (state.runNumber | 0) * 3;
    return list[seed % list.length];
  }

  function actIIIReady(bout) {
    if (state.flags["act3"]) return true;
    /* New Prisoner seasons re-earn Act III — soft lifetime floors alone never skip the ladder. */
    const seasonWins = Math.max(0, state.prisonerWins | 0);
    const runN = Math.max(1, state.runNumber | 0);
    if (runN < 3 && seasonWins < 2) return false;
    if (seasonWins >= 4) return true;
    if (runN >= 5 && seasonWins >= 2) return true;
    if ((state.lifetimeWins | 0) >= 8 && seasonWins >= 2) return true;
    if ((state.fanTier | 0) >= 2 && (state.lifetimeWins | 0) >= 5 && seasonWins >= 2) return true;
    if (state.flags["leader-decree"] && (state.lifetimeWins | 0) >= 4 && seasonWins >= 1) return true;
    if (bout && bout.won) {
      const colo = bout.tier === "colosseum" || bout.venue === "colosseum" ||
        bout.venue === "finals" || bout.tier === "booked" || bout.final;
      if (colo && seasonWins >= 1) return true;
    }
    const m = state.missions;
    if ((m.smith.returned.length | 0) >= 3 && seasonWins >= 2) return true;
    if ((m.market.returned.length | 0) >= 2 && (state.lifetimeWins | 0) >= 5 && seasonWins >= 2) return true;
    if ((m.tavern.intel | 0) >= 2 && (state.lifetimeWins | 0) >= 6 && seasonWins >= 2) return true;
    return false;
  }

  function actIVReady(bout) {
    if (state.flags["act4"]) return true;
    if (!state.flags["act3"]) return false;
    const seasonWins = Math.max(0, state.prisonerWins | 0);
    /* Preferred: both Act III foreshadowing beats landed this climb. */
    if (state.flags["highbox-mirror"] && state.flags["glove-slip"]) return true;
    /* Soft progression — still requires season climb, never skips rivals. */
    const runN = Math.max(1, state.runNumber | 0);
    if (runN >= 7 && (state.lifetimeWins | 0) >= 12 && seasonWins >= 6) return true;
    if (state.flags["highbox-mirror"] && (state.lifetimeWins | 0) >= 10 && seasonWins >= 4) return true;
    if (state.flags["glove-slip"] && state.flags["felix-payday-tease"] &&
        (state.lifetimeWins | 0) >= 9 && seasonWins >= 4) return true;
    if (state.flags["kaeso-hope-peak"] && state.flags["nix-blood-peace"] &&
        state.flags["felix-payday-tease"] && (state.lifetimeWins | 0) >= 10 && seasonWins >= 4) return true;
    if (bout && bout.won && bout.final && state.flags["highbox-mirror"] && seasonWins >= 3) return true;
    return false;
  }

  function actVReady(bout) {
    if (state.flags["act5"]) return true;
    if (!state.flags["act4"]) return false;
    /* Preferred: Felix betrayal + Act V trap after The Fix — re-earned each season. */
    if (state.flags["felix-betrayed"] && state.flags["act5-trap-set"]) return true;
    if (state.flags["felix-betrayed"] && state.flags["act4-fix-done"]) return true;
    const seasonWins = Math.max(0, state.prisonerWins | 0);
    /* Soft progression / testing — never auto-skip Executioner or Varro Phase 1. */
    if (state.flags["act4-fix-done"] && state.flags["house-cap-lifted"] &&
        (state.lifetimeWins | 0) >= 14 && seasonWins >= 8) return true;
    if (state.flags["act4-fix-done"] && (state.runNumber | 0) >= 8 && seasonWins >= 8) return true;
    if (bout && bout.won && bout.final && state.flags["act4-fix-done"] && seasonWins >= 6) return true;
    return false;
  }

  /**
   * ARENA act — current prisoner's climb toward the Crown.
   * Always reopens at Act I after death so every bout is earned.
   * Drive fight cards, rival offers, Act IV Blood Games fate for THIS prisoner.
   */
  function arenaAct() {
    if (state.flags["act5"] || state.flags["act5-crowned"] || state.crownComplete) return "V";
    if (state.flags["act4"]) return "IV";
    if (state.flags["act3"]) return "III";
    if ((state.prisonerNumber | 0) > 1) {
      return (state.prisonerWins | 0) >= 2 ? "II" : "I";
    }
    return Math.max(1, state.runNumber || 1) >= 3 ? "II" : "I";
  }

  /**
   * WORLD act — permanent narrative state of the district.
   * Survives prisoner death. Town dialogue, Blood Games status, environmental detail.
   */
  function worldAct() {
    if (state.worldAct === "V" || state.worldFlags["act5"] || state.flags["world-act5"] ||
        state.crownComplete) return "V";
    if (state.worldAct === "IV" || state.worldFlags["act4"] || state.flags["world-act4"] ||
        (state.bloodGames && state.bloodGames.announced) || state.flags["blood-games-announced"]) {
      return "IV";
    }
    if (state.worldAct === "III" || state.worldFlags["act3"] || state.flags["world-act3"]) return "III";
    if (state.worldAct === "II") return "II";
    /* Fallback: mirror arena if world hasn't advanced past early climbs. */
    const a = arenaAct();
    if (a === "II" || a === "I") return a;
    return state.worldAct || "I";
  }

  function syncWorldActFromArena() {
    const a = arenaAct();
    const order = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
    const cur = order[state.worldAct] || 1;
    const next = order[a] || 1;
    if (next > cur) {
      state.worldAct = a;
      state.worldFlags = state.worldFlags || {};
      if (a === "III") {
        state.worldFlags["act3"] = true;
        state.flags["world-act3"] = true;
      }
      if (a === "IV") {
        state.worldFlags["act4"] = true;
        state.flags["world-act4"] = true;
        announceBloodGames();
      }
      if (a === "V") {
        state.worldFlags["act5"] = true;
        state.flags["world-act5"] = true;
      }
    }
  }

  function announceBloodGames() {
    ensureCampaignDomains(state);
    if (state.bloodGames.announced) return false;
    state.flags["games-notice-pending"]=true;
    state.bloodGames.announced = true;
    state.bloodGames.districtAck = true;
    state.flags["blood-games"] = true;
    state.flags["blood-games-announced"] = true;
    state.flags["blood-games-ack"] = true;
    if (state.brotherhood) {
      state.brotherhood.bloodGamesAnnounced = true;
      state.brotherhood.bloodGamesDistrictAck = true;
    }
    const B = Brotherhood();
    if (B && B.addJournalEntry) {
      state.brotherhood = B.addJournalEntry(state.brotherhood, {
        prisoner: state.prisonerNumber | 0,
        name: (state.prisoner && state.prisoner.name) || state.fighterName || "",
        text: "The Chair announces the Blood Games. Champion fates become permanent in Act IV.",
      });
    }
    showToast(
      "The Blood Games",
      "The Chair opens the cages. In Act IV, kill or spare a champion and a successor takes their seat. A fresh prisoner starts on protected cards.",
      { kind: "highbox", duration: 5600, portrait: "leader" }
    );
    save(state);
    return true;
  }

  /** Default actNumber = arena act (combat / climb). Use worldAct() for town/narrative. */
  function actNumber() {
    return arenaAct();
  }

  function actTitle() {
    const n = actNumber();
    if (n === "V") return Data().ACT5_TITLE || "The Crown";
    if (n === "IV") {
      if (state.bloodGames && state.bloodGames.announced) return "The Blood Games";
      return Data().ACT4_TITLE || "The Fix";
    }
    if (n === "III") return Data().ACT3_TITLE || "Gilded";
    if (n === "II") return Data().ACT2_TITLE || "Echoes";
    return Data().ACT_TITLE;
  }

  const bookieName=()=>characterWho("bookie").name;
  function leaderDisplayName() {
    const crown = window.GS_DISTRICT?.chair(state);
    if (crown) return state.flags["act5-varro-phase2"] || state.flags["act5-varro-defeated"] ? crown : leaderNickname();
    if (state.flags["leader-named"] || state.leaderName) {
      return state.leaderName || (Data().LEADER && Data().LEADER.realName) || "Varro";
    }
    return leaderNickname();
  }

  function rivalWho(rivalId) {
    const R = (Data().RIVALS || {})[rivalId];
    if (R) {
      return {
        id: R.id,
        name: R.name,
        role: R.title ? (R.role + " · " + R.title) : (R.role || "Rival"),
        hook: R.hook || "",
        portrait: R.portrait || "felix",
        accent: R.accent || "gilt",
        scene: R.scene || "district",
        rival: true,
      };
    }
    const S = Seats();
    const champ = S && S.championMeta(rivalId, state.champions);
    if (!champ) return null;
    return {
      id: champ.id,
      name: champ.name,
      role: champ.title ? ((champ.role || "Champion") + " · " + champ.title) : (champ.role || champ.epithet || "Champion"),
      hook: champ.hook || champ.tagline || "",
      portrait: champ.portrait || champ.spriteKind || champ.id,
      accent: champ.accent || "gilt",
      scene: champ.scene || "district",
      rival: true,
    };
  }

  function ensureRival(id) {
    if (!id) return null;
    state.rivals = state.rivals || emptyRivals();
    if (!state.rivals[id]) state.rivals[id] = emptyRivalSlot(id);
    if (!state.characters[id]) state.characters[id] = { bond: 0, seen: [], lastBeatRun: 0 };
    return state.rivals[id];
  }

  function romanceLabel(n) {
    const table = Data().RIVAL_ROMANCE || ["Steel Only", "Reluctant Respect", "Late-Night Tension", "Something Real"];
    return table[Math.max(0, Math.min(table.length - 1, n | 0))] || table[0];
  }

  function characterWho(characterId) {
    if (characterId === "leader") {
      const L = Data().LEADER || {};
      return {
        id: "leader",
        name: leaderDisplayName(),
        role: window.GS_DISTRICT?.chair(state) ? (state.flags["act5-varro-phase2"] ? "Former Brotherhood champion" : "Leader of Rome") : state.flags["leader-named"] ? "First Legend · Former Crown" : (L.role || "Leader of Rome"),
        hook: L.hook || "Atmosphere first. Mirror last.",
        portrait: L.portrait || "leader",
        accent: L.accent || "gilded",
        scene: L.scene || "grandstand",
      };
    }
    const openingCast = (Data().OPENING_CAST || {})[characterId];
    if (openingCast) {
      return {
        id: openingCast.id || characterId,
        name: openingCast.name,
        role: openingCast.role || "Opening",
        hook: openingCast.hook || "",
        /* Opening NPCs often have no fitting bust — null means hide the frame. */
        portrait: openingCast.portrait || null,
        accent: openingCast.accent || "torch",
        scene: openingCast.scene || "wagon",
      };
    }
    const asRival = rivalWho(characterId);
    if (asRival) return asRival;
    const base = Data().CHARACTERS[characterId];
    if (!base) return null;
    if (characterId === "bookie") {
      if (state.bookieIdentity === "cassius" || state.flags["bookie-cassius"]) {
        const C = Data().CASSIUS || {};
        return Object.assign({}, base, {
          name: C.name || "Cassius",
          role: C.role || base.role,
          hook: C.hook || base.hook,
          portrait: C.portrait || base.portrait,
        });
      }
      if (state.bookieIdentity === "felix-leashed" || state.flags["felix-fate-leash"]) {
        return Object.assign({}, base, {
          name: "Felix",
          role: "Leashed Bookie",
          hook: "Broke silk. Short leash. Still counting.",
        });
      }
      if (state.bookieIdentity === "felix-zeroed" || state.flags["felix-fate-zero"]) {
        return Object.assign({}, base, {
          name: "Felix",
          role: "Town Bookie",
          hook: "Zeroed out. Climbing the coat rack again.",
        });
      }
    }
    if (characterId === "yard" && (state.yardIdentity === "rufus" || state.flags["yard-rufus"])) {
      const R = Data().RUFUS || {};
      return Object.assign({}, base, {
        name: R.name || "Rufus",
        role: R.role || "Yard Guard",
        hook: R.hook || base.hook,
        portrait: R.portrait || base.portrait,
      });
    }
    return base;
  }

  function bookieWealthPool() {
    if (state.bookieIdentity === "cassius" || state.flags["bookie-cassius"]) {
      return Data().FELIX_WEALTH_CASSIUS || Data().FELIX_WEALTH || [];
    }
    if (state.bookieIdentity === "felix-leashed" || state.bookieIdentity === "felix-zeroed" ||
        state.flags["felix-fate-leash"] || state.flags["felix-fate-zero"]) {
      return Data().FELIX_WEALTH_LEASHED || Data().FELIX_WEALTH || [];
    }
    return Data().FELIX_WEALTH || [];
  }

  function lastFallen() {
    const wall = state.fallenPrisoners || [];
    if (wall.length) return wall[wall.length - 1];
    const list = state.fallenRunners || [];
    return list.length ? list[list.length - 1] : null;
  }

  function dominantTone() {
    const rep = state.reputation || emptyReputation();
    let best = "pragmatic";
    let bestN = -1;
    REPUTATION.forEach((k) => {
      if ((rep[k] | 0) > bestN) {
        bestN = rep[k] | 0;
        best = k;
      }
    });
    if (bestN <= 0) {
      const att = state.attitude || {};
      let aBest = "grit";
      let aN = -1;
      ATTITUDE.forEach((k) => {
        if ((att[k] | 0) > aN) {
          aN = att[k] | 0;
          aBest = k;
        }
      });
      return TONE_TO_REP[aBest] || aBest;
    }
    return best;
  }

  function ctx(run) {
    return {
      runNumber: Math.max(1, state.runNumber || 1),
      deaths: state.deaths,
      wins: state.lifetimeWins + (run && run.wins ? run.wins | 0 : 0),
      hypePeak: state.hypePeak,
      fanTier: state.fanTier,
      flags: state.flags,
      callbacks: state.callbacks || {},
      clues: state.clues,
      seenIds: state.seenIds,
      attitude: state.attitude,
      reputation: state.reputation,
      pendingDeathTalk: state.pendingDeathTalk,
      pendingWinTalk: state.pendingWinTalk,
      pendingEcho: state.pendingEcho,
      deathTalkChars: state.deathTalkChars || {},
      winTalkChars: state.winTalkChars || {},
      echoTalkChars: state.echoTalkChars || {},
      reactiveTalkChars: state.reactiveTalkChars || {},
      missions: state.missions,
      lastEvent: state.lastEvent || emptyLastEvent(),
      fallen: lastFallen(),
      run: run || null,
    };
  }

  function missionGate(req, c) {
    if (!req) return true;
    const m = c.missions || state.missions;
    if (req.healerSparedMin != null && (m.healer.spared | 0) < req.healerSparedMin) return false;
    if (req.healerDonatedMin != null && (m.healer.donated | 0) < req.healerDonatedMin) return false;
    if (req.tavernIntelMin != null && (m.tavern.intel | 0) < req.tavernIntelMin) return false;
    if (req.smithReturnedMin != null && (m.smith.returned.length | 0) < req.smithReturnedMin) return false;
    if (req.marketReturnedMin != null && (m.market.returned.length | 0) < req.marketReturnedMin) return false;
    if (req.yardReady) {
      const y = m.yard;
      if (!(y.funded && y.leaveSigned && !y.returned && !(y.awayLeft > 0) && !c.flags["bran-away"])) return false;
    }
    return true;
  }

  function matches(beat, characterId, c) {
    if (beat.character !== characterId) return false;
    const w = beat.when || {};
    if (!state.characters[characterId]) {
      state.characters[characterId] = { bond: 0, seen: [], lastBeatRun: 0 };
    }
    const ch = state.characters[characterId];
    if (!ch) return false;
    if (beat.once && state.seenIds[beat.id]) return false;
    if (w.runMin != null && c.runNumber < w.runMin) return false;
    if (w.runMax != null && c.runNumber > w.runMax) return false;
    if (w.deathsMin != null && c.deaths < w.deathsMin) return false;
    if (w.deathsMax != null && c.deaths > w.deathsMax) return false;
    if (w.winsMin != null && c.wins < w.winsMin) return false;
    if (w.winsMax != null && c.wins > w.winsMax) return false;
    if (w.hypePeakMin != null && c.hypePeak < w.hypePeakMin) return false;
    if (w.bondMin != null && ch.bond < w.bondMin) return false;
    if (w.bondMax != null && ch.bond > w.bondMax) return false;
    if (w.fanMin != null && c.fanTier < w.fanMin) return false;
    if (w.fanMax != null && c.fanTier > w.fanMax) return false;
    if (w.afterDeath) {
      if (!c.pendingDeathTalk || c.deathTalkChars[characterId]) return false;
    }
    if (w.afterWin) {
      if (!c.pendingWinTalk || c.winTalkChars[characterId]) return false;
    }
    if (w.afterEcho) {
      if (!c.pendingEcho || !c.fallen || c.echoTalkChars[characterId]) return false;
      if ((c.deaths | 0) < 1) return false;
    }
    if (w.requireFallen && !c.fallen) return false;
    if (w.lastBout) {
      if (!c.lastEvent || c.lastEvent.bout !== w.lastBout) return false;
      if (c.reactiveTalkChars[characterId + ":" + w.lastBout]) return false;
    }
    if (w.lastBet) {
      if (!c.lastEvent || c.lastEvent.bet !== w.lastBet) return false;
      if (c.reactiveTalkChars[characterId + ":bet:" + w.lastBet]) return false;
    }
    if (w.gearUpgraded) {
      if (!c.lastEvent || !c.lastEvent.gearUpgraded) return false;
      if (c.reactiveTalkChars[characterId + ":gear"]) return false;
    }
    if (w.fameMin != null && (c.lastEvent.fameTier | 0) < w.fameMin && c.fanTier < w.fameMin) return false;
    if (w.cooldown != null && ch.lastBeatRun && c.runNumber - ch.lastBeatRun < w.cooldown) return false;
    if (w.requireFlag && !c.flags[w.requireFlag]) return false;
    if (w.requireFlags) {
      for (let i = 0; i < w.requireFlags.length; i++) {
        if (!c.flags[w.requireFlags[i]]) return false;
      }
    }
    if (w.forbidFlag && c.flags[w.forbidFlag]) return false;
    if (w.forbidFlags) {
      for (let i = 0; i < w.forbidFlags.length; i++) {
        if (c.flags[w.forbidFlags[i]]) return false;
      }
    }
    if (w.requireCallback && !(c.callbacks && c.callbacks[w.requireCallback])) return false;
    if (w.forbidCallback && c.callbacks && c.callbacks[w.forbidCallback]) return false;
    if (w.requireSeen) {
      for (let i = 0; i < w.requireSeen.length; i++) {
        if (!c.seenIds[w.requireSeen[i]]) return false;
      }
    }
    if (w.forbidSeen) {
      for (let i = 0; i < w.forbidSeen.length; i++) {
        if (c.seenIds[w.forbidSeen[i]]) return false;
      }
    }
    if (w.requireClue && !c.clues[w.requireClue]) return false;
    if (w.requireMission && !missionGate(w.requireMission, c)) return false;
    if (w.attitude) {
      for (const k of Object.keys(w.attitude)) {
        if ((c.attitude[k] | 0) < (w.attitude[k] | 0)) return false;
      }
    }
    if (w.reputation) {
      for (const k of Object.keys(w.reputation)) {
        if (((c.reputation && c.reputation[k]) | 0) < (w.reputation[k] | 0)) return false;
      }
    }
    if (w.requireRivalRomanceMin != null) {
      const slot = ensureRival(characterId);
      if (!slot || (slot.romance | 0) < (w.requireRivalRomanceMin | 0)) return false;
    }
    if (w.requireRivalAct) {
      const slot = ensureRival(characterId);
      if (!slot || String(slot.act || "") !== String(w.requireRivalAct)) return false;
    }
    if (w.requireRivalFate) {
      const slot = ensureRival(characterId);
      if (!slot || String(slot.fate || "") !== String(w.requireRivalFate)) return false;
    }
    if (w.forbidRivalFate) {
      const slot = ensureRival(characterId);
      if (slot && slot.fate) return false;
    }
    if (w.requireFallenRival && !rivalFallen(characterId)) return false;
    if (beat.rival && rivalFallen(beat.rival) && !w.allowFallen && !w.requireFallenRival) {
      const fallenOk = (w.requireFlag && /fallen|killed/.test(String(w.requireFlag))) ||
        (w.requireFlags && w.requireFlags.some((f) => /fallen|killed/.test(String(f))));
      if (!fallenOk) return false;
    }
    if (beat.act && beat.rival) {
      if (String(beat.act) !== String(actNumber())) return false;
    }
    if (characterId === "yard" && state.missions.yard.awayLeft > 0) return false;
    return true;
  }

  function allBeats() {
    return (Data().BEATS || []).concat(Data().RIVAL_BEATS || []);
  }

  function pickBeat(characterId, run) {
    const c = ctx(run);
    let best = null;
    let bestPri = -1;
    allBeats().forEach((beat) => {
      if (!matches(beat, characterId, c)) return;
      const pri = beat.priority | 0;
      if (pri > bestPri) {
        best = beat;
        bestPri = pri;
      }
    });
    return best;
  }

  function hasFresh(characterId, run) {
    if (characterId === "yard" && state.missions.yard.awayLeft > 0) return false;
    return !!pickBeat(characterId, run);
  }

  function hubToChar(hubId) {
    const list = Data().CHARACTERS;
    for (const id of Object.keys(list)) {
      if (list[id].hub === hubId) return id;
    }
    return null;
  }

  function portraitKey(characterId) {
    if (characterId==="leader" && state.flags["act5-varro-phase2"] && !window.GS_DISTRICT?.chair(state)) return "varro";
    const champ=state.champions?.[characterId] || Seats()?.HANDCRAFTED?.[characterId];
    if (champ?.generation==="procedural") return champ.spriteKind || "leader";
    if (champ?.generation==="handcrafted") return characterId;
    const who = characterWho(characterId);
    if (who && who.portrait) return who.portrait;
    if (characterId === "leader") return (Data().LEADER && Data().LEADER.portrait) || "leader";
    return characterId;
  }

  function portraitSrc(characterId) {
    const base = Data().PORTRAIT_BASE || "assets/portraits/";
    return base + portraitKey(characterId) + ".webp";
  }

  function accentFor(characterId) {
    const who = characterWho(characterId);
    if (who && who.accent) return who.accent;
    if (characterId === "leader") return (Data().LEADER && Data().LEADER.accent) || "gilded";
    return "forge";
  }

  function sceneKeyFor(characterId, beat) {
    if (beat && beat.scene) return beat.scene;
    if (beat && (beat.echo || (beat.when && beat.when.afterEcho))) return "pit";
    if (characterId === "leader") return "grandstand";
    if (beat && beat.id && /highbox|decree|leader|rail|gilded|mirror|crown|scar/i.test(beat.id)) {
      if (characterId === "leader" || characterId === "tavern" || characterId === "market" || characterId === "smith") {
        return "grandstand";
      }
    }
    const who = characterWho(characterId);
    return (who && who.scene) || "district";
  }

  function sceneUrl(key) {
    const scenes = Data().SCENES || {};
    return scenes[key] || scenes.district || "assets/district.webp";
  }

  function makePortraitImg(characterId, cls) {
    const figure = el("figure", "story-portrait " + (cls || "") + " accent-" + accentFor(characterId));
    figure.dataset.char = characterId || "";
    const img = document.createElement("img");
    img.src = portraitSrc(characterId);
    img.alt = characterWho(characterId)?.name || state.champions?.[characterId]?.name || "Portrait";
    img.width = 512;
    img.height = 512;
    img.decoding = "async";
    img.draggable = false;
    figure.appendChild(img);
    const rim = el("span", "portrait-rim");
    figure.appendChild(rim);
    return figure;
  }

  function toneLabel(tone) {
    const key = TONE_TO_REP[tone] || tone;
    if (!key) return "";
    return String(key).toUpperCase();
  }

  function applyScene(root, characterId, beat) {
    if (!root) return;
    const key = sceneKeyFor(characterId, beat);
    root.classList.add("has-scene");
    root.dataset.scene = key;
    root.dataset.speaker = characterId || "";
    root.dataset.accent = accentFor(characterId);
    root.style.setProperty("--story-scene", 'url("' + sceneUrl(key) + '")');
  }

  function clearScene(root) {
    if (!root) return;
    root.classList.remove("has-scene");
    root.removeAttribute("data-scene");
    root.removeAttribute("data-speaker");
    root.removeAttribute("data-accent");
    root.style.removeProperty("--story-scene");
  }

  function dismissToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    const root = document.getElementById("story-toast");
    if (!root) return;
    root.hidden = true;
    root.removeAttribute("data-open");
    root.removeAttribute("data-kind");
    root.className = "story-toast toast-top";
    root.replaceChildren();
  }

  function showToast(title, body, opts) {
    opts = opts || {};
    let root = document.getElementById("story-toast");
    if (!root) {
      root = el("div", "story-toast");
      root.id = "story-toast";
      document.body.appendChild(root);
    }
    const kind = opts.kind || "";
    root.className = "story-toast toast-top" + (kind ? (" " + kind) : "");
    if (typeof root.replaceChildren === "function") root.replaceChildren();
    else {
      while (root.firstChild) root.removeChild(root.firstChild);
      root.innerHTML = "";
    }

    try {
      if (opts.portrait) {
        const thumb = makePortraitImg(opts.portrait, "toast-thumb");
        root.appendChild(thumb);
      }

      const copy = el("div", "toast-copy");
      copy.appendChild(el("p", "story-toast-kicker", title || "Mission"));
      if (body) copy.appendChild(el("p", "story-toast-body", body));
      root.appendChild(copy);

      root.hidden = false;
      if (root.setAttribute) root.setAttribute("data-open", "1");
      if (kind && root.setAttribute) root.setAttribute("data-kind", kind);
      else if (root.removeAttribute) root.removeAttribute("data-kind");
      if (toastTimer) clearTimeout(toastTimer);
      const ms = opts.duration | 0 || (kind === "highbox" ? 4200 : 4200);
      toastTimer = setTimeout(() => {
        try { dismissToast(); } catch (err) { /* headless */ }
      }, ms);
    } catch (err) {
      /* Headless / test environments without a full DOM still advance game state. */
    }
  }

  function dismissHighBoxFlash(immediate) {
    const flash = document.getElementById("story-highbox-flash");
    if (showHighBoxFlash._timer) {
      clearTimeout(showHighBoxFlash._timer);
      showHighBoxFlash._timer = null;
    }
    if (showHighBoxFlash._fadeTimer) {
      clearTimeout(showHighBoxFlash._fadeTimer);
      showHighBoxFlash._fadeTimer = null;
    }
    if (!flash) return;
    const hideNow = () => {
      flash.hidden = true;
      flash.removeAttribute("data-open");
      flash.classList.remove("is-out");
      flash.replaceChildren();
      flash.style.removeProperty("opacity");
      if (flash.parentNode) flash.parentNode.removeChild(flash);
    };
    if (immediate || flash.hidden || !flash.getAttribute("data-open")) {
      hideNow();
      return;
    }
    flash.classList.add("is-out");
    showHighBoxFlash._fadeTimer = setTimeout(hideNow, 420);
  }

  function showHighBoxFlash() {
    dismissHighBoxFlash(true);
    const flash = el("div", "story-highbox-flash");
    flash.id = "story-highbox-flash";
    flash.setAttribute("aria-hidden", "true");
    document.body.appendChild(flash);
    flash.style.setProperty("--story-scene", 'url("' + sceneUrl("grandstand") + '")');
    flash.appendChild(makePortraitImg("leader", "flash-bust"));
    flash.hidden = false;
    flash.setAttribute("data-open", "1");
    // Hold ~2.4s, then fade out (~0.4s) → gone by ~2.8s
    showHighBoxFlash._timer = setTimeout(() => dismissHighBoxFlash(false), 2400);
  }

  function showHighBoxMirror() {
    const nick = leaderNickname();
    const title = (nick === "The High Box" || nick === "The Boxman")
      ? ("Mirrored Salute · " + nick)
      : ("High Box · " + nick);
    showHighBoxFlash();
    showToast(
      title,
      "The stands hush. In the High Box, a figure rises half a step — and silently mirrors your exact Q salute with a gilded left glove.",
      { kind: "highbox", duration: 4200, portrait: "leader" }
    );
    try {
      if (window.GS_AUDIO) {
        if (window.GS_AUDIO.roar) window.GS_AUDIO.roar(0.55);
        else if (window.GS_AUDIO.stomp) window.GS_AUDIO.stomp(0.45);
      }
    } catch (err) { /* audio optional */ }
  }

  /** Act IV setpiece: Leader demands mercy during Felix's rigged dive. */
  function showHighBoxMercy() {
    const nick = leaderNickname();
    const title = "Mercy · " + nick;
    showHighBoxFlash();
    const flash = document.getElementById("story-highbox-flash");
    if (flash) {
      flash.classList.add("is-mercy");
      flash.setAttribute("data-kind", "mercy");
    }
    showToast(
      title,
      "The crowd screams for blood. In the High Box, a figure rises — gilded left glove lifted in a mercy salute. " +
        nick + " demands you live. The deal with "+bookieName()+" holds. For now.",
      { kind: "highbox mercy", duration: 5200, portrait: "leader" }
    );
    try {
      if (window.GS_AUDIO) {
        if (window.GS_AUDIO.roar) window.GS_AUDIO.roar(0.7);
        else if (window.GS_AUDIO.stomp) window.GS_AUDIO.stomp(0.55);
      }
    } catch (err) { /* audio optional */ }
  }

  function unlockActII() {
    if ((state.runNumber | 0) < 3) return;
    const m = state.missions;
    let changed = false;
    ["smith", "healer", "yard", "market", "tavern", "bookie"].forEach((id) => {
      if (!m[id].unlocked) {
        m[id].unlocked = true;
        changed = true;
      }
    });
    if (changed) {
      save(state);
      showToast("Act II · Echoes", "District missions are open. Check the Ledger.");
    }
  }

  function unlockActIII(bout) {
    if (state.flags["act3"]) return false;
    if (!actIIIReady(bout)) return false;
    state.flags["act3"] = true;
    const m = state.missions;
    ["smith", "healer", "yard", "market", "tavern", "bookie"].forEach((id) => {
      if (m[id]) m[id].act3 = true;
    });
    syncWorldActFromArena();
    save(state);
    const nick = leaderNickname();
    showToast(
      "Act III · " + (Data().ACT3_TITLE || "Gilded"),
      nick + " is watching closer. The rail remembers every salute. Check the Ledger."
    );
    return true;
  }

  function unlockActIV(bout) {
    if (state.flags["act4"]) return false;
    if (!actIVReady(bout)) return false;
    state.flags["act4"] = true;
    const m = state.missions;
    ["smith", "healer", "yard", "market", "tavern", "bookie"].forEach((id) => {
      if (m[id]) m[id].act4 = true;
    });
    syncWorldActFromArena();
    announceBloodGames();
    save(state);
    showToast(
      "Act IV · The Blood Games",
      bookieName()+" smells a payday. The High Box opens the cages. Protected champions can die for real.",
      { kind: "highbox", duration: 5200, portrait: "leader" }
    );
    return true;
  }

  function unlockActV(bout) {
    if (state.flags["act5"]) return false;
    if (!(bout && bout.force) && !actVReady(bout)) return false;
    state.flags["act5"] = true;
    const m = state.missions;
    ["smith", "healer", "yard", "market", "tavern", "bookie"].forEach((id) => {
      if (m[id]) m[id].act5 = true;
    });
    syncWorldActFromArena();
    save(state);
    showToast(
      "Act V · " + (Data().ACT5_TITLE || "The Crown"),
      "The High Box wants a face-to-face. Open the Ledger — or face the Crown.",
      { kind: "highbox", duration: 4800, portrait: "leader" }
    );
    return true;
  }

  /** Launch Act V finale combat (Executioner → Varro), or accession if already cleared. */
  function triggerCrownFinale(opts) {
    opts = opts || {};
    if (state.flags["act5-varro-defeated"]) {
      closeStory();
      if (!state.flags["act5-crowned"]) return beginAct5Accession(opts);
      if (!state.flags["felix-fate-done"]) return forceBeat("bookie-act5-judgment");
      return false;
    }
    if (!opts.dialogueOnly && activeRun()?.felixPlay) {
      showToast("Open ticket","Fight your booked opponent or cancel at the Bookie before you face the Crown.");
      return false;
    }
    if (!state.flags["act4"]) state.flags["act4"] = true;
    if (!state.flags["act4-fix-done"]) state.flags["act4-fix-done"] = true;
    if (!state.flags["house-cap-lifted"]) state.flags["house-cap-lifted"] = true;
    if (!state.flags["felix-betrayed"]) state.flags["felix-betrayed"] = true;
    if (!state.flags["act5-trap-set"]) state.flags["act5-trap-set"] = true;
    unlockActV({ force: true });
    state.flags["act5"] = true;
    save(state);
    closeStory();
    showHighBoxCrown();
    /* Skip combat if caller asks for dialogue-only (legacy / debug). */
    if (opts.dialogueOnly) {
      const opened = forceBeat("leader-act5-accession");
      if (!opened && opts.silent) return false;
      return !!opened;
    }
    const fightId = state.flags["act5-executioner-done"] ? "act5-varro" : "act5-executioner";
    showToast(
      fightId === "act5-executioner" ? "Rigged Bout" : "The Chair Steps Down",
      fightId === "act5-executioner"
        ? bookieName()+" and the High Box send a juiced Praetorian Brute. Trapdoors. Weighted gates. Survive the house."
        : "No more proxies. The Leader of Rome walks onto the sand — gilded glove still on.",
      { kind: "highbox crown", duration: 4200, portrait: "leader" }
    );
    const run = activeRun();
    if (run && window.GS_CAREER) {
      run.currentId = fightId;
      if (window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    }
    if (typeof window.__GS_SPAWN_RIVAL_FIGHT === "function") {
      try {
        window.__GS_SPAWN_RIVAL_FIGHT(fightId);
        return fightId;
      } catch (err) { /* fall through */ }
    }
    if (opts.silent) return false;
    showToast("Act V", "Open the Gate card or call the finale fight from debug.");
    return false;
  }

  /** Post-Varro accession dialogue (scar already revealed mid-fight). */
  function beginAct5Accession() {
    state.flags["act5"] = true;
    state.flags["act5-varro-defeated"] = true;
    state.flags["crown-scar-revealed"] = true;
    state.flags["leader-named"] = true;
    state.leaderName = (Data().LEADER && Data().LEADER.realName) || "Varro";
    if (Data().CLUES["torn-shackle"]) state.clues["torn-shackle"] = true;
    save(state);
    showHighBoxScar();
    const opened = forceBeat("leader-act5-accession");
    if (!opened) {
      /* Fallback to legacy crown tree if accession beat missing. */
      return !!forceBeat("leader-act5-crown");
    }
    return true;
  }

  function showHighBoxCrown() {
    const title = "The Crown · High Box";
    showHighBoxFlash();
    const flash = document.getElementById("story-highbox-flash");
    if (flash) {
      flash.classList.add("is-crown");
      flash.setAttribute("data-kind", "crown");
    }
    const bits = ["The rail clears. A figure steps down from rumor into reach — gilded left glove still on. For now."];
    const perks = missionBonus();
    if (perks.arenaSaboteur) {
      bits.push("Quintus’s trapdoor math lands — gate three hangs heavy in your favor.");
    }
    if (perks.throneCompanion) {
      bits.push("Sabina stands where the rail ends. Ride-or-die. Visible.");
    }
    if (perks.streetCaptain) {
      bits.push("Titus holds the street line below — captain chalk on his knuckles.");
    }
    if (perks.drugWreck) {
      bits.push("Somewhere in the back corner, a lotus-dust favorite is still talking.");
    }
    showToast(
      title,
      bits.join(" "),
      { kind: "highbox crown", duration: 5200, portrait: "leader" }
    );
    try {
      if (window.GS_AUDIO) {
        if (window.GS_AUDIO.roar) window.GS_AUDIO.roar(0.65);
        else if (window.GS_AUDIO.stomp) window.GS_AUDIO.stomp(0.5);
      }
    } catch (err) { /* audio optional */ }
  }

  function showHighBoxScar() {
    showHighBoxFlash();
    const flash = document.getElementById("story-highbox-flash");
    if (flash) {
      flash.classList.add("is-scar");
      flash.setAttribute("data-kind", "scar");
    }
    const chair=window.GS_DISTRICT?.chair(state);
    if(chair) {
      showToast("The last Crown", "The Brotherhood knot. You know who tied it.", {kind:"highbox",portrait:"leader"});
      return;
    }
    const name = (Data().LEADER && Data().LEADER.realName) || "Varro";
    showToast(
      "Torn Shackle · " + name,
      "The gilded left glove hits marble. Underneath: the First Legend’s cuff scar — jagged through the prisoner brand.",
      { kind: "highbox scar", duration: 5200, portrait: "leader" }
    );
    try {
      if (window.GS_AUDIO) {
        if (window.GS_AUDIO.roar) window.GS_AUDIO.roar(0.75);
        else if (window.GS_AUDIO.stomp) window.GS_AUDIO.stomp(0.55);
      }
    } catch (err) { /* audio optional */ }
  }

  function beginCareer(run) {
    ensureCampaignDomains(state);
    // Older careers can predate the lifetime counters in the story save.
    const unlocked = window.GS_ARMORY?.sync(state,Brotherhood(),run);
    // The arena pays at knockout. If the player reloaded during the victory
    // banner, pick up the story at the same milestone without another bout.
    if (run?.beaten?.["act5-varro"]) {
      state.flags.act5 = state.flags["act5-varro-defeated"] = true;
      if (!run.act5Title) {
        run.titles++;
        run.act5Title = true;
      }
      save(state);
    }
    const B = Brotherhood();
    const name = run?.name ? String(run.name).slice(0, 40) : state.fighterName;
    const renamed = name !== state.fighterName || name !== state.prisoner?.name;
    state.fighterName = name;
    /* Sync prisoner identity — prefer authored Brotherhood identity; allow rename. */
    if (state.prisoner && run && run.name) {
      state.prisoner.name = String(run.name).slice(0, 40);
    } else if (B && (!state.prisoner || !state.prisoner.name)) {
      state.prisoner = B.generatePrisoner(
        Math.max(1, state.prisonerNumber | 0),
        (state.fallenPrisoners || []).map((f) => f.name),
        "career"
      );
      if (run && run.name) state.prisoner.name = String(run.name).slice(0, 40);
      else if (state.prisoner.name) state.fighterName = state.prisoner.name;
    }
    if (!state.careerTagged) {
      state.runNumber = Math.max(1, (state.runNumber | 0) + 1);
      state.careerTagged = true;
      state.runTags = [];
      state.reactiveTalkChars = {};
      if (!state.pendingDeathTalk) {
        state.deathTalkChars = {};
      }
      if (state.pendingEcho && lastFallen()) {
        state.echoTalkChars = {};
      }
      if (B && B.syncBrotherhoodTier) {
        state.brotherhood = B.syncBrotherhoodTier(state.brotherhood, {
          deaths: state.deaths,
          prisonerNumber: state.prisonerNumber,
          worldAct: worldAct(),
          lifetimeWins: state.lifetimeWins,
          bloodGamesAnnounced: bloodGamesActive(),
          knownVarro: state.hasSeenVarroReveal,
        });
      }
      save(state);
      unlockActII();
      unlockActIII();
      unlockActIV();
      unlockActV();
    } else if (unlocked || renamed) {
      save(state);
    }
    return state;
  }

  function pickRunTag() {
    const tags = state.runTags || [];
    if (tags.indexOf("dive-taker") >= 0) return "dive-taker";
    if (tags.indexOf("spared rivals") >= 0) return "spared rivals";
    if (tags.indexOf("crowd darling") >= 0) return "crowd darling";
    if (tags.indexOf("gambler") >= 0) return "gambler";
    if ((state.betting && state.betting.divesTaken) > 0) return "dive-taker";
    if ((state.missions.healer.spared | 0) > 0) return "spared rivals";
    if ((state.fanTier | 0) >= 2) return "crowd darling";
    if ((state.betting && (state.betting.betsWon | 0) + (state.betting.betsLost | 0)) > 0) return "gambler";
    return "pit meat";
  }

  function makeEpitaph(entry) {
    const pool = (Data().EPITAPHS || [])[entry.tag] || (Data().EPITAPHS || {}).default || [];
    if (!pool.length) {
      return entry.name + " · " + entry.wins + " wins · fell to " + entry.cause + ".";
    }
    const line = pool[Math.floor(Math.random() * pool.length)] || pool[0];
    return fillRaw(line, entry);
  }

  function fillRaw(str, fallenOverride) {
    const prev = fallenOverride || lastFallen() || {};
    const run = activeRun();
    const name = (run && run.name) || state.fighterName || "prisoner";
    return String(str || "")
      .replace(/\{prevName\}/g, prev.name || "the last one")
      .replace(/\{prevCause\}/g, prev.cause || "the sand")
      .replace(/\{prevWins\}/g, String(prev.wins != null ? prev.wins : 0))
      .replace(/\{prevTag\}/g, prev.tag || "pit meat")
      .replace(/\{prevTone\}/g, prev.tone || "grit")
      .replace(/\{prevOpponent\}/g, prev.opponent || prev.cause || "the sand")
      .replace(/\{playerName\}/g, name)
      .replace(/\{fame\}/g, Data().FAN[state.fanTier] || "Heckled")
      .replace(/\{leaderNick\}/g, leaderNickname())
      .replace(/\{leaderName\}/g, leaderDisplayName())
      .replace(/\{bookieName\}/g, (characterWho("bookie") || {}).name || "Felix")
      .replace(/\{yardName\}/g, (characterWho("yard") || {}).name || "Bran")
      .replace(/\{cycle\}/g, String(Math.max(1, (state.cycleCount | 0) + 1)))
      .replace(/\{prisonerNumber\}/g, String(Math.max(1, state.prisonerNumber | 0)))
      .replace(/\{prevNumber\}/g, String((prev.number | 0) || Math.max(1, (state.prisonerNumber | 0) - 1)))
      .replace(/\{prevKilledBy\}/g, prev.killedBy || prev.opponent || prev.cause || "the sand");
  }

  function fillLines(lines) {
    return (lines || []).map((line) => fillRaw(line));
  }

  function tallyRivalFates() {
    let killed = 0;
    let spared = 0;
    Object.keys(state.rivals || {}).forEach((id) => {
      const slot = state.rivals[id];
      if (!slot) return;
      if (slot.fallen || slot.fate === "kill" || slot.fate === "act4-kill") killed += 1;
      else if (slot.fate === "spare" || slot.fate === "act4-spare") spared += 1;
      else if ((slot.spared | 0) > 0) spared += 1;
    });
    return { killed: killed, spared: spared };
  }

  function resolveKillerRivalId(info) {
    info = info || {};
    if (info.killerRivalId) return String(info.killerRivalId).slice(0, 24);
    if (info.storyRival) return String(info.storyRival).slice(0, 24);
    const foe = info.opponent || info.foe || info.cause || "";
    const roster = Data().RIVALS || {};
    const hit = Object.keys(roster).find((id) => {
      const r = roster[id];
      return r && (r.name === foe || r.title === foe || id === foe ||
        (r.fightId && r.fightId === foe));
    });
    return hit || "";
  }

  function buildFallenPrisonerEntry(info) {
    info = info || {};
    const foe = info.opponent || info.foe || "";
    const cause = info.cause || (foe ? foe : "the sand");
    const tallies = tallyRivalFates();
    const number = Math.max(1, state.prisonerNumber | 0);
    const killerRivalId = resolveKillerRivalId(info);
    const entry = {
      name: String(info.name || state.fighterName || "A prisoner").slice(0, 40),
      number: number,
      runNumber: Math.max(1, state.runNumber | 0),
      wins: Math.max(0, info.wins != null ? info.wins | 0 : state.prisonerWins | 0),
      cause: String(cause).slice(0, 80),
      opponent: String(foe).slice(0, 60),
      killedBy: String(info.killedBy || foe || cause || "the sand").slice(0, 60),
      killerRivalId: killerRivalId,
      tribute: String(info.tribute || "").slice(0,60),
      actReached: String(info.actReached || actNumber()).slice(0, 8),
      rivalsKilled: Math.max(0, info.rivalsKilled != null ? info.rivalsKilled | 0 : tallies.killed),
      rivalsSpared: Math.max(0, info.rivalsSpared != null ? info.rivalsSpared | 0 : tallies.spared),
      reachedVarroPhase2: !!(info.reachedVarroPhase2 || state.flags["act5-varro-phase2"] ||
        state.hasSeenVarroReveal && state.flags["act5-varro-revealing"]),
      tag: String(info.tag || pickRunTag()).slice(0, 40),
      tone: String(info.tone || dominantTone()).slice(0, 20),
      epitaph: "",
    };
    if (state.flags["act5-varro-phase2"] || state.flags["act5-varro-defeated"]) {
      entry.reachedVarroPhase2 = true;
    }
    entry.epitaph = makeEpitaph(entry);
    return entry;
  }

  /** Flags wiped on New Prisoner season — ladder / rival / Act V only. Meta bonds & Legend stay. */
  const LADDER_FLAG_PREFIXES = [
    "act3", "act4", "act5", "crown-", "highbox-", "glove-slip", "leader-decree",
    "felix-betrayed", "felix-fix-", "felix-payday", "house-cap-", "act4-fix",
    "act5-", "crowd-betrayed", "rival-clinic", "mission-tavern-act3",
    "mission-yard-act3", "mission-healer", "mission-smith", "mission-market",
    "kaeso-hope", "kaeso-finale", "nix-blood", "bran-returned", "bran-promoted",
    "sabina-", "titus-", "decimus-", "quintus-", "aurelius-", "drusus-",
    "perk-", "rival-", "hold-",
  ];
  /* hold-* are forge/relic pickups mid-climb — returned[] stays; held mid-run clears via missions. */

  function isLadderFlag(key) {
    if (!key) return false;
    /* Permanent lore / NG+ / mission completions that outlive a prisoner. */
    const keep = {
      "ng-plus": 1, "leader-named": 1, "torn-shackle": 1, "the-crown": 1,
      "first-legend": 1, "high-box": 1, "gilded-salute": 1, "left-glove": 1,
      "felix-fate": 1, "felix-fate-done": 1, "felix-fate-pit": 1,
      "felix-fate-leash": 1, "felix-fate-zero": 1, "bookie-cassius": 1,
      "yard-rufus": 1, "bran-promoted": 1, "fanclub-born": 1,
      "ending-kaeso": 1, "ending-livia": 1, "ending-bran": 1,
      "ending-nix": 1, "ending-mara": 1, "crown-epilogue": 1,
    };
    if (keep[key]) return false;
    if (key.indexOf("cycle-") === 0) return false;
    if (key.indexOf("clue-") === 0) return false;
    /* Returned forge / relic inventory flags stay (meta blueprints). */
    if (key.indexOf("returned-") === 0 || key.indexOf("owned-") === 0) return false;
    for (let i = 0; i < LADDER_FLAG_PREFIXES.length; i++) {
      if (key === LADDER_FLAG_PREFIXES[i] || key.indexOf(LADDER_FLAG_PREFIXES[i]) === 0) return true;
    }
    return false;
  }

  function clearLadderSeenIds() {
    Object.keys(state.seenIds || {}).forEach((id) => {
      if (/^rival-|^leader-act5|^bookie-act5|^smith-act5|^healer-act5|^yard-act5|^market-act5|^tavern-act5|^react-.*drusus|^react-.*act4|^react-act5/.test(id)) {
        delete state.seenIds[id];
      }
    });
    Object.keys(Data().RIVALS || {}).forEach((id) => {
      if (!state.characters[id]) return;
      state.characters[id].seen = [];
      state.characters[id].lastBeatRun = 0;
    });
    if (state.characters.leader) {
      state.characters.leader.seen = (state.characters.leader.seen || []).filter((id) =>
        id.indexOf("leader-act5") !== 0 && id.indexOf("leader-act4") !== 0);
    }
  }

  function resetMissionsForSeason() {
    const m = state.missions || emptyMissions();
    ["smith", "healer", "yard", "market", "tavern", "bookie"].forEach((id) => {
      if (!m[id]) return;
      m[id].act3 = false;
      m[id].act4 = false;
      m[id].act5 = false;
      /* Mid-climb held pieces drop — returned blueprints / donated / edge persist. */
      if (Array.isArray(m[id].held)) m[id].held = [];
    });
    if (m.leader) {
      m.leader.acknowledged = !!state.flags["leader-named"] || !!state.hasSeenVarroReveal;
      m.leader.decreePosted = false;
      m.leader.mirrorDone = false;
      m.leader.gloveRumor = !!(state.clues && state.clues["left-glove"]);
      m.leader.mercyDone = false;
      m.leader.scarRevealed = !!state.hasSeenVarroReveal;
      m.leader.named = !!state.hasSeenVarroReveal || !!state.flags["leader-named"];
      m.leader.yielded = false;
    }
    if (m.bookie) {
      m.bookie.act3 = false;
      m.bookie.act4 = false;
      m.bookie.act5 = false;
      m.bookie.fixAccepted = false;
      m.bookie.fixDone = false;
      m.bookie.betrayed = false;
      /* Felix fate from a completed Crown stays across seasons via felixFate / flags. */
    }
    if (m.smith) m.smith.finaleForged = false;
    if (m.yard) {
      m.yard.act3 = false;
      m.yard.act4 = false;
      m.yard.act5 = false;
      m.yard.favorDone = false;
    }
    state.missions = m;
  }

  /** Campaign-permanent flags that must survive prisoner death (VERSION 13+). */
  function isCampaignPermanentFlag(key) {
    if (!key) return false;
    const keep = {
      "ng-plus": 1, "leader-named": 1, "torn-shackle": 1, "the-crown": 1,
      "first-legend": 1, "high-box": 1, "gilded-salute": 1, "left-glove": 1,
      "felix-fate": 1, "felix-fate-done": 1, "felix-fate-pit": 1,
      "felix-fate-leash": 1, "felix-fate-zero": 1, "bookie-cassius": 1,
      "yard-rufus": 1, "bran-promoted": 1, "fanclub-born": 1,
      "ending-kaeso": 1, "ending-livia": 1, "ending-bran": 1,
      "ending-nix": 1, "ending-mara": 1, "crown-epilogue": 1,
      /* Brotherhood / Blood Games / permanent rival outcomes */
      "blood-games": 1, "blood-games-announced": 1, "blood-games-ack": 1,
      "drusus-fallen": 1, "drusus-killed": 1, "drusus-campaign-dead": 1,
      "showboat-unlocked": 1, "crowd-betrayed": 1,
      "world-act3": 1, "world-act4": 1, "world-act5": 1,
      "varro-known-campaign": 1,
    };
    if (keep[key]) return true;
    if (key.indexOf("cycle-") === 0) return true;
    if (key.indexOf("clue-") === 0) return true;
    if (key.indexOf("returned-") === 0 || key.indexOf("owned-") === 0) return true;
    if (key.indexOf("outcome-") === 0) return true;
    if (key.indexOf("seat-") === 0) return true;
    if (key.indexOf("ally-") === 0) return true;
    if (key.indexOf("perk-") === 0) return true;
    /* Permanent kill/spare flags for originals */
    if (/-act4-(killed|spared)$/.test(key)) return true;
    if (/-fallen$/.test(key) || /-killed$/.test(key)) return true;
    if (key === "sabina-throne" || key === "sabina-debt-torn" || key === "sabina-debt-auctioned" ||
        key === "sabina-empty-cup" || key === "titus-street-captain" || key === "titus-empty-grate" ||
        key === "titus-loyal" || key === "decimus-keepsake" || key === "decimus-corner-refused" ||
        key === "decimus-bitter" || key === "quintus-odds-hacker" || key === "quintus-arena-sabotage" ||
        key === "quintus-lives-at-mara" || key === "quintus-notes" || key === "aurelius-gilded-trophy" ||
        key === "aurelius-drug-wreck" || key === "aurelius-spared" || key === "leader-polite-dropped") {
      return true;
    }
    return false;
  }

  /**
   * New Prisoner — after a real death in the sand (VERSION 13+):
   * Archive the fallen prisoner. Reset ARENA progression (Act I / Bout 1).
   * PRESERVE campaign: rival outcomes, seats, brotherhood, perks, Blood Games,
   * Cold Stands remaining, world act, town quests, Varro knowledge.
   * Strictly no skipping: next climb still earns every bout vs current seat occupants.
   */
  function beginNewPrisonerSeason(entry, info) {
    info = info || {};
    ensureCampaignDomains(state);
    const nextNum = Math.max(1, (entry && entry.number | 0) + 1);
    const B = Brotherhood();
    const S = Seats();

    /* Record killer on champion stats. */
    if (entry.killerRivalId && S && S.noteChampionKillPrisoner) {
      S.noteChampionKillPrisoner(
        { seats: state.seats, champions: state.champions, outcomes: state.rivalOutcomes },
        entry.killerRivalId
      );
    }

    /* Sabina romance grief — personal bond dies with the prisoner. */
    if (state.romancePartnerId === "sabina" && state.romancePrisonerId) {
      state.sabinaGriefCooldown = Math.max(state.sabinaGriefCooldown | 0, 2);
      state.flags["sabina-mourning"] = true;
    }
    state.romancePartnerId = "";
    state.romancePrisonerId = "";

    state.fallenPrisoners = (state.fallenPrisoners || []).concat([entry]).slice(-24);
    state.fallenRunners = (state.fallenRunners || []).concat([entry]).slice(-24);
    state.runHistory = state.fallenPrisoners.slice();
    state.deaths += 1;
    state.prisonerNumber = nextNum;
    state.lastKillerRival = entry.killerRivalId || "";

    const succession = B && B.successionBlurb
      ? B.successionBlurb(entry, { bloodGames: !!(state.bloodGames && state.bloodGames.announced) })
      : "";

    state.lastDeathSummary = {
      number: entry.number,
      name: entry.name,
      killedBy: entry.killedBy || entry.opponent || entry.cause || "the sand",
      actReached: entry.actReached || "",
      wins: entry.wins | 0,
      nextPrisoner: nextNum,
      legendPts: Math.max(0, info.legendPts | 0),
      rivalsKilled: entry.rivalsKilled | 0,
      rivalsSpared: entry.rivalsSpared | 0,
      reachedVarroPhase2: !!entry.reachedVarroPhase2,
      succession: succession,
      identity: entry.identity || null,
    };

    resetPrisoner(entry, true);
    return state.lastDeathSummary;
  }

  // A retirement replaces the fighter without adding a death, a Hall
  // reward, a killer or a mourning event. The district keeps its history.
  function retirePrisoner(name) {
    const number = state.prisonerNumber;
    state.prisonerNumber++;
    state.lastKillerRival = "";
    state.romancePartnerId = "";
    state.romancePrisonerId = "";
    resetPrisoner({ number, name, epitaph:"Retired from the arena." }, false);
  }

  function resetPrisoner(entry, fallen) {
    const B = Brotherhood();
    const nextNum = state.prisonerNumber;
    /* Sticky meta: Varro reveal once seen stays — Phase 1 is still mandatory. */
    if (state.flags["act5-varro-phase2"] || state.flags["crown-scar-revealed"] ||
        entry.reachedVarroPhase2) {
      state.hasSeenVarroReveal = true;
      state.brotherhood.knownVarro = true;
      state.flags["varro-known-campaign"] = true;
    }
    if (state.hasSeenVarroReveal) {
      state.flags["leader-named"] = true;
      state.leaderName = state.leaderName || (Data().LEADER && Data().LEADER.realName) || "Varro";
    }

    /* Preserve campaign permanent flags + world act flags; wipe arena-climb-only flags. */
    const kept = {};
    Object.keys(state.flags || {}).forEach((k) => {
      if (!state.flags[k]) return;
      if (isCampaignPermanentFlag(k)) kept[k] = true;
      else if (!isLadderFlag(k)) kept[k] = true;
    });
    /* World act flags persist so town reflects campaign progress. */
    if (state.worldAct === "III" || state.worldFlags["act3"]) kept["world-act3"] = true;
    if (state.worldAct === "IV" || state.worldFlags["act4"] || (state.bloodGames && state.bloodGames.announced)) {
      kept["world-act4"] = true;
      kept["blood-games-announced"] = true;
    }
    if (state.worldAct === "V" || state.worldFlags["act5"]) kept["world-act5"] = true;
    if (state.hasSeenVarroReveal) {
      kept["leader-named"] = true;
      kept["torn-shackle"] = true;
      kept["varro-known-campaign"] = true;
    }
    /* Re-apply permanent rival outcome flags from rivalOutcomes. */
    Object.keys(state.rivalOutcomes || {}).forEach((id) => {
      const o = state.rivalOutcomes[id];
      if (!o || o.status === "unresolved") return;
      if (o.status === "killed") {
        kept[id + "-fallen"] = true;
        kept[id + "-killed"] = true;
        kept[id + "-act4-killed"] = true;
        kept["outcome-" + id + "-killed"] = true;
      } else if (o.status === "spared") {
        kept[id + "-act4-spared"] = true;
        kept[id + "-spared"] = true;
        kept["outcome-" + id + "-spared"] = true;
        kept["ally-" + id] = true;
      }
    });
    /* Preserve rivalPerks as flags. */
    Object.keys(state.rivalPerks || {}).forEach((k) => {
      if (state.rivalPerks[k]) kept["perk-" + k] = true;
    });
    applyPerkFlags(kept,state.rivalPerks);
    if (state.rivalPerks && state.rivalPerks.showboatFlourish) {
      kept["showboat-unlocked"] = true;
      kept["perk-showboatFlourish"] = true;
    }
    /* Fresh prisoner gets seats audition blurb and cage opening again. */
    delete kept["seats-audition-seen"];
    state.flags = kept;
    if (window.GS_OPENING && window.GS_OPENING.onNewPrisoner) {
      window.GS_OPENING.onNewPrisoner(state);
    }

    const keptCb = {};
    Object.keys(state.callbacks || {}).forEach((k) => {
      if (isCampaignPermanentFlag(k) && state.callbacks[k]) keptCb[k] = true;
      else if (!isLadderFlag(k) && state.callbacks[k]) keptCb[k] = true;
    });
    state.callbacks = keptCb;

    /* Rebuild rival slots from campaign outcomes — do NOT wipe permanent deaths/spares. */
    const freshRivals = emptyRivals();
    Object.keys(freshRivals).forEach((id) => {
      const o = state.rivalOutcomes && state.rivalOutcomes[id];
      const prev = state.rivals && state.rivals[id];
      if (o && o.status === "killed") {
        freshRivals[id].fallen = true;
        freshRivals[id].fate = "kill";
        freshRivals[id].ending = "fallen";
        freshRivals[id].met = true;
        if (prev && prev.perk) freshRivals[id].perk = prev.perk;
      } else if (o && o.status === "spared") {
        freshRivals[id].fallen = false;
        freshRivals[id].fate = "spare";
        freshRivals[id].ending = "spared";
        freshRivals[id].met = true;
        freshRivals[id].spared = Math.max(1, (prev && prev.spared) | 0);
        freshRivals[id].romance = 0; /* personal romance resets */
        if (prev && prev.perk) freshRivals[id].perk = prev.perk;
        if (prev && prev.notes) freshRivals[id].notes = true;
      }
      /* Unresolved originals stay fresh for the new prisoner's climb. */
    });
    state.rivals = freshRivals;
    /* rivalPerks PERSIST across prisoners (campaign alliances / armory). */
    state.rivalPerks = state.rivalPerks || emptyRivalPerks();

    /* Cold Stands: remaining duration persists — dying cannot erase or re-apply. */
    state.crowdColdBouts = Math.max(0, state.crowdColdBouts | 0);
    if ((state.crowdColdBouts | 0) > 0) state.flags["crowd-betrayed"] = true;

    state.pendingRivalBeat = null;
    state.pendingRivalFight = null;
    state.prisonerWins = 0;
    state.fighterName = "";
    state.careerTagged = false;
    state.runTags = [];
    state.pendingDeathTalk = fallen;
    state.pendingEcho = fallen;
    state.pendingPredecessorEcho = fallen;
    state.pendingWinTalk = false;
    state.deathTalkChars = {};
    state.winTalkChars = {};
    state.echoTalkChars = {};
    state.reactiveTalkChars = {};
    state.crownComplete = false;

    /* Arena climb flags cleared; world act stays. */
    state.worldFlags = state.worldFlags || {};
    if (state.flags["act3"] || state.worldAct === "III" || state.worldAct === "IV" || state.worldAct === "V") {
      state.worldFlags["act3"] = true;
      if ((["III", "IV", "V"].indexOf(state.worldAct) < 0)) state.worldAct = "III";
    }
    /* Do not carry arena act3/4/5 into the new prisoner's climb. */
    delete state.flags["act3"];
    delete state.flags["act4"];
    delete state.flags["act5"];
    delete state.flags["act5-crowned"];

    resetMissionsForSeason();
    clearLadderSeenIds();
    /* Street moments: campaign-unique ones stay seen; arena-climb ones can re-fire. */
    const keepStreet = {};
    Object.keys(state.streetSeen || {}).forEach((id) => {
      if (id.indexOf("blood-games") === 0 || id.indexOf("world-") === 0) keepStreet[id] = true;
    });
    state.streetSeen = keepStreet;
    state.pendingStreetCheck = false;

    /* New prisoner identity — personal bonds reset; brotherhood trust stays. */
    if (B) {
      const avoid = (state.fallenPrisoners || []).map((f) => f.name);
      if (!fallen) avoid.push(entry.name);
      state.prisoner = B.generatePrisoner(nextNum, avoid, (fallen ? "death-" : "retire-") + nextNum);
      state.personalBonds = B.emptyPersonalBonds();
      /* High trust soft-starts personal rapport without transferring romance. */
      Object.keys(state.brotherhoodTrust || {}).forEach((id) => {
        const t = state.brotherhoodTrust[id] | 0;
        if (t >= 3) state.personalBonds[id] = 1;
      });
      for (const [id,ch] of Object.entries(state.characters)) {
        ch.bond = state.personalBonds[id] || 0;
      }
      state.brotherhood = B.addJournalEntry(state.brotherhood, {
        prisoner: entry.number,
        name: entry.name,
        text: (entry.epitaph || entry.killedBy || "Fell in the sand.") +
          (entry.reachedVarroPhase2 ? " Saw the scar." : "") +
          (entry.tribute ? " The stands remember how " + entry.name + " " + entry.tribute + "." : ""),
      });
    }

    state.lastEvent = emptyLastEvent();
    if (fallen) Object.assign(state.lastEvent, {
      bout: "loss",
      boutLabel: entry.cause || "the sand",
      opponent: entry.opponent || "",
      fameTier: state.fanTier | 0,
    });
    state.version = Data().VERSION;
    save(state);
  }

  function noteDeath(info) {
    info = info || {};
    /* Endless / exhibition callers can pass skipSeason to keep legacy echo-only behavior. */
    if (info.skipSeason) {
      const foe = info.opponent || info.foe || "";
      const cause = info.cause || (foe ? ("fell to " + foe) : "the sand");
      const entry = {
        name: String(info.name || state.fighterName || "A prisoner").slice(0, 40),
        runNumber: Math.max(1, state.runNumber | 0),
        number: Math.max(1, state.prisonerNumber | 0),
        wins: Math.max(0, info.wins != null ? info.wins | 0 : 0),
        cause: String(cause).slice(0, 80),
        opponent: String(foe).slice(0, 60),
        killedBy: String(foe || cause).slice(0, 60),
        tag: String(info.tag || pickRunTag()).slice(0, 40),
        tone: String(info.tone || dominantTone()).slice(0, 20),
        epitaph: "",
      };
      entry.epitaph = makeEpitaph(entry);
      state.fallenRunners = (state.fallenRunners || []).concat([entry]).slice(-24);
      state.runHistory = state.fallenRunners.slice();
      state.deaths += 1;
      state.pendingDeathTalk = true;
      state.pendingEcho = true;
      state.careerTagged = false;
      state.runTags = [];
      save(state);
      return entry;
    }
    const entry = buildFallenPrisonerEntry(info);
    return beginNewPrisonerSeason(entry, info);
  }

  function markVarroRevealSeen() {
    state.hasSeenVarroReveal = true;
    state.flags["leader-named"] = true;
    state.flags["crown-scar-revealed"] = true;
    state.flags["act5-varro-phase2"] = true;
    state.leaderName = state.leaderName || (Data().LEADER && Data().LEADER.realName) || "Varro";
    if (Data().CLUES["torn-shackle"]) state.clues["torn-shackle"] = true;
    save(state);
  }

  function notePrisonerWin() {
    state.prisonerWins = (state.prisonerWins | 0) + 1;
    save(state);
  }

  function predecessorLine(hubId) {
    if ((state.prisonerNumber | 0) <= 1) return null;
    const prev = lastFallenPrisoner() || lastFallen();
    if (!prev) return null;
    const lines = {
      smith: "Last kid left these behind. Let's see if you last longer.",
      healer: "I still have " + (prev.name || "the last one") + "'s bandage smell on this table. Sit.",
      yard: "Fresh chain. Yard wall already knows the number. Don't make me carve another.",
      market: "Merch for Prisoner #" + (prev.number || "?") + " still sells. Try not to become stock.",
      tavern: "Empty cup for #" + (prev.number || "?") + ". Don't ask me to pour two.",
      bookie: "House already priced Prisoner #" + Math.max(1, state.prisonerNumber | 0) + ". Ugly odds. Familiar.",
    };
    const charId = hubToChar(hubId) || hubId;
    return lines[charId] || null;
  }

  function lastFallenPrisoner() {
    const list = state.fallenPrisoners || state.fallenRunners || [];
    return list.length ? list[list.length - 1] : null;
  }

  function deathSummary() {
    return state.lastDeathSummary || null;
  }

  function rivalKillerTaunt(rivalId) {
    if (!rivalId || rivalId !== state.lastKillerRival) return null;
    const name = (rivalWho(rivalId) || {}).name || rivalId;
    const table = (Data().RIVAL_KILLER_TAUNTS) || {};
    const line = table[rivalId] || "Fresh chain. Let's see if you last longer than the last one.";
    return { id: rivalId, name: name, line: line };
  }

  function pieceName(list, id) {
    const hit = (list || []).find((p) => p.id === id);
    return hit ? hit.name : id;
  }

  function grantHeld(bucket, list, id, toastTitle) {
    const m = state.missions[bucket];
    if (!m) return false;
    if (m.held.indexOf(id) >= 0 || m.returned.indexOf(id) >= 0) return false;
    m.held.push(id);
    state.flags["hold-" + id] = true;
    save(state);
    showToast(toastTitle, "Recovered " + pieceName(list, id) + ". Return it in town.");
    return true;
  }

  function nextMissing(bucket, catalog) {
    const m = state.missions[bucket];
    for (let i = 0; i < catalog.length; i++) {
      const id = catalog[i].id;
      if (m.held.indexOf(id) < 0 && m.returned.indexOf(id) < 0) return id;
    }
    return null;
  }

  function maraContractPool() {
    const base = Data().MARA_CONTRACTS || [];
    if (!state.flags["act3"]) return base.slice();
    const act3 = Data().MARA_ACT3_CONTRACTS || [];
    return act3.concat(base);
  }

  function currentMaraContract() {
    const contracts = maraContractPool();
    if (!contracts.length) return null;
    const idx = state.missions.tavern.contractIdx % contracts.length;
    const done = state.missions.tavern.contractsDone || [];
    const pending = contracts.filter((c) => done.indexOf(c.id) < 0);
    if (!pending.length) return null;
    for (let i = 0; i < contracts.length; i++) {
      const c = contracts[(idx + i) % contracts.length];
      if (done.indexOf(c.id) < 0) return c;
    }
    return pending[0];
  }

  function isAct3MaraContract(id) {
    return (Data().MARA_ACT3_CONTRACTS || []).some((c) => c.id === id);
  }

  function maybePalaceBaitReady() {
    if (!state.flags["act3"] || state.flags["glove-slip"] || state.missions.leader.gloveRumor) return;
    const t = state.missions.tavern;
    const act3Done = (t.contractsDone || []).some(isAct3MaraContract);
    if (act3Done && (t.vipDelivered | 0) >= 1) {
      t.palaceReady = true;
      state.flags["palace-bait-ready"] = true;
      save(state);
      showToast("Crooked Crown", "A drunk palace official is drinking tonight. Mara wants you at the bar.");
    }
  }

  function checkMaraContract(bout) {
    if (!state.missions.tavern.unlocked && (state.runNumber | 0) < 3) return;
    if (!state.flags["mission-tavern"] && (state.runNumber | 0) < 3) return;
    const c = currentMaraContract();
    if (!c || !bout || !bout.won) return;
    let ok = false;
    if (c.type === "salutes") ok = (bout.salutes | 0) >= (c.need | 0);
    if (c.type === "time") ok = bout.seconds > 0 && bout.seconds < c.need;
    if (c.type === "weapon") ok = bout.weapon === c.need || (!!c.alternate && bout.weapon === c.alternate);
    if (c.type === "lowhp") {
      const ratio = bout.max ? (bout.hp / bout.max) : 1;
      ok = ratio < c.need;
    }
    if (!ok) return;
    const t = state.missions.tavern;
    if (t.contractsDone.indexOf(c.id) < 0) t.contractsDone.push(c.id);
    const pool = maraContractPool();
    t.contractIdx = (t.contractIdx + 1) % Math.max(1, pool.length);
    t.intel = Math.min(8, (t.intel | 0) + 1);
    if (isAct3MaraContract(c.id)) {
      state.flags["mission-tavern-act3"] = true;
      t.act3 = true;
    }
    save(state);
    showToast(
      "Mara Contract · Done",
      c.label + (isAct3MaraContract(c.id)
        ? " — palace tongues are loosening."
        : " — drunk Romans inbound tonight.")
    );
    maybePalaceBaitReady();
  }

  function maybeLeaderDecree(bout) {
    if ((state.runNumber | 0) < 3) return;
    if (state.missions.leader.decreePosted) return;
    if (!bout || !bout.won) return;
    const big = bout.tier === "colosseum" || bout.tier === "booked" ||
      bout.venue === "colosseum" || bout.venue === "finals" ||
      bout.match === "rival" || bout.match === "champion" || bout.final;
    if (!big) return;
    state.missions.leader.acknowledged = true;
    state.missions.leader.decreePosted = true;
    state.flags["leader-decree"] = true;
    state.flags["leader-whisper"] = true;
    if (Data().CLUES["high-box"]) state.clues["high-box"] = true;
    save(state);
    showToast(
      "Sealed Gate Decree",
      "The High Box stood in silence — no clap. A gilded left glove on the rail. The Crown raised your stakes."
    );
  }

  function tickBranAway() {
    const y = state.missions.yard;
    if (!(y.awayLeft > 0)) return;
    y.awayLeft -= 1;
    if (y.awayLeft <= 0) {
      y.awayLeft = 0;
      y.returned = true;
      state.flags["bran-away"] = false;
      state.flags["bran-returned"] = true;
      showToast("Yard", "Bran's back from the coast. Sunburned. Smiling.");
    }
    save(state);
  }

  function classifyBout(bout) {
    if (!bout || !bout.won) return "loss";
    const ratio = bout.max ? (bout.hp / bout.max) : 1;
    if (bout.blood === false) return "spared";
    if (bout.blood === true && (bout.match === "rival" || bout.side)) return "killed";
    if ((bout.salutes | 0) >= 2) return "stunt";
    if (ratio >= 0.85 && (bout.seconds | 0) > 0 && bout.seconds <= 40) return "flawless";
    if (ratio < 0.3) return "narrow";
    return "win";
  }

  function noteBout(bout) {
    if (!bout) return;
    const runN = Math.max(1, state.runNumber || 1);
    if (runN >= 3) unlockActII();

    const ratio = bout.max ? (bout.hp / Math.max(1, bout.max)) : 1;
    const kind = classifyBout(bout);
    state.lastEvent = Object.assign(state.lastEvent || emptyLastEvent(), {
      bout: kind,
      boutLabel: bout.kicker || bout.title || kind,
      opponent: bout.opponent || bout.kicker || "",
      fameTier: state.fanTier | 0,
      salutes: bout.salutes | 0,
      hpRatio: ratio,
      streak: bout.won ? ((state.lastEvent && state.lastEvent.streak | 0) + 1) : 0,
      gearUpgraded: !!(state.lastEvent && state.lastEvent.gearUpgraded),
    });
    state.reactiveTalkChars = {};
    noteRivalBout(bout);
    tickCrowdCold(bout);

    if (bout.won) {
      if (bout.act5Bout === "executioner") state.flags["act5-executioner-done"] = true;
      if (bout.act5Bout === "varro") {
        state.flags["act5-varro-defeated"] = true;
        state.flags["crown-scar-revealed"] = true;
        state.flags["leader-named"] = true;
      }
      state.lifetimeWins += 1;
      state.prisonerWins = (state.prisonerWins | 0) + 1;
      state.hypePeak = Math.max(state.hypePeak, bout.hype | 0);
      state.pendingWinTalk = true;
      state.winTalkChars = {};
      if (kind === "stunt" || (bout.salutes | 0) >= 2) pushRunTag("crowd darling");
      if (kind === "spared") pushRunTag("spared rivals");

      unlockActIII(bout);
      unlockActIV(bout);
      unlockActV(bout);

      /* Mercy / spare: blood false means rival lives (skip clinic toast when Act IV fate already toasted). */
      if (bout.blood === false && runN >= 3) {
        state.missions.healer.spared += 1;
        state.missions.healer.stories += 1;
        pushRunTag("spared rivals");
        if (!bout.act4Fate && !bout._fateResolved && state.flags["mission-healer"]) {
          showToast("Clinic", "Livia patched a spared rival on your tab.");
        }
        if (state.flags["act3"] && state.flags["mission-healer"]) {
          state.flags["clinic-colosseum"] = true;
        }
      }

      /* Kaeso kit from rivals / champions / marble */
      if (runN >= 3 && (state.flags["mission-smith"] || state.missions.smith.unlocked)) {
        const drop = bout.match === "rival" || bout.match === "champion" || bout.side ||
          bout.tier === "colosseum" || bout.tier === "booked" || bout.final;
        if (drop) {
          const id = nextMissing("smith", Data().SMITH_PIECES || []);
          if (id) grantHeld("smith", Data().SMITH_PIECES, id, "Kaeso's Son · Kit");
        }
      }

      /* Act III — Kaeso centerpiece from brutal marble / champion bouts */
      if (state.flags["act3"] && (state.flags["mission-smith"] || state.missions.smith.unlocked) &&
          (state.missions.smith.returned.length | 0) >= 3 && !state.missions.smith.centerpiece) {
        const pieces = (Data().SMITH_PIECES || []).concat(Data().ACT3_SMITH_PIECES || []);
        const brutal = bout.match === "champion" || bout.final || bout.side ||
          ((bout.tier === "colosseum" || bout.venue === "colosseum") && ratio < 0.45) ||
          ((bout.salutes | 0) >= 2 && (bout.tier === "colosseum" || bout.venue === "finals"));
        if (brutal) {
          const id = nextMissing("smith", pieces);
          if (id && (Data().ACT3_SMITH_PIECES || []).some((p) => p.id === id)) {
            grantHeld("smith", pieces, id, "Kaeso's Son · Centerpiece");
            state.flags["mission-smith-act3"] = true;
          }
        }
      }

      /* Nix legend relics */
      if (runN >= 3 && (state.flags["mission-market"] || state.missions.market.unlocked)) {
        if (bout.tier === "colosseum" || bout.tier === "booked" || bout.venue === "finals" ||
          state.flags["legend-seed"] || state.flags["mission-market"]) {
          const id = nextMissing("market", Data().LEGEND_RELICS || []);
          if (id && Math.random() < 0.72) {
            grantHeld("market", Data().LEGEND_RELICS, id, "Legend Relic");
          }
        }
      }

      /* Act III — deeper Legend relic after Colosseum feat */
      if (state.flags["act3"] && (state.flags["mission-market"] || state.missions.market.unlocked) &&
          (state.missions.market.returned.length | 0) >= 2) {
        const relics = (Data().LEGEND_RELICS || []).concat(Data().ACT3_LEGEND_RELICS || []);
        const feat = (bout.tier === "colosseum" || bout.venue === "colosseum" ||
          bout.venue === "finals" || bout.tier === "booked") &&
          ((bout.salutes | 0) >= 2 || (bout.hype | 0) >= 70 || kind === "stunt");
        if (feat) {
          const id = nextMissing("market", relics);
          if (id && (Data().ACT3_LEGEND_RELICS || []).some((p) => p.id === id)) {
            grantHeld("market", relics, id, "Legend · Deeper Relic");
            state.flags["mission-market-act3"] = true;
          }
        }
      }

      /* VIP bait from Harbor (provincial) / Marble (colosseum) / high-tier */
      if (runN >= 3 && (state.flags["mission-tavern"] || state.missions.tavern.unlocked)) {
        const marble = bout.tier === "colosseum" || bout.venue === "colosseum" ||
          bout.tier === "booked" || bout.venue === "finals";
        const harbor = bout.tier === "provincial" || bout.venue === "provincial";
        if (marble || (harbor && Math.random() < 0.45)) {
          state.missions.tavern.vipHeld += 1;
          showToast("VIP Bait", "Senate bottle secured for The Crooked Crown.");
        }
      }

      /* Bran clean/fast win toward leave */
      if (runN >= 3 && state.flags["mission-yard"] && !state.missions.yard.leaveSigned) {
        const clean = bout.seconds > 0 && bout.seconds <= 55 && (bout.hp / Math.max(1, bout.max)) >= 0.45;
        if (clean) {
          state.missions.yard.cleanWins += 1;
          if (state.missions.yard.cleanWins >= 1) {
            state.missions.yard.leaveSigned = true;
            showToast("Yard Leave", "Captain's in a good mood. Bran's leave can be signed.");
          }
        }
      }

      /* Bran Act III favor — chalk stub from marble for the kids */
      if (state.flags["act3"] && state.flags["bran-returned"] && state.flags["mission-yard-act3"] &&
          !state.missions.yard.favorDone) {
        const marble = bout.tier === "colosseum" || bout.venue === "colosseum" || bout.venue === "finals";
        if (marble && bout.won) {
          state.flags["hold-chalk-stub"] = true;
          showToast("Yard Favor", "Colosseum chalk stub for Bran's kids. Return it at the Yard.");
        }
      }

      checkMaraContract(bout);
      maybeLeaderDecree(bout);
      tickBranAway();
    } else {
      state.hypePeak = Math.max(state.hypePeak, bout.hype | 0);
      unlockActIII(bout);
      unlockActIV(bout);
      unlockActV(bout);
    }
    /* At most one street event queued per bout return. */
    state.pendingStreetCheck = true;
    save(state);
  }

  function noteSalute(info) {
    info = info || {};
    if (!state.flags["act3"]) {
      if (actIIIReady({ won: true, tier: info.tier, venue: info.venue, final: info.final })) {
        unlockActIII({ won: true, tier: info.tier, venue: info.venue, final: info.final });
      }
    }
    if (!state.flags["act3"]) return false;
    if (state.missions.leader.mirrorDone || state.flags["highbox-mirror"]) return false;
    const venue = info.venue || "";
    const tier = info.tier || "";
    const colo = venue === "colosseum" || venue === "finals" ||
      tier === "colosseum" || tier === "booked" || info.final;
    if (!colo) return false;
    /* Memorable bout: at least one completed salute in marble, preferably with heat */
    const salutes = info.salutes | 0;
    const hype = info.hype | 0;
    if (salutes < 1) return false;
    if (hype < 35 && salutes < 2) return false;

    state.missions.leader.mirrorDone = true;
    state.flags["highbox-mirror"] = true;
    state.flags["leader-whisper"] = true;
    if (Data().CLUES["gilded-salute"]) state.clues["gilded-salute"] = true;
    save(state);
    showHighBoxMirror();
    return true;
  }

  function pushRunTag(tag) {
    if (!tag) return;
    state.runTags = state.runTags || [];
    if (state.runTags.indexOf(tag) < 0) state.runTags.push(tag);
  }

  function noteBet(outcome) {
    /* outcome: won-underdog | won | busted | dive | fix */
    if (!outcome) return;
    state.lastEvent = Object.assign(state.lastEvent || emptyLastEvent(), {
      bet: outcome === "fix" ? "dive" : outcome,
      fameTier: state.fanTier | 0,
    });
    if (outcome === "dive" || outcome === "fix") pushRunTag("dive-taker");
    if (outcome === "won" || outcome === "won-underdog" || outcome === "busted") pushRunTag("gambler");
    delete state.reactiveTalkChars["bookie:bet:" + (outcome === "fix" ? "dive" : outcome)];
    save(state);
  }

  /** Complete Act IV rigged dive: mercy flash, massive purse flags, house cap lift. */
  function completeFixDive(info) {
    info = info || {};
    if (!state.flags["felix-fix-accepted"] && !info.force) return null;
    if (state.flags["act4-fix-done"] && !info.force) {
      return { already: true, purse: info.purse | 0 };
    }
    state.flags["act4"] = true;
    state.flags["act4-fix-done"] = true;
    state.flags["house-cap-lifted"] = true;
    state.flags["highbox-mercy"] = true;
    state.missions.bookie.fixDone = true;
    state.missions.bookie.act4 = true;
    state.missions.leader.mercyDone = true;
    if (Data().CLUES["highbox-mercy"]) state.clues["highbox-mercy"] = true;
    if (Data().CLUES["felix-fix"]) state.clues["felix-fix"] = true;
    const purse = info.purse | 0 || (Data().FIX_PURSE | 0) || 520;
    save(state);
    showHighBoxMercy();
    /* The mercy receipt stays on the verdict. Do not cover it with another toast. */
    return { ok: true, purse: purse, mercy: true };
  }

  function refuseFix() {
    if (!fixReady()) return false;
    // The betrayal and Act V still have to be reachable on the clean win.
    Object.assign(state.flags,{"fix-refused":true,"act4-fix-done":true,"house-cap-lifted":true});
    state.missions.bookie.fixDone=true;
    state.reputation.defiant=(state.reputation.defiant|0)+1;
    Brotherhood()?.addJournalEntry(state.brotherhood,{prisoner:state.prisonerNumber,name:state.fighterName,
      text:"Won against the fix. No hush money. The House bought the bookie's debt."});
    save(state);
    return true;
  }

  function houseCapLifted() {
    return !!(state.flags["house-cap-lifted"] || state.flags["act4-fix-done"]);
  }

  function fixReady() {
    return !!(state.flags["felix-fix-accepted"] && !state.flags["act4-fix-done"]);
  }

  function noteGearUpgrade(kind) {
    state.lastEvent = Object.assign(state.lastEvent || emptyLastEvent(), {
      gearUpgraded: true,
      boutLabel: kind || "gear",
      fameTier: state.fanTier | 0,
    });
    delete state.reactiveTalkChars["smith:gear"];
    save(state);
  }

  function clearTownHooks() {
    state.pendingDeathTalk = false;
    state.pendingWinTalk = false;
    state.pendingEcho = false;
    state.deathTalkChars = {};
    state.winTalkChars = {};
    state.echoTalkChars = {};
    save(state);
  }

  function noteHype(hype) {
    const v = hype | 0;
    if (v > state.hypePeak) {
      state.hypePeak = v;
      save(state);
    }
  }

  function returnMissionItem(id) {
    const smith = (Data().SMITH_PIECES || []).concat(Data().ACT3_SMITH_PIECES || []);
    const relics = (Data().LEGEND_RELICS || []).concat(Data().ACT3_LEGEND_RELICS || []);
    if (smith.some((p) => p.id === id)) {
      const m = state.missions.smith;
      const ix = m.held.indexOf(id);
      if (ix >= 0) m.held.splice(ix, 1);
      if (m.returned.indexOf(id) < 0) m.returned.push(id);
      delete state.flags["hold-" + id];
      const isCenter = (Data().ACT3_SMITH_PIECES || []).some((p) => p.id === id);
      if (isCenter) {
        m.centerpiece = true;
        state.flags["kaeso-hope-peak"] = true;
      }
      m.edge = Math.min(4, m.returned.length);
      showToast(
        "Forge",
        isCenter
          ? (pieceName(smith, id) + " home. Kaeso sets it on the cleared bench.")
          : (pieceName(smith, id) + " returned. Edge +" + m.edge + ".")
      );
      return;
    }
    if (relics.some((p) => p.id === id)) {
      const m = state.missions.market;
      const ix = m.held.indexOf(id);
      if (ix >= 0) m.held.splice(ix, 1);
      if (m.returned.indexOf(id) < 0) m.returned.push(id);
      delete state.flags["hold-" + id];
      showToast("Market", pieceName(relics, id) + " kept with Nix.");
    }
  }

  function bumpReputation(tone, amount) {
    const key = TONE_TO_REP[tone] || tone;
    if (REPUTATION.indexOf(key) < 0) return;
    state.reputation = state.reputation || emptyReputation();
    state.reputation[key] = Math.max(0, (state.reputation[key] | 0) + (amount | 0 || 1));
  }

  function applyEffects(effects) {
    if (!effects) return;
    if (effects.bond) {
      const id = session.beat.character;
      const ch = state.characters[id];
      const delta = effects.bond | 0;
      ch.bond = Math.max(0, Math.min(Data().BOND.length - 1, ch.bond + delta));
      /* Dual layer: personal bond for this prisoner; brotherhood trust for campaign. */
      ensureCampaignDomains(state);
      const B = Brotherhood();
      if (B) {
        state.personalBonds = B.bumpPersonal(state.personalBonds, id, delta);
        /* Trust rises slower — permanent campaign relationship. */
        if (delta > 0) state.brotherhoodTrust = B.bumpTrust(state.brotherhoodTrust, id, 1);
      }
    }
    if (effects.fan) {
      state.fanTier = Math.max(0, Math.min(Data().FAN.length - 1, state.fanTier + (effects.fan | 0)));
    }
    if (effects.attitude) {
      ATTITUDE.forEach((k) => {
        if (effects.attitude[k]) state.attitude[k] += effects.attitude[k] | 0;
      });
    }
    if (effects.reputation) {
      REPUTATION.forEach((k) => {
        if (effects.reputation[k]) bumpReputation(k, effects.reputation[k] | 0);
      });
    }
    if (effects.flag) state.flags[effects.flag] = true;
    if (effects.flag2) state.flags[effects.flag2] = true;
    if (effects.flag3) state.flags[effects.flag3] = true;
    if (effects.flag === "kaeso-finale-forged" || effects.flag2 === "kaeso-finale-forged") {
      state.missions.smith.finaleForged = true;
      state.missions.smith.act4 = true;
    }
    if (effects.flag === "livia-act4" || effects.flag2 === "livia-act4") state.missions.healer.act4 = true;
    if (effects.flag === "bran-act4" || effects.flag2 === "bran-act4") state.missions.yard.act4 = true;
    if (effects.flag === "nix-act4" || effects.flag2 === "nix-act4" ||
        effects.flag === "nix-is-the-crowd" || effects.flag2 === "nix-is-the-crowd") {
      state.missions.market.act4 = true;
    }
    if (effects.flag === "mara-act4" || effects.flag2 === "mara-act4") state.missions.tavern.act4 = true;
    if (effects.callback) {
      state.callbacks = state.callbacks || {};
      state.callbacks[effects.callback] = true;
      state.flags[effects.callback] = true;
    }
    if (effects.callback2) {
      state.callbacks = state.callbacks || {};
      state.callbacks[effects.callback2] = true;
      state.flags[effects.callback2] = true;
    }
    if (effects.clue && Data().CLUES[effects.clue]) state.clues[effects.clue] = true;
    if (effects.clue2 && Data().CLUES[effects.clue2]) state.clues[effects.clue2] = true;
    if (effects.missionReturn) returnMissionItem(effects.missionReturn);
    if (effects.missionYardLeave) {
      state.missions.yard.awayLeft = 2;
      state.missions.yard.leaveSigned = true;
      state.flags["bran-away"] = true;
      showToast("Yard", "Bran took the kids to the coast. Gaius the Temp has the post.");
    }
    if (effects.gloveSlip) {
      state.missions.leader.gloveRumor = true;
      state.flags["glove-slip"] = true;
      state.missions.tavern.palaceReady = false;
      if (Data().CLUES["left-glove"]) state.clues["left-glove"] = true;
      showToast("District Ledger", "New clue: the left glove never comes off.");
    }
    if (effects.branFavorDone) {
      state.missions.yard.favorDone = true;
      state.flags["bran-favor-done"] = true;
      delete state.flags["hold-chalk-stub"];
    }
    if (effects.felixPaydayTease) {
      state.missions.bookie.paydayTease = true;
      state.missions.bookie.act3 = true;
      state.flags["felix-payday-tease"] = true;
      state.flags["mission-bookie-act3"] = true;
    }
    if (effects.felixFixAccept) {
      state.missions.bookie.fixAccepted = true;
      state.missions.bookie.act4 = true;
      state.flags["felix-fix-accepted"] = true;
      state.flags["mission-bookie-act4"] = true;
      showToast(
        "The Fix · Locked",
        "Choose a bout at the Bookie and lock the rigged dive before the bell."
      );
    }
    if (effects.felixBetray) {
      state.missions.bookie.betrayed = true;
      state.flags["felix-betrayed"] = true;
      state.flags["act5-trap-set"] = true;
      if (Data().CLUES["felix-fix"]) state.clues["felix-fix"] = true;
      showToast(
        bookieName()+" · Betrayal",
        "He sold you upstairs. The Crown will want a choice — pit or leash."
      );
      unlockActV();
    }
    if (effects.crownScar) {
      state.missions.leader.scarRevealed = true;
      state.missions.leader.named = true;
      state.flags["crown-scar-revealed"] = true;
      state.flags["leader-named"] = true;
      state.leaderName = (Data().LEADER && Data().LEADER.realName) || "Varro";
      if (Data().CLUES["torn-shackle"]) state.clues["torn-shackle"] = true;
      showHighBoxScar();
    }
    if (effects.crownAscend) {
      state.missions.leader.yielded = true;
      state.flags["crown-taken"] = true;
      state.flags["act5-crowned"] = true;
      state.flags["act5"] = true;
      if (Data().CLUES["the-crown"]) state.clues["the-crown"] = true;
      state.previousCrownName = state.fighterName || state.previousCrownName || "the prisoner";
      showToast(
        "The Crown · Taken",
        "You sit. The roar arrives on schedule.",
        { kind: "highbox crown", duration: 4800, portrait: "leader" }
      );
    }
    if (effects.felixFatePit || effects.felixFateLeash || effects.felixFateZero) {
      state.flags["cassius-judged"]=state.bookieIdentity==="cassius";
      for(const fate of ["pit","leash","zero"])delete state.flags["felix-fate-"+fate];
      delete state.flags["bookie-cassius"];
    }
    if (effects.felixFatePit) {
      state.felixFate = "pit";
      state.bookieIdentity = "cassius";
      state.missions.bookie.fateDone = true;
      state.missions.bookie.fate = "pit";
      state.flags["felix-fate-done"] = true;
      state.flags["felix-fate-pit"] = true;
      state.flags["bookie-cassius"] = true;
      if (Data().CLUES["felix-fate"]) state.clues["felix-fate"] = true;
      showToast("Judgment · Pit", "Felix hits the sand. Next cycle, a hungrier bookie takes the stall.");
    }
    if (effects.felixFateLeash) {
      state.felixFate = "leash";
      state.bookieIdentity = "felix-leashed";
      state.missions.bookie.fateDone = true;
      state.missions.bookie.fate = "leash";
      state.flags["felix-fate-done"] = true;
      state.flags["felix-fate-leash"] = true;
      if (Data().CLUES["felix-fate"]) state.clues["felix-fate"] = true;
      showToast("Judgment · Leash", "Felix lives — broke, collared, running your books.");
    }
    if (effects.felixFateZero) {
      state.felixFate = "zero";
      state.bookieIdentity = "felix-zeroed";
      state.missions.bookie.fateDone = true;
      state.missions.bookie.fate = "zero";
      state.flags["felix-fate-done"] = true;
      state.flags["felix-fate-zero"] = true;
      if (Data().CLUES["felix-fate"]) state.clues["felix-fate"] = true;
      showToast("Judgment · Zeroed", "Felix lives penniless. He will climb again — under your shadow.");
    }
    if (effects.endingKaeso) {
      state.endings = state.endings || {};
      state.endings.kaeso = true;
      state.flags["ending-kaeso"] = true;
      state.missions.smith.act5 = true;
    }
    if (effects.endingLivia) {
      state.endings = state.endings || {};
      state.endings.livia = true;
      state.flags["ending-livia"] = true;
      state.missions.healer.act5 = true;
    }
    if (effects.endingBran) {
      state.endings = state.endings || {};
      state.endings.bran = true;
      state.flags["ending-bran"] = true;
      state.flags["bran-promoted"] = true;
      state.missions.yard.promoted = true;
      state.missions.yard.act5 = true;
    }
    if (effects.endingNix) {
      state.endings = state.endings || {};
      state.endings.nix = true;
      state.flags["ending-nix"] = true;
      state.missions.market.act5 = true;
    }
    if (effects.endingMara) {
      state.endings = state.endings || {};
      state.endings.mara = true;
      state.flags["ending-mara"] = true;
      state.missions.tavern.act5 = true;
    }
    maybeCompleteCrown();
    if (effects.clearGear) {
      if (state.lastEvent) state.lastEvent.gearUpgraded = false;
    }
    if (effects.clearBet) {
      if (state.lastEvent) state.lastEvent.bet = null;
    }
    if (effects.clearBout) {
      if (state.lastEvent) state.lastEvent.bout = null;
    }
    if (effects.rivalMeet) {
      const slot = ensureRival(effects.rivalMeet);
      if (slot) {
        slot.met = true;
        state.flags["rival-" + effects.rivalMeet + "-met"] = true;
        if (Data().CLUES["rival-cast"]) state.clues["rival-cast"] = true;
      }
    }
    if (effects.rivalAct) {
      const rid = (session.beat && (session.beat.rival || session.beat.character)) || effects.rivalMeet;
      const slot = ensureRival(rid);
      if (slot) {
        slot.act = String(effects.rivalAct);
        slot.met = true;
        state.flags["rival-" + rid + "-met"] = true;
      }
    }
    if (effects.romance) {
      const rid = (session.beat && (session.beat.rival || session.beat.character)) || "sabina";
      const slot = ensureRival(rid);
      if (slot) {
        slot.romance = Math.max(0, Math.min(3, (slot.romance | 0) + (effects.romance | 0)));
        state.flags["sabina-romance-" + slot.romance] = true;
      }
    }
    if (effects.aureliusGrudge) {
      const slot = ensureRival("aurelius");
      if (slot) {
        slot.mercyGrudge = true;
        state.flags["aurelius-mercy-grudge"] = true;
      }
    }
    if (effects.endingSabina) {
      const slot = ensureRival("sabina");
      if (slot) slot.ending = String(effects.endingSabina);
      state.endings = state.endings || {};
      state.endings.sabina = String(effects.endingSabina);
    }
    if (effects.gold) {
      const run = activeRun();
      if (run) {
        run.gold = Math.max(0, (run.gold | 0) + (effects.gold | 0));
        if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
      }
    }
    if (effects.heal) {
      const run = activeRun();
      if (run) {
        const max = (window.GS_CAREER && window.GS_CAREER.hpMax)
          ? window.GS_CAREER.hpMax(run)
          : Math.max(run.hp | 0, 100);
        run.hp = Math.max(1, Math.min(max, (run.hp | 0) + (effects.heal | 0)));
        if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
      }
    }
  }

  function consumeBeat(beat) {
    state.seenIds[beat.id] = true;
    if (!state.characters[beat.character]) {
      state.characters[beat.character] = { bond: 0, seen: [], lastBeatRun: 0 };
    }
    const ch = state.characters[beat.character];
    if (ch.seen.indexOf(beat.id) < 0) ch.seen.push(beat.id);
    ch.lastBeatRun = Math.max(1, state.runNumber | 0);
    if (beat.rival) {
      const slot = ensureRival(beat.rival);
      if (slot && slot.seenBeats.indexOf(beat.id) < 0) slot.seenBeats.push(beat.id);
      if (beat.act) slot.act = String(beat.act);
      slot.met = true;
    }
    const w = beat.when || {};
    if (w.afterDeath) state.deathTalkChars[beat.character] = true;
    if (w.afterWin) state.winTalkChars[beat.character] = true;
    if (w.afterEcho) state.echoTalkChars[beat.character] = true;
    if (w.lastBout) state.reactiveTalkChars[beat.character + ":" + w.lastBout] = true;
    if (w.lastBet) state.reactiveTalkChars[beat.character + ":bet:" + w.lastBet] = true;
    if (w.gearUpgraded) {
      state.reactiveTalkChars[beat.character + ":gear"] = true;
      if (state.lastEvent) state.lastEvent.gearUpgraded = false;
    }
  }

  function overlay() {
    return document.getElementById("story-overlay");
  }

  const crownVisits = [
    ["kaeso", "Smith", "smith-act5-heartbreak"],
    ["livia", "Healer", "healer-act5-patients"],
    ["bran", "Yard", "yard-act5-promote"],
    ["nix", "Market", "market-act5-cheer"],
    ["mara", "Tavern", "tavern-act5-pour"],
  ];

  function endingsComplete() {
    const e = state.endings || {};
    return !!state.flags["felix-fate-done"] && crownVisits.every(([id]) => e[id]);
  }

  function crownProgress() {
    const flags = state.flags;
    if (!flags.act5) return null;
    const defeated = !!flags["act5-varro-defeated"];
    const crowned = !!flags["act5-crowned"];
    const judged = !!flags["felix-fate-done"];
    const visits = crownVisits.filter(([id]) => !state.endings?.[id]);
    const ready = state.crownComplete || endingsComplete();
    const title = ready ? "New Game Plus" : crowned ? "The Crown is yours" :
      defeated ? (state.cycleCount ? "The last Crown fell" : "Varro defeated") : "The High Box";
    const message = ready ? "Read the epilogue to start a new cycle." :
      !defeated ? "Face the Crown when you’re ready for the final arena." :
      !crowned ? "Choose how you will rule Rome." :
      !judged ? "Decide " + bookieName() + "’s fate." :
      "Finish the five district stories to unlock New Game Plus.";
    return { title, message, defeated, crowned, judged, visits, ready };
  }

  function paintCrownGoals(sheet, progress) {
    const box = el("div", "crown-goals");
    box.appendChild(el("p", "road-note", progress.message));
    function action(label, op, beat) {
      const btn = el("button", "hub-btn primary", label);
      btn.type = "button";
      btn.dataset.story = op;
      if (beat) btn.dataset.beat = beat;
      box.appendChild(btn);
    }
    if (progress.ready) {
      action("Crown Epilogue · New Game Plus", "crown-epilogue");
    } else if (!progress.judged) {
      action(progress.crowned ? "Judge " + bookieName() : "Face the Crown", "crown-finale");
    } else {
      for (const [id, place, beat] of progress.visits) {
        if (id === "bran" && state.flags["bran-away"]) {
          box.appendChild(el("p", null, "The Yard is empty. Fight until the guard returns."));
        } else {
          action("Visit " + place, "crown-visit", beat);
        }
      }
    }
    sheet.appendChild(box);
  }

  function maybeCompleteCrown() {
    if (!state.flags["act5-crowned"] || !state.flags["felix-fate-done"]) return false;
    if (!endingsComplete()) return false;
    if (state.crownComplete) return false;
    state.crownComplete = true;
    state.flags["crown-epilogue"] = true;
    save(state);
    showToast(
      "Act V · Cycle Summary",
      "The Chair fits. Open the Crown Epilogue when you’re ready — then start a New Cycle.",
      { kind: "highbox crown", duration: 5000, portrait: "leader" }
    );
    return true;
  }

  function startNewCycle(opts) {
    opts = opts || {};
    if (!state.crownComplete && !opts.force) {
      showToast("New Cycle", "Finish the Crown Epilogue endings first.");
      return false;
    }
    ensureCampaignDomains(state);
    const preservedFallen = (state.fallenRunners || []).slice(-24);
    const preservedWall = (state.fallenPrisoners || preservedFallen).slice(-24);
    const fate = state.felixFate || "";
    const branPromoted = !!(state.endings && state.endings.bran) || !!state.flags["bran-promoted"];
    const crownName = state.fighterName || (state.prisoner && state.prisoner.name) ||
      state.previousCrownName || "the last Crown";
    const endings = Object.assign({}, state.endings || {});
    const leaderName = state.leaderName || (Data().LEADER && Data().LEADER.realName) || "Varro";
    const attitude = Object.assign({}, state.attitude || {});
    const reputation = Object.assign({}, state.reputation || {});
    const hasSeenVarro = !!state.hasSeenVarroReveal || !!state.flags["act5-varro-phase2"];
    const nextPrisoner = Math.max(1, (state.prisonerNumber | 0) + 1);
    const cluesKeep = {};
    ["torn-shackle", "the-crown", "felix-fate", "first-legend", "high-box", "gilded-salute", "left-glove"].forEach((id) => {
      if (state.clues[id]) cluesKeep[id] = true;
    });
    const cycleCount = (state.cycleCount | 0) + 1;
    const B = Brotherhood();
    const S = Seats();

    /* Archive previous campaign before wipe. */
    const archive = {
      cycle: cycleCount - 1,
      at: Date.now(),
      winningPrisoner: crownName, endings,
      fallenPrisoners: preservedWall.slice(),
      rivalOutcomes: Object.assign({}, state.rivalOutcomes || {}),
      seats: JSON.parse(JSON.stringify(state.seats || {})),
      brotherhoodTier: (state.brotherhood && state.brotherhood.tier) | 0,
      bloodGames: !!(state.bloodGames && state.bloodGames.announced),
      knownVarro: hasSeenVarro,
    };
    const priorArchive = (state.campaignArchive || []).concat([archive]).slice(-8);

    /* Permanent meta that survives NG+: Legend (career.js), Hall, techniques/blueprints. */
    const keepBrotherhoodMeta = state.brotherhood
      ? {
          armory: JSON.parse(JSON.stringify(state.brotherhood.armory || {})),
          techniques: (state.brotherhood.techniques || []).slice(),
          showboatUnlocked: !!state.brotherhood.showboatUnlocked,
          showboatDesc: state.brotherhood.showboatDesc || "",
          chest: Math.floor(((state.brotherhood.chest | 0) * 0.35)),
        }
      : null;

    state = emptyState();
    ensureCampaignDomains(state);
    state.cycleCount = cycleCount;
    state.fallenRunners = preservedFallen;
    state.fallenPrisoners = preservedWall;
    state.runHistory = preservedWall.slice();
    state.prisonerNumber = nextPrisoner;
    state.hasSeenVarroReveal = hasSeenVarro;
    state.felixFate = fate;
    state.leaderName = leaderName;
    state.previousCrownName = crownName;
    state.endings = {};
    state.attitude = attitude;
    state.reputation = reputation;
    state.clues = cluesKeep;
    state.streetSeen = {};
    state.streetLog = [];
    state.pendingStreetCheck = false;
    state.rivals = emptyRivals();
    state.rivalPerks = emptyRivalPerks();
    /* NG+: original Six return; campaign outcomes reset; seats restored to originals. */
    if (S) {
      state.seats = S.emptySeatsState();
      state.champions = S.emptyChampionsRegistry();
      state.rivalOutcomes = S.emptyOutcomes();
    }
    state.bloodGames = { announced: false, districtAck: false };
    state.worldAct = "I";
    state.worldFlags = {};
    state.campaignArchive = priorArchive;
    state.crowdColdBouts = 0;
    state.coldStandsTotal = 0;
    state.prisonerWins = 0;
    state.pendingPredecessorEcho = (preservedWall.length > 0);
    state.romancePartnerId = "";
    state.romancePrisonerId = "";
    state.sabinaGriefCooldown = 0;
    if (B) {
      state.brotherhood = B.emptyBrotherhood();
      if (keepBrotherhoodMeta) {
        state.brotherhood.armory = keepBrotherhoodMeta.armory;
        state.brotherhood.techniques = keepBrotherhoodMeta.techniques;
        state.brotherhood.showboatUnlocked = keepBrotherhoodMeta.showboatUnlocked;
        state.brotherhood.showboatDesc = keepBrotherhoodMeta.showboatDesc;
        state.brotherhood.chest = keepBrotherhoodMeta.chest;
      }
      state.brotherhoodTrust = B.emptyTrust();
      state.personalBonds = B.emptyPersonalBonds();
      state.prisoner = B.generatePrisoner(nextPrisoner, preservedWall.map((f) => f.name), "ng-" + cycleCount);
      if (state.brotherhood.showboatUnlocked) {
        state.rivalPerks.showboatFlourish = true;
        state.flags["showboat-unlocked"] = true;
      }
    }
    state.flags["ng-plus"] = true;
    state.flags["leader-named"] = true;
    state.flags["cycle-" + cycleCount] = true;
    if (fate === "pit") {
      state.bookieIdentity = "cassius";
      state.flags["bookie-cassius"] = true;
      state.flags["felix-fate-pit"] = true;
    } else if (fate === "leash") {
      state.bookieIdentity = "felix-leashed";
      state.flags["felix-fate-leash"] = true;
    } else if (fate === "zero") {
      state.bookieIdentity = "felix-zeroed";
      state.flags["felix-fate-zero"] = true;
    }
    if (branPromoted) {
      state.yardIdentity = "rufus";
      state.flags["yard-rufus"] = true;
      state.flags["bran-promoted"] = true;
    }
    state.version = Data().VERSION;
    save(state);
    closeStory();
    showToast(
      "New Cycle · " + (cycleCount+1),
      "A new generation. The Six return. Campaign history archived. " +
        (state.bookieIdentity === "cassius" ? "Cassius holds the slate. " : "Felix is still in town. ") +
        (state.yardIdentity === "rufus" ? "Rufus has the Yard." : "Bran's post waits."),
      { kind: "", duration: 5200, portrait: state.yardIdentity === "rufus" ? "rufus" : "bookie" }
    );
    return state;
  }

  function finishReveal(repaint) {
    if (session.revealDone && !session.revealTimer) {
      if (repaint) paintDialogue();
      return;
    }
    stopReveal();
    session.revealDone = true;
    if (repaint) paintDialogue();
  }

  function startLineReveal(lineEl, fullText, bust, characterId) {
    stopReveal();
    session.revealDone = false;
    const token = (session.revealToken | 0) + 1;
    session.revealToken = token;
    if (bust) bust.classList.add("is-talking");
    const total = fullText.length;
    let i = 0;
    const ms = total > 120 ? 14 : 16;
    const step = total > 180 ? 2 : 1;

    function tick() {
      if (session.revealToken !== token) return;
      i = Math.min(total, i + step);
      const transcript=lineEl.parentElement;
      const follow=transcript && transcript.scrollTop+transcript.clientHeight>=transcript.scrollHeight-3;
      renderLineContent(lineEl, fullText, i, i < total);
      if(follow)transcript.scrollTop=transcript.scrollHeight;
      if (i < total) {
        const ch = fullText.charAt(i - 1);
        if (/[A-Za-z0-9“”']/.test(ch)) playVoicePip(characterId);
        session.revealTimer = setTimeout(tick, ms);
        return;
      }
      session.revealTimer = null;
      session.revealDone = true;
      if (bust) bust.classList.remove("is-talking");
      paintDialogue();
    }

    renderLineContent(lineEl, fullText, 0, true);
    session.revealTimer = setTimeout(tick, 12);
  }

  function crownDecision(beat) {
    return beat && !session.showingReply && !session.choiceMade && beat.choices?.length &&
      (beat.id === "leader-act5-accession" || beat.id === "bookie-act5-judgment" ||
        crownVisits.some(([, , id]) => id === beat.id));
  }

  // Player-facing Skip advances to the decision. Internal scene teardown
  // (such as switching sandbox saves) must still be able to close outright.
  function skipScene() {
    if (crownDecision(session.beat)) {
      session.lineIndex = session.beat.lines.length - 1;
      finishReveal(true);
      return;
    }
    if (session.beat?.id === "leader-act5-accession" && state.flags["act5-crowned"] &&
        !state.flags["felix-fate-done"] && forceBeat("bookie-act5-judgment")) return;
    closeStory();
  }

  function paintDialogue() {
    dismissHighBoxFlash(true);
    dismissToast();
    const root = overlay();
    if (!root || !session.beat) return;
    const beat = session.beat;
    const who = characterWho(beat.character);
    if (!who) return;
    const keepReveal = session.revealDone;
    if (session.revealTimer) {
      clearTimeout(session.revealTimer);
      session.revealTimer = null;
    }
    root.hidden = false;
    root.setAttribute("data-open", "1");
    root.replaceChildren();
    applyScene(root, beat.character, beat);

    const scene = el("div", "story-scene");
    scene.setAttribute("aria-hidden", "true");
    root.appendChild(scene);

    const stage = el("div", "story-stage" + (beat.stageClass ? (" " + beat.stageClass) : "") +
      (beat.character === "leader" ? " crown-stage" : "") +
      (state.flags["crown-scar-revealed"] && beat.character === "leader" ? " is-scar" : ""));
    const portraitId = beat.id==="leader-act5-reveal" && !window.GS_DISTRICT?.chair(state) && session.lineIndex>=2 ?
      "varro" : beat.character;
    const bustCls = "dialogue-bust" + (beat.character === "leader" ? " flash-bust" : "") +
      (beat.id && /scar|crown|leader-act5/i.test(beat.id) ? " crown-bust" : "");
    const bust = makePortraitImg(portraitId, bustCls);
    const card = el("div", "story-card accent-" + accentFor(beat.character) +
      (beat.character === "leader" ? " crown-card" : ""));
    /* Skip enter animations on line advances / reveal-complete repaints — keep cadence snappy. */
    if ((session.lineIndex | 0) > 0 || keepReveal) {
      bust.classList.add("no-enter");
      card.classList.add("no-enter");
    }
    stage.appendChild(bust);
    const isRival = !!(beat.rival || rivalWho(beat.character));
    const kicker = beat.streetEvent
      ? ("STREET EVENT · ACT " + (beat.act || actNumber()))
      : beat.character === "leader"
        ? ("High Box · Act " + actNumber() + " · " + actTitle())
        : isRival
          ? ("Rival · Act " + (beat.act || actNumber()) + (beat.id && /aurelius-act4-spared/.test(beat.id) ? " · Mercy Brand" : ""))
          : beat.reactive
            ? "Street reaction · Act " + actNumber()
            : beat.echo
              ? "Street echo · Run " + Math.max(1, state.runNumber || 1)
              : "District talk · Act " + actNumber();
    card.appendChild(el("p", "story-kicker", kicker));

    const nameplate = el("div", "story-nameplate");
    nameplate.appendChild(el("h2", "story-name", who.name));
    const ch = state.characters[beat.character] || { bond: 0 };
    const bond = Data().BOND[ch.bond | 0] || Data().BOND[0];
    const rolePill = el("p", "story-role");
    rolePill.appendChild(el("span", "role-pill", who.role));
    if (beat.character === "leader") {
      if (state.flags["crown-scar-revealed"]) {
        rolePill.appendChild(el("span", "bond-pill", window.GS_DISTRICT?.chair(state) ? "Brotherhood knot" : "Torn-shackle scar"));
      }
    } else if (isRival) {
      const slot = ensureRival(beat.rival || beat.character);
      rolePill.appendChild(el("span", "bond-pill", "Act · " + (slot.act || beat.act || "—")));
      if ((beat.rival || beat.character) === "sabina") {
        rolePill.appendChild(el("span", "bond-pill", "Romance · " + romanceLabel(slot.romance)));
      }
      if (slot.mercyGrudge) {
        rolePill.appendChild(el("span", "bond-pill", "Mercy grudge"));
      }
    } else {
      rolePill.appendChild(el("span", "bond-pill", "Bond · " + bond));
    }
    nameplate.appendChild(rolePill);
    card.appendChild(nameplate);

    const lines = el("div", "story-lines");
    lines.dataset.story = "skip-reveal";
    const filled = fillLines(beat.lines);
    const shown = filled.slice(0, session.lineIndex + 1);
    let currentLineEl = null;
    let currentLineText = "";
    shown.forEach((line, i) => {
      const isNow = i === shown.length - 1;
      const p = el("p", isNow ? "story-line is-now" : "story-line");
      if (isNow && !keepReveal) {
        currentLineEl = p;
        currentLineText = line;
        renderLineContent(p, line, 0, true);
      } else {
        renderLineContent(p, line, null, false);
      }
      lines.appendChild(p);
    });
    card.appendChild(lines);

    const actions = el("div", "story-actions");
    const atEnd = session.lineIndex >= beat.lines.length - 1;
    const hasChoices = beat.choices && beat.choices.length && !session.showingReply;
    const revealing = !keepReveal && !!currentLineEl;
    let hintText;

    if (revealing || !atEnd) {
      if (revealing) actions.classList.add("is-revealing");
      const next = el("button", "story-btn primary", "Continue");
      next.type = "button";
      next.dataset.story = "next";
      actions.appendChild(next);
      hintText = revealing ? "Click / Space · skip text · Esc skip scene" : "Space · continue · Esc skip";
    } else if (hasChoices && !session.choiceMade) {
      beat.choices.forEach((choice, i) => {
        const label = fillRaw(choice.text);
        const tone = choice.tone || "";
        const b = el("button", "story-btn choice" + (tone ? (" tone-" + (TONE_TO_REP[tone] || tone)) : ""));
        b.type = "button";
        b.dataset.story = "choice";
        b.dataset.idx = String(i);
        if (tone) {
          b.dataset.tone = tone;
          const tag = el("span", "tone-tag", toneLabel(tone));
          b.appendChild(tag);
        }
        b.appendChild(el("span", "choice-key", String(i + 1)));
        b.appendChild(el("span", "choice-text", label));
        actions.appendChild(b);
      });
      const keys=beat.choices.map((_,i)=>i+1).join(" / ");
      hintText = keys + " · choose · Esc close";
    } else {
      const done = el("button", "story-btn primary", beat.id === "leader-act5-accession"
        ? "Judge " + bookieName() : "Back to the street");
      done.type = "button";
      done.dataset.story = "close";
      actions.appendChild(done);
      hintText = "Space / Esc · close";
    }

    card.appendChild(actions);
    /* Footer row keeps hint + Skip pinned inside the card border with breathing room. */
    const foot = el("div", "story-foot");
    const decision = crownDecision(beat);
    if (decision) hintText = atEnd && !revealing ? "Choose your answer" : "Esc · skip to choices";
    foot.appendChild(el("p", "story-hint", hintText));
    const skip = el("button", "story-skip", decision ? "Skip to choices" : "Skip");
    skip.type = "button";
    skip.dataset.story = "close";
    if (!decision || revealing || !atEnd) foot.appendChild(skip);
    card.appendChild(foot);
    stage.appendChild(card);
    root.appendChild(stage);
    // The choice list takes height from the transcript. Keep the newest
    // speaker in view when it appears, including instant/reduced-motion text.
    lines.scrollTop=lines.scrollHeight;

    if (revealing && currentLineEl) {
      startLineReveal(currentLineEl, currentLineText, bust, beat.character);
    } else {
      session.revealDone = true;
      bust.classList.remove("is-talking");
    }
  }

  function materializeBeat(beat) {
    if (!beat) return null;
    let lines = beat.lines || [];
    const w = beat.when || {};
    /* Later prisoners who already saw the scar still fight full Phase 1 → reveal → Phase 2.
       Add one chilling echo naming the previous salute — never a skip. */
    const chair=window.GS_DISTRICT?.chair(state);
    const successor = chair && beat.id.startsWith("leader-act5-");
    const broker = state.bookieIdentity==="cassius" && (beat.character==="bookie" || beat.id.startsWith("leader-act5-"));
    const rufus = state.yardIdentity==="rufus" && beat.character==="yard";
    if (successor && beat.id==="leader-act5-reveal") {
      lines=[
        "The bar empties. The glove drops into the sand.",
        "A strip of cloth circles the wrist. You know the stitches. Every prisoner in the Barracks learns that knot.",
        "Beneath the mask is "+chair+". The name on the last page of the Brotherhood journal.",
        "“I took this seat from the last champion. I kept it because I knew what the next one would have to do.”",
        "The old salute. This time the whole yard answers."
      ];
    } else if (beat.id === "leader-act5-reveal" && state.hasSeenVarroReveal) {
      const prev = lastFallenPrisoner() || lastFallen();
      const echo = prev && prev.reachedVarroPhase2
        ? "He looks past you for a breath — at a ghost only he can see. “" +
          (prev.name || "The last one") + " saluted too. Then the sand took them.”"
        : "Something in his eyes already knows your chain number. He still makes you empty the bar.";
      lines = lines.slice(0, 3).concat([echo], lines.slice(3));
    }
    if (successor && beat.id==="leader-act5-accession") {
      lines=[chair+" kneels. The strip of cloth is in your hand now.",...lines.slice(1)];
    }
    if (beat.id === "rival-aurelius-act4-spare" && state.flags["highbox-mercy"]) {
      lines = [lines[0], "First the Chair raised a glove to spare you. Now you’ve spared the favorite. He can’t bear the comparison.", ...lines.slice(2)];
    }
    if (beat.id === "bookie-act5-judgment" && !state.flags["highbox-mercy"] && !state.flags["fix-refused"]) {
      lines = [lines[0], lines[1], "“My King,” he tries. “I kept the books. You took the Chair. That’s partnership.”", ...lines.slice(3)];
    }
    if (beat.id==="bookie-act5-judgment" && state.flags["fix-refused"]) {
      lines=[lines[0],lines[1],"“I paid for your victory. Every coin. Doesn’t that make us partners?”",...lines.slice(3)];
    }
    if (rufus && beat.id==="yard-act5-promote") {
      lines=["Rufus has his father’s old spear across his knees.",
        "“The last Crown gave my father a post at the door. He could hear everything from there.”",
        "“If I take the watch, I want the key to the cells as well.”"];
    }
    if (beat.id==="smith-act5-heartbreak" && state.rivalPerks?.throneCompanion) {
      lines=lines.concat(state.romancePartnerId==="sabina"
        ? ["Sabina takes her hand out of yours. “I loved the one who tore up my debt. Whose names did you just sign in my place?”",
           "She takes the blank order book. “I’ll be at the gate when the twenty arrive. You can tell each one yourself.”"]
        : ["Sabina puts her torn deed beside the order. “I was one name on a page like this.”",
           "“Keep the chair. I’ll take the first watch at the cells.”"]);
    }
    if (beat.id==="bookie-act4-betrayal" && state.flags["fix-refused"]) {
      lines=["The bookie draws a thick line through your name. The chalk snaps.",
        "“You took the win. I took the loss. Guess who bought my debt.”",
        "A seal of red wax sits on the counter. The High Box has your next fight."];
    }
    // Let the six regulars notice the current seat without displacing quests.
    if (window.GS_DISTRICT && Brotherhood().TOWN_IDS.includes(beat.character) && !beat.rival && !beat.id.includes("act5")) {
      const D=window.GS_DISTRICT;
      const notes=D.occupants(state).map(c=>D.rumor(beat.character,c)).filter(Boolean);
      const clock=D.localWords(beat.character,worldAct(),arenaAct());
      if(clock)notes.unshift(clock);
      if(notes.length)lines=[notes[(state.prisonerWins|0)%notes.length],...lines];
    }
    const adapt=line=>{
      if (successor) line=line.replace(/VARRO — THE FIRST LEGEND/g,()=>chair.toUpperCase()+" — THE LAST CROWN")
        .replaceAll("VAR-RO",()=>chair.toUpperCase()).replace(/\bVarro\b/g,()=>chair);
      if (broker) line=line.replace(/\bFelix\b/g,"Cassius");
      if (rufus) line=line.replace(/\bBran\b/g,"Rufus");
      return line;
    };
    return Object.assign({}, beat, {
      lines: fillLines(lines).map(adapt),
      echo: !!w.afterEcho,
      reactive: !!(w.lastBout || w.lastBet || w.gearUpgraded),
      choices: (beat.choices || []).map((c) => Object.assign({}, c, {
        text: adapt(fillRaw(c.text)),
        reply: c.reply ? fillLines(c.reply).map(adapt) : c.reply,
      })),
    });
  }

  function openTalk(characterId, run) {
    const beat = pickBeat(characterId, run);
    if (!beat) return false;
    stopReveal();
    session.beat = materializeBeat(beat);
    session.lineIndex = 0;
    session.choiceMade = false;
    session.showingReply = false;
    session.revealDone = false;
    consumeBeat(beat);
    save(state);
    paintDialogue();
    return true;
  }

  /** Debug / verify: open a specific beat by id (dismisses High Box flash). */
  function forceBeat(beatId) {
    const beat = allBeats().find((b) => b.id === beatId);
    if (!beat) return false;
    if (beat.rival) ensureRival(beat.rival);
    stopReveal();
    session.beat = materializeBeat(beat);
    session.lineIndex = 0;
    session.choiceMade = false;
    session.showingReply = false;
    session.revealDone = false;
    paintDialogue();
    return true;
  }

  function rivalFightId(rivalId) {
    const R = (Data().RIVALS || {})[rivalId];
    return (R && R.fightId) || rivalId;
  }

  function rivalIdFromFight(fightId) {
    if (!fightId) return null;
    const roster = Data().RIVALS || {};
    if (roster[fightId]) return fightId;
    for (const id of Object.keys(roster)) {
      if (roster[id].fightId === fightId || roster[id].kind === fightId) return id;
    }
    /* Seat successors / procedural champions. */
    const S = Seats();
    if (S) {
      if (S.HANDCRAFTED && S.HANDCRAFTED[fightId]) return fightId;
      if (S.ORIGINALS && S.ORIGINALS[fightId]) return fightId;
      if (state.champions && state.champions[fightId]) return fightId;
    }
    return null;
  }

  function pickRivalBeatFor(rivalId, act) {
    const wantAct = act || actNumber();
    const c = ctx(activeRun());
    /* Dead Drusus never gets living Act III–V dialogue. */
    if (rivalFallen(rivalId) && rivalId === "drusus") {
      const ghost = (Data().RIVAL_BEATS || []).find((b) => b.id === "rival-drusus-ghost" && matches(b, rivalId, c));
      if (ghost && (!ghost.act || String(ghost.act) === String(wantAct) || wantAct === "III" || wantAct === "IV" || wantAct === "V")) {
        return ghost;
      }
      return null;
    }
    let best = null;
    let bestPri = -1;
    (Data().RIVAL_BEATS || []).forEach((beat) => {
      if (beat.rival !== rivalId && beat.character !== rivalId) return;
      if (beat.act && String(beat.act) !== String(wantAct)) return;
      if (!matches(beat, rivalId, c)) return;
      const pri = beat.priority | 0;
      if (pri > bestPri) {
        best = beat;
        bestPri = pri;
      }
    });
    return best;
  }

  function triggerRivalBeat(rivalId, act) {
    if (!rivalId) return false;
    ensureRival(rivalId);
    const beat = pickRivalBeatFor(rivalId, act) ||
      (Data().RIVAL_BEATS || []).find((b) => (b.rival === rivalId || b.character === rivalId) &&
        (!act || String(b.act) === String(act)));
    if (!beat) return false;
    /* Debug / verify: temporarily clear once-gate so the beat can replay. */
    if (state.seenIds[beat.id]) delete state.seenIds[beat.id];
    stopReveal();
    session.beat = materializeBeat(beat);
    session.lineIndex = 0;
    session.choiceMade = false;
    session.showingReply = false;
    session.revealDone = false;
    paintDialogue();
    return true;
  }

  function listRivals() {
    const roster = Data().RIVALS || {};
    return Object.keys(roster).map((id) => {
      const meta = roster[id];
      const slot = ensureRival(id);
      return {
        id: id,
        name: meta.name,
        title: meta.title,
        act: slot.act || "",
        currentAct: actNumber(),
        met: !!slot.met,
        beaten: slot.beaten | 0,
        spared: slot.spared | 0,
        romance: meta.romance ? romanceLabel(slot.romance) : null,
        romanceRank: meta.romance ? (slot.romance | 0) : null,
        mercyGrudge: !!slot.mercyGrudge,
        notes: !!slot.notes || !!state.flags["quintus-notes"],
        recovering: !!slot.recovering && !slot.fallen,
        fallen: !!slot.fallen,
        fate: slot.fate || "",
        perk: slot.perk || "",
        ending: slot.ending || "",
        fightId: meta.fightId || id,
        specialMove: meta.specialMove || null,
      };
    });
  }

  function queueRivalBeat(beatId) {
    if (!beatId) return false;
    state.pendingRivalBeat = beatId;
    save(state);
    return true;
  }

  function tryPendingRivalBeat() {
    if (!state.pendingRivalBeat || isOpen()) return null;
    const id = state.pendingRivalBeat;
    state.pendingRivalBeat = null;
    save(state);
    if (forceBeat(id)) return id;
    return null;
  }

  const ACT4_FATE_RIVALS = ["sabina", "titus", "decimus", "quintus", "aurelius"];
  const ORIGINAL_IDS = ["sabina", "titus", "decimus", "quintus", "drusus", "aurelius"];

  function bloodGamesActive() {
    return !!(state.bloodGames && state.bloodGames.announced) || !!state.flags["blood-games-announced"];
  }

  function isOriginalChampion(id) {
    return ORIGINAL_IDS.indexOf(id) >= 0;
  }

  function outcomeStatus(rivalId) {
    const o = state.rivalOutcomes && state.rivalOutcomes[rivalId];
    return (o && o.status) || "unresolved";
  }

  /**
   * Permanent Spare/Kill only during Blood Games + arena Act IV vs unresolved originals.
   * Act I prisoners never execute protected champions just because world Act IV is unlocked.
   */
  function needsAct4FateChoice(rivalId) {
    if (!rivalId || ACT4_FATE_RIVALS.indexOf(rivalId) < 0) return false;
    if (arenaAct() !== "IV") return false;
    if (!bloodGamesActive()) return false;
    if (outcomeStatus(rivalId) !== "unresolved") return false;
    const slot = ensureRival(rivalId);
    if (!slot || slot.fallen || slot.fate) return false;
    return (slot.beaten | 0) > 0 || (slot.spared | 0) > 0 || rivalId === "aurelius";
  }

  /** Successor / procedural permanent decisions (Blood Games or late campaign). */
  function needsSuccessorFateChoice(champId) {
    if (!champId || isOriginalChampion(champId)) return false;
    if (arenaAct() !== "IV" && arenaAct() !== "V") return false;
    if (!bloodGamesActive()) return false;
    const S = Seats();
    const meta = S && S.championMeta(champId, state.champions);
    if (!meta || meta.alive === false || meta.retired) return false;
    return true;
  }

  function rivalVictoryLine(rivalId) {
    const table = (Data().RIVAL_VICTORY_LINES) || {};
    const row = table[rivalId];
    const S = Seats();
    const champ = S && S.championMeta(rivalId, state.champions);
    const killer = rivalKillerTaunt(rivalId);
    if (!row && !killer && !(champ && champ.lines)) return null;
    const entrance = champ && champ.lines && champ.lines.victory;
    return {
      id: rivalId,
      name: (champ && champ.name) || (rivalWho(rivalId) || {}).name || rivalId,
      kicker: (row && row.kicker) || (champ && champ.epithet) || "Rival",
      line: (killer && killer.line) || (row && row.line) || entrance || "",
      sub: (killer
        ? ("They ended Prisoner #" + Math.max(1, (state.prisonerNumber | 0) - 1) + ".")
        : ((row && row.sub) || "")),
      killerTaunt: !!killer,
    };
  }

  function rivalFateCopy(rivalId, blood) {
    const table = (Data().RIVAL_FATE_COPY) || {};
    const row = table[rivalId];
    if (!row) {
      /* Procedural / unnamed seat challenger — sharper than a blank toast. */
      const S = Seats();
      const champ = S && S.championMeta(rivalId, state.champions);
      const name = (champ && champ.name) || "The challenger";
      const seat = (champ && champ.seatId && S.SEATS[champ.seatId] && S.SEATS[champ.seatId].title) || "the seat";
      return blood
        ? {
            btn: "Kill · Take the purse",
            choiceBlurb: "fat purse; a fresh name inherits " + seat,
            banner: name + " falls. " + seat + " does not stay empty.",
            toastTitle: name + " · Fallen",
            toast: "Rome pays for blood. Another fighter is already warming up.",
            ledger: "Fallen. Seat refilled. The district barely learns the name.",
            purse: 36,
            fans: 2,
            hint: "Kill pays now. Spare buys a quieter edge.",
          }
        : {
            btn: "Spare · Retire them",
            choiceBlurb: "small cheer debt; they leave drills behind",
            banner: name + " walks. " + seat + " still wants a body.",
            toastTitle: name + " · Retired",
            toast: "They leave a mark on the wall and a rumor in the alleys.",
            ledger: "Retired. Seat refilled. Someone still owes you a tip.",
            purse: 0,
            fans: 2,
            hint: "Spare keeps street credit. Kill keeps the stands loud.",
          };
    }
    return blood ? (row.kill || null) : (row.spare || null);
  }

  function setRivalPerk(key, flag) {
    state.rivalPerks = state.rivalPerks || emptyRivalPerks();
    if (key && state.rivalPerks[key] != null) state.rivalPerks[key] = true;
    if (flag) state.flags[flag] = true;
  }

  function grantPermanentRewards(rivalId, blood) {
    const B = Brotherhood();
    if (!B) return;
    state.brotherhood = state.brotherhood || B.emptyBrotherhood();
    const o = state.rivalOutcomes && state.rivalOutcomes[rivalId];
    if (o && o.rewardGranted) return; /* idempotent */
    if (blood) {
      if (rivalId === "sabina") {
        B.grantBlueprint(state.brotherhood, "masterwork-riposte", "Masterwork Riposte Blade");
        setRivalPerk("masterworkRiposte", "perk-masterworkRiposte");
        B.grantTrophy(state.brotherhood, "sabina-trophy", "Sabina's Needle");
        B.addChest(state.brotherhood, 55);
      } else if (rivalId === "titus") {
        B.grantBlueprint(state.brotherhood, "concealed-weapon", "Concealed Street Blade");
        setRivalPerk("concealedWeapon", "perk-concealedWeapon");
        B.addChest(state.brotherhood, 48);
      } else if (rivalId === "decimus") {
        B.grantBlueprint(state.brotherhood, "iron-wall-plate", "Iron Wall Plate");
        setRivalPerk("ironWallPlate", "perk-ironWallPlate");
        setRivalPerk("veteranKeepsake", "decimus-keepsake");
        B.addChest(state.brotherhood, 52);
      } else if (rivalId === "quintus") {
        B.grantTechnique(state.brotherhood, "advanced-feint", "Advanced Feint", "Geometry learned in blood.");
        setRivalPerk("advancedFeint", "perk-advancedFeint");
        B.addChest(state.brotherhood, 50);
      } else if (rivalId === "aurelius") {
        B.grantBlueprint(state.brotherhood, "imperial-plate", "Imperial Plate");
        setRivalPerk("imperialPlate", "perk-imperialPlate");
        setRivalPerk("gildedTrophy", "aurelius-gilded-trophy");
        B.grantTrophy(state.brotherhood, "aurelius-gilt", "Gilded Trophy");
        B.addChest(state.brotherhood, 95);
      } else if (rivalId === "drusus") {
        B.grantTechnique(
          state.brotherhood,
          "showboat-flourish",
          "Showboat Flourish",
          "He said he'd teach you."
        );
        setRivalPerk("showboatFlourish", "showboat-unlocked");
      }
    } else {
      if (rivalId === "sabina") {
        setRivalPerk("sabinaTraining", "perk-sabinaTraining");
        setRivalPerk("throneCompanion", "sabina-throne");
        setRivalPerk("debtTorn", "sabina-debt-torn");
        B.bumpTrust(state.brotherhoodTrust, "sabina", 2);
      } else if (rivalId === "titus") {
        setRivalPerk("titusIntel", "perk-titusIntel");
        setRivalPerk("streetCaptain", "titus-street-captain");
        B.bumpTrust(state.brotherhoodTrust, "titus", 2);
      } else if (rivalId === "decimus") {
        setRivalPerk("decimusKnowledge", "perk-decimusKnowledge");
        setRivalPerk("cornerRefused", "decimus-corner-refused");
        B.bumpTrust(state.brotherhoodTrust, "decimus", 1);
        B.bumpTrust(state.brotherhoodTrust, "yard", 1);
      } else if (rivalId === "quintus") {
        setRivalPerk("oddsHacker", "quintus-odds-hacker");
        setRivalPerk("arenaSaboteur", "quintus-arena-sabotage");
        B.bumpTrust(state.brotherhoodTrust, "quintus", 2);
      } else if (rivalId === "aurelius") {
        setRivalPerk("highBoxIntel", "perk-highBoxIntel");
        setRivalPerk("drugWreck", "aurelius-drug-wreck");
        B.bumpTrust(state.brotherhoodTrust, "aurelius", 1);
      }
    }
    if (state.rivalOutcomes && state.rivalOutcomes[rivalId]) {
      state.rivalOutcomes[rivalId].rewardGranted = true;
    }
  }

  /**
   * Handcrafted / procedural seat successors — both Spare and Kill pay in different coin.
   * Chest (Barracks), trophies/techniques (Armory), fans/purse (fate copy in game.js), town trust.
   * Spare can also light existing missionBonus perks that already affect play.
   */
  function grantSuccessorRewards(rivalId, blood, copy, champ) {
    const B = Brotherhood();
    if (!B) return;
    state.brotherhood = state.brotherhood || B.emptyBrotherhood();
    if (champ && champ.uniqueRewardGranted) return;
    const chest = blood
      ? Math.max(18, (copy && copy.purse) | 0 || 28)
      : Math.max(10, (copy && copy.chest) | 0 || 14);
    B.addChest(state.brotherhood, chest);
    if (blood) {
      B.grantTrophy(state.brotherhood, rivalId + "-trophy",
        (champ && champ.name ? champ.name + "'s Mark" : "Seat Trophy"));
      if (rivalId === "valeria") {
        B.grantBlueprint(state.brotherhood, "valeria-foil", "Widow's Practice Foil");
        B.bumpTrust(state.brotherhoodTrust, "smith", 1);
      } else if (rivalId === "musca") {
        B.grantBlueprint(state.brotherhood, "musca-knife", "Boot Knife");
        B.bumpTrust(state.brotherhoodTrust, "bookie", 1);
      } else if (rivalId === "marius") {
        B.grantBlueprint(state.brotherhood, "marius-rim", "Drill-Sergeant Rim");
        B.bumpTrust(state.brotherhoodTrust, "yard", 1);
      } else if (rivalId === "euclid") {
        B.grantBlueprint(state.brotherhood, "euclid-stylus", "Corrected Stylus");
        B.bumpTrust(state.brotherhoodTrust, "tavern", 1);
      } else if (rivalId === "cassian") {
        B.grantBlueprint(state.brotherhood, "cassian-leaf", "Leaf From a Script");
        B.bumpTrust(state.brotherhoodTrust, "market", 1);
      } else if (rivalId === "lucius") {
        B.grantBlueprint(state.brotherhood, "lucius-buckle", "Hound's Buckle");
        B.bumpTrust(state.brotherhoodTrust, "smith", 1);
      }
    } else if (rivalId === "valeria") {
      B.grantTechnique(state.brotherhood, "valeria-second-beat", "Widow's Second Beat",
        "She counts past the first opening. Clinic drills between climbs.");
      B.bumpTrust(state.brotherhoodTrust, "healer", 2);
      state.flags["valeria-clinic-drill"] = true;
    } else if (rivalId === "musca") {
      B.grantTechnique(state.brotherhood, "musca-alley", "Little Bastard Routes",
        "He still runs the grates. Tips arrive bruised and early.");
      B.bumpTrust(state.brotherhoodTrust, "tavern", 1);
      B.bumpTrust(state.brotherhoodTrust, "bookie", 1);
      setRivalPerk("streetCaptain", "musca-alley-runner");
      state.flags["musca-alley-runner"] = true;
    } else if (rivalId === "marius") {
      B.grantTechnique(state.brotherhood, "marius-plant", "Centurion Plant",
        "Drill pages on Bran's post. Forward on the fourth count.");
      B.bumpTrust(state.brotherhoodTrust, "yard", 2);
      state.flags["marius-drill-pages"] = true;
    } else if (rivalId === "euclid") {
      B.grantTechnique(state.brotherhood, "euclid-proof", "Impossible Proof",
        "Figures under Mara's cups. Gates remember the correction.");
      B.bumpTrust(state.brotherhoodTrust, "tavern", 2);
      setRivalPerk("oddsHacker", "euclid-odds-notes");
      setRivalPerk("arenaSaboteur", "euclid-arena-notes");
      state.flags["euclid-odds-notes"] = true;
    } else if (rivalId === "cassian") {
      B.grantTechnique(state.brotherhood, "cassian-cue", "Choir Cue",
        "His rented cheer section still answers when you salute.");
      B.bumpTrust(state.brotherhoodTrust, "bookie", 1);
      B.bumpTrust(state.brotherhoodTrust, "market", 1);
      state.flags["cassian-choir-debt"] = true;
    } else if (rivalId === "lucius") {
      B.grantTechnique(state.brotherhood, "lucius-read", "Hound's Read",
        "He studies wounds, not applause. Habits get rewritten.");
      B.bumpTrust(state.brotherhoodTrust, "smith", 1);
      state.flags["lucius-guard-notes"] = true;
    } else {
      B.grantTechnique(state.brotherhood, "seat-drill-" + rivalId, "Seat Drill",
        "A retired challenger left footwork chalk on the wall.");
    }
    if (champ) champ.uniqueRewardGranted = true;
  }

  function applyAct4Fate(rivalId, blood) {
    ensureCampaignDomains(state);
    const S = Seats();
    const B = Brotherhood();

    /* Successor / procedural path. */
    if (!isOriginalChampion(rivalId)) {
      const bag = { seats: state.seats, champions: state.champions, outcomes: state.rivalOutcomes };
      const res = S && S.replaceChampion(bag, rivalId, !!blood, state.prisonerNumber | 0, "campaign-" + (state.cycleCount | 0));
      if (res && res.ok) {
        state.seats = bag.seats;
        state.champions = bag.champions;
        state.rivalOutcomes = bag.outcomes;
        const champ = S.championMeta(rivalId, state.champions) || {};
        const name = champ.name || rivalId;
        const copy = rivalFateCopy(rivalId, blood) || {};
        const handcrafted = !!(S.HANDCRAFTED && S.HANDCRAFTED[rivalId]);
        state.flags[rivalId + "-act4-" + (blood ? "killed" : "spared")] = true;
        state.flags["outcome-" + rivalId + "-" + (blood ? "killed" : "spared")] = true;
        if (blood) {
          state.flags[rivalId + "-fallen"] = true;
          state.flags[rivalId + "-killed"] = true;
        } else {
          state.flags[rivalId + "-spared"] = true;
          state.flags["ally-" + rivalId] = true;
        }
        grantSuccessorRewards(rivalId, blood, copy, champ);
        showToast(
          copy.toastTitle || (blood ? ("Blood · " + name) : ("Spare · " + name)),
          copy.toast || (name + (blood ? " falls. A new name takes the seat." : " leaves. A new name takes the seat."))
        );
        if (handcrafted) {
          queueRivalBeat("rival-" + rivalId + "-act4-" + (blood ? "kill" : "spare"));
        }
        save(state);
        return { rivalId: rivalId, blood: !!blood, successor: true, next: res.successorId, copy: copy };
      }
      return null;
    }

    const slot = ensureRival(rivalId);
    if (!slot) return null;
    if (outcomeStatus(rivalId) !== "unresolved" || slot.fate) return null;

    const name = (rivalWho(rivalId) || {}).name || rivalId;
    const copy = rivalFateCopy(rivalId, blood) || {};

    /* Atomic campaign resolve: outcome + seat + successor + rewards. */
    const bag = { seats: state.seats, champions: state.champions, outcomes: state.rivalOutcomes };
    const resolved = S && S.resolveOriginalOutcome(bag, rivalId, !!blood, state.prisonerNumber | 0);
    if (resolved && resolved.ok) {
      state.seats = bag.seats;
      state.champions = bag.champions;
      state.rivalOutcomes = bag.outcomes;
    }

    slot.fate = blood ? "kill" : "spare";
    state.flags[rivalId + "-act4-" + (blood ? "killed" : "spared")] = true;
    state.flags["outcome-" + rivalId + "-" + (blood ? "killed" : "spared")] = true;
    state.callbacks = state.callbacks || {};

    if (blood) {
      slot.fallen = true;
      slot.recovering = false;
      slot.ending = "fallen";
      state.flags[rivalId + "-fallen"] = true;
      state.flags[rivalId + "-killed"] = true;
      state.callbacks[rivalId + "-fallen"] = true;
      if (Data().CLUES[rivalId + "-fallen"]) state.clues[rivalId + "-fallen"] = true;

      if (rivalId === "sabina") {
        state.flags["sabina-debt-auctioned"] = true;
        state.callbacks["sabina-empty-cup"] = true;
        if (Data().CLUES["sabina-debt-auction"]) state.clues["sabina-debt-auction"] = true;
      } else if (rivalId === "titus") {
        state.flags["titus-empty-grate"] = true;
      } else if (rivalId === "decimus") {
        slot.perk = "veteran-keepsake";
        setRivalPerk("veteranKeepsake", "decimus-keepsake");
        if (Data().CLUES["decimus-keepsake"]) state.clues["decimus-keepsake"] = true;
      } else if (rivalId === "quintus") {
        slot.notes = true;
        state.flags["quintus-notes"] = true;
        state.flags["quintus-surface-notes"] = true;
      } else if (rivalId === "aurelius") {
        slot.perk = "gilded-trophy";
        setRivalPerk("gildedTrophy", "aurelius-gilded-trophy");
        state.flags["leader-polite-dropped"] = true;
        if (Data().CLUES["aurelius-gilded-trophy"]) state.clues["aurelius-gilded-trophy"] = true;
      }
      grantPermanentRewards(rivalId, true);
      showToast(copy.toastTitle || ("Blood · " + name), copy.toast || (name + " falls. The seat opens."));
      queueRivalBeat("rival-" + rivalId + "-act4-kill");
    } else {
      slot.spared = (slot.spared | 0) + 1;
      slot.recovering = false;
      slot.ending = "spared";
      state.flags[rivalId + "-spared"] = true;
      state.flags["ally-" + rivalId] = true;
      state.flags["rival-clinic-recovery"] = true;
      state.callbacks["rival-clinic-recovery"] = true;

      if (rivalId === "sabina") {
        /* Personal romance with CURRENT prisoner — not transferable. */
        slot.romance = Math.max(slot.romance | 0, 3);
        slot.perk = "throne-companion";
        state.romancePartnerId = "sabina";
        state.romancePrisonerId = (state.prisoner && state.prisoner.id) || ("p-" + (state.prisonerNumber | 0));
        if (state.prisoner) state.prisoner.romancePartner = "sabina";
        state.flags["sabina-ending-romance"] = true;
        if (Data().CLUES["sabina-debt-torn"]) state.clues["sabina-debt-torn"] = true;
        B && B.bumpPersonal(state.personalBonds, "sabina", 3);
      } else if (rivalId === "titus") {
        slot.perk = "street-captain";
        state.flags["titus-loyal"] = true;
      } else if (rivalId === "decimus") {
        slot.perk = "corner-refused";
        state.flags["decimus-bitter"] = true;
      } else if (rivalId === "quintus") {
        slot.notes = true;
        slot.perk = "odds-hacker";
        state.flags["quintus-notes"] = true;
        state.flags["quintus-lives-at-mara"] = true;
        if (Data().CLUES["quintus-odds-edge"]) state.clues["quintus-odds-edge"] = true;
      } else if (rivalId === "aurelius") {
        slot.perk = "drug-wreck";
        slot.mercyGrudge = false;
        state.flags["aurelius-spared"] = true;
        if (Data().CLUES["aurelius-drug-wreck"]) state.clues["aurelius-drug-wreck"] = true;
      }
      grantPermanentRewards(rivalId, false);
      showToast(copy.toastTitle || ("Spare · " + name), copy.toast || (name + " lives. A successor takes the seat."));
      queueRivalBeat("rival-" + rivalId + "-act4-spare");
    }
    save(state);
    return { rivalId: rivalId, blood: !!blood, copy: copy, permanent: true };
  }

  function resolveDrususDeath() {
    ensureCampaignDomains(state);
    if (outcomeStatus("drusus") !== "unresolved") return false;
    const S = Seats();
    const B = Brotherhood();
    const slot = ensureRival("drusus");
    slot.fallen = true;
    slot.recovering = false;
    slot.ending = "fallen";
    slot.fate = "kill";
    state.flags["drusus-fallen"] = true;
    state.flags["drusus-killed"] = true;
    state.flags["drusus-campaign-dead"] = true;
    state.flags["crowd-betrayed"] = true;
    /* Cold Stands: set once; remaining ticks persist across deaths. */
    if ((state.coldStandsTotal | 0) <= 0 && (state.crowdColdBouts | 0) <= 0) {
      state.crowdColdBouts = 2;
      state.coldStandsTotal = 2;
    }
    state.callbacks = state.callbacks || {};
    state.callbacks["drusus-fallen"] = true;
    state.callbacks["crowd-betrayed"] = true;

    const bag = { seats: state.seats, champions: state.champions, outcomes: state.rivalOutcomes };
    if (S) S.resolveOriginalOutcome(bag, "drusus", true, state.prisonerNumber | 0);
    state.seats = bag.seats;
    state.champions = bag.champions;
    state.rivalOutcomes = bag.outcomes;

    grantPermanentRewards("drusus", true);
    /* Transition toward Blood Games — Drusus is the first proof the rules are changing. */
    if (!bloodGamesActive() && (arenaAct() === "III" || arenaAct() === "IV" || worldAct() === "III")) {
      state.worldAct = state.worldAct === "I" || state.worldAct === "II" ? "III" : state.worldAct;
      state.flags["world-act3"] = true;
    }
    showToast("Crowd Betrayed", "Cold Stands. Their golden boy is dead. Cassian will wear the gilt.");
    queueRivalBeat("rival-drusus-killed");
    B && B.addJournalEntry(state.brotherhood, {
      prisoner: state.prisonerNumber | 0,
      name: (state.prisoner && state.prisoner.name) || state.fighterName || "",
      text: "Drusus died on the sand. He said he'd teach the flourish. The stands went cold.",
    });
    save(state);
    return true;
  }

  function noteRivalBout(bout) {
    ensureCampaignDomains(state);
    const fightId = bout && (bout.fightId || bout.id || bout.opponentId);
    const rivalId = rivalIdFromFight(fightId) || rivalIdFromFight(bout && bout.storyRival) ||
      rivalIdFromFight(bout && bout.opponent);
    if (!rivalId) return null;

    /* Ensure rival slot exists for originals and handcrafted successors. */
    const Smeta = Seats();
    const handcrafted = !!(Smeta && Smeta.HANDCRAFTED && Smeta.HANDCRAFTED[rivalId]);
    if (isOriginalChampion(rivalId) || handcrafted || (Data().RIVALS || {})[rivalId]) {
      const slot = ensureRival(rivalId);
      slot.met = true;
      slot.lastFightRun = Math.max(1, state.runNumber | 0);
      state.flags["rival-" + rivalId + "-met"] = true;
    }
    if (Data().CLUES["rival-cast"]) state.clues["rival-cast"] = true;

    if (bout && bout.won) {
      if (isOriginalChampion(rivalId) || handcrafted) {
        const slot = ensureRival(rivalId);
        slot.beaten = (slot.beaten | 0) + 1;
        state.flags[rivalId + "-beaten"] = true;
      }

      /* Drusus mandatory death — ONE-TIME CAMPAIGN EVENT. */
      if (rivalId === "drusus" && bout.blood === true) {
        if (outcomeStatus("drusus") === "unresolved") {
          resolveDrususDeath();
        }
        /* Already dead this campaign — should not re-fight as Drusus. */
      } else if (isOriginalChampion(rivalId) && outcomeStatus(rivalId) !== "unresolved") {
        /* Already permanently resolved — protected rematch shouldn't happen. */
      } else if (bout._fateResolved && ACT4_FATE_RIVALS.indexOf(rivalId) >= 0) {
        applyAct4Fate(rivalId, !!bout.blood);
      } else if (bout._fateResolved && needsSuccessorFateChoice(rivalId)) {
        applyAct4Fate(rivalId, !!bout.blood);
      } else {
        /* Protected bout / mercy ladder: clinic recovery. Champion lives. */
        if (isOriginalChampion(rivalId)) {
          const slot = ensureRival(rivalId);
          slot.recovering = true;
          state.flags["rival-clinic-recovery"] = true;
          state.callbacks = state.callbacks || {};
          state.callbacks["rival-clinic-recovery"] = true;
          if (bout.blood === false) {
            slot.spared = (slot.spared | 0) + 1;
            state.flags[rivalId + "-spared"] = true;
            showToast("Clinic", nameOrRival(rivalId) + " walks to Livia's on your tab. He's worth more breathing.");
          } else if (!slot.fallen) {
            showToast("Protected", nameOrRival(rivalId) + " gets the physicians. You're barely worth the bandages.");
          }
          if (rivalId === "quintus") {
            slot.notes = true;
            state.flags["quintus-notes"] = true;
          }
        } else {
          showToast("Protected", "Rome patches its investments. The seat holds.");
        }
        if (!state.pendingRivalBeat && (isOriginalChampion(rivalId) || handcrafted)) {
          const beat = pickRivalBeatFor(rivalId, actNumber());
          if (beat) queueRivalBeat(beat.id);
        }
      }
    }
    save(state);
    return rivalId;
  }

  function nameOrRival(rivalId) {
    const S = Seats();
    const champ = S && S.championMeta(rivalId, state.champions);
    if (champ && champ.name) return champ.name;
    return (rivalWho(rivalId) || {}).name || rivalId;
  }

  /**
   * True if this champion id must not appear as an active opponent.
   * Originals: campaign outcome killed/spared.
   * Successors: alive===false or retired.
   */
  function rivalFallen(id) {
    if (!id) return false;
    if (isOriginalChampion(id)) {
      const status = outcomeStatus(id);
      if (status === "killed" || status === "spared") return true;
      const slot = state.rivals && state.rivals[id];
      return !!(slot && slot.fallen) || !!state.flags[id + "-fallen"] || !!state.flags[id + "-killed"];
    }
    const S = Seats();
    const meta = S && S.championMeta(id, state.champions);
    if (meta && (meta.alive === false || meta.retired)) return true;
    return false;
  }

  /** Current occupant fight id for a seat / original ladder slot. */
  function seatOccupantId(seatOrOriginal) {
    const S = Seats();
    if (!S) return seatOrOriginal;
    const seatId = S.SEATS[seatOrOriginal] ? seatOrOriginal : S.seatByOriginal(seatOrOriginal)?.id;
    return seatId ? S.resolveOccupant(state.seats, seatId) || seatOrOriginal : seatOrOriginal;
  }

  function fightCardForSeat(originalId) {
    const S = Seats();
    if (!S) return null;
    const occ = seatOccupantId(originalId);
    const meta = S.championMeta(occ, state.champions);
    const seat = S.seatByOriginal(originalId) || S.seatByChampionId(occ);
    return S.fightCardForChampion(meta, seat && seat.id);
  }

  function crowdCold() {
    return (state.crowdColdBouts | 0) > 0 || !!state.flags["crowd-betrayed"];
  }

  function crowdBetrayalMul() {
    if ((state.crowdColdBouts | 0) > 0) return 0.42;
    return 1;
  }

  function tickCrowdCold(bout) {
    if ((state.crowdColdBouts | 0) <= 0) return;
    const isDrususKill = bout && bout.won && bout.blood &&
      (bout.storyRival === "drusus" || rivalIdFromFight(bout.fightId || bout.id) === "drusus");
    if (isDrususKill) return;
    if (!(bout && bout.won)) return;
    state.crowdColdBouts = Math.max(0, (state.crowdColdBouts | 0) - 1);
    if (state.crowdColdBouts === 0) {
      state.flags["crowd-betrayed"] = false;
      showToast("Stands", "The stands thaw a degree. Memory stays colder.");
    }
    save(state);
  }

  function spawnRivalFight(rivalId) {
    const S = Seats();
    const known = !!(Data().RIVALS || {})[rivalId] ||
      !!(S && S.HANDCRAFTED && S.HANDCRAFTED[rivalId]) ||
      !!(S && S.ORIGINALS && S.ORIGINALS[rivalId]) ||
      !!(state.champions && state.champions[rivalId]);
    if (!rivalId || !known) return false;
    const fightId = rivalFightId(rivalId);
    const ticket=activeRun()?.felixPlay;
    if(ticket?.fightId && ticket.fightId!==fightId) {
      showToast("Open ticket","Cancel your ticket at the Bookie before switching bouts.");
      return false;
    }
    ensureRival(rivalId);
    state.pendingRivalFight = fightId;
    save(state);
    const run = activeRun();
    if (run) {
      run.currentId = fightId;
      if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    }
    if (typeof window.__GS_SPAWN_RIVAL_FIGHT === "function") {
      try {
        window.__GS_SPAWN_RIVAL_FIGHT(fightId);
        return fightId;
      } catch (err) { /* fall through */ }
    }
    showToast("Debug · Rival", "Queued " + fightId + ". Open the Gate card or call __GS_SPAWN_RIVAL_FIGHT.");
    return fightId;
  }

  function streetEventList() {
    return (Data().STREET_EVENTS || []).slice().sort((a, b) => {
      const ao = (a.order | 0) + (String(a.act || "").charCodeAt(0) | 0) * 1000;
      const bo = (b.order | 0) + (String(b.act || "").charCodeAt(0) | 0) * 1000;
      return ao - bo;
    });
  }

  function streetActMatches(ev) {
    if (!ev || !ev.act) return false;
    return String(ev.act) === String(actNumber());
  }

  function streetEligible(ev) {
    if (!ev || !ev.id) return false;
    if (ev.once !== false && state.streetSeen && state.streetSeen[ev.id]) return false;
    if (!streetActMatches(ev)) return false;
    if (ev.requireFlag && !state.flags[ev.requireFlag]) return false;
    if (ev.forbidFlag && state.flags[ev.forbidFlag]) return false;
    return true;
  }

  function pickStreetEvent() {
    const pool = streetEventList().filter(streetEligible);
    if (!pool.length) return null;
    pool.sort((a, b) => (a.order | 0) - (b.order | 0));
    return pool[0];
  }

  function consumeStreetEvent(ev, choiceText) {
    if (!ev || !ev.id) return;
    state.streetSeen = state.streetSeen || {};
    state.streetSeen[ev.id] = true;
    state.seenIds[ev.id] = true;
    state.flags["street-" + ev.id] = true;
    state.streetLog = state.streetLog || [];
    state.streetLog.push({
      id: ev.id,
      title: ev.title || ev.id,
      act: ev.act || actNumber(),
      choice: String(choiceText || "").slice(0, 120),
      at: Math.max(1, state.runNumber | 0),
    });
    if (state.streetLog.length > 24) state.streetLog = state.streetLog.slice(-24);
  }

  function materializeStreetEvent(ev) {
    if (!ev) return null;
    return Object.assign({}, ev, {
      streetEvent: true,
      lines: fillLines(ev.lines),
      choices: (ev.choices || []).map((c) => Object.assign({}, c, {
        text: fillRaw(c.text),
        reply: c.reply ? fillLines(c.reply) : c.reply,
      })),
    });
  }

  function openStreetEvent(ev) {
    if (!ev) return false;
    if (!characterWho(ev.character)) return false;
    stopReveal();
    session.beat = materializeStreetEvent(ev);
    session.lineIndex = 0;
    session.choiceMade = false;
    session.showingReply = false;
    session.streetChoiceLogged = false;
    session.revealDone = false;
    /* Mark seen on open so Skip still counts as lived-through once. */
    if (!(state.streetSeen && state.streetSeen[ev.id])) {
      consumeStreetEvent(ev, "");
      save(state);
    }
    paintDialogue();
    return true;
  }

  /** Queue a street-event check for the next hub paint (mercy return, debug). */
  function armStreetCheck() {
    state.pendingStreetCheck = true;
    save(state);
    return true;
  }

  /** After a bout return: at most one eligible street event for the current act. */
  function tryStreetEvent(opts) {
    opts = opts || {};
    if (!opts.force) {
      if (!state.pendingStreetCheck) return null;
      state.pendingStreetCheck = false;
      save(state);
    } else {
      state.pendingStreetCheck = false;
    }
    if (isOpen() && !opts.force) return null;
    const ev = opts.id
      ? streetEventList().find((e) => e.id === opts.id)
      : pickStreetEvent();
    if (!ev) return null;
    if (opts.force) {
      /* Debug force: allow replay without wiping cycle progress permanently — temp clear seen. */
      if (state.streetSeen) delete state.streetSeen[ev.id];
    }
    openStreetEvent(ev);
    return ev;
  }

  function triggerStreetEvent(id) {
    if (!id) return false;
    const ev = streetEventList().find((e) => e.id === id);
    if (!ev) return false;
    state.pendingStreetCheck = false;
    if (state.streetSeen) delete state.streetSeen[ev.id];
    return openStreetEvent(ev);
  }

  function listStreetEvents() {
    const act = actNumber();
    return streetEventList().map((ev) => ({
      id: ev.id,
      act: ev.act,
      title: ev.title || ev.id,
      character: ev.character,
      scene: ev.scene || "district",
      once: ev.once !== false,
      seen: !!(state.streetSeen && state.streetSeen[ev.id]),
      eligibleNow: streetEligible(ev),
      currentAct: act,
    }));
  }

  function advanceLine() {
    if (!session.beat || session.choiceMade) return;
    if (!session.revealDone) {
      finishReveal(true);
      return;
    }
    if (session.lineIndex < session.beat.lines.length - 1) {
      session.lineIndex += 1;
      session.revealDone = false;
      paintDialogue();
    }
  }

  function choose(idx) {
    if (!session.beat || session.choiceMade || session.showingReply) return;
    if (!session.revealDone) {
      finishReveal(true);
      return;
    }
    const choice = session.beat.choices[idx];
    if (!choice) return;
    if (choice.tone) bumpReputation(choice.tone, 1);
    applyEffects(choice.effects);
    if (session.beat.streetEvent && !session.streetChoiceLogged) {
      session.streetChoiceLogged = true;
      const log = state.streetLog || [];
      const last = log.length ? log[log.length - 1] : null;
      if (last && last.id === session.beat.id) {
        last.choice = String(choice.text || "").slice(0, 120);
      }
    }
    save(state);
    if (choice.followUp && (choice.followUp.lines || choice.followUp.choices)) {
      const fu = choice.followUp;
      const bridge = choice.reply && choice.reply.length ? fillLines(choice.reply) : [];
      const nextLines = bridge.concat(fillLines(fu.lines || []));
      session.showingReply = false;
      session.beat = Object.assign({}, session.beat, {
        lines: nextLines.length ? nextLines : fillLines(fu.lines || ["…"]),
        choices: (fu.choices || []).map((c) => Object.assign({}, c, {
          text: fillRaw(c.text),
          reply: c.reply ? fillLines(c.reply) : c.reply,
        })),
      });
      session.lineIndex = 0;
      session.choiceMade = false;
      session.revealDone = false;
      paintDialogue();
      return;
    }
    if (choice.reply && choice.reply.length) {
      session.showingReply = true;
      session.beat = Object.assign({}, session.beat, {
        lines: fillLines(choice.reply),
        choices: [],
      });
      session.lineIndex = 0;
      session.choiceMade = false;
      session.revealDone = false;
      paintDialogue();
      return;
    }
    session.choiceMade = true;
    session.revealDone = true;
    paintDialogue();
  }

  function closeStory() {
    stopReveal();
    dismissHighBoxFlash(true);
    const root = overlay();
    if (root) {
      root.hidden = true;
      root.removeAttribute("data-open");
      clearScene(root);
      root.replaceChildren();
    }
    session.beat = null;
    session.lineIndex = 0;
    session.choiceMade = false;
    session.showingReply = false;
    session.revealDone = true;
    if (typeof onCloseHook === "function") onCloseHook();
  }

  function isOpen() {
    const root = overlay();
    return !!(root && !root.hidden && session.beat);
  }

  function missionProgressLine(id) {
    const m = state.missions[id];
    const meta = Data().MISSIONS[id];
    if (!meta || !m) return "";
    const act3 = !!state.flags["act3"];
    const act4 = !!state.flags["act4"];
    const act5 = !!state.flags["act5"] || !!state.flags["act5-crowned"];
    if ((state.runNumber | 0) < 3 && !m.unlocked) return "Locked until Act II.";
    if (id === "smith") {
      const need = act3 || m.centerpiece || state.flags["mission-smith-act3"] ? 4 : 3;
      let line = "Kit " + m.returned.length + "/" + need + " returned · held " + m.held.length +
        (m.edge ? " · edge +" + m.edge : "");
      if (state.flags["ending-kaeso"]) line += " · heart crushed · twenty blades by morning";
      else if (state.flags["kaeso-finale-forged"] || m.finaleForged) line += " · finale steel forging";
      else if (m.centerpiece || state.flags["kaeso-hope-peak"]) line += " · bench cleared for hinges";
      else if (act3 && (m.returned.length | 0) >= 3) line += " · centerpiece hunt";
      return line;
    }
    if (id === "healer") {
      let line = "Donated " + m.donated + "d · spared " + m.spared +
        (m.healBoost ? " · heal +" + m.healBoost : "");
      if (state.flags["ending-livia"]) line += " · asked you to spare her patients";
      else if (act4) line += state.flags["livia-act4"] ? " · keeps fallout off patients" : " · already counting linen";
      else if (act3) line += state.flags["livia-too-real"] ? " · clear-eyed about the floor" : " · clinic slate open";
      return line;
    }
    if (id === "yard") {
      if (state.yardIdentity === "rufus" || state.flags["yard-rufus"]) {
        return "Rufus on post · Bran promoted to personal guard.";
      }
      if (m.awayLeft > 0) return "Away at the coast (" + m.awayLeft + " bout" + (m.awayLeft === 1 ? "" : "s") + " left).";
      if (state.flags["ending-bran"] || m.promoted) return "Promoted to personal guard. Steady pay. Kids eat.";
      if (act4 && state.flags["bran-act4"]) return "Back on shift. Warm check-in. Still happily non-political.";
      if (m.favorDone) return "Back from the coast. Kids got their chalk. Still happily bored.";
      if (m.returned && act3) {
        return state.flags["hold-chalk-stub"]
          ? "Tan, warm stories. Holding Colosseum chalk for the kids."
          : "Back from the coast. Favor open — no palace talk.";
      }
      if (m.returned) return "Back from the coast. Sunburned and grateful.";
      if (m.funded && m.leaveSigned) return "Leave funded & signed — talk to Bran.";
      if (m.funded) return "Funded. Need a clean win to loosen the captain.";
      return "Needs " + (Data().YARD_LEAVE_COST || 25) + "d training fee + a clean win.";
    }
    if (id === "market") {
      const need = act3 || state.flags["mission-market-act3"] ? 4 : 3;
      let line = "Relics " + m.returned.length + "/" + need + " returned · held " + m.held.length;
      if (state.flags["ending-nix"]) line += " · stool by the rail · cheering the Crown";
      else if (state.flags["nix-is-the-crowd"]) line += " · stool by the rail · best week he’s had";
      else if (state.flags["nix-blood-peace"]) line += " · loves the roar";
      else if (act3) line += " · deeper hunt";
      return line;
    }
    if (id === "tavern") {
      const c = currentMaraContract();
      let line = "Intel " + m.intel + " · VIP bottles " + m.vipHeld +
        " · " + (c ? ("Contract: " + c.label) : "Contracts complete");
      if (state.flags["ending-mara"]) {
        line += " · poured for the new Crown · same pour";
      } else if (state.flags["mara-act4"] || state.flags["first-legend-glove"] || state.clues["first-legend-glove"]) {
        line += " · Legend + glove puzzle written down";
      } else if (state.flags["glove-slip"] || m.palaceReady === false && state.missions.leader.gloveRumor) {
        line += " · glove rumor written down";
      } else if (state.flags["palace-bait-ready"] || m.palaceReady) {
        line += " · drunk official inbound";
      } else if (act4) {
        line += " · stitching "+bookieName()+" + glove + Legend";
      } else if (act3) {
        line += " · VIP bait for the palace";
      }
      return line;
    }
    if (id === "bookie") {
      const wealth = bookieWealthPool();
      let tier = Math.min(Math.max(0, wealth.length - 1), state.fanTier | 0);
      if (act5 || act4) tier = Math.min(wealth.length - 1, Math.max(tier, wealth.length - 1));
      else if (act3) tier = Math.min(wealth.length - 1, Math.max(tier, 3));
      const bName = (characterWho("bookie") || {}).name || "Felix";
      let line = bName + " · " + Data().FAN[state.fanTier] + " · " + (wealth[tier] || "");
      if (state.flags["felix-fate-pit"] || state.felixFate === "pit") {
        line += " · thrown to the pit · Cassius takes the stall";
      } else if (state.flags["felix-fate-leash"] || state.felixFate === "leash") {
        line += " · spared on a short leash";
      } else if (state.flags["felix-fate-zero"] || state.felixFate === "zero") {
        line += " · zeroed out · still hustling";
      } else if (state.flags["felix-betrayed"] || m.betrayed) {
        line += " · betrayed you · Crown trap set";
      } else if (state.flags["act4-fix-done"] || m.fixDone) {
        line += " · Fix paid · high-roller caps open";
      } else if (state.flags["felix-fix-accepted"] || m.fixAccepted) {
        line += " · The Fix accepted — lock the dive";
      } else if (state.flags["felix-payday-tease"] || m.paydayTease) {
        line += " · once-in-a-lifetime payday teased";
      } else if (act4) {
        line += " · palace schmoozer · Fix incoming";
      } else if (act3) {
        line += " · schmoozing palace officials";
      }
      return line;
    }
    if (id === "leader") {
      if (state.flags["crown-taken"] || state.crownComplete) {
        return "Yielded the Chair. Scar revealed. Real name: " + leaderDisplayName() + ". You enforce the cycle now.";
      }
      if (state.flags["crown-scar-revealed"] || m.scarRevealed) {
        return "Gilded glove off. Torn-shackle scar. " + leaderDisplayName() + " was the First Legend.";
      }
      if (m.mercyDone || state.flags["highbox-mercy"]) {
        return "Demanded mercy from the High Box during The Fix. " + leaderNickname() + " stays nameless — for now.";
      }
      if (m.gloveRumor && m.mirrorDone) {
        return "Mirrored salute + left-glove rumor. " + leaderNickname() + " stays nameless.";
      }
      if (m.mirrorDone) return "Mirrored your Q salute with a gilded left glove. Spoiler-free. Watching.";
      if (m.gloveRumor) return "Palace tongue: the left glove never comes off.";
      if (m.decreePosted) return "Sealed Gate Decree posted. " + leaderNickname() + " is watching.";
      if (m.acknowledged) return "Silent acknowledgment from the High Box.";
      return "Nicknames only — " + leaderNickname() + ", The Crown, The Chair.";
    }
    return meta.summary;
  }

  function paintLedger() {
    dismissHighBoxFlash(true);
    dismissToast();
    const root = overlay();
    if (!root) return;
    root.hidden = false;
    root.setAttribute("data-open", "ledger");
    root.replaceChildren();
    session.beat = { id: "__ledger__", character: "bookie", lines: [""], choices: [] };
    session.choiceMade = true;
    applyScene(root, "bookie", null);
    root.dataset.scene = "district";
    root.style.setProperty("--story-scene", 'url("' + sceneUrl("district") + '")');

    const scene = el("div", "story-scene");
    scene.setAttribute("aria-hidden", "true");
    root.appendChild(scene);

    const stage = el("div", "story-stage ledger-stage");
    const card = el("div", "story-card ledger-card");
    const links=el("nav","ledger-links");
    for(const [title,op] of [["Barracks","barracks"],["Six Seats","seats"],["Close ×","close"]]){
      const link=el("button","",title);
      link.type="button";link.dataset.story=op;links.appendChild(link);
    }
    card.appendChild(links);
    const addLink=btn=>links.insertBefore(btn,links.lastElementChild);
    card.appendChild(el("p", "story-kicker", "District Ledger · Act " + actNumber() + " · " + actTitle()));
    card.appendChild(el("h2", "story-name", "The street remembers"));
    card.appendChild(el("p", "story-role",
      "Prisoner #" + Math.max(1, state.prisonerNumber | 0) +
      " · Career run " + Math.max(1, state.runNumber || 1) +
      " · Deaths " + state.deaths +
      " · Hype peak " + state.hypePeak +
      (state.hasSeenVarroReveal ? " · Knows the scar" : "")));

    const cast = el("div", "ledger-cast");
    Object.keys(Data().CHARACTERS).forEach((id) => {
      const who = characterWho(id);
      const chip = el("div", "ledger-cast-chip accent-" + accentFor(id));
      chip.appendChild(makePortraitImg(id, "ledger-avatar"));
      chip.appendChild(el("span", null, who.name));
      cast.appendChild(chip);
    });
    const leadChip = el("div", "ledger-cast-chip accent-gilded");
    leadChip.appendChild(makePortraitImg("leader", "ledger-avatar"));
    leadChip.appendChild(el("span", null, leaderDisplayName()));
    cast.appendChild(leadChip);
    card.appendChild(cast);

    const fan = el("div", "ledger-block");
    fan.appendChild(el("h3", null, "Fan Club"));
    fan.appendChild(el("p", null, Data().FAN[state.fanTier] + (state.flags["fanclub-born"] ? "" : " · Not founded yet")));
    card.appendChild(fan);

    const bet = state.betting || { betsWon: 0, betsLost: 0, netProfit: 0, divesTaken: 0 };
    const books = el("div", "ledger-block");
    books.appendChild(el("h3", null, ((characterWho("bookie") || {}).name || "Felix") + "'s books"));
    books.appendChild(el("p", null,
      "Pit bets W " + (bet.betsWon | 0) + " / L " + (bet.betsLost | 0) +
      " · Net " + ((bet.netProfit | 0) >= 0 ? "+" : "") + (bet.netProfit | 0) + "d" +
      " · Dives " + (bet.divesTaken | 0)));
    card.appendChild(books);

    const missions = el("div", "ledger-block ledger-missions");
    missions.appendChild(el("h3", null, "Missions"));
    if ((state.runNumber | 0) < 3) {
      missions.appendChild(el("p", "dim", "Act II missions open once the district starts remembering you."));
    } else {
      if (state.flags["act5"] || state.flags["act5-crowned"] || state.crownComplete) {
        missions.appendChild(el("p", "ledger-chapter",
          "Chapter · Act V · " + (Data().ACT5_TITLE || "The Crown") +
          " — " + (state.crownComplete
            ? "Cycle complete. The Chair has a new face — yours."
            : state.flags["act5-crowned"]
              ? "You sit the Chair. Judge "+bookieName()+". Face the endings."
              : "Face-to-face with the High Box. The glove comes off.") +
          (state.cycleCount ? (" · Cycle " + (state.cycleCount+1)) : "")));
      } else if (state.flags["act4"]) {
        const cap = (Data().HOUSE_CAP_ACT4 | 0) || 250;
        missions.appendChild(el("p", "ledger-chapter",
          "Chapter · Act IV · " + (Data().ACT4_TITLE || "The Fix") +
          " — " + (houseCapLifted()
            ? ("High-roller limits open (house max " + cap + "d).")
            : bookieName()+"’s rigged dive can break the 60d house cap.") +
          " " + leaderNickname() + " is about to speak with a hand."));
      } else if (state.flags["act3"]) {
        missions.appendChild(el("p", "ledger-chapter",
          "Chapter · Act III · " + (Data().ACT3_TITLE || "Gilded") +
          " — " + leaderNickname() + " stays nameless. The rail is listening."));
      }
      const ul = el("ul", "ledger-list mission-list");
      Object.keys(Data().MISSIONS || {}).forEach((id) => {
        const meta = Data().MISSIONS[id];
        const li = el("li", "mission-row");
        const portraitId = id === "leader" ? "leader" : meta.character;
        li.appendChild(makePortraitImg(portraitId, "mission-avatar"));
        const body = el("div", "mission-body");
        const who = id === "leader"
          ? (state.flags["leader-named"] ? leaderDisplayName() : "Leader of Rome")
          : (characterWho(meta.character) || {}).name || meta.character;
        const title = (state.flags["act5"] || state.flags["act5-crowned"]) && meta.titleAct5
          ? meta.titleAct5
          : state.flags["act4"] && meta.titleAct4
            ? meta.titleAct4
            : (state.flags["act3"] && meta.titleAct3) ? meta.titleAct3 : meta.title;
        body.appendChild(el("b", null, title));
        body.appendChild(document.createTextNode(" · " + who));
        body.appendChild(el("p", "mission-progress", missionProgressLine(id)));
        li.appendChild(body);
        ul.appendChild(li);
      });
      missions.appendChild(ul);
    }
    card.appendChild(missions);

    const bonds = el("div", "ledger-block");
    bonds.appendChild(el("h3", null, "Bonds"));
    const list = el("ul", "ledger-list bond-list");
    Object.keys(Data().CHARACTERS).forEach((id) => {
      const who = characterWho(id);
      const ch = state.characters[id];
      const li = el("li", "bond-row");
      li.appendChild(makePortraitImg(id, "bond-avatar"));
      li.appendChild(el("span", null, who.name + " · " + who.role + " — " + Data().BOND[ch.bond]));
      list.appendChild(li);
    });
    bonds.appendChild(list);
    card.appendChild(bonds);

    const attitude = el("div", "ledger-block");
    attitude.appendChild(el("h3", null, "Your edge"));
    attitude.appendChild(el("p", null, ATTITUDE.map((k) => k + " " + (state.attitude[k] | 0)).join(" · ")));
    const standing=window.GS_DISTRICT?.personality(state);
    if(standing)attitude.appendChild(el("p","ledger-chapter",standing.label+" · "+standing.bonus));
    attitude.appendChild(el("p", "dim", "Voice · " + REPUTATION.map((k) => k + " " + ((state.reputation && state.reputation[k]) | 0)).join(" · ")));
    card.appendChild(attitude);

    const yardWall = el("div", "ledger-block ledger-fallen ledger-yard-wall");
    yardWall.appendChild(el("h3", null, "Fallen Wall · Yard"));
    yardWall.appendChild(el("p", "dim yard-wall-sub",
      "Prisoners the sand kept. New chain, same wall."));
    const archive = (state.fallenPrisoners && state.fallenPrisoners.length)
      ? state.fallenPrisoners
      : (state.fallenRunners || []);
    if (!archive.length) {
      yardWall.appendChild(el("p", "dim", "No names on the wall yet. Survive longer than the last kid."));
    } else {
      const ul = el("ul", "ledger-list fallen-list yard-wall-list");
      archive.slice().reverse().forEach((f) => {
        const li = el("li", "fallen-row yard-wall-row");
        const num = f.number || f.runNumber || "?";
        li.appendChild(el("b", null, "Prisoner #" + num + " · " + (f.name || "Unknown")));
        li.appendChild(document.createTextNode(
          " · Act " + (f.actReached || "?") +
          " · " + (f.wins | 0) + " win" + ((f.wins | 0) === 1 ? "" : "s") +
          " · K " + (f.rivalsKilled | 0) + " / S " + (f.rivalsSpared | 0) +
          (f.reachedVarroPhase2 ? " · Saw Varro" : "")));
        li.appendChild(el("p", "fallen-cause",
          "Ended by " + (f.killedBy || f.opponent || f.cause || "the sand")));
        if (f.epitaph) li.appendChild(el("p", "fallen-epitaph", "“" + f.epitaph + "”"));
        ul.appendChild(li);
      });
      yardWall.appendChild(ul);
    }
    card.appendChild(yardWall);

    const fallen = el("div", "ledger-block ledger-fallen");
    fallen.appendChild(el("h3", null, "Permanent Rival Outcomes"));
    ensureCampaignDomains(state);
    const outcomeIds = Object.keys(state.rivalOutcomes || {}).filter((id) => {
      const o = state.rivalOutcomes[id];
      return o && o.status && o.status !== "unresolved";
    });
    if (!outcomeIds.length) {
      fallen.appendChild(el("p", "dim",
        bloodGamesActive()
          ? "Blood Games are open. No permanent decisions yet."
          : "Champions are still protected investments. Blood Games not announced."));
    } else {
      const ul = el("ul", "ledger-list fallen-list");
      outcomeIds.forEach((id) => {
        const o = state.rivalOutcomes[id];
        const meta = (Data().RIVALS || {})[id];
        const li = el("li", "fallen-row");
        li.appendChild(el("b", null, (meta && meta.name) || id));
        li.appendChild(document.createTextNode(
          " · " + (o.status === "killed" ? "Killed" : "Spared") +
          " by Prisoner #" + (o.byPrisoner || "?") +
          (o.successorId ? (" · Seat → " + nameOrRival(seatOccupantId(id))) : "")));
        ul.appendChild(li);
      });
      fallen.appendChild(ul);
    }
    card.appendChild(fallen);

    /* Six Seats of Rome — permanent champion ledger. */
    const seatsBlock = el("div", "ledger-block ledger-seats");
    seatsBlock.appendChild(el("h3", null, "The Six Seats of Rome"));
    const S = Seats();
    if (S && state.seats) {
      const ul = el("ul", "ledger-list seat-list");
      S.SEAT_ORDER.forEach((seatId) => {
        const seatMeta = S.SEATS[seatId];
        const seatState = state.seats[seatId];
        const occ = seatState && seatState.occupantId;
        const champ = S.championMeta(occ, state.champions);
        const li = el("li", "seat-row");
        if (champ) li.appendChild(makePortraitImg(occ,"bh-face"));
        li.appendChild(el("b", null, seatMeta.title));
        const rec = (champ && champ.record) || { wins: 0, losses: 0 };
        const hist = (seatState && seatState.history) || [];
        li.appendChild(el("p", "dim",
          (champ && champ.name ? champ.name : "?") +
          (champ && champ.epithet ? (" · " + champ.epithet) : "") +
          " · Record " + (rec.wins | 0) + "–" + (rec.losses | 0) +
          " · Killed " + ((champ && champ.prisonersKilled) | 0) + " prisoners" +
          " · " + (seatMeta.discipline || "")));
        if (hist.length > 1) {
          const prev = hist.slice(0, -1).map((h) =>
            (h.name || h.championId) +
            (h.leftHow && h.leftHow !== "current"
              ? (" (" + h.leftHow + (h.byPrisoner ? (" #" + h.byPrisoner) : "") + ")")
              : "")
          ).join(" → ");
          li.appendChild(el("p", "dim", "History: " + prev + " → current"));
        }
        ul.appendChild(li);
      });
      seatsBlock.appendChild(ul);
    } else {
      seatsBlock.appendChild(el("p", "dim", "Seats loading…"));
    }
    if (state.brotherhood) {
      seatsBlock.appendChild(el("p", "dim",
        "Brotherhood tier " + (state.brotherhood.tier | 0) +
        " · Barracks " + (state.brotherhood.barracksLevel | 0) +
        " · Chest " + (state.brotherhood.chest | 0) + " denarii" +
        (bloodGamesActive() ? " · Blood Games open" : "")));
    }
    card.appendChild(seatsBlock);

    const rivalsBlock = el("div", "ledger-block ledger-rivals");
    const roster = Data().RIVALS || {};
    const rivalIds = Object.keys(roster);
    rivalsBlock.appendChild(el("h3", null, "Rivals · " + rivalIds.length));
    if (!rivalIds.length) {
      rivalsBlock.appendChild(el("p", "dim", "No named rivals locked yet."));
    } else {
      const ul = el("ul", "ledger-list rival-list");
      rivalIds.forEach((id) => {
        const meta = roster[id];
        const slot = ensureRival(id);
        const li = el("li", "rival-row");
        li.appendChild(makePortraitImg(id, "rival-avatar"));
        const body = el("div", "rival-body");
        body.appendChild(el("b", null, meta.name + (meta.title ? (" · " + meta.title) : "")));
        const bits = [];
        bits.push(slot.met ? ("Act " + (slot.act || "—")) : "Not met");
        bits.push("Beaten " + (slot.beaten | 0) + " · Spared " + (slot.spared | 0));
        if (meta.romance) bits.push("Romance · " + romanceLabel(slot.romance));
        if (slot.mercyGrudge) bits.push("Mercy grudge");
        if (meta.specialMove && slot.met) bits.push(meta.specialMove);
        else if (id === "quintus" && (slot.notes || state.flags["quintus-notes"])) bits.push("Wax notes");
        if (slot.fallen) {
          bits.push("Fallen");
          li.classList.add("is-fallen");
        } else if (slot.fate === "spare") {
          bits.push("Spared · Act IV");
        } else if (slot.recovering) {
          bits.push("Recovering at clinic");
        }
        if (slot.perk) bits.push("Perk · " + String(slot.perk).replace(/-/g, " "));
        if (slot.ending && slot.ending !== "fallen") bits.push("Ending · " + slot.ending);
        body.appendChild(el("p", "dim", bits.join(" · ")));
        if (slot.fallen && id === "drusus") {
          body.appendChild(el("p", "fallen-cause", "Crowd begged. You didn’t. Empty gilt seat."));
        } else if (slot.fallen) {
          const cause = ((Data().RIVAL_FATE_COPY || {})[id] || {}).kill;
          body.appendChild(el("p", "fallen-cause", (cause && cause.ledger) || "Act IV · thumbs down. Permanent."));
        } else if (slot.fate === "spare") {
          const cause = ((Data().RIVAL_FATE_COPY || {})[id] || {}).spare;
          if (cause && cause.ledger) body.appendChild(el("p", "dim", cause.ledger));
        }
        li.appendChild(body);
        ul.appendChild(li);
      });
      rivalsBlock.appendChild(ul);
      const cold = (state.crowdColdBouts | 0) > 0;
      rivalsBlock.appendChild(el("p", "dim",
        cold
          ? "Cold Stands · " + state.crowdColdBouts + " bout" + (state.crowdColdBouts === 1 ? "" : "s") + " left — hype crawls until they thaw."
          : "Fights 1–4: crowd mercy. Fight 5 Drusus: mandatory kill. Act IV rematches: Spare or Kill — both rewarded. Kill = fallen."));
    }
    card.appendChild(rivalsBlock);

    const street = el("div", "ledger-block ledger-street");
    const streetTotal = (Data().STREET_EVENTS || []).length;
    const streetSeenN = Object.keys(state.streetSeen || {}).filter((id) => state.streetSeen[id]).length;
    street.appendChild(el("h3", null, "Street Events · " + streetSeenN + " / " + streetTotal));
    const streetLog = state.streetLog || [];
    if (!streetLog.length) {
      street.appendChild(el("p", "dim", "No street moments logged yet. Win a bout and come back to the district."));
    } else {
      const ul = el("ul", "ledger-list street-list");
      streetLog.slice().reverse().forEach((row) => {
        const meta = (Data().STREET_EVENTS || []).find((e) => e.id === row.id);
        const li = el("li", "street-row");
        li.appendChild(el("b", null, (row.title || row.id) + " · Act " + (row.act || "?")));
        li.appendChild(document.createTextNode(
          " — " + ((meta && meta.ledger) || "A street moment.") +
          (row.choice ? (" Choice: “" + row.choice + "”") : "")));
        ul.appendChild(li);
      });
      street.appendChild(ul);
    }
    card.appendChild(street);

    const clues = el("div", "ledger-block");
    clues.appendChild(el("h3", null, "Legend clues"));
    const found = Object.keys(state.clues).filter((id) => state.clues[id] && Data().CLUES[id]);
    if (!found.length) {
      clues.appendChild(el("p", "dim", "Just street noise so far. Keep surviving."));
    } else {
      const ul = el("ul", "ledger-list");
      found.forEach((id) => {
        const c = Data().CLUES[id];
        const li = el("li");
        li.appendChild(el("b", null, c.title));
        li.appendChild(document.createTextNode(" — " + c.text));
        ul.appendChild(li);
      });
      clues.appendChild(ul);
    }
    card.appendChild(clues);

    if (state.flags["act5"] && !state.flags["felix-fate-done"]) {
      const crownBtn = el("button", "story-btn primary crown-cta",
        state.flags["act5-crowned"] ? "Judge " + bookieName() : "Face the Crown");
      crownBtn.type = "button";
      crownBtn.dataset.story = "crown-finale";
      addLink(crownBtn);
    }
    if (state.crownComplete || endingsComplete()) {
      const epi = el("button", "story-btn primary crown-cta", "Crown Epilogue");
      epi.type = "button";
      epi.dataset.story = "crown-epilogue";
      addLink(epi);
    }
    if ((state.cycleCount | 0) > 0) {
      card.appendChild(el("p", "dim",
        "New Cycle " + (state.cycleCount+1) +
        " · Bookie: " + ((characterWho("bookie") || {}).name || "Felix") +
        " · Yard: " + ((characterWho("yard") || {}).name || "Bran")));
    }

    const done = el("button", "story-btn primary", "Close ledger");
    done.type = "button";
    done.dataset.story = "close";
    card.appendChild(done);
    card.appendChild(el("p", "story-hint", "Esc · close"));
    stage.appendChild(card);
    root.appendChild(stage);
    links.firstChild.focus();
  }

  function paintCrownEpilogue() {
    dismissHighBoxFlash(true);
    dismissToast();
    const root = overlay();
    if (!root) return;
    root.hidden = false;
    root.setAttribute("data-open", "epilogue");
    root.replaceChildren();
    session.beat = { id: "__epilogue__", character: "leader", lines: [""], choices: [] };
    session.choiceMade = true;
    applyScene(root, "leader", { scene: "grandstand" });
    root.dataset.scene = "grandstand";
    root.style.setProperty("--story-scene", 'url("' + sceneUrl("grandstand") + '")');

    const scene = el("div", "story-scene");
    scene.setAttribute("aria-hidden", "true");
    root.appendChild(scene);

    const stage = el("div", "story-stage ledger-stage crown-stage");
    stage.appendChild(makePortraitImg("leader", "dialogue-bust crown-bust flash-bust"));
    const card = el("div", "story-card ledger-card crown-card accent-gilded");
    card.appendChild(el("p", "story-kicker",
      "Act V · " + (Data().ACT5_TITLE || "The Crown") + " · Cycle Summary" +
      ((state.cycleCount | 0) ? (" · Cycle " + (state.cycleCount+1)) : "")));
    card.appendChild(el("h2", "story-name", "The weight closes"));
    card.appendChild(el("p", "story-role",
      leaderDisplayName() + " yielded. The sand still wants tickets. The High Box has a new face."));

    const cycle = el("div", "ledger-block");
    if (state.crownComplete || endingsComplete()) {
      state.crownComplete = true;
      state.flags["crown-epilogue"] = true;
      save(state);
      cycle.appendChild(el("h3", null, "New Game Plus"));
      cycle.appendChild(el("p", null,
        "Start Fight I as a new prisoner. The Six return and your champion becomes the masked ruler. Keep Legend, the Hall, techniques, blueprints and 35% of the Brotherhood chest."));
      const ng = el("button", "story-btn primary crown-cta", "Start New Cycle");
      ng.type = "button";
      ng.dataset.story = "new-cycle";
      cycle.appendChild(ng);
    } else {
      cycle.appendChild(el("p", "dim",
        "Visit the Smith, Healer, Yard, Market and Tavern after judging the bookie."));
    }
    const done = el("button", "story-btn", "Return to town");
    done.type = "button";
    done.dataset.story = "close";
    cycle.appendChild(done);
    card.appendChild(cycle);

    const endings = el("div", "ledger-block");
    endings.appendChild(el("h3", null, "Endings"));
    const sabinaThrone = !!(state.flags["sabina-throne"] || (state.rivalPerks && state.rivalPerks.throneCompanion));
    const titusCap = !!(state.flags["titus-street-captain"] || (state.rivalPerks && state.rivalPerks.streetCaptain));
    const aureliusWreck = !!(state.flags["aurelius-drug-wreck"] || (state.rivalPerks && state.rivalPerks.drugWreck));
    const quintusHack = !!(state.rivalPerks && (state.rivalPerks.oddsHacker || state.rivalPerks.arenaSaboteur)) ||
      !!state.flags["quintus-odds-hacker"] || !!state.flags["quintus-arena-sabotage"];
    const rows = [
      ["Kaeso", state.endings && state.endings.kaeso, "Twenty prisoner blades by morning. The hinge hook is empty."],
      ["Livia", state.endings && state.endings.livia, "Asked you to keep the worst off her patients."],
      [characterWho("yard").name, state.endings && state.endings.bran,
        state.yardIdentity==="rufus" ? "He stands his father’s watch, with the keys to the cells." : "Personal guard. Steady pay. Kids eat."],
      ["Nix", state.endings && state.endings.nix, "Stool by the rail. Leading the cheer."],
      ["Mara", state.endings && state.endings.mara, "Poured for the new Crown. Same pour."],
      [state.flags["cassius-judged"] ? "Cassius" : "Felix", state.flags["felix-fate-done"],
        state.felixFate === "pit" ? "Thrown to the pit. Cassius takes the stall."
          : state.felixFate === "leash" ? "Spared on a short leash. Runs your books."
            : state.felixFate === "zero" ? "Zeroed out. Hustling under your shadow."
              : "Judgment pending."],
      ["Sabina", sabinaThrone || !!(state.endings && state.endings.sabina),
        sabinaThrone ? "She leaves the throne to stand watch at the cells. Twenty blades, twenty names she will make you learn."
          : (state.flags["sabina-fallen"] ? "Fallen in Act IV. Empty cup at Mara’s."
            : "Still writing her own deed — or already gone.")],
      ["Titus", titusCap || !!state.flags["titus-fallen"],
        titusCap ? "Street captain under your Chair. Loyal right-hand on the grates."
          : (state.flags["titus-fallen"] ? "Went out grinning. Empty spot by the grates."
            : "Still hungry on the ladder.")],
      ["Decimus", !!state.rivalPerks?.veteranKeepsake || !!state.flags["decimus-spared"],
        state.rivalPerks?.veteranKeepsake ? "His buckle carries a veteran’s answer to Varro’s old salute. The next prisoner will wear it." :
          state.flags["decimus-spared"] ? "He chose his own corner. No orders from the Box." : "The veteran waits."],
      ["Quintus", quintusHack || !!state.flags["quintus-fallen"] || !!state.flags["quintus-spared"],
        quintusHack ? "Wax-tablet sabotage still lives in the gates. Odds tilt when he wants them to."
          : (state.flags["quintus-fallen"] ? "Stylus stopped. Surface notes only."
            : "Still measuring matchups from Mara’s corner.")],
      ["Drusus", !!state.flags["drusus-fallen"] || !!state.flags["drusus-campaign-dead"] ||
        !!(state.rivalPerks && state.rivalPerks.showboatFlourish),
        state.flags["drusus-fallen"] || state.flags["drusus-campaign-dead"]
          ? "Mandatory kill. Cold Stands. He said he’d teach the flourish — and did."
          : "Crowd’s darling still waiting for fight five."],
      ["Aurelius", aureliusWreck || !!state.flags["aurelius-fallen"] || !!state.flags["aurelius-gilded-trophy"],
        aureliusWreck ? "Lotus-dust wreck in the back corner — spilling High Box secrets between hits."
          : (state.flags["aurelius-fallen"] || state.flags["aurelius-gilded-trophy"]
            ? "Gilded trophy claimed. Favorite erased."
            : "Pedigree still arguing with the sand.")],
      ["Valeria", !!state.flags["valeria-clinic-drill"] || !!state.flags["valeria-fallen"],
        state.flags["valeria-clinic-drill"] ? "Counts openings at Livia’s. Second-beat drills on your tab."
          : (state.flags["valeria-fallen"] ? "Widow’s foil claimed. Grief filed under precision."
            : "The Needle’s new edge still waits.")],
      ["Musca", !!state.flags["musca-alley-runner"] || !!state.flags["musca-fallen"],
        state.flags["musca-alley-runner"] ? "Little bastard still running alleys — knives optional, tips not."
          : (state.flags["musca-fallen"] ? "Boot knife claimed. Grates quieter again."
            : "Still practicing someone else’s sand trick.")],
      ["Marius", !!state.flags["marius-drill-pages"] || !!state.flags["marius-fallen"],
        state.flags["marius-drill-pages"] ? "Drill pages taped to Bran’s post. Forward on four."
          : (state.flags["marius-fallen"] ? "Centurion rim claimed. Circus learned."
            : "Still calling the arena undisciplined.")],
      ["Euclid", !!state.flags["euclid-odds-notes"] || !!state.flags["euclid-fallen"],
        state.flags["euclid-odds-notes"] ? "Impossible figures under Mara’s cups. Trapdoors remember."
          : (state.flags["euclid-fallen"] ? "Corrected stylus claimed. Proof closed."
            : "Still hunting outliers.")],
      ["Cassian", !!state.flags["cassian-choir-debt"] || !!state.flags["cassian-fallen"],
        state.flags["cassian-choir-debt"] ? "Borrowed flourish. Choir still owes you a cue."
          : (state.flags["cassian-fallen"] ? "Script ended mid-bow. Leaf of gilt claimed."
            : "Felix’s newest act still selling tickets.")],
      ["Lucius", !!state.flags["lucius-guard-notes"] || !!state.flags["lucius-fallen"],
        state.flags["lucius-guard-notes"] ? "Hound’s read in your pocket. Habits get rewritten."
          : (state.flags["lucius-fallen"] ? "Imperial buckle claimed. Efficient ending."
            : "The Emperor’s Hound still studying your last wound.")],
    ];
    const ul = el("ul", "ledger-list");
    rows.forEach((r) => {
      const li = el("li");
      li.appendChild(el("b", null, r[0] + (r[1] ? " · sealed" : " · open")));
      li.appendChild(document.createTextNode(" — " + r[2]));
      ul.appendChild(li);
    });
    endings.appendChild(ul);
    card.appendChild(endings);

    card.appendChild(el("p", null,
      "The duel is over. The warrants still arrive by morning."));

    const back = el("button", "story-btn", "Back to ledger");
    back.type = "button";
    back.dataset.story = "ledger";
    card.appendChild(back);
    stage.appendChild(card);
    root.appendChild(stage);
  }

  function streetOverheardKey() {
    const map = [
      ["street-paid-livia-debt", "street-collector"],
      ["street-stalled-collector", "street-collector"],
      ["street-partial-livia-debt", "street-collector"],
      ["street-collector-hustle", "street-collector"],
      ["street-helped-grain-cart", "street-grain"],
      ["street-yelled-grain-guards", "street-grain"],
      ["street-watched-grain-riot", "street-grain"],
      ["street-bet-grain-riot", "street-grain"],
      ["street-schooled-magistrate", "street-magistrate"],
      ["street-plied-magistrate", "street-magistrate"],
      ["street-ejected-magistrate", "street-magistrate"],
      ["street-taught-magistrate-paid", "street-magistrate"],
      ["street-paid-kaeso-fine", "street-bad-iron"],
      ["street-argued-iron-fine", "street-bad-iron"],
      ["street-learned-iron-route", "street-bad-iron"],
      ["street-bought-bad-scrap", "street-bad-iron"],
      ["street-guarded-funeral-cart", "street-funeral"],
      ["street-let-greaves-go", "street-funeral"],
      ["street-walked-funeral-cart", "street-funeral"],
      ["street-asked-funeral-count", "street-funeral"],
      ["street-spared-chalk-boy", "street-forged"],
      ["street-let-felix-collect", "street-forged"],
      ["street-exposed-forged-slips", "street-forged"],
      ["street-bought-blank-slips", "street-forged"],
      ["street-paid-festival-levy", "street-levy"],
      ["street-dared-levy-clerks", "street-levy"],
      ["street-negotiated-levy", "street-levy"],
      ["street-sold-levy-story", "street-levy"],
      ["street-veteran-met", "street-veteran"],
      ["street-sent-yard-kid-away", "street-yard-kid"],
      ["street-told-yard-kid-truth", "street-yard-kid"],
      ["street-sent-yard-kid-forge", "street-yard-kid"],
      ["street-bought-yard-kid-sword", "street-yard-kid"],
    ];
    const hits = [];
    for (let i = 0; i < map.length; i++) {
      const flag = map[i][0];
      const key = map[i][1];
      if (state.flags[flag] || (state.callbacks && state.callbacks[flag])) hits.push(key);
    }
    if (!hits.length) return null;
    return hits[(state.lifetimeWins + state.deaths) % hits.length];
  }

  function overheardLine() {
    const pool = Data().OVERHEARD || {};
    const ev = state.lastEvent || emptyLastEvent();
    const prev = lastFallen();
    let key = "idle";
    const streetKey = streetOverheardKey();
    if (streetKey && pool[streetKey] && pool[streetKey].length &&
        ((state.lifetimeWins + state.deaths) % 3 === 0 || (state.streetLog && state.streetLog.length))) {
      if ((state.lifetimeWins + state.deaths) % 2 === 0) {
        const pick = pool[streetKey][(state.lifetimeWins + state.deaths) % pool[streetKey].length];
        return fillRaw(pick);
      }
    }
    if (state.flags["drusus-fallen"] && pool["rival-drusus-fallen"] && pool["rival-drusus-fallen"].length &&
        ((state.lifetimeWins + state.deaths) % 4 === 0)) {
      const pick = pool["rival-drusus-fallen"][(state.lifetimeWins) % pool["rival-drusus-fallen"].length];
      return fillRaw(pick);
    }
    const rivalKeys = ["rival-aurelius", "rival-sabina", "rival-quintus", "rival-drusus", "rival-decimus", "rival-titus"];
    for (let ri = 0; ri < rivalKeys.length; ri++) {
      const rk = rivalKeys[ri];
      const rivalId = rk.slice(6);
      const metFlag = "rival-" + rivalId + "-met";
      if (rivalFallen(rivalId)) continue;
      if (state.flags[metFlag] && pool[rk] && pool[rk].length &&
          ((state.lifetimeWins + state.deaths + ri) % 5 === 0)) {
        const pick = pool[rk][(state.lifetimeWins + ri) % pool[rk].length];
        return fillRaw(pick);
      }
    }
    if (state.flags["aurelius-mercy-grudge"] && pool["rival-aurelius"] && pool["rival-aurelius"].length &&
        ((state.lifetimeWins + state.deaths) % 3 === 1)) {
      return fillRaw(pool["rival-aurelius"][(state.lifetimeWins) % pool["rival-aurelius"].length]);
    }
    if (state.flags["ng-plus"] && (state.cycleCount | 0) > 0 && pool.ng && pool.ng.length) {
      if (state.flags["bookie-cassius"] && pool["ng-cassius"] && ((state.lifetimeWins + state.deaths) % 3 === 0)) {
        const pick = pool["ng-cassius"][(state.lifetimeWins + state.deaths) % pool["ng-cassius"].length];
        return fillRaw(pick);
      }
      if (state.flags["yard-rufus"] && pool["ng-rufus"] && ((state.lifetimeWins + state.deaths) % 3 === 1)) {
        const pick = pool["ng-rufus"][(state.lifetimeWins + state.deaths) % pool["ng-rufus"].length];
        return fillRaw(pick);
      }
      if ((state.lifetimeWins + state.deaths) % 4 === 0) {
        const pick = pool.ng[(state.lifetimeWins + state.deaths) % pool.ng.length];
        return fillRaw(pick);
      }
    }
    if ((state.flags["act5"] || state.flags["act5-crowned"]) && pool.act5 && pool.act5.length) {
      const act5Keys = [];
      if (state.flags["crown-scar-revealed"]) act5Keys.push("scar");
      if (state.flags["crown-taken"] || state.flags["act5-crowned"]) act5Keys.push("crown");
      if (state.flags["felix-fate-done"]) act5Keys.push("felix");
      if (state.flags["ending-kaeso"]) act5Keys.push("kaeso");
      if (act5Keys.length && ((state.lifetimeWins + state.deaths) % 3 === 0)) {
        const ak = act5Keys[(state.lifetimeWins + state.deaths) % act5Keys.length];
        const special = pool["act5-" + ak] || pool.act5;
        if (special && special.length) {
          const pick = special[(state.lifetimeWins + state.deaths) % special.length];
          return fillRaw(pick);
        }
      }
      if ((state.lifetimeWins + state.deaths) % 4 === 1) {
        const pick = pool.act5[(state.lifetimeWins + state.deaths) % pool.act5.length];
        return fillRaw(pick);
      }
    }
    if (state.flags["act4"] && !state.flags["act5"] && pool.act4 && pool.act4.length) {
      const act4Keys = [];
      if (state.flags["felix-betrayed"]) act4Keys.push("betrayal");
      if (state.flags["highbox-mercy"] || state.flags["act4-fix-done"]) act4Keys.push("mercy");
      if (state.flags["felix-fix-accepted"] || state.flags["act4-fix-done"]) act4Keys.push("fix");
      if (state.flags["nix-is-the-crowd"] || state.flags["nix-act4"]) act4Keys.push("nix");
      if (state.flags["kaeso-finale-forged"] || state.flags["kaeso-hope-peak"]) act4Keys.push("kaeso");
      if (act4Keys.length && ((state.lifetimeWins + state.deaths) % 3 === 0)) {
        const ak = act4Keys[(state.lifetimeWins + state.deaths) % act4Keys.length];
        const special = pool["act4-" + ak] || pool.act4;
        if (special && special.length) {
          const pick = special[(state.lifetimeWins + state.deaths) % special.length];
          return fillRaw(pick);
        }
      }
      if ((state.lifetimeWins + state.deaths) % 4 === 1) {
        const pick = pool.act4[(state.lifetimeWins + state.deaths) % pool.act4.length];
        return fillRaw(pick);
      }
    }
    if (state.flags["act3"] && !state.flags["act4"] && pool.act3 && pool.act3.length) {
      const act3Keys = [];
      if (state.flags["highbox-mirror"]) act3Keys.push("highbox");
      if (state.flags["glove-slip"] || state.flags["palace-bait-ready"]) act3Keys.push("glove");
      if (state.flags["felix-payday-tease"] || state.flags["act3"]) act3Keys.push("felix");
      if (state.flags["kaeso-hope-peak"] || state.flags["mission-smith-act3"]) act3Keys.push("kaeso");
      if (act3Keys.length && ((state.lifetimeWins + state.deaths) % 3 === 0)) {
        const ak = act3Keys[(state.lifetimeWins + state.deaths) % act3Keys.length];
        const special = pool["act3-" + ak] || pool.act3;
        if (special && special.length) {
          const pick = special[(state.lifetimeWins + state.deaths) % special.length];
          return fillRaw(pick);
        }
      }
      if ((state.lifetimeWins + state.deaths) % 4 === 1) {
        const pick = pool.act3[(state.lifetimeWins + state.deaths) % pool.act3.length];
        return fillRaw(pick);
      }
    }
    if (ev.bet === "dive") key = "dive";
    else if (ev.bet === "busted") key = "bust";
    else if (ev.bet === "won-underdog") key = "underdog";
    else if (ev.bet === "won") key = "bet-win";
    else if (ev.bout === "narrow") key = "narrow";
    else if (ev.bout === "flawless") key = "flawless";
    else if (ev.bout === "spared") key = "spared";
    else if (ev.bout === "stunt") key = "stunt";
    else if (ev.bout === "win" && (ev.streak | 0) >= 2) key = "streak";
    else if (ev.bout === "win") key = "win";
    else if (ev.bout === "loss" || prev) key = "fallen";
    else if ((state.fanTier | 0) >= 3) key = "idol";
    else if ((state.fanTier | 0) >= 2) key = "cheered";
    else if ((state.fanTier | 0) >= 1) key = "whispered";
    else if ((state.fanTier | 0) === 0 && (state.runNumber | 0) >= 1) key = "heckled";
    const list = pool[key] || pool.idle || ["The street mutters. Nothing solid."];
    const pick = list[(state.lifetimeWins + state.deaths + (ev.streak | 0)) % list.length] || list[0];
    return fillRaw(pick);
  }

  function activeRun() {
    return window.__GS_STORY_RUN || null;
  }

  function donateClinic() {
    const run = activeRun();
    const cost = Data().CLINIC_DONATE || 20;
    if (!run) return;
    if ((run.gold | 0) < cost) {
      showToast("Clinic", "Not enough denarii.");
      return;
    }
    run.gold -= cost;
    state.missions.healer.donated += cost;
    state.missions.healer.healBoost = Math.min(24, 8 + Math.floor(state.missions.healer.donated / 20) * 4);
    state.flags["mission-healer"] = true;
    if (state.missions.healer.donated >= 40) state.flags["clinic-boost"] = true;
    save(state);
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    showToast("Clinic Support", "Donated " + cost + "d. Rest heals +" + state.missions.healer.healBoost + ".");
  }

  function fundBranLeave() {
    const run = activeRun();
    const cost = Data().YARD_LEAVE_COST || 25;
    if (!run) return;
    if (state.missions.yard.funded) {
      showToast("Yard", "Already funded.");
      return;
    }
    if ((run.gold | 0) < cost) {
      showToast("Yard", "Not enough denarii for the training fee.");
      return;
    }
    run.gold -= cost;
    state.missions.yard.funded = true;
    state.flags["mission-yard"] = true;
    save(state);
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    showToast("Coast Fund", "Leave fee paid. Win clean so the captain signs.");
  }

  function deliverVip() {
    const t = state.missions.tavern;
    if (!(t.vipHeld > 0)) {
      showToast("Crooked Crown", "No Senate bottles on you.");
      return;
    }
    t.vipHeld -= 1;
    t.vipDelivered += 1;
    t.intel = Math.min(8, (t.intel | 0) + 1);
    state.flags["mission-tavern"] = true;
    if (state.flags["act3"]) state.flags["mission-tavern-act3"] = true;
    save(state);
    showToast("VIP Bait", "Bottle poured. Tongues loosen. Intel +" + t.intel + ".");
    maybePalaceBaitReady();
  }

  function appendMissionActions(sheetEl, charId, run) {
    if (!sheetEl) return;
    const act2 = (state.runNumber | 0) >= 3;

    /* Bran coastal leave: Gaius the Temp covers the Yard even mid-Act I test seeds. */
    if (charId === "yard" && state.missions.yard.awayLeft > 0) {
      if (!sheetEl.querySelector(".temp-guard") && !sheetEl.querySelector(".mission-away")) {
        const note = el("div", "hub-line temp-guard");
        note.appendChild(el("h3", null, "Gaius the Temp · Yard Cover"));
        note.appendChild(el("p", "mission-away",
          "Bran’s note (taped crooked): “Took the kids to the coast. Don’t die while I’m out. — B”"));
        note.appendChild(el("p", null,
          "Gaius shrugs. “I’m cover for " + state.missions.yard.awayLeft +
          " bout" + (state.missions.yard.awayLeft === 1 ? "" : "s") +
          ". He said if you ask about drills I’ll say ‘elbows’ and look busy.”"));
        note.appendChild(el("p", "dim",
          "A seashell sits on the spear rack like a threat. Bran will want it back."));
        const closeBtn = sheetEl.querySelector('button[data-act="close"]');
        if (closeBtn) sheetEl.insertBefore(note, closeBtn);
        else sheetEl.appendChild(note);
      }
      return;
    }

    if (!act2) return;
    if (sheetEl.querySelector(".mission-actions")) return;
    const box = el("div", "hub-line mission-actions");

    if (charId === "healer" && (state.flags["mission-healer"] || state.missions.healer.unlocked)) {
      const cost = Data().CLINIC_DONATE || 20;
      box.appendChild(el("span", null, "Clinic fund · donated " + state.missions.healer.donated + "d."));
      const btn = el("button", "hub-btn", "Donate " + cost + "d");
      btn.type = "button";
      btn.dataset.story = "donate-clinic";
      if (!run || (run.gold | 0) < cost) btn.disabled = true;
      box.appendChild(btn);
      sheetEl.appendChild(box);
    }

    if (charId === "yard") {
      if (state.flags["mission-yard"] || state.missions.yard.unlocked) {
        if (!state.missions.yard.funded) {
          const cost = Data().YARD_LEAVE_COST || 25;
          box.appendChild(el("span", null, "Coast leave fund."));
          const btn = el("button", "hub-btn", "Pay " + cost + "d fee");
          btn.type = "button";
          btn.dataset.story = "fund-yard";
          if (!run || (run.gold | 0) < cost) btn.disabled = true;
          box.appendChild(btn);
          sheetEl.appendChild(box);
        } else if (!state.missions.yard.leaveSigned) {
          box.appendChild(el("span", null, "Fee paid. Win a clean/fast bout for the captain's signature."));
          sheetEl.appendChild(box);
        }
      }
    }

    if (charId === "tavern" && (state.flags["mission-tavern"] || state.missions.tavern.unlocked)) {
      const c = currentMaraContract();
      const line = el("div", "hub-line mission-actions");
      line.appendChild(el("span", null, c
        ? ("Contract: " + c.label + " — " + c.blurb)
        : "Contracts complete. VIP bottles still buy gossip."));
      if (state.missions.tavern.vipHeld > 0) {
        const btn = el("button", "hub-btn", "Deliver bottle (" + state.missions.tavern.vipHeld + ")");
        btn.type = "button";
        btn.dataset.story = "deliver-vip";
        line.appendChild(btn);
      }
      sheetEl.appendChild(line);
    }

    if (charId === "smith" && state.missions.smith.held.length) {
      const catalog = (Data().SMITH_PIECES || []).concat(Data().ACT3_SMITH_PIECES || []);
      const line = el("div", "hub-line mission-actions");
      line.appendChild(el("span", null, "Holding: " + state.missions.smith.held.map((id) => pieceName(catalog, id)).join(", ") + ". Talk to return."));
      sheetEl.appendChild(line);
    }

    if (charId === "market" && state.missions.market.held.length) {
      const catalog = (Data().LEGEND_RELICS || []).concat(Data().ACT3_LEGEND_RELICS || []);
      const line = el("div", "hub-line mission-actions");
      line.appendChild(el("span", null, "Relics on you: " + state.missions.market.held.map((id) => pieceName(catalog, id)).join(", ") + "."));
      sheetEl.appendChild(line);
    }

    if (charId === "yard" && state.flags["act3"] && state.flags["hold-chalk-stub"] && !state.missions.yard.favorDone) {
      const line = el("div", "hub-line mission-actions");
      line.appendChild(el("span", null, "Holding Colosseum chalk stub for the kids. Talk to Bran."));
      sheetEl.appendChild(line);
    }

    if (charId === "tavern" && state.flags["act3"]) {
      if (!sheetEl.querySelector(".act3-tavern-note")) {
        const note = el("div", "hub-line mission-actions act3-tavern-note");
        if (state.flags["glove-slip"]) {
          note.appendChild(el("span", null, "Palace tongue written down. The left glove mystery sits in the Ledger."));
        } else if (state.flags["palace-bait-ready"]) {
          note.appendChild(el("span", null, "Drunk palace official at the bar. Talk to Mara — carefully."));
        } else {
          note.appendChild(el("span", null, "Stunt and a bottle — lure a palace tongue."));
        }
        sheetEl.appendChild(note);
      }
    }

    if (charId === "yard" && (state.yardIdentity === "rufus" || state.flags["yard-rufus"])) {
      if (!sheetEl.querySelector(".ng-rufus-note")) {
        const note = el("div", "hub-line mission-actions ng-rufus-note");
        note.appendChild(el("span", null,
          "Rufus on post. Bran took the personal-guard soft job. Sundial still evil."));
        sheetEl.appendChild(note);
      }
    }

    if (charId === "bookie") {
      const wealth = bookieWealthPool();
      let tier = Math.min(Math.max(0, wealth.length - 1), state.fanTier | 0);
      if (state.flags["act5"] || state.flags["act4"]) tier = Math.min(wealth.length - 1, Math.max(tier, wealth.length - 1));
      else if (state.flags["act3"]) tier = Math.min(wealth.length - 1, Math.max(tier, 3));
      const line = el("div", "hub-line mission-actions");
      let looks = "Looks: " + (wealth[tier] || "");
      if (state.flags["felix-fate-pit"] || state.bookieIdentity === "cassius") {
        looks += " · Cassius · previous guy made a bad bet.";
      } else if (state.flags["felix-fate-leash"]) {
        looks += " · leashed · running your books.";
      } else if (state.flags["felix-fate-zero"]) {
        looks += " · zeroed · climbing again.";
      } else if (state.flags["felix-betrayed"]) looks += " · sold you upstairs. Crown trap set.";
      else if (state.flags["act4-fix-done"] || houseCapLifted()) {
        looks += " · Fix paid. House cap lifted. High-roller tickets open.";
      } else if (state.flags["felix-fix-accepted"]) {
        looks += " · The Fix accepted — lock the rigged dive at the desk before the bell.";
      } else if (state.flags["felix-payday-tease"]) looks += " · teasing a payday that eats the 60d house cap.";
      else if (state.flags["act4"]) looks += " · shameless palace schmoozer. The Fix is coming.";
      else if (state.flags["act3"]) looks += " · dining with senators. No shame.";
      line.appendChild(el("span", null, looks));
      sheetEl.appendChild(line);
    }

    if (charId === "smith" && state.flags["act4"] && state.flags["kaeso-finale-forged"]) {
      if (!sheetEl.querySelector(".act4-smith-note")) {
        const note = el("div", "hub-line mission-actions act4-smith-note");
        note.appendChild(el("span", null, "Blade on the billet. Hinge hook empty. Kaeso’s clearing space for quiet work."));
        sheetEl.appendChild(note);
      }
    }

    if (charId === "market" && state.flags["nix-is-the-crowd"]) {
      if (!sheetEl.querySelector(".act4-nix-note")) {
        const note = el("div", "hub-line mission-actions act4-nix-note");
        note.appendChild(el("span", null, "Nix kept a stool by the rail. Best week he’s had all year."));
        sheetEl.appendChild(note);
      }
    }

    if ((state.crowdColdBouts | 0) > 0 && !sheetEl.querySelector(".hub-cold-stands")) {
      const cold = el("div", "hub-line mission-actions hub-cold-stands");
      cold.appendChild(el("span", null,
        "Cold Stands · " + state.crowdColdBouts + " bout" + (state.crowdColdBouts === 1 ? "" : "s") +
        " — the crowd still feels Drusus."));
      sheetEl.appendChild(cold);
    }
  }

  function ensureOverheard(dock) {
    if (!dock) return;
    let banner = dock.querySelector(".street-overheard");
    if (!banner) {
      banner = el("div", "street-overheard");
      banner.setAttribute("role", "status");
      const head = dock.querySelector(".hub-top") || dock.querySelector(".hub-note") || dock.firstChild;
      if (head && head.parentNode === dock) dock.insertBefore(banner, head.nextSibling);
      else dock.insertBefore(banner, dock.firstChild);
    }
    banner.replaceChildren();
    banner.appendChild(el("span", "street-overheard-kicker", "Overheard on the street"));
    banner.appendChild(el("p", "street-overheard-line", overheardLine()));
  }

  function ensureSheetPortrait(sheetEl, charId) {
    if (!sheetEl || !charId || !characterWho(charId)) return;
    if (sheetEl.querySelector(".hub-portrait-head")) return;
    const h3 = sheetEl.querySelector("h3");
    if (!h3) return;
    const head = el("div", "hub-portrait-head accent-" + accentFor(charId));
    head.appendChild(makePortraitImg(charId, "hub-bust"));
    const titles = el("div", "hub-portrait-titles");
    const who = characterWho(charId);
    const name = el("h3", null, who.name + " · " + who.role);
    titles.appendChild(name);
    const bond = Data().BOND[(state.characters[charId] || {}).bond | 0] || "";
    titles.appendChild(el("p", "hub-portrait-sub", bond ? ("Bond · " + bond) : who.hook));
    head.appendChild(titles);
    h3.replaceWith(head);
    window.GS_DISTRICT?.notes(head,charId,state);
  }

  function decorateHubTabs(row) {
    if (!row) return;
    row.querySelectorAll("button[data-act='open']").forEach((btn) => {
      const hubId = btn.dataset.arg;
      const charId = hubToChar(hubId);
      if (!charId || btn.querySelector(".hub-tab-face")) return;
      const face = makePortraitImg(charId, "hub-tab-face");
      btn.classList.add("has-face");
      btn.insertBefore(face, btn.firstChild);
    });
  }

  /** One Bookie tab (Felix portrait + Talk badge) + one Ledger — never duplicates. */
  function ensureBookieAndLedgerTabs(row) {
    if (!row) return;
    const bookieSel = 'button[data-act="open"][data-arg="bookie"], button[data-story-tab="bookie"]';
    const bookies = Array.prototype.slice.call(row.querySelectorAll(bookieSel));
    let bookie = bookies[0] || null;
    bookies.slice(1).forEach((dup) => dup.remove());
    if (!bookie) {
      bookie = el("button", "hub-btn story-tab", "Bookie");
      bookie.type = "button";
      row.appendChild(bookie);
    }
    bookie.classList.add("hub-btn", "story-tab");
    bookie.dataset.act = "open";
    bookie.dataset.arg = "bookie";
    bookie.dataset.storyTab = "bookie";
    // Keep a readable label if the button was emptied somehow
    if (!Array.prototype.some.call(bookie.childNodes, (n) => n.nodeType === 3 && n.textContent.trim())) {
      bookie.appendChild(document.createTextNode("Bookie"));
    }

    const ledgers = Array.prototype.slice.call(row.querySelectorAll('[data-story-tab="ledger"]'));
    let ledger = ledgers[0] || null;
    ledgers.slice(1).forEach((dup) => dup.remove());
    if (!ledger) {
      ledger = el("button", "hub-btn story-tab", "Ledger");
      ledger.type = "button";
      ledger.dataset.storyTab = "ledger";
      ledger.dataset.story = "ledger";
      row.appendChild(ledger);
    }
    if (!row.querySelector("[data-story=barracks]")) {
      const barracks=el("button","hub-btn story-tab","Barracks");
      barracks.dataset.story="barracks";barracks.type="button";row.appendChild(barracks);
    }
  }

  function decorateHub(dock, run, sheet) {
    if (!dock || !run) return;
    dismissHighBoxFlash(true);
    dismissToast();
    ensureOverheard(dock);
    if ((state.pendingRivalBeat || state.pendingStreetCheck) && !isOpen()) {
      /* Prefer queued rival beats (Aurelius Act IV centerpiece, post-bout arcs). */
      const campaign = state;
      const rivalId = state.pendingRivalBeat;
      const streetPending = !!state.pendingStreetCheck;
      state.pendingStreetCheck = false;
      save(state);
      setTimeout(() => {
        if (state !== campaign || activeRun() !== run || isOpen() || !document.body.classList.contains("hub-on")) return;
        if (rivalId) {
          state.pendingRivalBeat = rivalId;
          if (tryPendingRivalBeat()) return;
        }
        if (streetPending) {
          const ev = pickStreetEvent();
          if (ev) openStreetEvent(ev);
        }
      }, 40);
    }
    const row = dock.querySelector(".hub-row");
    ensureBookieAndLedgerTabs(row);
    decorateHubTabs(row);
    if (sheet==="gate" && !state.flags.act5 && state.flags["games-notice-pending"]) {
      const notice=el("div","games-notice");
      notice.appendChild(makePortraitImg("leader","bh-face"));
      notice.appendChild(el("p",null,"Blood Games · From Act IV, your choice to kill or spare changes a Seat for good. A new prisoner still starts on protected cards."));
      const done=el("button","hub-btn","Understood");
      done.type="button";
      done.addEventListener("click",()=>{delete state.flags["games-notice-pending"];save(state);notice.remove()});
      notice.appendChild(done);dock.querySelector(".hub-sheet")?.prepend(notice);
    }

    row && row.querySelectorAll("button[data-act='open']").forEach((btn) => {
      const hubId = btn.dataset.arg;
      const charId = hubToChar(hubId);
      btn.classList.remove("has-talk");
      const old = btn.querySelector(".talk-badge");
      if (old) old.remove();
      if (charId && hasFresh(charId, run)) {
        btn.classList.add("has-talk");
        const badge = el("i", "talk-badge", "TALK");
        btn.appendChild(badge);
      }
    });

    const sheetEl = dock.querySelector(".hub-sheet");
    if (!sheetEl) return;

    if (sheet === "bookie") {
      if (window.GS_BETTING && window.GS_BETTING.paintBookie) {
        window.GS_BETTING.paintBookie(sheetEl, run);
        ensureSheetPortrait(sheetEl, "bookie");
        const closeBtn = sheetEl.querySelector('button[data-act="close"]');
        appendMissionActions(sheetEl, "bookie", run);
        if (closeBtn && closeBtn.parentNode === sheetEl) {
          sheetEl.appendChild(closeBtn);
        }
      } else {
        sheetEl.replaceChildren();
        const who = Data().CHARACTERS.bookie;
        sheetEl.appendChild(el("h3", null, who.name + " · " + who.role));
        ensureSheetPortrait(sheetEl, "bookie");
        sheetEl.appendChild(el("p", null, "Fan Club: " + Data().FAN[state.fanTier] + ". Hype peak " + state.hypePeak + "."));
        sheetEl.appendChild(el("p", null, who.hook));
        const talk = el("button", "hub-btn primary story-talk", hasFresh("bookie", run) ? "Talk !" : "Talk");
        talk.type = "button";
        talk.dataset.story = "talk";
        talk.dataset.char = "bookie";
        if (!hasFresh("bookie", run)) talk.disabled = true;
        sheetEl.appendChild(talk);
        const led = el("button", "hub-btn", "Open ledger");
        led.type = "button";
        led.dataset.story = "ledger";
        sheetEl.appendChild(led);
        appendMissionActions(sheetEl, "bookie", run);
        const close = el("button", "hub-btn", "Back to the street");
        close.type = "button";
        close.dataset.act = "close";
        sheetEl.appendChild(close);
      }
      return;
    }

    const charId = hubToChar(sheet);
    if (!charId) return;
    ensureSheetPortrait(sheetEl, charId);

    /* Subtle predecessor acknowledgement when a new prisoner opens a hub. */
    if ((state.prisonerNumber | 0) > 1 && state.pendingPredecessorEcho &&
        !sheetEl.querySelector(".predecessor-echo")) {
      const line = predecessorLine(charId);
      if (line) {
        const echo = el("div", "street-overheard predecessor-echo");
        echo.appendChild(el("span", "street-overheard-kicker", "Yard memory"));
        echo.appendChild(el("p", "street-overheard-line", "“" + line + "”"));
        const closeBtn0 = sheetEl.querySelector('button[data-act="close"]');
        if (closeBtn0) sheetEl.insertBefore(echo, closeBtn0);
        else sheetEl.appendChild(echo);
        state.echoTalkChars = state.echoTalkChars || {};
        if (!state.echoTalkChars[charId]) {
          state.echoTalkChars[charId] = true;
          const spoken = Object.keys(state.echoTalkChars).length;
          if (spoken >= 2) state.pendingPredecessorEcho = false;
          save(state);
        }
      }
    }

    if (charId === "yard" && state.missions.yard.awayLeft > 0) {
      if (!sheetEl.querySelector(".temp-guard") && !sheetEl.querySelector(".mission-away")) {
        appendMissionActions(sheetEl, charId, run);
      } else {
        appendMissionActions(sheetEl, charId, run);
      }
      return;
    }

    if (!sheetEl.querySelector(".story-talk-row")) {
      const rowTalk = el("div", "hub-line story-talk-row");
      const fresh = hasFresh(charId, run);
      const cname = (characterWho(charId) || {}).name || charId;
      const label = el("span", null, fresh
        ? cname + " wants a word."
        : cname + " has nothing new.");
      const btn = el("button", "hub-btn" + (fresh ? " primary" : ""), fresh ? "Talk !" : "Talk");
      btn.type = "button";
      btn.dataset.story = "talk";
      btn.dataset.char = charId;
      btn.disabled = !fresh;
      rowTalk.append(label, btn);
      const closeBtn = sheetEl.querySelector('button[data-act="close"]');
      if (closeBtn) sheetEl.insertBefore(rowTalk, closeBtn);
      else sheetEl.appendChild(rowTalk);
    }

    appendMissionActions(sheetEl, charId, run);
  }

  function handleClick(e) {
    const t = e.target.closest("[data-story]");
    if (!t) return false;
    const op = t.dataset.story;
    if (op === "talk") {
      openTalk(t.dataset.char, window.__GS_STORY_RUN || null);
      return true;
    }
    if (op==="barracks") {
      dismissToast();dismissHighBoxFlash(true);
      const root=overlay();
      clearScene(root);root.hidden=false;root.dataset.open="barracks";
      session.beat={id:"__barracks__",lines:[]};
      window.GS_DISTRICT.barracks(root,state,window.__GS_STORY_RUN);
      return true;
    }
    if (op==="seats") {
      overlay().querySelector(".ledger-seats")?.scrollIntoView({block:"start"});
      return true;
    }
    if (op === "ledger") {
      paintLedger();
      return true;
    }
    if (op === "crown-visit") {
      const progress = crownProgress();
      const visit = progress?.visits.find(([, , beat]) => beat === t.dataset.beat);
      if (progress?.judged && visit && !(visit[0] === "bran" && state.flags["bran-away"])) forceBeat(visit[2]);
      return true;
    }
    if (op === "crown-finale") {
      triggerCrownFinale();
      return true;
    }
    if (op === "crown-epilogue") {
      paintCrownEpilogue();
      return true;
    }
    if (op === "new-cycle") {
      if (startNewCycle({ force: !!state.crownComplete || endingsComplete() }))
        window.dispatchEvent(new CustomEvent("new-brotherhood-cycle"));
      return true;
    }
    if (op === "skip-reveal") {
      if (!session.revealDone) finishReveal(true);
      return true;
    }
    if (op === "next") {
      advanceLine();
      return true;
    }
    if (op === "choice") {
      choose(t.dataset.idx | 0);
      return true;
    }
    if (op === "close") {
      skipScene();
      return true;
    }
    if (op === "donate-clinic") {
      donateClinic();
      if (typeof onCloseHook === "function") onCloseHook();
      return true;
    }
    if (op === "fund-yard") {
      fundBranLeave();
      if (typeof onCloseHook === "function") onCloseHook();
      return true;
    }
    if (op === "deliver-vip") {
      deliverVip();
      if (typeof onCloseHook === "function") onCloseHook();
      return true;
    }
    return false;
  }

  function handleKey(e) {
    if (!isOpen()) return false;
    if (session.beat.id==="__barracks__") {
      if(e.code==="Escape")overlay().querySelector(".bh-back").click();
      const pin=overlay().querySelectorAll(".bh-pin")[Number(e.key)-1];
      if(pin && !overlay().querySelector(".bh-detail"))pin.click();
      return true;
    }
    if (e.code === "Escape") {
      skipScene();
      return true;
    }
    if (session.beat && (session.beat.id === "__ledger__" || session.beat.id === "__epilogue__")) {
      if (e.code === "Space" || e.code === "Enter") {
        closeStory();
        return true;
      }
      return true;
    }
    if (e.code === "Space" || e.code === "Enter") {
      if (!session.revealDone) {
        finishReveal(true);
        return true;
      }
      const atEnd = session.lineIndex >= session.beat.lines.length - 1;
      const hasChoices = session.beat.choices && session.beat.choices.length && !session.showingReply;
      if (session.choiceMade || (atEnd && (session.showingReply || !hasChoices))) skipScene();
      else if (!atEnd) advanceLine();
      return true;
    }
    if (e.code === "Digit1" || e.code === "Numpad1" ||
        e.code === "Digit2" || e.code === "Numpad2" ||
        e.code === "Digit3" || e.code === "Numpad3" ||
        e.code === "Digit4" || e.code === "Numpad4") {
      if (!session.revealDone) {
        finishReveal(true);
        return true;
      }
      if (!session.choiceMade && !session.showingReply &&
          session.lineIndex >= session.beat.lines.length - 1) {
        const map = {
          Digit1: 0, Numpad1: 0, Digit2: 1, Numpad2: 1,
          Digit3: 2, Numpad3: 2, Digit4: 3, Numpad4: 3,
        };
        choose(map[e.code] | 0);
      }
      return true;
    }
    return true;
  }

  function setRun(run) {
    window.__GS_STORY_RUN = run;
  }

  function onClose(fn) {
    onCloseHook = fn;
  }

  function debugSet(partial) {
    state = migrate(Object.assign({}, state, partial));
    save(state);
    return state;
  }

  function getState() {
    return state;
  }

  function missionBonus() {
    const perks = state.rivalPerks || emptyRivalPerks();
    const keep = !!(perks.veteranKeepsake || state.flags["decimus-keepsake"]);
    const gilt = !!(perks.gildedTrophy || state.flags["aurelius-gilded-trophy"]);
    return {
      dmg: Math.min(4, (state.missions.smith.edge | 0) + (keep ? 1 : 0) + (gilt ? 1 : 0)),
      healBoost: state.missions.healer.healBoost | 0,
      oddsHacker: !!(perks.oddsHacker || state.flags["quintus-odds-hacker"]),
      arenaSaboteur: !!(perks.arenaSaboteur || state.flags["quintus-arena-sabotage"]),
      streetCaptain: !!(perks.streetCaptain || state.flags["titus-street-captain"]),
      veteranKeepsake: keep,
      throneCompanion: !!(perks.throneCompanion || state.flags["sabina-throne"]),
      drugWreck: !!(perks.drugWreck || state.flags["aurelius-drug-wreck"]),
    };
  }

  function hasRivalPerk(key) {
    const perks = state.rivalPerks || emptyRivalPerks();
    return !!(perks[key] || state.flags["perk-" + key]);
  }

  window.GS_STORY = {
    KEY: KEY,
    load: load,
    save: save,
    getState: getState,
    crownProgress, paintCrownGoals,
    beginCareer: beginCareer,
    noteDeath: noteDeath,
    beginNewPrisonerSeason: beginNewPrisonerSeason,
    retirePrisoner,
    markVarroRevealSeen: markVarroRevealSeen,
    notePrisonerWin: notePrisonerWin,
    deathSummary: deathSummary,
    lastFallenPrisoner: lastFallenPrisoner,
    predecessorLine: predecessorLine,
    rivalKillerTaunt: rivalKillerTaunt,
    noteBout: noteBout,
    noteSalute: noteSalute,
    noteBet: noteBet,
    noteGearUpgrade: noteGearUpgrade,
    noteHype: noteHype,
    clearTownHooks: clearTownHooks,
    hasFresh: hasFresh,
    pickBeat: pickBeat,
    hubToChar: hubToChar,
    openTalk: openTalk,
    forceBeat: forceBeat,
    listRivals: listRivals,
    triggerRivalBeat: triggerRivalBeat,
    spawnRivalFight: spawnRivalFight,
    noteRivalBout: noteRivalBout,
    needsAct4FateChoice: needsAct4FateChoice,
    needsSuccessorFateChoice: needsSuccessorFateChoice,
    applyAct4Fate: applyAct4Fate,
    resolveDrususDeath: resolveDrususDeath,
    rivalVictoryLine: rivalVictoryLine,
    rivalFateCopy: rivalFateCopy,
    hasRivalPerk: hasRivalPerk,
    rivalIdFromFight: rivalIdFromFight,
    rivalFallen: rivalFallen,
    seatOccupantId: seatOccupantId,
    fightCardForSeat: fightCardForSeat,
    outcomeStatus: outcomeStatus,
    bloodGamesActive: bloodGamesActive,
    announceBloodGames: announceBloodGames,
    arenaAct: arenaAct,
    worldAct: worldAct,
    crowdCold: crowdCold,
    crowdBetrayalMul: crowdBetrayalMul,
    triggerStreetEvent: triggerStreetEvent,
    listStreetEvents: listStreetEvents,
    tryStreetEvent: tryStreetEvent,
    armStreetCheck: armStreetCheck,
    pickStreetEvent: pickStreetEvent,
    paintLedger: paintLedger,
    paintCrownEpilogue: paintCrownEpilogue,
    decorateHub: decorateHub,
    handleClick: handleClick,
    handleKey: handleKey,
    isOpen: isOpen,
    close: closeStory,
    setRun: setRun,
    onClose: onClose,
    debugSet: debugSet,
    missionBonus: missionBonus,
    showToast: showToast,
    dismissToast: dismissToast,
    showHighBoxFlash: showHighBoxFlash,
    showHighBoxMirror: showHighBoxMirror,
    showHighBoxMercy: showHighBoxMercy,
    showHighBoxCrown: showHighBoxCrown,
    showHighBoxScar: showHighBoxScar,
    dismissHighBoxFlash: dismissHighBoxFlash,
    portraitSrc: portraitSrc,
    makePortraitImg: makePortraitImg,
    characterWho: characterWho,
    unlockActIII: unlockActIII,
    unlockActIV: unlockActIV,
    unlockActV: unlockActV,
    triggerCrownFinale: triggerCrownFinale,
    beginAct5Accession: beginAct5Accession,
    startNewCycle: startNewCycle,
    completeFixDive: completeFixDive,
    refuseFix,
    houseCapLifted: houseCapLifted,
    fixReady: fixReady,
    actNumber: actNumber,
    actTitle: actTitle,
    syncWorldActFromArena: syncWorldActFromArena,
    ensureCampaignDomains: ensureCampaignDomains,
    leaderNickname: leaderNickname,
    leaderDisplayName: leaderDisplayName,
    overheardLine: overheardLine,
    lastFallen: lastFallen,
    dominantTone: dominantTone,
  };
})();
