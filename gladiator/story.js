/* Rome Wants Blood — narrative engine + dialogue / ledger / missions UI.
   Persists across careers in localStorage. Combat stays untouched. */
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
        act3: false, act4: false, centerpiece: false, finaleForged: false,
      },
      healer: {
        unlocked: false, donated: 0, spared: 0, healBoost: 0, stories: 0,
        act3: false, act4: false,
      },
      yard: {
        unlocked: false, funded: false, leaveSigned: false,
        awayLeft: 0, returned: false, keepsake: false, cleanWins: 0,
        act3: false, act4: false, favorDone: false,
      },
      market: { unlocked: false, held: [], returned: [], act3: false, act4: false },
      tavern: {
        unlocked: false, vipHeld: 0, vipDelivered: 0,
        contractIdx: 0, contractsDone: [], intel: 0,
        act3: false, act4: false, palaceReady: false,
      },
      bookie: {
        unlocked: false, wealthSeen: 0, act3: false, act4: false,
        paydayTease: false, fixAccepted: false, fixDone: false, betrayed: false,
      },
      leader: {
        acknowledged: false, decreePosted: false,
        mirrorDone: false, gloveRumor: false, mercyDone: false,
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

  function emptyState() {
    const chars = {};
    Object.keys(Data().CHARACTERS).forEach((id) => {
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
    if (raw.flags && typeof raw.flags === "object") {
      Object.keys(raw.flags).forEach((k) => { if (raw.flags[k]) base.flags[k] = true; });
    }
    if (raw.callbacks && typeof raw.callbacks === "object") {
      Object.keys(raw.callbacks).forEach((k) => { if (raw.callbacks[k]) base.callbacks[k] = true; });
    }
    if (raw.clues && typeof raw.clues === "object") {
      Object.keys(raw.clues).forEach((k) => { if (raw.clues[k]) base.clues[k] = true; });
    }
    if (raw.seenIds && typeof raw.seenIds === "object") {
      Object.keys(raw.seenIds).forEach((k) => { if (raw.seenIds[k]) base.seenIds[k] = true; });
    }
    Object.keys(base.characters).forEach((id) => {
      const src = raw.characters && raw.characters[id];
      if (!src) return;
      base.characters[id].bond = Math.max(0, Math.min(Data().BOND.length - 1, src.bond | 0));
      base.characters[id].seen = Array.isArray(src.seen) ? src.seen.slice(0, 40) : [];
      base.characters[id].lastBeatRun = src.lastBeatRun | 0;
    });
    base.missions = migrateMissions(raw.missions);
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
    base.lastEvent = migrateLastEvent(raw.lastEvent);
    base.version = Data().VERSION;
    return base;
  }

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (err) { raw = null; }
    if (!raw) return emptyState();
    try {
      const state = migrate(JSON.parse(raw));
      save(state);
      return state;
    } catch (err) {
      return emptyState();
    }
  }

  function save(state) {
    try {
      const copy = JSON.parse(JSON.stringify(state));
      copy.activeBeatId = null;
      copy.lineIndex = 0;
      copy.choiceMade = false;
      localStorage.setItem(KEY, JSON.stringify(copy));
    } catch (err) { /* private mode */ }
  }

  let state = load();
  let session = { beat: null, lineIndex: 0, closing: false, showingReply: false };
  let onCloseHook = null;
  let toastTimer = null;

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
    const runN = Math.max(1, state.runNumber | 0);
    if (runN < 3) return false;
    if (runN >= 5) return true;
    if ((state.lifetimeWins | 0) >= 8) return true;
    if ((state.fanTier | 0) >= 2 && (state.lifetimeWins | 0) >= 5) return true;
    if (state.flags["leader-decree"] && (state.lifetimeWins | 0) >= 4) return true;
    if (bout && bout.won) {
      const colo = bout.tier === "colosseum" || bout.venue === "colosseum" ||
        bout.venue === "finals" || bout.tier === "booked" || bout.final;
      if (colo) return true;
    }
    const m = state.missions;
    if ((m.smith.returned.length | 0) >= 3) return true;
    if ((m.market.returned.length | 0) >= 2 && (state.lifetimeWins | 0) >= 5) return true;
    if ((m.tavern.intel | 0) >= 2 && (state.lifetimeWins | 0) >= 6) return true;
    return false;
  }

  function actIVReady(bout) {
    if (state.flags["act4"]) return true;
    if (!state.flags["act3"]) return false;
    /* Preferred: both Act III foreshadowing beats landed. */
    if (state.flags["highbox-mirror"] && state.flags["glove-slip"]) return true;
    /* Soft progression for testing / long careers that skip a beat. */
    const runN = Math.max(1, state.runNumber | 0);
    if (runN >= 7 && (state.lifetimeWins | 0) >= 12) return true;
    if (state.flags["highbox-mirror"] && (state.lifetimeWins | 0) >= 10) return true;
    if (state.flags["glove-slip"] && state.flags["felix-payday-tease"] && (state.lifetimeWins | 0) >= 9) return true;
    if (state.flags["kaeso-hope-peak"] && state.flags["nix-blood-peace"] &&
        state.flags["felix-payday-tease"] && (state.lifetimeWins | 0) >= 10) return true;
    if (bout && bout.won && bout.final && state.flags["highbox-mirror"]) return true;
    return false;
  }

  function actNumber() {
    if (state.flags["act4"]) return "IV";
    if (state.flags["act3"]) return "III";
    return Math.max(1, state.runNumber || 1) >= 3 ? "II" : "I";
  }

  function actTitle() {
    const n = actNumber();
    if (n === "IV") return Data().ACT4_TITLE || "The Fix";
    if (n === "III") return Data().ACT3_TITLE || "Gilded";
    if (n === "II") return Data().ACT2_TITLE || "Echoes";
    return Data().ACT_TITLE;
  }

  function lastFallen() {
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
    if (characterId === "yard" && state.missions.yard.awayLeft > 0) return false;
    return true;
  }

  function pickBeat(characterId, run) {
    const c = ctx(run);
    let best = null;
    let bestPri = -1;
    Data().BEATS.forEach((beat) => {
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
    if (characterId === "leader") return (Data().LEADER && Data().LEADER.portrait) || "leader";
    const who = Data().CHARACTERS[characterId];
    return (who && who.portrait) || characterId;
  }

  function portraitSrc(characterId) {
    const base = Data().PORTRAIT_BASE || "assets/portraits/";
    return base + portraitKey(characterId) + ".webp";
  }

  function accentFor(characterId) {
    if (characterId === "leader") return (Data().LEADER && Data().LEADER.accent) || "gilded";
    const who = Data().CHARACTERS[characterId];
    return (who && who.accent) || "forge";
  }

  function sceneKeyFor(characterId, beat) {
    if (beat && (beat.echo || (beat.when && beat.when.afterEcho))) return "pit";
    if (characterId === "leader") return "grandstand";
    if (beat && beat.id && /highbox|decree|leader|rail|gilded|mirror/i.test(beat.id)) {
      if (characterId === "tavern" || characterId === "market" || characterId === "smith") return "grandstand";
    }
    const who = Data().CHARACTERS[characterId];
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
    img.alt = characterId === "leader"
      ? ((Data().LEADER && Data().LEADER.name) || "The High Box")
      : ((Data().CHARACTERS[characterId] || {}).name || "Portrait");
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
    root.replaceChildren();

    if (opts.portrait) {
      const thumb = makePortraitImg(opts.portrait, "toast-thumb");
      root.appendChild(thumb);
    }

    const copy = el("div", "toast-copy");
    copy.appendChild(el("p", "story-toast-kicker", title || "Mission"));
    if (body) copy.appendChild(el("p", "story-toast-body", body));
    root.appendChild(copy);

    root.hidden = false;
    root.setAttribute("data-open", "1");
    if (kind) root.setAttribute("data-kind", kind);
    else root.removeAttribute("data-kind");
    if (toastTimer) clearTimeout(toastTimer);
    const ms = opts.duration | 0 || (kind === "highbox" ? 4200 : 4200);
    toastTimer = setTimeout(() => dismissToast(), ms);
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
        nick + " demands you live. The deal with Felix holds. For now.",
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
    if (Data().CLUES["gilded-salute"]) { /* chapter clue reserved for mirror beat */ }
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
    save(state);
    showToast(
      "Act IV · " + (Data().ACT4_TITLE || "The Fix"),
      "Felix smells a once-in-a-lifetime payday. The Chair is done being a rumor. Check the Ledger."
    );
    return true;
  }

  function beginCareer(run) {
    if (run && run.name) state.fighterName = String(run.name).slice(0, 40);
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
      save(state);
      unlockActII();
      unlockActIII();
      unlockActIV();
    } else if (run && run.name && state.fighterName !== run.name) {
      state.fighterName = String(run.name).slice(0, 40);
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
      .replace(/\{leaderNick\}/g, leaderNickname());
  }

  function fillLines(lines) {
    return (lines || []).map((line) => fillRaw(line));
  }

  function noteDeath(info) {
    info = info || {};
    const foe = info.opponent || info.foe || "";
    const cause = info.cause || (foe ? ("fell to " + foe) : "the sand");
    const entry = {
      name: String(info.name || state.fighterName || "A prisoner").slice(0, 40),
      runNumber: Math.max(1, state.runNumber | 0),
      wins: Math.max(0, info.wins != null ? info.wins | 0 : 0),
      cause: String(cause).slice(0, 80),
      opponent: String(foe).slice(0, 60),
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
    state.pendingWinTalk = false;
    state.deathTalkChars = {};
    state.winTalkChars = {};
    state.echoTalkChars = {};
    state.reactiveTalkChars = {};
    state.careerTagged = false;
    state.runTags = [];
    state.lastEvent = Object.assign(emptyLastEvent(), {
      bout: "loss",
      boutLabel: cause,
      opponent: foe,
      fameTier: state.fanTier | 0,
    });
    save(state);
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
    if (c.type === "time") ok = (bout.seconds | 0) > 0 && bout.seconds <= c.need;
    if (c.type === "weapon") ok = bout.weapon === c.need;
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

    if (bout.won) {
      state.lifetimeWins += 1;
      state.hypePeak = Math.max(state.hypePeak, bout.hype | 0);
      state.pendingWinTalk = true;
      state.winTalkChars = {};
      if (kind === "stunt" || (bout.salutes | 0) >= 2) pushRunTag("crowd darling");
      if (kind === "spared") pushRunTag("spared rivals");

      unlockActIII(bout);
      unlockActIV(bout);

      /* Mercy / spare: blood false means rival lives */
      if (bout.blood === false && runN >= 3) {
        state.missions.healer.spared += 1;
        state.missions.healer.stories += 1;
        pushRunTag("spared rivals");
        if (state.flags["mission-healer"]) {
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
        const clean = (bout.seconds | 0) > 0 && bout.seconds <= 55 && (bout.hp / Math.max(1, bout.max)) >= 0.45;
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
    }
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

  function noteWin(run, hype) {
    /* Legacy path — prefer noteBout from game.js. Keep fan/hype peak. */
    state.hypePeak = Math.max(state.hypePeak, hype | 0);
    if (!state.pendingWinTalk) {
      state.lifetimeWins += 1;
      state.pendingWinTalk = true;
      state.winTalkChars = {};
    }
    save(state);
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
    /* Purse / cap toast follows after the mercy flash holds the screen. */
    setTimeout(() => {
      showToast(
        "The Fix · Paid",
        "Mercy from the Chair. +" + purse + "d. House cap lifted — high-roller tickets are open. Act V gear is finally in reach.",
        { kind: "", duration: 4200, portrait: "felix" }
      );
    }, 2600);
    return { ok: true, purse: purse, mercy: true };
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

  function clearVisitFlags() {
    /* Death/win talk linger until a matching beat is consumed or career ends. */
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
          ? (pieceName(smith, id) + " home. Kaeso's hope peaks.")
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
      showToast("Market", pieceName(relics, id) + " archived with Nix.");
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
      ch.bond = Math.max(0, Math.min(Data().BOND.length - 1, ch.bond + (effects.bond | 0)));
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
        "Talk to Felix’s desk before the bell — lock the rigged dive. Fall pretty. Collect ugly."
      );
    }
    if (effects.felixBetray) {
      state.missions.bookie.betrayed = true;
      state.flags["felix-betrayed"] = true;
      state.flags["act5-trap-set"] = true;
      if (Data().CLUES["felix-fix"]) state.clues["felix-fix"] = true;
      showToast(
        "Felix · Betrayal",
        "He sold your sequel upstairs. Act V will want a choice — pit or leash."
      );
    }
    if (effects.clearGear) {
      if (state.lastEvent) state.lastEvent.gearUpgraded = false;
    }
    if (effects.clearBet) {
      if (state.lastEvent) state.lastEvent.bet = null;
    }
    if (effects.clearBout) {
      if (state.lastEvent) state.lastEvent.bout = null;
    }
  }

  function consumeBeat(beat) {
    state.seenIds[beat.id] = true;
    const ch = state.characters[beat.character];
    if (ch.seen.indexOf(beat.id) < 0) ch.seen.push(beat.id);
    ch.lastBeatRun = Math.max(1, state.runNumber | 0);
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

  function paintDialogue() {
    dismissHighBoxFlash(true);
    dismissToast();
    const root = overlay();
    if (!root || !session.beat) return;
    const beat = session.beat;
    const who = Data().CHARACTERS[beat.character];
    if (!who) return;
    root.hidden = false;
    root.setAttribute("data-open", "1");
    root.replaceChildren();
    applyScene(root, beat.character, beat);

    const scene = el("div", "story-scene");
    scene.setAttribute("aria-hidden", "true");
    root.appendChild(scene);

    const stage = el("div", "story-stage");
    const portraitId = (beat.id && /highbox|leader-decree/i.test(beat.id) && beat.character === "leader")
      ? "leader"
      : beat.character;
    stage.appendChild(makePortraitImg(portraitId, "dialogue-bust"));

    const card = el("div", "story-card accent-" + accentFor(beat.character));
    const kicker = beat.reactive
      ? "Street reaction · Act " + actNumber()
      : beat.echo
        ? "Street echo · Run " + Math.max(1, state.runNumber || 1)
        : "District talk · Act " + actNumber();
    card.appendChild(el("p", "story-kicker", kicker));

    const nameplate = el("div", "story-nameplate");
    nameplate.appendChild(el("h2", "story-name", who.name));
    const bond = Data().BOND[state.characters[beat.character].bond] || Data().BOND[0];
    const rolePill = el("p", "story-role");
    rolePill.appendChild(el("span", "role-pill", who.role));
    rolePill.appendChild(el("span", "bond-pill", "Bond · " + bond));
    nameplate.appendChild(rolePill);
    card.appendChild(nameplate);

    const lines = el("div", "story-lines");
    const filled = fillLines(beat.lines);
    const shown = filled.slice(0, session.lineIndex + 1);
    shown.forEach((line, i) => {
      const p = el("p", i === shown.length - 1 ? "story-line is-now" : "story-line", line);
      lines.appendChild(p);
    });
    card.appendChild(lines);

    const actions = el("div", "story-actions");
    const atEnd = session.lineIndex >= beat.lines.length - 1;
    const hasChoices = beat.choices && beat.choices.length && !session.showingReply;

    if (!atEnd) {
      const next = el("button", "story-btn primary", "Continue");
      next.type = "button";
      next.dataset.story = "next";
      actions.appendChild(next);
      actions.appendChild(el("p", "story-hint", "Space · continue · Esc skip"));
    } else if (hasChoices && !session.choiceMade) {
      beat.choices.forEach((choice, i) => {
        const label = fillRaw(choice.text);
        const tone = choice.tone || "";
        const b = el("button", "story-btn choice" + (tone ? (" tone-" + (TONE_TO_REP[tone] || tone)) : ""));
        b.type = "button";
        b.dataset.story = "choice";
        b.dataset.idx = String(i);
        if (tone) b.dataset.tone = tone;
        if (tone) {
          const tag = el("span", "tone-tag", toneLabel(tone));
          b.appendChild(tag);
        }
        const txt = el("span", "choice-text", (i + 1) + " · " + label);
        b.appendChild(txt);
        actions.appendChild(b);
      });
      const n = beat.choices.length;
      const keys = n >= 4 ? "1 / 2 / 3 / 4" : (n >= 3 ? "1 / 2 / 3" : "1 / 2");
      actions.appendChild(el("p", "story-hint", keys + " · choose · Esc close"));
    } else {
      const done = el("button", "story-btn primary", "Back to the street");
      done.type = "button";
      done.dataset.story = "close";
      actions.appendChild(done);
      actions.appendChild(el("p", "story-hint", "Space / Esc · close"));
    }

    card.appendChild(actions);
    const skip = el("button", "story-skip", "Skip");
    skip.type = "button";
    skip.dataset.story = "close";
    card.appendChild(skip);
    stage.appendChild(card);
    root.appendChild(stage);
  }

  function materializeBeat(beat) {
    if (!beat) return null;
    const w = beat.when || {};
    return Object.assign({}, beat, {
      lines: fillLines(beat.lines),
      echo: !!w.afterEcho,
      reactive: !!(w.lastBout || w.lastBet || w.gearUpgraded),
      choices: (beat.choices || []).map((c) => Object.assign({}, c, {
        text: fillRaw(c.text),
        reply: c.reply ? fillLines(c.reply) : c.reply,
      })),
    });
  }

  function openTalk(characterId, run) {
    const beat = pickBeat(characterId, run);
    if (!beat) return false;
    session.beat = materializeBeat(beat);
    session.lineIndex = 0;
    session.choiceMade = false;
    session.showingReply = false;
    consumeBeat(beat);
    save(state);
    paintDialogue();
    return true;
  }

  /** Debug / verify: open a specific beat by id (dismisses High Box flash). */
  function forceBeat(beatId) {
    const beat = (Data().BEATS || []).find((b) => b.id === beatId);
    if (!beat) return false;
    session.beat = materializeBeat(beat);
    session.lineIndex = 0;
    session.choiceMade = false;
    session.showingReply = false;
    paintDialogue();
    return true;
  }

  function advanceLine() {
    if (!session.beat || session.choiceMade) return;
    if (session.lineIndex < session.beat.lines.length - 1) {
      session.lineIndex += 1;
      paintDialogue();
    }
  }

  function choose(idx) {
    if (!session.beat || session.choiceMade || session.showingReply) return;
    const choice = session.beat.choices[idx];
    if (!choice) return;
    if (choice.tone) bumpReputation(choice.tone, 1);
    applyEffects(choice.effects);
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
      paintDialogue();
      return;
    }
    session.choiceMade = true;
    paintDialogue();
  }

  function closeStory() {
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
    if ((state.runNumber | 0) < 3 && !m.unlocked) return "Locked until Act II.";
    if (id === "smith") {
      const need = act3 || m.centerpiece || state.flags["mission-smith-act3"] ? 4 : 3;
      let line = "Kit " + m.returned.length + "/" + need + " returned · held " + m.held.length +
        (m.edge ? " · edge +" + m.edge : "");
      if (state.flags["kaeso-finale-forged"] || m.finaleForged) line += " · finale steel forging";
      else if (m.centerpiece || state.flags["kaeso-hope-peak"]) line += " · hope peaking";
      else if (act3 && (m.returned.length | 0) >= 3) line += " · centerpiece hunt";
      return line;
    }
    if (id === "healer") {
      let line = "Donated " + m.donated + "d · spared " + m.spared +
        (m.healBoost ? " · heal +" + m.healBoost : "");
      if (act4) line += state.flags["livia-act4"] ? " · keeps fallout off patients" : " · not shocked";
      else if (act3) line += state.flags["livia-too-real"] ? " · sees the system" : " · Act III clinic";
      return line;
    }
    if (id === "yard") {
      if (m.awayLeft > 0) return "Away at the coast (" + m.awayLeft + " bout" + (m.awayLeft === 1 ? "" : "s") + " left).";
      if (act4 && state.flags["bran-act4"]) return "Back on shift. Warm check-in. Still happily non-political.";
      if (m.favorDone) return "Back from the coast. Kids got their chalk. Still happily bored.";
      if (m.returned && act3) {
        return state.flags["hold-chalk-stub"]
          ? "Tan, warm stories. Holding Colosseum chalk for the kids."
          : "Back from the coast. Act III favor open — no palace talk.";
      }
      if (m.returned) return "Back from the coast. Sunburned and grateful.";
      if (m.funded && m.leaveSigned) return "Leave funded & signed — talk to Bran.";
      if (m.funded) return "Funded. Need a clean win to loosen the captain.";
      return "Needs " + (Data().YARD_LEAVE_COST || 25) + "d training fee + a clean win.";
    }
    if (id === "market") {
      const need = act3 || state.flags["mission-market-act3"] ? 4 : 3;
      let line = "Relics " + m.returned.length + "/" + need + " returned · held " + m.held.length;
      if (state.flags["nix-is-the-crowd"]) line += " · is the crowd";
      else if (state.flags["nix-blood-peace"]) line += " · loves the roar";
      else if (act3) line += " · deeper hunt";
      return line;
    }
    if (id === "tavern") {
      const c = currentMaraContract();
      let line = "Intel " + m.intel + " · VIP bottles " + m.vipHeld +
        " · " + (c ? ("Contract: " + c.label) : "Contracts complete");
      if (state.flags["mara-act4"] || state.flags["first-legend-glove"] || state.clues["first-legend-glove"]) {
        line += " · Legend + glove puzzle logged";
      } else if (state.flags["glove-slip"] || m.palaceReady === false && state.missions.leader.gloveRumor) {
        line += " · glove rumor logged";
      } else if (state.flags["palace-bait-ready"] || m.palaceReady) {
        line += " · drunk official inbound";
      } else if (act4) {
        line += " · stitching Felix + glove + Legend";
      } else if (act3) {
        line += " · VIP bait for the palace";
      }
      return line;
    }
    if (id === "bookie") {
      const wealth = Data().FELIX_WEALTH || [];
      let tier = Math.min(wealth.length - 1, state.fanTier | 0);
      if (act4) tier = Math.min(wealth.length - 1, Math.max(tier, wealth.length - 1));
      else if (act3) tier = Math.min(wealth.length - 1, Math.max(tier, 3));
      let line = Data().FAN[state.fanTier] + " · " + wealth[tier];
      if (state.flags["felix-betrayed"] || m.betrayed) {
        line += " · betrayed you · Act V trap set";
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
    card.appendChild(el("p", "story-kicker", "District Ledger · Act " + actNumber() + " · " + actTitle()));
    card.appendChild(el("h2", "story-name", "The street remembers"));
    card.appendChild(el("p", "story-role",
      "Career run " + Math.max(1, state.runNumber || 1) +
      " · Deaths " + state.deaths +
      " · Hype peak " + state.hypePeak));

    const cast = el("div", "ledger-cast");
    Object.keys(Data().CHARACTERS).forEach((id) => {
      const who = Data().CHARACTERS[id];
      const chip = el("div", "ledger-cast-chip accent-" + accentFor(id));
      chip.appendChild(makePortraitImg(id, "ledger-avatar"));
      chip.appendChild(el("span", null, who.name));
      cast.appendChild(chip);
    });
    const leadChip = el("div", "ledger-cast-chip accent-gilded");
    leadChip.appendChild(makePortraitImg("leader", "ledger-avatar"));
    leadChip.appendChild(el("span", null, leaderNickname()));
    cast.appendChild(leadChip);
    card.appendChild(cast);

    const fan = el("div", "ledger-block");
    fan.appendChild(el("h3", null, "Fan Club"));
    fan.appendChild(el("p", null, Data().FAN[state.fanTier] + (state.flags["fanclub-born"] ? "" : " · Not founded yet")));
    card.appendChild(fan);

    const bet = state.betting || { betsWon: 0, betsLost: 0, netProfit: 0, divesTaken: 0 };
    const books = el("div", "ledger-block");
    books.appendChild(el("h3", null, "Felix's books"));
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
      if (state.flags["act4"]) {
        const cap = (Data().HOUSE_CAP_ACT4 | 0) || 250;
        missions.appendChild(el("p", "ledger-chapter",
          "Chapter · Act IV · " + (Data().ACT4_TITLE || "The Fix") +
          " — " + (houseCapLifted()
            ? ("High-roller limits open (house max " + cap + "d).")
            : "Felix’s rigged dive can break the 60d house cap.") +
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
        const who = id === "leader" ? "Leader of Rome" : (Data().CHARACTERS[meta.character] || {}).name || meta.character;
        const title = state.flags["act4"] && meta.titleAct4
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
      const who = Data().CHARACTERS[id];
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
    attitude.appendChild(el("p", "dim", "Voice · " + REPUTATION.map((k) => k + " " + ((state.reputation && state.reputation[k]) | 0)).join(" · ")));
    card.appendChild(attitude);

    const fallen = el("div", "ledger-block ledger-fallen");
    fallen.appendChild(el("h3", null, "Fallen / Street Echoes"));
    const archive = state.fallenRunners || [];
    if (!archive.length) {
      fallen.appendChild(el("p", "dim", "No fallen names yet. The street will keep them when they fall."));
    } else {
      const ul = el("ul", "ledger-list fallen-list");
      archive.slice().reverse().forEach((f) => {
        const li = el("li", "fallen-row");
        li.appendChild(el("b", null, f.name));
        li.appendChild(document.createTextNode(
          " · Run " + f.runNumber + " · " + f.wins + " win" + (f.wins === 1 ? "" : "s") +
          " · " + (f.tag || "pit meat") + " · " + (f.tone || "grit")));
        li.appendChild(el("p", "fallen-cause", "Fell: " + (f.cause || "the sand")));
        if (f.epitaph) li.appendChild(el("p", "fallen-epitaph", "“" + f.epitaph + "”"));
        ul.appendChild(li);
      });
      fallen.appendChild(ul);
    }
    card.appendChild(fallen);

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

    const done = el("button", "story-btn primary", "Close ledger");
    done.type = "button";
    done.dataset.story = "close";
    card.appendChild(done);
    card.appendChild(el("p", "story-hint", "Esc · close"));
    stage.appendChild(card);
    root.appendChild(stage);
  }

  function overheardLine() {
    const pool = Data().OVERHEARD || {};
    const ev = state.lastEvent || emptyLastEvent();
    const prev = lastFallen();
    let key = "idle";
    if (state.flags["act4"] && pool.act4 && pool.act4.length) {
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
          note.appendChild(el("span", null, "Palace tongue logged. The left glove mystery sits in the Ledger."));
        } else if (state.flags["palace-bait-ready"]) {
          note.appendChild(el("span", null, "Drunk palace official at the bar. Talk to Mara — carefully."));
        } else {
          note.appendChild(el("span", null, "Act III VIP bait: stunt + bottle to lure a palace tongue."));
        }
        sheetEl.appendChild(note);
      }
    }

    if (charId === "bookie") {
      const wealth = Data().FELIX_WEALTH || [];
      let tier = Math.min(wealth.length - 1, state.fanTier | 0);
      if (state.flags["act4"]) tier = Math.min(wealth.length - 1, Math.max(tier, wealth.length - 1));
      else if (state.flags["act3"]) tier = Math.min(wealth.length - 1, Math.max(tier, 3));
      const line = el("div", "hub-line mission-actions");
      let looks = "Looks: " + wealth[tier];
      if (state.flags["felix-betrayed"]) looks += " · sold your sequel upstairs. Act V trap set.";
      else if (state.flags["act4-fix-done"] || houseCapLifted()) {
        looks += " · Fix paid. House cap lifted. High-roller tickets open.";
      } else if (state.flags["felix-fix-accepted"]) {
        looks += " · The Fix accepted — lock the rigged dive at the desk before the bell.";
      } else if (state.flags["felix-payday-tease"]) looks += " · teasing a payday that eats the 60d house cap.";
      else if (state.flags["act4"]) looks += " · shameless palace schmoozer. The Fix is coming.";
      else if (state.flags["act3"]) looks += " · dining with senators. Zero shame.";
      line.appendChild(el("span", null, looks));
      sheetEl.appendChild(line);
    }

    if (charId === "smith" && state.flags["act4"] && state.flags["kaeso-finale-forged"]) {
      if (!sheetEl.querySelector(".act4-smith-note")) {
        const note = el("div", "hub-line mission-actions act4-smith-note");
        note.appendChild(el("span", null, "Finale steel on the billet. Kaeso believes you’ll end the pit."));
        sheetEl.appendChild(note);
      }
    }

    if (charId === "market" && state.flags["nix-is-the-crowd"]) {
      if (!sheetEl.querySelector(".act4-nix-note")) {
        const note = el("div", "hub-line mission-actions act4-nix-note");
        note.appendChild(el("span", null, "Nix is the crowd — cheerfully, completely. Front row forever."));
        sheetEl.appendChild(note);
      }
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
    if (!sheetEl || !charId || !Data().CHARACTERS[charId]) return;
    if (sheetEl.querySelector(".hub-portrait-head")) return;
    const h3 = sheetEl.querySelector("h3");
    if (!h3) return;
    const head = el("div", "hub-portrait-head accent-" + accentFor(charId));
    head.appendChild(makePortraitImg(charId, "hub-bust"));
    const titles = el("div", "hub-portrait-titles");
    const who = Data().CHARACTERS[charId];
    const name = el("h3", null, who.name + " · " + who.role);
    titles.appendChild(name);
    const bond = Data().BOND[(state.characters[charId] || {}).bond | 0] || "";
    titles.appendChild(el("p", "hub-portrait-sub", bond ? ("Bond · " + bond) : who.hook));
    head.appendChild(titles);
    h3.replaceWith(head);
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
  }

  function decorateHub(dock, run, sheet) {
    if (!dock || !run) return;
    dismissHighBoxFlash(true);
    dismissToast();
    ensureOverheard(dock);
    const row = dock.querySelector(".hub-row");
    ensureBookieAndLedgerTabs(row);
    decorateHubTabs(row);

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
      const label = el("span", null, fresh
        ? Data().CHARACTERS[charId].name + " wants a word."
        : Data().CHARACTERS[charId].name + " has nothing new.");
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
    if (op === "ledger") {
      paintLedger();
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
      closeStory();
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
    if (e.code === "Escape") {
      closeStory();
      return true;
    }
    if (session.beat && session.beat.id === "__ledger__") {
      if (e.code === "Space" || e.code === "Enter") {
        closeStory();
        return true;
      }
      return true;
    }
    if (e.code === "Space" || e.code === "Enter") {
      const atEnd = session.lineIndex >= session.beat.lines.length - 1;
      const hasChoices = session.beat.choices && session.beat.choices.length && !session.showingReply;
      if (session.choiceMade || (atEnd && (session.showingReply || !hasChoices))) closeStory();
      else if (!atEnd) advanceLine();
      return true;
    }
    if (!session.choiceMade && !session.showingReply && session.lineIndex >= session.beat.lines.length - 1) {
      if (e.code === "Digit1" || e.code === "Numpad1") { choose(0); return true; }
      if (e.code === "Digit2" || e.code === "Numpad2") { choose(1); return true; }
      if (e.code === "Digit3" || e.code === "Numpad3") { choose(2); return true; }
      if (e.code === "Digit4" || e.code === "Numpad4") { choose(3); return true; }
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

  function reload() {
    state = load();
    return state;
  }

  function missionBonus() {
    return {
      dmg: Math.min(4, state.missions.smith.edge | 0),
      healBoost: state.flags["clinic-boost"] ? (state.missions.healer.healBoost | 0) : (state.missions.healer.healBoost | 0),
      smithDiscount: Math.min(0.28, (state.missions.smith.returned.length | 0) * 0.08),
    };
  }

  function applyHealBoost(run, baseHeal) {
    if (!run) return baseHeal;
    const bonus = missionBonus().healBoost | 0;
    if (!bonus) return baseHeal;
    return baseHeal + bonus;
  }

  window.GS_STORY = {
    KEY: KEY,
    load: load,
    save: save,
    reload: reload,
    getState: getState,
    beginCareer: beginCareer,
    noteDeath: noteDeath,
    noteWin: noteWin,
    noteBout: noteBout,
    noteSalute: noteSalute,
    noteBet: noteBet,
    noteGearUpgrade: noteGearUpgrade,
    noteHype: noteHype,
    clearTownHooks: clearTownHooks,
    clearVisitFlags: clearVisitFlags,
    hasFresh: hasFresh,
    pickBeat: pickBeat,
    hubToChar: hubToChar,
    openTalk: openTalk,
    forceBeat: forceBeat,
    paintLedger: paintLedger,
    decorateHub: decorateHub,
    handleClick: handleClick,
    handleKey: handleKey,
    isOpen: isOpen,
    close: closeStory,
    setRun: setRun,
    onClose: onClose,
    debugSet: debugSet,
    missionBonus: missionBonus,
    applyHealBoost: applyHealBoost,
    showToast: showToast,
    dismissToast: dismissToast,
    showHighBoxFlash: showHighBoxFlash,
    showHighBoxMirror: showHighBoxMirror,
    showHighBoxMercy: showHighBoxMercy,
    dismissHighBoxFlash: dismissHighBoxFlash,
    portraitSrc: portraitSrc,
    makePortraitImg: makePortraitImg,
    unlockActIII: unlockActIII,
    unlockActIV: unlockActIV,
    completeFixDive: completeFixDive,
    houseCapLifted: houseCapLifted,
    fixReady: fixReady,
    actNumber: actNumber,
    actTitle: actTitle,
    leaderNickname: leaderNickname,
    overheardLine: overheardLine,
    lastFallen: lastFallen,
    dominantTone: dominantTone,
    bondLabel: (n) => Data().BOND[Math.max(0, Math.min(Data().BOND.length - 1, n | 0))],
    fanLabel: (n) => Data().FAN[Math.max(0, Math.min(Data().FAN.length - 1, n | 0))],
  };
})();
