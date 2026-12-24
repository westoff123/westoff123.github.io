/* Rome Wants Blood — Felix's Betting Desk & Pit Board.
   Pure data + UI + ledger. Spectator combat hooks live in game.js. */
(function () {
  "use strict";

  const WAGERS = [10, 25, 50, 100];
  const TRICKS = [
    {
      id: "dull",
      name: "Dull Enemy Blade",
      cost: 15,
      blurb: "Grind the underdog's edge. Favorite hits softer.",
      felix: "Greasing the scales? I never saw a thing.",
    },
    {
      id: "spike",
      name: "Spiked Water",
      cost: 20,
      blurb: "Opponent starts woozy — less HP, short stagger.",
      felix: "Hydration is important. Especially when I poison it.",
    },
  ];

  const BOUT_PLAYS = [
    {
      id: "back",
      name: "Back Yourself",
      blurb: "Wager on winning your next career bout. Odds flex with difficulty.",
      felix: "Belief is cute. Denarii are cuter.",
    },
    {
      id: "edge",
      name: "Buy a Shady Edge",
      blurb: "Spend before the bell for a real tilt — Slick Sand or Bribed Gatekeeper.",
      felix: "Not cheating. Consulting.",
    },
    {
      id: "dive",
      name: "Take a Dive",
      blurb: "Intentionally lose. Felix pays the refs — Mercy at 25 HP + a juicy dive purse.",
      felix: "Fall pretty. The books love a tragedy.",
    },
  ];

  const EDGE_PICKS = [
    { id: "sand", name: "Slick Sand", cost: 18, blurb: "Opponent starts slower / staggered." },
    { id: "gate", name: "Bribed Gatekeeper", cost: 22, blurb: "Start the bout with +35 Crowd Hype." },
  ];

  const POOL = [
    {
      id: "brute-swift",
      title: "Brute vs Swift",
      venue: "pit",
      a: { name: "Brutus Keg", kind: "brute", style: "hammer", feel: "Slow iron. Big swings." },
      b: { name: "Swift Calla", kind: "rusher", style: "dual", feel: "Fast feet. Thin armor." },
      line: "The stands already bet against the fat one. Make them cry.",
    },
    {
      id: "trident-shield",
      title: "Trident vs Shield",
      venue: "provincial",
      a: { name: "Neria Net", kind: "retiarius", style: "spear", feel: "Reach and snare." },
      b: { name: "Shield Max", kind: "murmillo", style: "gladius", feel: "Wall with a bad mood." },
      line: "Distance vs stubbornness. My favorite argument.",
    },
    {
      id: "grudge-varro",
      title: "Rival Grudge",
      venue: "colosseum",
      a: { name: "Lucius Varro", kind: "varro", style: "gladius", feel: "Reads you. Hates you." },
      b: { name: "Cassia the Net", kind: "retiarius", style: "spear", feel: "Yellow lanes. Bad manners." },
      line: "A grudge match. Odds are a suggestion. Blood is the invoice.",
    },
    {
      id: "beast-vet",
      title: "Beast vs Steel",
      venue: "pit",
      a: { name: "Pit Lion", kind: "lion", style: "dual", feel: "Claws. No manners." },
      b: { name: "Old Steel", kind: "veteran", style: "gladius", feel: "Patient cuts." },
      line: "Fur versus resume. Don't blink.",
    },
    {
      id: "twins-rush",
      title: "Twin Blades Night",
      venue: "provincial",
      a: { name: "Twin Lef", kind: "twin", style: "dual", feel: "Jabs like gossip." },
      b: { name: "Dash Rufus", kind: "rusher", style: "dual", feel: "All gas. No plan." },
      line: "Two blurs. One payout. I love this job.",
    },
    {
      id: "archer-murm",
      title: "Javelin vs Marble",
      venue: "colosseum",
      a: { name: "Javel Livia", kind: "archer", style: "spear", feel: "Keeps the range." },
      b: { name: "Marble Titus", kind: "murmillo", style: "gladius", feel: "Closes. Crushes." },
      line: "If he closes, she dies. If she doesn't, he does. Poetry.",
    },
  ];

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function emptyLedger() {
    return { betsWon: 0, betsLost: 0, netProfit: 0, divesTaken: 0 };
  }

  function readLedger() {
    const story = window.GS_STORY && window.GS_STORY.getState ? window.GS_STORY.getState() : null;
    const raw = story && story.betting;
    if (!raw || typeof raw !== "object") return emptyLedger();
    return {
      betsWon: Math.max(0, raw.betsWon | 0),
      betsLost: Math.max(0, raw.betsLost | 0),
      netProfit: raw.netProfit | 0,
      divesTaken: Math.max(0, raw.divesTaken | 0),
    };
  }

  function writeLedger(next) {
    if (!window.GS_STORY || !window.GS_STORY.debugSet) return;
    const clean = {
      betsWon: Math.max(0, next.betsWon | 0),
      betsLost: Math.max(0, next.betsLost | 0),
      netProfit: next.netProfit | 0,
      divesTaken: Math.max(0, next.divesTaken | 0),
    };
    window.GS_STORY.debugSet({ betting: clean });
  }

  const KIND_FALLBACK = {
    brute: { hp: 96, speed: 22 },
    prisoner: { hp: 32, speed: 26 },
    hound: { hp: 104, speed: 64 },
    boss: { hp: 250, speed: 34 },
  };

  function powerScore(side) {
    const kinds = (window.GS_CAREER && window.GS_CAREER.KINDS) || {};
    const k = kinds[side.kind] || KIND_FALLBACK[side.kind] || { hp: 80, speed: 36 };
    return (k.hp || 80) * 0.55 + (k.speed || 36) * 1.35;
  }

  function oddsPair(a, b) {
    const pa = powerScore(a);
    const pb = powerScore(b);
    const total = pa + pb || 1;
    // Decimal multipliers from inverse win probability, house edge ~8%.
    const pA = pa / total;
    const pB = pb / total;
    const edge = 0.92;
    let oddA = edge / Math.max(0.12, pA);
    let oddB = edge / Math.max(0.12, pB);
    oddA = Math.round(oddA * 100) / 100;
    oddB = Math.round(oddB * 100) / 100;
    oddA = clamp(oddA, 1.2, 4.5);
    oddB = clamp(oddB, 1.2, 4.5);
    return { a: oddA, b: oddB, favor: pa >= pb ? "a" : "b" };
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function formatOdds(n) {
    return (Math.round(n * 100) / 100).toFixed(2).replace(/\.?0+$/, "") + "x";
  }

  function rotateCard(seed) {
    const n = POOL.length;
    const start = Math.abs(seed | 0) % n;
    const out = [];
    for (let i = 0; i < 3; i++) {
      const base = POOL[(start + i) % n];
      const odds = oddsPair(base.a, base.b);
      out.push(Object.assign({}, base, { odds }));
    }
    return out;
  }

  function daySeed(run) {
    const day = (run && (run.day | 0)) || 1;
    const season = (run && (run.season | 0)) || 1;
    const wins = (run && (run.wins | 0)) || 0;
    return season * 97 + day * 13 + wins * 3;
  }

  function isFree(run) {
    // Career hub only exists after the pit gate opens — presence of a run means free.
    return !!(run && typeof run.gold === "number");
  }

  function wagerCap(run, pick) {
    const gold = (run && run.gold) | 0;
    if (pick === "MAX") return Math.max(0, gold);
    const n = pick | 0;
    return Math.max(0, Math.min(n, gold));
  }

  function boutOdds(run, fight) {
    let odd = 1.85;
    if (!fight) return odd;
    if (fight.final || fight.kind === "aelia" || fight.kind === "varro") odd = 2.2;
    else if (fight.tier === "colosseum" || fight.tier === "finals") odd = 2.0;
    else if (fight.risk === "Risky" || fight.match === "gauntlet") odd = 1.95;
    else odd = 1.65;
    if (run && run.fire) odd = Math.min(2.2, odd + 0.15);
    if (run && run.heatPending) odd = Math.min(2.2, odd + 0.1);
    return Math.round(odd * 100) / 100;
  }

  function divePurse(run, fight) {
    const base = fight && fight.purse ? fight.purse : 40;
    const pressure = window.GS_CAREER && window.GS_CAREER.pressure
      ? window.GS_CAREER.pressure(run) : 0;
    return Math.round(base * 1.35 + 20 + pressure * 8);
  }

  function activePlay(run) {
    return run && run.felixPlay && typeof run.felixPlay === "object" ? run.felixPlay : null;
  }

  function clearPlay(run) {
    if (run) delete run.felixPlay;
  }

  function setPlay(run, play) {
    if (!run) return { ok: false, msg: "No career." };
    if (activePlay(run)) return { ok: false, msg: "One play per bout. Clear it first — or fight." };
    run.felixPlay = play;
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    return { ok: true };
  }

  function placeBackYourself(run, fight, wager) {
    if (!isFree(run)) return { ok: false, msg: "Win your freedom first—dead meat can't open a tab." };
    const amount = wagerCap(run, wager);
    if (amount < 10) return { ok: false, msg: "Need at least 10 denarii to back yourself." };
    if (activePlay(run)) return { ok: false, msg: "Already have a play on your next bout." };
    const odds = boutOdds(run, fight);
    run.gold -= amount;
    const res = setPlay(run, { type: "back", wager: amount, odds: odds, fightId: fight && fight.id });
    if (!res.ok) {
      run.gold += amount;
      return res;
    }
    return {
      ok: true,
      msg: "Felix grins. “" + amount + "d on you at " + formatOdds(odds) + ". Don't die boring.”",
    };
  }

  function placeShadyEdge(run, edgeId) {
    if (!isFree(run)) return { ok: false, msg: "Win your freedom first—dead meat can't open a tab." };
    const edge = EDGE_PICKS.find((e) => e.id === edgeId);
    if (!edge) return { ok: false, msg: "Pick a real edge." };
    if (activePlay(run)) return { ok: false, msg: "Already have a play on your next bout." };
    if ((run.gold | 0) < edge.cost) return { ok: false, msg: "Not enough denarii for that grease." };
    run.gold -= edge.cost;
    const res = setPlay(run, { type: "edge", edge: edge.id, cost: edge.cost, name: edge.name });
    if (!res.ok) {
      run.gold += edge.cost;
      return res;
    }
    return { ok: true, msg: "Felix pockets " + edge.cost + "d. “" + edge.name + ". Greasing the scales.”" };
  }

  function placeDive(run, fight) {
    if (!isFree(run)) return { ok: false, msg: "Win your freedom first—dead meat can't open a tab." };
    if (activePlay(run)) return { ok: false, msg: "Already have a play on your next bout." };
    if (fight && fight.final) return { ok: false, msg: "Even Felix won't insure a Crown dive. Pick a smaller bout." };
    const purse = divePurse(run, fight);
    const res = setPlay(run, { type: "dive", purse: purse, fightId: fight && fight.id });
    if (!res.ok) return res;
    return {
      ok: true,
      msg: "Dive locked. Lose on purpose — refs paid, Mercy at 25 HP, purse +" + purse + "d. “Fall pretty.”",
    };
  }

  function cancelPlay(run) {
    const play = activePlay(run);
    if (!play) return { ok: false, msg: "Nothing to cancel." };
    if (play.type === "back" && play.wager) run.gold += play.wager | 0;
    if (play.type === "edge" && play.cost) run.gold += play.cost | 0;
    clearPlay(run);
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    return { ok: true, msg: "Felix shrugs. “Fidelity is overrated.” Play cleared." };
  }

  function settleBackYourself(run, won) {
    const play = activePlay(run);
    if (!play || play.type !== "back") return null;
    const wager = play.wager | 0;
    const odds = play.odds || 1.6;
    clearPlay(run);
    const ledger = readLedger();
    if (won) {
      const payout = Math.floor(wager * odds);
      run.gold += payout;
      ledger.betsWon += 1;
      ledger.netProfit += payout - wager;
      writeLedger(ledger);
      if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
      return { ok: true, payout: payout, profit: payout - wager, msg: "Back-yourself hits. +" + payout + "d." };
    }
    ledger.betsLost += 1;
    ledger.netProfit -= wager;
    writeLedger(ledger);
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    return { ok: true, payout: 0, profit: -wager, msg: "You ate sand. Felix keeps the " + wager + "d." };
  }

  function settleDive(run) {
    const play = activePlay(run);
    if (!play || play.type !== "dive") return null;
    const purse = play.purse | 0;
    clearPlay(run);
    run.gold += purse;
    run.hp = 25;
    const ledger = readLedger();
    ledger.divesTaken += 1;
    ledger.betsWon += 1;
    ledger.netProfit += purse;
    writeLedger(ledger);
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    return {
      ok: true,
      purse: purse,
      msg: "Dive paid. Refs bought. +" + purse + "d. Bruised at 25 HP. Felix is already counting.",
    };
  }

  function applyEdgeToFight(run, hooks) {
    const play = activePlay(run);
    if (!play || play.type !== "edge") return null;
    const edge = play.edge;
    clearPlay(run);
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    if (edge === "sand" && hooks && hooks.enemy) {
      const e = hooks.enemy;
      e.speed = Math.max(12, Math.round(e.speed * 0.72));
      e.hitstun = Math.max(e.hitstun || 0, 0.85);
      e.thinkT = Math.max(e.thinkT || 0, 1.1);
      return { id: "sand", msg: "Slick sand. They slip on the first step." };
    }
    if (edge === "gate" && hooks && typeof hooks.addHype === "function") {
      hooks.addHype(35, "bribe");
      return { id: "gate", msg: "Gatekeeper bought. Crowd already roaring (+35 Hype)." };
    }
    return { id: edge, msg: "Edge spent." };
  }

  function applyTrick(spec, trickId) {
    if (!spec || !trickId) return null;
    const trick = TRICKS.find((t) => t.id === trickId);
    if (!trick) return null;
    if (trickId === "dull") {
      spec.enemyDmgMul = 0.72;
      return trick;
    }
    if (trickId === "spike") {
      spec.enemyHpMul = 0.82;
      spec.enemyStagger = 0.9;
      return trick;
    }
    return null;
  }

  function recordPitResult(won, profit) {
    const ledger = readLedger();
    if (won) ledger.betsWon += 1;
    else ledger.betsLost += 1;
    ledger.netProfit += profit | 0;
    writeLedger(ledger);
    return ledger;
  }

  function nextGateFight(run) {
    if (!run || !window.GS_CAREER) return null;
    const list = typeof window.GS_CAREER.card === "function" ? window.GS_CAREER.card(run) : [];
    if (list && list[0]) return list[0];
    if (run.currentId) return window.GS_CAREER.fightById(run.currentId);
    const FIGHTS = window.GS_CAREER.FIGHTS || [];
    return FIGHTS.find((f) => !(run.beaten && run.beaten[f.id])) || FIGHTS[0] || null;
  }

  function buildSpectatorSpec(matchup, side, wager, trickId) {
    const pick = side === "b" ? matchup.b : matchup.a;
    const foe = side === "b" ? matchup.a : matchup.b;
    const odds = side === "b" ? matchup.odds.b : matchup.odds.a;
    const spec = {
      matchupId: matchup.id,
      title: matchup.title,
      venue: matchup.venue || "pit",
      side: side === "b" ? "b" : "a",
      wager: wager | 0,
      odds: odds,
      potential: Math.floor((wager | 0) * odds),
      fighter: Object.assign({}, pick),
      opponent: Object.assign({}, foe),
      trickId: trickId || null,
      enemyDmgMul: 1,
      enemyHpMul: 1,
      enemyStagger: 0,
      line: matchup.line,
    };
    if (trickId) applyTrick(spec, trickId);
    return spec;
  }

  function paintBookie(sheetEl, run) {
    if (!sheetEl) return;
    sheetEl.replaceChildren();
    const who = (window.GS_STORY_DATA && window.GS_STORY_DATA.CHARACTERS.bookie) || {
      name: "Felix", role: "Town Bookie", hook: "Hustler. Hype merchant.",
    };
    sheetEl.appendChild(el("h3", null, who.name + " · " + who.role));

    const ledger = readLedger();
    sheetEl.appendChild(el("p", "bet-ledger",
      "Ledger · W " + ledger.betsWon + " / L " + ledger.betsLost +
      " · Net " + (ledger.netProfit >= 0 ? "+" : "") + ledger.netProfit + "d" +
      " · Dives " + ledger.divesTaken));

    if (!isFree(run)) {
      sheetEl.appendChild(el("p", "bet-mock",
        "Felix looks you up and down. “Win your freedom first—dead meat can't open a tab.”"));
      const talk = el("button", "hub-btn primary story-talk", "Talk");
      talk.type = "button";
      talk.dataset.story = "talk";
      talk.dataset.char = "bookie";
      sheetEl.appendChild(talk);
      return;
    }

    const story = window.GS_STORY && window.GS_STORY.getState ? window.GS_STORY.getState() : null;
    const fan = window.GS_STORY_DATA && window.GS_STORY_DATA.FAN
      ? window.GS_STORY_DATA.FAN[(story && story.fanTier) | 0]
      : "Alley Whispers";
    sheetEl.appendChild(el("p", null, "Fan Club: " + fan + ". Purse: " + ((run && run.gold) | 0) + "d."));
    sheetEl.appendChild(el("p", null, who.hook + " “The pit never sleeps. Neither does my chalk.”"));

    const talkRow = el("div", "hub-line");
    const talk = el("button", "hub-btn story-talk", "Talk");
    talk.type = "button";
    talk.dataset.story = "talk";
    talk.dataset.char = "bookie";
    if (window.GS_STORY && window.GS_STORY.hasFresh && !window.GS_STORY.hasFresh("bookie", run)) {
      talk.disabled = true;
    } else if (window.GS_STORY && window.GS_STORY.hasFresh && window.GS_STORY.hasFresh("bookie", run)) {
      talk.classList.add("primary");
      talk.textContent = "Talk !";
    }
    talkRow.appendChild(talk);
    const led = el("button", "hub-btn", "Open ledger");
    led.type = "button";
    led.dataset.story = "ledger";
    talkRow.appendChild(led);
    sheetEl.appendChild(talkRow);

    /* ---- Pit Board ---- */
    sheetEl.appendChild(el("h3", "bet-section", "Felix's Pit Board"));
    sheetEl.appendChild(el("p", "bet-sub", "Live AI-vs-AI. Pick a side, grease the scales, watch the blood."));

    const card = rotateCard(daySeed(run));
    const board = el("div", "pit-board");
    card.forEach((m) => {
      const box = el("div", "pit-card");
      box.dataset.match = m.id;
      box.appendChild(el("b", null, m.title));
      box.appendChild(el("p", "pit-line", "“" + m.line + "”"));

      const row = el("div", "pit-sides");
      ["a", "b"].forEach((side) => {
        const f = m[side];
        const odd = m.odds[side];
        const btn = el("button", "hub-btn pit-side" + (m.odds.favor === side ? " fav" : ""),
          f.name + " · " + formatOdds(odd));
        btn.type = "button";
        btn.dataset.bet = "side";
        btn.dataset.match = m.id;
        btn.dataset.side = side;
        btn.title = f.feel + " · " + f.kind;
        row.appendChild(btn);
      });
      box.appendChild(row);

      const meta = el("p", "pit-meta",
        m.a.style + " vs " + m.b.style + " · " + (m.venue || "pit") +
        " · HP feel " + Math.round(powerScore(m.a)) + "/" + Math.round(powerScore(m.b)));
      box.appendChild(meta);
      board.appendChild(box);
    });
    sheetEl.appendChild(board);

    const controls = el("div", "bet-controls");
    controls.appendChild(el("p", "bet-label", "Wager"));
    const wagerRow = el("div", "hub-line bet-wagers");
    WAGERS.forEach((w) => {
      const b = el("button", "hub-btn bet-wager", w + "d");
      b.type = "button";
      b.dataset.bet = "wager";
      b.dataset.amount = String(w);
      if (((run && run.gold) | 0) < w) b.disabled = true;
      wagerRow.appendChild(b);
    });
    const maxBtn = el("button", "hub-btn bet-wager", "MAX");
    maxBtn.type = "button";
    maxBtn.dataset.bet = "wager";
    maxBtn.dataset.amount = "MAX";
    if (((run && run.gold) | 0) < 1) maxBtn.disabled = true;
    wagerRow.appendChild(maxBtn);
    controls.appendChild(wagerRow);

    controls.appendChild(el("p", "bet-label", "Dirty Bookie Trick (optional)"));
    const trickRow = el("div", "hub-line bet-tricks");
    const none = el("button", "hub-btn bet-trick is-on", "None");
    none.type = "button";
    none.dataset.bet = "trick";
    none.dataset.trick = "";
    trickRow.appendChild(none);
    TRICKS.forEach((t) => {
      const b = el("button", "hub-btn bet-trick", t.name + " · " + t.cost + "d");
      b.type = "button";
      b.dataset.bet = "trick";
      b.dataset.trick = t.id;
      b.title = t.blurb + " — " + t.felix;
      if (((run && run.gold) | 0) < t.cost) b.disabled = true;
      trickRow.appendChild(b);
    });
    controls.appendChild(trickRow);

    const pickHint = el("p", "bet-pick-hint", "Pick a fighter, a wager, then hit the bell.");
    pickHint.dataset.betHint = "1";
    controls.appendChild(pickHint);

    const go = el("button", "hub-btn primary bet-go", "Bet & Watch Live");
    go.type = "button";
    go.dataset.bet = "watch";
    go.disabled = true;
    controls.appendChild(go);
    sheetEl.appendChild(controls);

    /* ---- Your Next Bout ---- */
    sheetEl.appendChild(el("h3", "bet-section", "Your Next Bout"));
    const next = nextGateFight(run);
    const play = activePlay(run);
    if (play) {
      let label = "Active play locked.";
      if (play.type === "back") label = "Backing yourself · " + play.wager + "d @ " + formatOdds(play.odds);
      else if (play.type === "edge") label = "Shady edge · " + (play.name || play.edge);
      else if (play.type === "dive") label = "Dive locked · purse +" + play.purse + "d (Mercy @ 25 HP)";
      sheetEl.appendChild(el("p", "bet-active", label));
      const cancel = el("button", "hub-btn", "Cancel play (refund)");
      cancel.type = "button";
      cancel.dataset.bet = "cancel-play";
      sheetEl.appendChild(cancel);
    } else {
      sheetEl.appendChild(el("p", "bet-sub",
        next
          ? ("Next card: " + next.title + ". One play only — pick your hustle.")
          : "No bout on the card yet. Open the Gate, then come back."));
      BOUT_PLAYS.forEach((bp) => {
        const box = el("div", "bout-play");
        box.appendChild(el("b", null, bp.name));
        box.appendChild(el("p", null, bp.blurb));
        box.appendChild(el("p", "pit-line", "“" + bp.felix + "”"));
        if (bp.id === "back") {
          const odds = boutOdds(run, next);
          const row = el("div", "hub-line");
          [25, 50, 100].forEach((w) => {
            const b = el("button", "hub-btn", "Wager " + w + "d · " + formatOdds(odds));
            b.type = "button";
            b.dataset.bet = "bout-back";
            b.dataset.amount = String(w);
            if (((run && run.gold) | 0) < w || !next) b.disabled = true;
            row.appendChild(b);
          });
          box.appendChild(row);
        } else if (bp.id === "edge") {
          const row = el("div", "hub-line");
          EDGE_PICKS.forEach((ed) => {
            const b = el("button", "hub-btn", ed.name + " · " + ed.cost + "d");
            b.type = "button";
            b.dataset.bet = "bout-edge";
            b.dataset.edge = ed.id;
            b.title = ed.blurb;
            if (((run && run.gold) | 0) < ed.cost || !next) b.disabled = true;
            row.appendChild(b);
          });
          box.appendChild(row);
        } else if (bp.id === "dive") {
          const purse = divePurse(run, next);
          const b = el("button", "hub-btn", "Lock dive · +" + purse + "d if you lose");
          b.type = "button";
          b.dataset.bet = "bout-dive";
          if (!next || (next && next.final)) b.disabled = true;
          box.appendChild(b);
          box.appendChild(el("p", "bet-safety",
            "Safety: Felix pays the refs. A thrown bout returns you at 25 HP — career continues."));
        }
        sheetEl.appendChild(box);
      });
    }

    const close = el("button", "hub-btn", "Back to the street");
    close.type = "button";
    close.dataset.act = "close";
    sheetEl.appendChild(close);

    wireBoardState(sheetEl, run, card);
  }

  function wireBoardState(sheetEl, run, card) {
    const state = { match: null, side: null, wager: 25, trick: "" };
    const hint = sheetEl.querySelector("[data-bet-hint]");
    const go = sheetEl.querySelector("[data-bet='watch']");

    function sync() {
      sheetEl.querySelectorAll(".pit-side").forEach((b) => {
        const on = b.dataset.match === state.match && b.dataset.side === state.side;
        b.classList.toggle("is-on", on);
      });
      sheetEl.querySelectorAll(".bet-wager").forEach((b) => {
        b.classList.toggle("is-on", b.dataset.amount === String(state.wager) ||
          (state.wager === "MAX" && b.dataset.amount === "MAX"));
      });
      sheetEl.querySelectorAll(".bet-trick").forEach((b) => {
        b.classList.toggle("is-on", (b.dataset.trick || "") === (state.trick || ""));
      });
      const amount = wagerCap(run, state.wager);
      const trick = TRICKS.find((t) => t.id === state.trick);
      const trickCost = trick ? trick.cost : 0;
      const gold = (run && run.gold) | 0;
      const ready = !!(state.match && state.side && amount >= 10 && gold >= amount + trickCost);
      if (go) go.disabled = !ready;
      if (hint) {
        if (!state.match || !state.side) hint.textContent = "Pick a fighter on the board.";
        else if (amount < 10) hint.textContent = "Need at least 10 denarii on the line.";
        else if (gold < amount + trickCost) hint.textContent = "Not enough denarii for wager + trick.";
        else {
          const m = card.find((c) => c.id === state.match);
          const odd = m ? m.odds[state.side] : 1.5;
          const pot = Math.floor(amount * odd);
          hint.textContent = amount + "d → " + pot + "d potential" +
            (trick ? " · " + trick.name + " (−" + trick.cost + "d)" : "") +
            ". Felix: “" + (trick ? trick.felix : "Don't make me honest.") + "”";
        }
      }
    }

    sheetEl.onclick = (e) => {
      const btn = e.target.closest("[data-bet]");
      if (!btn || btn.disabled) return;
      const op = btn.dataset.bet;
      if (op === "side") {
        state.match = btn.dataset.match;
        state.side = btn.dataset.side;
        sync();
        e.stopPropagation();
        return;
      }
      if (op === "wager") {
        state.wager = btn.dataset.amount === "MAX" ? "MAX" : (btn.dataset.amount | 0);
        sync();
        e.stopPropagation();
        return;
      }
      if (op === "trick") {
        state.trick = btn.dataset.trick || "";
        sync();
        e.stopPropagation();
        return;
      }
      if (op === "watch") {
        e.stopPropagation();
        const m = card.find((c) => c.id === state.match);
        if (!m || !state.side) return;
        const amount = wagerCap(run, state.wager);
        const trick = TRICKS.find((t) => t.id === state.trick);
        const trickCost = trick ? trick.cost : 0;
        if (amount < 10 || ((run.gold | 0) < amount + trickCost)) return;
        const spec = buildSpectatorSpec(m, state.side, amount, state.trick || null);
        spec.trickCost = trickCost;
        if (typeof window.__GS_START_SPECTATOR === "function") {
          window.__GS_START_SPECTATOR(spec);
        }
        return;
      }
      if (op === "cancel-play") {
        e.stopPropagation();
        const res = cancelPlay(run);
        if (window.GS_STORY && window.GS_STORY.showToast) {
          window.GS_STORY.showToast("Felix", res.msg || "");
        }
        paintBookie(sheetEl, run);
        return;
      }
      if (op === "bout-back") {
        e.stopPropagation();
        const res = placeBackYourself(run, nextGateFight(run), btn.dataset.amount | 0);
        if (window.GS_STORY && window.GS_STORY.showToast) {
          window.GS_STORY.showToast("Felix", res.msg || "Nope.");
        }
        paintBookie(sheetEl, run);
        return;
      }
      if (op === "bout-edge") {
        e.stopPropagation();
        const res = placeShadyEdge(run, btn.dataset.edge);
        if (window.GS_STORY && window.GS_STORY.showToast) {
          window.GS_STORY.showToast("Felix", res.msg || "Nope.");
        }
        paintBookie(sheetEl, run);
        return;
      }
      if (op === "bout-dive") {
        e.stopPropagation();
        const res = placeDive(run, nextGateFight(run));
        if (window.GS_STORY && window.GS_STORY.showToast) {
          window.GS_STORY.showToast("Felix", res.msg || "Nope.");
        }
        paintBookie(sheetEl, run);
        return;
      }
    };

    // Default wager highlight
    if (((run && run.gold) | 0) >= 25) state.wager = 25;
    else if (((run && run.gold) | 0) >= 10) state.wager = 10;
    else state.wager = "MAX";
    sync();
  }

  function felixPayoutLine(won, profit, spec) {
    if (won) {
      const lines = [
        "Pays out. “Told you the chalk doesn't lie — today.”",
        "“Take it before I invent a fee.” +" + profit + "d.",
        "Felix fans himself with your ticket. “Beautiful violence.”",
      ];
      return lines[Math.floor(Math.random() * lines.length)];
    }
    const lines = [
      "“Busted. The sand collected. I collect too.”",
      "Felix shrugs. “Odds were a courtesy, not a promise.”",
      "“Come back when your luck learns manners.” −" + Math.abs(profit) + "d.",
    ];
    return lines[Math.floor(Math.random() * lines.length)];
  }

  function resolveSkip(spec) {
    // Weighted by inverse odds — favorite wins more often; tricks nudge.
    let pHero = 1 / Math.max(1.1, spec.odds);
    if (spec.trickId === "dull") pHero += 0.08;
    if (spec.trickId === "spike") pHero += 0.1;
    pHero = clamp(pHero, 0.18, 0.82);
    return Math.random() < pHero ? "hero" : "foe";
  }

  window.GS_BETTING = {
    WAGERS: WAGERS,
    TRICKS: TRICKS,
    BOUT_PLAYS: BOUT_PLAYS,
    EDGE_PICKS: EDGE_PICKS,
    POOL: POOL,
    emptyLedger: emptyLedger,
    readLedger: readLedger,
    writeLedger: writeLedger,
    isFree: isFree,
    formatOdds: formatOdds,
    rotateCard: rotateCard,
    paintBookie: paintBookie,
    buildSpectatorSpec: buildSpectatorSpec,
    recordPitResult: recordPitResult,
    felixPayoutLine: felixPayoutLine,
    resolveSkip: resolveSkip,
    activePlay: activePlay,
    clearPlay: clearPlay,
    settleBackYourself: settleBackYourself,
    settleDive: settleDive,
    applyEdgeToFight: applyEdgeToFight,
    nextGateFight: nextGateFight,
    boutOdds: boutOdds,
    divePurse: divePurse,
  };
})();
