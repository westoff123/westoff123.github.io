/* Rome Wants Blood — narrative engine + dialogue / ledger / missions UI.
   Persists across careers in localStorage. Combat stays untouched. */
(function () {
  "use strict";

  const Data = () => window.GS_STORY_DATA;
  const KEY = "gs-story-v1";
  const ATTITUDE = ["spite", "humor", "grit", "mercy"];

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function emptyMissions() {
    return {
      smith: { unlocked: false, held: [], returned: [], edge: 0 },
      healer: { unlocked: false, donated: 0, spared: 0, healBoost: 0, stories: 0 },
      yard: {
        unlocked: false, funded: false, leaveSigned: false,
        awayLeft: 0, returned: false, keepsake: false, cleanWins: 0,
      },
      market: { unlocked: false, held: [], returned: [] },
      tavern: {
        unlocked: false, vipHeld: 0, vipDelivered: 0,
        contractIdx: 0, contractsDone: [], intel: 0,
      },
      bookie: { unlocked: false, wealthSeen: 0 },
      leader: { acknowledged: false, decreePosted: false },
    };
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
      deathTalkChars: {},
      winTalkChars: {},
      careerTagged: false,
      attitude: { spite: 0, humor: 0, grit: 0, mercy: 0 },
      flags: {},
      clues: {},
      fanTier: 0,
      characters: chars,
      seenIds: {},
      missions: emptyMissions(),
      betting: { betsWon: 0, betsLost: 0, netProfit: 0, divesTaken: 0 },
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

  function migrate(raw) {
    const base = emptyState();
    if (!raw || typeof raw !== "object") return base;
    base.runNumber = Math.max(0, raw.runNumber | 0);
    base.deaths = Math.max(0, raw.deaths | 0);
    base.lifetimeWins = Math.max(0, raw.lifetimeWins | 0);
    base.hypePeak = Math.max(0, raw.hypePeak | 0);
    base.pendingDeathTalk = !!raw.pendingDeathTalk;
    base.pendingWinTalk = !!raw.pendingWinTalk;
    base.deathTalkChars = raw.deathTalkChars && typeof raw.deathTalkChars === "object" ? raw.deathTalkChars : {};
    base.winTalkChars = raw.winTalkChars && typeof raw.winTalkChars === "object" ? raw.winTalkChars : {};
    base.careerTagged = !!raw.careerTagged;
    base.fanTier = Math.max(0, Math.min(Data().FAN.length - 1, raw.fanTier | 0));
    ATTITUDE.forEach((k) => {
      base.attitude[k] = Math.max(0, (raw.attitude && raw.attitude[k]) | 0);
    });
    if (raw.flags && typeof raw.flags === "object") {
      Object.keys(raw.flags).forEach((k) => { if (raw.flags[k]) base.flags[k] = true; });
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

  function actNumber() {
    return Math.max(1, state.runNumber || 1) >= 3 ? "II" : "I";
  }

  function actTitle() {
    return actNumber() === "II" ? (Data().ACT2_TITLE || "Echoes") : Data().ACT_TITLE;
  }

  function ctx(run) {
    return {
      runNumber: Math.max(1, state.runNumber || 1),
      deaths: state.deaths,
      wins: state.lifetimeWins + (run && run.wins ? run.wins | 0 : 0),
      hypePeak: state.hypePeak,
      fanTier: state.fanTier,
      flags: state.flags,
      clues: state.clues,
      seenIds: state.seenIds,
      attitude: state.attitude,
      pendingDeathTalk: state.pendingDeathTalk,
      pendingWinTalk: state.pendingWinTalk,
      deathTalkChars: state.deathTalkChars || {},
      winTalkChars: state.winTalkChars || {},
      missions: state.missions,
      run: run || null,
    };
  }

  function missionGate(req, c) {
    if (!req) return true;
    const m = c.missions || state.missions;
    if (req.healerSparedMin != null && (m.healer.spared | 0) < req.healerSparedMin) return false;
    if (req.healerDonatedMin != null && (m.healer.donated | 0) < req.healerDonatedMin) return false;
    if (req.tavernIntelMin != null && (m.tavern.intel | 0) < req.tavernIntelMin) return false;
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
    if (w.cooldown != null && ch.lastBeatRun && c.runNumber - ch.lastBeatRun < w.cooldown) return false;
    if (w.requireFlag && !c.flags[w.requireFlag]) return false;
    if (w.forbidFlag && c.flags[w.forbidFlag]) return false;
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

  function showToast(title, body) {
    let root = document.getElementById("story-toast");
    if (!root) {
      root = el("div", "story-toast");
      root.id = "story-toast";
      document.body.appendChild(root);
    }
    root.replaceChildren();
    root.appendChild(el("p", "story-toast-kicker", title || "Mission"));
    if (body) root.appendChild(el("p", "story-toast-body", body));
    root.hidden = false;
    root.setAttribute("data-open", "1");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      root.hidden = true;
      root.removeAttribute("data-open");
    }, 4200);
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

  function beginCareer(run) {
    if (!state.careerTagged) {
      state.runNumber = Math.max(1, (state.runNumber | 0) + 1);
      state.careerTagged = true;
      if (!state.pendingDeathTalk) {
        state.deathTalkChars = {};
      }
      save(state);
      unlockActII();
    }
    return state;
  }

  function noteDeath() {
    state.deaths += 1;
    state.pendingDeathTalk = true;
    state.pendingWinTalk = false;
    state.deathTalkChars = {};
    state.winTalkChars = {};
    state.careerTagged = false;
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

  function currentMaraContract() {
    const contracts = Data().MARA_CONTRACTS || [];
    if (!contracts.length) return null;
    const idx = state.missions.tavern.contractIdx % contracts.length;
    const done = state.missions.tavern.contractsDone || [];
    if (done.length >= contracts.length) return null;
    for (let i = 0; i < contracts.length; i++) {
      const c = contracts[(idx + i) % contracts.length];
      if (done.indexOf(c.id) < 0) return c;
    }
    return null;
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
    t.contractIdx = (t.contractIdx + 1) % Math.max(1, (Data().MARA_CONTRACTS || []).length);
    t.intel = Math.min(6, (t.intel | 0) + 1);
    save(state);
    showToast("Mara Contract · Done", c.label + " — drunk Romans inbound tonight.");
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

  function noteBout(bout) {
    if (!bout) return;
    const runN = Math.max(1, state.runNumber || 1);
    if (runN >= 3) unlockActII();

    if (bout.won) {
      state.lifetimeWins += 1;
      state.hypePeak = Math.max(state.hypePeak, bout.hype | 0);
      state.pendingWinTalk = true;
      state.winTalkChars = {};

      /* Mercy / spare: blood false means rival lives */
      if (bout.blood === false && runN >= 3) {
        state.missions.healer.spared += 1;
        state.missions.healer.stories += 1;
        if (state.flags["mission-healer"]) {
          showToast("Clinic", "Livia patched a spared rival on your tab.");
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

      checkMaraContract(bout);
      maybeLeaderDecree(bout);
      tickBranAway();
    } else {
      state.hypePeak = Math.max(state.hypePeak, bout.hype | 0);
    }
    save(state);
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

  function clearTownHooks() {
    state.pendingDeathTalk = false;
    state.pendingWinTalk = false;
    state.deathTalkChars = {};
    state.winTalkChars = {};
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
    const smith = Data().SMITH_PIECES || [];
    const relics = Data().LEGEND_RELICS || [];
    if (smith.some((p) => p.id === id)) {
      const m = state.missions.smith;
      const ix = m.held.indexOf(id);
      if (ix >= 0) m.held.splice(ix, 1);
      if (m.returned.indexOf(id) < 0) m.returned.push(id);
      delete state.flags["hold-" + id];
      m.edge = Math.min(3, m.returned.length);
      showToast("Forge", pieceName(smith, id) + " returned. Edge +" + m.edge + ".");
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
    if (effects.flag) state.flags[effects.flag] = true;
    if (effects.flag2) state.flags[effects.flag2] = true;
    if (effects.clue && Data().CLUES[effects.clue]) state.clues[effects.clue] = true;
    if (effects.clue2 && Data().CLUES[effects.clue2]) state.clues[effects.clue2] = true;
    if (effects.missionReturn) returnMissionItem(effects.missionReturn);
    if (effects.missionYardLeave) {
      state.missions.yard.awayLeft = 2;
      state.missions.yard.leaveSigned = true;
      state.flags["bran-away"] = true;
      showToast("Yard", "Bran took the kids to the coast. Don't die while he's out.");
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
  }

  function overlay() {
    return document.getElementById("story-overlay");
  }

  function paintDialogue() {
    const root = overlay();
    if (!root || !session.beat) return;
    const beat = session.beat;
    const who = Data().CHARACTERS[beat.character];
    root.hidden = false;
    root.setAttribute("data-open", "1");
    root.replaceChildren();

    const card = el("div", "story-card");
    card.appendChild(el("p", "story-kicker", "District talk · Act " + actNumber()));
    card.appendChild(el("h2", "story-name", who.name));
    card.appendChild(el("p", "story-role", who.role + " · Bond: " + Data().BOND[state.characters[beat.character].bond]));

    const lines = el("div", "story-lines");
    const shown = beat.lines.slice(0, session.lineIndex + 1);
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
        const b = el("button", "story-btn choice", (i + 1) + " · " + choice.text);
        b.type = "button";
        b.dataset.story = "choice";
        b.dataset.idx = String(i);
        actions.appendChild(b);
      });
      actions.appendChild(el("p", "story-hint", "1 / 2 / 3 · choose · Esc close"));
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
    root.appendChild(card);
  }

  function openTalk(characterId, run) {
    const beat = pickBeat(characterId, run);
    if (!beat) return false;
    session.beat = beat;
    session.lineIndex = 0;
    session.choiceMade = false;
    session.showingReply = false;
    consumeBeat(beat);
    save(state);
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
    applyEffects(choice.effects);
    save(state);
    if (choice.reply && choice.reply.length) {
      session.showingReply = true;
      session.beat = Object.assign({}, session.beat, {
        lines: choice.reply,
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
    const root = overlay();
    if (root) {
      root.hidden = true;
      root.removeAttribute("data-open");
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
    if ((state.runNumber | 0) < 3 && !m.unlocked) return "Locked until Act II.";
    if (id === "smith") {
      return "Kit " + m.returned.length + "/3 returned · held " + m.held.length +
        (m.edge ? " · edge +" + m.edge : "");
    }
    if (id === "healer") {
      return "Donated " + m.donated + "d · spared " + m.spared +
        (m.healBoost ? " · heal +" + m.healBoost : "");
    }
    if (id === "yard") {
      if (m.awayLeft > 0) return "Away at the coast (" + m.awayLeft + " bout" + (m.awayLeft === 1 ? "" : "s") + " left).";
      if (m.returned) return "Back from the coast. Sunburned and grateful.";
      if (m.funded && m.leaveSigned) return "Leave funded & signed — talk to Bran.";
      if (m.funded) return "Funded. Need a clean win to loosen the captain.";
      return "Needs " + (Data().YARD_LEAVE_COST || 25) + "d training fee + a clean win.";
    }
    if (id === "market") {
      return "Relics " + m.returned.length + "/3 returned · held " + m.held.length;
    }
    if (id === "tavern") {
      const c = currentMaraContract();
      return "Intel " + m.intel + " · VIP bottles " + m.vipHeld +
        " · " + (c ? ("Contract: " + c.label) : "Contracts complete");
    }
    if (id === "bookie") {
      const wealth = Data().FELIX_WEALTH || [];
      const tier = Math.min(wealth.length - 1, state.fanTier | 0);
      return Data().FAN[state.fanTier] + " · " + wealth[tier];
    }
    if (id === "leader") {
      if (m.decreePosted) return "Sealed Gate Decree posted. The High Box is watching.";
      if (m.acknowledged) return "Silent acknowledgment from the High Box.";
      return "Nicknames only — The Crown, The Chair, The High Box.";
    }
    return meta.summary;
  }

  function paintLedger() {
    const root = overlay();
    if (!root) return;
    root.hidden = false;
    root.setAttribute("data-open", "ledger");
    root.replaceChildren();
    session.beat = { id: "__ledger__", character: "bookie", lines: [""], choices: [] };
    session.choiceMade = true;

    const card = el("div", "story-card ledger-card");
    card.appendChild(el("p", "story-kicker", "District Ledger · Act " + actNumber() + " · " + actTitle()));
    card.appendChild(el("h2", "story-name", "The street remembers"));
    card.appendChild(el("p", "story-role",
      "Career run " + Math.max(1, state.runNumber || 1) +
      " · Deaths " + state.deaths +
      " · Hype peak " + state.hypePeak));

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
      const ul = el("ul", "ledger-list mission-list");
      Object.keys(Data().MISSIONS || {}).forEach((id) => {
        const meta = Data().MISSIONS[id];
        const li = el("li", "mission-row");
        const who = id === "leader" ? "Leader of Rome" : (Data().CHARACTERS[meta.character] || {}).name || meta.character;
        li.appendChild(el("b", null, meta.title));
        li.appendChild(document.createTextNode(" · " + who));
        li.appendChild(el("p", "mission-progress", missionProgressLine(id)));
        ul.appendChild(li);
      });
      missions.appendChild(ul);
    }
    card.appendChild(missions);

    const bonds = el("div", "ledger-block");
    bonds.appendChild(el("h3", null, "Bonds"));
    const list = el("ul", "ledger-list");
    Object.keys(Data().CHARACTERS).forEach((id) => {
      const who = Data().CHARACTERS[id];
      const ch = state.characters[id];
      const li = el("li", null, who.name + " · " + who.role + " — " + Data().BOND[ch.bond]);
      list.appendChild(li);
    });
    bonds.appendChild(list);
    card.appendChild(bonds);

    const attitude = el("div", "ledger-block");
    attitude.appendChild(el("h3", null, "Your edge"));
    attitude.appendChild(el("p", null, ATTITUDE.map((k) => k + " " + (state.attitude[k] | 0)).join(" · ")));
    card.appendChild(attitude);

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
    root.appendChild(card);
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
    t.intel = Math.min(6, (t.intel | 0) + 1);
    state.flags["mission-tavern"] = true;
    save(state);
    showToast("VIP Bait", "Bottle poured. Tongues loosen. Intel +" + t.intel + ".");
  }

  function appendMissionActions(sheetEl, charId, run) {
    if (!sheetEl || (state.runNumber | 0) < 3) return;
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
      if (state.missions.yard.awayLeft > 0) {
        if (!sheetEl.querySelector(".mission-away")) {
          box.appendChild(el("span", "mission-away",
            "Took the kids to the coast. Don't die while I'm out."));
          sheetEl.appendChild(box);
        }
        return;
      }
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
      const line = el("div", "hub-line mission-actions");
      line.appendChild(el("span", null, "Holding: " + state.missions.smith.held.map((id) => pieceName(Data().SMITH_PIECES, id)).join(", ") + ". Talk to return."));
      sheetEl.appendChild(line);
    }

    if (charId === "market" && state.missions.market.held.length) {
      const line = el("div", "hub-line mission-actions");
      line.appendChild(el("span", null, "Relics on you: " + state.missions.market.held.map((id) => pieceName(Data().LEGEND_RELICS, id)).join(", ") + "."));
      sheetEl.appendChild(line);
    }

    if (charId === "bookie") {
      const wealth = Data().FELIX_WEALTH || [];
      const tier = Math.min(wealth.length - 1, state.fanTier | 0);
      const line = el("div", "hub-line mission-actions");
      line.appendChild(el("span", null, "Looks: " + wealth[tier]));
      sheetEl.appendChild(line);
    }
  }

  function decorateHub(dock, run, sheet) {
    if (!dock || !run) return;
    const row = dock.querySelector(".hub-row");
    if (row && !row.querySelector('[data-story-tab="bookie"]')) {
      const bookie = el("button", "hub-btn story-tab", "Bookie");
      bookie.type = "button";
      bookie.dataset.act = "open";
      bookie.dataset.arg = "bookie";
      bookie.dataset.storyTab = "bookie";
      if (hasFresh("bookie", run)) bookie.classList.add("has-talk");
      row.appendChild(bookie);

      const ledger = el("button", "hub-btn story-tab", "Ledger");
      ledger.type = "button";
      ledger.dataset.storyTab = "ledger";
      ledger.dataset.story = "ledger";
      row.appendChild(ledger);
    } else if (row) {
      const b = row.querySelector('[data-story-tab="bookie"]');
      if (b) b.classList.toggle("has-talk", hasFresh("bookie", run));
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
        const closeBtn = sheetEl.querySelector('button[data-act="close"]');
        appendMissionActions(sheetEl, "bookie", run);
        if (closeBtn && closeBtn.parentNode === sheetEl) {
          sheetEl.appendChild(closeBtn);
        }
      } else {
        sheetEl.replaceChildren();
        const who = Data().CHARACTERS.bookie;
        sheetEl.appendChild(el("h3", null, who.name + " · " + who.role));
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

    if (charId === "yard" && state.missions.yard.awayLeft > 0) {
      appendMissionActions(sheetEl, charId, run);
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
      dmg: state.missions.smith.edge | 0,
      healBoost: state.flags["clinic-boost"] ? (state.missions.healer.healBoost | 0) : (state.missions.healer.healBoost | 0),
      smithDiscount: Math.min(0.25, (state.missions.smith.returned.length | 0) * 0.08),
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
    noteHype: noteHype,
    clearTownHooks: clearTownHooks,
    clearVisitFlags: clearVisitFlags,
    hasFresh: hasFresh,
    pickBeat: pickBeat,
    hubToChar: hubToChar,
    openTalk: openTalk,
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
    bondLabel: (n) => Data().BOND[Math.max(0, Math.min(Data().BOND.length - 1, n | 0))],
    fanLabel: (n) => Data().FAN[Math.max(0, Math.min(Data().FAN.length - 1, n | 0))],
  };
})();
