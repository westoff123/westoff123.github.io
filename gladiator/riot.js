/* Rome Wants Blood • Riot Run. Daily lineups and drafts are shared across devices.
   The fighter and draft live only for the attempt. Career and Legend saves stay separate. */
(function () {
  "use strict";
  const RECORD = "rwb-riot-v1";
  const Favors = window.GS_FAVORS;
  const Armory = window.GS_ARMORY;
  // Exhibition keeps its original four buttons. Riot borrows the full smith's
  // catalog, including rival steel, without looking up ownership or blueprints.
  const exhibitionWeapons = [["arena","Gladius"],["dual","Dual daggers"],["spear","Spear"],["hammer","War hammer"]];
  const weapons = Object.values(Armory.weapons);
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
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const pick = n => Math.floor(random() * n);
    const ids = new Set();
    const cards = rounds.map(([pool, hazard], index) => {
      const candidates = pool.filter(id => !ids.has(id));
      const id = candidates[pick(candidates.length)];
      ids.add(id);
      const card = window.GS_CAREER.fightById(id);
      return { ...card, storyRival:null, hazard, venue: "riot", kicker: "Riot " + (index + 1) + "/5", sub: hazards[hazard], final: false };
    });
    cards.push({id:"vesper", title:"Vesper the Unchained", kind:"vesper", kicker:"Riot 5/5", match:"champion",
      hazard:"eclipse", venue:"riot", sub:hazards.eclipse, tip:"Dodge the rush. Punish the recovery. Expect double cuts in phase two."});
    const deck = boons.slice();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      [deck[i],deck[j]] = [deck[j],deck[i]];
    }
    // Draw after shuffling the original perks, so the existing UTC lineup
    // remains stable. Exclude all prior offers, even the ones passed over.
    const draw = {favors:[]};
    for (let round=1;round<cards.length;round++) {
      const offers = Favors.offer(draw,random);
      draw.favors.push(...offers);
      draw.favorOffer = [];
    }
    return { day, cards, deck, favorDeck:draw.favors, round:0, score:0, dares:0, perks:[],
      saves:0, streak:0, peak:0, time:0, testing:false };
  }

  function start(state, weapon, test) {
    if (!Object.hasOwn(Armory.weapons,weapon)) return null;
    state.testing = !!test;
    const gold = test ? Math.max(0,test.gold | 0) : 0;
    const run = window.GS_CAREER.createRun({name:"Riot",hp:100,gold});
    state.hp = run.hp;
    run.weapon = weapon;
    if (!run.locker.weapon.includes(weapon)) run.locker.weapon.push(weapon);
    if (test) {
      state.round = Math.max(0,Math.min(state.cards.length-1,test.round | 0));
      state.startRound = state.round;
      if (test.previous?.opponent === state.cards[state.round].id) state.previous = test.previous;
      if (Object.hasOwn(Armory.refits,test.refit)) run.refits[weapon] = test.refit;
      run.favors = test.favors;
      Favors.normalize(run);
    }
    return run;
  }

  function draft(state) {
    const index = (state.round - 1) * 3;
    return {perks:state.deck.slice(index,index+3),favors:state.favorDeck.slice(index,index+3)};
  }

  function choose(state,run,id) {
    if (state.testing || state.round < 1 || state.round >= state.cards.length ||
        state.perks.length + run.favors.length !== state.round-1) return false;
    const picks = draft(state);
    if (picks.favors.includes(id) && !run.favors.includes(id)) {
      run.favors.push(id);
    } else if (picks.perks.some(p=>p[0]===id)) {
      state.perks.push(id);
      if (id === "surge") state.hp = Math.min(130,state.hp + 40);
    } else return false;
    return true;
  }

  // The purse exists only in this attempt. Report the starting balance so
  // replaying a test uses exactly the same Heavy Purse and Good Credit tiers.
  function settle(state,run,won,dare,stats,seconds) {
    // Each attempt has its own dare, including a rematch after Mercy.
    if (dare) state.dares++;
    const bonuses = won ? Favors.rewards(run,dare) : [];
    const extra = bonuses.reduce((sum,[,value])=>sum+value,0);
    state.last = { round:state.round, opponent:state.cards[state.round].id, weapon:run.weapon,
      refit:run.refits[run.weapon] || "standard", favors:run.favors.slice(),
      gold:run.gold, seconds, damage:stats.dealt, taken:stats.taken,
      biggest:stats.biggest || 0, bonuses, won };
    if (won) run.gold += 40 + extra;
    return extra;
  }

  function testBuild(state,run,fromResult) {
    const last = fromResult && state.last;
    return {weapon:run.weapon, refit:run.refits[run.weapon] || "standard", favors:run.favors.slice(),
      round:last ? last.round : state.round, gold:last ? last.gold : run.gold,
      previous:last || state.previous};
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
  function award(state, blood, hp, hype, clock, dare, extra = 0) {
    state.streak = blood ? state.streak + 1 : 0;
    const speed = Math.max(0, 300 - Math.floor(clock * 10));
    const points = 500 + extra + Math.round(hype) * 3 + Math.ceil(hp) + speed +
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
  window.GS_RIOT = { daily, weapons, exhibitionWeapons, start, draft, choose, settle, testBuild,
    records, award, champion, patterns, attack, hazards };
})();
