/* Rome Wants Blood — narrative engine + dialogue / ledger UI.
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
      activeBeatId: null,
      lineIndex: 0,
      choiceMade: false,
    };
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
      run: run || null,
    };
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
    if (w.attitude) {
      for (const k of Object.keys(w.attitude)) {
        if ((c.attitude[k] | 0) < (w.attitude[k] | 0)) return false;
      }
    }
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
    return !!pickBeat(characterId, run);
  }

  function hubToChar(hubId) {
    const list = Data().CHARACTERS;
    for (const id of Object.keys(list)) {
      if (list[id].hub === hubId) return id;
    }
    return null;
  }

  function beginCareer(run) {
    if (!state.careerTagged) {
      state.runNumber = Math.max(1, (state.runNumber | 0) + 1);
      state.careerTagged = true;
      /* Fresh free life: reactive death lines wait for a career death. */
      if (!state.pendingDeathTalk) {
        state.deathTalkChars = {};
      }
      save(state);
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

  function noteWin(run, hype) {
    state.lifetimeWins += 1;
    state.hypePeak = Math.max(state.hypePeak, hype | 0);
    state.pendingWinTalk = true;
    state.winTalkChars = {};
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
    card.appendChild(el("p", "story-kicker", "District talk · Act " + Data().ACT));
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

  function paintLedger() {
    const root = overlay();
    if (!root) return;
    root.hidden = false;
    root.setAttribute("data-open", "ledger");
    root.replaceChildren();
    session.beat = { id: "__ledger__", character: "bookie", lines: [""], choices: [] };
    session.choiceMade = true;

    const card = el("div", "story-card ledger-card");
    card.appendChild(el("p", "story-kicker", "District Ledger · Act " + Data().ACT + " · " + Data().ACT_TITLE));
    card.appendChild(el("h2", "story-name", "The street remembers"));
    card.appendChild(el("p", "story-role",
      "Career run " + Math.max(1, state.runNumber || 1) +
      " · Deaths " + state.deaths +
      " · Hype peak " + state.hypePeak));

    const fan = el("div", "ledger-block");
    fan.appendChild(el("h3", null, "Fan Club"));
    fan.appendChild(el("p", null, Data().FAN[state.fanTier] + (state.flags["fanclub-born"] ? "" : " · Not founded yet")));
    card.appendChild(fan);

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
      clues.appendChild(el("p", "dim", "Nothing solid yet. Survive. Listen. Run 3+ wakes the echoes."));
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
      const close = el("button", "hub-btn", "Back to the street");
      close.type = "button";
      close.dataset.act = "close";
      sheetEl.appendChild(close);
      return;
    }

    const charId = hubToChar(sheet);
    if (!charId) return;
    if (sheetEl.querySelector(".story-talk-row")) return;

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

  function debugSet( partial ) {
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

  window.GS_STORY = {
    KEY: KEY,
    load: load,
    save: save,
    reload: reload,
    getState: getState,
    beginCareer: beginCareer,
    noteDeath: noteDeath,
    noteWin: noteWin,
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
    bondLabel: (n) => Data().BOND[Math.max(0, Math.min(Data().BOND.length - 1, n | 0))],
    fanLabel: (n) => Data().FAN[Math.max(0, Math.min(Data().FAN.length - 1, n | 0))],
  };
})();
