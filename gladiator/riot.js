/* Rome Wants Blood • Riot Run. Daily lineups and drafts are shared across devices.
   The fighter and draft live only for the attempt. Career and Legend saves stay separate. */
(function () {
  "use strict";
  const RECORD = "rwb-riot-v1";
  const weapons = [
    ["arena", "Gladius", "Shield Bash", "Stun at close range", "#6de8ff"],
    ["dual", "Dual daggers", "Blade Flurry", "Three quick strikes", "#ff569e"],
    ["spear", "Spear", "Lunge and Sweep", "Thrust at range and sweep the flanks", "#9bf7bc"],
    ["hammer", "War hammer", "Armor Break", "Stagger and crack armor", "#ffcb51"],
  ];
  const boons = [
    ["red", "Blood pact", "Heal 3 HP on each clean hit.", "heart"],
    ["spark", "Third strike", "Every third combo hit deals double damage.", "bolt"],
    ["lung", "Iron lungs", "Gain 35 maximum stamina.", "wind"],
    ["thorn", "Barbed steel", "All attacks gain 4 damage.", "sword"],
    ["plate", "Scrap armor", "Take 3 less damage per hit.", "shield"],
    ["flash", "Flash step", "Move 20% faster. Dodges cost half stamina.", "wind"],
    ["fever", "Fever pitch", "Start each round with 50 Hype.", "flame"],
    ["fury", "Deadly encore", "Specials recharge 40% faster and hit 25% harder.", "bolt"],
    ["surge", "Second wind", "Gain 30 max HP and heal 40 HP now.", "heart"],
    ["counter", "Payback", "Perfect blocks heal 12 HP and refill stamina.", "shield"],
    ["rage", "Last stand", "Below half health, deal 60% more damage.", "flame"],
    ["rush", "Blood rush", "Reaching Frenzy restores 24 HP.", "heart"],
  ];
  const rounds = [
    [["nox","vela","cassia"], "duel"],
    [["lion","gauntlet","vitus"], "volley"],
    [["brothers","gauntlet","lion"], "shock"],
    [["varro","decimus","aelia"], "volley"],
  ];
  const hazards = {
    duel: "Take the floor. Win the crowd.",
    volley: "Firebombs from the stands. Leave the red targets.",
    shock: "Shockwaves pulse from the center. Dodge through the ring.",
    eclipse: "Three phases. Watch for firebombs and shockwaves.",
  };
  function daily(day = new Date().toISOString().slice(0, 10)) {
    let seed = Math.floor(Date.parse(day) / 86400000);
    function pick(n) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return Math.floor(seed / 4294967296 * n);
    }
    const ids = new Set();
    const cards = rounds.map(([pool, hazard], index) => {
      const candidates = pool.filter(id => !ids.has(id));
      const id = candidates[pick(candidates.length)];
      ids.add(id);
      const card = window.GS_CAREER.fightById(id);
      return { ...card, hazard, venue: "riot", kicker: "Riot " + (index + 1) + "/5", sub: hazards[hazard], final: false };
    });
    cards.push({id:"vesper", title:"Vesper the Unchained", kind:"vesper", kicker:"Riot 5/5", match:"champion",
      hazard:"eclipse", venue:"riot", sub:hazards.eclipse, tip:"Dodge the rush. Punish the recovery. Expect double cuts in phase two."});
    const deck = boons.slice();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      [deck[i],deck[j]] = [deck[j],deck[i]];
    }
    return { day, cards, deck, round:0, score:0, dares:0, perks:[], saves:0, streak:0, peak:0, time:0 };
  }

  function records(day, score) {
    let data;
    try { data = JSON.parse(localStorage.getItem(RECORD)); } catch (_) { /* local storage may be unavailable */ }
    const best = Math.max(0, data?.best | 0);
    const today = data?.day === day ? Math.max(0, data.today | 0) : 0;
    if (score === undefined) return { today, best };
    const next = { day, best:Math.max(best, score), today:Math.max(today, score) };
    try { localStorage.setItem(RECORD, JSON.stringify(next)); } catch (_) { /* score still shows on the results screen */ }
    return { ...next, high:score > today };
  }

  // Each successful bout scores once. A Mercy rematch cannot farm the same points.
  function award(state, blood, hp, hype, clock, dare) {
    if (dare) state.dares++;
    state.streak = blood ? state.streak + 1 : 0;
    const speed = Math.max(0, 300 - Math.floor(clock * 10));
    const points = 500 + Math.round(hype) * 3 + Math.ceil(hp) + speed +
      (dare ? 250 : 0) + state.streak * 100 + (state.round === 4 ? 1000 : 0);
    state.score += points;
    return points;
  }

  const champion = { sprite:"boss", hp:310, speed:37, r:10, prefer:32, think:0.38,
    weapon:{ len:26, thick:2, color:"#ff4294", edge:"#12060c", jagged:true } };
  function cut(windup, arc, damage, color) {
    return [
      {t:windup,tag:"windup",track:windup * 0.6,flare:0.18,cock:1,armor:0.55,
        telegraph:{shape:"cone",range:43,arc,color}},
      {t:0.14,tag:"strike",hit:{shape:"cone",range:43,arc,dmg:damage,blockStam:18,kb:90,stagger:0.65,hitstun:0.22}},
    ];
  }
  const patterns = {
    kingCut:{superArmor:true,phases:[...cut(0.7,2.6,18,"#ffd36d"),{t:0.72,tag:"recover"}]},
    kingDouble:{superArmor:true,phases:[...cut(0.55,1.9,11,"#ffa626"),...cut(0.42,3.5,18,"#ff597f"),{t:0.8,tag:"recover"}]},
    kingRush:{superArmor:true,phases:[
      {t:0.82,tag:"windup",track:0.35,flare:0.19,armor:0.35,telegraph:{shape:"lane",width:26,length:106,color:"#ff356d"}},
      {t:0.36,tag:"strike",move:270,armor:0.5,hit:{shape:"circle",range:13,persist:true,dmg:23,guardbreak:true,blockDmg:13,kb:135,hitstun:0.25,stagger:0.8}},
      {t:0.95,tag:"recover"},
    ]},
    kingSlam:{superArmor:true,phases:[
      {t:0.9,tag:"windup",armor:0.45,flare:0.19,telegraph:{shape:"circle",range:47,color:"#ff4586"}},
      {t:0.16,tag:"strike",hit:{shape:"circle",range:47,guardbreak:true,blockDmg:10,dmg:24,kb:150,hitstun:0.28,stagger:0.8}},
      {t:0.95,tag:"recover"},
    ]},
  };
  function attack(e,distance) {
    const moves = e.stage === 3 ? ["kingRush","kingDouble","kingSlam","kingDouble"] :
      e.stage === 2 ? ["kingSlam","kingRush","kingDouble"] : ["kingCut","kingRush","kingCut"];
    const move = moves[e.turn++ % moves.length];
    return distance > 52 && e.lastPat !== "kingRush" ? "kingRush" : move;
  }
  // Pixel emblems for the armory and the draft. Each path uses a 24-square grid.
  const icons = {
    arena:"M3 8L12 4 21 8V14L17 19 12 22 7 19 3 14ZM6 10V14L12 19V7Z",
    spear:"M10 2H14V11H18V7H16L20 2 23 7H21V14H14V23H10V14H3V7H1L4 2 8 7H6V11H10Z",
    dual:"M1 1L7 3 16 13 18 11 20 13 18 15 23 20 20 23 15 18 13 20 11 18 13 16 3 7ZM23 1L21 7 16 11 13 8 17 3ZM4 12L11 19 9 21 7 19 3 23 1 21 5 17 2 14Z",
    hammer:"M8 2H22V13H18V11L14 7 4 22 1 19 12 5H8Z",
    heart:"M2 5H5V3H9V5H11V7H13V5H15V3H19V5H22V12H20V15H17V18H14V21H10V18H7V15H4V12H2Z",
    bolt:"M13 1H21L14 10H20L5 24 10 14H4Z",
    wind:"M2 6H14V3H19V5H21V9H2ZM6 11H23V15H6ZM1 17H16V21H1Z",
    sword:"M22 2L21 9 11 17 14 20 12 22 8 18 4 23 1 20 6 15 2 11 4 9 7 12 16 3Z",
    flame:"M10 1L17 6 17 11 20 8 22 14 20 19 16 22 13 22 15 17 12 11 9 17 11 22 7 22 3 18 2 12 7 6 7 11 10 8Z",
  };
  function panel(state, view, odds) {
    const el = id => document.getElementById(id);
    const pick = view === "weapon";
    const draft = view === "draft";
    const retry = view === "mercy";
    const clear = view === "champion";
    const finished = clear || view === "blood";
    const record = records(state.day, finished ? state.score : undefined);
    const next = state.cards[state.round];
    const screen = el("panel-riot");
    screen.dataset.view = view;
    el("riot-tag").textContent = "Riot Run   /   " + state.day + " UTC";
    el("riot-title").textContent = pick ? "Choose your steel" : draft ? "Claim a power" :
      retry ? "Mercy!" : clear ? "King of the pit" : "Blood!";
    const board = "Today’s best " + record.today + "   ·   All-time " + record.best;
    el("riot-copy").textContent = pick ? "Five bouts. Four upgrades. One daily card. Your career stays safe." :
      draft ? "Next up  /  " + next.title + ". " + hazards[next.hazard] :
      retry ? "The crowd wants a rematch. Try this bout again with 45 HP and your powers." :
      (clear ? "Vesper falls. " : "Fell to " + next.title + ". ") +
      (record.high ? "New daily best! " : "") + board;
    const track = el("riot-track");
    track.replaceChildren();
    for (const [i, card] of state.cards.entries()) {
      const stop = document.createElement("span");
      stop.textContent = (i < state.round ? "✓ " : i + 1 + "  ") + card.title;
      if (i < state.round) stop.className = "cleared";
      if (i === state.round) stop.className = "current";
      track.appendChild(stop);
    }
    const entries = pick ? weapons : draft ? state.deck.slice(3 * (state.round - 1), 3 * state.round) :
      [[retry ? "retry" : "replay", retry ? "Fight again" : "New attempt", "", "bolt"]];
    const choices = el("riot-choices");
    choices.replaceChildren();
    entries.forEach(([key,name,desc,detail,color], i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.choice = key;
      button.style.setProperty("--accent", color || ["#ffe04e","#ff599d","#62ecdf"][i]);
      const icon = pick ? key : detail;
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="' +
        (icons[icon] || icons.arena) + '"/></svg><b>' + name + '</b>' +
        (desc ? '<span>' + desc + '</span>' : '') + (pick ? '<small>' + detail + '</small>' : '');
      if (pick) {
        const art = window.GS_ASSETS?.portrait((key === "arena" ? "gladius" : key) + "0");
        if (art) button.firstElementChild.replaceWith(art);
      }
      choices.appendChild(button);
    });
    el("riot-build").textContent = pick ? board + "  ·  Refreshes at midnight UTC" :
      (odds ? odds + "\n" : "") + state.score + " PTS  ·  " + state.dares + " dares  ·  " +
      (finished ? "Best combo ×" + state.peak + "  ·  " + Math.floor(state.time) + "s" : state.hp + " HP") +
      (state.perks.length ? "\n" + state.perks.map(id=>boons.find(x=>x[0]===id)[1]).join("  /  ") : "");
    el("btn-riot-back").textContent = draft || retry ? "End run" : "Title";
    screen.scrollTop = 0;
  }
  window.GS_RIOT = { panel, daily, weapons, records, award, champion, patterns, attack, hazards };
})();
