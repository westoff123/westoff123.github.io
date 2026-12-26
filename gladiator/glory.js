/* Blood & Glory. The durable part of an ordinary career lives in run.glory.
   An exhibition only gets a fresh fight record and never writes a career. */
(function () {
  "use strict";

  const crowds = {
    provincial: {name:"Dock Rats", goal:"Chain 3 hits", prize:"Rose · 18 HP", gift:"rose", color:"#ff649a"},
    colosseum: {name:"Marble Gallery", goal:"Parry once or dodge twice", prize:"Laurel · Full stamina", gift:"laurel", color:"#ffdb64"},
    finals: {name:"Eclipse Cult", goal:"Land a special", prize:"Blade · 3s Frenzy", gift:"steel", color:"#65ffef"},
    /* Act V Rigged Executioner reuses finals crowd goals under dirty sand. */
    rigged: {name:"High Box Gallery", goal:"Land a special", prize:"Blade · 3s Frenzy", gift:"steel", color:"#ff2d4a"},
    street: {name:"Street Whispers", goal:"Chain 3 hits", prize:"Rose · 18 HP", gift:"rose", color:"#ff649a"},
  };

  const names = {
    iron: {label:"Iron Saint", goal:3, unit:"perfect blocks", bonus:"Heal 4 HP on each perfect block.", icon:"steel"},
    wolf: {label:"The Ripper", goal:2, unit:"bouts with a 4-hit chain", bonus:"+12% damage from the third hit of a chain.", icon:"blood"},
    star: {label:"The Headliner", goal:2, unit:"crowd dares won", bonus:"Salutes earn 15 extra Hype.", icon:"rose"},
    ghost:{label:"Deathless", goal:1, unit:"Mercy escape", bonus:"+10 maximum stamina.", icon:"mercy"},
    king: {label:"Kingslayer", goal:1, unit:"crown won", bonus:"Specials recharge 15% faster.", icon:"crown"},
  };
  // A rival repeats the read once every four moves. Every counter has the
  // ordinary windup and recovery of a move the fighter can be punished for.
  const reads = {
    block:{pattern:"shieldBash",seen:"your guard",tip:"Dodge the opening shield bash.",line:"Put that guard up again. I dare you."},
    rush:{pattern:"vetGuard",seen:"your combos",tip:"Wait out the opening guard or use a special.",line:"Three cuts in a breath. I only need to catch one."},
    roll:{pattern:"twinSweep",seen:"your footwork",tip:"Stay clear of the opening sweep.",line:"I remember where you land."},
    power:{pattern:"vetLunge",seen:"your specials",tip:"Sidestep the opening lunge.",line:"I’ll be there before you can wind up."},
    blade:{pattern:"rushFlurry",seen:"your blade",tip:"Expect two quick cuts.",line:"You got the first cut last time. My turn."},
  };
  const voices = {
    cassia:"I tied a second knot for you.",
    vitus:"See that dent? Your blade did that.",
    vela:"I kept the javelin you ducked.",
    nox:"You let me walk out. I ran straight back.",
    decimus:"I had your name carved on the stone. Shame to waste it.",
    varro:"The senators bought me a second chance. This one’s personal.",
    aelia:"They gave me my life back. Now I want the crown.",
    vesper:"They forgot to lock the gate.",
  };
  const echoMoves = {
    gladius:["shieldHook","shieldBash","vetGuard","vetCombo"],
    dual:["rushDash","rushFlurry","twinSweep","rushFlurry"],
    hammer:["bruteSlam","bossCharge","bossSlam","shieldHook"],
    spear:["trident","vetLunge","netCast","vetCombo"],
    trident:["netCast","trident","vetLunge","netCast"],
    greatsword:["bossCleave","twinSweep","bossWhirl","vetCombo"],
    curved:["rushDash","vetLunge","twinSweep","rushFlurry"],
    fists:["rushFlurry","shieldHook","rushDash","shieldBash"],
  };
  const integer = n => Math.max(0,n|0);
  const known = (table,key) => Object.prototype.hasOwnProperty.call(table,key);
  const duel = f => !!f && known(voices,f.id);

  function fresh() {
    return {bouts:0, blood:0, mercy:0, dares:0, high:0, salutes:0, settled:0, earned:0,
      ranks:{iron:0,wolf:0,star:0,ghost:0,king:0}, title:"", records:{},
      choice:null, last:null, reports:[]};
  }

  function restore(source, titles) {
    const g = fresh();
    const prev = source || {};
    for (const k of Object.keys(g)) if (typeof g[k] === "number") g[k] = integer(prev[k]);
    for (const id of Object.keys(names)) g.ranks[id] = integer(prev.ranks?.[id]);
    g.ranks.king = Math.max(g.ranks.king, integer(titles));
    if (known(names,prev.title) && g.ranks[prev.title] >= names[prev.title].goal) g.title = prev.title;
    for (const id of Object.keys(voices)) {
      const m = prev.records?.[id];
      if (!m || !known(reads,m.read)) continue;
      g.records[id] = {wins:integer(m.wins), losses:integer(m.losses), season:integer(m.season),
        order:integer(m.order), read:m.read, open:!!m.open, fallen:!!m.fallen, beaten:!!m.beaten};
    }
    g.reports = Array.isArray(prev.reports) ? prev.reports.filter(s=>typeof s==="string").slice(0,10) : [];
    if (prev.last && typeof prev.last.name === "string") g.last = prev.last;
    if (known(deals,prev.choice)) g.choice = prev.choice;
    return g;
  }

  function title(g) { return names[g.title]?.label || ""; }

  function count(n,noun) { return n+" "+noun+(n===1?"":"s"); }

  function wear(run,id) {
    const g = run.glory;
    if (!known(names,id) || g.ranks[id] < names[id].goal) return {ok:false,msg:"Earn that name in the arena."};
    g.title = id;
    return {ok:true,msg:"The announcer calls you " + title(g) + ". " + names[id].bonus};
  }

  function scout(run,f) {
    const record = run.glory.records[f.id];
    if (!record) return null;
    const read = reads[record.read];
    const voice = record.fallen ? "You took my teacher. Now face the heir." :
      !record.beaten ? "The crowd saved you last time. " + read.line :
      record.open ? voices[f.id] : read.line;
    return {record,read,voice};
  }

  function leftSeat(f) {
    return f.storyRival && window.GS_STORY?.rivalFallen?.(f.storyRival);
  }

  function returnBout(run,id) {
    const f = window.GS_CAREER.fightById(id);
    if (!duel(f) || run.crowned || !run.glory.records[id]?.open) return null;
    // A verdict still needs the booked fighter even if their seat just changed.
    if (!run.returning && leftSeat(f)) return null;
    return {...f,final:false,booked:false,side:true,kicker:"Vendetta",purse:f.purse+30,
      risk:"Return bout",tagline:"The crowd let this fighter live. Win to settle the score."};
  }

  // One decision between two settled bouts. The index is derived from the
  // saved record, so reopening the tavern doesn't reshuffle the offer.
  const deals = {
    quick:{name:"Beat the bell", desc:"Win within 35 seconds.", pay:35, fits:s=>s.seconds<=35},
    chant:{name:"Buy the front row",desc:"Open with 20 extra Hype.",hype:20},
    house:{name:"Double or dust",desc:"Stake 20. Win with at least 50% HP.",cost:20,pay:65,fits:s=>s.hp*2>=s.max},
    polish:{name:"Borrow the whetstone",desc:"+3 damage for one bout.",damage:3},
    clinic:{name:"Take the stitches",desc:"Recover up to 30 HP now.",heal:30},
    nerve:{name:"Keep your nerve",desc:"Win without using a special.",pay:45,fits:s=>!s.uses},
    omen:{name:"Follow the omen",desc:"Win with at least 70 Hype.",pay:40,fits:s=>s.hype>=70},
    crew:{name:"Pay the drummers",desc:"Spend 10. Gain 5 fans and start with +35 Hype.",cost:10,fans:5,hype:35},
    fire:{name:"Take the hot seat",desc:"Win an Under Fire bout.",pay:38,fits:s=>s.fire},
    plate:{name:"Wear the spare mail",desc:"Reduce incoming damage by 2 for one bout.",defense:2},
    dare:{name:"Play to the cheap seats",desc:"Complete your dare and win.",pay:30,fits:s=>s.dare},
    silk:{name:"Sell the story",desc:"Take 15 denarii now.",gold:15},
    hands:{name:"Break their rhythm",desc:"Win with a perfect block.",pay:42,fits:s=>s.parries>0},
    drink:{name:"Drink with the crew",desc:"Gain 4 fans and +15 stamina for one bout.",fans:4,stamina:15},
    feud:{name:"Answer the challenge",desc:"Win a Vendetta return bout.",pay:45,fits:s=>s.side},
  };
  const streets = [
    ["First bell","Juno slides a coin across the table. “The cheap seats think you’re fast. Want to put a clock on it?”","quick","chant"],
    ["Loaded scales","Gallus wants a fighter who can walk out without help. The smith offers a different kind of insurance.","house","polish"],
    ["A quiet blade","A veteran claims you’d be helpless without your special. The surgeon offers to patch you up instead.","nerve","clinic"],
    ["The drum line","The harbor crew can start a chant before you draw steel. Juno thinks you can raise the roof yourself.","omen","crew"],
    ["Ash money","A pyromancer is selling seats behind the fire line. A guard offers you the mail off his back.","fire","plate"],
    ["The street poet","A poet needs a fresh verse about a dare. She’ll also buy yesterday’s story for pocket change.","dare","silk"],
    ["Last round","The old shield instructor taps the table. “Show them a proper parry. Or sit down and share the wine.”","hands","drink"],
  ];

  function event(run) {
    const g = run.glory;
    let scene = streets[g.bouts % streets.length];
    if (g.last?.spared) scene = ["Borrowed time","A surgeon waits by the back door. Juno is already taking bets on your comeback.","clinic","quick"];
    else if (g.last?.invited) scene = ["A second knife",g.last.name + " left a blade stuck in Juno’s table. “They’re waiting in Rivals. I’ll pay for a good ending.”","feud","chant"];
    else if (g.last?.crown) scene = ["The price of a crown","Every seat sold out overnight. Gallus wants a spotless defense. The drummers just want their cut.","house","drink"];
    else if (scene.includes("fire") && !window.GS_CAREER.card(run).some(f=>f.kind!=="vesper")) scene = streets[6];
    return {name:scene[0],story:scene[1],options:scene.slice(2)};
  }

  function sign(run,arg) {
    const g = run.glory;
    const [number,id] = arg.split("/");
    if (g.choice || number !== String(g.bouts) || !event(run).options.includes(id)) return {ok:false,msg:"That offer has closed."};
    const pick = deals[id];
    if ((pick.cost||0) > run.gold) return {ok:false,msg:"Not enough denarii."};
    const max = window.GS_CAREER.hpMax(run);
    if (pick.heal && run.hp >= max) return {ok:false,msg:"You are already at full health."};
    run.gold += (pick.gold || 0) - (pick.cost || 0);
    run.hp = Math.min(max,run.hp + (pick.heal || 0));
    run.fans += pick.fans || 0;
    g.choice = id;
    return {ok:true,open:"gate",msg:"Juno · " + pick.name + ". " + pick.desc + (pick.pay ? " Win the bet for +" + pick.pay + " denarii." : "")};
  }

  function begin(run,f) {
    return {crowd:crowds[f.venue], memory:scout(run,f), choice:deals[run.glory.choice], title:run.glory.title,
      side:!!f.side, fire:!!run.fire, peak:0, uses:0, specialHits:0, evasions:0, salutes:0,
      pleased:false, chant:0, saluteCd:0};
  }

  function wager(bout,player,seconds,hype,dare) {
    const d=bout.choice;
    if (!d?.pay) return "";
    let goal;
    switch (d) {
      case deals.quick: goal=seconds>35 ? "" : "Bell · "+Math.ceil(35-seconds)+"s"; break;
      case deals.house: goal="Keep "+Math.ceil(player.hpMax/2)+" HP"; break;
      case deals.nerve: goal=bout.uses ? "" : "No specials"; break;
      case deals.omen: goal=Math.round(hype)+" / 70 Hype"; break;
      case deals.fire: goal=bout.fire ? "Under Fire" : ""; break;
      case deals.dare: goal=dare.won ? "Dare ✓" : dare.left>0 ? "Win dare" : ""; break;
      case deals.hands: goal=player.perfects ? "Parry ✓" : "Parry once"; break;
      case deals.feud: goal=bout.side ? "Vendetta" : ""; break;
    }
    return goal ? goal+" · +"+d.pay : "Bet missed";
  }

  function react(bout,action,combo) {
    if (action==="hit") bout.peak = Math.max(bout.peak,combo);
    if (action==="specialHit") bout.specialHits++;
    if (action==="dodge") bout.evasions++;
    if (bout.pleased) return false;
    if (bout.crowd===crowds.provincial && bout.peak>=3 ||
        bout.crowd===crowds.colosseum && (action==="parry" || bout.evasions>=2) ||
        bout.crowd===crowds.finals && bout.specialHits>0) {
      bout.pleased = true;
      return true;
    }
    return false;
  }

  function readStyle(s) {
    if (s.parries || s.blocks >= 3) return "block";
    if (s.combo >= 4) return "rush";
    if (s.dodges >= 2) return "roll";
    if (s.uses) return "power";
    return "blade";
  }

  function remember(g,run,f,s) {
    if (!duel(f)) return false;
    const prev = g.records[f.id];
    const invited = s.won && !s.blood && !s.side && !f.booked && !leftSeat(f);
    if (s.side && s.won) g.settled++;
    g.records[f.id] = {wins:(prev?.wins||0)+Number(s.won), losses:(prev?.losses||0)+Number(!s.won),
      open:invited || !!(s.side && !s.won), order:g.bouts, season:run.season,
      fallen:s.won && s.blood, beaten:s.won, read:readStyle(s)};
    return invited;
  }

  // Called at the final knockout, never for individual waves or sparring.
  function settle(run,f,s) {
    const g = run.glory;
    g.bouts++;
    if (s.blood) g.blood++;
    else g.mercy++;
    g.high = Math.max(g.high,s.combo);
    g.salutes += s.salutes;
    if (s.dare) g.dares++;
    const invited = remember(g,run,f,s);
    const gains = {iron:s.parries,wolf:Number(s.combo>=4),star:Number(s.dare),
      ghost:Number(!s.won && !s.blood),king:Number(s.won && !!f.final)};
    const unlocked = [];
    for (const [id,n] of Object.entries(gains)) {
      const old = g.ranks[id];
      g.ranks[id] += n;
      if (old < names[id].goal && g.ranks[id] >= names[id].goal) {
        unlocked.push(names[id].label);
        if (!g.title) g.title = id;
      }
    }
    const deal = deals[g.choice];
    const bonus = s.won && deal?.pay && deal.fits(s) ? deal.pay : 0;
    run.gold += bonus;
    g.earned += bonus;
    const receipt = deal?.pay ? deal.name + (bonus ? " +" + bonus : " missed") : deal?.name || "";
    g.choice = null;
    g.last = {name:f.title,invited,spared:!s.won && !s.blood,crown:s.won && !!f.final,unlocked,receipt};
    const log = [s.won ? "W" : "L", f.title, s.blood ? "Blood" : "Mercy",
      Math.ceil(s.seconds) + "s", s.hype + " Hype", s.combo + "×", receipt].filter(Boolean).join("  /  ");
    g.reports.unshift(log);
    g.reports.length = Math.min(g.reports.length,10);
    return {bonus,invited,unlocked,receipt};
  }

  function summary(run) {
    const g=run.glory;
    return {title:title(g),weapon:run.weapon,season:run.season,wins:run.wins,titles:run.titles,
      high:g.high,dares:g.dares,settled:g.settled,fans:run.fans,champion:run.crowned};
  }

  function champion(meta) {
    const h = meta.hall.find(x=>x.record?.champion && known(window.GS_CAREER.WEAPONS,x.record.weapon));
    // The old Hall saved a champion's name and fate, but no weapon or win count.
    const entry = h || meta.hall.find(x=>!x.record && /^Champion of Rome\b/.test(x.fate));
    if (!entry) return null;
    const weapon = window.GS_CAREER.WEAPONS[h ? h.record.weapon : "arena"];
    return {id:"echo",kind:"veteran",echo:weapon.style,title:entry.name,kicker:"Hall of Legends",
      sub:h ? weapon.name+" · "+count(h.record.wins,"win") : "Archived champion · Loaned gladius",
      venue:"finals",match:"duel",tip:"Watch for a change of rhythm at half health."};
  }

  window.GS_GLORY = {crowds,names,reads,echoMoves,deals,fresh,restore,title,count,wear,scout,returnBout,
    event,sign,begin,wager,react,settle,summary,champion};
})();
