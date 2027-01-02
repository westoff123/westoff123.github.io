/* Rome Wants Blood — career, Act II, legend.
   Plain data and rules. Combat stays in game.js. */
(function () {
  "use strict";

  const Glory = window.GS_GLORY;
  const KEY = "gs-legend-v2";
  const KEY_LEGACY = "gs-legend-v1";
  const RUN_KEY = "gs-run-v2";
  const RUN_KEY_LEGACY = "gs-run-v1";
  const PHYSICIAN = 20;
  const DAYS = 3;

  const PRAE = ["Marcus", "Tiberius", "Gaius", "Publius", "Servius", "Appius", "Sextus", "Numerius"];
  const COG = ["Sura", "Pullo", "Cotta", "Flaccus", "Nasica", "Strabo", "Cursor", "Pavo", "Corvus", "Falco"];

  const forge = window.GS_ARMORY;
  const STYLES = forge.styles;
  const WEAPONS = forge.weapons;

  const RELICS = {
    sandglass: { id: "sandglass", name: "Cracked sandglass", price: 40, blurb: "Hits build Crowd Hype 25% faster." },
    bloodcharm: { id: "bloodcharm", name: "Blood charm", price: 48, blurb: "Critical hits heal 2 HP." },
    ironveil: { id: "ironveil", name: "Iron veil", price: 52, blurb: "Perfect blocks refund 6 stamina." },
    crowneye: { id: "crowneye", name: "Crowd's eye", price: 56, blurb: "Arena gifts drop healing more often." },
    liontooth: { id: "liontooth", name: "Lion tooth", price: 60, blurb: "+1 damage per recent Frenzy (max +4)." },
    echo: { id: "echo", name: "Echoing steel", price: 64, blurb: "Specials deal +20% damage." },
  };

  const ARMORS = {
    rags: { id: "rags", name: "Rags", def: 0, price: 0, blurb: "Cloth. It catches sweat and very little else." },
    leather: { id: "leather", name: "Leather", def: 3, price: 32, blurb: "Hits hurt 3 less. You still feel the big ones." },
    scale: { id: "scale", name: "Scale", def: 5, price: 70, blurb: "Hits hurt 5 less. It rattles when you roll." },
    lorica: { id: "lorica", name: "Lorica", def: 7, price: 120, blurb: "Hits hurt 7 less. Senators pretend they invented it." },
  };

  const LOOKS = {
    none: { id: "none", name: "Bare shoulders", price: 0, cape: null, helm: null, blurb: "Nothing between you and the weather." },
    cloak: { id: "cloak", name: "Torn crimson scarf", price: 24, cape: "#ff2d4a", helm: null, blurb: "A shredded scarf. The cheap seats can find you." },
    laurel: { id: "laurel", name: "Warning-tape crown", price: 36, cape: null, helm: "#ffe14a", blurb: "Tape and spikes. It does not block a sword. It blocks anonymity." },
    pelt: { id: "pelt", name: "Rebel pelt", price: 58, cape: "#ff3db8", helm: null, blurb: "A pelt stitched with chalk sigils. Something already lost this fight." },
  };

  const TRAIN = {
    str: { name: "Strength", gold: 18, max: 4, blurb: "Up to +2 damage per rank. Fast weapons gain less per hit." },
    spd: { name: "Speed", gold: 18, max: 4, blurb: "+7 move speed, each rank. The sand gets smaller." },
    sta: { name: "Wind", gold: 16, max: 4, blurb: "+12 stamina, each rank. More blocks. More rolls." },
  };

  const VILLA = [
    { name: "Rented room", cost: 0, rent: 0, blurb: "A bed, a bolt, and a landlord who knew you when you were inventory." },
    { name: "Courtyard rooms", cost: 70, rent: 5, blurb: "A door that locks from your side. +5 denarii whenever you come home from a win." },
    { name: "Column house", cost: 140, rent: 10, blurb: "Columns, and a fountain that wastes water on purpose. +10 denarii a win." },
    { name: "Gilded villa", cost: 220, rent: 16, blurb: "Gold on the plaster. The street pretends not to stare. +16 denarii a win." },
  ];

  const UNLOCKS = [
    { id: "blade", cost: 3, name: "Pit blade", text: "New prisoners start with a keener sword. +2 damage until you buy a better one." },
    { id: "breath", cost: 3, name: "Lanista's breath", text: "+15 stamina from the first step of a new run." },
    { id: "scar", cost: 4, name: "Old scars", text: "Start in worn leather. Incoming hits hurt 2 less until you buy real armor." },
  ];

  const STATIONS = [
    { id: "yard", name: "Training yard", x: 8, y: 24, w: 68, h: 34, label: "YARD" },
    { id: "smith", name: "Blacksmith", x: 84, y: 20, w: 56, h: 32, label: "SMITH" },
    { id: "market", name: "Market", x: 180, y: 20, w: 56, h: 32, label: "MARKET" },
    { id: "heal", name: "Infirmary", x: 244, y: 24, w: 68, h: 34, label: "HEAL" },
    { id: "home", name: "Your rooms", x: 8, y: 136, w: 72, h: 28, label: "HOME" },
    { id: "court", name: "The court", x: 112, y: 140, w: 68, h: 26, label: "COURT" },
    { id: "gate", name: "The card", x: 208, y: 132, w: 100, h: 32, label: "GATE" },
  ];

  const RIVAL = "Lucius Varro";
  const CHAMPION = "Aelia the Unbroken";

  const FIGHTS = [
    {
      id: "cassia",
      match: "duel",
      kind: "retiarius",
      tier: "provincial",
      venue: "provincial",
      kicker: "Provincial",
      title: "Cassia the Net",
      risk: "Careful",
      tagline: "Her net slows you if it lands. The purse is the smaller one.",
      sub: "Wood stands. She fights at a distance.",
      tip: "The yellow lane is her net. If it lands, you slow down. Dodge it. The trident is a cut — block when it flares white.",
      purse: 32,
    },
    {
      id: "vitus",
      match: "duel",
      kind: "murmillo",
      tier: "provincial",
      venue: "provincial",
      kicker: "Provincial",
      title: "Vitus the Shield",
      risk: "Mean",
      tagline: "He breaks a lazy block. The purse is fatter, and so is the hit.",
      sub: "Wood stands. He was trained.",
      tip: "Dodge the red bash — a held block breaks. Do not swing while his shield is bright. The slow hook is there to be perfect-blocked.",
      purse: 46,
    },
    {
      id: "sabina",
      match: "rival",
      kind: "sabina",
      tier: "provincial",
      venue: "provincial",
      kicker: "Rival",
      title: "Sabina · House Debt",
      risk: "Fast",
      tagline: "Scout's daughter. Dry humor. Needs the purse more than the chant.",
      sub: "No theater. Just footwork and a deed to buy back.",
      tip: "NEEDLE RIPOSTE! Don't swing into the teal ring — wait it out or dodge, then punish the recover.",
      purse: 44,
      storyRival: "sabina",
    },
    {
      id: "titus",
      match: "rival",
      kind: "titus",
      tier: "provincial",
      venue: "provincial",
      kicker: "Rival",
      title: "Titus · Hungry Kid",
      risk: "Dirty",
      tagline: "Street chalk and spite. Exclusive Sand Kick.",
      sub: "Elbows. Cheap angles. Homework in his eyes.",
      tip: "SAND KICK! Punish the grit windup or dodge back — eating it blinds your read and resets range.",
      purse: 40,
      storyRival: "titus",
    },
    {
      id: "decimus",
      match: "rival",
      kind: "decimus",
      tier: "colosseum",
      venue: "colosseum",
      kicker: "Rival",
      title: "Decimus · Old Iron",
      risk: "Trained",
      tagline: "Bran's old card-mate. Soft-spoken heavy. Exclusive Veteran's Brace.",
      sub: "Sunset. Water skin. Zero trash talk.",
      tip: "VETERAN'S BRACE! Don't trade into the plant — dodge around. His crush chunks stamina on a held block.",
      purse: 54,
      storyRival: "decimus",
    },
    {
      id: "drusus",
      match: "rival",
      kind: "drusus",
      tier: "colosseum",
      venue: "colosseum",
      kicker: "Rival",
      title: "Drusus · Crowd's Darling",
      risk: "Showy",
      tagline: "Gilt armor. Loud finishes. Exclusive Showboat Flourish.",
      sub: "Marble light loves him. For now.",
      tip: "SHOWBOAT FLOURISH! Interrupt the pose to steal the crowd. Let him finish and he steals yours — then comes faster.",
      purse: 62,
      storyRival: "drusus",
    },
    {
      id: "quintus",
      match: "rival",
      kind: "quintus",
      tier: "colosseum",
      venue: "colosseum",
      kicker: "Rival",
      title: "Quintus · Wax Tablet",
      risk: "Feint",
      tagline: "Ex-surveyor. Geometry in the sand. Exclusive Measured Feint.",
      sub: "He will take notes on your corpse if you rush the block.",
      tip: "MEASURED FEINT! Wait out the fake windup or dodge — early blocks get snapped around.",
      purse: 58,
      storyRival: "quintus",
    },
    {
      id: "aurelius",
      match: "rival",
      kind: "aurelius",
      tier: "booked",
      booked: true,
      venue: "finals",
      kicker: "Rival",
      title: "Aurelius · King's Favorite",
      risk: "Pedigree",
      tagline: "Imperial steel. Clean pairings. Exclusive Pride's Fury.",
      sub: "Private trainer on the rail. Warm-up meat no longer.",
      tip: "PRIDE'S FURY! Survive or parry the three-hit chain — the recover after hit three is your punish. Harder the lower he is.",
      purse: 95,
      storyRival: "aurelius",
    },
    /* Handcrafted seat successors — look up with fightById; act booking stays on the originals. */
    {
      id: "valeria",
      match: "rival",
      kind: "valeria",
      tier: "provincial",
      venue: "provincial",
      kicker: "Rival",
      title: "Valeria · The Widow",
      risk: "Cold",
      tagline: "Aristocrat steel. Delayed counters. The Needle's new edge.",
      sub: "Fencing instructor. Cold. Calculating. Sabina timing gets you stabbed.",
      tip: "DELAYED RIPOSTE! Sabina timing will get you stabbed — wait longer, then punish.",
      purse: 48,
      storyRival: "valeria",
    },
    {
      id: "musca",
      match: "rival",
      kind: "musca",
      tier: "provincial",
      venue: "provincial",
      kicker: "Rival",
      title: "Musca · The Little Bastard",
      risk: "Annoying",
      tagline: "Fake retreats. Concealed knives. Titus would be proud — or furious.",
      sub: "Street chalk. Loud. Disrespectful. Don't chase the bait.",
      tip: "FAKE RETREAT! Don't chase the bait. Watch for the throw when he 'runs.'",
      purse: 44,
      storyRival: "musca",
    },
    {
      id: "marius",
      match: "rival",
      kind: "marius",
      tier: "colosseum",
      venue: "colosseum",
      kicker: "Rival",
      title: "Marius · The Centurion",
      risk: "Disciplined",
      tagline: "Shield charges. Attack sequences. The circus gets a drill sergeant.",
      sub: "Disgraced officer. The arena is an undisciplined circus.",
      tip: "SHIELD CHARGE! Don't eat the rush — sidestep the line, punish the recover.",
      purse: 58,
      storyRival: "marius",
    },
    {
      id: "euclid",
      match: "rival",
      kind: "euclid",
      tier: "colosseum",
      venue: "colosseum",
      kicker: "Rival",
      title: "Euclid · The Impossible",
      risk: "Calculated",
      tagline: "Predictive attacks. Repeated patterns get corrected.",
      sub: "Mathematician. Mix your movement or he finishes the proof.",
      tip: "PREDICTIVE CUT! Mix your movement. Repeating the same dodge is homework for him.",
      purse: 60,
      storyRival: "euclid",
    },
    {
      id: "cassian",
      match: "rival",
      kind: "cassian",
      tier: "colosseum",
      venue: "colosseum",
      kicker: "Rival",
      title: "Cassian · The People's Champion",
      risk: "Rehearsed",
      tagline: "Crowd-dependent. Desperate when the stands turn. Felix wrote his jokes.",
      sub: "Manufactured celebrity. Expensive armor. A written script of Drusus's lines.",
      tip: "SCRIPTED FLOURISH! Steal the crowd — when they turn, he panics into punishable swings.",
      purse: 66,
      storyRival: "cassian",
    },
    {
      id: "lucius",
      match: "rival",
      kind: "lucius",
      tier: "booked",
      booked: true,
      venue: "finals",
      kicker: "Rival",
      title: "Lucius · The Emperor's Hound",
      risk: "Imperial",
      tagline: "Adapts to your signature habits. Readable — if you watch.",
      sub: "Imperial steel from outside the district. No interest in fame.",
      tip: "ADAPTIVE GUARD! Mix your signature tools. He learns what you spam.",
      purse: 100,
      storyRival: "lucius",
    },
    {
      id: "lion",
      match: "beast",
      kind: "lion",
      tier: "colosseum",
      venue: "colosseum",
      kicker: "Colosseum",
      title: "The Lion",
      risk: "Fast",
      tagline: "No speech, no shield worth trusting. The purse is good if you live.",
      sub: "The emperor's box leans forward.",
      tip: "Orange is a pounce. Blocking it is dirty. Rolling is clean. When it spins, leave the circle — one dodge only covers one bite.",
      purse: 60,
    },
    {
      id: "vela",
      kind: "archer",
      tier: "provincial",
      venue: "provincial",
      match: "duel",
      kicker: "Provincial",
      title: "Vela the Javelin",
      risk: "Ranged",
      tagline: "She keeps distance. The pillars help. Standing still does not.",
      sub: "Wood stands. Javelins in the sand.",
      tip: "Orange lanes are javelins. Dodge, then close. Pillars block her line.",
      purse: 38,
    },
    {
      id: "nox",
      kind: "rusher",
      tier: "provincial",
      venue: "provincial",
      match: "duel",
      kicker: "Provincial",
      title: "Nox the Swift",
      risk: "Rush",
      tagline: "He never stops moving. A patient block gets punished.",
      sub: "A blur with knives.",
      tip: "Yellow flurries come in pairs. Perfect-block the white flare. Dodge the orange dash.",
      purse: 42,
    },
    {
      id: "gauntlet",
      kind: "prisoner",
      tier: "colosseum",
      venue: "colosseum",
      match: "gauntlet",
      waves: ["prisoner", "rusher", "brute"],
      kicker: "Gauntlet",
      title: "Wave Pit",
      risk: "Three waves",
      tagline: "Three waves. No purse until the last one falls.",
      sub: "The gate keeps opening.",
      tip: "Survive the waves. Heal gifts can drop if the crowd loves you.",
      purse: 80,
    },
    {
      id: "brothers",
      kind: "twin",
      duo: true,
      tier: "colosseum",
      venue: "colosseum",
      match: "duel",
      kicker: "Colosseum",
      title: "The Brothers",
      risk: "Two of them",
      tagline: "Two health bars. The biggest purse on the marble, and the easiest way to die rich.",
      sub: "They do not share a sense of fairness.",
      tip: "Kill one. The other keeps coming. Jabs are short. The sweep is a circle.",
      purse: 74,
    },
    {
      id: "varro",
      match: "rival",
      kind: "varro",
      tier: "booked",
      booked: true,
      venue: "finals",
      kicker: "Booked",
      title: RIVAL,
      risk: "The rival",
      tagline: "He asked for you. A held block invites the rush. His purse grew with every boast.",
      sub: "He has been winning while you picked your cards.",
      tip: "A held block invites his rush — dodge the lane. A wild flurry invites the shield. The narrow cut is for a perfect block.",
      purse: 90,
    },
    {
      id: "aelia",
      match: "champion",
      kind: "aelia",
      tier: "booked",
      booked: true,
      final: true,
      venue: "finals",
      kicker: "Booked",
      title: CHAMPION,
      risk: "Champion",
      tagline: "Nine years unbeaten. Take her crown and defend it next season.",
      sub: "The reigning Champion of Rome.",
      tip: "The heavy cut is the second swing, not the third. Spears are lanes. The sun is a circle you walk out of. Do not hit the bright guard.",
      purse: 120,
    },
    {
      id:"hunt", kind:"hound", tier:"provincial", season:2, venue:"provincial", match:"gauntlet",
      waves:["hound","lion"], kicker:"Hunt", title:"The Beast Wardens", risk:"Two beasts",
      tagline:"First the hound. Then the lion. No rest between them.",
      sub:"Two beasts. One purse.", tip:"Dodge the pounce and strike while the lion turns.", purse:78,
    },
    {
      id:"ashes", kind:"archer", tier:"colosseum", season:2, venue:"finals", match:"gauntlet",
      waves:["archer","twin","veteran"], kicker:"Title defense", title:"Cohort of Ash", risk:"Three waves",
      tagline:"A javelin, a knife, then the captain. Outlast all three.",
      sub:"The cohort wants your title.", tip:"Close the distance on the thrower. Save your stamina for the captain.", purse:115,
    },
    {
      id:"vesper",kind:"vesper",tier:"booked",booked:true,final:true,venue:"finals",match:"champion",
      kicker:"Title defense",title:"Vesper the Unchained",risk:"Three phases",hazard:"eclipse",
      tagline:"The gates break. Rome sends its executioner to take your crown.",
      sub:"Outlast the firebombs and shockwaves.",tip:"Dodge the rush. Punish the recovery. Watch for double cuts.",purse:165,
    },
    /* Act V finale — story-only cards (not on the Gate card). */
    {
      id: "act5-executioner",
      kind: "executioner",
      tier: "booked",
      booked: true,
      venue: "rigged",
      match: "duel",
      act5: true,
      act5Bout: "executioner",
      kicker: "Act V · Bout 1",
      title: "High Box Executioner",
      risk: "Rigged sand",
      tagline: "The bookie and the High Box juice a Praetorian Brute. Trapdoors. Weighted gates. Dirty house.",
      sub: "Rome's last proxy before the Chair.",
      tip: "Watch the sand — trapdoors open under lazy feet. Punish the slam recovery.",
      purse: 0,
    },
    {
      id: "act5-varro",
      kind: "firstLegend",
      tier: "booked",
      booked: true,
      venue: "finals",
      match: "duel",
      act5: true,
      act5Bout: "varro",
      kicker: "Act V · Bout 2",
      title: "The Leader of Rome",
      risk: "Two phases",
      tagline: "Gilded glove on. Ceremonial. Holding back — until he isn't.",
      sub: "The Chair steps onto the sand.",
      tip: "Phase one feels easy. Do not trust an empty bar.",
      purse: 0,
    },
  ];

  function cone(range, arc, color) {
    return { shape: "cone", range: range, arc: arc, color: color };
  }
  function hitCone(range, arc, extra) {
    return Object.assign({ shape: "cone", range: range, arc: arc, kb: 90, hitstun: 0.18 }, extra);
  }

  const PATTERNS = {
    netCast: {
      superArmor: true,
      phases: [
        { t: 0.62, tag: "windup", track: 0.34, flare: 0.18, armor: 0.4, telegraph: { shape: "lane", length: 88, width: 22, color: "#f0c84a" } },
        { t: 0.22, tag: "strike", move: 200, armor: 0.4, hit: { shape: "circle", range: 12, persist: true, dmg: 7, snare: 2.05, kb: 50, hitstun: 0.16 } },
        { t: 0.62, tag: "recover" },
      ],
    },
    trident: {
      superArmor: true,
      phases: [
        { t: 0.4, tag: "windup", track: 0.24, flare: 0.16, cock: 1, armor: 0.35, telegraph: cone(34, 0.9, "#f0c84a") },
        { t: 0.1, tag: "strike", armor: 0.35, hit: hitCone(36, 1.0, { dmg: 14, stagger: 0.7, blockStam: 8 }) },
        { t: 0.58, tag: "recover" },
      ],
    },
    shieldBash: {
      superArmor: true,
      phases: [
        { t: 0.58, tag: "windup", track: 0.4, flare: 0.18, cock: 0.6, armor: 0.4, telegraph: cone(36, 1.5, "#e23b32") },
        { t: 0.12, tag: "strike", armor: 0.4, hit: hitCone(38, 1.65, { dmg: 16, kb: 150, hitstun: 0.28, guardbreak: true, blockDmg: 10, stagger: 0.55 }) },
        { t: 0.7, tag: "recover" },
      ],
    },
    shieldHook: {
      superArmor: true,
      phases: [
        { t: 0.78, tag: "windup", track: 0.5, flare: 0.22, cock: 1.2, armor: 0.35, telegraph: cone(40, 1.7, "#f0c84a") },
        { t: 0.12, tag: "strike", armor: 0.35, hit: hitCone(42, 1.85, { dmg: 20, chip: 6, kb: 120, hitstun: 0.26, stagger: 0.95, blockStam: 10 }) },
        { t: 0.72, tag: "recover" },
      ],
    },
    shieldWall: {
      superArmor: true,
      phases: [
        { t: 0.28, tag: "windup", track: 0.28, guardRaise: true, armor: 0.45, telegraph: { shape: "ring", range: 16, color: "#8ec2ff" } },
        { t: 1.05, tag: "guard", counter: "shieldPunch", telegraph: { shape: "ring", range: 20, color: "#e7f3ff" } },
        { t: 0.48, tag: "recover" },
      ],
    },
    shieldPunch: {
      superArmor: true,
      phases: [
        { t: 0.26, tag: "windup", flare: 0.16, cock: 0.7, armor: 0.55, telegraph: cone(32, 1.25, "#e23b32") },
        { t: 0.1, tag: "strike", armor: 0.55, hit: hitCone(34, 1.4, { dmg: 14, kb: 140, hitstun: 0.26, stagger: 0.35, blockStam: 10 }) },
        { t: 0.5, tag: "recover" },
      ],
    },
    vetCombo: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.36, tag: "windup", track: 0.2, flare: 0.14, cock: 0.9, armor: 0.35, telegraph: cone(32, 1.05, "#f0c84a") },
        { t: 0.1, tag: "strike", armor: 0.35, hit: hitCone(34, 1.15, { dmg: 9, stagger: 0.4, blockStam: 6 }) },
        { t: 0.16, tag: "gap", armor: 0.4 },
        { t: 0.28, tag: "windup", track: 0.12, flare: 0.12, cock: 0.9, armor: 0.35, telegraph: cone(34, 1.2, "#f0c84a") },
        { t: 0.1, tag: "strike", armor: 0.35, hit: hitCone(36, 1.3, { dmg: 10, stagger: 0.4, blockStam: 6 }) },
        { t: 0.18, tag: "gap", armor: 0.4 },
        { t: 0.46, tag: "windup", flare: 0.16, armor: 0.35, telegraph: { shape: "circle", range: 40, color: "#e23b32" } },
        { t: 0.12, tag: "strike", armor: 0.35, hit: { shape: "circle", range: 40, dmg: 16, chip: 7, blockStam: 14, kb: 110, hitstun: 0.24, stagger: 0.45 } },
        { t: 0.7, tag: "recover" },
      ],
    },
    vetLunge: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.5, tag: "windup", track: 0.28, flare: 0.16, armor: 0.35, telegraph: { shape: "lane", length: 96, width: 18, color: "#f08a3a" } },
        { t: 0.22, tag: "strike", move: 230, armor: 0.35, hit: { shape: "circle", range: 12, persist: true, dmg: 15, chip: 6, kb: 120, hitstun: 0.22, blockStam: 8 } },
        { t: 0.6, tag: "recover" },
      ],
    },
    vetGuard: {
      superArmor: true,
      phases: [
        { t: 0.24, tag: "windup", guardRaise: true, armor: 0.5, telegraph: { shape: "ring", range: 16, color: "#8ec2ff" } },
        { t: 0.9, tag: "guard", counter: "vetRiposte", telegraph: { shape: "ring", range: 20, color: "#e7f3ff" } },
        { t: 0.42, tag: "recover" },
      ],
    },
    vetRiposte: {
      superArmor: true,
      phases: [
        { t: 0.18, tag: "windup", flare: 0.14, cock: 0.8, armor: 0.8, telegraph: cone(34, 1.2, "#e23b32") },
        { t: 0.1, tag: "strike", armor: 0.8, hit: hitCone(36, 1.3, { dmg: 15, kb: 150, hitstun: 0.28, stagger: 0.3 }) },
        { t: 0.48, tag: "recover" },
      ],
    },
    lionPounce: {
      superArmor: true,
      phases: [
        { t: 0.48, tag: "windup", track: 0.26, flare: 0.16, armor: 0.45, telegraph: { shape: "lane", length: 78, width: 22, color: "#f08a3a" } },
        { t: 0.2, tag: "strike", move: 250, armor: 0.45, hit: { shape: "circle", range: 13, persist: true, dmg: 18, kb: 130, hitstun: 0.22, dirty: true, chip: 12, perfectChip: 6, stagger: 0.3 } },
        { t: 0.55, tag: "recover" },
      ],
    },
    lionMaul: {
      superArmor: true,
      phases: [
        { t: 0.4, tag: "windup", flare: 0.16, armor: 0.4, telegraph: { shape: "circle", range: 32, color: "#e23b32" } },
        { t: 1.05, tag: "spin", move: 28, tick: 0.3, armor: 0.35, telegraph: { shape: "circle", range: 32, color: "#c4452d" }, hit: { shape: "circle", range: 32, dmg: 8, dirty: true, chip: 5, perfectChip: 2, kb: 40, hitstun: 0.1 } },
        { t: 0.6, tag: "recover" },
      ],
    },
    twinJab: {
      superArmor: false,
      phases: [
        { t: 0.36, tag: "windup", track: 0.22, flare: 0.14, cock: 0.8, telegraph: cone(28, 1.0, "#f0c84a") },
        { t: 0.1, tag: "strike", hit: hitCone(30, 1.1, { dmg: 9, stagger: 0.45, blockStam: 6 }) },
        { t: 0.42, tag: "recover" },
      ],
    },
    twinSweep: {
      superArmor: true,
      phases: [
        { t: 0.5, tag: "windup", flare: 0.16, armor: 0.35, telegraph: { shape: "circle", range: 34, color: "#f0c84a" } },
        { t: 0.12, tag: "strike", armor: 0.35, hit: { shape: "circle", range: 34, dmg: 12, chip: 4, kb: 80, hitstun: 0.18, blockStam: 8 } },
        { t: 0.5, tag: "recover" },
      ],
    },
    varroRead: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.56, tag: "windup", track: 0.3, flare: 0.2, cock: 1.15, armor: 0.4, telegraph: cone(36, 0.85, "#f0c84a") },
        { t: 0.1, tag: "strike", armor: 0.4, hit: hitCone(38, 0.95, { dmg: 18, chip: 4, kb: 100, hitstun: 0.22, stagger: 0.9, blockStam: 8 }) },
        { t: 0.62, tag: "recover" },
      ],
    },
    varroRush: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.58, tag: "windup", track: 0.32, flare: 0.16, armor: 0.4, telegraph: { shape: "lane", length: 110, width: 20, color: "#f08a3a" } },
        { t: 0.26, tag: "strike", move: 250, armor: 0.4, hit: { shape: "circle", range: 13, persist: true, dmg: 18, kb: 160, hitstun: 0.28, guardbreak: true, blockDmg: 11, stagger: 0.45 } },
        { t: 0.64, tag: "recover" },
      ],
    },
    varroAegis: {
      superArmor: true,
      phases: [
        { t: 0.22, tag: "windup", guardRaise: true, armor: 0.5, telegraph: { shape: "ring", range: 16, color: "#8ec2ff" } },
        { t: 0.95, tag: "guard", counter: "varroRiposte", telegraph: { shape: "ring", range: 21, color: "#e7f3ff" } },
        { t: 0.4, tag: "recover" },
      ],
    },
    varroRiposte: {
      superArmor: true,
      phases: [
        { t: 0.16, tag: "windup", flare: 0.14, cock: 0.8, armor: 1, telegraph: cone(34, 1.2, "#e23b32") },
        { t: 0.1, tag: "strike", armor: 1, hit: hitCone(36, 1.35, { dmg: 16, kb: 160, hitstun: 0.3, stagger: 0.25 }) },
        { t: 0.46, tag: "recover" },
      ],
    },
    varroExecute: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.5, tag: "windup", flare: 0.16, armor: 0.4, telegraph: { shape: "circle", range: 38, color: "#e23b32" } },
        { t: 0.12, tag: "strike", armor: 0.4, hit: { shape: "circle", range: 38, dmg: 16, chip: 8, blockStam: 16, kb: 90, hitstun: 0.2, stagger: 0.3 } },
        { t: 0.2, tag: "gap", armor: 0.45 },
        { t: 0.36, tag: "windup", track: 0.2, flare: 0.16, cock: 1, armor: 0.4, telegraph: cone(40, 1.6, "#e23b32") },
        { t: 0.1, tag: "strike", armor: 0.4, hit: hitCone(42, 1.75, { dmg: 18, kb: 140, hitstun: 0.28, stagger: 0.7, blockStam: 12 }) },
        { t: 0.7, tag: "recover" },
      ],
    },
    /* Quintus exclusive — Measured Feint: fake windup → bait pause → dirty punish through early blocks.
       No new fighter sprite frames; AI timing + telegraph + HUD callout only. */
    quintusFeint: {
      superArmor: true,
      measuredFeint: true,
      phases: [
        { t: 0.34, tag: "windup", track: 0.22, flare: 0.2, cock: 0.9, armor: 0.35, feintCall: true, sigCall: "MEASURED FEINT!", sigColor: "#e8c070", sigSfx: "feint", telegraph: cone(32, 1.05, "#e8c070") },
        { t: 0.42, tag: "gap", armor: 0.4 },
        { t: 0.18, tag: "windup", track: 0.12, flare: 0.12, cock: 1.2, armor: 0.45, telegraph: cone(36, 1.25, "#e23b32") },
        { t: 0.1, tag: "strike", armor: 0.45, hit: hitCone(38, 1.35, { dmg: 14, dirty: true, chip: 10, perfectChip: 4, kb: 110, hitstun: 0.22, stagger: 0.35, blockStam: 12 }) },
        { t: 0.55, tag: "recover" },
      ],
    },
    quintusCut: {
      superArmor: false,
      phases: [
        { t: 0.4, tag: "windup", track: 0.24, flare: 0.16, cock: 0.85, telegraph: cone(30, 1.0, "#f0c84a") },
        { t: 0.1, tag: "strike", hit: hitCone(32, 1.1, { dmg: 11, chip: 3, kb: 80, hitstun: 0.16, stagger: 0.5, blockStam: 7 }) },
        { t: 0.48, tag: "recover" },
      ],
    },
    /* Sabina — Needle Riposte: crisp guard stance; swing into it → fast counter-lunge. Wait/dodge leaves her open. */
    sabinaNeedle: {
      superArmor: true,
      needleRiposte: true,
      phases: [
        { t: 0.2, tag: "windup", track: 0.16, guardRaise: true, armor: 0.5, sigCall: "NEEDLE RIPOSTE!", sigColor: "#3ecfcf", sigSfx: "needle", telegraph: { shape: "ring", range: 14, color: "#3ecfcf" } },
        { t: 0.92, tag: "guard", counter: "sabinaNeedleLunge", telegraph: { shape: "ring", range: 18, color: "#7ef0f0" } },
        { t: 0.58, tag: "recover" },
      ],
    },
    sabinaNeedleLunge: {
      superArmor: true,
      phases: [
        { t: 0.1, tag: "windup", flare: 0.1, cock: 1.05, armor: 0.75, telegraph: cone(30, 1.05, "#e23b32") },
        { t: 0.08, tag: "strike", move: 210, armor: 0.75, hit: hitCone(32, 1.15, { dmg: 13, kb: 135, hitstun: 0.22, stagger: 0.32, blockStam: 8 }) },
        { t: 0.4, tag: "recover" },
      ],
    },
    sabinaCut: {
      superArmor: false,
      phases: [
        { t: 0.28, tag: "windup", track: 0.18, flare: 0.12, cock: 0.7, telegraph: cone(28, 1.05, "#3ecfcf") },
        { t: 0.08, tag: "strike", hit: hitCone(30, 1.15, { dmg: 10, kb: 70, hitstun: 0.14, stagger: 0.55, blockStam: 6 }) },
        { t: 0.16, tag: "gap" },
        { t: 0.22, tag: "windup", track: 0.14, flare: 0.12, cock: 0.8, telegraph: cone(30, 1.1, "#3ecfcf") },
        { t: 0.08, tag: "strike", hit: hitCone(32, 1.2, { dmg: 12, kb: 90, hitstun: 0.18, stagger: 0.4 }) },
        { t: 0.42, tag: "recover" },
      ],
    },
    /* Valeria — Delayed Riposte: same guard-counter as Sabina, longer windup and hold. Sabina timing swings into the still-raised steel. */
    valeriaNeedle: {
      superArmor: true,
      needleRiposte: true,
      phases: [
        { t: 0.38, tag: "windup", track: 0.14, guardRaise: true, armor: 0.5, sigCall: "DELAYED RIPOSTE!", sigColor: "#8aa8b8", sigSfx: "needle", telegraph: { shape: "ring", range: 14, color: "#8aa8b8" } },
        { t: 1.28, tag: "guard", counter: "valeriaNeedleLunge", telegraph: { shape: "ring", range: 18, color: "#c5d8e4" } },
        { t: 0.72, tag: "recover" },
      ],
    },
    valeriaNeedleLunge: {
      superArmor: true,
      phases: [
        { t: 0.24, tag: "windup", flare: 0.14, cock: 1.05, armor: 0.75, telegraph: cone(30, 1.05, "#e23b32") },
        { t: 0.08, tag: "strike", move: 200, armor: 0.75, hit: hitCone(32, 1.15, { dmg: 14, kb: 140, hitstun: 0.22, stagger: 0.34, blockStam: 8 }) },
        { t: 0.46, tag: "recover" },
      ],
    },
    /* Titus — Sand Kick: scrappy low-dmg grit spray; blinds timing/vision and resets range unless punished. */
    titusSand: {
      superArmor: false,
      sandKick: true,
      phases: [
        { t: 0.26, tag: "windup", track: 0.1, flare: 0.14, cock: 0.45, sigCall: "SAND KICK!", sigColor: "#c4a078", sigSfx: "sandkick", telegraph: { shape: "circle", range: 24, color: "#c4a078" } },
        { t: 0.1, tag: "strike", hit: { shape: "circle", range: 26, dmg: 5, kb: 170, hitstun: 0.12, snare: 0.75, sandBlind: 0.95, chip: 2, blockStam: 4 } },
        { t: 0.48, tag: "recover", retreat: 110 },
      ],
    },
    titusDirty: {
      superArmor: false,
      phases: [
        { t: 0.3, tag: "windup", track: 0.16, flare: 0.12, cock: 0.75, telegraph: cone(26, 1.2, "#ff3db8") },
        { t: 0.1, tag: "strike", hit: hitCone(28, 1.3, { dmg: 9, dirty: true, chip: 7, perfectChip: 3, kb: 60, hitstun: 0.12, blockStam: 8 }) },
        { t: 0.38, tag: "recover" },
      ],
    },
    /* Drusus — Showboat Flourish: interruptible pose. Finish steals hype + speed; interrupt staggers him and steals hype for the player. */
    drususShowboat: {
      superArmor: false,
      showboat: true,
      phases: [
        { t: 0.32, tag: "windup", track: 0.18, flare: 0.12, cock: 1.25, sigCall: "SHOWBOAT FLOURISH!", sigColor: "#d4b45a", sigSfx: "showboat", telegraph: { shape: "ring", range: 20, color: "#d4b45a" } },
        { t: 0.55, tag: "pose", cock: 1.4, telegraph: { shape: "ring", range: 22, color: "#f0d78a" } },
        { t: 0.08, tag: "gap", showboatFinish: true },
        { t: 0.42, tag: "recover" },
      ],
    },
    drususBow: {
      superArmor: true,
      phases: [
        { t: 0.5, tag: "windup", track: 0.28, flare: 0.18, cock: 1.1, armor: 0.35, telegraph: cone(34, 1.15, "#d4b45a") },
        { t: 0.12, tag: "strike", armor: 0.35, hit: hitCone(36, 1.25, { dmg: 15, chip: 4, kb: 120, hitstun: 0.22, stagger: 0.55, blockStam: 9 }) },
        { t: 0.58, tag: "recover" },
      ],
    },
    /* Decimus — Veteran's Brace: plant & absorb a light hit, then heavy crush that chunks block stamina. Dodge around, don't trade. */
    decimusBrace: {
      superArmor: true,
      veteranBrace: true,
      phases: [
        { t: 0.26, tag: "windup", guardRaise: true, armor: 0.28, sigCall: "VETERAN'S BRACE!", sigColor: "#c4a078", sigSfx: "brace", telegraph: { shape: "ring", range: 16, color: "#c4a078" } },
        { t: 0.72, tag: "brace", armor: 0.1, telegraph: { shape: "ring", range: 20, color: "#e8d0a8" } },
        { t: 0.52, tag: "windup", track: 0.32, flare: 0.2, cock: 1.25, armor: 0.4, telegraph: cone(40, 1.55, "#e23b32") },
        { t: 0.12, tag: "strike", armor: 0.4, hit: hitCone(42, 1.7, { dmg: 18, chip: 7, kb: 145, hitstun: 0.28, stagger: 0.55, blockStam: 24 }) },
        { t: 0.68, tag: "recover" },
      ],
    },
    aureliusSpear: {
      superArmor: true,
      phases: [
        { t: 0.52, tag: "windup", track: 0.3, flare: 0.16, armor: 0.4, telegraph: { shape: "lane", length: 100, width: 18, color: "#f0d78a" } },
        { t: 0.22, tag: "strike", move: 220, armor: 0.4, hit: { shape: "circle", range: 12, persist: true, dmg: 16, kb: 140, hitstun: 0.24, guardbreak: true, blockDmg: 10, stagger: 0.4 } },
        { t: 0.6, tag: "recover" },
      ],
    },
    aureliusJudgment: {
      superArmor: true,
      phases: [
        { t: 0.48, tag: "windup", track: 0.26, flare: 0.18, cock: 1.05, armor: 0.4, telegraph: cone(36, 0.95, "#f0d78a") },
        { t: 0.1, tag: "strike", armor: 0.4, hit: hitCone(38, 1.05, { dmg: 17, chip: 5, kb: 100, hitstun: 0.2, stagger: 0.7, blockStam: 10 }) },
        { t: 0.55, tag: "recover" },
      ],
    },
    /* Aurelius — Pride's Fury: ego flurry below half HP / after a clean hit; harder as he bleeds; long punish after hit 3. */
    aureliusFury: {
      superArmor: true,
      prideFury: true,
      scales: true,
      phases: [
        { t: 0.2, tag: "windup", track: 0.12, flare: 0.12, cock: 0.9, armor: 0.4, sigCall: "PRIDE'S FURY!", sigColor: "#f0d78a", sigSfx: "pride", telegraph: cone(32, 1.05, "#f0d78a") },
        { t: 0.08, tag: "strike", armor: 0.4, hit: hitCone(34, 1.15, { dmg: 9, kb: 65, hitstun: 0.1, blockStam: 6 }) },
        { t: 0.09, tag: "gap", armor: 0.45 },
        { t: 0.16, tag: "windup", track: 0.1, flare: 0.1, cock: 0.95, armor: 0.4, telegraph: cone(34, 1.15, "#f0d78a") },
        { t: 0.08, tag: "strike", armor: 0.4, hit: hitCone(36, 1.25, { dmg: 11, kb: 75, hitstun: 0.12, blockStam: 7 }) },
        { t: 0.09, tag: "gap", armor: 0.45 },
        { t: 0.26, tag: "windup", track: 0.14, flare: 0.16, cock: 1.2, armor: 0.35, telegraph: cone(40, 1.45, "#e23b32") },
        { t: 0.1, tag: "strike", armor: 0.35, hit: hitCone(42, 1.55, { dmg: 15, chip: 5, kb: 125, hitstun: 0.22, stagger: 0.55, blockStam: 11 }) },
        { t: 0.75, tag: "recover" },
      ],
    },
    aeliaJudgment: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.4, tag: "windup", track: 0.22, flare: 0.14, cock: 1, armor: 0.35, telegraph: cone(34, 1.1, "#f0c84a") },
        { t: 0.1, tag: "strike", armor: 0.35, hit: hitCone(36, 1.2, { dmg: 9, stagger: 0.35, blockStam: 6 }) },
        { t: 0.18, tag: "gap", armor: 0.4 },
        { t: 0.5, tag: "windup", track: 0.22, flare: 0.18, cock: 1.3, armor: 0.35, telegraph: cone(42, 1.9, "#e23b32") },
        { t: 0.12, tag: "strike", armor: 0.35, hit: hitCone(44, 2.05, { dmg: 22, chip: 8, kb: 150, hitstun: 0.3, stagger: 0.95, blockStam: 14 }) },
        { t: 0.2, tag: "gap", armor: 0.4 },
        { t: 0.34, tag: "windup", track: 0.16, flare: 0.14, cock: 0.9, armor: 0.35, telegraph: cone(34, 1.15, "#f0c84a") },
        { t: 0.1, tag: "strike", armor: 0.35, hit: hitCone(36, 1.25, { dmg: 10, stagger: 0.4, blockStam: 6 }) },
        { t: 0.72, tag: "recover" },
      ],
    },
    aeliaSpear: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.62, tag: "windup", track: 0.36, flare: 0.16, armor: 0.4, telegraph: { shape: "lane", length: 132, width: 18, color: "#f08a3a" } },
        { t: 0.28, tag: "strike", move: 270, armor: 0.4, hit: { shape: "circle", range: 13, persist: true, dmg: 18, kb: 160, hitstun: 0.26, guardbreak: true, blockDmg: 12, stagger: 0.4 } },
        { t: 0.66, tag: "recover" },
      ],
    },
    aeliaSun: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.7, tag: "windup", flare: 0.18, armor: 0.35, telegraph: { shape: "circle", range: 54, color: "#e23b32" } },
        { t: 0.12, tag: "strike", armor: 0.35, hit: { shape: "circle", range: 54, dmg: 20, chip: 10, blockStam: 22, kb: 100, hitstun: 0.24, stagger: 0.35 } },
        { t: 0.74, tag: "recover" },
      ],
    },
    aeliaAegis: {
      superArmor: true,
      phases: [
        { t: 0.24, tag: "windup", guardRaise: true, armor: 0.5, telegraph: { shape: "ring", range: 18, color: "#e8c070" } },
        { t: 1.0, tag: "guard", counter: "aeliaRebuke", telegraph: { shape: "ring", range: 22, color: "#fff1c4" } },
        { t: 0.42, tag: "recover" },
      ],
    },
    aeliaRebuke: {
      superArmor: true,
      phases: [
        { t: 0.14, tag: "windup", flare: 0.14, cock: 0.7, armor: 1, telegraph: cone(36, 1.35, "#e23b32") },
        { t: 0.1, tag: "strike", armor: 1, hit: hitCone(38, 1.45, { dmg: 18, kb: 170, hitstun: 0.32, stagger: 0.2 }) },
        { t: 0.5, tag: "recover" },
      ],
    },
    aeliaWheel: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.4, tag: "windup", flare: 0.14, armor: 0.4, telegraph: { shape: "circle", range: 34, color: "#f4e7c2" } },
        { t: 1.15, tag: "spin", move: 34, tick: 0.32, armor: 0.35, telegraph: { shape: "circle", range: 34, color: "#f4e7c2" }, hit: { shape: "circle", range: 34, dmg: 9, chip: 4, blockStam: 12, kb: 50, hitstun: 0.1 } },
        { t: 0.7, tag: "recover" },
      ],
    },
    javelinThrow: {
      superArmor: false,
      phases: [
        { t: 0.55, tag: "windup", track: 0.4, flare: 0.16, armor: 0.25, telegraph: { shape: "lane", length: 118, width: 14, color: "#f08a3a" } },
        { t: 0.12, tag: "strike", armor: 0.25, hit: { shape: "lane", length: 118, width: 14, dmg: 14, kb: 70, hitstun: 0.2, blockStam: 8, stagger: 0.35 } },
        { t: 0.7, tag: "recover" },
      ],
    },
    archerSidestep: {
      superArmor: false,
      phases: [
        { t: 0.28, tag: "windup", flare: 0.12, armor: 0.3, telegraph: { shape: "cone", range: 26, arc: 1.0, color: "#f0c84a" } },
        { t: 0.1, tag: "strike", hit: { shape: "cone", range: 28, arc: 1.1, dmg: 8, kb: 60, hitstun: 0.14, stagger: 0.4, blockStam: 5 } },
        { t: 0.4, tag: "recover" },
      ],
    },
    rushDash: {
      superArmor: true,
      phases: [
        { t: 0.38, tag: "windup", track: 0.2, flare: 0.14, armor: 0.35, telegraph: { shape: "lane", length: 70, width: 16, color: "#f08a3a" } },
        { t: 0.18, tag: "strike", move: 280, armor: 0.35, hit: { shape: "circle", range: 11, persist: true, dmg: 12, kb: 110, hitstun: 0.18, dirty: true, chip: 8, perfectChip: 4, stagger: 0.25 } },
        { t: 0.42, tag: "recover" },
      ],
    },
    rushFlurry: {
      superArmor: false,
      phases: [
        { t: 0.28, tag: "windup", track: 0.16, flare: 0.12, cock: 0.8, telegraph: { shape: "cone", range: 26, arc: 1.3, color: "#f0c84a" } },
        { t: 0.08, tag: "strike", hit: { shape: "cone", range: 28, arc: 1.4, dmg: 7, kb: 50, hitstun: 0.1, stagger: 0.3, blockStam: 4 } },
        { t: 0.12, tag: "gap" },
        { t: 0.22, tag: "windup", track: 0.1, flare: 0.12, cock: 0.8, telegraph: { shape: "cone", range: 28, arc: 1.4, color: "#f0c84a" } },
        { t: 0.08, tag: "strike", hit: { shape: "cone", range: 30, arc: 1.5, dmg: 8, kb: 70, hitstun: 0.14, stagger: 0.45, blockStam: 5 } },
        { t: 0.45, tag: "recover" },
      ],
    },
    /* Act V · Rigged Executioner */
    execSlam: {
      superArmor: true,
      phases: [
        { t: 1.05, tag: "windup", track: 0.7, flare: 0.2, cock: 1.35, armor: 0.35, telegraph: { shape: "cone", range: 40, arc: 1.8, color: "#e23b32" } },
        { t: 0.14, tag: "strike", armor: 0.35, hit: { shape: "cone", range: 44, arc: 2.0, dmg: 36, chip: 10, blockStam: 16, kb: 170, hitstun: 0.36, stagger: 1.1 } },
        { t: 1.05, tag: "recover" },
      ],
    },
    execCharge: {
      superArmor: true,
      phases: [
        { t: 0.72, tag: "windup", track: 0.4, flare: 0.18, cock: 0.5, armor: 0.35, telegraph: { shape: "lane", length: 118, width: 26, color: "#f08a3a" } },
        { t: 0.32, tag: "strike", move: 240, armor: 0.35, hit: { shape: "circle", range: 15, persist: true, dmg: 24, kb: 180, hitstun: 0.3, guardbreak: true, blockDmg: 14, stagger: 0.55 } },
        { t: 0.85, tag: "recover" },
      ],
    },
    execCleave: {
      superArmor: true,
      phases: [
        { t: 0.58, tag: "windup", track: 0.32, flare: 0.16, cock: 1, armor: 0.35, telegraph: cone(36, 1.2, "#f0c84a") },
        { t: 0.12, tag: "strike", armor: 0.35, hit: hitCone(38, 1.35, { dmg: 18, stagger: 0.55, blockStam: 10, kb: 100, hitstun: 0.2 }) },
        { t: 0.22, tag: "gap", armor: 0.4 },
        { t: 0.48, tag: "windup", track: 0.22, flare: 0.16, cock: 1.2, armor: 0.35, telegraph: cone(40, 1.6, "#e23b32") },
        { t: 0.12, tag: "strike", armor: 0.35, hit: hitCone(42, 1.75, { dmg: 22, stagger: 0.7, blockStam: 12, kb: 130, hitstun: 0.26 }) },
        { t: 0.9, tag: "recover" },
      ],
    },
    execGuard: {
      superArmor: true,
      phases: [
        { t: 0.28, tag: "windup", track: 0.28, guardRaise: true, armor: 0.5, telegraph: { shape: "ring", range: 18, color: "#8ec2ff" } },
        { t: 1.1, tag: "guard", telegraph: { shape: "ring", range: 22, color: "#e7f3ff" } },
        { t: 0.55, tag: "recover" },
      ],
    },
    /* Act V · Varro Phase 1 — almost trivial, ceremonial */
    legendCeremonial: {
      superArmor: false,
      phases: [
        { t: 0.95, tag: "windup", track: 0.55, flare: 0.28, cock: 0.9, telegraph: cone(32, 1.1, "#ffe14a") },
        { t: 0.14, tag: "strike", hit: hitCone(34, 1.2, { dmg: 8, stagger: 0.4, blockStam: 6, kb: 70, hitstun: 0.16 }) },
        { t: 1.15, tag: "recover" },
      ],
    },
    legendGloveTap: {
      superArmor: false,
      phases: [
        { t: 0.85, tag: "windup", track: 0.4, flare: 0.24, cock: 0.55, telegraph: { shape: "lane", length: 70, width: 18, color: "#f0c84a" } },
        { t: 0.18, tag: "strike", move: 140, hit: { shape: "circle", range: 12, persist: true, dmg: 7, kb: 80, hitstun: 0.14, stagger: 0.3 } },
        { t: 1.0, tag: "recover" },
      ],
    },
    legendGuard: {
      superArmor: true,
      phases: [
        { t: 0.4, tag: "windup", track: 0.35, guardRaise: true, armor: 0.45, telegraph: { shape: "ring", range: 18, color: "#ffe14a" } },
        { t: 1.25, tag: "guard", telegraph: { shape: "ring", range: 20, color: "#fff1c4" } },
        { t: 0.7, tag: "recover" },
      ],
    },
    /* Act V · Varro Phase 2 — First Legend unleashed */
    legendCombo: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.38, tag: "windup", track: 0.22, flare: 0.14, cock: 0.9, armor: 0.35, telegraph: cone(34, 1.15, "#f0c84a") },
        { t: 0.09, tag: "strike", armor: 0.35, hit: hitCone(36, 1.25, { dmg: 12, stagger: 0.4, blockStam: 8, kb: 85, hitstun: 0.14 }) },
        { t: 0.14, tag: "gap", armor: 0.4 },
        { t: 0.28, tag: "windup", track: 0.14, flare: 0.12, cock: 1, armor: 0.35, telegraph: cone(36, 1.35, "#f0c84a") },
        { t: 0.09, tag: "strike", armor: 0.35, hit: hitCone(38, 1.4, { dmg: 13, stagger: 0.45, blockStam: 8, kb: 95, hitstun: 0.16 }) },
        { t: 0.16, tag: "gap", armor: 0.4 },
        { t: 0.42, tag: "windup", track: 0.2, flare: 0.16, cock: 1.35, armor: 0.35, telegraph: cone(42, 1.9, "#e23b32") },
        { t: 0.11, tag: "strike", armor: 0.35, hit: hitCone(44, 2.05, { dmg: 22, stagger: 0.95, blockStam: 14, kb: 155, hitstun: 0.3 }) },
        { t: 0.72, tag: "recover" },
      ],
    },
    legendRush: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.48, tag: "windup", track: 0.28, flare: 0.16, cock: 0.45, armor: 0.35, telegraph: { shape: "lane", length: 124, width: 22, color: "#f08a3a" } },
        { t: 0.26, tag: "strike", move: 270, armor: 0.35, hit: { shape: "circle", range: 14, persist: true, dmg: 18, kb: 175, hitstun: 0.28, guardbreak: true, blockDmg: 12, stagger: 0.5 } },
        { t: 0.62, tag: "recover" },
      ],
    },
    legendFeint: {
      superArmor: false,
      measuredFeint: true,
      phases: [
        { t: 0.32, tag: "windup", track: 0.2, flare: 0.18, cock: 1, feintCall: true, telegraph: cone(34, 1.2, "#ffe14a") },
        { t: 0.28, tag: "gap", bait: true },
        { t: 0.18, tag: "windup", track: 0.08, flare: 0.12, cock: 1.1, armor: 0.5, telegraph: cone(36, 1.35, "#e23b32") },
        { t: 0.1, tag: "strike", armor: 0.5, hit: hitCone(38, 1.45, { dmg: 16, dirty: true, chip: 8, perfectChip: 4, stagger: 0.55, blockStam: 12, kb: 120, hitstun: 0.22 }) },
        { t: 0.55, tag: "recover" },
      ],
    },
    /* Mirror Salute — exclusive Phase 2 signature: steals hype unless punished / answered with Q. */
    legendMirror: {
      superArmor: false,
      mirrorSalute: true,
      phases: [
        {
          t: 0.85, tag: "windup", track: 0.5, flare: 0.35, cock: 0.3, armor: 0.2,
          sigCall: "MIRROR SALUTE!", sigColor: "#ffe14a", sigSfx: "crowd",
          mirrorWindup: true,
          telegraph: { shape: "ring", range: 26, color: "#ffe14a" },
        },
        { t: 0.35, tag: "roar", mirrorSteal: true },
        {
          t: 0.22, tag: "windup", track: 0.1, flare: 0.14, cock: 1.2, armor: 0.4,
          telegraph: cone(40, 1.6, "#e23b32"),
        },
        { t: 0.12, tag: "strike", armor: 0.4, hit: hitCone(42, 1.75, { dmg: 20, stagger: 0.7, blockStam: 14, kb: 140, hitstun: 0.26 }) },
        { t: 0.7, tag: "recover" },
      ],
    },
    legendExecute: {
      superArmor: true,
      scales: true,
      phases: [
        { t: 0.55, tag: "windup", track: 0.3, flare: 0.18, cock: 1.4, armor: 0.4, telegraph: cone(40, 1.7, "#e23b32") },
        { t: 0.12, tag: "strike", armor: 0.4, hit: hitCone(42, 1.85, { dmg: 28, stagger: 1.1, blockStam: 18, kb: 190, hitstun: 0.36 }) },
        { t: 0.85, tag: "recover" },
      ],
    },
  };

  // Only the successors use these patterns. A retreat and its throw share
  // one pattern so a second random roll cannot silently cancel the throw.
  PATTERNS.muscaBait={phases:[
    {t:.34,tag:"gap",retreat:86,sigCall:"FAKE RETREAT!",sigColor:"#ff84cc"},
    {t:.44,tag:"windup",track:.16,flare:.15,cock:.7,knife:true,telegraph:{shape:"lane",length:94,width:13,color:"#ff84cc"}},
    {t:.09,tag:"strike",hit:{shape:"lane",length:94,width:13,dmg:9,chip:2,kb:62,hitstun:.15,stagger:.5,blockStam:6}},
    {t:.56,tag:"recover"}]};
  PATTERNS.mariusRush={superArmor:true,phases:[
    {t:.66,tag:"windup",track:.24,flare:.20,armor:.4,cock:.8,sigCall:"SHIELD CHARGE!",sigColor:"#ffb377",telegraph:{shape:"lane",length:84,width:24,color:"#ff9e51"}},
    {t:.30,tag:"strike",move:222,armor:.4,hit:{shape:"circle",range:12,persist:true,dmg:16,kb:145,hitstun:.21,guardbreak:true,blockDmg:8,stagger:.55}},
    {t:.84,tag:"recover"}]};
  PATTERNS.euclidRead={phases:[
    {t:.49,tag:"windup",track:0,flare:.16,cock:1.1,sigCall:"PREDICTIVE CUT!",sigColor:"#ffde75",telegraph:cone(46,1.08,"#ffde75")},
    {t:.13,tag:"strike",hit:hitCone(46,1.08,{dmg:14,kb:95,hitstun:.19,chip:4,stagger:.5,blockStam:9})},
    {t:.57,tag:"recover"}]};
  PATTERNS.cassianScript={showboat:true,phases:[
    {t:.28,tag:"windup",track:.15,flare:.12,cock:1.2,sigCall:"SCRIPTED FLOURISH!",sigColor:"#ff83be",telegraph:{shape:"ring",range:21,color:"#ff83be"}},
    {t:.51,tag:"pose",telegraph:{shape:"ring",range:23,color:"#ffbd53"}},
    {t:.09,tag:"gap",showboatFinish:true},{t:.47,tag:"recover"}]};
  PATTERNS.luciusGuard={superArmor:true,phases:[
    {t:.37,tag:"windup",guardRaise:true,armor:.55,sigCall:"ADAPTIVE GUARD!",sigColor:"#ffd36d",telegraph:{shape:"ring",range:16,color:"#ffd36d"}},
    {t:.71,tag:"guard",counter:"aureliusJudgment",telegraph:{shape:"ring",range:21,color:"#ffd36d"}},
    {t:.6,tag:"recover"}]};

  const KINDS = {
    retiarius: { sprite: "retiarius", hp: 84, speed: 42, r: 8, prefer: 50, think: 0.3, weapon: { len: 20, thick: 1, color: "#9aa3b2", edge: "#ff3db8", barbed: true } },
    murmillo: { sprite: "murmillo", hp: 116, speed: 30, r: 10, prefer: 26, think: 0.34, weapon: { len: 16, thick: 2, color: "#d5dbe6", edge: "#050308", jagged: true } },
    veteran: { sprite: "veteran", hp: 150, speed: 36, r: 9, prefer: 30, think: 0.24, weapon: { len: 20, thick: 1, color: "#e4e7ee", edge: "#ff2d4a", jagged: true } },
    lion: { sprite: "lion", hp: 126, speed: 66, r: 10, prefer: 30, think: 0.16, weapon: null },
    twin: { sprite: "twin", hp: 74, speed: 36, r: 8, prefer: 26, think: 0.26, weapon: { len: 16, thick: 1, color: "#c8d0dc", edge: "#ff2d4a", jagged: true } },
    varro: { sprite: "varro", hp: 210, speed: 40, r: 9, prefer: 32, think: 0.2, weapon: { len: 22, thick: 1, color: "#f4efe6", edge: "#ff3db8", jagged: true } },
    aelia: { sprite: "aelia", hp: 255, speed: 36, r: 10, prefer: 34, think: 0.18, weapon: { len: 26, thick: 1, color: "#ffe14a", edge: "#050308", jagged: true } },
    archer: { sprite: "archer", hp: 72, speed: 38, r: 8, prefer: 72, think: 0.28, weapon: { len: 18, thick: 1, color: "#2ef0e0", edge: "#050308" } },
    rusher: { sprite: "rusher", hp: 68, speed: 78, r: 7, prefer: 22, think: 0.14, weapon: { len: 12, thick: 1, color: "#f4efe6", edge: "#ff2d4a", jagged: true } },
    /* Story rivals — reuse existing sprites; palette / AI differentiate. No new frames. */
    sabina: { sprite: "rusher", hp: 88, speed: 72, r: 7, prefer: 24, think: 0.15, weapon: { len: 14, thick: 1, color: "#3ecfcf", edge: "#0a2a2a", jagged: true } },
    titus: { sprite: "rusher", hp: 78, speed: 80, r: 7, prefer: 20, think: 0.12, weapon: { len: 12, thick: 1, color: "#ff3db8", edge: "#050308", jagged: true } },
    drusus: { sprite: "murmillo", hp: 128, speed: 34, r: 10, prefer: 28, think: 0.28, weapon: { len: 18, thick: 2, color: "#d4b45a", edge: "#050308", jagged: true } },
    decimus: { sprite: "veteran", hp: 150, speed: 36, r: 9, prefer: 30, think: 0.24, weapon: { len: 20, thick: 1, color: "#c4a078", edge: "#3a2010", jagged: true } },
    aurelius: { sprite: "varro", hp: 198, speed: 38, r: 9, prefer: 34, think: 0.19, weapon: { len: 24, thick: 1, color: "#f0d78a", edge: "#050308", jagged: true } },
    quintus: { sprite: "veteran", hp: 132, speed: 40, r: 9, prefer: 30, think: 0.22, weapon: { len: 18, thick: 1, color: "#e8c070", edge: "#3a2010", jagged: true } },
    /* Handcrafted successors — same sprites as predecessors; stats and palette shift. No new frames. */
    valeria: { sprite: "rusher", hp: 92, speed: 68, r: 7, prefer: 26, think: 0.18, weapon: { len: 15, thick: 1, color: "#8aa8b8", edge: "#1a2830", jagged: true } },
    musca: { sprite: "rusher", hp: 74, speed: 84, r: 7, prefer: 18, think: 0.11, weapon: { len: 11, thick: 1, color: "#d8a0c8", edge: "#050308", jagged: true } },
    marius: { sprite: "veteran", hp: 158, speed: 34, r: 9, prefer: 28, think: 0.22, weapon: { len: 20, thick: 2, color: "#b8a070", edge: "#2a1810", jagged: true } },
    euclid: { sprite: "veteran", hp: 128, speed: 42, r: 9, prefer: 32, think: 0.18, weapon: { len: 19, thick: 1, color: "#d4c090", edge: "#2a2010", jagged: true } },
    cassian: { sprite: "murmillo", hp: 122, speed: 36, r: 10, prefer: 30, think: 0.26, weapon: { len: 18, thick: 2, color: "#e0c46a", edge: "#050308", jagged: true } },
    lucius: { sprite: "varro", hp: 206, speed: 40, r: 9, prefer: 32, think: 0.17, weapon: { len: 24, thick: 1, color: "#e8d090", edge: "#050308", jagged: true } },
    /* Act V finale foes */
    executioner: {
      sprite: "brute", hp: 280, speed: 28, r: 12, prefer: 30, think: 0.32,
      weapon: { len: 26, thick: 3, color: "#8a7060", edge: "#050308", brutal: true },
    },
    firstLegend: {
      sprite: "boss", hp: 160, speed: 26, r: 11, prefer: 34, think: 0.42,
      weapon: { len: 24, thick: 1, color: "#ffe14a", edge: "#050308", jagged: true },
    },
  };

  const ARENAS = {
    pit: { hazards: ["brazier", "brazier"], theme: "night" },
    provincial: { hazards: ["pillar", "pillar"], theme: "wood" },
    colosseum: { hazards: ["pillar", "brazier", "spikes"], theme: "marble" },
    finals: { hazards: ["pillar", "brazier", "brazier", "spikes"], theme: "imperial" },
    endless: { hazards: ["pillar", "brazier", "spikes"], theme: "challenge" },
    /* Act V Rigged Executioner — trapdoor / weighted gate sand. */
    rigged: { hazards: ["pillar", "trapdoor", "trapdoor", "spikes"], theme: "imperial" },
  };

  function weighted(e, pairs) {
    const bag = [];
    pairs.forEach((p) => { if (p[1] > 0) bag.push({ id: p[0], w: p[1] }); });
    if (!bag.length) return "trident";
    if (e.lastPat && bag.length > 1) {
      bag.forEach((b) => { if (b.id === e.lastPat) b.w *= 0.28; });
    }
    let total = 0;
    bag.forEach((b) => { total += b.w; });
    let r = Math.random() * total;
    for (let i = 0; i < bag.length; i++) {
      r -= bag[i].w;
      if (r <= 0) return bag[i].id;
    }
    return bag[0].id;
  }

  function pick(e, ctx) {
    if (e.kind==="euclid" && ctx.repeating && e.lastPat!=="euclidRead")return "euclidRead";
    if (e.kind==="lucius" && ctx.repeatedTool && e.lastPat!=="luciusGuard")return "luciusGuard";
    const d = ctx.dist;
    const mash = ctx.swings >= 3 && d < 46;
    const blocking = ctx.blocking;
    if (e.kind === "retiarius") {
      return weighted(e, [["netCast", d > 36 ? 6 : 2], ["trident", d < 42 ? 6 : 3]]);
    }
    if (e.kind === "murmillo") {
      return weighted(e, [
        ["shieldBash", blocking ? 6 : 4],
        ["shieldHook", 4],
        ["shieldWall", mash ? 8 : 1.4],
      ]);
    }
    if (e.kind === "veteran") {
      return weighted(e, [
        ["vetCombo", 5],
        ["vetLunge", d > 48 ? 5 : 2],
        ["vetGuard", mash ? 8 : 1.3],
      ]);
    }
    if (e.kind === "lion") {
      return weighted(e, [["lionPounce", d > 40 ? 6 : 3], ["lionMaul", d < 46 ? 5 : 2]]);
    }
    if (e.kind === "twin") {
      return e.role === "sweep" ? "twinSweep" : "twinJab";
    }
    if (e.kind === "varro") {
      const low = ctx.hp <= 0.45;
      return weighted(e, [
        ["varroRead", 5],
        ["varroRush", blocking || d > 54 ? 6 : 2],
        ["varroAegis", mash ? 8 : 1.5],
        ["varroExecute", low ? 5 : 0],
      ]);
    }
    if (e.kind === "aelia") {
      return weighted(e, [
        ["aeliaJudgment", 5],
        ["aeliaSpear", d > 50 || blocking ? 5 : 2],
        ["aeliaSun", 4],
        ["aeliaAegis", mash ? 8 : 1.4],
        ["aeliaWheel", e.enraged ? 4 : 0],
      ]);
    }
    if (e.kind === "archer") {
      return weighted(e, [
        ["javelinThrow", d > 40 ? 7 : 3],
        ["archerSidestep", d < 36 ? 6 : 2],
      ]);
    }
    if (e.kind === "rusher") {
      return weighted(e, [
        ["rushDash", d > 34 || blocking ? 6 : 3],
        ["rushFlurry", d < 40 ? 6 : 3],
      ]);
    }
    if (e.kind === "sabina") {
      return weighted(e, [
        ["sabinaNeedle", mash || blocking ? 8 : 3.5],
        ["sabinaCut", 5],
        ["rushDash", d > 36 || blocking ? 5 : 2],
        ["rushFlurry", d < 38 ? 4 : 2],
      ]);
    }
    if (e.kind === "titus") {
      return weighted(e, [
        ["titusSand", mash || d < 30 ? 8 : 2.5],
        ["titusDirty", blocking ? 7 : 5],
        ["rushDash", d > 32 ? 5 : 3],
        ["rushFlurry", 4],
      ]);
    }
    if (e.kind === "drusus") {
      return weighted(e, [
        ["drususShowboat", d > 34 && !mash ? 6 : 2.5],
        ["drususBow", 5],
        ["shieldBash", blocking ? 5 : 3],
        ["shieldHook", 4],
        ["shieldWall", mash ? 6 : 1.2],
      ]);
    }
    if (e.kind === "decimus") {
      return weighted(e, [
        ["decimusBrace", mash || blocking ? 9 : 3.5],
        ["vetCombo", 5],
        ["vetLunge", d > 48 ? 5 : 2],
        ["vetGuard", mash && !blocking ? 4 : 1.2],
      ]);
    }
    if (e.kind === "aurelius") {
      if (e.prideReady) {
        e.prideReady = false;
        return "aureliusFury";
      }
      const low = ctx.hp <= 0.5;
      return weighted(e, [
        ["aureliusFury", low ? 7 : 1.5],
        ["aureliusJudgment", 5],
        ["aureliusSpear", d > 48 || blocking ? 6 : 2],
        ["varroAegis", mash ? 7 : 1.4],
      ]);
    }
    if (e.kind === "quintus") {
      /* Measured Feint is exclusive to Quintus — bait early blocks, then dirty punish. */
      return weighted(e, [
        ["quintusFeint", blocking ? 9 : (mash ? 6 : 4)],
        ["quintusCut", 5],
        ["vetLunge", d > 46 ? 4 : 2],
        ["vetGuard", mash && !blocking ? 5 : 1.2],
      ]);
    }
    if (e.kind === "valeria") {
      /* Delayed Riposte — longer hold than Sabina; Sabina-timing swings into the guard. */
      return weighted(e, [
        ["valeriaNeedle", mash || blocking ? 8 : 4],
        ["sabinaCut", 5],
        ["rushDash", d > 38 || blocking ? 4 : 2],
        ["rushFlurry", d < 36 ? 3 : 2],
      ]);
    }
    if (e.kind === "musca") {
      /* Fake retreat bias — sand kick backs off, then a throw if you chase. */
      return weighted(e, [
        ["muscaBait", d < 52 ? 9 : 2],
        ["titusDirty", blocking ? 6 : 4],
        ["javelinThrow", d > 36 ? 7 : 2],
        ["rushDash", d > 40 ? 3 : 2],
        ["rushFlurry", 3],
      ]);
    }
    if (e.kind === "marius") {
      /* Shield charge + disciplined sequences. */
      return weighted(e, [
        ["mariusRush", d > 36 || blocking ? 8 : 4],
        ["decimusBrace", mash || blocking ? 7 : 3],
        ["vetCombo", 6],
        ["vetGuard", mash && !blocking ? 3 : 1.2],
      ]);
    }
    if (e.kind === "euclid") {
      /* Predictive feints — higher Measured Feint weight than Quintus. */
      return weighted(e, [
        ["euclidRead",ctx.repeating ? 16 : 5], ["quintusFeint",blocking ? 6 : 2],
        ["quintusCut", 4],
        ["vetLunge", d > 46 ? 4 : 2],
        ["vetGuard", mash && !blocking ? 4 : 1.2],
      ]);
    }
    if (e.kind === "cassian") {
      /* Crowd-dependent showboat — pose when the sand is quiet, panic-wall when mashed. */
      return weighted(e, [
        ["cassianScript",ctx.hype>=65 ? 10 : 5],
        ["drususBow", 5],
        ["shieldBash", blocking ? 5 : 3],
        ["shieldHook", 4],
        ["shieldWall", mash ? 7 : 1.4],
      ]);
    }
    if (e.kind === "lucius") {
      if (e.prideReady) {
        e.prideReady = false;
        return "aureliusFury";
      }
      const low = ctx.hp <= 0.55;
      return weighted(e, [
        ["aureliusFury", low ? 8 : 2],
        ["aureliusJudgment", 5],
        ["aureliusSpear", d > 48 || blocking ? 6 : 2],
        ["luciusGuard",ctx.repeatedTool || mash ? 14 : 3],
      ]);
    }
    if (e.kind === "executioner") {
      return weighted(e, [
        ["execSlam", 5],
        ["execCharge", d > 48 || blocking ? 6 : 2],
        ["execCleave", 4],
        ["execGuard", mash ? 7 : 1.2],
      ]);
    }
    if (e.kind === "firstLegend") {
      /* Phase 1: ceremonial / trivial. Phase 2: First Legend unleashed. */
      if ((e.legendPhase | 0) < 2) {
        return weighted(e, [
          ["legendCeremonial", 6],
          ["legendGloveTap", d > 40 ? 4 : 2],
          ["legendGuard", mash ? 5 : 1.5],
        ]);
      }
      return weighted(e, [
        ["legendCombo", 5],
        ["legendRush", d > 50 || blocking ? 6 : 2],
        ["legendFeint", mash || blocking ? 7 : 3],
        ["legendMirror", d > 28 && !mash ? 5 : 1.5],
        ["legendGuard", mash ? 4 : 1],
        ["legendExecute", ctx.hp <= 0.35 ? 4 : 0],
      ]);
    }
    return "trident";
  }

  function randomName() {
    return PRAE[Math.floor(Math.random() * PRAE.length)] + " " + COG[Math.floor(Math.random() * COG.length)];
  }

  function emptyLegend() {
    return {
      v: 2,
      points: 0,
      owned: { blade: false, breath: false, scar: false },
      hall: [],
      endlessBest: 0,
    };
  }

  function migrateLegend(data) {
    const base = emptyLegend();
    if (!data || typeof data !== "object") return base;
    base.points = Math.max(0, data.points | 0);
    if (data.owned) {
      base.owned.blade = !!data.owned.blade;
      base.owned.breath = !!data.owned.breath;
      base.owned.scar = !!data.owned.scar;
    }
    if (Array.isArray(data.hall)) {
      base.hall = data.hall.filter(h => h && typeof h === "object").slice(0, 12).map((h) => ({
        name: String(h.name || "Unknown"),
        fate: String(h.fate || ""),
        points: h.points | 0,
        fame: h.fame | 0,
        record: h.record && typeof h.record === "object" ? h.record : null,
      }));
    }
    base.endlessBest = Math.max(0, data.endlessBest | 0);
    return base;
  }

  function load() {
    for (const key of [KEY,KEY_LEGACY]) {
      try {
        const data = JSON.parse(localStorage.getItem(key));
        if (!data || typeof data !== "object" || Array.isArray(data)) continue;
        const meta = migrateLegend(data);
        // A failed migration must leave the only good copy in place.
        if (key === KEY_LEGACY && save(meta)) {
          try { localStorage.removeItem(KEY_LEGACY); } catch (err) { /* keep the backup */ }
        }
        return meta;
      } catch (err) { /* inaccessible or malformed, try the older key */ }
    }
    return emptyLegend();
  }

  function save(meta) {
    try {
      localStorage.setItem(KEY, JSON.stringify(meta));
      return true;
    } catch (err) { return false; }
  }

  function score(info) {
    let pts;
    if (!info.careerWins) {
      if (info.act1Cleared >= 4) pts = 3;
      else if (info.act1Cleared >= 2) pts = 2;
      else pts = 1;
    } else {
      pts = 2 + info.careerWins * 2;
    }
    if (info.champion) pts += 8;
    return pts;
  }

  function bank(meta, entry) {
    meta.points += entry.points;
    meta.hall.unshift({
      name: entry.name,
      fate: entry.fate,
      points: entry.points,
      fame: entry.fame || 0,
      record: entry.record || null,
    });
    if (meta.hall.length > 12) meta.hall.length = 12;
    save(meta);
    return entry.points;
  }

  function buyUnlock(meta, id) {
    const u = UNLOCKS.find((x) => x.id === id);
    if (!u) return { ok: false, msg: "Nothing by that name." };
    if (meta.owned[id]) return { ok: false, msg: "Already yours. The next prisoner carries it." };
    if (meta.points < u.cost) return { ok: false, msg: "Not enough Legend. The yard is patient." };
    meta.points -= u.cost;
    meta.owned[id] = true;
    save(meta);
    return { ok: true, msg: u.name + " will be waiting at the next pit." };
  }

  const PATHS = {
    wolf: { name:"Pit Wolf", ranks:[
      ["Honed edge","Up to +2 damage per hit. Fast weapons gain less per hit."],
      ["Bloodlust","Deal 60% more damage below half health."],
      ["Thunder","Every third hit in a combo deals double damage."],
    ]},
    iron: { name:"Iron Guard", ranks:[
      ["Tough hide","+15 maximum and current HP."],
      ["Brace","+2 defense, even in rags."],
      ["Reversal","Perfect blocks heal 12 HP and restore all stamina."],
    ]},
    idol: { name:"Crowd Idol", ranks:[
      ["Showboat","Earn Hype 25% faster."],
      ["Patronage","+18 denarii per win and two more fans."],
      ["Ovation","Open each bout with 50 Hype."],
    ]},
  };

  function talentPoints(run) {
    const spent = Object.values(run.ranks).reduce((sum,n)=>sum+n,0);
    return Math.max(0, Math.min(9,run.wins + 1) - spent);
  }

  function logBout(run, name, result) {
    run.journal.unshift("S" + run.season + " · " + name + " · " + result);
    run.journal.length = Math.min(run.journal.length, 12);
  }

  function rival(run) {
    return run.season % 2 === 0 ? "vesper" : "aelia";
  }

  function defend(run) {
    if (!run.crowned) return false;
    run.crowned = false;
    run.season++;
    // Once a new season starts they can meet again on the main card.
    for (const record of Object.values(run.glory.records)) record.open = false;
    run.beaten = {};
    run.grudge = null;
    run.deepCut = false;
    run.hp = hpMax(run);
    freshness(run);
    run.glory.choice = null;
    run.note = "Season " + run.season + ". " + fightById(rival(run)).title + " wants your crown. Rival fighters hit harder and carry bigger purses.";
    saveRun(run);
    return true;
  }

  function pressure(run) {
    return Math.min(8,run.season-1);
  }

  function purseItems(run, fight, fire) {
    const base = fight.side ? fightById(fight.id).purse : fight.purse;
    return [
      ["Purse", base], ["Vendetta", fight.purse - base],
      ["Season", pressure(run)*10], ["Fans", Math.min(16, Math.floor(run.fans/3))],
      ["Grudge", run.grudge === fight.id ? 25 : 0], ["Gallus", run.patron === "gallus" ? 12 : 0],
      ["Party", run.partyTip], ["Boasts", fight.kind === "varro" ? (run.rivalHeat | 0)*15 : 0],
      ["Idol", run.ranks.idol >= 2 ? 18 : 0], ["Under fire", fire ? Math.ceil(fight.purse/2) : 0],
    ].filter(([,amount]) => amount);
  }

  function sumItems(items) {
    return items.reduce((sum,[,amount]) => sum + amount,0);
  }

  function purseFor(run, fight, fire) {
    return sumItems(purseItems(run,fight,fire));
  }

  function route(run) {
    const provinces = Math.min(2,winsOf(run,"provincial"));
    const marble = Math.min(2,winsOf(run,"colosseum"));
    const stages = ["Provinces","Colosseum","Rival","Crown"];
    const cleared = [provinces,marble,run.beaten.varro ? 1:0,run.crowned ? 1:0];
    const goal = [2,2,1,1];
    const target = cleared.findIndex((n,i)=>n<goal[i]);
    const message = [
      "Win two provincial bouts to reach the Colosseum.",
      "Win twice on the marble to draw out Lucius Varro.",
      "Beat Varro to earn your shot at the crown.",
      "Defeat " + fightById(rival(run)).title + " for the title.",
    ][target] || "Champion of Rome";
    return {stages,cleared,goal,target,message};
  }

  function equipButton(run, action, id, item) {
    const worn = run[action] === id;
    const owned = run.locker[action].includes(id);
    return actButton(worn ? "Equipped" : owned ? "Equip free" : item.price + " denarii",
      action, id, worn || (!owned && (run.days < 1 || run.gold < item.price)));
  }

  function paintFighter(sheet,run,mods) {
    const form = el("form","rename");
    const input = el("input");
    input.name = "fighter";
    input.value = run.name;
    input.required = true;
    input.maxLength = 24;
    input.setAttribute("aria-label","Gladiator name");
    const name = el("button","hub-btn","Rename");
    name.type = "submit";
    form.append(input,name);
    sheet.append(form);
    sheet.appendChild(el("p","equipment", WEAPONS[run.weapon].name + " · " + ARMORS[run.armor].name +
      " · Hit " + mods.basicDmg + " · Armor " + mods.def + " · Stamina " + mods.stamMax +
      (run.relics.length ? " · " + run.relics.map(id=>RELICS[id]?.name).filter(Boolean).join(", ") : "")));
    sheet.appendChild(el("p",null,forge.refits[mods.style.refit].name+" · "+mods.style.specialName+" · "+mods.style.talent));
    const points = talentPoints(run);
    sheet.appendChild(el("h3",null,"Talents · " + points + " available"));
    sheet.appendChild(el("p",null,"One point for freedom and one per career win, up to nine. Mix paths or specialize. Your picks last for this fighter’s career."));
    Object.entries(PATHS).forEach(([id,tree])=>{
      const n = run.ranks[id];
      const box = el("div","skill-tree");
      box.appendChild(el("b",null,tree.name + " · " + n + "/3"));
      tree.ranks.forEach(([label,effect],i)=>{
        const row = el("div","rank" + (i < n ? " earned" : i === n ? " next" : ""));
        row.append(el("span",null,label + " · " + effect));
        if (i === n) row.appendChild(actButton("Learn","talent",id,!points));
        else row.appendChild(el("small",null,i<n?"Owned":"Rank " + (i+1)));
        box.appendChild(row);
      });
      sheet.appendChild(box);
    });
    sheet.appendChild(el("h3",null,"Fight history"));
    if(!run.journal.length) sheet.appendChild(el("p",null,"Your next result will appear here."));
    run.journal.forEach(entry=>sheet.appendChild(el("p","history",entry)));
  }

  function paintRoute(run,mods,crown) {
    const board = document.getElementById("career-strip");
    const r = crown ? {
      stages:["Duel","Crown","Verdict","District"],
      cleared:[Number(crown.defeated),Number(crown.crowned),Number(crown.judged),5-crown.visits.length],
      goal:[1,1,1,5],
      target:!crown.defeated ? 0 : !crown.crowned ? 1 : !crown.judged ? 2 : crown.ready ? -1 : 3,
      message:crown.title + " · " + crown.message,
    } : route(run);
    board.replaceChildren();
    const portrait = window.GS_ASSETS?.portrait(WEAPONS[run.weapon].style + "0");
    if (portrait) board.appendChild(portrait);
    board.append(el("small",null,["Season "+run.season,Glory.count(run.wins,"win"),Glory.count(run.titles,"title"),Glory.count(run.fans,"fan")].join("   /   ")),
      el("h2",null,run.name),el("p",null,WEAPONS[run.weapon].name + " · " + mods.specialName + " · " + ARMORS[run.armor].name));
    const nickname = Glory.title(run.glory);
    if (nickname) board.querySelector("h2").appendChild(el("em",null,nickname));
    const favors = el("button","show-favors","Favors · " + (run.favors?.length || 0));
    favors.type = "button";
    board.appendChild(favors);
    const track = el("div","route");
    r.stages.forEach((label,i)=>{
      track.appendChild(el("span",i===r.target ? "current" : r.cleared[i] === r.goal[i] ? "done" : "",
        label + " " + r.cleared[i] + "/" + r.goal[i]));
    });
    board.append(track,el("p","objective",r.message));
  }

  function paintCards(sheet,run,meta,crown) {
    if (crown) {
      window.GS_STORY.paintCrownGoals(sheet,crown);
      if (crown.defeated) {
        const optional = el("details","optional-bouts");
        optional.appendChild(el("summary",null,"Other arena bouts"));
        sheet.appendChild(optional);
        sheet = optional;
      }
    }
    const offers = card(run);
    const r = route(run);
    if (!crown) sheet.appendChild(el("p","road-note",r.message + " " + r.cleared[r.target] + "/" + r.goal[r.target]));
    if (run.heatPending) sheet.appendChild(el("p", null, RIVAL + " paid the next ordinary opponent. Expect extra health."));
    if (run.season > 1) sheet.appendChild(el("p",null,"Title defense · Enemy health +" + pressure(run)*15 + "% · Damage +" + pressure(run)*8 + "%"));
    const Opening = window.GS_OPENING;
    const hasSeatPortrait = offers.some((f) => f.storyRival);
    if (!crown && hasSeatPortrait && Opening && Opening.shouldShowSeatsAudition && Opening.shouldShowSeatsAudition()) {
      sheet.appendChild(el("p", "road-note seats-audition", Opening.SEATS_BLURB ||
        "These names own seats. You’re still auditioning."));
      if (Opening.markSeatsAuditionSeen) Opening.markSeatsAuditionSeen();
    }
    window.GS_GLORY_UI.booked(sheet,run);
    sheet.appendChild(el("p",null,"Purses in denarii. Under Fire adds firebombs for 50% more base pay."));
    offers.forEach(f=>{
      const box = el("div","fight-card" + (f.booked ? " booked" : ""));
      const portrait = f.storyRival && window.GS_STORY ? document.createElement("img") : window.GS_ASSETS?.portrait(f.kind);
      if (portrait && f.storyRival && window.GS_STORY) {
        portrait.className="portrait seat-photo";
        portrait.src=window.GS_STORY.portraitSrc(f.storyRival);
        portrait.alt="";
      }
      if (portrait) box.appendChild(portrait);
      const badge = el("small","risk",f.kicker + " / " + f.risk);
      const memory = Glory.scout(run,f);
      const title = memory?.record.fallen ? "Heir of " + f.title : f.title;
      box.append(badge,el("b",null,title),el("span",null,memory ? memory.read.tip : f.tagline));
      const crowd = Glory.crowds[f.venue];
      box.appendChild(el("small","crowd-line",crowd.name + " · " + crowd.goal));
      if (run.grudge === f.id) {
        box.classList.add("grudge");
        box.appendChild(el("strong",null,"Grudge · Faster opponent · +25 included"));
      }
      if(f.kind==="varro" && run.rivalHeat) box.appendChild(el("span",null,"Your boasts have made him faster."));
      const actions = el("div","offers");
      const locked=!!(run.felixPlay?.fightId && run.felixPlay.fightId!==f.id);
      if (run.felixPlay) box.appendChild(el("p","ticket-tag",locked ? "Cancel your other ticket at the Bookie first." : "Ticket · "+run.felixPlay.type));
      actions.appendChild(actButton("Fight · " + purseFor(run,f,false),"fight",f.id,locked));
      if (f.kind !== "vesper") actions.appendChild(actButton("Under fire · " + purseFor(run,f,true),"fire",f.id,locked));
      box.appendChild(actions);
      sheet.appendChild(box);
    });
    const endless = el("div","fight-card endless-card");
    endless.append(el("b",null,"Endless Arena"),el("span",null,"Best wave " + (meta.endlessBest || 0) + " · Your career is at stake."),
      actButton("Enter the challenge","endless","",!!run.felixPlay));
    sheet.appendChild(endless);
  }

  function createRun(o) {
    return {
      name: o.name,
      season:1, titles:0, crowned:false, fire:false, glory:Glory.fresh(),
      favors:[], favorOffer:[],
      ranks:{wolf:0,iron:0,idol:0}, journal:[],
      locker:{weapon:["gladius","fists"],armor:["rags"],cosmetic:["none"]},
      refits:{},
      day: 1,
      gold: o.gold | 0,
      fame: 0,
      fans: 0,
      days: DAYS,
      hp: Math.max(1, Math.round(o.hp)),
      deepCut: false,
      str: 0,
      spd: 0,
      sta: 0,
      weapon: "gladius",
      armor: "rags",
      cosmetic: "none",
      villa: 0,
      patron: null,
      oil: 0,
      rivalHeat: 0,
      heatPending: false,
      court: { gallus: false, marcia: false, rufus: false },
      partyTip: 0,
      wins: 0,
      beaten: {},
      relics: [],
      frenzyStacks: 0,
      currentId: null,
      endless: false,
      endlessWave: 0,
      pitBetsLeft: 2,
      diveCooldown: 0,
      note: "You’re free. Open Fighter to choose your first talent, then pick a bout.",
    };
  }

  function hpMax(run) {
    return (run.deepCut ? 82 : 100) + (run.ranks?.iron >= 1 ? 15 : 0);
  }

  function fameTitle(fame) {
    if (fame >= 5) return "Champion's shadow";
    if (fame >= 2) return "Crowd favorite";
    if (fame >= 1) return "Rising name";
    return "Freedman";
  }

  function fightById(id, champions) {
    const fixed=FIGHTS.find(f=>f.id===id);
    if (fixed) return fixed;
    // The occupant may already have been replaced when the verdict settles.
    // Resolve the booked identity from its own registry entry, never its heir.
    const guest=(champions || window.GS_STORY?.getState?.().champions)?.[id];
    return guest?.generation==="procedural" ? window.GS_SEATS.fightCardForChampion(guest,guest.seatId) : null;
  }

  function winsOf(run, tier) {
    return Object.keys(run.beaten||{}).filter(id=>run.beaten[id] && fightById(id)?.tier===tier).length;
  }

  function unbeaten(run, tier) {
    const available = FIGHTS.filter(f => !f.storyRival && f.tier === tier && !run.beaten[f.id] && (!f.season || f.season <= run.season));
    return available.sort((a,b)=>(b.season || 1) - (a.season || 1));
  }

  function storyAct() {
    if (window.GS_STORY && window.GS_STORY.actNumber) {
      try { return window.GS_STORY.actNumber(); } catch (err) { /* ignore */ }
    }
    return "I";
  }

  /* Fights 1–4 mercy streak (clinic spare). Fight 5 = Drusus mandatory kill. Aurelius stays Act IV. */
  const MERCY_LADDER = ["sabina", "titus", "decimus", "quintus"];

  function rivalFallen(id) {
    if (window.GS_STORY && typeof window.GS_STORY.rivalFallen === "function") {
      try { return !!window.GS_STORY.rivalFallen(id); } catch (err) { return false; }
    }
    return false;
  }

  function mercyLadderCleared(run) {
    /* Cleared when each SEAT's current occupant (or original) has been beaten this climb. */
    return MERCY_LADDER.every((id) => {
      const occ = seatOccupantFor(id);
      return run && run.beaten && (run.beaten[id] || run.beaten[occ]);
    });
  }

  function seatOccupantFor(originalId) {
    if (window.GS_STORY && typeof window.GS_STORY.seatOccupantId === "function") {
      try { return window.GS_STORY.seatOccupantId(originalId) || originalId; } catch (err) { return originalId; }
    }
    return originalId;
  }

  function resolveSeatFight(originalId) {
    if (window.GS_STORY && typeof window.GS_STORY.fightCardForSeat === "function") {
      try {
        const card = window.GS_STORY.fightCardForSeat(originalId);
        if (card) return card;
      } catch (err) { /* fall through */ }
    }
    return fightById(originalId);
  }

  function storyRivalOffers(run) {
    const act = storyAct();
    const offers = [];
    const rivalFate = (id) => {
      if (window.GS_STORY && typeof window.GS_STORY.outcomeStatus === "function") {
        try {
          const st = window.GS_STORY.outcomeStatus(id);
          if (st && st !== "unresolved") return st === "killed" ? "kill" : "spare";
        } catch (err) { /* ignore */ }
      }
      if (window.GS_STORY && typeof window.GS_STORY.listRivals === "function") {
        try {
          const row = window.GS_STORY.listRivals().find((r) => r.id === id);
          return row && row.fate ? row.fate : "";
        } catch (err) { return ""; }
      }
      return "";
    };
    const bloodGames = !!(window.GS_STORY && window.GS_STORY.bloodGamesActive &&
      (function () { try { return window.GS_STORY.bloodGamesActive(); } catch (e) { return false; } })());

    const pushId = (originalId, extra) => {
      const occ = seatOccupantFor(originalId);
      /* Original permanently resolved → use current seat occupant (successor). */
      let f = resolveSeatFight(originalId) || fightById(occ) || fightById(originalId);
      if (!f) return;
      /* If occupant is somehow still a fallen original, skip. */
      if (rivalFallen(occ) && occ === originalId) return;
      const beatenKey = run.beaten && (run.beaten[f.id] || run.beaten[originalId] || run.beaten[occ]);
      const isOriginalOcc = occ === originalId;
      const fate = isOriginalOcc ? rivalFate(originalId) : "";

      /* Act IV Blood Games: permanent fate vs unresolved originals only. */
      if (act === "IV" && bloodGames && isOriginalOcc && beatenKey && !fate) {
        offers.push(Object.assign({}, f, extra || {}, {
          risk: "Blood Games",
          tagline: (extra && extra.tagline) || (f.tagline + " Blood Games. Thumbs down. Permanent."),
          act4Fate: true,
          seatOriginal: originalId,
        }));
        return;
      }
      /* Act IV vs successors: optional permanent decision once Blood Games are on. */
      if (act === "IV" && bloodGames && !isOriginalOcc && beatenKey) {
        offers.push(Object.assign({}, f, extra || {}, {
          risk: "Blood Games",
          tagline: (extra && extra.tagline) || (f.tagline + " Seat challenger. Permanent."),
          act4Fate: true,
          seatOriginal: originalId,
        }));
        return;
      }
      if (beatenKey && act !== "V") return;
      if (beatenKey && act === "V") {
        offers.push(Object.assign({}, f, extra || {}, {
          risk: "Rematch",
          tagline: f.tagline + " Still breathing. Still dangerous.",
          seatOriginal: originalId,
        }));
        return;
      }
      offers.push(Object.assign({}, f, extra || {}, { seatOriginal: originalId }));
    };
    if (act === "I") {
      pushId("sabina");
      pushId("titus");
    } else if (act === "II") {
      pushId("decimus");
      pushId("quintus");
      if (mercyLadderCleared(run)) {
        pushId("drusus", { risk: "Crowd's darling", tagline: "Gilt. Chant. The stands will beg for him." });
      }
      pushId("sabina", { risk: "Clinic debt" });
    } else if (act === "III") {
      if (!mercyLadderCleared(run)) {
        pushId("decimus");
        pushId("quintus");
      }
      if (mercyLadderCleared(run)) {
        pushId("drusus", { risk: "Crowd's darling", tagline: "Gilt. Chant. The stands will beg for him." });
      }
      pushId("aurelius", { risk: "Sweating" });
      pushId("titus", { risk: "Forge shadow" });
    } else if (act === "IV") {
      pushId("aurelius", { risk: "Favorite", tagline: "Golden Son seat. Blood Games." });
      pushId("sabina", { risk: "Fix warning", tagline: "Needle seat. Thumbs down." });
      pushId("quintus", { risk: "Bad odds", tagline: "Architect seat. Math vs steel." });
      pushId("titus", { risk: "Street kid", tagline: "Rat seat. Crowd wants blood." });
      pushId("decimus", { risk: "Veteran exit", tagline: "Iron Wall. Crowd demands an end." });
      if (mercyLadderCleared(run)) pushId("drusus");
    } else if (act === "V") {
      pushId("sabina");
      pushId("titus");
      pushId("aurelius");
      pushId("drusus");
      pushId("decimus");
      pushId("quintus");
    }
    return offers;
  }

  /* Two or three bouts on the card. The rival and the champion are booked, not next-in-line. */
  function card(run) {
    const out = [];
    const push = (f, extra) => {
      if (!f || out.some((x) => x.id === f.id)) return;
      out.push(Object.assign({}, f, extra || {}));
    };
    if (!run || run.crowned || run.beaten[rival(run)]) return out;
    /* Named story rivals weave into the card by Act (clinic recovery — rematches stay possible). */
    const stories=storyRivalOffers(run);
    // A newly vacated Seat should not crowd out the other four fates.
    if (storyAct()==="IV" || storyAct()==="V") {
      const age=f=>window.GS_STORY?.getState?.().seats?.[f.seatId]?.history?.length || 1;
      stories.sort((a,b)=>age(a)-age(b));
    }
    stories.slice(0,2).forEach(f=>push(f));
    if (run.beaten && run.beaten.varro) {
      push(fightById(rival(run)));
      unbeaten(run, "colosseum").slice(0, 1).forEach((f) => push(f, { risk: "One more purse before her" }));
      return out.slice(0, 3);
    }
    const provWins = winsOf(run, "provincial");
    const coloWins = winsOf(run, "colosseum");
    if (provWins < 2) {
      unbeaten(run, "provincial").forEach((f) => push(f));
      if (provWins >= 1 && !run.beaten[seatOccupantFor("decimus")]) push(resolveSeatFight("decimus"), { risk: "Early marble" });
      if (out.length < 2) unbeaten(run, "colosseum").forEach((f) => push(f));
      return out.slice(0, 3);
    }
    if (coloWins >= 2) push(fightById("varro"));
    unbeaten(run, "colosseum").forEach((f) => push(f));
    return out.slice(0, 3);
  }

  function normalizeRun(run) {
    if (!run || typeof run.name !== "string") return null;
    run.season = Math.max(1,run.season|0);
    run.titles = Math.max(0,run.titles|0);
    run.crowned = !!run.crowned;
    run.glory = Glory.restore(run.glory,run.titles);
    run.returning = false;
    run.fire = false;
    run.journal = Array.isArray(run.journal) ? run.journal.slice(0,12) : [];
    run.ranks = Object.fromEntries(Object.keys(PATHS).map(k=>[k,Math.min(3,Math.max(0,run.ranks?.[k]|0))]));
    if (!run.beaten || typeof run.beaten !== "object" || Array.isArray(run.beaten)) run.beaten = {};
    run.court = Object.fromEntries(["gallus","marcia","rufus"].map(id => [id,!!run.court?.[id]]));
    run.days = run.days | 0;
    run.gold = run.gold | 0;
    run.hp = Math.max(1, Math.min(hpMax(run),run.hp | 0));
    run.str = run.str | 0;
    run.spd = run.spd | 0;
    run.sta = run.sta | 0;
    run.fame = run.fame | 0;
    run.fans = run.fans | 0;
    run.wins = run.wins | 0;
    run.oil = run.oil | 0;
    run.rivalHeat = run.rivalHeat | 0;
    run.partyTip = run.partyTip | 0;
    run.villa = Math.max(0, Math.min(VILLA.length - 1,run.villa | 0));
    run.day = run.day || 1;
    run.heatPending = !!run.heatPending;
    run.deepCut = !!run.deepCut;
    run.patron = run.patron || null;
    // Older saves only tracked the equipped items. Keep all valid purchases
    // and always include the starter gear and the current equipment.
    const inventory = {};
    for (const [type,catalog,starter] of [
      ["weapon",WEAPONS,"gladius"], ["armor",ARMORS,"rags"], ["cosmetic",LOOKS,"none"],
    ]) {
      const valid = id => typeof id === "string" && Object.hasOwn(catalog,id);
      if (!valid(run[type])) run[type] = starter;
      const previous = run.locker?.[type];
      const owned = Array.isArray(previous) ? previous.filter(valid) : [];
      inventory[type] = [...new Set([starter,run[type],...owned])];
    }
    run.locker = inventory;
    normalizeArms(run);
    window.GS_FAVORS?.normalize(run);
    run.relics = Array.isArray(run.relics)
      ? [...new Set(run.relics.filter(id => typeof id === "string" && Object.hasOwn(RELICS,id)))] : [];
    run.frenzyStacks = Math.max(0, Math.min(4, run.frenzyStacks | 0));
    // Saves resume in town. A previous challenge must not override the next card.
    run.endless = false;
    run.endlessWave = 0;
    run.currentId = null;
    if (!run.note) run.note = "The gate still has your name.";
    return run;
  }

  // Also used for old live checkpoints. Normalizing the entire campaign there
  // would erase the booking, the current wave and the Under Fire flag.
  function normalizeArms(run) {
    if (!run.locker) run.locker = {};
    if (!Array.isArray(run.locker.weapon)) run.locker.weapon = ["gladius",run.weapon];
    const owned = run.locker.weapon;
    if (!owned.includes("fists")) owned.push("fists");
    if (!run.refits && owned.includes("spear") && !owned.includes("trident")) owned.push("trident");
    run.refits = Object.fromEntries(Object.entries(run.refits || {}).filter(([id,fit]) =>
      owned.includes(id) && Object.hasOwn(WEAPONS,id) && Object.hasOwn(forge.refits,fit)));
  }

  function saveRun(run) {
    try {
      if (!run) {
        localStorage.removeItem(RUN_KEY);
        localStorage.removeItem(RUN_KEY_LEGACY);
        return;
      }
      const copy = JSON.parse(JSON.stringify(run));
      delete copy.currentId;
      delete copy._index;
      delete copy.returning;
      localStorage.setItem(RUN_KEY, JSON.stringify(copy));
      localStorage.removeItem(RUN_KEY_LEGACY);
    } catch (err) { /* private mode */ }
  }

  function loadRun() {
    // Visiting the title or starting a challenge never rewrites a career.
    for (const key of [RUN_KEY,RUN_KEY_LEGACY]) {
      try {
        const restored = normalizeRun(JSON.parse(localStorage.getItem(key)));
        if (restored) return restored;
      } catch (err) { /* inaccessible or malformed, try the older key */ }
    }
    return null;
  }

  function clearRun() {
    saveRun(null);
  }

  function freshness(run) {
    run.days = DAYS;
    run.court = { gallus: false, marcia: false, rufus: false };
  }

  function pay(run, gold, day) {
    if (day && run.days < 1) return "The lanista is at the gate. Spend later.";
    if (gold && run.gold < gold) return "Not enough denarii.";
    if (day) {
      run.days -= 1;
      run.day += 1;
    }
    if (gold) run.gold -= gold;
    return null;
  }

  function perform(run, action, arg) {
    const ticket=run.felixPlay;
    if (ticket && (action==="endless" || action==="return" ||
        (["fight","fire"].includes(action) && ticket.fightId && ticket.fightId!==arg))) {
      return {ok:false,msg:"Your ticket names a different bout. Cancel it at the Bookie for a refund."};
    }
    if (action === "wear") return Glory.wear(run,arg);
    if (action === "sign") return Glory.sign(run,arg);
    if (action === "return") {
      const f = Glory.returnBout(run,arg);
      if (!f) return {ok:false,msg:"That challenge is closed."};
      run.currentId = f.id;
      run.returning = true;
      run.fire = false;
      return {ok:true,fight:true,msg:f.title};
    }
    if (action === "open") return { ok: true, open: arg, msg: run.note };
    if (action === "close") return { ok: true, close: true, msg: run.note };
    if (action === "talent") {
      const rank = run.ranks[arg];
      if (!PATHS[arg] || rank >= 3 || !talentPoints(run)) return {ok:false,msg:"No talent available."};
      run.ranks[arg]++;
      if (arg === "iron" && !rank) run.hp += 15;
      return {ok:true,msg:PATHS[arg].ranks[rank].join(" · ")};
    }
    if (action === "train") {
      const spec = TRAIN[arg];
      if (!spec) return { ok: false, msg: "The yard does not teach that." };
      if (run[arg] >= spec.max) return { ok: false, msg: spec.name + " is already as sharp as the yard can make it." };
      const err = pay(run, spec.gold, true);
      if (err) return { ok: false, msg: err };
      run[arg] += 1;
      const mods = combatMods(run, null);
      const bit = arg === "str" ? (" Next hit is " + mods.basicDmg + ".") : arg === "spd" ? " Your feet are quicker." : (" Wind is " + mods.stamMax + ".");
      return { ok: true, msg: spec.name + " " + run[arg] + "." + bit };
    }
    if (action === "refit") {
      if (!Object.hasOwn(forge.refits,arg)) return {ok:false,msg:"Unknown refit."};
      const id = run.weapon;
      if ((run.refits[id] || "standard") === arg) return {ok:false,msg:"Already fitted."};
      if (!run.refits[id]) {
        const err = pay(run,forge.refitPrice,true);
        if (err) return {ok:false,msg:err};
      }
      run.refits[id] = arg;
      return {ok:true,msg:WEAPONS[id].name + " · " + forge.refits[arg].name + ". " + forge.refits[arg].tip};
    }
    if (action === "weapon" || action === "armor" || action === "cosmetic") {
      const table = action === "weapon" ? WEAPONS : action === "armor" ? ARMORS : LOOKS;
      const item = table[arg];
      if (!Object.hasOwn(table,arg)) return { ok: false, msg: "They do not sell that." };
      if (action === "weapon" && !forge.available(item,run,window.GS_STORY?.getState())) {
        return {ok:false,msg:item.requires};
      }
      if (run[action] === arg) return { ok: false, msg: "Already wearing it." };
      if (!run.locker[action].includes(arg)) {
        const err = pay(run, item.price, true);
        if (err) return { ok: false, msg: err };
        run.locker[action].push(arg);
      }
      run[action] = arg;
      return { ok: true, msg: item.name + ". Equipped. The next fight will notice." };
    }
    if (action === "rest") {
      const max = hpMax(run);
      if (run.hp >= max) return { ok: false, msg: "You are as whole as the bed can make you." };
      const err = pay(run, 0, true);
      if (err) return { ok: false, msg: err };
      run.hp = Math.min(max, run.hp + 32);
      return { ok: true, msg: "A day in bed. You will walk in at " + run.hp + " health." + (run.deepCut ? " The deep cut is still open." : "") };
    }
    if (action === "physician") {
      const max = hpMax(run);
      if (run.hp >= max && !run.deepCut) return { ok: false, msg: "The physician shrugs. You are wasting both of your time." };
      const err = pay(run, PHYSICIAN, true);
      if (err) return { ok: false, msg: err };
      run.deepCut = false;
      run.hp = hpMax(run);
      return { ok: true, msg: "Stitched, salved, and charged for the privilege. You are whole." };
    }
    if (action === "villa") {
      if (run.villa >= VILLA.length - 1) return { ok: false, msg: "The house is already embarrassing the neighbors." };
      const next = VILLA[run.villa + 1];
      const err = pay(run, next.cost, true);
      if (err) return { ok: false, msg: err };
      run.villa += 1;
      return { ok: true, msg: next.name + ". Wins will bring " + next.rent + " denarii home with you." };
    }
    if (action === "court") {
      if (run.court[arg]) return { ok: false, msg: "You already bent the knee today. Try again after a fight." };
      if (arg === "gallus") {
        const err = pay(run, 0, true);
        if (err) return { ok: false, msg: err };
        run.court.gallus = true;
        run.gold += 24;
        run.patron = "gallus";
        return { ok: true, msg: "Senator Gallus is amused. +24 now, and +12 on every purse while he claims you." };
      }
      if (arg === "marcia") {
        const err = pay(run, 10, true);
        if (err) return { ok: false, msg: err };
        run.court.marcia = true;
        if (run.cosmetic === "none") {
          const choices = ["cloak", "laurel", "pelt"];
          const pickId = choices[Math.floor(Math.random() * choices.length)];
          run.cosmetic = pickId;
          if (!run.locker.cosmetic.includes(pickId)) run.locker.cosmetic.push(pickId);
          return { ok: true, msg: "Lady Marcia hates a bare shoulder. She gives you the " + LOOKS[pickId].name + "." };
        }
        run.gold += 28;
        return { ok: true, msg: "Lady Marcia approves of the costume and sends 28 denarii so you keep wearing it." };
      }
      if (arg === "rufus") {
        const err = pay(run, 0, true);
        if (err) return { ok: false, msg: err };
        run.court.rufus = true;
        if (run.lastTaken != null && run.lastTaken < 40 && run.wins > 0) {
          run.oil += 4;
          return { ok: true, msg: "General Rufus likes a clean fight. Oil for the blade: +4 damage next bout." };
        }
        run.gold += 12;
        return { ok: true, msg: "Rufus grunts. +12 denarii. He says the next one should bleed less of you." };
      }
      return { ok: false, msg: "That patron is not receiving." };
    }
    if (action === "party") {
      if (arg === "feast") {
        const err = pay(run, 15, true);
        if (err) return { ok: false, msg: err };
        run.fans += 4;
        run.partyTip += 8;
        return { ok: true, msg: "The street ate on you. More fans. The next purse is a little fatter." };
      }
      if (arg === "supper") {
        const err = pay(run, 40, true);
        if (err) return { ok: false, msg: err };
        run.fans += 2;
        if (run.patron !== "gallus") {
          run.patron = "gallus";
          return { ok: true, msg: "A patron. Gallus will add 12 denarii to every purse." };
        }
        run.gold += 25;
        run.rivalHeat += 1;
        return { ok: true, msg: "Gallus is already yours. The supper still pays 25, and " + RIVAL + " hears your name again." };
      }
      if (arg === "boast") {
        const err = pay(run, 25, true);
        if (err) return { ok: false, msg: err };
        run.rivalHeat += 1;
        run.heatPending = true;
        return { ok: true, msg: RIVAL + " hears it. Your next opponent may be paid to end you. His own purse, when you meet, is larger — and he is faster." };
      }
      return { ok: false, msg: "That party already ended." };
    }
    if (action === "relic") {
      const item = RELICS[arg];
      if (!item) return { ok: false, msg: "They do not sell that charm." };
      if (hasRelic(run, arg)) return { ok: false, msg: "Already yours." };
      if ((run.relics || []).length >= 3) return { ok: false, msg: "Three relics. The belt is full." };
      const err = pay(run, item.price, true);
      if (err) return { ok: false, msg: err };
      run.relics = (run.relics || []).concat([arg]);
      return { ok: true, msg: item.name + ". It hangs on the belt for the next sand." };
    }
    if (action === "fight" || action === "fire") {
      const offers = card(run);
      const f = offers.find((x) => x.id === arg);
      if (!f) return { ok: false, msg: "That bout is not on today's card." };
      run.returning = false;
      run.fire = action === "fire" && f.kind !== "vesper";
      run.currentId = f.id;
      return { ok: true, fight: true, msg: f.title };
    }
    if (action === "endless") {
      run.returning = false;
      run.fire = false;
      run.endless = true;
      run.endlessWave = 0;
      run.currentId = "endless";
      return { ok: true, fight: true, endless: true, msg: "Arena Challenge" };
    }
    return { ok: false, msg: "Nothing happens." };
  }

  function onMercy(run, fightMax) {
    if (!run.endless) run.grudge = run.currentId;
    run.returning = false;
    logBout(run,run.endless ? "Arena Challenge" : fightById(run.currentId)?.title || "The pit","Spared · 25 HP");
    run.fire = false;
    run.currentId = null;
    run.endless = false;
    run.endlessWave = 0;
    run.lastTaken = fightMax;
    run.hp = 25;
    freshness(run);
    run.note = "The crowd spared you. No purse. You have " + run.hp + " HP and three days to recover." + (run.grudge ? " Win the rematch for 25 extra denarii." : "");
    saveRun(run);
  }

  function onWin(run, fight, hp, fightMax, otherCredits = []) {
    const items = purseItems(run,fight,run.fire);
    const grudge = run.grudge === fight.id;
    if (grudge) run.grudge = null;
    run.fire = false;
    const rent = (VILLA[run.villa] && VILLA[run.villa].rent) || 0;
    if (rent) items.push(["Rent",rent]);
    const purse = sumItems(items);
    run.partyTip = 0;
    run.gold += purse;
    run.fans += run.ranks.idol >= 2 ? 4 : 2;
    run.fame += 1;
    run.wins += 1;
    if (fight.act5Bout === "varro" && !run.act5Title) {
      // This is a story title. The ordinary season title opens a defense screen.
      run.act5Title = true;
      run.titles++;
    }
    if (!run.beaten) run.beaten = {};
    if (fight.id && !fight.side) run.beaten[fight.id] = true;
    run.returning = false;
    run.currentId = null;
    run.lastTaken = Math.max(0, Math.round(fightMax - hp));
    if (hp < fightMax * 0.45) run.deepCut = true;
    run.hp = Math.max(1, Math.min(hpMax(run), Math.round(hp)));
    freshness(run);
    // Glory, the crowd and the bookie have already paid their shares.
    items.push(...otherCredits);
    const total = sumItems(items);
    const payout = items.map(([label,n]) => label + " +" + n).join(" · ");
    const summary = (payout || "Purse +0") + (items.length > 1 ? " · Total +" + total : "") + " denarii";
    logBout(run,fight.title,summary);
    const bits = [summary + ".", fight.title + " is down."];
    if (fight.act5Bout === "varro") {
      bits.push("You earned a title for defeating the Crown.");
      return { purse, total, payout, note: bits.join(" ") };
    }
    if (run.fans >= 4) bits.push("The cheap seats shouted the name.");
    const maxNow = hpMax(run);
    if (run.deepCut && hp < fightMax * 0.45) bits.push("A deep cut. You are at " + run.hp + "/" + maxNow + ". The physician, the bed, or the gate.");
    else if (run.hp < maxNow) bits.push("You are at " + run.hp + "/" + maxNow + ". Heal, or go back in hurt.");
    else bits.push("You are whole. The card is already arguing about you.");
    return { purse, total, payout, note: bits.join(" ") };
  }

  function hasRelic(run, id) {
    return !!(run && Array.isArray(run.relics) && run.relics.indexOf(id) >= 0);
  }

  function combatMods(run, meta) {
    const owned = (meta && meta.owned) || {};
    const w = WEAPONS[run.weapon] || WEAPONS.gladius;
    const a = ARMORS[run.armor] || ARMORS.rags;
    const look = LOOKS[run.cosmetic] || LOOKS.none;
    const style = forge.profile(w,run.refits?.[w.id]);
    let bonus = run.str * 2 + (run.ranks.wolf >= 1 ? 2 : 0) + (run.oil || 0);
    if (run.weapon === "gladius" && owned.blade) bonus += 2;
    if (hasRelic(run, "liontooth")) bonus += Math.min(4, run.frenzyStacks | 0);
    const dmg = forge.damage(style,bonus);
    let def = a.def || 0;
    if (run.armor === "rags" && owned.scar) def = Math.max(def, 2);
    if (run.ranks.iron >= 2) def += 2;
    const edge = (run.weapon === "gladius" && owned.blade) ? "#ffe14a" : w.edge;
    return {
      dmg: dmg,
      basicDmg: style.refit === "light" ? Math.round(dmg*.85) : dmg,
      def: def + style.def,
      speed: 74 + run.spd * 7 + style.speed,
      stamMax: 100 + (owned.breath ? 15 : 0) + run.sta * 12,
      hpMax: hpMax(run),
      weaponLook: {
        len: w.len, thick: w.thick || 1, color: w.color, edge: edge, shield: !!w.shield,
        jagged: !!w.jagged, barbed: !!w.barbed, brutal: !!w.brutal,
      },
      look: { cape: look.cape, helm: look.helm },
      oil: run.oil || 0,
      style: style,
      styleId: style.id,
      special: style.special,
      specialName: style.specialName,
      specialStam: style.specialStam,
      specialCd: style.specialCd,
      relics: (run.relics || []).slice(),
      hypeMul: (hasRelic(run, "sandglass") ? 1.25 : 1) * (run.ranks.idol >= 1 ? 1.25 : 1),
      critHeal: hasRelic(run, "bloodcharm") ? 2 : 0,
      perfectStam: hasRelic(run, "ironveil") ? 6 : 0,
      giftHealBias: hasRelic(run, "crowneye") ? 1.6 : 1,
      specialMul: hasRelic(run, "echo") ? 1.2 : 1,
    };
  }

  function legendBody(meta) {
    return {
      dmgBonus: meta.owned.blade ? 2 : 0,
      def: meta.owned.scar ? 2 : 0,
      stam: meta.owned.breath ? 15 : 0,
      blade: !!meta.owned.blade,
    };
  }

  function stationAt(x, y, pad) {
    const p = pad || 0;
    for (let i = 0; i < STATIONS.length; i++) {
      const s = STATIONS[i];
      if (x >= s.x - p && x <= s.x + s.w + p && y >= s.y - p && y <= s.y + s.h + p) return s;
    }
    return null;
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function actButton(label, action, arg, disabled) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "hub-btn" + (action === "fight" ? " primary" : "");
    b.textContent = label;
    b.dataset.act = action;
    if (arg != null) b.dataset.arg = arg;
    if (disabled) b.disabled = true;
    return b;
  }

  function paintSmith(dock,sheet,run,meta,mods) {
    const state=window.GS_STORY?.getState();
    const current=WEAPONS[run.weapon];
    const fit=run.refits[run.weapon];
    const open=el("details","smith-fit");
    const heading=el("summary",null,"Refit " + current.name + " · " + forge.refits[fit || "standard"].name);
    open.append(heading,el("p",null,fit ? "Swap the balance of this weapon for free." :
      "Pay " + forge.refitPrice + " denarii and one day once for this weapon. Then change its balance for free."));
    for (const [id,r] of Object.entries(forge.refits)) {
      const row=el("div","hub-line");
      row.append(el("span",null,r.tip), actButton(r.name,"refit",id,
        (fit || "standard")===id || (!fit && (run.days<1 || run.gold<forge.refitPrice))));
      open.appendChild(row);
    }

    const nav=el("div","smith-tabs");
    const plates={};
    const buttons={};
    const choose=id=>{
      dock.dataset.forge=id;
      for (const key in plates) {
        plates[key].hidden=key!==id;
        buttons[key].setAttribute("aria-pressed",String(key===id));
      }
      open.hidden=id==="armor";
    };
    for(const [key,title] of [["weapon","Weapons"],["named","Named steel"],["armor","Armor"]]) {
      const button=el("button","hub-btn",title);
      button.type="button";
      button.dataset.smith=key;
      button.addEventListener("click",()=>choose(key));
      buttons[key]=button;
      nav.appendChild(button);
      plates[key]=el("div","smith-list");
    }
    sheet.append(el("p",null,"Buying gear takes one day. Swap for free. Gear and refits die with you. The Brotherhood keeps your patterns."),
      nav,open,...Object.values(plates));
    choose(dock.dataset.sheet==="smith" && plates[dock.dataset.forge] ? dock.dataset.forge : current.rival ? "named" : "weapon");
    const signed=n=>n>0 ? "+"+n : String(n);
    const items=Object.values(WEAPONS).map(w=>({w,ready:forge.available(w,run,state)}));
    items.sort((a,b)=>Number(b.w===current)-Number(a.w===current) || Number(b.ready)-Number(a.ready));
    for (const {w,ready} of items) {
      const worn=w===current;
      const next=worn ? mods : combatMods({...run,weapon:w.id},meta);
      const s=next.style;
      const line=el("div","smith-item" + (worn ? " equipped" : "") + (!ready ? " locked" : ""));
      line.style.setProperty("--steel",w.color);
      const info=el("details","smith-info");
      const summary=el("summary");
      const art=window.GS_ASSETS?.portrait(s.id+"0");
      if (art) summary.appendChild(art);
      const label=el("div");
      label.append(el("b",null,w.name),el("small",null,s.specialName),
        el("span",null,next.basicDmg+" hit · "+s.stam+" STA · "+s.range+" reach"));
      summary.appendChild(label);
      info.appendChild(summary);
      const stats=el("div","smith-stats");
      for (const [key,value] of [["Recovery",(s.total-s.hitEnd).toFixed(2)+"s"],["Cycle",s.total.toFixed(2)+"s"],
        ["Defense",signed(s.def)],["Speed",signed(s.speed)],["Hype",s.hype+"×"],["Special",s.specialStam+" STA · "+s.specialCd+"s"]]) {
        const cell=el("div");
        cell.append(el("small",null,key),el("strong",null,value));
        stats.appendChild(cell);
      }
      info.append(stats,el("p",null,s.tip),el("p","smith-talent",s.talent));
      if (w.rival && ready) info.appendChild(el("small",null,w.fate==="spared" ? "Training · Spared" : "Trophy · Killed"));
      if (w.lore) info.appendChild(el("p","smith-lore",w.lore));
      if (w.effect) info.appendChild(el("p","smith-effect",w.effect));
      if (!worn) info.appendChild(el("p",null,"From " + current.name + " · Hit " + signed(next.basicDmg-mods.basicDmg) +
        " · Cost " + signed(s.stam-mods.style.stam) + " STA · Defense " + signed(next.def-mods.def)));
      const btn=equipButton(run,"weapon",w.id,w);
      btn.setAttribute("aria-label",w.name + " · " + (ready ? btn.textContent : w.requires));
      if (!ready) { btn.disabled=true;btn.textContent="Locked"; }
      line.append(info,btn);
      if (!ready) line.appendChild(el("div","smith-need",w.requires));
      plates[w.rival?"named":"weapon"].appendChild(line);
    }
    for(const [id,item] of Object.entries(ARMORS)){
      const next=combatMods({...run,armor:id},meta);
      const line=el("div","hub-line");
      line.append(el("span",null,item.name+". Defense "+mods.def+" → "+next.def+". "+item.blurb),
        equipButton(run,"armor",id,item));
      plates.armor.appendChild(line);
    }
  }

  function paint(root, run, sheet, meta) {
    root.replaceChildren();
    const max = hpMax(run);
    const mods = combatMods(run, meta);
    const crown = window.GS_STORY?.crownProgress?.();
    paintRoute(run,mods,crown);
    const top = el("div", "hub-top");
    top.append(el("b",null,"Season " + run.season), el("span",null, run.days + (run.days===1 ? " day" : " days")),
      el("span","money",run.gold + " denarii"), el("span",run.hp<max*0.4?"wounded":null,run.hp + "/" + max + " HP" + (run.deepCut?" · Cut":"")));
    root.appendChild(top);
    root.appendChild(el("p", "hub-note", run.note || ""));
    const row = el("div","hub-row");
    const tabs = [["gate",crown?.defeated ? "Crown" : "Fights"],["fighter","Fighter" + (talentPoints(run) ? " +" + talentPoints(run) : "")],
      ["yard","Yard"],["smith","Smith"],["market","Market"],["heal","Heal"],["home","Home"],["court","Court"]];
    const calls = Object.values(run.glory.records).filter(r=>r.open).length;
    tabs.splice(2,0,["rivals","Rivals" + (calls ? " +" + calls : "")],
      ["tavern",run.glory.choice ? "Tavern" : "Tavern ✦"]);
    tabs.forEach(([id,label])=>{
      const b = actButton(label,"open",id,false);
      b.setAttribute("aria-pressed",String(sheet===id));
      if (sheet === id) b.classList.add("is-on");
      row.appendChild(b);
    });
    root.appendChild(row);

    if (!sheet) return;
    const sheetEl = el("div", "hub-sheet");
    const station = STATIONS.find((s) => s.id === sheet);
    const labels = {tavern:"The Crooked Crown",rivals:"Rivalries",home:"Arena names"};
    sheetEl.appendChild(el("h3", null, labels[sheet] || (sheet==="fighter" ? [run.name,Glory.count(run.wins,"win"),Glory.count(run.titles,"title"),Glory.count(run.fans,"fan")].join(" · ") :
      sheet==="gate" ? (crown?.title || "Fight card") : station ? station.name : "The street")));
    const noDay = run.days < 1;

    if (sheet === "tavern") window.GS_GLORY_UI.tavern(sheetEl,run);
    else if (sheet === "rivals") window.GS_GLORY_UI.rivals(sheetEl,run);
    else if (sheet === "fighter") paintFighter(sheetEl,run,mods);
    else if (sheet === "yard") {
      sheetEl.appendChild(el("p", null, "One day. You feel it on the next swing, not on a plaque."));
      Object.keys(TRAIN).forEach((id) => {
        const spec = TRAIN[id];
        const rank = run[id];
        const ghost = Object.assign({}, run);
        ghost[id] = Math.min(spec.max, rank + 1);
        const next = combatMods(ghost, meta);
        let payoff = spec.blurb;
        if (id === "str") payoff = "Next hit " + mods.basicDmg + " → " + next.basicDmg + ".";
        if (id === "spd") payoff = "Feet " + mods.speed + " → " + next.speed + ".";
        if (id === "sta") payoff = "Wind " + mods.stamMax + " → " + next.stamMax + ".";
        const line = el("div", "hub-line");
        line.appendChild(el("span", null, spec.name + " " + rank + "/" + spec.max + ". " + payoff));
        line.appendChild(actButton(rank >= spec.max ? "Maxed" : spec.gold + " denarii", "train", id, rank >= spec.max || noDay || run.gold < spec.gold));
        sheetEl.appendChild(line);
      });
    } else if (sheet === "smith") {
      paintSmith(root,sheetEl,run,meta,mods);
    } else if (sheet === "market") {
      sheetEl.appendChild(el("p", null, "Looks for the cheap seats. Relics for the sand. Three relics max."));
      Object.keys(LOOKS).forEach((id) => {
        const item = LOOKS[id];
        const line = el("div", "hub-line");
        line.appendChild(el("span", null, item.name + ". " + item.blurb));
        line.appendChild(equipButton(run,"cosmetic",id,item));
        sheetEl.appendChild(line);
      });
      sheetEl.appendChild(el("h3", null, "Relics"));
      Object.keys(RELICS).forEach((id) => {
        const item = RELICS[id];
        const owned = hasRelic(run, id);
        const full = (run.relics || []).length >= 3;
        const line = el("div", "hub-line");
        line.appendChild(el("span", null, item.name + ". " + item.blurb));
        line.appendChild(actButton(owned ? "Owned" : item.price + " denarii", "relic", id, owned || full || noDay || run.gold < item.price));
        sheetEl.appendChild(line);
      });
    } else if (sheet === "heal") {
      sheetEl.appendChild(el("p", null, run.deepCut
        ? "Deep cut. Your maximum stays " + max + " until a physician closes it. The next fight uses this body."
        : "The next fight uses this body. Rest is free and slow. The physician is not."));
      const line1 = el("div", "hub-line");
      line1.appendChild(el("span", null, "Bed. Free. +" + Math.min(32, max - run.hp) + " health, up to " + max + "."));
      line1.appendChild(actButton("Rest", "rest", "", noDay || run.hp >= max));
      sheetEl.appendChild(line1);
      const line2 = el("div", "hub-line");
      line2.appendChild(el("span", null, "Physician. " + PHYSICIAN + " denarii. Full health, deep cut closed."));
      line2.appendChild(actButton("Pay", "physician", "", noDay || run.gold < PHYSICIAN || (run.hp >= max && !run.deepCut)));
      sheetEl.appendChild(line2);
    } else if (sheet === "home") {
      window.GS_GLORY_UI.trophies(sheetEl,run);
      const here = VILLA[run.villa];
      sheetEl.appendChild(el("p", null, here.name + ". " + here.blurb));
      if (run.villa < VILLA.length - 1) {
        const nxt = VILLA[run.villa + 1];
        const line = el("div", "hub-line");
        line.appendChild(el("span", null, "Upgrade to " + nxt.name + "."));
        line.appendChild(actButton(nxt.cost + " denarii", "villa", "", noDay || run.gold < nxt.cost));
        sheetEl.appendChild(line);
      }
    } else if (sheet === "court") {
      sheetEl.appendChild(el("p", null, "A day. Coin, cloth, or a sharper next fight."));
      const g = el("div", "hub-line");
      g.appendChild(el("span", null, "Gallus. Free. +24 now, and +12 on every purse after."));
      g.appendChild(actButton(run.court.gallus ? "Seen" : "Court", "court", "gallus", noDay || run.court.gallus));
      sheetEl.appendChild(g);
      const m = el("div", "hub-line");
      m.appendChild(el("span", null, "Marcia. 10 denarii. A costume if you are bare, otherwise 28 back."));
      m.appendChild(actButton(run.court.marcia ? "Seen" : "Court", "court", "marcia", noDay || run.court.marcia || run.gold < 10));
      sheetEl.appendChild(m);
      const r = el("div", "hub-line");
      r.appendChild(el("span", null, "Rufus. Free. A clean last fight puts oil on the next blade. A messy one pays 12."));
      r.appendChild(actButton(run.court.rufus ? "Seen" : "Court", "court", "rufus", noDay || run.court.rufus));
      sheetEl.appendChild(r);
      const feast = el("div", "hub-line");
      feast.appendChild(el("span", null, "Street feast. 15. The next purse comes back fatter."));
      feast.appendChild(actButton("Host", "party", "feast", noDay || run.gold < 15));
      sheetEl.appendChild(feast);
      const supper = el("div", "hub-line");
      supper.appendChild(el("span", null, "Noble supper. 40. A patron, or coin if you already have one."));
      supper.appendChild(actButton("Host", "party", "supper", noDay || run.gold < 40));
      sheetEl.appendChild(supper);
      const boast = el("div", "hub-line");
      boast.appendChild(el("span", null, "Boast about " + RIVAL + ". 25. The next bout is tougher. His purse, when you meet, is larger."));
      boast.appendChild(actButton("Provoke", "party", "boast", noDay || run.gold < 25));
      sheetEl.appendChild(boast);
    } else if (sheet === "gate") {
      paintCards(sheetEl,run,meta,crown);
    }
    const close = actButton("Back to the street", "close", "", false);
    sheetEl.appendChild(close);
    root.appendChild(sheetEl);
  }

  function paintLegend(root, meta) {
    root.replaceChildren();
    root.appendChild(el("p", "eyebrow", "Between prisoners"));
    root.appendChild(el("h2", null, "Legend"));
    root.appendChild(el("p", null, meta.points + " to spend. Unlocks stick. The next body starts with them, still at the first pit."));
    UNLOCKS.forEach((u) => {
      const line = el("div", "hub-line");
      const owned = !!meta.owned[u.id];
      line.appendChild(el("span", null, u.name + " (" + u.cost + ") — " + u.text));
      const b = actButton(owned ? "Yours" : "Take", "unlock", u.id, owned || meta.points < u.cost);
      b.classList.add("secondary");
      line.appendChild(b);
      root.appendChild(line);
    });
  }

  function paintHall(root, meta) {
    root.replaceChildren();
    root.appendChild(el("p", "eyebrow", "Names the sand kept"));
    root.appendChild(el("h2", null, "Hall of Legends"));
    if (!meta.hall.length) {
      root.appendChild(el("p", null, "No names yet. The sand is patient, which is not the same as kind."));
      return;
    }
    const list = el("ul", "hall");
    meta.hall.forEach((h) => {
      const li = el("li");
      li.textContent = h.name + " — " + h.fate + "  (+" + h.points + " Legend)";
      if (h.record) window.GS_GLORY_UI.hall(li,h);
      list.appendChild(li);
    });
    root.appendChild(list);
  }

  function taunt(run, fight) {
    if (!fight) return "";
    const rival = run && Glory.scout(run,fight);
    if (rival) return rival.voice;
    if (fight.kind === "varro") {
      if (run && run.rivalHeat >= 2) return "Still talking, pit rat? Good. I brought a faster sword.";
      if (run && run.rivalHeat === 1) return "I heard the supper. I was not invited. I came anyway.";
      return "So you are the one the pit spat out. Try to be interesting.";
    }
    if (fight.kind === "aelia") return "Nine years. Make it worth standing up.";
    return "";
  }

  function endlessCard(wave) {
    const roster = ["prisoner", "rusher", "archer", "brute", "retiarius", "murmillo", "hound", "veteran", "lion", "twin"];
    const kind = roster[Math.min(roster.length - 1, wave % roster.length)];
    const duo = kind === "twin" || (wave > 4 && wave % 5 === 0);
    return {
      id: "endless",
      kind: kind,
      duo: duo,
      match: "endless",
      venue: wave >= 8 ? "finals" : wave >= 4 ? "colosseum" : "provincial",
      kicker: "Wave " + (wave + 1),
      title: "Arena Challenge",
      sub: "They keep coming.",
      tip: "Survive. Crowd gifts keep you in the sand.",
      purse: 12 + wave * 6,
      waves: null,
    };
  }

  function arenaFor(venue) {
    return ARENAS[venue] || ARENAS.pit;
  }

  window.GS_CAREER = {
    DAYS: DAYS,
    RIVAL: RIVAL,
    CHAMPION: CHAMPION,
    WEAPONS: WEAPONS,
    ARMORS: ARMORS,
    LOOKS: LOOKS,
    RELICS: RELICS,
    STYLES: STYLES,
    VILLA: VILLA,
    UNLOCKS: UNLOCKS,
    STATIONS: STATIONS,
    FIGHTS: FIGHTS,
    PATTERNS: PATTERNS,
    KINDS: KINDS,
    ARENAS: ARENAS,
    randomName: randomName,
    load: load,
    save: save,
    score: score,
    bank: bank,
    buyUnlock: buyUnlock,
    createRun: createRun,
    hpMax: hpMax,
    fameTitle: fameTitle,
    fightById: fightById,
    card: card,
    storyRivalOffers: storyRivalOffers,
    mercyLadderCleared: mercyLadderCleared,
    MERCY_LADDER: MERCY_LADDER,
    saveRun: saveRun,
    normalizeArms,
    loadRun: loadRun,
    clearRun: clearRun,
    perform: perform,
    onWin: onWin,
    onMercy: onMercy,
    defend, pressure, purseFor, talentPoints,
    combatMods: combatMods,
    legendBody: legendBody,
    stationAt: stationAt,
    pick: pick,
    paint: paint,
    paintLegend: paintLegend,
    paintHall: paintHall,
    taunt: taunt,
    hasRelic: hasRelic,
    endlessCard: endlessCard,
    arenaFor: arenaFor,
  };
})();
