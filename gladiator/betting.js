/* Rome Wants Blood — Felix's Betting Desk & Pit Board.
   Pure data + UI + ledger. Spectator combat hooks live in game.js. */
(function () {
  "use strict";

  const HOUSE_WAGER_CAP_BASE = 60;
  const HOUSE_WAGER_CAP_ACT4 = 250;
  const PIT_BETS_PER_BOUT = 2;
  const DIVE_COOLDOWN_BOUTS = 3;
  const DIVE_PURSE_MIN = 75;
  const DIVE_PURSE_MAX = 100;
  const FIX_PURSE_FALLBACK = 520;

  const WAGERS_BASE = [10, 25, 40, 60];
  const WAGERS_ACT4 = [25, 60, 120, 250];

  function storyFlags() {
    const story = window.GS_STORY && window.GS_STORY.getState ? window.GS_STORY.getState() : null;
    return (story && story.flags) || {};
  }

  function bookieWho() {
    if (window.GS_STORY && typeof window.GS_STORY.characterWho === "function") {
      return window.GS_STORY.characterWho("bookie");
    }
    return (window.GS_STORY_DATA && window.GS_STORY_DATA.CHARACTERS.bookie) || {
      name: "Felix", role: "Town Bookie", hook: "Hustler. Hype merchant.",
    };
  }

  function houseCapLifted() {
    if (window.GS_STORY && typeof window.GS_STORY.houseCapLifted === "function") {
      return !!window.GS_STORY.houseCapLifted();
    }
    const f = storyFlags();
    return !!(f["house-cap-lifted"] || f["act4-fix-done"]);
  }

  function houseWagerCap() {
    if (houseCapLifted()) {
      const data = window.GS_STORY_DATA;
      return (data && data.HOUSE_CAP_ACT4 | 0) || HOUSE_WAGER_CAP_ACT4;
    }
    return HOUSE_WAGER_CAP_BASE;
  }

  function wagerTiers() {
    return houseCapLifted() ? WAGERS_ACT4.slice() : WAGERS_BASE.slice();
  }

  // Quote at the counter, save the quoted price on the ticket. A later
  // conversation or change of bookie must never reprice an existing bet.
  function terms() {
    const st=window.GS_STORY?.getState?.() || {};
    const tone=window.GS_DISTRICT?.personality(st)?.id;
    const leash=st.bookieIdentity==="felix-leashed";
    const cassius=st.bookieIdentity==="cassius";
    return {
      odds:(leash ? .10 : cassius ? -.05 : 0)+(tone==="greedy" ? .15 : 0),
      cost:(leash ? -4 : cassius ? 3 : 0)-(tone==="pragmatic" ? 3 : 0),
      dive:(cassius ? 6 : 0)+(tone==="greedy" ? 8 : 0),
      line:(leash ? "Felix owes you. +0.10× on wins, 4d off edges." :
        cassius ? "Cassius takes 0.05× off wins and 3d extra for edges. Falls pay 6d more." :
        "One ticket per bout. Cancel before the bell for a full refund.")+
        (tone==="greedy" ? " Greedy · +0.15× on wins, +8d for a fall." :
        tone==="pragmatic" ? " Pragmatic · 3d off edges." : "")
    };
  }
  const edgePrice=edge=>Math.max(1,edge.cost+terms().cost);
  function fixPurse() {
    const data = window.GS_STORY_DATA;
    return ((data && data.FIX_PURSE | 0) || FIX_PURSE_FALLBACK)+terms().dive;
  }

  function fixReady() {
    if (window.GS_STORY && typeof window.GS_STORY.fixReady === "function") {
      return !!window.GS_STORY.fixReady();
    }
    const f = storyFlags();
    return !!(f["felix-fix-accepted"] && !f["act4-fix-done"]);
  }

  const TRICKS = [
    {
      id: "dull",
      name: "Dull Enemy Blade",
      cost: 10,
      blurb: "Favorite's edge goes soft. Big swing for cheap grease.",
      felix: "Ten denarii of honesty. Don't tell the chalk.",
      winNudge: 0.16,
    },
    {
      id: "spike",
      name: "Spiked Water",
      cost: 12,
      blurb: "Opponent starts woozy — less HP, longer stagger.",
      felix: "Hydration is important. Especially when I poison it.",
      winNudge: 0.18,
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
      blurb: "Intentionally lose. The bookie pays the refs — Mercy at 25 HP + a modest dive purse.",
      felix: "Fall pretty. Save the big dive for when Rome actually calls.",
    },
  ];

  const EDGE_PICKS = [
    { id: "sand", name: "Slick Sand", cost: 18, blurb: "Opponent starts slower / staggered." },
    { id: "gate", name: "Bribed Gatekeeper", cost: 22, blurb: "Start the bout with +35 Crowd Hype." },
  ];

  const CONDITIONS = [
    { id: "fresh", label: "Fresh", mul: 1.1, tip: "Slept. Ate. Dangerous." },
    { id: "bruised", label: "Bruised", mul: 0.86, tip: "Still limping from yesterday." },
    { id: "hot", label: "Hot Streak", mul: 1.2, tip: "Crowd already chanting the name." },
    { id: "sluggish", label: "Sluggish", mul: 0.8, tip: "Heavy feet. Cheap wine." },
  ];

  const STYLE_EDGES = {
    "dual|hammer": { side: "a", label: "Fast vs Heavy", tip: "Speed cuts circles around iron." },
    "hammer|dual": { side: "b", label: "Fast vs Heavy", tip: "Speed cuts circles around iron." },
    "spear|gladius": { side: "a", label: "Reach Advantage", tip: "Trident owns the first step." },
    "gladius|spear": { side: "b", label: "Reach Advantage", tip: "Trident owns the first step." },
    "gladius|dual": { side: "a", label: "Shield Counter", tip: "Shield eats flurries for breakfast." },
    "dual|gladius": { side: "b", label: "Shield Counter", tip: "Shield eats flurries for breakfast." },
    "spear|hammer": { side: "a", label: "Keepaway", tip: "Reach before the cleave lands." },
    "hammer|spear": { side: "b", label: "Keepaway", tip: "Reach before the cleave lands." },
  };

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

  const CALLS = {
    crit: [
      "Felix: “That’s a ledger entry with teeth!”",
      "Felix: “Clean through! The chalk just blushed.”",
      "Felix: “Somebody’s ticket just grew a spine.”",
    ],
    block: [
      "Felix: “Shield says no. Crowd says louder.”",
      "Felix: “Caught it cold. Beautiful manners.”",
      "Felix: “That’s how you keep a payout breathing.”",
    ],
    combo: [
      "Felix: “Chain’s cooking — don’t look away!”",
      "Felix: “They’re painting the sand. I love this job.”",
      "Felix: “Combo tax. Payable in blood.”",
    ],
    comeback: [
      "Felix: “From the brink! Tear up the first ticket!”",
      "Felix: “From the brink. The books hate this.”",
      "Felix: “Underdog heartbeat. Feel that?”",
    ],
    upset: [
      "Felix: “Upset brewing. I can smell the refunds.”",
      "Felix: “Favorite’s wobbling. Smile wider.”",
      "Felix: “If this lands, I’m raising drink prices.”",
    ],
    heavy: [
      "Felix: “Heavy! The stands felt that one.”",
      "Felix: “Iron meeting meat. Classic.”",
    ],
    low: [
      "Felix: “Both on fumes. Somebody finish the math.”",
      "Felix: “Last breath left. Don’t blink.”",
    ],
  };

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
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
    const story=window.GS_STORY;
    if (!story?.getState || !story.save) return;
    const state=story.getState();
    state.betting={
        betsWon: Math.max(0, next.betsWon | 0),
        betsLost: Math.max(0, next.betsLost | 0),
        netProfit: next.netProfit | 0,
        divesTaken: Math.max(0, next.divesTaken | 0),
    };
    story.save(state);
  }

  function ensureHouse(run) {
    if (!run) return;
    if (run.pitBetsLeft == null) run.pitBetsLeft = PIT_BETS_PER_BOUT;
    if (run.diveCooldown == null) run.diveCooldown = 0;
    run.pitBetsLeft = clamp(run.pitBetsLeft | 0, 0, PIT_BETS_PER_BOUT);
    run.diveCooldown = Math.max(0, run.diveCooldown | 0);
  }

  function pitBetsLeft(run) {
    ensureHouse(run);
    return run ? run.pitBetsLeft | 0 : 0;
  }

  function consumePitBet(run) {
    ensureHouse(run);
    if (!run || (run.pitBetsLeft | 0) <= 0) return false;
    run.pitBetsLeft -= 1;
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    return true;
  }

  function resetPitBets(run) {
    if (!run) return;
    run.pitBetsLeft = PIT_BETS_PER_BOUT;
    if ((run.diveCooldown | 0) > 0) run.diveCooldown -= 1;
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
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

  function pickCondition(seed, offset) {
    const i = Math.abs((seed * 17 + offset * 31) | 0) % CONDITIONS.length;
    return CONDITIONS[i];
  }

  function styleEdge(a, b) {
    return STYLE_EDGES[a.style + "|" + b.style] || null;
  }

  function scoutMatchup(base, seed) {
    const condA = pickCondition(seed, 1);
    const condB = pickCondition(seed, 2);
    const edge = styleEdge(base.a, base.b);
    const a = Object.assign({}, base.a, {
      condition: condA.label,
      condId: condA.id,
      condMul: condA.mul,
    });
    const b = Object.assign({}, base.b, {
      condition: condB.label,
      condId: condB.id,
      condMul: condB.mul,
    });
    let trueA = powerScore(a) * condA.mul;
    let trueB = powerScore(b) * condB.mul;
    let matchupLabel = a.style + " vs " + b.style;
    if (edge) {
      matchupLabel = edge.label;
      if (edge.side === "a") trueA *= 1.14;
      else trueB *= 1.14;
    }
    // Soft posted odds: mild vig, under-prices condition swings so scouting pays.
    const pubA = powerScore(a) * (0.92 + condA.mul * 0.08);
    const pubB = powerScore(b) * (0.92 + condB.mul * 0.08);
    const pubTotal = pubA + pubB || 1;
    const vig = 0.98;
    let oddA = vig / Math.max(0.14, pubA / pubTotal);
    let oddB = vig / Math.max(0.14, pubB / pubTotal);
    oddA = clamp(Math.round(oddA * 100) / 100, 1.25, 3.8);
    oddB = clamp(Math.round(oddB * 100) / 100, 1.25, 3.8);

    const trueTotal = trueA + trueB || 1;
    const pTrueA = trueA / trueTotal;
    const valueSide = (pTrueA * oddA > (1 - pTrueA) * oddB) ? "a" : "b";
    const valueFighter = valueSide === "a" ? a : b;
    const other = valueSide === "a" ? b : a;
    const tips = [];
    if (condA.mul !== condB.mul) {
      tips.push(valueFighter.name + " looks " + valueFighter.condition.toLowerCase() +
        " while " + other.name + " is " + other.condition.toLowerCase() + ".");
    }
    if (edge) tips.push(edge.tip);
    tips.push(bookieWho().name+" slips: “Smart money’s sniffing " + valueFighter.name + ".”");
    const scoutTip = tips[Math.abs(seed) % tips.length];

    return {
      a, b,
      odds: { a: oddA, b: oddB, favor: pubA >= pubB ? "a" : "b" },
      trueP: { a: pTrueA, b: 1 - pTrueA },
      matchupLabel,
      scoutTip,
      valueSide,
    };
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
      const scout = scoutMatchup(base, seed + i * 19);
      out.push(Object.assign({}, base, scout));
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
    return !!(run && typeof run.gold === "number");
  }

  function houseWagerMax(run) {
    return Math.min(houseWagerCap(), (run && run.gold) | 0);
  }

  function wagerCap(run, pick) {
    const max = houseWagerMax(run);
    if (pick === "MAX") return Math.max(0, max);
    return Math.max(0, Math.min(pick | 0, max));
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
    odd+=terms().odds;
    if (quintusOddsEdge()) odd=Math.min(3.2,odd*1.18);
    return Math.round(odd * 100) / 100;
  }

  function divePurse(run, fight) {
    const base = fight && fight.purse ? fight.purse : 40;
    const pressure = window.GS_CAREER && window.GS_CAREER.pressure
      ? window.GS_CAREER.pressure(run) : 0;
    const raw = Math.round(base * 0.9 + 50 + pressure * 4);
    return clamp(raw, DIVE_PURSE_MIN, DIVE_PURSE_MAX)+terms().dive;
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

  function quintusOddsEdge() {
    if (window.GS_STORY && window.GS_STORY.missionBonus) {
      try { return !!window.GS_STORY.missionBonus().oddsHacker; } catch (err) { return false; }
    }
    const f = storyFlags();
    return !!(f["quintus-odds-hacker"] || f["perk-odds-hacker"]);
  }

  function placeBackYourself(run, fight, wager) {
    if (!isFree(run)) return { ok: false, msg: "Win your freedom first—dead meat can't open a tab." };
    fight=window.GS_CAREER.card(run).find(f=>f.id===fight?.id);
    if (!fight)
      return {ok:false,msg:"Pick a bout on the current card."};
    const amount = wagerCap(run, wager);
    if (amount < 10) return { ok: false, msg: "Need at least 10 denarii to back yourself." };
    if (activePlay(run)) return { ok: false, msg: "Already have a play on your next bout." };
    const odds = boutOdds(run, fight);
    const hacked = quintusOddsEdge();
    run.gold -= amount;
    const res = setPlay(run, { type: "back", wager: amount, odds: odds, fightId: fight && fight.id, quintusEdge: hacked });
    if (!res.ok) {
      run.gold += amount;
      return res;
    }
    return {
      ok: true,
      msg: hacked
        ? "Quintus tipped the live line. “" + amount + "d on you at " + formatOdds(odds) + ". Geometry pays.”"
        : bookieWho().name+" grins. “" + amount + "d on you at " + formatOdds(odds) + ". Don't die boring.”",
    };
  }

  function placeShadyEdge(run, edgeId, fight=nextGateFight(run)) {
    if (!isFree(run)) return { ok: false, msg: "Win your freedom first—dead meat can't open a tab." };
    fight=window.GS_CAREER.card(run).find(f=>f.id===fight?.id);
    if (!fight)
      return {ok:false,msg:"Pick a bout on the current card."};
    const edge = EDGE_PICKS.find((e) => e.id === edgeId);
    if (!edge) return { ok: false, msg: "Pick a real edge." };
    if (activePlay(run)) return { ok: false, msg: "Already have a play on your next bout." };
    const cost=edgePrice(edge);
    if ((run.gold | 0) < cost) return { ok: false, msg: "Not enough denarii for that grease." };
    run.gold -= cost;
    const res = setPlay(run, { type: "edge", edge: edge.id, cost, name: edge.name, fightId:fight.id });
    if (!res.ok) {
      run.gold += cost;
      return res;
    }
    return { ok: true, msg: bookieWho().name+" pockets " + cost + "d. “" + edge.name + ". Greasing the scales.”" };
  }

  function placeDive(run, fight) {
    if (!isFree(run)) return { ok: false, msg: "Win your freedom first—dead meat can't open a tab." };
    fight=window.GS_CAREER.card(run).find(f=>f.id===fight?.id);
    if (!fight)
      return {ok:false,msg:"Pick a bout on the current card."};
    ensureHouse(run);
    if (activePlay(run)) return { ok: false, msg: "Already have a play on your next bout." };
    if (fight.final || fight.id.startsWith("act5-")) return { ok: false, msg: "The House won't insure a Crown dive. Pick a smaller bout." };
    const isFix = fixReady();
    if (!isFix && (run.diveCooldown | 0) > 0) {
      return {
        ok: false,
        msg: bookieWho().name+" waves you off. “Dive window closed — " + run.diveCooldown +
          " bout" + (run.diveCooldown === 1 ? "" : "s") + " left. The big payday’s still coming.”",
      };
    }
    if (isFix) {
      const purse = fixPurse();
      const res = setPlay(run, {
        type: "dive", fix: true, purse: purse, fightId: fight && fight.id,
      });
      if (!res.ok) return res;
      return {
        ok: true,
        msg: "The Fix locked. Lose on purpose — crowd screams for blood, the Chair demands mercy, purse +" +
          purse + "d. “Fall pretty. Cash ugly. Cap dies tonight.”",
      };
    }
    const purse = divePurse(run, fight);
    const res = setPlay(run, { type: "dive", purse: purse, fightId: fight && fight.id });
    if (!res.ok) return res;
    return {
      ok: true,
      msg: "Dive locked. Lose on purpose — refs paid, Mercy at 25 HP, purse +" + purse +
        "d. “Modest rescue. The big job comes later.”",
    };
  }

  function cancelPlay(run) {
    const play = activePlay(run);
    if (!play) return { ok: false, msg: "Nothing to cancel." };
    if (play.type === "back" && play.wager) run.gold += play.wager | 0;
    if (play.type === "edge" && play.cost) run.gold += play.cost | 0;
    clearPlay(run);
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    return { ok: true, msg: bookieWho().name+" shrugs. “Fidelity is overrated.” Play cleared." };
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
      if (window.GS_STORY && window.GS_STORY.noteBet) {
        window.GS_STORY.noteBet(odds >= 2.2 ? "won-underdog" : "won");
      }
      return { ok: true, payout: payout, profit: payout - wager, msg: "Back-yourself hits. +" + payout + "d." };
    }
    ledger.betsLost += 1;
    ledger.netProfit -= wager;
    writeLedger(ledger);
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    if (window.GS_STORY && window.GS_STORY.noteBet) window.GS_STORY.noteBet("busted");
    return { ok: true, payout: 0, profit: -wager, msg: "You ate sand. "+bookieWho().name+" keeps the " + wager + "d." };
  }

  function settleDive(run) {
    const play = activePlay(run);
    if (!play || play.type !== "dive") return null;
    const isFix = !!play.fix;
    const purse = isFix ? (play.purse | 0 || fixPurse()) : (play.purse | 0);
    clearPlay(run);
    run.gold += purse;
    run.hp = 25;
    run.diveCooldown = isFix ? 0 : DIVE_COOLDOWN_BOUTS;
    const ledger = readLedger();
    ledger.divesTaken += 1;
    ledger.betsWon += 1;
    ledger.netProfit += purse;
    writeLedger(ledger);
    if (window.GS_CAREER && window.GS_CAREER.saveRun) window.GS_CAREER.saveRun(run);
    if (isFix && window.GS_STORY && window.GS_STORY.completeFixDive) {
      window.GS_STORY.completeFixDive({ purse: purse });
      if (window.GS_STORY.noteBet) window.GS_STORY.noteBet("fix");
      return {
        ok: true,
        purse: purse,
        fix: true,
        msg: "The Chair signed your reprieve before the bell. The guards pull you out at 25 HP. +" + purse +
          "d. House cap cracked open — high-roller tickets are live.",
      };
    }
    if (window.GS_STORY && window.GS_STORY.noteBet) window.GS_STORY.noteBet("dive");
    return {
      ok: true,
      purse: purse,
      msg: "Dive paid. Refs bought. +" + purse + "d. Bruised at 25 HP. Next dive in " +
        DIVE_COOLDOWN_BOUTS + " bouts — the big score’s still upstairs.",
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
      spec.enemyDmgMul = 0.55;
      return trick;
    }
    if (trickId === "spike") {
      spec.enemyHpMul = 0.7;
      spec.enemyStagger = 1.25;
      return trick;
    }
    return null;
  }

  function recordPitResult(won, profit, meta) {
    const ledger = readLedger();
    if (won) ledger.betsWon += 1;
    else ledger.betsLost += 1;
    ledger.netProfit += profit | 0;
    writeLedger(ledger);
    if (window.GS_STORY && window.GS_STORY.noteBet) {
      if (!won) window.GS_STORY.noteBet("busted");
      else if (meta && meta.underdog) window.GS_STORY.noteBet("won-underdog");
      else window.GS_STORY.noteBet("won");
    }
    return ledger;
  }

  const selections=new WeakMap();
  function nextGateFight(run) {
    if (!run || !window.GS_CAREER) return null;
    const list = typeof window.GS_CAREER.card === "function" ? window.GS_CAREER.card(run) : [];
    const id=activePlay(run)?.fightId || selections.get(run);
    return list.find(f=>f.id===id) || list[0] || null;
  }

  function trueHeroWinP(spec) {
    let p = 0.5;
    if (spec && spec.trueP != null) p = spec.trueP;
    else if (spec && spec.odds) p = 1 / Math.max(1.15, spec.odds);
    const trick = TRICKS.find((t) => t.id === (spec && spec.trickId));
    if (trick) p += trick.winNudge || 0;
    return clamp(p, 0.12, 0.88);
  }

  function buildSpectatorSpec(matchup, side, wager, trickId) {
    const pick = side === "b" ? matchup.b : matchup.a;
    const foe = side === "b" ? matchup.a : matchup.b;
    const odds = side === "b" ? matchup.odds.b : matchup.odds.a;
    const trueP = side === "b" ? matchup.trueP.b : matchup.trueP.a;
    const spec = {
      matchupId: matchup.id,
      title: matchup.title,
      venue: matchup.venue || "pit",
      side: side === "b" ? "b" : "a",
      wager: wager | 0,
      odds: odds,
      trueP: trueP,
      potential: Math.floor((wager | 0) * odds),
      fighter: Object.assign({}, pick),
      opponent: Object.assign({}, foe),
      trickId: trickId || null,
      enemyDmgMul: 1,
      enemyHpMul: 1,
      enemyStagger: 0,
      line: matchup.line,
      scoutTip: matchup.scoutTip,
      matchupLabel: matchup.matchupLabel,
    };
    if (trickId) applyTrick(spec, trickId);
    return spec;
  }

  function commentaryLine(kind) {
    const bag = CALLS[kind] || CALLS.heavy;
    return bag[Math.floor(Math.random() * bag.length)].replace(/^Felix/,bookieWho().name);
  }

  function paintBookie(sheetEl, run) {
    if (!sheetEl) return;
    ensureHouse(run);
    sheetEl.replaceChildren();
    const who = bookieWho();
    sheetEl.appendChild(el("h3", null, who.name + " · " + who.role));

    const ledger = readLedger();
    sheetEl.appendChild(el("p", "bet-ledger",
      "Ledger · W " + ledger.betsWon + " / L " + ledger.betsLost +
      " · Net " + (ledger.netProfit >= 0 ? "+" : "") + ledger.netProfit + "d" +
      " · Dives " + ledger.divesTaken));

    if (!isFree(run)) {
      sheetEl.appendChild(el("p", "bet-mock",
        who.name + " looks you up and down. “Win your freedom first—dead meat can't open a tab.”"));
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
    const flags = (story && story.flags) || {};
    const act4 = !!flags["act4"];
    const act5 = !!flags["act5"] || !!flags["act5-crowned"];
    const act3 = !!flags["act3"];
    const payday = !!flags["felix-payday-tease"];
    const fixOn = fixReady();
    const highRoller = houseCapLifted();
    const cap = houseWagerCap();
    const storyState = story;
    const wealth = (window.GS_STORY_DATA && (
      (storyState && (storyState.bookieIdentity === "cassius" || flags["bookie-cassius"]))
        ? window.GS_STORY_DATA.FELIX_WEALTH_CASSIUS
        : (storyState && (storyState.bookieIdentity === "felix-leashed" || storyState.bookieIdentity === "felix-zeroed" ||
            flags["felix-fate-leash"] || flags["felix-fate-zero"]))
          ? window.GS_STORY_DATA.FELIX_WEALTH_LEASHED
          : window.GS_STORY_DATA.FELIX_WEALTH
    )) || (window.GS_STORY_DATA && window.GS_STORY_DATA.FELIX_WEALTH);
    if (act5) {
      sheetEl.appendChild(el("p", "bet-act3-header bet-act5-header",
        "The Crown — " + who.name + " still takes tickets under new management."));
      sheetEl.appendChild(el("p", "bet-act3-tease bet-act5-tease",
        flags["felix-fate-pit"] || flags["bookie-cassius"]
          ? "“Previous guy made a bad bet. I don’t. Read the board.”"
          : flags["felix-fate-leash"]
            ? "“Leash looks good on me. Odds look better on you.”"
            : flags["felix-fate-zero"]
              ? "“Zeroed out. Climbing. Blind tickets still feed me.”"
              : flags["felix-betrayed"]
                ? "“Crown’s watching. I’m still selling volume until judgment.”"
                : "“Crown chalk. Don’t get sentimental.”"));
    } else if (act4) {
      const looks = wealth
        ? wealth[Math.min(wealth.length - 1, Math.max(wealth.length - 1, (story.fanTier | 0)))]
        : "High-roller silk. Untouchable grin.";
      sheetEl.appendChild(el("p", "bet-act3-header bet-act4-header",
        "The Fix — " + looks));
      sheetEl.appendChild(el("p", "bet-act3-tease bet-act4-tease",
        flags["felix-betrayed"]
          ? "“Crown bout’s already sold upstairs. Don’t look shocked — shock is for people who can’t count.”"
          : highRoller
            ? "“Cap’s dead. House max " + cap + "d. Top-tier steel is finally in your price range.”"
            : fixOn
              ? "“The Fix is locked in talk. Lock the dive below — fall pretty, Chair mercy, purse that kills the " + HOUSE_WAGER_CAP_BASE + "d joke.”"
              : "“Talk to me about The Fix. Once-in-a-lifetime. Then we break the house.”"));
    } else if (act3) {
      const looks = wealth
        ? wealth[Math.min(wealth.length - 1, Math.max(3, (story.fanTier | 0)))]
        : "Palace perfume. Senator rings. No shame.";
      sheetEl.appendChild(el("p", "bet-act3-header",
        who.name+" · " + looks));
      sheetEl.appendChild(el("p", "bet-act3-tease", payday
        ? "“Once-in-a-lifetime payday’s almost here — the kind that blows the " + HOUSE_WAGER_CAP_BASE + "d house cap to smithereens.”"
        : "“Dining with palace officials. Don’t look shocked — shock is for people who can’t count.”"));
    }
    sheetEl.appendChild(el("p", null, "Fan Club: " + fan + ". Purse: " + ((run && run.gold) | 0) + "d."));
    sheetEl.appendChild(el("p", null, who.hook + (act4
      ? (highRoller
        ? " “High-roller desk. Blind tickets still feed me — bigger now.”"
        : " “Read the board. The Fix owns the real job.”")
      : act3
        ? " “Read the board. The real job’s upstairs — later.”"
        : " “Read the board. Blind tickets feed me.”")));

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
    const left = pitBetsLeft(run);
    sheetEl.appendChild(el("h3", "bet-section", who.name + "'s Pit Board"));
    sheetEl.appendChild(el("p", "bet-house",
      left + "/" + PIT_BETS_PER_BOUT + " BETS LEFT THIS BOUT · house max " + cap + "d" +
      (highRoller ? " · HIGH ROLLER" : "")));
    sheetEl.appendChild(el("p", "bet-sub", highRoller
      ? "“House max " + cap + "d. Two tickets a bout. Finally funding something like a retirement.”"
      : act4
        ? (fixOn
          ? "“" + HOUSE_WAGER_CAP_BASE + "d dies tonight if you fall pretty. Lock The Fix below.”"
          : "“House limit's still " + HOUSE_WAGER_CAP_BASE + "d — until The Fix lands.”")
        : act3
          ? (payday
            ? "“" + HOUSE_WAGER_CAP_BASE + "d cap’s a joke we’re about to retire. Keep surviving till the big dive.”"
            : "“House limit's still " + HOUSE_WAGER_CAP_BASE + "d — for now. Palace wine tastes like future odds.”")
          : "“House limit's " + HOUSE_WAGER_CAP_BASE + "d and two tickets a bout, champ—I'm not funding your retirement till we pull a real job.”"));
    sheetEl.appendChild(el("p", "bet-sub", "Scout the tells. Soft odds. Dirty tricks that actually swing."));

    const locked = left <= 0;
    if (locked) {
      sheetEl.appendChild(el("p", "bet-mock",
        "Board's closed till you fight your own bout. “Two tickets. Then earn the next card.”"));
    }

    const card = rotateCard(daySeed(run));
    const board = el("div", "pit-board");
    card.forEach((m) => {
      const box = el("div", "pit-card" + (locked ? " locked" : ""));
      box.dataset.match = m.id;
      box.appendChild(el("b", null, m.title));
      box.appendChild(el("p", "pit-line", "“" + m.line + "”"));

      const scoutRow = el("div", "pit-scout");
      scoutRow.appendChild(el("span", "cond", m.a.name + " · " + m.a.condition));
      scoutRow.appendChild(el("span", "cond", m.b.name + " · " + m.b.condition));
      box.appendChild(scoutRow);
      box.appendChild(el("p", "pit-matchup", m.matchupLabel));
      box.appendChild(el("p", "pit-tip", "Scout Tip: " + m.scoutTip));

      const row = el("div", "pit-sides");
      ["a", "b"].forEach((side) => {
        const f = m[side];
        const odd = m.odds[side];
        const value = m.valueSide === side;
        const btn = el("button",
          "hub-btn pit-side" + (m.odds.favor === side ? " fav" : "") + (value ? " value" : ""),
          f.name + " · " + formatOdds(odd) + (value ? " ★" : ""));
        btn.type = "button";
        btn.dataset.bet = "side";
        btn.dataset.match = m.id;
        btn.dataset.side = side;
        btn.title = f.feel + " · " + f.condition + " · " + f.kind;
        if (locked) btn.disabled = true;
        row.appendChild(btn);
      });
      box.appendChild(row);
      board.appendChild(box);
    });
    sheetEl.appendChild(board);

    const controls = el("div", "bet-controls");
    controls.appendChild(el("p", "bet-label", "Wager (house max " + cap + "d)"));
    const wagerRow = el("div", "hub-line bet-wagers");
    wagerTiers().forEach((w) => {
      const b = el("button", "hub-btn bet-wager", w + "d");
      b.type = "button";
      b.dataset.bet = "wager";
      b.dataset.amount = String(w);
      if (locked || ((run && run.gold) | 0) < w) b.disabled = true;
      wagerRow.appendChild(b);
    });
    const maxBtn = el("button", "hub-btn bet-wager", "MAX");
    maxBtn.type = "button";
    maxBtn.dataset.bet = "wager";
    maxBtn.dataset.amount = "MAX";
    if (locked || houseWagerMax(run) < 1) maxBtn.disabled = true;
    wagerRow.appendChild(maxBtn);
    controls.appendChild(wagerRow);

    controls.appendChild(el("p", "bet-label", "Dirty Bookie Trick (optional — swings hard, costs little)"));
    const trickRow = el("div", "hub-line bet-tricks");
    const none = el("button", "hub-btn bet-trick is-on", "None");
    none.type = "button";
    none.dataset.bet = "trick";
    none.dataset.trick = "";
    if (locked) none.disabled = true;
    trickRow.appendChild(none);
    TRICKS.forEach((t) => {
      const b = el("button", "hub-btn bet-trick", t.name + " · " + t.cost + "d");
      b.type = "button";
      b.dataset.bet = "trick";
      b.dataset.trick = t.id;
      b.title = t.blurb + " — " + t.felix;
      if (locked || ((run && run.gold) | 0) < t.cost) b.disabled = true;
      trickRow.appendChild(b);
    });
    controls.appendChild(trickRow);

    const pickHint = el("p", "bet-pick-hint", locked
      ? "Fight your own bout to refresh the board."
      : "Pick a scouted side, a wager, then hit the bell.");
    pickHint.dataset.betHint = "1";
    controls.appendChild(pickHint);

    const go = el("button", "hub-btn primary bet-go", "Bet & Watch Live");
    go.type = "button";
    go.dataset.bet = "watch";
    go.disabled = true;
    controls.appendChild(go);
    sheetEl.appendChild(controls);

    const desk=el("section","personal-book");
    talkRow.after(desk);
    paintPersonalBook(desk,run,highRoller,fixOn);

    const close = el("button", "hub-btn", "Back to the street");
    close.type = "button";
    close.dataset.act = "close";
    sheetEl.appendChild(close);

    wireBoardState(sheetEl, run, card, locked);
  }

  function paintPersonalBook(sheetEl,run,highRoller,fixOn) {
    sheetEl.appendChild(el("h3", "bet-section", "Your Next Bout"));
    const next = nextGateFight(run);
    const play = activePlay(run);
    if (play) {
      let label = "Active play locked.";
      if (play.type === "back") label = "Backing yourself · " + play.wager + "d @ " + formatOdds(play.odds);
      else if (play.type === "edge") label = "Shady edge · " + (play.name || play.edge);
      else if (play.type === "dive") {
        label = play.fix
          ? ("THE FIX locked · purse +" + play.purse + "d · High Box mercy on fall")
          : ("Dive locked · purse +" + play.purse + "d (Mercy @ 25 HP)");
      }
      const target=play.fightId ? window.GS_CAREER.fightById(play.fightId) : next;
      sheetEl.appendChild(el("p", "bet-active", (target?.title || "Card changed")+" · "+label));
      if(play.fix) sheetEl.appendChild(el("p","bet-safety","The Chair sealed a reprieve. A fall leaves 25 HP. Win and you forfeit the hush money."));
      const gate=el("button","hub-btn primary","Go to the Gate");
      gate.type="button"; gate.dataset.act="open"; gate.dataset.arg="gate";
      sheetEl.appendChild(gate);
      const cancel = el("button", "hub-btn", "Cancel play (refund)");
      cancel.type = "button";
      cancel.dataset.bet = "cancel-play";
      sheetEl.appendChild(cancel);
    } else {
      if(!next) {
        sheetEl.appendChild(el("p","bet-sub","No bouts available. You can still bet on the Pit Board below."));
        return;
      }
      const choices=el("div","hub-line");
      window.GS_CAREER.card(run).forEach(f=>{
        const btn=el("button","hub-btn",f.title);
        btn.type="button";
        btn.setAttribute("aria-pressed",String(f.id===next.id));
        btn.addEventListener("click",()=>{
          selections.set(run,f.id);
          sheetEl.replaceChildren();
          paintPersonalBook(sheetEl,run,highRoller,fixOn);
          sheetEl.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
        });
        choices.appendChild(btn);
      });
      sheetEl.append(choices,el("p","bet-sub",terms().line));
      const offers=fixOn ? [...BOUT_PLAYS].reverse() : BOUT_PLAYS;
      offers.forEach((bp) => {
        const box = el("details", "bout-play");
        const isFixDive = bp.id === "dive" && fixOn;
        box.open=isFixDive || (!fixOn && bp.id==="back");
        box.appendChild(el("summary", null, isFixDive ? "The Fix · Rigged Dive" : bp.name));
        box.appendChild(el("p", null, isFixDive
          ? "The Chair signed a reprieve for this bout. Lose and guards pull you out alive at 25 HP. Win and you defy the House, forfeit the dive purse and keep your fight winnings."
          : bp.blurb));
        box.appendChild(el("p", "pit-line", "“" + (isFixDive
          ? "Fall pretty. Cash ugly. Cap dies tonight."
          : bp.felix) + "”"));
        if (bp.id === "back") {
          const odds = boutOdds(run, next);
          const row = el("div", "hub-line");
          const backTiers = highRoller ? [60, 120, 250] : [25, 40, 60];
          backTiers.forEach((w) => {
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
            const b = el("button", "hub-btn", ed.name + " · " + edgePrice(ed) + "d");
            b.type = "button";
            b.dataset.bet = "bout-edge";
            b.dataset.edge = ed.id;
            b.title = ed.blurb;
            if (((run && run.gold) | 0) < edgePrice(ed) || !next) b.disabled = true;
            row.appendChild(b);
          });
          box.append(row,el("p","bet-safety",EDGE_PICKS.map(e=>e.name+" · "+e.blurb).join(" / ")));
        } else if (bp.id === "dive") {
          const purse = fixOn ? fixPurse() : divePurse(run, next);
          const cool = fixOn ? 0 : (run.diveCooldown | 0);
          const b = el("button", "hub-btn" + (fixOn ? " primary" : ""), cool > 0
            ? ("Dive cooling (" + cool + " left)")
            : (fixOn
              ? ("Lock The Fix · +" + purse + "d + High Box mercy")
              : ("Lock dive · +" + purse + "d if you lose")));
          b.type = "button";
          b.dataset.bet = "bout-dive";
          if (!next || (next && next.final) || cool > 0) b.disabled = true;
          box.appendChild(b);
          box.appendChild(el("p", "bet-safety", fixOn
            ? "Safety: crowd wants blood — Chair demands mercy @ 25 HP. Purse +" + purse +
              "d. Lifts the " + HOUSE_WAGER_CAP_BASE + "d house cap to " + HOUSE_WAGER_CAP_ACT4 + "d."
            : ("The referee stops the bout at 25 HP. Complete " + DIVE_COOLDOWN_BOUTS + " other bouts before your next dive.")));
        }
        sheetEl.appendChild(box);
      });
    }

  }

  function wireBoardState(sheetEl, run, card, locked) {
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
      const betsOk = pitBetsLeft(run) > 0;
      const ready = !locked && betsOk && !!(state.match && state.side && amount >= 10 && gold >= amount + trickCost);
      if (go) go.disabled = !ready;
      if (hint) {
        if (locked || !betsOk) hint.textContent = "No tickets left. Fight your career bout to refresh.";
        else if (!state.match || !state.side) hint.textContent = "Pick a scouted fighter on the board.";
        else if (amount < 10) hint.textContent = "Need at least 10 denarii on the line.";
        else if (gold < amount + trickCost) hint.textContent = "Not enough denarii for wager + trick.";
        else {
          const m = card.find((c) => c.id === state.match);
          const odd = m ? m.odds[state.side] : 1.5;
          const pot = Math.floor(amount * odd);
          const value = m && m.valueSide === state.side;
          hint.textContent = amount + "d → " + pot + "d potential" +
            (value ? " · scout value ★" : "") +
            (trick ? " · " + trick.name + " (−" + trick.cost + "d)" : "") +
            ". "+bookieWho().name+": “" + (trick ? trick.felix : (m && m.scoutTip) || "Don't make me honest.") + "”";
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
        if (pitBetsLeft(run) <= 0) {
          if (window.GS_STORY) window.GS_STORY.showToast(bookieWho().name, "Two tickets a bout. Fight first.");
          return;
        }
        const m = card.find((c) => c.id === state.match);
        if (!m || !state.side) return;
        const amount = wagerCap(run, state.wager);
        const trick = TRICKS.find((t) => t.id === state.trick);
        const trickCost = trick ? trick.cost : 0;
        if (amount < 10 || ((run.gold | 0) < amount + trickCost)) return;
        if (amount > houseWagerCap()) return;
        const spec = buildSpectatorSpec(m, state.side, amount, state.trick || null);
        spec.trickCost = trickCost;
        if (typeof window.__GS_START_SPECTATOR === "function") {
          window.__GS_START_SPECTATOR(spec);
        }
        return;
      }
      if (["cancel-play","bout-back","bout-edge","bout-dive"].includes(op)) {
        e.stopPropagation();
        const next=nextGateFight(run);
        const res=op==="cancel-play" ? cancelPlay(run)
          : op==="bout-back" ? placeBackYourself(run,next,btn.dataset.amount | 0)
          : op==="bout-edge" ? placeShadyEdge(run,btn.dataset.edge,next)
          : placeDive(run,next);
        if(res.ok) sheetEl.dispatchEvent(new CustomEvent("ticket-change",{bubbles:true}));
        window.GS_STORY?.showToast(bookieWho().name,res.msg || "Nope.");
      }
    };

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
        bookieWho().name+" fans himself with your ticket. “Beautiful violence.”",
        "“Scout paid. Trick paid. I'm almost proud.”",
      ];
      return lines[Math.floor(Math.random() * lines.length)];
    }
    const lines = [
      "“Busted. The sand collected. I collect too.”",
      bookieWho().name+" shrugs. “Odds were a courtesy, not a promise.”",
      "“Come back when your luck learns manners.” −" + Math.abs(profit) + "d.",
    ];
    return lines[Math.floor(Math.random() * lines.length)];
  }

  function resolveSkip(spec) {
    return Math.random() < trueHeroWinP(spec) ? "hero" : "foe";
  }

  window.GS_BETTING = {
    get HOUSE_WAGER_CAP() { return houseWagerCap(); },
    HOUSE_WAGER_CAP_BASE: HOUSE_WAGER_CAP_BASE,
    HOUSE_WAGER_CAP_ACT4: HOUSE_WAGER_CAP_ACT4,
    houseWagerCap: houseWagerCap,
    houseCapLifted: houseCapLifted,
    fixReady: fixReady,
    fixPurse: fixPurse,
    wagerTiers: wagerTiers,
    PIT_BETS_PER_BOUT: PIT_BETS_PER_BOUT,
    get WAGERS() { return wagerTiers(); },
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
    trueHeroWinP: trueHeroWinP,
    commentaryLine: commentaryLine,
    activePlay: activePlay,
    clearPlay: clearPlay,
    settleBackYourself: settleBackYourself,
    settleDive: settleDive,
    placeDive, placeBackYourself, placeShadyEdge, cancelPlay, edgePrice,
    applyEdgeToFight: applyEdgeToFight,
    nextGateFight: nextGateFight,
    boutOdds: boutOdds,
    divePurse: divePurse,
    ensureHouse: ensureHouse,
    pitBetsLeft: pitBetsLeft,
    consumePitBet: consumePitBet,
    resetPitBets: resetPitBets,
  };
})();
