/* Favors of Rome. A career owns IDs. Per-bout charges belong to the fighter
   and foe snapshots so a checkpoint can resume a roll, burn or last stand. */
(function () {
  "use strict";

  const patrons = {
    kaeso: "Kaeso", livia: "Livia", bran: "Bran",
    nix: "Nix", mara: "Mara", felix: "Felix",
  };
  const rarities = ["Common", "Rare", "Epic", "Legendary"];
  const powers = {};
  function add(patron, rank, id, name, text) {
    powers[id] = { patron, rank, id, name, text };
  }

  add("kaeso", 0, "edge", "Honed Edge", "Your first weapon hit on each enemy deals 45% more damage.");
  add("kaeso", 0, "tongs", "Light Tongs", "Your special costs 6 less stamina.");
  add("kaeso", 1, "brand", "Firebrand", "Special hits ignite foes for 12 damage over 3s. Hitting again refreshes the burn.");
  add("kaeso", 1, "split", "Split Rivets", "Basic attacks pierce half the damage reduction from armor and bracing.");
  add("kaeso", 2, "bellows", "Feed the Forge", "Each basic hit cuts 0.35s from your special cooldown.");
  add("kaeso", 3, "anvil", "Anvil Chorus", "Every third weapon hit on the same foe deals 8 extra damage and ignites them for 12 over 3s.");

  add("livia", 0, "breath", "Deep Breaths", "Recover stamina 25% faster while resting or moving.");
  add("livia", 0, "stitch", "Fresh Stitches", "Heal 6 HP at the start of each bout.");
  add("livia", 1, "pulse", "Bloodletting", "Each critical hit heals you for 4 HP.");
  add("livia", 1, "salts", "Smelling Salts", "Recover from hitstun, snares and sand blindness in half the time.");
  add("livia", 2, "triage", "Triage", "Once per bout, survive a hit at 40% HP or less to heal 15 HP.");
  add("livia", 3, "last", "Borrowed Breath", "Once per bout, a lethal blow leaves you with 12 HP and 1.2s of invulnerability.");

  add("bran", 0, "brace", "Planted Feet", "Holding guard and blocking ordinary hits cost half as much stamina.");
  add("bran", 0, "patience", "Patient Steel", "Your counter window lasts 0.45s longer.");
  add("bran", 1, "plates", "Three Plates", "The first three hits you take each deal 4 less damage, down to 1.");
  add("bran", 1, "wave", "Shield Quake", "Perfect blocks send out a shockwave for 10 damage to all nearby foes.");
  add("bran", 2, "riposte", "Turn the Blade", "Counters against unarmored targets always crit.");
  add("bran", 3, "bastion", "Living Wall", "A perfect block halves the next hit you take. Holds one charge.");

  add("nix", 0, "step", "Alley Feet", "Dodges cost 5 less stamina.");
  add("nix", 0, "rhythm", "Keep Time", "Your combo lasts 0.8s longer between hits.");
  add("nix", 1, "fang", "Cut and Run", "After dodging, your next weapon hit within 1s deals 30% more damage.");
  add("nix", 1, "shadow", "Ghost Knife", "Dodge through a foe to leave a blade that strikes for 10 damage after 0.25s.");
  add("nix", 2, "slip", "Vanishing Act", "Dodge an incoming strike to instantly ready your special.");
  add("nix", 3, "ambush", "Four Corners", "Every fourth hit in a combo restores 8 stamina and always crits against unarmored foes.");

  add("mara", 0, "toast", "Raise a Cup", "Complete a salute to restore 20 stamina and gain 8 extra Hype.");
  add("mara", 0, "chant", "Hold the Crowd", "Hype fades at half speed between attacks.");
  add("mara", 1, "ovation", "Packed Stands", "Start each bout with 18 extra Hype.");
  add("mara", 1, "chorus", "Roar of Rome", "Every weapon hit earns 2 extra Hype before crowd modifiers.");
  add("mara", 2, "encore", "One More Round", "Frenzy lasts 3s longer.");
  add("mara", 3, "revel", "Open Bar", "During Frenzy all attacks, specials, dodges and blocks cost zero stamina.");

  add("felix", 0, "tip", "Gate Money", "Collect 12 extra denarii for every victory.");
  add("felix", 0, "wager", "Side Bet", "Complete the crowd’s dare and win the bout for 24 extra denarii.");
  add("felix", 1, "odds", "Crowd Favorite", "At 50 Hype or more, gain 10 percentage points of critical chance.");
  add("felix", 1, "loaded", "Heavy Purse", "Weapon hits deal 3% more damage per 50 denarii carried, up to 18%.");
  add("felix", 2, "streak", "Winning Streak", "From your fourth hit in a combo, weapon hits deal 25% more damage.");
  add("felix", 3, "collect", "Debt Collector", "Weapon hits deal 35% more damage to foes at or below 40% HP.");

  // Each pairing is symmetrical. Neither order of acquisition requires a
  // second roll. The same links drive both the offer preview and combat.
  const links = [
    { id:"cautery", pair:["brand","pulse"], name:"Cautery", text:"Crits on burning foes heal 3 extra HP." },
    { id:"wildfire", pair:["wave","brand"], name:"Wildfire", text:"Your shockwave also ignites every foe it hits." },
    { id:"smoke", pair:["shadow","chant"], name:"Smoke Show", text:"Ghost Knife strikes earn 6 Hype." },
    { id:"bait", pair:["slip","patience"], name:"The Bait", text:"Dodging an incoming strike also opens a counter." },
    { id:"bond", pair:["loaded","breath"], name:"Good Credit", text:"Enter with at least 100 denarii for 12 extra max stamina this bout." },
    { id:"fix", pair:["odds","ovation"], name:"House Seats", text:"Crowd Favorite activates at 25 Hype instead of 50." },
  ];
  const all = Object.values(powers);
  const clean = list => [...new Set(Array.isArray(list) ? list.filter(id =>
    typeof id === "string" && Object.hasOwn(powers,id)) : [])];

  function normalize(run) {
    run.favors = clean(run.favors);
    run.favorOffer = clean(run.favorOffer).filter(id => !run.favors.includes(id)).slice(0,3);
  }

  function offer(run, random = Math.random) {
    normalize(run);
    if (run.favorOffer.length) return run.favorOffer;
    const weights = run.favors.length >= 5 ? [7,6,4,2] : [10,6,3,1];
    let pool = all.filter(p => !run.favors.includes(p.id));
    const seen = new Set();
    while (pool.length && run.favorOffer.length < 3) {
      const fresh = pool.filter(p => !seen.has(p.patron));
      const options = fresh.length ? fresh : pool;
      let roll = random() * options.reduce((n,p) => n + weights[p.rank],0);
      const pick = options.find(p => (roll -= weights[p.rank]) < 0) || options.at(-1);
      run.favorOffer.push(pick.id);
      seen.add(pick.patron);
      pool = pool.filter(p => p !== pick);
    }
    return run.favorOffer;
  }

  function take(run, id) {
    if (!run.favorOffer?.includes(id) || !Object.hasOwn(powers,id) || run.favors.includes(id)) return false;
    run.favors.push(id);
    run.favorOffer = [];
    return true;
  }

  function loadout(run) {
    const ids = clean(run?.favors);
    if (!ids.length) return null;
    const active = Object.fromEntries(ids.map(id => [id,true]));
    for (const link of links) {
      if (link.pair.every(id => active[id])) active[link.id] = true;
    }
    return active;
  }

  function begin(p, run) {
    const f = p.favor = loadout(run);
    if (!f) return 0;
    if (f.bond && run.gold >= 100) {
      p.stamMax += 12;
      p.stam = p.stamMax;
    }
    if (f.stitch) p.hp = Math.min(p.hpMax,p.hp + 6);
    if (f.plates) f.platesLeft = 3;
    return f.ovation ? 18 : 0;
  }

  function strike(p, e, {gold, combo, hype, special}) {
    const f = p.favor;
    e.favorHits = (e.favorHits || 0) + 1;
    const fourth = f.ambush && combo % 4 === 0;
    const forge = f.anvil && e.favorHits % 3 === 0;
    // Add the percentage bonuses together so a long career doesn't multiply
    // them exponentially with weapon, Frenzy, talent and crit multipliers.
    let percent = 0;
    if (f.edge && e.favorHits === 1) percent += 45;
    if (f.loaded) percent += Math.min(6,Math.floor(Math.max(0,gold)/50)) * 3;
    if (f.streak && combo >= 4) percent += 25;
    if (f.collect && e.hp <= e.hpMax * .4) percent += 35;
    if (f.fangT > 0) { percent += 30; f.fangT = 0; }
    if (fourth) p.stam = Math.min(p.stamMax,p.stam + 8);
    return {
      factor: 1 + percent / 100, extra: forge ? 8 : 0,
      ignite: forge || (special && f.brand),
      forceCrit: fourth || (f.riposte && p.counterT > 0),
      crit: f.odds && hype >= (f.fix ? 25 : 50) ? .1 : 0,
      cooldown: f.bellows && !special ? .35 : 0,
    };
  }

  function absorb(p, damage) {
    const f = p.favor;
    if (f.platesLeft > 0) {
      f.platesLeft--;
      damage = Math.max(1,damage - 4);
    }
    if (f.shielded) {
      f.shielded = false;
      damage = Math.ceil(damage / 2);
    }
    return damage;
  }

  function rescue(p) {
    const f = p.favor;
    if (p.hp <= 0 && f.last && !f.saved) {
      f.saved = true;
      p.hp = Math.min(p.hpMax,12);
      p.iFrames = Math.max(p.iFrames,1.2);
      return powers.last.name;
    }
    if (p.hp > 0 && p.hp <= p.hpMax * .4 && f.triage && !f.treated) {
      f.treated = true;
      p.hp = Math.min(p.hpMax,p.hp + 15);
      return powers.triage.name;
    }
  }

  function rewards(run, dare) {
    const items = [];
    if (run.favors?.includes("tip")) items.push([powers.tip.name,12]);
    if (dare && run.favors?.includes("wager")) items.push([powers.wager.name,24]);
    return items;
  }

  window.GS_FAVORS = { patrons, rarities, powers, links, normalize, offer, take, loadout,
    begin, strike, absorb, rescue, rewards };
})();
