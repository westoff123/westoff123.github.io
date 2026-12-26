/* Rome Wants Blood — Brotherhood meta, prisoner identities, dual relationships.
   Permanent / campaign / prisoner domains. Death never erases campaign impact. */
(function () {
  "use strict";

  const TOWN_IDS = ["smith", "healer", "yard", "market", "tavern", "bookie"];
  const RIVAL_IDS = ["sabina", "titus", "decimus", "quintus", "drusus", "aurelius"];

  // Separate from rivals, successors, and the town cast, even when the
  // Fallen Wall has exhausted the pool and we have to reuse a name.
  const NAMES = [
    "Gaius", "Tiberius", "Marcus", "Publius", "Tullus", "Sextus", "Tertius", "Aulus",
    "Faustus", "Gnaeus", "Spurius", "Manius", "Numerius", "Servius", "Appius", "Numa",
    "Fabia", "Laelia", "Julia", "Caecilia", "Aurelia", "Cornelia", "Vibia", "Junia",
    "Fulvia", "Drusa", "Pomponia", "Flora", "Hortensia", "Aemilia", "Terentia", "Tullia",
    "Dama", "Bato", "Musa", "Rhea", "Tiro", "Daphne", "Zeno", "Diodorus",
  ];

  const ORIGINS = [
    "Roma", "Capua", "Ostia", "Hispania", "Gaul", "Thrace", "Syria", "Egypt",
    "Britannia", "Germania", "Greece", "Illyria", "Africa", "Dacia", "Asia Minor",
    "Sicilia", "Sardinia", "Noricum", "Pannonia", "Judea",
  ];

  const OCCUPATIONS = [
    "Farmer", "Baker", "Blacksmith's apprentice", "Sailor", "Scribe", "Soldier",
    "Debt collector", "Thief", "Bodyguard", "Merchant", "Stonemason", "Butcher",
    "Courier", "Dock worker", "Temple attendant", "Chariot groom", "Tax clerk",
    "Street fighter", "Physician's aide", "Wine seller", "Fisherman", "Legion deserter",
  ];

  const CRIMES = [
    "Refused imperial taxation",
    "Stole bread for a sick child",
    "Killed a man in a tavern brawl",
    "Deserted the legion",
    "Forged a senator's seal",
    "Spoke against the High Box in public",
    "Defaulted on a gambling debt to Felix's friends",
    "Assaulted a tax collector",
    "Smuggled grain past the gates",
    "Murdered a rival gang lieutenant",
    "Was sold to clear a family debt",
    "Caught in a street riot",
    "Poisoned a creditor — maybe",
    "Foreign captive after a border raid",
    "Falsely accused of theft by a patron",
    "Burned a ledger that named powerful men",
    "Fought in an illegal pit",
    "Protected a slave who fled",
    "Robbed a temple offering",
    "Nothing proven — Rome needed bodies",
  ];

  const AMBITIONS = [
    "Return to his daughters",
    "Buy back a family name",
    "Kill the man who sold him",
    "See the coast one more time",
    "Prove the district wrong",
    "Earn enough gold to disappear",
    "Find who framed them",
    "Die somewhere that isn't sand",
    "Make the High Box flinch",
    "Keep a promise to a dead friend",
    "Win enough to free a sibling",
    "Leave a mark the next prisoner can use",
    "Taste real wine again",
    "Outlive the bookie",
    "Forget the war",
  ];

  /* Modest traits — never strong enough to encourage suicide rerolls. */
  const TRAITS = [
    { id: "strong-hands", name: "Strong Hands", blurb: "Modest heavy attack bonus.", heavyBonus: 0.06 },
    { id: "quick-feet", name: "Quick Feet", blurb: "Slightly faster on the sand.", speedBonus: 3 },
    { id: "iron-lungs", name: "Iron Lungs", blurb: "A little more stamina.", stamBonus: 8 },
    { id: "scar-tissue", name: "Scar Tissue", blurb: "Hits hurt slightly less.", defBonus: 1 },
    { id: "crowd-reader", name: "Crowd Reader", blurb: "Hype builds a touch faster.", hypeBonus: 0.08 },
    { id: "steady-eye", name: "Steady Eye", blurb: "Slightly sharper perfect-block window.", parryBonus: 0.04 },
    { id: "street-wit", name: "Street Wit", blurb: "Better starting read on dirty fighters.", dirtyAware: true },
    { id: "farmer-back", name: "Farmer's Back", blurb: "A few extra hit points.", hpBonus: 6 },
    { id: "quiet-hate", name: "Quiet Hate", blurb: "Slight damage when below half health.", lowHpBonus: 0.05 },
    { id: "none", name: "Unremarkable", blurb: "No gift. No curse. Just sand.", },
  ];

  function emptyBrotherhood() {
    return {
      tier: 0, /* 0 hint, 1 informal, 2 organized, 3 threat */
      resources: 0,
      chest: 0,
      journal: [],
      armory: { blueprints: [], trophies: [], techniques: [] },
      techniques: [],
      barracksLevel: 0,
      drill: "step",
      knownVarro: false,
      bloodGamesAnnounced: false,
      bloodGamesDistrictAck: false,
      showboatUnlocked: false,
      showboatDesc: "",
      campaignAlliances: {},
      campaignConsequences: {},
      secrets: [],
      evidence: [],
    };
  }

  function emptyTrust() {
    const out = {};
    TOWN_IDS.forEach((id) => { out[id] = 0; });
    RIVAL_IDS.forEach((id) => { out[id] = 0; });
    out.leader = 0;
    return out;
  }

  function emptyPersonalBonds() {
    const out = {};
    TOWN_IDS.forEach((id) => { out[id] = 0; });
    RIVAL_IDS.forEach((id) => { out[id] = 0; });
    out.leader = 0;
    return out;
  }

  function emptyPrisonerIdentity() {
    return {
      id: "",
      number: 1,
      name: "",
      age: 28,
      origin: "",
      occupation: "",
      crime: "",
      ambition: "",
      trait: TRAITS[TRAITS.length - 1],
      combatHistory: { wins: 0, losses: 0, rivalsBeaten: [], championsResolved: [] },
      personalBonds: emptyPersonalBonds(),
      romance: {},
      romancePartner: "",
      temporaryBuffs: [],
      dialogueFlags: {},
    };
  }

  function pick(list, seed) {
    if (!list || !list.length) return null;
    const i = Math.abs(seed | 0) % list.length;
    return list[i];
  }

  function hash(str) {
    let h = 2166136261;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function generatePrisoner(number, avoidNames, seedExtra) {
    const n = Math.max(1, number | 0);
    const seed = hash("prisoner|" + n + "|" + (seedExtra || "") + "|" + Date.now());
    const namePool = NAMES.filter((nm) => !(avoidNames || []).includes(nm));
    const names = namePool.length ? namePool : NAMES;
    const trait = pick(TRAITS, seed >>> 11) || TRAITS[TRAITS.length - 1];
    return {
      id: "p-" + n + "-" + seed.toString(36),
      number: n,
      name: pick(names, seed),
      age: 17 + (seed % 40),
      origin: pick(ORIGINS, seed >>> 3),
      occupation: pick(OCCUPATIONS, seed >>> 5),
      crime: pick(CRIMES, seed >>> 7),
      ambition: pick(AMBITIONS, seed >>> 9),
      trait: Object.assign({}, trait),
      combatHistory: { wins: 0, losses: 0, rivalsBeaten: [], championsResolved: [] },
      personalBonds: emptyPersonalBonds(),
      romance: {},
      romancePartner: "",
      temporaryBuffs: [],
      dialogueFlags: {},
    };
  }

  function formatPrisonerCard(p) {
    if (!p) return "";
    return (
      "PRISONER #" + (p.number | 0) + " — " + (p.name || "Unknown").toUpperCase() + "\n" +
      "Age: " + (p.age | 0) + "\n" +
      "Origin: " + (p.origin || "?") + "\n" +
      "Occupation: " + (p.occupation || "?") + "\n" +
      "Crime: " + (p.crime || "?") + "\n" +
      "Ambition: " + (p.ambition || "?") + "\n" +
      "Trait: " + ((p.trait && p.trait.name) || "Unremarkable") +
        (p.trait && p.trait.blurb ? (" — " + p.trait.blurb) : "")
    );
  }

  /** Brotherhood tier from progression — never requires intentional death. */
  function computeBrotherhoodTier(ctx) {
    ctx = ctx || {};
    const deaths = ctx.deaths | 0;
    const prisonerNumber = ctx.prisonerNumber | 0;
    const worldAct = ctx.worldAct || "I";
    const lifetimeWins = ctx.lifetimeWins | 0;
    const bloodGames = !!ctx.bloodGamesAnnounced;
    const knownVarro = !!ctx.knownVarro;
    const secrets = (ctx.secrets | 0) || ((ctx.secretList && ctx.secretList.length) | 0);

    /* Skilled first-prisoner path: world milestones unlock the same narrative beats. */
    if (knownVarro || bloodGames || worldAct === "V") return 3;
    if (worldAct === "IV" || secrets >= 4 || lifetimeWins >= 20) return 2;
    if (worldAct === "III" || prisonerNumber >= 3 || deaths >= 2 || lifetimeWins >= 10) return 1;
    if (prisonerNumber >= 3 || deaths >= 2) return 1;
    return 0;
  }

  function syncBrotherhoodTier(bh, ctx) {
    bh = bh || emptyBrotherhood();
    const next = computeBrotherhoodTier(ctx);
    if (next > (bh.tier | 0)) bh.tier = next;
    if (next >= 1 && (bh.barracksLevel | 0) < 1) bh.barracksLevel = 1;
    if (next >= 2 && (bh.barracksLevel | 0) < 2) bh.barracksLevel = 2;
    if (next >= 3 && (bh.barracksLevel | 0) < 3) bh.barracksLevel = 3;
    return bh;
  }

  function addJournalEntry(bh, entry) {
    bh = bh || emptyBrotherhood();
    bh.journal = Array.isArray(bh.journal) ? bh.journal : [];
    bh.journal.push({
      at: Date.now(),
      prisoner: Math.max(0, (entry && entry.prisoner) | 0),
      name: String((entry && entry.name) || "").slice(0, 40),
      text: String((entry && entry.text) || "").slice(0, 240),
    });
    bh.journal = bh.journal.slice(-40);
    return bh;
  }

  function grantBlueprint(bh, id, label) {
    bh = bh || emptyBrotherhood();
    bh.armory = bh.armory || { blueprints: [], trophies: [], techniques: [] };
    bh.armory.blueprints = bh.armory.blueprints || [];
    if (bh.armory.blueprints.some((b) => b.id === id)) return { ok: false, reason: "dup" };
    bh.armory.blueprints.push({ id: id, label: label || id, at: Date.now() });
    return { ok: true, bh: bh };
  }

  function grantTechnique(bh, id, label, desc) {
    bh = bh || emptyBrotherhood();
    bh.techniques = bh.techniques || [];
    bh.armory = bh.armory || { blueprints: [], trophies: [], techniques: [] };
    if (bh.techniques.indexOf(id) >= 0) return { ok: false, reason: "dup" };
    bh.techniques.push(id);
    bh.armory.techniques = bh.armory.techniques || [];
    bh.armory.techniques.push({ id: id, label: label || id, desc: desc || "", at: Date.now() });
    if (id === "showboat-flourish") {
      bh.showboatUnlocked = true;
      bh.showboatDesc = desc || "He said he'd teach you.";
    }
    return { ok: true, bh: bh };
  }

  function grantTrophy(bh, id, label) {
    bh = bh || emptyBrotherhood();
    bh.armory = bh.armory || { blueprints: [], trophies: [], techniques: [] };
    bh.armory.trophies = bh.armory.trophies || [];
    if (bh.armory.trophies.some((t) => t.id === id)) return { ok: false, reason: "dup" };
    bh.armory.trophies.push({ id: id, label: label || id, at: Date.now() });
    return { ok: true, bh: bh };
  }

  function addChest(bh, amount) {
    bh = bh || emptyBrotherhood();
    bh.chest = Math.max(0, (bh.chest | 0) + (amount | 0));
    bh.resources = Math.max(0, (bh.resources | 0) + Math.max(0, amount | 0));
    return bh;
  }

  function bumpTrust(trust, id, amount) {
    trust = trust || emptyTrust();
    if (!id) return trust;
    trust[id] = Math.max(0, Math.min(4, (trust[id] | 0) + (amount | 0)));
    return trust;
  }

  function bumpPersonal(bonds, id, amount) {
    bonds = bonds || emptyPersonalBonds();
    if (!id) return bonds;
    bonds[id] = Math.max(0, Math.min(4, (bonds[id] | 0) + (amount | 0)));
    return bonds;
  }

  /** Effective bond for dialogue: personal first; trust accelerates without transferring intimacy. */
  function effectiveBond(trust, personal, id) {
    const p = (personal && personal[id]) | 0;
    const t = (trust && trust[id]) | 0;
    if (p > 0) return p;
    /* High trust softens first meetings — max Wary Respect, never romance. */
    if (t >= 3) return 2;
    if (t >= 1) return 1;
    return 0;
  }

  function migrateTrustFromCharacters(characters) {
    const trust = emptyTrust();
    if (!characters || typeof characters !== "object") return trust;
    Object.keys(trust).forEach((id) => {
      if (characters[id] && characters[id].bond != null) {
        trust[id] = Math.max(0, Math.min(4, characters[id].bond | 0));
      }
    });
    return trust;
  }

  function successionBlurb(entry, info) {
    info = info || {};
    const parts = [];
    const n = (entry && entry.number) | 0;
    const name = (entry && entry.name) || "A prisoner";
    parts.push("Prisoner #" + n + " — " + name + " — is recorded on the Fallen Wall.");
    if (entry && entry.rivalsKilled) parts.push("They left blood on a champion seat.");
    if (entry && entry.rivalsSpared) parts.push("They left living allies in the district.");
    if (entry && entry.reachedVarroPhase2) parts.push("They saw the scar. The Brotherhood knows the name.");
    if (info.bloodGames) parts.push("The Blood Games do not rewind.");
    parts.push("Bran sets a bloodied helmet on the table. Another chain waits.");
    return parts.join(" ");
  }

  window.GS_BROTHERHOOD = {
    TOWN_IDS: TOWN_IDS,
    RIVAL_IDS: RIVAL_IDS,
    TRAITS: TRAITS,
    emptyBrotherhood: emptyBrotherhood,
    emptyTrust: emptyTrust,
    emptyPersonalBonds: emptyPersonalBonds,
    emptyPrisonerIdentity: emptyPrisonerIdentity,
    generatePrisoner: generatePrisoner,
    formatPrisonerCard: formatPrisonerCard,
    computeBrotherhoodTier: computeBrotherhoodTier,
    syncBrotherhoodTier: syncBrotherhoodTier,
    addJournalEntry: addJournalEntry,
    grantBlueprint: grantBlueprint,
    grantTechnique: grantTechnique,
    grantTrophy: grantTrophy,
    addChest: addChest,
    bumpTrust: bumpTrust,
    bumpPersonal: bumpPersonal,
    effectiveBond: effectiveBond,
    migrateTrustFromCharacters: migrateTrustFromCharacters,
    successionBlurb: successionBlurb,
  };
})();
