/* The Smith, the Brotherhood and the arena share these weapon rules.
   Only plain values go on a fighter, so an attack survives JSON checkpoints. */
(function () {
  "use strict";

  const styles = {
    gladius: {
      id:"gladius", hit:12, stam:18, range:30, arc:1.75, lock:.17, hitStart:.05, hitEnd:.16, total:.34, step:36,
      def:2, speed:0, hype:1, special:"bash", specialName:"Shield Bash", specialStam:28, specialCd:2.4,
      tip:"Bash to stun nearby foes. Perfect blocks set up a 1.7× counter. Watch for attacks outside your reach.",
      talent:"Iron Guard · A riposte restores 6 stamina.",
    },
    dual: {
      id:"dual", hit:10, stam:13, range:24, arc:2.05, lock:.10, hitStart:.03, hitEnd:.12, total:.22, step:28,
      def:-2, speed:8, hype:.8, special:"flurry", specialName:"Blade Flurry", specialStam:30, specialCd:2.2,
      tip:"Alternate hands. Every second combo hit cuts deeper. Flurry hits three times. Armor punishes a rushed trade.",
      talent:"Pit Wolf · Every second combo hit gains 30% damage instead of 20%.",
    },
    spear: {
      id:"spear", hit:16, stam:22, range:44, arc:.85, lock:.20, hitStart:.08, hitEnd:.20, total:.40, step:58,
      def:0, speed:-2, hype:.95, special:"lunge", specialName:"Lunge and Sweep", specialStam:32, specialCd:2.8,
      tip:"Thrust from at least 32 units for +20%. Inside 22 you lose 30%. Lunge forward and sweep both flanks.",
      talent:"Iron Guard · A tip hit restores 4 stamina.",
    },
    trident: {
      id:"trident", hit:13, stam:19, range:37, arc:1.25, lock:.18, hitStart:.07, hitEnd:.18, total:.36, step:30,
      def:0, speed:0, hype:.90, special:"net", specialName:"Cast Net", specialStam:30, specialCd:4,
      tip:"Cast at one foe within 58 units. Slow them and land one 1.5× follow-up. A missed net leaves a long wait.",
      talent:"Crowd Idol · Spring the trap for 8 extra Hype.",
    },
    greatsword: {
      id:"greatsword", hit:24, stam:31, range:38, arc:2.65, lock:.34, hitStart:.16, hitEnd:.28, total:.58, step:32,
      def:0, speed:-6, hype:1.15, special:"circle", specialName:"Full Circle", specialStam:40, specialCd:3.5,
      tip:"Broad cuts can hit both foes. Full Circle covers your back. Start early and leave stamina to escape.",
      talent:"Pit Wolf · Recover 8 stamina when a swing hits two foes.",
    },
    hammer: {
      id:"hammer", hit:23, stam:30, range:34, arc:1.7, lock:.32, hitStart:.14, hitEnd:.25, total:.55, step:22,
      def:1, speed:-8, hype:1.05, special:"break", specialName:"Armor Break", specialStam:36, specialCd:3.2,
      tip:"Heavy blows stagger longer and pierce 30% of armor. Smash to stagger and crack armor for follow-ups. Quick foes can sidestep.",
      talent:"Iron Guard · Armor Break lasts one second longer.",
    },
    curved: {
      id:"curved", hit:14, stam:17, range:29, arc:1.95, lock:.15, hitStart:.055, hitEnd:.15, total:.32, step:54,
      def:-1, speed:6, hype:1.05, special:"pass", specialName:"Passing Cut", specialStam:26, specialCd:2.6,
      tip:"Dodge a strike for +30% on your next hit. Chain cuts to keep momentum. Dash through an opening. Taking a hit stops the chain.",
      talent:"Pit Wolf · The first cut after an evade also refunds 6 stamina.",
    },
    fists: {
      id:"fists", hit:7, stam:10, range:18, arc:1.45, lock:.085, hitStart:.03, hitEnd:.09, total:.18, step:42,
      def:-3, speed:9, hype:1.55, special:"uppercut", specialName:"Uppercut", specialStam:24, specialCd:2,
      tip:"Rapid jabs build Hype. Every third hit earns a roar. Uppercut during a combo to stagger. Retreating foes can outrange you.",
      talent:"Crowd Idol · Every third combo hit gives another 5 Hype.",
    },
  };

  // IDs from earlier saves keep their owner, price and fighting style.
  const weapons = {
    gladius:{ name:"Pit gladius and shield", style:"gladius", price:0, len:18, color:"#d8dde8", shield:true },
    dual:{ name:"Dual daggers", style:"dual", price:110, len:15, color:"#ff6f98" },
    spear:{ name:"Arena spear", style:"spear", price:95, len:28, color:"#58fff0" },
    trident:{ name:"Trident and net", style:"trident", price:90, len:26, color:"#5ecbff", barbed:true,
      requires:"Win 2 career bouts or meet Quintus." },
    greatsword:{ name:"Greatsword", style:"greatsword", price:120, len:31, thick:3, color:"#d4a1ff",
      requires:"Win 4 career bouts or return a kit to Kaeso." },
    hammer:{ name:"War hammer", style:"hammer", price:145, len:22, thick:3, color:"#ffac59", brutal:true },
    curved:{ name:"Curved blade", style:"curved", price:80, len:21, color:"#78ffae",
      requires:"Defeat Sabina or reach Brotherhood tier I." },
    fists:{ name:"Bare knuckles", style:"fists", price:0, len:0, color:"#ffda56" },
    arena:{ name:"Arena gladius", style:"gladius", price:42, len:20, color:"#2ef0e0", shield:true,
      adjust:{ hit:15, stam:20, def:1 }, lore:"More edge, less cover. Kaeso pares down the shield." },
    sica:{ name:"Thracian sica", style:"dual", price:78, len:16, color:"#ffe14a",
      adjust:{ hit:9, stam:11, range:22 }, lore:"Short hooked blades. Light enough to keep a chain alive." },
    spatha:{ name:"Champion spatha", style:"gladius", price:130, len:26, color:"#f4efe6", shield:true,
      adjust:{ hit:19, stam:24, range:33, def:0, total:.42, lock:.22 }, lore:"A champion’s longer cut leaves a longer opening." },
  };

  function heirloom(id, base, name, rival, fate, lore, effect) {
    const source = weapons[base];
    weapons[id] = { ...source, name, rival, fate, lore, effect, price:source.price || 55,
      requires:(fate === "spared" ? "Spare " : "Kill ") + rival[0].toUpperCase() + rival.slice(1) + " in the Blood Games." };
  }
  heirloom("thread","dual","Silken Thread","sabina","spared",
    "Sabina teaches you to slip past the point and cut on the way out.","After an evade, your next hit refunds 7 stamina.");
  heirloom("needle","dual","Sabina’s Needle","sabina","killed",
    "Kaeso splits the duelist’s captured blade into a pair of stilettos.","Deal 20% more damage to foes below a third of their health.");
  heirloom("rail","fists","Rail Wraps","titus","spared",
    "Titus ties the wraps as he did in the alleys. He makes you catch the first punch.","Perfect blocks earn 8 more Hype.");
  heirloom("shank","curved","Titus’s Shank","titus","killed",
    "The hidden edge from Titus’s boot now sits inside your blade.","The first damaging hit of each bout deals 50% more damage.");
  heirloom("whisper","gladius","High Box Whisper","aurelius","spared",
    "Over a cup at Mara’s, the favorite shows you the signal before a blow.","Perfect blocks extend the counter window by 0.6 seconds and restore 5 HP.");
  heirloom("gilt","greatsword","Gilded Oath","aurelius","killed",
    "Kaeso melts the trophy from the favorite’s seat into a blade that catches the light.","At 70 Hype or higher, basic hits deal 15% more damage.");
  heirloom("brace","gladius","Veteran’s Brace","decimus","spared",
    "Decimus still drills the plant that kept him alive twenty years — bitter about the pity, exact about the footing.","Perfect blocks restore 6 extra stamina.");
  heirloom("maul","hammer","Decimus’s Maul","decimus","killed",
    "Kaeso reforges the Iron Wall’s scarred hammer into a maul that remembers cracked armor.","Hits against armor-cracked foes deal 25% more damage.");
  heirloom("pike","spear","Quintus’s Pike","quintus","killed",
    "Kaeso measures the surveyor’s captured steel into a tip that rewards the same geometry.","Tip-range hits deal 35% more damage instead of 20%.");
  heirloom("rig","trident","Architect’s Rig","quintus","spared",
    "Quintus leaves his trap schematics on Mara’s bar. Kaeso wires them into the net.","Cast Net recharges in 3 seconds instead of 4.");
  weapons.rig.adjust = { ...(weapons.rig.adjust || {}), specialCd: 3 };

  for (const [id,w] of Object.entries(weapons)) {
    w.id = id;
    w.edge = w.fate === "killed" ? "#ffd468" : w.fate === "spared" ? "#7af6cf" : "#271628";
  }

  const refits = {
    standard:{ name:"Original", tip:"Use the original balance." },
    light:{ name:"Light", tip:"Basic attacks cost 3 less stamina and deal 15% less damage." },
    weighted:{ name:"Weighted", tip:"Basic attacks pierce another 35% of armor and cost 3 more stamina." },
  };
  const refitPrice = 28;
  const plans = Object.values(weapons).filter(w => w.requires);

  function knows(bh, w) {
    const id = "weapon-" + w.id;
    return w.fate === "spared" ? bh?.techniques?.includes(id)
      : bh?.armory?.blueprints?.some(b => b.id === id);
  }

  function earned(w, state, run) {
    const wins = Math.max(run?.wins || 0,state.lifetimeWins || 0);
    if (w.rival) {
      const resolved = s => s?.rivalOutcomes?.[w.rival]?.status === w.fate;
      return resolved(state) || state.campaignArchive?.some(resolved);
    }
    if (w.id === "trident") return wins >= 2 || state.flags?.["rival-quintus-met"];
    if (w.id === "greatsword") return wins >= 4 || state.missions?.smith?.returned?.length > 0;
    if (w.id === "curved") return state.flags?.["sabina-beaten"] || run?.beaten?.sabina || state.brotherhood?.tier >= 1;
    return false;
  }

  // Persist achievements in the existing Brotherhood records, including those
  // earned before this update. Neither looking at a shop nor swapping gear writes them.
  function sync(state,B,run) {
    const bh = state.brotherhood;
    if (!bh || !B) return false;
    let changed = false;
    for (const w of plans) {
      if (knows(bh,w) || !earned(w,state,run)) continue;
      const id = "weapon-" + w.id;
      const grant = w.fate === "spared" ? B.grantTechnique(bh,id,w.name,w.effect)
        : B.grantBlueprint(bh,id,w.name);
      if (grant.ok) changed = true;
    }
    return changed;
  }

  function available(w,run,state) {
    return !w.requires || run.locker.weapon.includes(w.id) || !!knows(state?.brotherhood,w) ||
      !!earned(w,state || {},run);
  }

  function profile(w,refit) {
    const s = { ...styles[w.style], ...w.adjust, weaponId:w.id, refit:refit || "standard" };
    s.pierce = (s.id === "hammer" ? .3 : 0) + (refit === "weighted" ? .35 : 0);
    if (refit === "weighted") s.stam += 3;
    if (refit === "light") s.stam -= 3;
    return s;
  }

  function damage(s, bonus) {
    // Normalize flat training boosts for very fast attacks. A point of
    // Strength shouldn't be worth twice as much on fists as on a sword.
    return s.hit + Math.round(bonus * Math.min(1,s.total/.34));
  }

  // Evaluate each landed hit once. Stuns, critical rolls and scene changes
  // remain in the arena so these modifiers can be tested independently.
  function strike(s,ranks,p,e,distance,combo,hype,special,armor) {
    const n = combo + 1;
    let factor = !special && s.refit === "light" ? .85 : 1;
    let stamina = 0, cheer = 0;
    if (p.counterT > 0) {
      factor *= s.id === "gladius" ? 1.7 : 1.45;
      if (s.id === "gladius" && ranks?.iron) stamina += 6;
    }
    if (s.id === "dual" && n%2 === 0) factor *= ranks?.wolf ? 1.30 : 1.20;
    if (s.id === "spear" && !special) {
      if (distance >= 32) {
        factor *= s.weaponId === "pike" ? 1.35 : 1.2;
        if (ranks?.iron) stamina += 4;
      } else if (distance < 22) factor *= .7;
    }
    if (e.netT > 0 && e.snared) {
      factor *= 1.5;
      if (ranks?.idol) cheer += 8;
    }
    if (s.id === "curved") {
      if (p.evadeT > 0) {
        factor *= 1.3;
        if (ranks?.wolf) stamina += 6;
      } else if (p.flowT > 0) factor *= 1.1;
    }
    if (s.id === "fists" && n%3 === 0) cheer += ranks?.idol ? 10 : 5;
    if (s.weaponId === "needle" && e.hp < e.hpMax/3) factor *= 1.2;
    if (s.weaponId === "thread" && p.evadeT > 0) stamina += 7;
    if (s.weaponId === "shank" && !p.hitsLanded) factor *= 1.5;
    if (s.weaponId === "gilt" && !special && hype >= 70) factor *= 1.15;
    if (s.weaponId === "maul" && e.crackT > 0) factor *= 1.25;
    // Pierce a fraction of the reduction, never add damage to unarmored hits.
    const pierce = Math.min(1,(s.pierce || 0) + (e.crackT > 0 ? .55 : 0));
    return {factor,stamina,cheer,armor:special ? 1 : armor + (1-armor)*pierce};
  }

  window.GS_ARMORY = { styles, weapons, refits, refitPrice, sync, available, profile, damage, strike };
})();
