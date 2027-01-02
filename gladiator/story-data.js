/* Rome Wants Blood — Act I–V narrative beats.
   Pure data. Engine lives in story.js. Scale by appending beats.
   Act V = Rigged Executioner + two-phase Varro finale + accession / NG+. */
(function () {
  "use strict";

  const BOND = ["Despised", "Cold", "Wary Respect", "Trusted", "Ride-or-Die"];
  const FAN = ["Heckled", "Alley Whispers", "Tavern Backroom", "District Cult"];

  const CHARACTERS = {
    smith: {
      id: "smith",
      hub: "smith",
      name: "Kaeso",
      role: "Blacksmith",
      hook: "Bitter steel. Bitterer memory.",
      portrait: "kaeso",
      accent: "forge",
      scene: "district",
    },
    healer: {
      id: "healer",
      hub: "heal",
      name: "Livia",
      role: "Healer",
      hook: "Tired clinic hands. Roman debt. Still likes helping.",
      portrait: "livia",
      accent: "clinic",
      scene: "district",
    },
    yard: {
      id: "yard",
      hub: "yard",
      name: "Bran",
      role: "Yard Guard",
      hook: "Chronically bored on shift. Tips only if the show gets better.",
      portrait: "bran",
      accent: "torch",
      scene: "district",
    },
    market: {
      id: "market",
      hub: "market",
      name: "Nix",
      role: "Relics Dealer",
      hook: "Friendliest stall on the street. In it for the love of the game.",
      portrait: "nix",
      accent: "neon",
      scene: "district",
    },
    tavern: {
      id: "tavern",
      hub: "tavern",
      name: "Mara",
      role: "Tavern Keeper",
      hook: "Sharp tongue. Cheap wine. District heart.",
      portrait: "mara",
      accent: "wine",
      scene: "tavern",
    },
    bookie: {
      id: "bookie",
      hub: "bookie",
      name: "Felix",
      role: "Town Bookie",
      hook: "Hustler. Hype merchant. Loyal to the purse.",
      portrait: "felix",
      accent: "gilt",
      scene: "district",
    },
  };

  const LEADER = {
    id: "leader",
    name: "The High Box",
    role: "Leader of Rome",
    portrait: "leader",
    accent: "gilded",
    scene: "grandstand",
    /** Revealed only in Act V. Nicknames only until then. */
    realName: "Varro",
  };

  /** NG+ bookie swap after Felix is thrown into the pit. */
  const CASSIUS = {
    id: "cassius",
    name: "Cassius",
    role: "Town Bookie",
    hook: "New chalk. Same hunger. Heard the previous guy made a bad bet.",
    portrait: "cassius",
    accent: "gilt",
    scene: "district",
  };

  /** NG+ Yard swap after Bran is promoted to personal guard. */
  const RUFUS = {
    id: "rufus",
    name: "Rufus",
    role: "Yard Guard",
    hook: "Bran’s son. Fresh shift. Same sundial. Steady pay talk at home.",
    portrait: "rufus",
    accent: "torch",
    scene: "district",
  };

  const SCENES = {
    tavern: "assets/tavern.webp",
    district: "assets/district.webp",
    grandstand: "assets/grandstand.webp",
    colosseum: "assets/colosseum.webp",
    pit: "assets/pit.webp",
    /* Cold-open staging — reuse existing art; Easton can swap later. */
    barracks: "assets/barracks.webp",
    wagon: "assets/barracks.webp",
    /* Night street into Rome — not a packed grandstand. */
    road: "assets/town-bg.webp",
    /* Outside the gates at night — iron portcullis arena wall, not a cheering crowd. */
    gates: "assets/arena-bg.webp",
  };

  /** Speakers for the cage-wagon opening (not hub cast).
   *  No portraits — wrong faces (merchant/crowd) beat an empty frame; hide frames instead. */
  const OPENING_CAST = {
    wagon_guard: {
      id: "wagon_guard",
      name: "Road Guard",
      role: "Cage Detail",
      hook: "Bored paperwork. Brands and ledgers.",
      portrait: null,
      accent: "torch",
      scene: "wagon",
    },
    wagon_scared: {
      id: "wagon_scared",
      name: "Cage Mate",
      role: "Other Prisoner",
      hook: "Scared. Scratches names into the wood.",
      portrait: null,
      accent: "wine",
      scene: "wagon",
    },
  };

  const PORTRAIT_BASE = "assets/portraits/";

  const CLUES = {
    "cell-notches": {
      id: "cell-notches",
      title: "Cell notches",
      text: "Someone counted days into the stone before you. The marks stop mid-week.",
    },
    "broken-steel": {
      id: "broken-steel",
      title: "Broken steel",
      text: "A snapped blade with the same maker’s mark as the pit’s ‘lucky’ swords.",
    },
    "old-odds": {
      id: "old-odds",
      title: "Old odds sheet",
      text: "Felix’s grandfather wrote a name once. The ink is blacked out. The odds were impossible.",
    },
    "high-box": {
      id: "high-box",
      title: "The high box",
      text: "Whispers: the Leader of Rome watches from above when a prisoner lasts too long.",
    },
    "first-legend": {
      id: "first-legend",
      title: "First Legend",
      text: "Nix swears there was a prisoner who made the district chant before Rome scrubbed the name.",
    },
    "debt-ledger": {
      id: "debt-ledger",
      title: "Clinic debt",
      text: "Livia’s books show Rome’s interest eating the infirmary faster than any blade.",
    },
    "gilded-salute": {
      id: "gilded-salute",
      title: "Mirrored salute",
      text: "During a marble bout, someone in the High Box rose half a step and silently mirrored your exact Q salute — gilded left glove, no words, no clap.",
    },
    "left-glove": {
      id: "left-glove",
      title: "The left glove",
      text: "A drunk palace official at Mara’s bar swore the Leader never removes his left gilded glove — not at feasts, not in council, not when signing death warrants. Not ever.",
    },
    "highbox-mercy": {
      id: "highbox-mercy",
      title: "Mercy from the Chair",
      text: "During Felix’s rigged dive the crowd screamed for blood — and the Leader stepped to the High Box rail for the first time, gilded left glove raised in a mercy salute. The deal was real. So was the trap.",
    },
    "felix-fix": {
      id: "felix-fix",
      title: "The Fix",
      text: "Felix paid you to fall pretty on a high-stakes bout. The Leader demanded mercy. The house cap cracked open. Then Felix sold you upstairs.",
    },
    "first-legend-glove": {
      id: "first-legend-glove",
      title: "Legend + glove",
      text: "Mara’s drunk-elite intel ties the threads: Felix’s palace deal, the gilded left glove that never comes off, and the First Legend who tore the cuff twenty years ago. Same scar. Same Chair.",
    },
    "torn-shackle": {
      id: "torn-shackle",
      title: "Torn-shackle scar",
      text: "Varro pulled off the gilded left glove. Underneath: the jagged scar through a prisoner brand — the First Legend’s cuff, torn twenty years ago. Same salute. Same Chair.",
    },
    "the-crown": {
      id: "the-crown",
      title: "The Crown",
      text: "You took the Chair. Rome still needs blood. The Empire still taxes sand. The High Box has a new face — yours.",
    },
    "felix-fate": {
      id: "felix-fate",
      title: "Felix’s judgment",
      text: "As King you judged Felix for the dive. Pit or leash — the stall keeps taking bets either way.",
    },

    "aurelius-spared": {
      id: "aurelius-spared",
      title: "Mercy brand",
      text: "You spared Aurelius — the High Box favorite — and he took it as a forehead brand. He can’t forgive the crowd for seeing him kneel.",
    },
    "rival-cast": {
      id: "rival-cast",
      title: "Named sand",
      text: "Six names keep coming back from Livia's clinic: Sabina, Drusus, Decimus, Titus, Aurelius, Quintus. Rome wants rematches more than funerals — for now.",
    },

    "sabina-debt-torn": {
      id: "sabina-debt-torn",
      title: "Torn Debt Ledger",
      text: "You tore Sabina's family debt pages after sparing her in Act IV. The house is hers. The throne seat beside you is too.",
    },
    "sabina-debt-auction": {
      id: "sabina-debt-auction",
      title: "Auctioned Debt",
      text: "Sabina fell. Her family's debt hit the market board. Mara left an empty cup at her table — weight, not a sermon.",
    },
    "decimus-keepsake": {
      id: "decimus-keepsake",
      title: "Notched Veteran's Keepsake",
      text: "Decimus's clean exit left you his notched veteran's keepsake. Legacy with an edge.",
    },
    "quintus-odds-edge": {
      id: "quintus-odds-edge",
      title: "Live Line Crack",
      text: "Quintus lives at Mara's cracking Felix's live betting lines — and he still knows which trapdoors tilt.",
    },
    "aurelius-gilded-trophy": {
      id: "aurelius-gilded-trophy",
      title: "Gilded Trophy",
      text: "You claimed Aurelius's gilt. The Leader dropped the polite act early.",
    },
    "aurelius-drug-wreck": {
      id: "aurelius-drug-wreck",
      title: "Lotus-Dust Favorite",
      text: "Spared Aurelius vaporized his ego. Poppy-wine wreck in the back corner — High Box secrets between hits.",
    },
    "sabina-fallen": {
      id: "sabina-fallen",
      title: "Sabina Fallen",
      text: "Act IV thumbs-down. Sabina does not walk back from Livia's this cycle.",
    },
    "titus-fallen": {
      id: "titus-fallen",
      title: "Titus Fallen",
      text: "Act IV kill. Empty spot by the grates. He went out grinning it was you.",
    },
    "decimus-fallen": {
      id: "decimus-fallen",
      title: "Decimus Fallen",
      text: "Act IV clean exit. Old iron claimed the sand he asked for.",
    },
    "quintus-fallen": {
      id: "quintus-fallen",
      title: "Quintus Fallen",
      text: "Act IV. The stylus stopped. Surface notes only.",
    },
    "aurelius-fallen": {
      id: "aurelius-fallen",
      title: "Aurelius Fallen",
      text: "Act IV. King's favorite erased. Gilded trophy claimed.",
    },
  };

  /* when: optional filters. Missing fields = no constraint.
     runMin/runMax: career attempt number (1 = first free life).
     once: beat can fire once per save.
     priority: higher wins when several match. */
  const BEATS = [
    /* ========== SMITH — Runs 1–2 hostile ========== */
    {
      id: "smith-r1-waste",
      character: "smith",
      priority: 40,
      once: true,
      when: { runMax: 2, bondMax: 1 },
      lines: [
        "Kaeso doesn’t look up from the anvil.",
        "“Another prisoner with borrowed steel. Rome loves a refund.”",
        "He spits on the quench trough. “Don’t break my edge dying cute.”",
      ],
      choices: [
        {
          text: "I’ll break their faces instead.",
          reply: ["He snorts. “Spite buys nothing. Sharp does.”"],
          effects: { attitude: { spite: 1 } },
        },
        {
          text: "Then don’t waste good iron on me.",
          reply: ["A pause. “Hnh. At least you’re not romantic about it.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
        {
          text: "You always preach with the tongs?",
          reply: ["“Yeah. You.” He hammers harder."],
          effects: { attitude: { humor: 1 } },
        },
      ],
    },
    {
      id: "smith-r1-rags",
      character: "smith",
      priority: 30,
      once: true,
      when: { runMax: 2, requireSeen: ["smith-r1-waste"] },
      lines: [
        "“Your ‘armor’ is laundry with ambitions.”",
        "Kaeso taps your shoulder with tongs. “Keep the blood off my floor.”",
      ],
      choices: [
        {
          text: "Floor’s already filthy.",
          reply: ["“So’s the pit. Get out.”"],
          effects: { attitude: { humor: 1 } },
        },
        {
          text: "I’m not dying for your mop.",
          reply: ["“Good. Die for yourself. Cheaper for me.”"],
          effects: { attitude: { spite: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "smith-r2-echo-steel",
      character: "smith",
      priority: 35,
      once: true,
      when: { runMin: 2, runMax: 2 },
      lines: [
        "Kaeso freezes mid-swing.",
        "“That stance. I’ve seen that grip on a corpse’s fingers.”",
        "He shakes it off. “Sand plays tricks. Or you do.”",
      ],
      choices: [
        {
          text: "Maybe the sand keeps a grip.",
          reply: ["“Sand remembers nothing. Smiths do. Shut up.”"],
          effects: { flag: "smith-uneasy", attitude: { grit: 1 } },
        },
        {
          text: "Just a prisoner. Same as last week’s meat.",
          reply: ["He nods too fast. “Stick to that.”"],
          effects: { bond: 1 },
        },
      ],
    },

    /* ========== SMITH — Run 3+ legend ========== */
    {
      id: "smith-r3-notches",
      character: "smith",
      priority: 50,
      once: true,
      when: { runMin: 3 },
      lines: [
        "Kaeso sets a broken gladius on the bench. Same maker’s nick as yours.",
        "“Third body this month with that grip wear. Rome says coincidence.”",
        "“I say the pit’s recycling ghosts.”",
      ],
      choices: [
        {
          text: "Then forge me something ghosts can’t snap.",
          reply: ["A thin smile. “Spite with a purchase order. Fine.”"],
          effects: { bond: 1, attitude: { spite: 1 }, clue: "broken-steel" },
        },
        {
          text: "Who was the first one?",
          reply: ["“…Ask Nix at the market. He collects that nonsense. I only bury the metal.”"],
          effects: { bond: 1, flag: "ask-nix-legend", clue: "broken-steel" },
        },
        {
          text: "Ghosts don’t tip. I do.",
          reply: ["“Keep living and we’ll talk tips.”"],
          effects: { attitude: { humor: 1 }, clue: "broken-steel" },
        },
      ],
    },
    {
      id: "smith-r3-loss",
      character: "smith",
      priority: 45,
      once: true,
      when: { runMin: 3, bondMin: 1, requireSeen: ["smith-r3-notches"] },
      lines: [
        "Late. The forge is quieter than it should be.",
        "“Had a son. Pit took him. Rome auctioned his Kaeso-forged kit to the rivals as trophy loot.”",
        "Kaeso doesn’t look at you. “I hate arming meat. I hate burying my boy’s steel more.”",
      ],
      choices: [
        {
          text: "Then arm someone who won’t stay meat.",
          reply: ["He nods once. Nothing else."],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
        {
          text: "I’m sorry.",
          reply: ["“Don’t be. Be useful.”"],
          effects: { bond: 1, attitude: { mercy: 1 } },
        },
      ],
    },
    {
      id: "smith-post-death",
      character: "smith",
      priority: 55,
      once: false,
      when: { runMin: 3, afterDeath: true, cooldown: 1 },
      lines: [
        "Kaeso eyes the empty space where your last blade lived.",
        "“You died. Steel didn’t. That’s the wrong way round.”",
        "“Try not to reverse it again.”",
      ],
      choices: [
        {
          text: "Working on it.",
          reply: ["“Work harder.”"],
          effects: { attitude: { grit: 1 } },
        },
        {
          text: "Rome paid for a show. I’m still standing.",
          reply: ["“Standing means you’re still useful. Don’t trip.”"],
          effects: { bond: 1, attitude: { spite: 1 } },
        },
      ],
    },
    {
      id: "smith-post-win",
      character: "smith",
      priority: 42,
      once: false,
      when: { runMin: 2, afterWin: true, bondMin: 1, cooldown: 1 },
      lines: [
        "“You’re still upright. Annoying. Good.”",
        "Kaeso tosses a rag. “Wipe the blood before it etches.”",
      ],
      choices: [
        {
          text: "Keep the edge mean.",
          reply: ["“Already mean. You’re catching up.”"],
          effects: { bond: 1 },
        },
        {
          text: "Crowd liked the spray.",
          reply: ["“Crowd likes funerals too.”"],
          effects: { attitude: { humor: 1 } },
        },
      ],
    },

    /* ========== HEALER — Runs 1–2 ========== */
    {
      id: "heal-r1-annoyed",
      character: "healer",
      priority: 40,
      once: true,
      when: { runMax: 2, bondMax: 1 },
      lines: [
        "Livia rinses a bowl, sighs, and waves you to the stool.",
        "“Sit. You’re not the first scraped-up fighter today, and you won’t be the last.”",
        "“Roman debt’s a pain, but honestly? Could be doing worse. At least I still like the work.”",
      ],
      choices: [
        {
          text: "Patch me like you mean it.",
          reply: ["“I do. Hold still — this part stings less if you breathe.”"],
          effects: { attitude: { grit: 1 } },
        },
        {
          text: "I’ll die tomorrow. Save the thread.",
          reply: ["“Nah. Thread’s cheap. Dead patients are paperwork. Sit.”"],
          effects: { attitude: { humor: 1 }, bond: 1 },
        },
        {
          text: "Rome can choke on the clinic bill.",
          reply: ["“They already are — interest first. Still, you’re here. Let’s keep you walking.”"],
          effects: { attitude: { spite: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "heal-r1-debt-joke",
      character: "healer",
      priority: 28,
      once: true,
      when: { runMax: 2, requireSeen: ["heal-r1-annoyed"] },
      lines: [
        "“Interest on this place grows faster than I can stitch.”",
        "Livia shrugs, almost smiling. “Doesn’t mean I stop. Helping people still feels better than collecting rent for Rome.”",
      ],
      choices: [
        {
          text: "I’ll bleed on Rome’s ledger.",
          reply: ["“Dark. Fine. Just don’t bleed on my clean rag.”"],
          effects: { attitude: { spite: 1 }, bond: 1 },
        },
        {
          text: "You deserve better tools.",
          reply: ["“Appreciate that. For now I’ve got needle, wine, and stubbornness.”"],
          effects: { attitude: { mercy: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "heal-r2-repeat",
      character: "healer",
      priority: 35,
      once: true,
      when: { runMin: 2, runMax: 2 },
      lines: [
        "Livia squints at your eyebrow. “I’ve seen that angle before.”",
        "“Different face, same bad dodge. Don’t explain — just let me close it.”",
      ],
      choices: [
        {
          text: "Maybe you’ve closed this cut on someone else.",
          reply: ["“…Don’t say that near Felix. He’ll start a pool.”"],
          effects: { flag: "healer-echo", attitude: { grit: 1 } },
        },
        {
          text: "I’m just that memorable.",
          reply: ["“Memorable bruises. Hold still.”"],
          effects: { attitude: { humor: 1 } },
        },
      ],
    },

    /* ========== HEALER — Run 3+ ========== */
    {
      id: "heal-r3-debt",
      character: "healer",
      priority: 50,
      once: true,
      when: { runMin: 3 },
      lines: [
        "She slides a wax tablet across. Numbers like knife cuts.",
        "“Rome owns this roof. I rent my own hands.”",
        "“Every prisoner I save buys them another season of interest.”",
      ],
      choices: [
        {
          text: "Then we burn the debt with the stands.",
          reply: ["“Careful. Arson’s a love language here.”"],
          effects: { bond: 1, attitude: { spite: 1 }, clue: "debt-ledger" },
        },
        {
          text: "I’ll pay what I can.",
          reply: ["“Don’t. Live. That’s rarer currency.”"],
          effects: { bond: 1, attitude: { mercy: 1 }, clue: "debt-ledger" },
        },
      ],
    },
    {
      id: "heal-r3-gallows",
      character: "healer",
      priority: 44,
      once: true,
      when: { runMin: 3, bondMin: 1, requireSeen: ["heal-r3-debt"] },
      lines: [
        "“Joke of the day: a gladiator walks into a clinic.”",
        "“Punchline: he walks out. That never lands.”",
        "Livia’s eyes soften for half a breath. “You’re ruining my material.”",
      ],
      choices: [
        {
          text: "I’ll keep ruining it.",
          reply: ["“Please.”"],
          effects: { bond: 1, attitude: { humor: 1 } },
        },
        {
          text: "Teach me a better punchline.",
          reply: ["“Survive. The rest writes itself.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
      ],
    },
    {
      id: "heal-post-death",
      character: "healer",
      priority: 55,
      once: false,
      when: { runMin: 2, afterDeath: true, cooldown: 1 },
      lines: [
        "“Back. Of course you’re back.”",
        "Livia doesn’t ask how. She checks your pulse like a habit that learned your name.",
        "“Next time, bleed less creatively.”",
      ],
      choices: [
        {
          text: "No promises.",
          reply: ["“Then no discounts.”"],
          effects: { attitude: { humor: 1 } },
        },
        {
          text: "I hate that you expected me.",
          reply: ["“I hate that I was right.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
      ],
    },
    {
      id: "heal-post-win",
      character: "healer",
      priority: 40,
      once: false,
      when: { afterWin: true, runMin: 1, cooldown: 1 },
      lines: [
        "“You’re upright. My favorite symptom.”",
        "She tosses a clean rag. Almost ceremony.",
      ],
      choices: [
        {
          text: "Keep me that way.",
          reply: ["“Trying. Rome’s trying harder.”"],
          effects: { bond: 1 },
        },
        {
          text: "The other guy needs you more.",
          reply: ["“The other guy’s Rome’s problem now.”"],
          effects: { attitude: { spite: 1 } },
        },
      ],
    },

    /* ========== YARD — Runs 1–2 (bored shift worker) ========== */
    {
      id: "yard-r1-meat",
      character: "yard",
      priority: 40,
      once: true,
      when: { runMax: 2, bondMax: 1 },
      lines: [
        "Bran leans on his spear like it’s furniture. Yawns without covering it.",
        "“Another prisoner. Great. Six seconds of cardio, then I mop.”",
        "He glances at the sundial. “Shift’s got hours left. Do me a favor — last longer than lunch.”",
      ],
      choices: [
        {
          text: "Give me a tip and I’ll try.",
          reply: ["“Shield a hair higher. That’s it. I’m not writing a manual on my break.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
        {
          text: "I’ll make your shift interesting.",
          reply: ["“Please. I’ve counted bricks for three years.”"],
          effects: { attitude: { humor: 1 }, bond: 1 },
        },
        {
          text: "Not dying for your entertainment.",
          reply: ["“Fair. Dying for Rome’s is worse though.”"],
          effects: { attitude: { spite: 1 } },
        },
      ],
    },
    {
      id: "yard-r1-drill",
      character: "yard",
      priority: 30,
      once: true,
      when: { runMax: 2, requireSeen: ["yard-r1-meat"] },
      lines: [
        "He taps the dirt with the spear butt, half-hearted.",
        "“Chin down. Feet apart. If you’re going to eat sand, at least look like you meant to.”",
        "“Better show, less mopping. Everybody wins.”",
      ],
      choices: [
        {
          text: "Again. I’ll take the note.",
          reply: ["“Wow. Ambition. Don’t tell management I helped.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
        {
          text: "You just want a better view.",
          reply: ["“Correct. Deadpan, but correct.”"],
          effects: { attitude: { humor: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "yard-r2-whisper",
      character: "yard",
      priority: 36,
      once: true,
      when: { runMin: 2, runMax: 2 },
      lines: [
        "Bran perks up a millimeter. Relatively speaking, fireworks.",
        "“You’re still upright. My shift just got… less tragic.”",
        "“Keep your left elbow in. That’s free advice. Don’t make it weird.”",
      ],
      choices: [
        {
          text: "Weird’s fine. Keeps the shift interesting.",
          reply: ["“Then brand quieter. The sundial’s loud enough.”"],
          effects: { attitude: { humor: 1 }, bond: 1 },
        },
        {
          text: "I’ll work the elbow.",
          reply: ["“Good. I might even watch on purpose.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
      ],
    },

    /* ========== YARD — Run 3+ (still bored; Legend is Nix’s beat) ========== */
    {
      id: "yard-r3-shift",
      character: "yard",
      priority: 42,
      once: true,
      when: { runMin: 3 },
      lines: [
        "Bran stretches until his spine pops. “Long day. Longer if you die cute.”",
        "“Nix at the market won’t shut up about old fighters lately. Let him. I clock out.”",
        "“You? Just don’t fold in the first exchange. I hate early overtime.”",
      ],
      choices: [
        {
          text: "I’ll keep your overtime boring.",
          reply: ["“That’s the nicest threat I’ve heard all week.”"],
          effects: { bond: 1, attitude: { humor: 1 } },
        },
        {
          text: "What’s Nix on about?",
          reply: ["“Something about a Legend. Ask him. I’m on spear-lean duty.”"],
          effects: { bond: 1, flag: "ask-nix-legend", attitude: { grit: 1 } },
        },
      ],
    },
    {
      id: "yard-r3-highbox",
      character: "yard",
      priority: 48,
      once: true,
      when: { runMin: 3, requireSeen: ["yard-r3-shift"] },
      lines: [
        "He nods toward the high seats like he’s commenting on weather.",
        "“When bouts run long, the fancy box leans in. I’ve seen it on slow Tuesdays.”",
        "“Don’t take it personal. They’re bored too. Worse salaries, better snacks.”",
      ],
      choices: [
        {
          text: "I’ll give them a reason to lean.",
          reply: ["“Do it after my break.”"],
          effects: { attitude: { spite: 1 }, clue: "high-box", flag: "leader-whisper" },
        },
        {
          text: "Noted. Thanks for the tip.",
          reply: ["“Don’t thank me. Thank the sundial.”"],
          effects: { bond: 1, attitude: { grit: 1 }, clue: "high-box", flag: "leader-whisper" },
        },
      ],
    },
    {
      id: "yard-post-death",
      character: "yard",
      priority: 55,
      once: false,
      when: { afterDeath: true, runMin: 2, cooldown: 1 },
      lines: [
        "Bran winces at the paperwork pile that isn’t there yet.",
        "“Aw, come on. I almost finished my shift without a corpse form.”",
        "“Feet wider next time. Free tip. I’m not staying late for a rematch lecture.”",
      ],
      choices: [
        {
          text: "I’ll ruin less of your evening.",
          reply: ["“Appreciated. Clock’s still cruel.”"],
          effects: { bond: 1, attitude: { humor: 1 } },
        },
        {
          text: "Wider feet. Got it.",
          reply: ["“Look at that. Professional development.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
      ],
    },

    /* ========== MARKET — Runs 1–2 (friendly, love of the game) ========== */
    {
      id: "market-r1-scavenge",
      character: "market",
      priority: 40,
      once: true,
      when: { runMax: 2, bondMax: 1 },
      lines: [
        "Nix lights up like you walked into his favorite bout.",
        "“Hey — living customer. Love that for both of us.”",
        "“Free tip before you die cute: tap Q in the pit to salute. Stands eat that up. Hype’s real currency.”",
      ],
      choices: [
        {
          text: "Q to salute. I’ll try it when I’m winning.",
          reply: ["“Yes! Do it when you’re winning — or about to. Crowd loves a show-off who lives.”"],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "nix-taught-salute" },
        },
        {
          text: "Walk me through it. I’m listening.",
          reply: ["He claps. “Okay — Q for the salute, then we’ll talk steel.”"],
          effects: { bond: 1, attitude: { humor: 1 }, flag: "nix-taught-salute" },
        },
        {
          text: "Most of this street wants me dead.",
          reply: ["“Yeah. I’m the weird one. In it for the sport — and teaching you Q before the first bell.”"],
          effects: { bond: 1, attitude: { mercy: 1 }, flag: "nix-taught-salute" },
        },
      ],
    },
    {
      id: "market-r1-charm",
      character: "market",
      priority: 28,
      once: true,
      when: { runMax: 2, requireSeen: ["market-r1-scavenge"] },
      lines: [
        "“Second free tip: perfect blocks.”",
        "“Don’t just hold the shield. Press it when the club flares white — stands erupt, foe staggers, you look like someone worth watching.”",
        "Nix nudges a charm. “Trinkets help. Timing helps more.”",
      ],
      choices: [
        {
          text: "White flare, then press. I’ll remember.",
          reply: ["“That’s my fighter. Please don’t die.”"],
          effects: { attitude: { grit: 1 }, bond: 1, flag: "nix-taught-block" },
        },
        {
          text: "Appreciate a stall that isn’t hostile.",
          reply: ["“Hostile doesn’t sell. Friendship does. Also perfect blocks.”"],
          effects: { attitude: { humor: 1 }, bond: 1, flag: "nix-taught-block" },
        },
      ],
    },
    {
      id: "market-r2-pattern",
      character: "market",
      priority: 36,
      once: true,
      when: { runMin: 2, runMax: 2 },
      lines: [
        "Nix studies your hands with pure fight-nerd focus — no chill in it.",
        "“Same callus map as a Thracian who made the cheap seats lose their minds.”",
        "“Remember: Q to hype them, perfect-block the white flare to make them erupt. Style plus timing.”",
      ],
      choices: [
        {
          text: "Keep watching. I’ll earn the seats.",
          reply: ["“That’s the spirit. I’m already picking a chant.”"],
          effects: { flag: "nix-watching", attitude: { grit: 1 }, bond: 1 },
        },
        {
          text: "Flattery from the market feels dangerous.",
          reply: ["“Only if you ignore footwork. Don’t ignore footwork.”"],
          effects: { attitude: { humor: 1 }, bond: 1 },
        },
      ],
    },

    /* ========== MARKET — Run 3+ (first to tell The Legend) ========== */
    {
      id: "market-r3-legend",
      character: "market",
      priority: 62,
      once: true,
      when: { runMin: 3 },
      lines: [
        "Nix drops his voice, then ruins the secrecy by grinning too hard.",
        "“Okay. Old story. The Legend. Prisoner who made this whole district chant before Rome scrubbed the name.”",
        "“I’ve got broken blades that match across decades. Same snap. Same stupid bravery. You’re walking that echo.”",
      ],
      choices: [
        {
          text: "Tell me everything you’ve got.",
          reply: ["“Thought you’d never ask.” He spreads the steel like sacred cards."],
          effects: { bond: 1, clue: "first-legend", clue2: "broken-steel", attitude: { grit: 1 }, flag: "legend-seed" },
        },
        {
          text: "Then I’ll finish what they started.",
          reply: ["“Yes. That. Live long enough to finish the chant.”"],
          effects: { bond: 1, clue: "first-legend", clue2: "broken-steel", attitude: { spite: 1 }, flag: "legend-seed" },
        },
        {
          text: "Rome scrubbed a name? That’s evil and kind of impressive.",
          reply: ["“Both. Pull up a crate. You’re in it now.”"],
          effects: { bond: 1, clue: "first-legend", clue2: "broken-steel", attitude: { humor: 1 }, flag: "legend-seed" },
        },
      ],
    },
    {
      id: "market-r3-cell",
      character: "market",
      priority: 50,
      once: true,
      when: { runMin: 3, requireSeen: ["market-r3-legend"] },
      lines: [
        "He slides you a charcoal rubbing: notches in cell stone.",
        "“Deep cut: someone counted days. Stopped mid-week. Every ‘new’ prisoner finds them.”",
        "“I collect this stuff because I love the pit. You’re the first who might finish the count.”",
      ],
      choices: [
        {
          text: "Then I’ll finish it loud.",
          reply: ["“Loud’s my favorite volume.”"],
          effects: { bond: 1, clue: "cell-notches", attitude: { spite: 1 } },
        },
        {
          text: "Thanks for trusting me with it.",
          reply: ["“Thanks for not dying before I showed you.”"],
          effects: { bond: 1, clue: "cell-notches", attitude: { mercy: 1 } },
        },
      ],
    },
    {
      id: "market-ask-legend",
      character: "market",
      priority: 65,
      once: true,
      when: { runMin: 3, requireFlag: "ask-nix-legend" },
      lines: [
        "“Kaeso sent you? Or Bran? Either way — yes. Pull up a crate.”",
        "“The Legend wore borrowed steel and a borrowed name. Rome liked the show so much they scrubbed the ending.”",
        "“I’m not selling fear. I’m selling context. And maybe a charm if you’re buying.”",
      ],
      choices: [
        {
          text: "I’ll write a worse ending for them.",
          reply: ["“That’s my fighter. Please don’t die.”"],
          effects: { bond: 1, attitude: { spite: 1 }, clue: "first-legend", flag: "legend-seed" },
        },
        {
          text: "Borrowed names still cut.",
          reply: ["“And relics still hum. We’re going to have fun.”"],
          effects: { bond: 1, attitude: { grit: 1 }, clue: "first-legend", flag: "legend-seed" },
        },
      ],
    },
    {
      id: "market-post-win",
      character: "market",
      priority: 40,
      once: false,
      when: { afterWin: true, runMin: 2, cooldown: 1 },
      lines: [
        "“That bout! The feint into the cut — chef’s kiss. I took notes.”",
        "Nix beams. “Living customers are my favorite. Come tell me how the footwork felt.”",
      ],
      choices: [
        {
          text: "Later. Save me a seat by the rail.",
          reply: ["“Front row. Fan privileges.”"],
          effects: { bond: 1, attitude: { humor: 1 } },
        },
        {
          text: "The other guy’s style was sloppy.",
          reply: ["“Right? Footwork like wet bread. You punished it clean.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
      ],
    },

    /* ========== TAVERN — Runs 1–2 ========== */
    {
      id: "tavern-r1-cheap",
      character: "tavern",
      priority: 40,
      once: true,
      when: { runMax: 2, bondMax: 1 },
      lines: [
        "Mara pours something that might be wine if you squint through trauma.",
        "“Prisoner rates. Don’t tip with blood. Sticky.”",
        "She wipes the bar like it’s a battlefield.",
      ],
      choices: [
        {
          text: "I’ll tip with a win.",
          reply: ["“I’ll believe it when the cups shake.”"],
          effects: { attitude: { grit: 1 } },
        },
        {
          text: "Rome’s already tipping with our lives.",
          reply: ["“Hnh. Angry’s a good vintage.”"],
          effects: { bond: 1, attitude: { spite: 1 } },
        },
        {
          text: "Sticky’s fine. I’ll live with it.",
          reply: ["“Then sit at the end. Near the mop.”"],
          effects: { attitude: { humor: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "tavern-r1-gossip",
      character: "tavern",
      priority: 30,
      once: true,
      when: { runMax: 2, requireSeen: ["tavern-r1-cheap"] },
      lines: [
        "“Gossip costs a cup. Truth costs two.”",
        "Mara leans in. “Felix is taking bets you’ll die by sunset. Cute.”",
      ],
      choices: [
        {
          text: "Tell him to raise the odds.",
          reply: ["“Oh, he will. He always does.”"],
          effects: { attitude: { spite: 1 }, flag: "bookie-aware" },
        },
        {
          text: "What’s the neighborhood saying?",
          reply: ["“That Rome’s rent is a blade. Soft consensus.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
      ],
    },
    {
      id: "tavern-r2-bleed",
      character: "tavern",
      priority: 35,
      once: true,
      when: { runMin: 2, runMax: 2 },
      lines: [
        "“You again. Or someone wearing your bad decisions.”",
        "Mara slides a cup. “District’s tired of funerals. Try staying.”",
      ],
      choices: [
        {
          text: "I’m practicing.",
          reply: ["“Practice in public. We need the morale.”"],
          effects: { bond: 1, attitude: { humor: 1 } },
        },
        {
          text: "Funerals pay Felix. Not me.",
          reply: ["“Then starve him.”"],
          effects: { attitude: { spite: 1 }, bond: 1 },
        },
      ],
    },

    /* ========== TAVERN — Run 3+ ========== */
    {
      id: "tavern-r3-district",
      character: "tavern",
      priority: 50,
      once: true,
      when: { runMin: 3 },
      lines: [
        "The Crooked Crown is louder when you’re alive.",
        "“They’re starting to say your name without spitting.”",
        "Mara’s smile is thin and real. “Rome hates that. Good.”",
      ],
      choices: [
        {
          text: "Then I’ll give them a chorus.",
          reply: ["“Careful. Choruses draw the high box.”"],
          effects: { bond: 1, attitude: { spite: 1 }, flag: "leader-whisper" },
        },
        {
          text: "I fight for more than spite now.",
          reply: ["“About time. Drink to the district.”"],
          effects: { bond: 1, attitude: { mercy: 1 } },
        },
      ],
    },
    {
      id: "tavern-r3-rome",
      character: "tavern",
      priority: 46,
      once: true,
      when: { runMin: 3, bondMin: 1, requireSeen: ["tavern-r3-district"] },
      lines: [
        "“Rome doesn’t just take fighters. It takes bakers, roofs, kids’ shoes.”",
        "Mara taps the bar. “You’re learning the map. Keep walking it.”",
      ],
      choices: [
        {
          text: "I’ll cut the map open.",
          reply: ["“Do it with witnesses.”"],
          effects: { bond: 1, attitude: { spite: 1 } },
        },
        {
          text: "Show me who needs protecting.",
          reply: ["“Everyone. Start with yourself.”"],
          effects: { bond: 1, attitude: { mercy: 1 } },
        },
      ],
    },
    {
      id: "tavern-post-death",
      character: "tavern",
      priority: 55,
      once: false,
      when: { afterDeath: true, runMin: 2, cooldown: 1 },
      lines: [
        "“You died. The cups still got washed.”",
        "Mara shrugs. “Come back anyway. Dead men don’t settle tabs.”",
      ],
      choices: [
        {
          text: "Put it on my legend.",
          reply: ["“Legends tip worse.”"],
          effects: { attitude: { humor: 1 }, bond: 1 },
        },
        {
          text: "I’m here to settle more than tabs.",
          reply: ["“Then sit. Listen. Swing later.”"],
          effects: { attitude: { grit: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "tavern-leader-murmur",
      character: "tavern",
      priority: 48,
      once: true,
      when: { runMin: 3, requireFlag: "leader-whisper" },
      lines: [
        "Quiet corner. Mara’s voice is almost soft.",
        "“Leader of Rome likes long fights. Long fights mean longer bets.”",
        "“If the high box leans in, you’re not free. You’re inventory with a pulse.”",
      ],
      choices: [
        {
          text: "Inventory with teeth.",
          reply: ["“Keep them sharp.”"],
          effects: { clue: "high-box", attitude: { spite: 1 }, bond: 1 },
        },
        {
          text: "Then I’ll spoil the shelf life.",
          reply: ["“That’s my kind of inventory loss.”"],
          effects: { clue: "high-box", attitude: { humor: 1 }, bond: 1 },
        },
      ],
    },

    /* ========== BOOKIE — Runs 1–2 mock ========== */
    {
      id: "bookie-r1-mock",
      character: "bookie",
      priority: 45,
      once: true,
      when: { runMax: 2, bondMax: 1 },
      lines: [
        "Felix spreads his arms like a carnival.",
        "“Ladies, gents, meat! Odds on this one? Beautiful. Terrible. Terrible for you.”",
        "He taps a slate: YOUR DEATH — GENEROUS RETURNS.",
      ],
      choices: [
        {
          text: "Bet on me living. Watch your face.",
          reply: ["“Hah! Spite pays interest. I like you already. As a loss.”"],
          effects: { attitude: { spite: 1 }, bond: 1 },
        },
        {
          text: "I’ll take a cut of my own funeral.",
          reply: ["“Entrepreneurship! Still dying though.”"],
          effects: { attitude: { humor: 1 } },
        },
        {
          text: "Laugh now. I’ll still be here later.",
          reply: ["“I always do. Business model.”"],
          effects: { attitude: { grit: 1 } },
        },
      ],
    },
    {
      id: "bookie-r1-odds",
      character: "bookie",
      priority: 32,
      once: true,
      when: { runMax: 2, requireSeen: ["bookie-r1-mock"] },
      lines: [
        "“Crowd loves an underdog until the underdog costs them coin.”",
        "Felix winks. “Don’t get popular. Popular breaks the books.”",
      ],
      choices: [
        {
          text: "I’m here to break more than books.",
          reply: ["“Music to my ledger.”"],
          effects: { attitude: { spite: 1 }, bond: 1 },
        },
        {
          text: "Popular sounds fun.",
          reply: ["“Fun for you. Expensive for me. Do it anyway — I’ll adapt.”"],
          effects: { attitude: { humor: 1 }, flag: "bookie-flex" },
        },
      ],
    },
    {
      id: "bookie-r2-still",
      character: "bookie",
      priority: 38,
      once: true,
      when: { runMin: 2, runMax: 2 },
      lines: [
        "“You’re still vertical. Rude.”",
        "Felix scratches out a line. “Had to adjust. Clients complain when meat walks.”",
      ],
      choices: [
        {
          text: "Get used to rude.",
          reply: ["“I’m starting a file. Thick already.”"],
          effects: { bond: 1, attitude: { spite: 1 } },
        },
        {
          text: "Your clients can cry into their denarii.",
          reply: ["“They do. Beautifully.”"],
          effects: { attitude: { humor: 1 }, bond: 1 },
        },
      ],
    },

    /* ========== BOOKIE — Run 3+ Fan Club ========== */
    {
      id: "bookie-r3-fanclub",
      character: "bookie",
      priority: 60,
      once: true,
      when: { runMin: 3 },
      lines: [
        "Felix corners you with chalk on his fingers and glitter he won’t explain.",
        "“Congratulations. You’re no longer a funeral. You’re a brand.”",
        "“Underground Fan Club. Alley whispers. I take a cut. You take a life.”",
      ],
      choices: [
        {
          text: "Build it. Make them chant.",
          reply: ["“Already printing slogans. Don’t die mid-campaign.”"],
          effects: { bond: 1, fan: 1, attitude: { spite: 1 }, flag: "fanclub-born" },
        },
        {
          text: "Keep it quiet. I fight, not parade.",
          reply: ["“Quiet fame still pays. Fine. Whispers it is.”"],
          effects: { bond: 1, fan: 1, attitude: { grit: 1 }, flag: "fanclub-born" },
        },
        {
          text: "Your cut better stay honest.",
          reply: ["“…Define honest.” He smiles too wide."],
          effects: { fan: 1, flag: "fanclub-born", flag2: "bookie-suspect", attitude: { grit: 1 } },
        },
      ],
    },
    {
      id: "bookie-r3-hype",
      character: "bookie",
      priority: 50,
      once: true,
      when: { runMin: 3, requireFlag: "fanclub-born", hypePeakMin: 40 },
      lines: [
        "“Hype’s a currency. You’re printing it with bruises.”",
        "Felix flips a token painted hot pink. “Fan Club Tier: Alley Whispers. Next stop, backroom.”",
      ],
      choices: [
        {
          text: "Push the tier. I’ll feed the noise.",
          reply: ["“That’s my fighter. My percentage. Mostly mine.”"],
          effects: { fan: 1, bond: 1, attitude: { spite: 1 } },
        },
        {
          text: "Don’t sell me to the high box.",
          reply: ["“Wouldn’t dream— unless the dream pays.” Soft laugh. Wrong laugh."],
          effects: { flag: "bookie-suspect", attitude: { grit: 1 }, clue: "old-odds" },
        },
      ],
    },
    {
      id: "bookie-old-sheet",
      character: "bookie",
      priority: 47,
      once: true,
      when: { runMin: 3, requireFlag: "fanclub-born" },
      lines: [
        "He shows a yellowed slate. One name blacked out. Impossible odds.",
        "“Granddad’s joke. Or warning. Or business plan.”",
        "“Pit money outlives loyalty. Remember that if you get soft.”",
      ],
      choices: [
        {
          text: "Are you loyal to me or the pit?",
          reply: ["“Yes.” He bows like a punchline."],
          effects: { clue: "old-odds", flag: "bookie-suspect", attitude: { grit: 1 } },
        },
        {
          text: "I’ll take the warning.",
          reply: ["“Smart. Soft gets taxed.”"],
          effects: { clue: "old-odds", bond: 1 },
        },
      ],
    },
    {
      id: "bookie-post-death",
      character: "bookie",
      priority: 55,
      once: false,
      when: { afterDeath: true, runMin: 2, cooldown: 1 },
      lines: [
        "“You died. Payouts were lovely. Come back — rematches print money.”",
        "Felix claps your shoulder. Too friendly. “Fan Club forgives. Odds don’t.”",
      ],
      choices: [
        {
          text: "I’ll bankrupt your funeral line.",
          reply: ["“Please. I need the drama.”"],
          effects: { bond: 1, attitude: { spite: 1 } },
        },
        {
          text: "Keep the club warm.",
          reply: ["“Warm and paying.”"],
          effects: { fan: 0, attitude: { humor: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "bookie-post-win-hype",
      character: "bookie",
      priority: 44,
      once: false,
      when: { afterWin: true, runMin: 3, requireFlag: "fanclub-born", cooldown: 1 },
      lines: [
        "“They chanted. Badly. But they chanted.”",
        "Felix scribbles. “Backroom whispers upgrading. Don’t get humble.”",
      ],
      choices: [
        {
          text: "Humble’s for corpses.",
          reply: ["“And losers. You’re neither today.”"],
          effects: { bond: 1, attitude: { spite: 1 } },
        },
        {
          text: "Channel it into the district.",
          reply: ["“…Adorable. Also marketable.”"],
          effects: { bond: 1, attitude: { mercy: 1 } },
        },
      ],
    },
    {
      id: "bookie-leader-seed",
      character: "bookie",
      priority: 49,
      once: true,
      when: { runMin: 3, fanMin: 1, requireFlag: "leader-whisper" },
      lines: [
        "Felix’s smile thins when you mention the high box.",
        "“Leader watches the odds board, not the fighters.”",
        "“Stay profitable. Stay breathing. In that order, if you ask the box.”",
      ],
      choices: [
        {
          text: "I ask the district first.",
          reply: ["“Cute politics. Keep swinging.”"],
          effects: { attitude: { mercy: 1 }, clue: "high-box", flag: "bookie-suspect" },
        },
        {
          text: "I’ll be profitable and dangerous.",
          reply: ["“That’s the product.” He means it. That’s the problem."],
          effects: { attitude: { spite: 1 }, clue: "high-box" },
        },
      ],
    },

    /* ========== Cross-cast small extras to hit 45+ ========== */
    {
      id: "smith-bond2",
      character: "smith",
      priority: 25,
      once: true,
      when: { bondMin: 2, runMin: 2 },
      lines: [
        "Kaeso leaves a whetstone out. Not an accident.",
        "“Don’t thank me. Thank the edge.”",
      ],
      choices: [
        {
          text: "Thanks anyway.",
          reply: ["“…Fine.”"],
          effects: { bond: 1, attitude: { mercy: 1 } },
        },
        {
          text: "Edge thanks you with work.",
          reply: ["He nods. Goes back to the billet."],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
      ],
    },
    {
      id: "heal-bond2",
      character: "healer",
      priority: 25,
      once: true,
      when: { bondMin: 2, runMin: 2 },
      lines: [
        "Livia sets aside clean bandages. Your name’s on the strip. First time she’s bothered.",
        "“Don’t make me erase it. I finally spelled it right.”",
      ],
      choices: [
        {
          text: "Ink it deeper.",
          reply: ["“Deal. Come back upright.”"],
          effects: { bond: 1 },
        },
        {
          text: "I’ll try not to make you erase it.",
          reply: ["“Good plan. Bad poetry. Keep both.”"],
          effects: { bond: 1, attitude: { humor: 1 } },
        },
      ],
    },
    {
      id: "yard-bond2",
      character: "yard",
      priority: 25,
      once: true,
      when: { bondMin: 2, runMin: 2 },
      lines: [
        "Bran checks the sundial, then you, then the sundial again.",
        "“You’re the only interesting item on my schedule. Still slow on the left, though.”",
      ],
      choices: [
        {
          text: "Then drill the left before you clock out.",
          reply: ["“Fine. One set. Then I’m leaning again.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
        {
          text: "I’ll take ‘interesting.’",
          reply: ["“Don’t let it go to your head. Goes to payroll never.”"],
          effects: { bond: 1, attitude: { humor: 1 } },
        },
      ],
    },
    {
      id: "market-bond2",
      character: "market",
      priority: 25,
      once: true,
      when: { bondMin: 2, runMin: 2 },
      lines: [
        "Nix undercharges by three denarii on purpose, no math act this time.",
        "“Friend rate. Love of the game tax rebate. Don’t tell Felix — he’ll invent odds.”",
      ],
      choices: [
        {
          text: "You’re the best stall on this street.",
          reply: ["“I know. Still nice to hear.”"],
          effects: { bond: 1, attitude: { mercy: 1 } },
        },
        {
          text: "I’ll pay you back with a better bout.",
          reply: ["“That’s the only currency I collect.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
      ],
    },
    {
      id: "tavern-bond2",
      character: "tavern",
      priority: 25,
      once: true,
      when: { bondMin: 2, runMin: 2 },
      lines: [
        "Mara pours the good amphora. Still terrible. Less terrible.",
        "“On the house. Don’t make it a habit unless you live.”",
      ],
      choices: [
        {
          text: "I’ll live out of spite.",
          reply: ["“Spite’s house wine. Cheers.”"],
          effects: { bond: 1, attitude: { spite: 1 } },
        },
        {
          text: "I’ll live for the district.",
          reply: ["“Even better vintage.”"],
          effects: { bond: 1, attitude: { mercy: 1 } },
        },
      ],
    },
    {
      id: "bookie-bond2",
      character: "bookie",
      priority: 25,
      once: true,
      when: { bondMin: 2, runMin: 3, requireFlag: "fanclub-born" },
      lines: [
        "“Between us — and the odds board — you’re good for the street.”",
        "Felix’s eyes flick to the imaginary high box. “Don’t tell Rome I said street.”",
      ],
      choices: [
        {
          text: "Street first. Always.",
          reply: ["“Dangerous branding. I love it.”"],
          effects: { bond: 1, attitude: { mercy: 1 } },
        },
        {
          text: "You love money first.",
          reply: ["“…And yet here we are.” Too smooth."],
          effects: { flag: "bookie-suspect", attitude: { grit: 1 } },
        },
      ],
    },

    /* ========== ACT II — Mission beats ========== */
    {
      id: "smith-mission-open",
      character: "smith",
      priority: 70,
      once: true,
      when: { runMin: 3 },
      lines: [
        "Kaeso sets three empty pegs on the wall. Dust outlines where steel used to hang.",
        "“My boy’s kit. Rome auctioned it to the rivals as trophies — Notched Guard, Scarred Pauldron, Maker’s Clasp.”",
        "“You bring those pieces home, maybe I remember how to forge for the living.”",
      ],
      choices: [
        {
          text: "I’ll take them back.",
          reply: ["He nods once. “Don’t die wearing someone else’s scrap.”"],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "mission-smith" },
        },
        {
          text: "Rome doesn’t get to keep family steel.",
          reply: ["“…Hnh.” That’s almost soft."],
          effects: { bond: 1, attitude: { spite: 1 }, flag: "mission-smith" },
        },
      ],
    },
    {
      id: "smith-return-guard",
      character: "smith",
      priority: 80,
      once: true,
      when: { runMin: 3, requireFlag: "hold-notched-guard", forbidFlag: "gave-notched-guard" },
      lines: [
        "You set the Notched Guard on the anvil. Kaeso’s hands shake once, then still.",
        "“That’s his. I cut those notches so he’d know the edge in the dark.”",
        "He clears a square of dust off a smaller workbench. “One piece home.”",
      ],
      choices: [
        {
          text: "Two more.",
          reply: ["“Two more.” He sharpens your blade without naming the price."],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "gave-notched-guard", missionReturn: "notched-guard" },
        },
      ],
    },
    {
      id: "smith-return-pauldron",
      character: "smith",
      priority: 80,
      once: true,
      when: { runMin: 3, requireFlag: "hold-scarred-pauldron", forbidFlag: "gave-scarred-pauldron" },
      lines: [
        "The Scarred Pauldron hits the bench with a familiar ring.",
        "“He wore that the last morning he left. Said he’d be back for supper.”",
        "Kaeso’s wall cracks. “I used to make plow blades. Hammers for roofs. Normal tools.”",
      ],
      choices: [
        {
          text: "We’ll get there.",
          reply: ["“Don’t promise. Bring the clasp.” Free edge on your steel anyway."],
          effects: { bond: 1, attitude: { mercy: 1 }, flag: "gave-scarred-pauldron", missionReturn: "scarred-pauldron" },
        },
      ],
    },
    {
      id: "smith-return-clasp",
      character: "smith",
      priority: 85,
      once: true,
      when: { runMin: 3, requireFlag: "hold-makers-clasp", forbidFlag: "gave-makers-clasp" },
      lines: [
        "Maker’s Clasp. His mark, small as a thumbprint.",
        "Kaeso closes his fist around it and laughs once — raw, alive.",
        "“Three. That’s his kit. Thank you.” He looks at the cleared workbench. “When the pit ends… maybe hammers for houses again.”",
      ],
      choices: [
        {
          text: "Keep the bench ready.",
          reply: ["“You keep breathing. I’ll keep the fire.” Your edge sings sharper."],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "gave-makers-clasp", missionReturn: "makers-clasp", flag2: "kaeso-hope" },
        },
      ],
    },
    {
      id: "heal-mission-open",
      character: "healer",
      priority: 70,
      once: true,
      when: { runMin: 3 },
      lines: [
        "Livia slides the debt tablet aside and rubs her eyes.",
        "“Clinic’s one bad week from Rome locking the door. Coin or supplies help. Spared rivals too — I patch them on your tab.”",
        "“Keep people walking. That’s the whole job.”",
      ],
      choices: [
        {
          text: "I’ll keep the clinic open.",
          reply: ["“Then we’re partners. Bad coffee included.”"],
          effects: { bond: 1, attitude: { mercy: 1 }, flag: "mission-healer" },
        },
        {
          text: "Mercy’s cheaper than funerals.",
          reply: ["“Finally, someone gets the math.”"],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "mission-healer" },
        },
      ],
    },
    {
      id: "heal-spare-story",
      character: "healer",
      priority: 60,
      once: false,
      when: { runMin: 3, requireFlag: "mission-healer", afterWin: true, cooldown: 1, requireMission: { healerSparedMin: 1 } },
      lines: [
        "“That fighter you spared? Sat right there. Hands wouldn’t stop shaking.”",
        "Livia rolls her shoulders. “Told me about a kid who thinks they’re a baker, not a corpse. I billed you. Worth it.”",
      ],
      choices: [
        {
          text: "Bill me again.",
          reply: ["“Careful. I might start liking this arrangement.”"],
          effects: { bond: 1, attitude: { mercy: 1 } },
        },
        {
          text: "Glad they’re still a person.",
          reply: ["“That’s the whole point of the roof.”"],
          effects: { bond: 1, attitude: { grit: 1 } },
        },
      ],
    },
    {
      id: "heal-clinic-thanks",
      character: "healer",
      priority: 65,
      once: true,
      when: { runMin: 3, requireFlag: "mission-healer", requireMission: { healerDonatedMin: 40 } },
      lines: [
        "“Your coin bought clean linen and one less collection visit.”",
        "Livia almost smiles. “Rest hits harder now — I’m not stretching one salve across six bodies. Could be doing worse.”",
      ],
      choices: [
        {
          text: "Keep the door open.",
          reply: ["“Working on it. You’re helping.”"],
          effects: { bond: 1, attitude: { mercy: 1 }, flag: "clinic-boost" },
        },
      ],
    },
    {
      id: "yard-mission-open",
      character: "yard",
      priority: 70,
      once: true,
      when: { runMin: 3 },
      lines: [
        "Bran checks the sundial, then the gate, then you.",
        "“Pipe dream: two days off. Wife, kids, coast. First real break. Need a little coin and the captain in a good mood.”",
        "“You help with that, I’ll actually leave this spear alone. Don’t make it weird.”",
      ],
      choices: [
        {
          text: "Coast sounds good. I’ll help.",
          reply: ["“Look at that. Patron of boredom.”"],
          effects: { bond: 1, attitude: { humor: 1 }, flag: "mission-yard" },
        },
        {
          text: "Win clean, fund the leave. Deal.",
          reply: ["“Deal. Try not to die before payroll.”"],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "mission-yard" },
        },
      ],
    },
    {
      id: "yard-leave-ready",
      character: "yard",
      priority: 75,
      once: true,
      when: { runMin: 3, requireFlag: "mission-yard", requireMission: { yardReady: true }, forbidFlag: "bran-away" },
      lines: [
        "Bran stares at the signed leave slate like it’s a myth.",
        "“Captain said yes. Coast. Two days. Kids have never seen the water.”",
        "“I’ll be gone a bout or two. Try not to die while I’m out. That’s an order from a very bored man.”",
      ],
      choices: [
        {
          text: "Go. I’ve got the yard.",
          reply: ["He salutes with two fingers. “Don’t burn it down.”"],
          effects: { bond: 1, attitude: { mercy: 1 }, flag: "bran-away", missionYardLeave: true },
        },
      ],
    },
    {
      id: "yard-coast-return",
      character: "yard",
      priority: 78,
      once: true,
      when: { runMin: 3, requireFlag: "bran-returned" },
      lines: [
        "Bran is sunburned, grinning, and slightly peeling.",
        "“Coast was loud. Kids screamed at waves like they were unpaid overtime. Best two days of my life.”",
        "He presses a cheap seashell into your palm. “Keepsake. Don’t lose it in a blood puddle.”",
      ],
      choices: [
        {
          text: "Glad you went.",
          reply: ["“Me too. Sundial’s still evil. I’m still bored. Happier bored.”"],
          effects: { bond: 1, attitude: { humor: 1 }, flag: "bran-keepsake" },
        },
        {
          text: "Shell’s going on my kit.",
          reply: ["“Fashion. Dangerous.”"],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "bran-keepsake" },
        },
      ],
    },
    {
      id: "market-mission-open",
      character: "market",
      priority: 72,
      once: true,
      when: { runMin: 3, requireSeen: ["market-r3-legend"] },
      lines: [
        "Nix leans in, eyes bright in a way that almost worries you.",
        "“Legend hunt. Real relics: Charcoal Cell Rubbing, Scrubbed Fight-Bill, Broken Iron Cuff.”",
        "“Bring them back. We’ll stitch the story. And yes — the blood makes it better. Don’t look at me like that.”",
      ],
      choices: [
        {
          text: "I’ll find them.",
          reply: ["“Front row when they land.”"],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "mission-market", clue: "first-legend" },
        },
        {
          text: "Your smile got weirder.",
          reply: ["“Spectacle’s the point. I’m honest about it.”"],
          effects: { bond: 1, attitude: { humor: 1 }, flag: "mission-market", clue: "first-legend" },
        },
      ],
    },
    {
      id: "market-return-rubbing",
      character: "market",
      priority: 80,
      once: true,
      when: { runMin: 3, requireFlag: "hold-charcoal-rubbing", forbidFlag: "gave-charcoal-rubbing" },
      lines: [
        "Nix spreads the charcoal rubbing like a holy card.",
        "“Cell notches. Mid-week stop. Same hand every decade.”",
        "He almost whispers. “The stands are going to lose their minds when this lands.”",
      ],
      choices: [
        {
          text: "Keep it. What’s next?",
          reply: ["“Fight-bill. Rome scrubbed a name. We un-scrub.”"],
          effects: { bond: 1, clue: "cell-notches", flag: "gave-charcoal-rubbing", missionReturn: "charcoal-rubbing" },
        },
      ],
    },
    {
      id: "market-return-bill",
      character: "market",
      priority: 80,
      once: true,
      when: { runMin: 3, requireFlag: "hold-scrubbed-bill", forbidFlag: "gave-scrubbed-bill" },
      lines: [
        "Scrubbed Fight-Bill. One name blacked out hard enough to tear the slate.",
        "“Rome hates a story it didn’t invent.” Nix’s grin is too sharp. “We’re inventing it back.”",
      ],
      choices: [
        {
          text: "Keep going.",
          reply: ["“Cuff next. The torn-shackle kind.”"],
          effects: { bond: 1, attitude: { spite: 1 }, flag: "gave-scrubbed-bill", missionReturn: "scrubbed-bill" },
        },
      ],
    },
    {
      id: "market-return-cuff",
      character: "market",
      priority: 85,
      once: true,
      when: { runMin: 3, requireFlag: "hold-broken-cuff", forbidFlag: "gave-broken-cuff" },
      lines: [
        "Broken Iron Cuff. Jagged rip through the brand line.",
        "“They tore it off before the Crown fight. Same night they invented the salute you do with Q.”",
        "Nix’s voice goes soft and hungry. “Crowd still answers that ghost.”",
      ],
      choices: [
        {
          text: "Then the salute’s a scar.",
          reply: ["“Best kind.” He locks the cuff in a case like treasure."],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "gave-broken-cuff", missionReturn: "broken-cuff", clue: "first-legend", flag2: "salute-myth" },
        },
      ],
    },
    {
      id: "tavern-mission-open",
      character: "tavern",
      priority: 70,
      once: true,
      when: { runMin: 3 },
      lines: [
        "Mara taps the bar. “Contracts. VIP bait plus combat stunts.”",
        "“Bring Senate bottles from Harbor and Marble wins. Pull salutes, fast finishes, fancy weapons, bloody comebacks.”",
        "“Drunk Romans talk. I listen. You leave smarter.”",
      ],
      choices: [
        {
          text: "Put me on the slate.",
          reply: ["“Already did. Don’t disappoint the pour.”"],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "mission-tavern" },
        },
        {
          text: "Felix still schmoozing upstairs?",
          reply: ["“Always. We’ll catch him in a glass soon.”"],
          effects: { bond: 1, attitude: { spite: 1 }, flag: "mission-tavern", flag2: "bookie-suspect" },
        },
      ],
    },
    {
      id: "tavern-intel-1",
      character: "tavern",
      priority: 68,
      once: true,
      when: { runMin: 3, requireFlag: "mission-tavern", requireMission: { tavernIntelMin: 1 } },
      lines: [
        "“Senator’s aide drank your salute stunt and spilled: next booked rival’s weak on the left flank.”",
        "Mara refills nothing. “Also — Felix is buying drinks for people above his pay grade.”",
      ],
      choices: [
        {
          text: "Keep the intel coming.",
          reply: ["“Keep the stunts coming.”"],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "mara-intel-1" },
        },
      ],
    },
    {
      id: "tavern-intel-2",
      character: "tavern",
      priority: 69,
      once: true,
      when: { runMin: 3, requireFlag: "mission-tavern", requireMission: { tavernIntelMin: 2 } },
      lines: [
        "Quiet corner. Mara’s voice drops.",
        "“High Box is watching longer bouts. The Chair. The Crown. The Pale Man — pick a nickname, they all mean the same silence.”",
        "“Felix laughed too loud when someone said ‘mercy deal.’ Watch him.”",
      ],
      choices: [
        {
          text: "I’m watching.",
          reply: ["“Good. Drink’s on the district.”"],
          effects: { bond: 1, clue: "high-box", flag: "mara-intel-2", flag2: "leader-whisper" },
        },
      ],
    },
    {
      id: "bookie-wealth-boots",
      character: "bookie",
      priority: 58,
      once: true,
      when: { runMin: 3, requireFlag: "fanclub-born", fanMin: 1 },
      lines: [
        "Felix taps new boots that still squeak with money.",
        "“Alley Whispers tier. Fan Club grows, my wardrobe improves. Purely scientific.”",
      ],
      choices: [
        {
          text: "Keep the club loud.",
          reply: ["“Loud and lucrative.”"],
          effects: { bond: 1, attitude: { spite: 1 }, flag: "felix-boots" },
        },
      ],
    },
    {
      id: "bookie-wealth-rings",
      character: "bookie",
      priority: 59,
      once: true,
      when: { runMin: 3, fanMin: 2, requireFlag: "fanclub-born" },
      lines: [
        "Gold rings. Silk coat. A slate-boy trailing him with chalk.",
        "“Tavern Backroom now. I’m drinking with higher-ups who pretend they don’t need a bookie.”",
        "Felix grins. “They need me. You need the odds. Everybody wins until they don’t.”",
      ],
      choices: [
        {
          text: "Don’t sell me upstairs.",
          reply: ["“Wouldn’t dream — unless the dream pays.”"],
          effects: { flag: "bookie-suspect", attitude: { grit: 1 }, flag2: "felix-silk" },
        },
        {
          text: "Flashy looks good on a hustler.",
          reply: ["“Flattery accepted as tip.”"],
          effects: { bond: 1, attitude: { humor: 1 }, flag: "felix-silk" },
        },
      ],
    },
    {
      id: "leader-decree-murmur",
      character: "tavern",
      priority: 90,
      once: true,
      when: { runMin: 3, requireFlag: "leader-decree" },
      lines: [
        "Mara nods at the gate. “You saw the sealed decree.”",
        "“High Box stood up. No clap. Just that gilded left glove on the rail.”",
        "“Stakes are up. The Crown noticed you.”",
      ],
      choices: [
        {
          text: "Let them watch.",
          reply: ["“They already are.”"],
          effects: { clue: "high-box", attitude: { spite: 1 }, bond: 1 },
        },
      ],
    },

    /* ========== CONNECTED RUNS — Street Echoes (Run 2+ after a death) ========== */
    {
      id: "echo-smith-prev",
      character: "smith",
      priority: 88,
      once: false,
      when: { afterEcho: true, requireFallen: true, runMin: 2, cooldown: 1 },
      lines: [
        "Kaeso’s hammer slows. He doesn’t look at your face — at your hands.",
        "“You hold the blade like {prevName}. Same ugly thumb on the wrap.”",
        "“{prevName} went to {prevCause}. Don’t copy the ending.”",
      ],
      choices: [
        {
          text: "I’ll finish what they couldn’t.",
          tone: "defiant",
          reply: ["“Spite’s a tool. Don’t cut yourself with it.”"],
          effects: { attitude: { spite: 1 }, reputation: { defiant: 1 }, bond: 1 },
        },
        {
          text: "Different hands. Same scrap steel.",
          tone: "pragmatic",
          reply: ["He nods. “Then keep them attached.”"],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Did you like them?",
          tone: "kind",
          reply: ["A long pause. “I liked that they came back for sharpening. Once.”"],
          effects: { attitude: { mercy: 1 }, reputation: { kind: 1 }, bond: 1, callback: "asked-kaeso-prev" },
        },
        {
          text: "Their tab’s cleared. Mine’s open.",
          tone: "greedy",
          reply: ["“Denarii don’t patch a grip. Edge does.”"],
          effects: { reputation: { greedy: 1 }, attitude: { humor: 1 } },
        },
      ],
    },
    {
      id: "echo-healer-prev",
      character: "healer",
      priority: 88,
      once: false,
      when: { afterEcho: true, requireFallen: true, runMin: 2, cooldown: 1 },
      lines: [
        "Livia tilts your chin, then freezes.",
        "“Same stubborn jaw as {prevName}. I closed that cut once. Then {prevCause} opened everything.”",
        "“Sit. I’m not doing the paperwork twice in one week if I can help it.”",
      ],
      choices: [
        {
          text: "I’m not them.",
          tone: "defiant",
          reply: ["“Good. Prove it by bleeding less creatively.”"],
          effects: { attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Patch me. I’ll walk it off.",
          tone: "pragmatic",
          reply: ["“Walking’s the goal. Drama’s optional.”"],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "How bad was {prevName}’s last night?",
          tone: "kind",
          reply: ["She softens. “Bad enough. You don’t need the inventory.”"],
          effects: { attitude: { mercy: 1 }, reputation: { kind: 1 }, bond: 1, callback: "asked-livia-prev" },
        },
        {
          text: "Any discount for the last fighter’s tab?",
          tone: "greedy",
          reply: ["“Cute. Rome still taxes the thread.”"],
          effects: { attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "echo-yard-prev",
      character: "yard",
      priority: 88,
      once: false,
      when: { afterEcho: true, requireFallen: true, runMin: 2, cooldown: 1 },
      lines: [
        "Bran launches into the same bored speech — chin down, feet apart, don’t die cute.",
        "Halfway through he stops. Squints.",
        "“…Wait. {prevName} asked me that exact same thing. Right before {prevCause}.”",
        "He sighs at the sundial. “If this is a bit, it’s overworked. Elbows in.”",
      ],
      choices: [
        {
          text: "I’ll break the loop for your shift.",
          tone: "defiant",
          reply: ["“Please. Overtime’s a war crime.”"],
          effects: { attitude: { humor: 1 }, reputation: { defiant: 1 }, bond: 1 },
        },
        {
          text: "Elbows in. Got it. Again.",
          tone: "pragmatic",
          reply: ["“Look at that. Institutional memory.”"],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "How are the kids?",
          tone: "kind",
          reply: ["He blinks. “Loud. Expensive. Worth the sundial torture. Thanks for asking.”"],
          effects: { attitude: { mercy: 1 }, reputation: { kind: 1 }, bond: 1, callback: "asked-bran-kids" },
        },
        {
          text: "Bet you I last longer than {prevName}.",
          tone: "greedy",
          reply: ["“I don’t bet on meat. Felix does. I’m union-adjacent.”"],
          effects: { attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "echo-market-prev",
      character: "market",
      priority: 88,
      once: false,
      when: { afterEcho: true, requireFallen: true, runMin: 2, cooldown: 1 },
      lines: [
        "Nix’s grin flickers — fight-nerd grief, half a second.",
        "“Crowd still tries to chant {prevName} sometimes. Rome hates unfinished choruses.”",
        "“{prevCause} cut them short. You’re still here. Q when it counts.”",
      ],
      choices: [
        {
          text: "I’ll make them chant louder.",
          tone: "defiant",
          reply: ["“That’s the spirit. Don’t die before the second match.”"],
          effects: { attitude: { spite: 1 }, reputation: { defiant: 1 }, bond: 1 },
        },
        {
          text: "Salute timing. Block flare. Same lessons.",
          tone: "pragmatic",
          reply: ["“Tips never change. Fighters do.”"],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 }, flag: "nix-taught-salute" },
        },
        {
          text: "Tell me their best move.",
          tone: "kind",
          reply: ["He lights up. “Feint low, cut high — messy, brave. I miss watching it.”"],
          effects: { attitude: { mercy: 1 }, reputation: { kind: 1 }, bond: 1, callback: "nix-lore-prev" },
        },
        {
          text: "Any {prevName} merch left?",
          tone: "greedy",
          reply: ["“Tasteful. I like you. Also: no. Rome scrubbed the stalls.”"],
          effects: { attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "echo-tavern-prev",
      character: "tavern",
      priority: 88,
      once: false,
      when: { afterEcho: true, requireFallen: true, runMin: 2, cooldown: 1 },
      lines: [
        "Mara polishes a cup that doesn’t need it.",
        "“Street whispers say {prevName} went down to {prevCause}. Whispers are rarely kind. Sometimes accurate.”",
        "“You’re wearing the same rumor. Pour’s the same price.”",
      ],
      choices: [
        {
          text: "I’ll give them a better rumor.",
          tone: "defiant",
          reply: ["“Make it loud. Drunk Romans tip better for drama.”"],
          effects: { attitude: { spite: 1 }, reputation: { defiant: 1 }, bond: 1 },
        },
        {
          text: "What are the elites saying?",
          tone: "pragmatic",
          reply: ["“That the pit’s recycling faces. I didn’t correct them.”"],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "traded-mara-rumor" },
        },
        {
          text: "Raise one for {prevName}.",
          tone: "kind",
          reply: ["She pours two fingers. “On the house. Don’t make me do a third.”"],
          effects: { attitude: { mercy: 1 }, reputation: { kind: 1 }, bond: 1 },
        },
        {
          text: "Rumors move odds. What’s my line?",
          tone: "greedy",
          reply: ["“Ask Felix. I sell truth with a cork. He sells fiction with chalk.”"],
          effects: { attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "echo-bookie-prev",
      character: "bookie",
      priority: 88,
      once: false,
      when: { afterEcho: true, requireFallen: true, runMin: 2, cooldown: 1 },
      lines: [
        "Felix flourishes a slate like a welcome mat made of debt.",
        "“{prevName} left a tab. Emotionally. Also slightly financially. {prevCause} is a terrible payment plan.”",
        "“You’re the refinance. Smile for the Fan Club.”",
      ],
      choices: [
        {
          text: "I’m not settling their debts.",
          tone: "defiant",
          reply: ["“Nobody asked you to. I’m asking you to win prettier.”"],
          effects: { attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "What’s the smart ticket tonight?",
          tone: "pragmatic",
          reply: ["“Back yourself when the card’s soft. Dive only when I say. I’m money-motivated, not suicidal.”"],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "Did the street miss them?",
          tone: "kind",
          reply: ["“Miss is expensive. Nostalgia’s free. I sell the first one.”"],
          effects: { attitude: { humor: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Wipe the tab. Open mine bigger.",
          tone: "greedy",
          reply: ["He laughs too loud. “That’s my kind of reincarnation.”"],
          effects: { attitude: { humor: 1 }, reputation: { greedy: 1 }, bond: 1, callback: "teased-felix" },
        },
      ],
    },

    /* ========== REACTIVE TOWN — contextual barks ========== */
    {
      id: "react-felix-bet-win",
      character: "bookie",
      priority: 92,
      once: false,
      when: { lastBet: "won", runMin: 1 },
      lines: [
        "Felix counts with his fingers like it’s theater.",
        "“You hit. I love when a ticket cooperates. Don’t get pious — get louder.”",
      ],
      choices: [
        {
          text: "Again. Same window.",
          tone: "greedy",
          reply: ["“That’s the spirit. House still has a max. I’m not funding your villa.”"],
          effects: { reputation: { greedy: 1 }, attitude: { humor: 1 }, clearBet: true },
        },
        {
          text: "Luck’s a tool. I know how to use it.",
          tone: "defiant",
          reply: ["“Write that on a banner. Fan Club eats slogans.”"],
          effects: { reputation: { defiant: 1 }, fan: 0, clearBet: true },
        },
        {
          text: "Keep the odds honest.",
          tone: "pragmatic",
          reply: ["“Honest is a brand. I sell adjacent.”"],
          effects: { reputation: { pragmatic: 1 }, clearBet: true },
        },
      ],
    },
    {
      id: "react-felix-underdog",
      character: "bookie",
      priority: 93,
      once: false,
      when: { lastBet: "won-underdog", runMin: 1 },
      lines: [
        "“Underdog cash-in.” Felix looks personally offended and delighted.",
        "“The Pit Board felt that. So did my coat fund. Beautiful violence.”",
      ],
      choices: [
        {
          text: "Pay up and praise me.",
          tone: "greedy",
          reply: ["“Praise is free. Payout already moved. Don’t spend it on dignity.”"],
          effects: { reputation: { greedy: 1 }, bond: 1, clearBet: true },
        },
        {
          text: "I read the card better than you.",
          tone: "defiant",
          reply: ["“Dangerous sentence. Attractive sentence.”"],
          effects: { reputation: { defiant: 1 }, clearBet: true },
        },
        {
          text: "What’s the next soft line?",
          tone: "pragmatic",
          reply: ["He taps the slate. “Ask after you survive the next bell.”"],
          effects: { reputation: { pragmatic: 1 }, clearBet: true },
        },
      ],
    },
    {
      id: "react-felix-bust",
      character: "bookie",
      priority: 92,
      once: false,
      when: { lastBet: "busted", runMin: 1 },
      lines: [
        "Felix doesn’t hide the smile.",
        "“Busted. Tragic. Educational. The house thanks you for your service.”",
      ],
      choices: [
        {
          text: "I’ll take it back next bout.",
          tone: "defiant",
          reply: ["“That’s what they all say. Some even do.”"],
          effects: { reputation: { defiant: 1 }, clearBet: true },
        },
        {
          text: "Smaller tickets. Smarter spots.",
          tone: "pragmatic",
          reply: ["“Growth. I hate growth. It’s bad for my jewelry.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1, clearBet: true },
        },
        {
          text: "You enjoyed that.",
          tone: "kind",
          reply: ["“Professionally. Personally I’m weeping into silk.”"],
          effects: { reputation: { kind: 1 }, attitude: { humor: 1 }, clearBet: true },
        },
      ],
    },
    {
      id: "react-felix-dive",
      character: "bookie",
      priority: 94,
      once: false,
      when: { lastBet: "dive", runMin: 1 },
      lines: [
        "“Dive paid.” Felix straightens a ring that didn’t need straightening.",
        "“Fall pretty, cash ugly. Bigger lie’s coming later — this was practice.”",
      ],
      choices: [
        {
          text: "Don’t get used to my knees.",
          tone: "defiant",
          reply: ["“Knees are inventory. I’ll rent them again when the purse is rude.”"],
          effects: { reputation: { defiant: 1 }, clearBet: true },
        },
        {
          text: "Cooldown noted. Show me the books.",
          tone: "pragmatic",
          reply: ["“Cooldown’s sacred. Books are prettier.”"],
          effects: { reputation: { pragmatic: 1 }, clearBet: true },
        },
        {
          text: "Split the guilt with wine.",
          tone: "greedy",
          reply: ["“Guilt’s on you. Wine’s on Mara. I’m liquid either way.”"],
          effects: { reputation: { greedy: 1 }, clearBet: true },
        },
      ],
    },
    {
      id: "react-livia-narrow",
      character: "healer",
      priority: 91,
      once: false,
      when: { lastBout: "narrow", runMin: 1 },
      lines: [
        "Livia sees the limp before you speak.",
        "“Under thirty percent and still swaggering. Sit. Roman debt can wait; your ribs can’t.”",
      ],
      choices: [
        {
          text: "It looked worse from the sand.",
          tone: "defiant",
          reply: ["“It was worse. I have the stain.”"],
          effects: { reputation: { defiant: 1 }, clearBout: true },
        },
        {
          text: "Patch the loud parts. I’ll rest the rest.",
          tone: "pragmatic",
          reply: ["“That’s almost adult of you.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1, clearBout: true },
        },
        {
          text: "Clinic still drowning in interest?",
          tone: "kind",
          reply: ["“Always. Thanks for asking. Now breathe.”"],
          effects: { reputation: { kind: 1 }, bond: 1, callback: "checked-livia-debt", clearBout: true },
        },
        {
          text: "Do survivors get a loyalty punch card?",
          tone: "greedy",
          reply: ["“You’re the joke of the hour. Hold still.”"],
          effects: { reputation: { greedy: 1 }, attitude: { humor: 1 }, clearBout: true },
        },
      ],
    },
    {
      id: "react-livia-spared",
      character: "healer",
      priority: 91,
      once: false,
      when: { lastBout: "spared", runMin: 1 },
      lines: [
        "“You spared them.” Livia’s voice loses a layer of tired.",
        "“I’ll patch the rival on your tab. Could be doing worse — both of you.”",
      ],
      choices: [
        {
          text: "Mercy’s a strategy.",
          tone: "pragmatic",
          reply: ["“I’ll take strategy if it keeps my floor cleaner.”"],
          effects: { reputation: { pragmatic: 1 }, attitude: { mercy: 1 }, clearBout: true },
        },
        {
          text: "They’ll remember.",
          tone: "kind",
          reply: ["“So will I.”"],
          effects: { reputation: { kind: 1 }, bond: 1, clearBout: true },
        },
        {
          text: "Don’t make it soft. I can still finish a job.",
          tone: "defiant",
          reply: ["“Noted. Soft isn’t the same as stupid.”"],
          effects: { reputation: { defiant: 1 }, clearBout: true },
        },
      ],
    },
    {
      id: "react-kaeso-gear",
      character: "smith",
      priority: 91,
      once: false,
      when: { gearUpgraded: true, runMin: 1 },
      lines: [
        "Kaeso eyes the new kit like it insulted his anvil.",
        "“Fresh iron. Don’t baptize it in stupid. My son’s steel taught me what stupid costs.”",
      ],
      choices: [
        {
          text: "I’ll bring it back sharper.",
          tone: "defiant",
          reply: ["“Bring it back attached to you.”"],
          effects: { reputation: { defiant: 1 }, bond: 1, clearGear: true },
        },
        {
          text: "Balance feels right. Any tweak?",
          tone: "pragmatic",
          reply: ["He adjusts a rivet a hair. “There. Don’t thank me.”"],
          effects: { reputation: { pragmatic: 1 }, clearGear: true },
        },
        {
          text: "I’ll treat it like it mattered to someone.",
          tone: "kind",
          reply: ["A nod. Almost soft. “It did.”"],
          effects: { reputation: { kind: 1 }, bond: 1, callback: "kaeso-gear-promise", clearGear: true },
        },
      ],
    },
    {
      id: "react-kaeso-flawless",
      character: "smith",
      priority: 90,
      once: false,
      when: { lastBout: "flawless", runMin: 1 },
      lines: [
        "“Low damage. Clean lines.” Kaeso almost smiles.",
        "“That’s how you keep steel — and smiths — less bitter.”",
      ],
      choices: [
        {
          text: "Teach me meaner edges.",
          tone: "defiant",
          reply: ["“Survive first. Mean comes free.”"],
          effects: { reputation: { defiant: 1 }, clearBout: true },
        },
        {
          text: "I’ll keep the blood off your floor.",
          tone: "pragmatic",
          reply: ["“Hnh. Deal.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1, clearBout: true },
        },
        {
          text: "Credit the forge.",
          tone: "kind",
          reply: ["“Credit the living. Forge just enables.”"],
          effects: { reputation: { kind: 1 }, clearBout: true },
        },
      ],
    },
    {
      id: "react-mara-stunt",
      character: "tavern",
      priority: 91,
      once: false,
      when: { lastBout: "stunt", runMin: 1 },
      lines: [
        "Mara’s already heard. Cups are still vibrating.",
        "“Q salutes, fast noise, elites leaning in. You’re baiting my bar whether you meant to or not.”",
      ],
      choices: [
        {
          text: "Send the drunk Romans my regards.",
          tone: "defiant",
          reply: ["“I’ll send their secrets. Regards are free.”"],
          effects: { reputation: { defiant: 1 }, bond: 1, clearBout: true },
        },
        {
          text: "What did they spill?",
          tone: "pragmatic",
          reply: ["“Enough to keep Felix nervous. Drink first.”"],
          effects: { reputation: { pragmatic: 1 }, callback: "traded-mara-rumor", clearBout: true },
        },
        {
          text: "Keep a stool warm for me.",
          tone: "kind",
          reply: ["“It’s warm. You’re late.”"],
          effects: { reputation: { kind: 1 }, clearBout: true },
        },
        {
          text: "Stunts should pay double.",
          tone: "greedy",
          reply: ["“Tips scale with drama. You’re climbing.”"],
          effects: { reputation: { greedy: 1 }, clearBout: true },
        },
      ],
    },
    {
      id: "react-mara-fame",
      character: "tavern",
      priority: 85,
      once: false,
      when: { fanMin: 2, runMin: 2, cooldown: 2 },
      lines: [
        "“Fame tier’s climbing. {fame}. Street’s louder; so are the liars.”",
        "Mara leans in. “I hear everything. Use me before Rome does.”",
      ],
      choices: [
        {
          text: "Trade me something sharp.",
          tone: "pragmatic",
          reply: ["“Felix is buying friends above his station. Sharp enough?”"],
          effects: { reputation: { pragmatic: 1 }, flag: "bookie-suspect", bond: 1 },
        },
        {
          text: "I’m not Rome’s mascot.",
          tone: "defiant",
          reply: ["“Then don’t smile for free.”"],
          effects: { reputation: { defiant: 1 } },
        },
        {
          text: "Thanks for watching my back.",
          tone: "kind",
          reply: ["“I watch the district. You’re part of the furniture now.”"],
          effects: { reputation: { kind: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "react-bran-streak",
      character: "yard",
      priority: 90,
      once: false,
      when: { lastBout: "win", runMin: 1 },
      lines: [
        "Bran checks the sundial like it owes him money.",
        "“Win streak. Great. My shift got interesting. I hate interesting. Keep your elbows in anyway.”",
      ],
      choices: [
        {
          text: "I’ll bore you with competence.",
          tone: "pragmatic",
          reply: ["“That’s the dream. Competence and clock-out.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1, clearBout: true },
        },
        {
          text: "Interesting pays better than mopping.",
          tone: "greedy",
          reply: ["“Tell my wife. She budgets in vegetables.”"],
          effects: { reputation: { greedy: 1 }, callback: "asked-bran-kids", clearBout: true },
        },
        {
          text: "Coast fund still on?",
          tone: "kind",
          reply: ["“Always. Kids don’t vacation on vibes.”"],
          effects: { reputation: { kind: 1 }, bond: 1, clearBout: true },
        },
      ],
    },
    {
      id: "react-bran-returned",
      character: "yard",
      priority: 95,
      once: true,
      when: { requireFlag: "bran-returned", runMin: 3 },
      lines: [
        "Bran’s sunburned. Smiling. Holding a seashell like contraband.",
        "“Coast was loud. Kids were louder. I’m back. Gaius left the spear rack organized wrong on purpose.”",
        "“Don’t die now. I just used my vacation days.”",
      ],
      choices: [
        {
          text: "Welcome back, sundial martyr.",
          tone: "kind",
          reply: ["“Martyr’s strong. I’m hourly.”"],
          effects: { reputation: { kind: 1 }, bond: 1, flag: "bran-keepsake" },
        },
        {
          text: "Temp was useless. Missed your boredom.",
          tone: "pragmatic",
          reply: ["“Correct. Gaius said ‘elbows’ six times and napped.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "Souvenir fight tips?",
          tone: "defiant",
          reply: ["“Swim against the tide. Same as the pit. That’s free.”"],
          effects: { reputation: { defiant: 1 } },
        },
      ],
    },
    {
      id: "react-nix-hype",
      character: "market",
      priority: 90,
      once: false,
      when: { lastBout: "stunt", runMin: 1 },
      lines: [
        "Nix is vibrating. “Salute landed. Stands nearly lost their minds.”",
        "“If {prevName} taught the cheap seats anything, it’s that choruses hate silence.”",
      ],
      choices: [
        {
          text: "Walk me through the timing again.",
          tone: "kind",
          reply: ["He claps. “I knew you were one of us.”"],
          effects: { reputation: { kind: 1 }, bond: 1, callback: "geeked-with-nix", clearBout: true },
        },
        {
          text: "Hype’s a weapon. Reload me.",
          tone: "defiant",
          reply: ["“Q on the white flare after. Stack the roar.”"],
          effects: { reputation: { defiant: 1 }, clearBout: true },
        },
        {
          text: "Any relic theories this week?",
          tone: "pragmatic",
          reply: ["“Broken cuffs. Scrubbed bills. Same ghost. You’re getting close.”"],
          effects: { reputation: { pragmatic: 1 }, flag: "legend-seed", clearBout: true },
        },
      ],
    },
    {
      id: "react-nix-fallen-theory",
      character: "market",
      priority: 86,
      once: false,
      when: { afterEcho: true, requireFallen: true, runMin: 3, cooldown: 2 },
      lines: [
        "Nix lowers his voice, then ruins secrecy with enthusiasm.",
        "“{prevName} went to {prevCause}. Street still argues the last move. I’m keeping notes.”",
        "“You’re living the next verse. I’m collecting the scraps.”",
      ],
      choices: [
        {
          text: "Then keep the notes careful.",
          tone: "pragmatic",
          reply: ["“Already am. Charm’s optional. The count isn’t.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "I’ll make the next bout louder.",
          tone: "defiant",
          reply: ["“Please. Front row’s getting soft.”"],
          effects: { reputation: { defiant: 1 } },
        },
        {
          text: "Does the crowd ever mourn?",
          tone: "kind",
          reply: ["“For a verse. Then they want a chorus. I love that part.”"],
          effects: { reputation: { kind: 1 }, bond: 1 },
        },
      ],
    },

    /* ========== DEEPER BRANCHING — multi-turn voice + callbacks ========== */
    {
      id: "smith-voice-fork",
      character: "smith",
      priority: 48,
      once: true,
      when: { runMin: 1, runMax: 3, requireSeen: ["smith-r1-waste"] },
      lines: [
        "Kaeso finally looks up. Sparks light the grief he won’t name.",
        "“Say something that isn’t prisoner noise. I’ve heard every flavor.”",
      ],
      choices: [
        {
          text: "Rome took enough sons. I’m not theirs.",
          tone: "defiant",
          effects: { reputation: { defiant: 1 }, attitude: { spite: 1 } },
          followUp: {
            lines: [
              "His jaw locks. Softens. Locks again.",
              "“Careful. Hope’s a blade with no handle.”",
            ],
            choices: [
              {
                text: "Then put a handle on it for me.",
                reply: ["“…Come back alive. We’ll talk handles.”"],
                effects: { bond: 1, callback: "kaeso-hope-promise" },
              },
              {
                text: "I’ll earn the steel first.",
                reply: ["“That’s the only currency I take.”"],
                effects: { attitude: { grit: 1 }, bond: 1 },
              },
            ],
          },
        },
        {
          text: "Sharpen me. Skip the sermon.",
          tone: "pragmatic",
          reply: ["He takes the blade. “Finally.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "What was your son’s favorite edge?",
          tone: "kind",
          effects: { reputation: { kind: 1 }, callback: "asked-kaeso-son" },
          followUp: {
            lines: [
              "Silence long enough to hear the quench hiss.",
              "“Balanced. Not showy. He hated showy.”",
            ],
            choices: [
              {
                text: "I’ll carry that without the show.",
                reply: ["A nod. Almost thanks."],
                effects: { bond: 1, attitude: { mercy: 1 } },
              },
              {
                text: "Showy’s how the stands tip.",
                reply: ["“Stands didn’t bury him. I did.”"],
                effects: { attitude: { grit: 1 } },
              },
            ],
          },
        },
        {
          text: "What’s the upgrade cost for not dying?",
          tone: "greedy",
          reply: ["“Denarii and discipline. You’re short on both.”"],
          effects: { reputation: { greedy: 1 }, attitude: { humor: 1 } },
        },
      ],
    },
    {
      id: "smith-callback-promise",
      character: "smith",
      priority: 70,
      once: true,
      when: { runMin: 2, requireCallback: "kaeso-hope-promise" },
      lines: [
        "“You promised you’d come back for handles.” Kaeso doesn’t smile.",
        "“Déjà vu’s a curse. Keep the promise anyway.”",
      ],
      choices: [
        {
          text: "I’m here. Forge the handle.",
          tone: "defiant",
          reply: ["He sets a wrapped grip on the bench. “Temporary. Like hope.”"],
          effects: { bond: 1, reputation: { defiant: 1 } },
        },
        {
          text: "I remember. Across worse nights.",
          tone: "kind",
          reply: ["“…Don’t make me like you.”"],
          effects: { bond: 1, reputation: { kind: 1 } },
        },
        {
          text: "Practical first. Feelings after the edge holds.",
          tone: "pragmatic",
          reply: ["“Emotion’s already here. Hide it under oil.”"],
          effects: { reputation: { pragmatic: 1 } },
        },
      ],
    },
    {
      id: "healer-voice-fork",
      character: "healer",
      priority: 48,
      once: true,
      when: { runMin: 1, runMax: 3, requireSeen: ["heal-r1-annoyed"] },
      lines: [
        "Livia ties off a bandage, then waits — actually waits — for your answer.",
        "“People talk while I work. Helps me ignore Rome’s interest rates. Your turn.”",
      ],
      choices: [
        {
          text: "I’m going to outlive their ledger.",
          tone: "defiant",
          reply: ["“Ambitious. I respect ambitious patients.”"],
          effects: { reputation: { defiant: 1 }, bond: 1, callback: "checked-livia-debt" },
        },
        {
          text: "Needle, wine, stubbornness. Same as you.",
          tone: "pragmatic",
          reply: ["“Flattery via tools. Acceptable.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "You okay? Debt jokes only cover so much.",
          tone: "kind",
          effects: { reputation: { kind: 1 }, callback: "checked-livia-debt" },
          followUp: {
            lines: [
              "She pauses. Real pause.",
              "“I’m okay enough. Could be doing worse. Thanks for asking like a person.”",
            ],
            choices: [
              {
                text: "I’ll keep asking.",
                reply: ["“Dangerous habit. Keep it.”"],
                effects: { bond: 1 },
              },
              {
                text: "Then I’ll keep walking in.",
                reply: ["“Best outcome on the chart.”"],
                effects: { bond: 1, attitude: { grit: 1 } },
              },
            ],
          },
        },
        {
          text: "Any paid upgrades to the stitch job?",
          tone: "greedy",
          reply: ["“Thread’s thread. Your gold’s better as clinic oxygen.”"],
          effects: { reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "healer-callback-debt",
      character: "healer",
      priority: 68,
      once: true,
      when: { runMin: 2, requireCallback: "checked-livia-debt" },
      lines: [
        "“You asked about the debt again.” Livia almost smiles.",
        "“Across faces. Across runs. Either you’re kind or the pit’s haunted. Both, maybe.”",
      ],
      choices: [
        {
          text: "Haunted and stubborn — I’ll take both.",
          tone: "defiant",
          reply: ["“My favorite diagnosis.”"],
          effects: { reputation: { defiant: 1 }, bond: 1 },
        },
        {
          text: "Kind’s cheaper than funerals.",
          tone: "pragmatic",
          reply: ["“True. Stay cheap.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "I meant it both times.",
          tone: "kind",
          reply: ["“I know. That’s why the stool’s always yours.”"],
          effects: { reputation: { kind: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "yard-voice-fork",
      character: "yard",
      priority: 48,
      once: true,
      when: { runMin: 1, runMax: 3, requireSeen: ["yard-r1-meat"] },
      lines: [
        "Bran leans harder on the spear. Professional boredom.",
        "“You’ve got the look of someone about to ask a question that extends my shift.”",
      ],
      choices: [
        {
          text: "Give me one tip that shortens mopping.",
          tone: "pragmatic",
          reply: ["“Shield a hair higher. There. Shift saved. Don’t hug me.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "How old are the kids now?",
          tone: "kind",
          effects: { reputation: { kind: 1 }, callback: "asked-bran-kids" },
          followUp: {
            lines: [
              "He softens despite himself.",
              "“Young enough to think spears are cool. Old enough to ask when Dad’s home.”",
            ],
            choices: [
              {
                text: "Coast trip would help.",
                reply: ["“You’re speaking my budget’s language.”"],
                effects: { bond: 1, flag: "mission-yard" },
              },
              {
                text: "I’ll try not to make overtime.",
                reply: ["“Blessed be the sundial.”"],
                effects: { bond: 1 },
              },
            ],
          },
        },
        {
          text: "I’m here to make the stands scream.",
          tone: "defiant",
          reply: ["“Do it after lunch. Earplugs are personal equipment.”"],
          effects: { reputation: { defiant: 1 } },
        },
        {
          text: "What’s a guard’s side hustle pay?",
          tone: "greedy",
          reply: ["“Tips if the show’s good. I’m not Felix. Thankfully.”"],
          effects: { reputation: { greedy: 1 }, attitude: { humor: 1 } },
        },
      ],
    },
    {
      id: "yard-callback-kids",
      character: "yard",
      priority: 68,
      once: true,
      when: { runMin: 2, requireCallback: "asked-bran-kids" },
      lines: [
        "“You asked about the kids last time too.” Bran squints.",
        "“Different face. Same question. Either you’re decent or the district’s stuck on repeat.”",
      ],
      choices: [
        {
          text: "Decent and stuck. Both fit.",
          tone: "kind",
          reply: ["“Weirdly comforting. Elbows in.”"],
          effects: { reputation: { kind: 1 }, bond: 1 },
        },
        {
          text: "I’m collecting ordinary stakes.",
          tone: "pragmatic",
          reply: ["“Ordinary’s underrated. Ask my vacation days.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "Don’t read into it. Habit.",
          tone: "defiant",
          reply: ["“Habit’s how I survived glory. Fair.”"],
          effects: { reputation: { defiant: 1 } },
        },
      ],
    },
    {
      id: "market-voice-fork",
      character: "market",
      priority: 48,
      once: true,
      when: { runMin: 1, runMax: 3, requireSeen: ["market-r1-scavenge"] },
      lines: [
        "Nix steeples his fingers like a coach who sells charms.",
        "“Okay — serious question. What do you actually want from the pit?”",
      ],
      choices: [
        {
          text: "To make the stands choose me over Rome.",
          tone: "defiant",
          reply: ["“Correct answer. Q timing. Perfect blocks. Relic homework.”"],
          effects: { reputation: { defiant: 1 }, bond: 1, flag: "nix-taught-salute" },
        },
        {
          text: "Useful edges. Clear tips. No mystique tax.",
          tone: "pragmatic",
          reply: ["“White flare = perfect block. Salute on the rise. Done.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1, flag: "nix-taught-block" },
        },
        {
          text: "To geek out with someone who loves this.",
          tone: "kind",
          effects: { reputation: { kind: 1 }, callback: "geeked-with-nix" },
          followUp: {
            lines: [
              "He nearly drops a charm from joy.",
              "“Finally. Sit. I’ll talk footwork until the sundial sues me.”",
            ],
            choices: [
              {
                text: "Start with the Legend crumbs.",
                reply: ["“Come back after a few more bouts. Deep cuts need survivors.”"],
                effects: { bond: 1, flag: "ask-nix-legend" },
              },
              {
                text: "Start with surviving Tuesday.",
                reply: ["“Practical geek. My favorite subtype.”"],
                effects: { bond: 1 },
              },
            ],
          },
        },
        {
          text: "Profit. Glory. Merch if available.",
          tone: "greedy",
          reply: ["“Honest. Felix would marry you. I’m in it for the love — and tips.”"],
          effects: { reputation: { greedy: 1 }, attitude: { humor: 1 } },
        },
      ],
    },
    {
      id: "market-callback-geek",
      character: "market",
      priority: 68,
      once: true,
      when: { runMin: 2, requireCallback: "geeked-with-nix" },
      lines: [
        "“You geeked out with me before.” Nix points at your stance like evidence.",
        "“Same questions. Same hunger. Either you’re a returning customer or the Legend’s echo is getting rude.”",
      ],
      choices: [
        {
          text: "Call it echo. I’ll wear it.",
          tone: "defiant",
          reply: ["“I’ll chalk that on the crate.”"],
          effects: { reputation: { defiant: 1 }, bond: 1, flag: "legend-seed" },
        },
        {
          text: "Call it friendship. Sell me a charm.",
          tone: "greedy",
          reply: ["“Friendship discount. Don’t tell Felix.”"],
          effects: { reputation: { greedy: 1 }, bond: 1 },
        },
        {
          text: "Same hunger. Better footwork this time.",
          tone: "pragmatic",
          reply: ["“That’s my fighter. Please live.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "tavern-voice-fork",
      character: "tavern",
      priority: 48,
      once: true,
      when: { runMin: 1, runMax: 3, requireSeen: ["tavern-r1-cheap"] },
      lines: [
        "Mara slides a cup. Eyes sharp. Soft district heart underneath.",
        "“You can drink quiet, or you can trade. I prefer trade.”",
      ],
      choices: [
        {
          text: "I’ll pull stunts that lure elites.",
          tone: "defiant",
          reply: ["“Good. Drunk Romans are my favorite library.”"],
          effects: { reputation: { defiant: 1 }, bond: 1, flag: "mission-tavern" },
        },
        {
          text: "What’s the street actually saying?",
          tone: "pragmatic",
          effects: { reputation: { pragmatic: 1 }, callback: "traded-mara-rumor" },
          followUp: {
            lines: [
              "“They’re saying faces repeat. They’re saying Felix laughs too loud upstairs.”",
              "“They’re saying you’re either meat or a problem. Be the problem.”",
            ],
            choices: [
              {
                text: "Problem it is.",
                reply: ["“Pour’s on me.”"],
                effects: { bond: 1 },
              },
              {
                text: "Keep Felix in the gossip.",
                reply: ["“Already glued there.”"],
                effects: { flag: "bookie-suspect", bond: 1 },
              },
            ],
          },
        },
        {
          text: "Just a quiet cup. Long day.",
          tone: "kind",
          reply: ["She softens. “Quiet’s allowed. Rare, but allowed.”"],
          effects: { reputation: { kind: 1 }, bond: 1 },
        },
        {
          text: "Rumors that move odds only.",
          tone: "greedy",
          reply: ["“Then talk to Felix. I sell truth; he sells chalk.”"],
          effects: { reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "tavern-callback-rumor",
      character: "tavern",
      priority: 68,
      once: true,
      when: { runMin: 2, requireCallback: "traded-mara-rumor" },
      lines: [
        "“You traded rumors with me before.” Mara doesn’t look surprised.",
        "“Same appetite for the district’s soft intel. Déjà vu pours easy here.”",
      ],
      choices: [
        {
          text: "Then keep the pipeline open.",
          tone: "pragmatic",
          reply: ["“Bring bottles. Bring stunts. Pipeline stays wet.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "I’m collecting leverage, not gossip.",
          tone: "defiant",
          reply: ["“Same shelf. Different label.”"],
          effects: { reputation: { defiant: 1 }, bond: 1 },
        },
        {
          text: "I trust your bar more than Rome.",
          tone: "kind",
          reply: ["“Smart. Dangerous. Drink.”"],
          effects: { reputation: { kind: 1 }, bond: 1 },
        },
      ],
    },
    {
      id: "bookie-voice-fork",
      character: "bookie",
      priority: 48,
      once: true,
      when: { runMin: 1, runMax: 3 },
      lines: [
        "Felix opens his arms like an invoice with charisma.",
        "“Fighter! Let’s establish the relationship. Money first. Myth later.”",
      ],
      choices: [
        {
          text: "I’m not your ticket.",
          tone: "defiant",
          effects: { reputation: { defiant: 1 }, callback: "teased-felix" },
          followUp: {
            lines: [
              "“Everyone’s a ticket. Some just negotiate better.”",
              "He grins wider. “I like the ones who argue. Odds love drama.”",
            ],
            choices: [
              {
                text: "Then cut me in cleaner.",
                reply: ["“Fan Club’s the cut. Grow it.”"],
                effects: { bond: 1, flag: "fanclub-born", fan: 1 },
              },
              {
                text: "Drama’s free. Payout isn’t.",
                reply: ["“Now you’re speaking Felix.”"],
                effects: { bond: 1, reputation: { greedy: 1 } },
              },
            ],
          },
        },
        {
          text: "Show me the Pit Board rules.",
          tone: "pragmatic",
          reply: ["“Caps, tickets, dives, edges. I’ll paint it pretty.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "Don’t get me killed for a coat.",
          tone: "kind",
          reply: ["“Coats are collateral. You’re the purse. Purses get oil.”"],
          effects: { reputation: { kind: 1 } },
        },
        {
          text: "How fast can we both get rich?",
          tone: "greedy",
          reply: ["“Underdogs, dives, Fan Club juice. Welcome to the church.”"],
          effects: { reputation: { greedy: 1 }, bond: 1, callback: "teased-felix" },
        },
      ],
    },
    {
      id: "bookie-callback-tease",
      character: "bookie",
      priority: 68,
      once: true,
      when: { runMin: 2, requireCallback: "teased-felix" },
      lines: [
        "“You teased me about the tab last life.” Felix touches a new ring.",
        "“I remember mouths that mock me. I remember payouts better. Let’s make new ones.”",
      ],
      choices: [
        {
          text: "New face. Same mockery.",
          tone: "defiant",
          reply: ["“Consistency. Brandable.”"],
          effects: { reputation: { defiant: 1 }, bond: 1 },
        },
        {
          text: "New face. Smarter tickets.",
          tone: "pragmatic",
          reply: ["“Growth mindset. Disgusting. Profitable.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "Flashy looks good. Don’t sell me upstairs.",
          tone: "kind",
          reply: ["“Wouldn’t dream — unless the dream pays.”"],
          effects: { reputation: { kind: 1 }, flag: "bookie-suspect" },
        },
      ],
    },
    {
      id: "cross-run-memory-mara-nix",
      character: "tavern",
      priority: 72,
      once: true,
      when: { runMin: 3, requireCallback: "geeked-with-nix", requireFlag: "legend-seed" },
      lines: [
        "Mara nods toward the market. “Nix won’t shut up about your ‘shared curriculum.’”",
        "“Across deaths. Across names. The street’s starting to treat you like a rumor that won’t quit.”",
      ],
      choices: [
        {
          text: "Rumors need endings. I’ll write one.",
          tone: "defiant",
          reply: ["“Make it loud enough for the High Box.”"],
          effects: { reputation: { defiant: 1 }, bond: 1, clue: "high-box" },
        },
        {
          text: "Keep feeding me intel while I climb.",
          tone: "pragmatic",
          reply: ["“Bottles and stunts. You know the rent.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "Tell Nix I said thanks.",
          tone: "kind",
          reply: ["“He’ll cry into a relic. Cute.”"],
          effects: { reputation: { kind: 1 }, bond: 1 },
        },
      ],
    },

    /* ========== ACT III — Foreshadowing & mid-career missions ========== */
    {
      id: "smith-act3-open",
      character: "smith",
      priority: 96,
      once: true,
      when: { requireFlags: ["act3"], requireMission: { smithReturnedMin: 3 } },
      lines: [
        "Kaeso’s wall still holds three returned pieces. He taps an empty fourth peg.",
        "“Centerpiece. His Heartsteel fragment. Auctioned to a marble champion as a trophy spine.”",
        "“You bring that home… I might start believing the pit can end.”",
      ],
      choices: [
        {
          text: "I’ll tear it off their kit.",
          tone: "defiant",
          reply: ["“Do it ugly. Do it loud. Just bring it.”"],
          effects: { bond: 1, reputation: { defiant: 1 }, flag: "mission-smith-act3", attitude: { spite: 1 } },
        },
        {
          text: "Keep the bench clear. I’m coming back with it.",
          tone: "kind",
          reply: ["He almost looks at you. “Then I’ll keep the fire.”"],
          effects: { bond: 1, reputation: { kind: 1 }, flag: "mission-smith-act3", attitude: { grit: 1 } },
        },
        {
          text: "Rome doesn’t get family steel. Period.",
          tone: "pragmatic",
          reply: ["“Hnh. Practical spite. Fine.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, flag: "mission-smith-act3" },
        },
      ],
    },
    {
      id: "smith-return-heartsteel",
      character: "smith",
      priority: 97,
      once: true,
      when: { requireFlag: "hold-sons-heartsteel", forbidFlag: "gave-sons-heartsteel" },
      lines: [
        "You set the Heartsteel fragment on the cleared workbench. Dust doesn’t dare settle.",
        "Kaeso’s hands stop shaking. For the first time, he looks at you like a person — not meat with steel.",
        "“That’s it. That’s my boy’s centerpiece.”",
        "He clears space beside the peg. “Bring me a week without auctions and I’ll make plow blades again. Don’t make me a fool for clearing the bench.”",
      ],
      choices: [
        {
          text: "I will end it. For him. For you.",
          tone: "kind",
          reply: ["He nods too hard. “Then keep the hinge hook empty. I’ll wait.”"],
          effects: {
            bond: 1, reputation: { kind: 1 }, attitude: { mercy: 1 },
            flag: "gave-sons-heartsteel", flag2: "kaeso-hope-peak",
            missionReturn: "sons-heartsteel", clue: "broken-steel",
          },
        },
        {
          text: "Keep the bench clear. I’ll do the ugly work.",
          tone: "defiant",
          reply: ["“Ugly work’s the only kind that sticks.” His edge on your blade sings sharper."],
          effects: {
            bond: 1, reputation: { defiant: 1 }, attitude: { spite: 1 },
            flag: "gave-sons-heartsteel", flag2: "kaeso-hope-peak",
            missionReturn: "sons-heartsteel",
          },
        },
        {
          text: "Believe in the steel. Not the speeches.",
          tone: "pragmatic",
          reply: ["“Steel I understand.” He still almost smiles, wiping his hands on the apron."],
          effects: {
            bond: 1, reputation: { pragmatic: 1 },
            flag: "gave-sons-heartsteel", flag2: "kaeso-hope-peak",
            missionReturn: "sons-heartsteel",
          },
        },
        {
          text: "When Rome pays better, we forge different.",
          tone: "greedy",
          reply: ["A dry laugh. “Bring me a world without auctions. I’ll quote you fair.”"],
          effects: {
            bond: 1, reputation: { greedy: 1 }, attitude: { humor: 1 },
            flag: "gave-sons-heartsteel", flag2: "kaeso-hope-peak",
            missionReturn: "sons-heartsteel",
          },
        },
      ],
    },
    {
      id: "smith-highbox-react",
      character: "smith",
      priority: 97,
      once: true,
      when: { requireFlags: ["highbox-mirror"] },
      lines: [
        "Kaeso heard it before you reached the forge — the hush, then the roar.",
        "“{leaderNick} stood up. Mirrored your salute with that gilded left glove.”",
        "He doesn’t smile. “When the High Box copies you, it owns you. Ask Mara’s drunks about the glove.”",
      ],
      choices: [
        {
          text: "Let them copy. I’ll still win.",
          tone: "defiant",
          reply: ["“Spite first. Questions later. Fine.”"],
          effects: { reputation: { defiant: 1 }, attitude: { spite: 1 }, bond: 1 },
        },
        {
          text: "Why the left glove?",
          tone: "pragmatic",
          reply: ["“Ask Mara’s drunks. I just mend steel.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1, clue: "gilded-salute" },
        },
        {
          text: "Did it look like respect?",
          tone: "kind",
          reply: ["“Looked like ownership.” He hammers once. Hard."],
          effects: { reputation: { kind: 1 }, attitude: { grit: 1 } },
        },
      ],
    },

    {
      id: "heal-act3-too-real",
      character: "healer",
      priority: 96,
      once: true,
      when: { requireFlags: ["act3", "mission-healer"] },
      lines: [
        "Livia’s clinic smells like marble blood and cheap linen. Colosseum slate night.",
        "She’s wrapping a battered spare — or restocking with your coin. Either way, her eyes are tired and clear.",
        "“Crowd loves you. Fine. Don’t confuse love with freedom.”",
        "“Champions don’t break the pit. They get the keys. Then the floor still fills.”",
      ],
      choices: [
        {
          text: "Then I’ll break the ownership, not the crowd.",
          tone: "defiant",
          reply: ["“Cute. Keep bringing me living bodies while you test it.”"],
          effects: { bond: 1, reputation: { defiant: 1 }, flag: "livia-too-real", flag2: "mission-healer-act3", attitude: { spite: 1 } },
        },
        {
          text: "You’re saying winners end up owning the floor.",
          tone: "pragmatic",
          reply: ["“I’m saying the warrants change hands. Not the sand-tax.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, flag: "livia-too-real", flag2: "mission-healer-act3" },
        },
        {
          text: "I’ll keep the worst of it off your floor.",
          tone: "kind",
          reply: ["“That’s the only promise I’ll cash.” She almost softens."],
          effects: { bond: 1, reputation: { kind: 1 }, flag: "livia-too-real", flag2: "mission-healer-act3", attitude: { mercy: 1 } },
        },
        {
          text: "Owners get paid. I’m not allergic to coin.",
          tone: "greedy",
          reply: ["“At least you’re honest. Still billable.”"],
          effects: { bond: 1, reputation: { greedy: 1 }, flag: "livia-too-real", flag2: "mission-healer-act3", attitude: { humor: 1 } },
        },
      ],
    },
    {
      id: "heal-act3-clinic-slate",
      character: "healer",
      priority: 62,
      once: true,
      when: {
        requireFlag: "livia-too-real",
        requireMission: { healerDonatedMin: 20 },
        afterWin: true,
      },
      lines: [
        "“Bloody Colosseum slate. Your donate kept the salve from stretching like a rumor.”",
        "Livia nods at a patched fighter on the bench. “Too real for the stands. Perfect for me.”",
      ],
      choices: [
        {
          text: "Keep billing me for the living.",
          tone: "kind",
          reply: ["“Partnership achieved. Bad coffee eternal.”"],
          effects: { bond: 1, reputation: { kind: 1 }, attitude: { mercy: 1 } },
        },
        {
          text: "Rome’s still taking its cut.",
          tone: "pragmatic",
          reply: ["“Always. We feed it less tonight.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 } },
        },
      ],
    },

    {
      id: "yard-act3-checkin",
      character: "yard",
      priority: 96,
      once: true,
      when: { requireFlags: ["act3", "bran-returned", "bran-keepsake"], forbidFlag: "bran-away" },
      lines: [
        "Bran’s still peeling. Tan lines like a map of not caring about the palace.",
        "“Coast was chaos. Wife laughed. Kids ate sand on purpose. I slept like a man with no sundial.”",
        "“Don’t ask me about High Box politics. I have a favor instead — chalk stub from the Colosseum for the kids’ drawings. Totally unimportant. Extremely important.”",
      ],
      choices: [
        {
          text: "Chalk for the kids. Easy.",
          tone: "kind",
          reply: ["“Hero of boredom. Bring it back before they invent a worse hobby.”"],
          effects: { bond: 1, reputation: { kind: 1 }, flag: "mission-yard-act3", attitude: { humor: 1 } },
        },
        {
          text: "As long as it’s not a decree.",
          tone: "pragmatic",
          reply: ["“Decrees are above my pay grade. Chalk isn’t.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, flag: "mission-yard-act3" },
        },
        {
          text: "I’ll grab one between salutes.",
          tone: "defiant",
          reply: ["“Multitasking. Dangerous. Approved.”"],
          effects: { bond: 1, reputation: { defiant: 1 }, flag: "mission-yard-act3" },
        },
      ],
    },
    {
      id: "yard-act3-favor-return",
      character: "yard",
      priority: 97,
      once: true,
      when: { requireFlag: "hold-chalk-stub", forbidFlag: "bran-favor-done" },
      lines: [
        "You hand over a stub of Colosseum chalk. Bran lights up like a man who found free overtime.",
        "“Kids are going to draw the worst lions. Perfect.”",
        "He claps your shoulder. “Still not political. Still your friend. Sundial still evil.”",
      ],
      choices: [
        {
          text: "Tell them the stands roared for them.",
          tone: "kind",
          reply: ["“I will lie beautifully.”"],
          effects: { bond: 1, reputation: { kind: 1 }, branFavorDone: true, attitude: { mercy: 1 } },
        },
        {
          text: "Don’t spend it on palace gossip.",
          tone: "pragmatic",
          reply: ["“Wouldn’t know how. Thanks.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, branFavorDone: true },
        },
        {
          text: "I want a commission on the doodles.",
          tone: "greedy",
          reply: ["“You get a seashell and my continued boredom. Inflated.”"],
          effects: { bond: 1, reputation: { greedy: 1 }, branFavorDone: true, attitude: { humor: 1 } },
        },
      ],
    },

    {
      id: "market-act3-open",
      character: "market",
      priority: 96,
      once: true,
      when: { requireFlags: ["act3"], requireMission: { marketReturnedMin: 3 } },
      lines: [
        "Nix’s stall smells like old slate and fresh blood-rumor.",
        "“Deeper hunt. High Box Rail Etching — scratched under the rail where {leaderNick} leans.”",
        "“Pull a crowd-pleasing Colosseum feat and pry it free.” He taps the crate lid. “Also — I slept great after last night’s slate. Don’t look at me like that’s weird.”",
      ],
      choices: [
        {
          text: "You really love those Saturday seats.",
          tone: "pragmatic",
          reply: ["“Front row’s the only honest hobby I’ve got.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, flag: "mission-market-act3", flag2: "nix-blood-peace" },
        },
        {
          text: "I’ll get the etching. Keep talking like that.",
          tone: "kind",
          reply: ["“Talk’s free. Relics aren’t. Front row forever.”"],
          effects: { bond: 1, reputation: { kind: 1 }, flag: "mission-market-act3", flag2: "nix-blood-peace" },
        },
        {
          text: "As long as the feat pays in tickets.",
          tone: "greedy",
          reply: ["“Tickets are the best currency.”"],
          effects: { bond: 1, reputation: { greedy: 1 }, flag: "mission-market-act3", attitude: { humor: 1 } },
        },
        {
          text: "Love the roar. Hate the cage.",
          tone: "defiant",
          reply: ["“Hold both. I do.”"],
          effects: { bond: 1, reputation: { defiant: 1 }, flag: "mission-market-act3", flag2: "nix-blood-peace", attitude: { spite: 1 } },
        },
      ],
    },
    {
      id: "market-return-rail",
      character: "market",
      priority: 97,
      once: true,
      when: { requireFlag: "hold-rail-etching", forbidFlag: "gave-rail-etching" },
      lines: [
        "Nix cradles the High Box Rail Etching like a ticket to heaven.",
        "“Scratch marks under where the gilded glove rests. Same angle every season.”",
        "He grins too wide. “Missed the third bout yesterday for this. Worth it. People act like wanting the roar is a problem.”",
      ],
      choices: [
        {
          text: "Keep it. We’ll need it later.",
          tone: "pragmatic",
          reply: ["“Already on the crate. Loudly.”"],
          effects: {
            bond: 1, reputation: { pragmatic: 1 }, flag: "gave-rail-etching",
            missionReturn: "rail-etching", clue: "high-box", flag2: "nix-blood-peace",
          },
        },
        {
          text: "Keep cheering. I’ll keep surviving.",
          tone: "defiant",
          reply: ["“Deal. Front row. Always.”"],
          effects: {
            bond: 1, reputation: { defiant: 1 }, flag: "gave-rail-etching",
            missionReturn: "rail-etching", flag2: "nix-blood-peace",
          },
        },
        {
          text: "That kind of week is going to haunt someone.",
          tone: "kind",
          reply: ["“Hopefully the right someone.” Soft. Then hungry again."],
          effects: {
            bond: 1, reputation: { kind: 1 }, flag: "gave-rail-etching",
            missionReturn: "rail-etching", flag2: "nix-blood-peace",
          },
        },
      ],
    },
    {
      id: "market-highbox-react",
      character: "market",
      priority: 97,
      once: true,
      when: { requireFlag: "highbox-mirror" },
      lines: [
        "Nix is vibrating. “You saw it. I saw it. The whole cheap seats saw it.”",
        "“{leaderNick} mirrored your Q. Gilded left glove. Silent. Perfect.”",
        "“That’s not a ghost story anymore. That’s the rail answering.”",
      ],
      choices: [
        {
          text: "Write it down before Rome scrubs it.",
          tone: "pragmatic",
          reply: ["Already scribbling. “The Rail Answers. Underlined twice.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, clue: "gilded-salute" },
        },
        {
          text: "The stands ate it alive.",
          tone: "greedy",
          reply: ["“We always do.”"],
          effects: { bond: 1, reputation: { greedy: 1 }, flag: "nix-blood-peace", clue: "gilded-salute" },
        },
        {
          text: "Felt like a warning dressed as applause.",
          tone: "kind",
          reply: ["“Both. That’s why it’s good.”"],
          effects: { bond: 1, reputation: { kind: 1 }, clue: "gilded-salute" },
        },
      ],
    },

    {
      id: "tavern-act3-open",
      character: "tavern",
      priority: 96,
      once: true,
      when: { requireFlags: ["act3", "mission-tavern"] },
      lines: [
        "Mara slides a cleaner glass across. “New contracts. Palace bait.”",
        "“Triple salutes to humiliate a senator’s favorite. Win under 35% HP. Marble fast. Fancy weapons.”",
        "“Bring a rare bottle. Pull the stunt. We lure a drunk palace official into The Crooked Crown.”",
      ],
      choices: [
        {
          text: "Put the official on my tab.",
          tone: "pragmatic",
          reply: ["“Earn him first. Stunt, then pour.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, flag: "mission-tavern-act3" },
        },
        {
          text: "I’ll make the senator squirm.",
          tone: "defiant",
          reply: ["“Humiliation is a love language upstairs.”"],
          effects: { bond: 1, reputation: { defiant: 1 }, flag: "mission-tavern-act3", attitude: { spite: 1 } },
        },
        {
          text: "As long as the intel’s real.",
          tone: "greedy",
          reply: ["“Realer than Felix’s smile.”"],
          effects: { bond: 1, reputation: { greedy: 1 }, flag: "mission-tavern-act3", flag2: "bookie-suspect" },
        },
      ],
    },
    {
      id: "tavern-highbox-react",
      character: "tavern",
      priority: 97,
      once: true,
      when: { requireFlag: "highbox-mirror" },
      lines: [
        "Mara heard the hush from the stands. She’s already pouring for the story.",
        "“{leaderNick} mirrored you. Gilded left glove. No speech. That’s the loudest silence in Rome.”",
        "“Felix will sell the rumor. I’m keeping the receipt.”",
      ],
      choices: [
        {
          text: "Write it down. Don’t name him.",
          tone: "pragmatic",
          reply: ["“Nicknames only. House rule.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, clue: "gilded-salute" },
        },
        {
          text: "Felt like the Chair claimed me.",
          tone: "defiant",
          reply: ["“Then make the claim expensive.”"],
          effects: { bond: 1, reputation: { defiant: 1 }, clue: "gilded-salute", attitude: { spite: 1 } },
        },
        {
          text: "Buy the cheap seats a round.",
          tone: "kind",
          reply: ["“Soft. Approved.”"],
          effects: { bond: 1, reputation: { kind: 1 }, clue: "gilded-salute" },
        },
      ],
    },
    {
      id: "tavern-drunk-official",
      character: "tavern",
      priority: 98,
      once: true,
      when: { requireFlag: "palace-bait-ready", forbidFlag: "glove-slip" },
      lines: [
        "The Crooked Crown is thick with perfume and bad decisions. A palace official sways on Mara’s best stool.",
        "Mara’s eyes say: play it careful. He’s drunk enough to be useful.",
        "“You— the salute one,” he slurs. “Boxman watches you. Old Lion. First Chair. Whatever we’re calling {leaderNick} this week.”",
      ],
      choices: [
        {
          text: "What does the High Box want?",
          tone: "pragmatic",
          reply: ["He laughs wrong. “Want? Ownership. Always.”"],
          effects: { reputation: { pragmatic: 1 } },
          followUp: {
            lines: [
              "Mara tops him off. He leans in like a secret is a coin.",
              "“Funny thing. The Leader never takes off his left glove. Not at feasts. Not in council. Not when he signs the death warrants.”",
              "“Not ever. I’ve watched. Gilded. Always.”",
            ],
            choices: [
              {
                text: "Why the left hand?",
                tone: "pragmatic",
                reply: ["“Ask him. I like breathing.” He hiccups into myth."],
                effects: { reputation: { pragmatic: 1 }, gloveSlip: true, bond: 1, clue: "left-glove", flag: "glove-slip" },
              },
              {
                text: "That’s a hell of a tell.",
                tone: "defiant",
                reply: ["“Don’t quote me. Quote the glove.”"],
                effects: { reputation: { defiant: 1 }, gloveSlip: true, bond: 1, clue: "left-glove", flag: "glove-slip", attitude: { spite: 1 } },
              },
              {
                text: "Buy him water. Then write every word down.",
                tone: "kind",
                reply: ["Mara already is. “Street keeps the soft version.”"],
                effects: { reputation: { kind: 1 }, gloveSlip: true, bond: 1, clue: "left-glove", flag: "glove-slip", attitude: { mercy: 1 } },
              },
              {
                text: "Intel like that sells upstairs.",
                tone: "greedy",
                reply: ["Mara’s look could cut silk. “It sells here first.”"],
                effects: { reputation: { greedy: 1 }, gloveSlip: true, bond: 1, clue: "left-glove", flag: "glove-slip" },
              },
            ],
          },
        },
        {
          text: "Drink. Then talk about the glove.",
          tone: "greedy",
          reply: ["His eyes widen. “How do you— never mind.”"],
          effects: { reputation: { greedy: 1 } },
          followUp: {
            lines: [
              "He stares at his own hands like they betrayed him.",
              "“Fine. The Leader never removes the left gilded glove. Feasts. Council. Death warrants. Never.”",
              "“People pretend not to notice. I notice. I’m drunk. You’re welcome.”",
            ],
            choices: [
              {
                text: "Mara — write that down soft.",
                tone: "pragmatic",
                reply: ["“Already writing.” Soft. Dangerous."],
                effects: { reputation: { pragmatic: 1 }, gloveSlip: true, bond: 1, clue: "left-glove", flag: "glove-slip" },
              },
              {
                text: "Left glove. Always. Got it.",
                tone: "defiant",
                reply: ["“Don’t get cute repeating it near marble.”"],
                effects: { reputation: { defiant: 1 }, gloveSlip: true, bond: 1, clue: "left-glove", flag: "glove-slip" },
              },
              {
                text: "Thank him. Quietly.",
                tone: "kind",
                reply: ["He salutes with the wrong hand. Mara rolls her eyes fondly."],
                effects: { reputation: { kind: 1 }, gloveSlip: true, bond: 1, clue: "left-glove", flag: "glove-slip" },
              },
            ],
          },
        },
        {
          text: "I’m just another prisoner. Spill anyway.",
          tone: "defiant",
          reply: ["“Ha. Prisoners don’t get mirrored.”"],
          effects: { reputation: { defiant: 1 }, attitude: { spite: 1 } },
          followUp: {
            lines: [
              "He lowers his voice to a stage whisper.",
              "“Left glove stays on. Always. The Gilded Hand. That’s the joke upstairs — except nobody laughs near him.”",
            ],
            choices: [
              {
                text: "Never comes off. Write it.",
                tone: "pragmatic",
                reply: ["Mara nods. The soft version lands before he finishes the cup."],
                effects: { reputation: { pragmatic: 1 }, gloveSlip: true, bond: 1, clue: "left-glove", flag: "glove-slip" },
              },
              {
                text: "Interesting. Keep drinking.",
                tone: "greedy",
                reply: ["“You’re terrible. Useful.”"],
                effects: { reputation: { greedy: 1 }, gloveSlip: true, bond: 1, clue: "left-glove", flag: "glove-slip" },
              },
              {
                text: "We’ll keep your name out of it.",
                tone: "kind",
                reply: ["“Bless you. Also I’m still drunk.”"],
                effects: { reputation: { kind: 1 }, gloveSlip: true, bond: 1, clue: "left-glove", flag: "glove-slip" },
              },
            ],
          },
        },
        {
          text: "Mara, is he safe to quote?",
          tone: "kind",
          reply: ["“Safe enough. Soft enough. Listen.”"],
          effects: { reputation: { kind: 1 }, bond: 1 },
          followUp: {
            lines: [
              "The official pats the bar. “Tell your fighter: the Leader’s left glove is a religion.”",
              "“Feasts. Council. Death warrants. Never off. Gilded. Permanent.”",
              "Mara’s chalk scratches the soft version into memory.",
            ],
            choices: [
              {
                text: "We’ve got what we need. We’re done.",
                tone: "pragmatic",
                reply: ["“Soft version’s written. Go before he remembers ranks.”"],
                effects: { reputation: { pragmatic: 1 }, gloveSlip: true, clue: "left-glove", flag: "glove-slip" },
              },
              {
                text: "Ask once more — never?",
                tone: "defiant",
                reply: ["“Never. Want me to swear on a warrant?”"],
                effects: { reputation: { defiant: 1 }, gloveSlip: true, clue: "left-glove", flag: "glove-slip", bond: 1 },
              },
            ],
          },
        },
      ],
    },

    {
      id: "bookie-act3-rich",
      character: "bookie",
      priority: 96,
      once: true,
      when: { requireFlags: ["act3"] },
      lines: [
        "Felix looks richer in a way that should be illegal. Silk that knows senators’ names.",
        "“Dining with palace officials. No shame. They tip in gossip and I tip in odds.”",
        "He taps a ring. “Keep climbing. I’m teasing a once-in-a-lifetime payday — the kind that blows the 60d house cap to smithereens.”",
      ],
      choices: [
        {
          text: "I’ll take the payday when it’s real.",
          tone: "greedy",
          reply: ["“Patience is a wager. The big job’s almost ripe.”"],
          effects: {
            bond: 1, reputation: { greedy: 1 }, felixPaydayTease: true,
            flag: "mission-bookie-act3", attitude: { humor: 1 },
          },
        },
        {
          text: "Schmoozing upstairs is a tell.",
          tone: "pragmatic",
          reply: ["“Everything’s a tell. Including your suspicion.”"],
          effects: {
            bond: 1, reputation: { pragmatic: 1 }, felixPaydayTease: true,
            flag: "mission-bookie-act3", flag2: "bookie-suspect",
          },
        },
        {
          text: "Don’t sell me with the wine.",
          tone: "defiant",
          reply: ["“Wouldn’t dream — unless the dream pays triple.”"],
          effects: {
            reputation: { defiant: 1 }, felixPaydayTease: true,
            flag: "mission-bookie-act3", flag2: "bookie-suspect", attitude: { spite: 1 },
          },
        },
        {
          text: "Just don’t get the district killed.",
          tone: "kind",
          reply: ["“…Soft. Unexpected. Noted.”"],
          effects: {
            bond: 1, reputation: { kind: 1 }, felixPaydayTease: true,
            flag: "mission-bookie-act3",
          },
        },
      ],
    },

    /* ========== ACT IV — The Rigged Dive, peak bonds, betrayal ========== */
    {
      id: "smith-act4-peak-hope",
      character: "smith",
      priority: 110,
      once: true,
      when: { requireFlags: ["act4"], forbidFlag: "kaeso-finale-forged" },
      lines: [
        "Kaeso’s forge is clean on purpose. Son’s kit whole on the bench. Empty hook waiting for hinges.",
        "“When this is done, take it. After that: plow blades. Door hinges. Boring beautiful things.”",
        "Sets the hammer down. “I cleared the bench for them.”",
      ],
      choices: [
        {
          text: "Forge it. I’ll make room for those hinges.",
          tone: "defiant",
          reply: ["“Then bring me a quiet week.” He picks the hammer back up."],
          effects: {
            bond: 1, reputation: { defiant: 1 }, flag: "kaeso-finale-forged", flag2: "kaeso-hope-peak",
            attitude: { spite: 1 }, callback: "promised-kaeso-end",
          },
        },
        {
          text: "Keep the bench clear. I’ll do the ugly work.",
          tone: "kind",
          reply: ["He nods too hard. “Ugly work’s the only kind that sticks. Go.”"],
          effects: {
            bond: 1, reputation: { kind: 1 }, flag: "kaeso-finale-forged", flag2: "kaeso-hope-peak",
            attitude: { mercy: 1 }, callback: "promised-kaeso-end",
          },
        },
        {
          text: "Steel first. Hinges after.",
          tone: "pragmatic",
          reply: ["“Steel I understand.” The edge rings once against the anvil."],
          effects: {
            bond: 1, reputation: { pragmatic: 1 }, flag: "kaeso-finale-forged", flag2: "kaeso-hope-peak",
            callback: "promised-kaeso-end",
          },
        },
        {
          text: "When Rome pays for hinges, we forge hinges.",
          tone: "greedy",
          reply: ["A dry laugh. “Bring me a world without auctions. I’ll quote you fair.”"],
          effects: {
            bond: 1, reputation: { greedy: 1 }, flag: "kaeso-finale-forged", flag2: "kaeso-hope-peak",
            attitude: { humor: 1 }, callback: "promised-kaeso-end",
          },
        },
      ],
    },
    {
      id: "heal-act4-not-shocked",
      character: "healer",
      priority: 110,
      once: true,
      when: { requireFlags: ["act4"] },
      lines: [
        "Livia’s clinic is quieter than the street. She’s restocking linen like weather’s coming.",
        "“Felix’s dive. The High Box standing up. You’re headed somewhere loud.”",
        "She doesn’t look up from the bandage roll. “Rome doesn’t change overnight. Keep the worst of the fallout off my patients. That’s the ask.”",
      ],
      choices: [
        {
          text: "I’ll keep the corpses off your floor.",
          tone: "kind",
          reply: ["“That’s the only promise I’ll cash. Fall pretty if you must — come back breathing.”"],
          effects: {
            bond: 1, reputation: { kind: 1 }, flag: "livia-act4", flag2: "mission-healer-act4",
            attitude: { mercy: 1 }, callback: "promised-livia-patients",
          },
        },
        {
          text: "You saw this coming a while ago.",
          tone: "pragmatic",
          reply: ["“I saw the floor fill. You’re walking deeper into the same hallway.”"],
          effects: {
            bond: 1, reputation: { pragmatic: 1 }, flag: "livia-act4", flag2: "mission-healer-act4",
          },
        },
        {
          text: "The Chair can wait. Your clinic can’t.",
          tone: "defiant",
          reply: ["“Cute. Still billable. Still true.”"],
          effects: {
            bond: 1, reputation: { defiant: 1 }, flag: "livia-act4", flag2: "mission-healer-act4",
            attitude: { spite: 1 },
          },
        },
        {
          text: "I’ll buy you linen after the payday.",
          tone: "greedy",
          reply: ["“Buy living bodies first. Linen second.”"],
          effects: {
            bond: 1, reputation: { greedy: 1 }, flag: "livia-act4", flag2: "mission-healer-act4",
            attitude: { humor: 1 },
          },
        },
      ],
    },
    {
      id: "yard-act4-checkin",
      character: "yard",
      priority: 110,
      once: true,
      when: { requireFlags: ["act4"], forbidFlag: "bran-away" },
      lines: [
        "Bran’s back on the sundial like nothing palace-shaped exists. Tan faded. Smile didn’t.",
        "“You look tired. Don’t ask me about High Box politics — I still don’t care.”",
        "He bumps your shoulder like an old coworker. “Kids drew lions with that chalk. Wife says hi. You eating? Sleeping? Or just collecting more bruises?”",
      ],
      choices: [
        {
          text: "Just checking in with the only sane post.",
          tone: "kind",
          reply: ["“Sane’s a stretch. Bored’s accurate. Come back when you need a normal sentence.”"],
          effects: {
            bond: 1, reputation: { kind: 1 }, flag: "bran-act4", flag2: "mission-yard-act4",
            attitude: { humor: 1 }, callback: "bran-checked-in",
          },
        },
        {
          text: "Pressure’s the job. Shift still ends.",
          tone: "pragmatic",
          reply: ["“That’s the spirit. Sundial’s still evil. You’re still allowed to rest.”"],
          effects: {
            bond: 1, reputation: { pragmatic: 1 }, flag: "bran-act4", flag2: "mission-yard-act4",
          },
        },
        {
          text: "Tell the kids the stands still roar.",
          tone: "defiant",
          reply: ["“I will lie beautifully. Again.”"],
          effects: {
            bond: 1, reputation: { defiant: 1 }, flag: "bran-act4", flag2: "mission-yard-act4",
          },
        },
        {
          text: "I’ll buy them better chalk after the payday.",
          tone: "greedy",
          reply: ["“Bribing children. Growth. Approved.”"],
          effects: {
            bond: 1, reputation: { greedy: 1 }, flag: "bran-act4", flag2: "mission-yard-act4",
            attitude: { humor: 1 },
          },
        },
      ],
    },
    {
      id: "market-act4-realization",
      character: "market",
      priority: 110,
      once: true,
      when: { requireFlags: ["act4"] },
      lines: [
        "Nix chalks a bracket, fingers stained pomegranate — or rust. Peg into the dead column.",
        "“Missed the third bout yesterday. Almost lost my mind.” Grin. “Slept great. Best week all year.”",
        "“Front row’s sold out Saturday. Kept you a stool by the rail. Still bleeding in the second match, right?”",
      ],
      choices: [
        {
          text: "Keep the stool. I’ll be there.",
          tone: "pragmatic",
          reply: ["“Good. Don’t make me watch from the cheap seats — I hate the angle.”"],
          effects: {
            bond: 1, reputation: { pragmatic: 1 }, flag: "nix-act4", flag2: "nix-is-the-crowd",
            clue: "first-legend", callback: "nix-accepted-hunger",
          },
        },
        {
          text: "Keep cheering. I’ll keep surviving.",
          tone: "defiant",
          reply: ["“Deal. I’ll start the chant when you climb. Loud enough the rail shakes.”"],
          effects: {
            bond: 1, reputation: { defiant: 1 }, flag: "nix-act4", flag2: "nix-is-the-crowd",
            attitude: { spite: 1 }, callback: "nix-accepted-hunger",
          },
        },
        {
          text: "That kind of week is going to haunt someone.",
          tone: "kind",
          reply: ["“Hopefully the right someone.” Soft. Then he chalks another win mark. Cheerful."],
          effects: {
            bond: 1, reputation: { kind: 1 }, flag: "nix-act4", flag2: "nix-is-the-crowd",
            callback: "nix-accepted-hunger",
          },
        },
        {
          text: "Hunger sells tickets. Never apologize for it.",
          tone: "greedy",
          reply: ["“See? You get it. Saturday’s already half sold.”"],
          effects: {
            bond: 1, reputation: { greedy: 1 }, flag: "nix-act4", flag2: "nix-is-the-crowd",
            attitude: { humor: 1 }, callback: "nix-accepted-hunger",
          },
        },
      ],
    },
    {
      id: "tavern-act4-puzzle",
      character: "tavern",
      priority: 110,
      once: true,
      when: {
        requireFlags: ["act4", "glove-slip"],
        requireClue: "left-glove",
      },
      lines: [
        "Mara closes the back room. One clean glass. No smile.",
        "“Drunk elites talk. Felix’s palace deal. The left glove that never comes off. The prisoner who tore a cuff and taught that salute.”",
        "Taps the glass. “Same scar. Same Chair. You’re walking into a hand-me-down.”",
      ],
      choices: [
        {
          text: "Write it soft. Don’t name him out loud.",
          tone: "pragmatic",
          reply: ["“Nicknames only. House rule. Truth without the death warrant.”"],
          effects: {
            bond: 1, reputation: { pragmatic: 1 }, flag: "mara-act4", flag2: "mission-tavern-act4",
            clue: "first-legend-glove", callback: "mara-puzzle-done",
          },
        },
        {
          text: "Felix and the Chair are the same hustle.",
          tone: "defiant",
          reply: ["“Different coats. Same purse. Watch your back after the payout.”"],
          effects: {
            bond: 1, reputation: { defiant: 1 }, flag: "mara-act4", flag2: "mission-tavern-act4",
            clue: "first-legend-glove", flag3: "bookie-suspect", attitude: { spite: 1 },
            callback: "mara-puzzle-done",
          },
        },
        {
          text: "Keep the district breathing while I climb.",
          tone: "kind",
          reply: ["“I’ll keep pouring for the useful drunks.”"],
          effects: {
            bond: 1, reputation: { kind: 1 }, flag: "mara-act4", flag2: "mission-tavern-act4",
            clue: "first-legend-glove", attitude: { mercy: 1 }, callback: "mara-puzzle-done",
          },
        },
        {
          text: "Intel like that sells upstairs.",
          tone: "greedy",
          reply: ["Her look could cut silk. “It sells here first. Then you survive.”"],
          effects: {
            bond: 1, reputation: { greedy: 1 }, flag: "mara-act4", flag2: "mission-tavern-act4",
            clue: "first-legend-glove", callback: "mara-puzzle-done",
          },
        },
      ],
    },
    {
      id: "tavern-act4-puzzle-soft",
      character: "tavern",
      priority: 108,
      once: true,
      when: {
        requireFlags: ["act4"],
        forbidFlag: "mara-act4",
        forbidFlags: ["glove-slip"],
      },
      lines: [
        "Mara leans in. “Street’s loud. Felix is louder.”",
        "“I’m still missing one drunk’s sentence about the left glove — but the pattern’s already ugly: palace deal, that old salute, a Chair that likes mirrors.”",
        "“Bring me the rest. Or survive long enough for another official to get stupid.”",
      ],
      choices: [
        {
          text: "I’ll get you the glove rumor.",
          tone: "pragmatic",
          reply: ["“Bottle and a stunt. You know the rent.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, flag: "mission-tavern-act4" },
        },
        {
          text: "Felix first. Then the glove.",
          tone: "defiant",
          reply: ["“Both. Order’s your problem.”"],
          effects: { bond: 1, reputation: { defiant: 1 }, flag: "mission-tavern-act4", flag2: "bookie-suspect" },
        },
        {
          text: "Keep the quiet version ready for me.",
          tone: "kind",
          reply: ["“Always.”"],
          effects: { bond: 1, reputation: { kind: 1 }, flag: "mission-tavern-act4" },
        },
      ],
    },
    {
      id: "bookie-act4-the-fix",
      character: "bookie",
      priority: 120,
      once: true,
      when: { requireFlags: ["act4"], forbidFlag: "felix-fix-accepted" },
      lines: [
        "Felix looks illegally rich. Silk that knows senators.",
        "“Big job. You lose pretty. Crowd screams blood. My friend upstairs — {leaderNick} — demands mercy. Per our deal.”",
        "“The Chair sealed your reprieve before the bell. Lose and the guards carry you to Livia, even if every thumb points down. Win and you tear up my payout.”",
      ],
      choices: [
        {
          text: "Lock it. I’ll fall when you say.",
          tone: "greedy",
          reply: [
            "Felix’s smile could fund a villa. “Lock it at my desk before the bell. Lose on purpose. Look wounded. Cash ugly.”",
          ],
          effects: {
            bond: 1, reputation: { greedy: 1 }, flag: "felix-fix-accepted", flag2: "mission-bookie-act4",
            felixFixAccept: true, attitude: { humor: 1 },
          },
        },
        {
          text: "Mercy from upstairs. What’s the catch?",
          tone: "pragmatic",
          reply: [
            "“Catch is trust. Also denarii. Lock it at my desk, fall pretty, collect. Catch comes later — like all good catches.”",
          ],
          effects: {
            bond: 1, reputation: { pragmatic: 1 }, flag: "felix-fix-accepted", flag2: "mission-bookie-act4",
            felixFixAccept: true, flag3: "bookie-suspect",
          },
        },
        {
          text: "Don’t sell me with the wine.",
          tone: "defiant",
          reply: [
            "“Wouldn’t dream — unless the dream pays triple. Lock it. Fall. Live. Get paid.”",
          ],
          effects: {
            reputation: { defiant: 1 }, flag: "felix-fix-accepted", flag2: "mission-bookie-act4",
            felixFixAccept: true, flag3: "bookie-suspect", attitude: { spite: 1 },
          },
        },
        {
          text: "If the district eats, I’m in.",
          tone: "kind",
          reply: [
            "“…Unexpected. Still take the purse.” He taps the slate. “Lock it before the bell.”",
          ],
          effects: {
            bond: 1, reputation: { kind: 1 }, flag: "felix-fix-accepted", flag2: "mission-bookie-act4",
            felixFixAccept: true,
          },
        },
      ],
    },
    {
      id: "bookie-act4-betrayal",
      character: "bookie",
      priority: 125,
      once: true,
      when: {
        requireFlags: ["act4", "act4-fix-done", "house-cap-lifted"],
        forbidFlag: "felix-betrayed",
      },
      lines: [
        "Felix has a new coat that smells like palace perfume and wet ink.",
        "“Payday landed. Cap’s dead. You’re flush. I’m untouchable.” He doesn’t bother whispering.",
        "He buffs a ring on his sleeve. “Crown bout’s coming. The Chair and I have a different arrangement now.”",
        "“Don’t look shocked. Shock is for people who can’t count. See you from whichever box pays better.”",
      ],
      choices: [
        {
          text: "You sold me upstairs.",
          tone: "defiant",
          reply: ["“Sold is harsh. Leased. With options.” He bows like a senator."],
          effects: {
            reputation: { defiant: 1 }, flag: "felix-betrayed", flag2: "act5-trap-set",
            felixBetray: true, attitude: { spite: 1 }, clue: "felix-fix",
          },
        },
        {
          text: "The leash goes both ways. Remember that.",
          tone: "pragmatic",
          reply: ["“Cute threat. Save it for the Crown.” His rings flash."],
          effects: {
            reputation: { pragmatic: 1 }, flag: "felix-betrayed", flag2: "act5-trap-set",
            felixBetray: true, clue: "felix-fix", bond: 1,
          },
        },
        {
          text: "Enjoy the silk. The pit remembers.",
          tone: "kind",
          reply: ["He almost flinches. Almost. “Expensive soft.”"],
          effects: {
            reputation: { kind: 1 }, flag: "felix-betrayed", flag2: "act5-trap-set",
            felixBetray: true, clue: "felix-fix", attitude: { mercy: 1 },
          },
        },
        {
          text: "I’ll buy your stall back with interest.",
          tone: "greedy",
          reply: ["“That’s the spirit. Competition is healthy.”"],
          effects: {
            reputation: { greedy: 1 }, flag: "felix-betrayed", flag2: "act5-trap-set",
            felixBetray: true, clue: "felix-fix", attitude: { humor: 1 },
          },
        },
      ],
    },

    /* ========== ACT IV — Reactive town barks ========== */
    {
      id: "react-act4-kaeso-hope",
      character: "smith",
      priority: 95,
      once: false,
      when: { requireFlags: ["act4", "kaeso-finale-forged"], afterWin: true, cooldown: 1 },
      lines: [
        "Kaeso’s hammer lands clean. “You’re still alive. Good. That blade isn’t for a corpse.”",
      ],
      choices: [
        {
          text: "Keep the fire. I’m not done.",
          tone: "defiant",
          reply: ["“Spite first. Tools later.”"],
          effects: { reputation: { defiant: 1 }, clearBout: true },
        },
        {
          text: "Keep the hinge hook empty a little longer.",
          tone: "kind",
          reply: ["He almost smiles. Wipes his hands on the apron."],
          effects: { reputation: { kind: 1 }, bond: 1, clearBout: true },
        },
      ],
    },
    {
      id: "react-act4-livia-fix",
      character: "healer",
      priority: 95,
      once: false,
      when: { requireFlags: ["act4"], lastBet: "dive", runMin: 1 },
      lines: [
        "Livia doesn’t look surprised. “Pretty fall. Ugly purse. Clinic’s ready for whoever the fallout hits.”",
      ],
      choices: [
        {
          text: "Keep the worst off your floor.",
          tone: "kind",
          reply: ["“That’s the deal.”"],
          effects: { reputation: { kind: 1 }, clearBet: true },
        },
        {
          text: "Rome’s still taking its cut.",
          tone: "pragmatic",
          reply: ["“Always. We feed it less tonight.”"],
          effects: { reputation: { pragmatic: 1 }, clearBet: true },
        },
      ],
    },
    {
      id: "react-act4-bran-pressure",
      character: "yard",
      priority: 95,
      once: false,
      when: { requireFlags: ["act4", "bran-act4"], afterWin: true, cooldown: 1, forbidFlag: "bran-away" },
      lines: [
        "Bran squints at your stance. “Still standing. Still not asking me about politics. Perfect.”",
      ],
      choices: [
        {
          text: "Sundial still evil?",
          tone: "kind",
          reply: ["“Eternal. Go rest.”"],
          effects: { reputation: { kind: 1 }, clearBout: true },
        },
        {
          text: "Shift’s not over yet.",
          tone: "pragmatic",
          reply: ["“Neither is mine. Shoo.”"],
          effects: { reputation: { pragmatic: 1 }, clearBout: true },
        },
      ],
    },
    {
      id: "react-act4-nix-cheer",
      character: "market",
      priority: 95,
      once: false,
      when: { requireFlags: ["act4", "nix-is-the-crowd"], afterWin: true, cooldown: 1 },
      lines: [
        "Nix claps until his palms sting. “Did you hear that third roar? I timed it. Perfect.”",
      ],
      choices: [
        {
          text: "Stay in the front row.",
          tone: "greedy",
          reply: ["“Already booked through next week.”"],
          effects: { reputation: { greedy: 1 }, clearBout: true },
        },
        {
          text: "Keep cheering like that.",
          tone: "pragmatic",
          reply: ["“Wasn’t planning to stop.”"],
          effects: { reputation: { pragmatic: 1 }, clearBout: true },
        },
      ],
    },
    {
      id: "react-act4-mara-deal",
      character: "tavern",
      priority: 95,
      once: false,
      when: { requireFlags: ["act4", "felix-fix-accepted"], cooldown: 1 },
      lines: [
        "Mara pours half a finger. “Felix’s deal smells like palace wine. I’m keeping the receipt.”",
      ],
      choices: [
        {
          text: "Write it down. Don’t dress it up.",
          tone: "pragmatic",
          reply: ["“House rule.”"],
          effects: { reputation: { pragmatic: 1 }, bond: 1 },
        },
        {
          text: "If he sells me, you toast first.",
          tone: "defiant",
          reply: ["“I’ll toast. Then I’ll help you collect.”"],
          effects: { reputation: { defiant: 1 }, flag: "bookie-suspect" },
        },
      ],
    },
    {
      id: "react-act4-felix-cap",
      character: "bookie",
      priority: 96,
      once: false,
      when: { requireFlags: ["act4", "house-cap-lifted"], lastBet: "won", cooldown: 1 },
      lines: [
        "Felix fans himself with a high-roller ticket. “Cap’s dead. You’re finally interesting to my jewelry.”",
      ],
      choices: [
        {
          text: "Raise my line, then.",
          tone: "greedy",
          reply: ["“Now we’re speaking palace.”"],
          effects: { reputation: { greedy: 1 }, clearBet: true },
        },
        {
          text: "Don’t get comfortable in that coat.",
          tone: "defiant",
          reply: ["“Comfort is a fee. I charge it.”"],
          effects: { reputation: { defiant: 1 }, clearBet: true },
        },
      ],
    },

    /* ========== ACT V · THE CROWN — Rigged Executioner + two-phase Varro + accession ========== */
    {
      id: "leader-act5-reveal",
      character: "leader",
      priority: 210,
      once: true,
      scene: "colosseum",
      stageClass: "crown-stage",
      when: { requireFlags: ["act5", "act5-varro-revealing"], forbidFlag: "act5-varro-phase2" },
      lines: [
        "He does not fall. The empty bar hangs. The arena goes dead silent.",
        "Slowly — ceremony, not theater — he peels the gilded left glove from his hand.",
        "Underneath: a jagged torn-shackle scar carved through the prisoner brand. He raises that left hand toward the stands — your Q salute.",
        "“Twenty years. Twenty years since anyone in this city has spoken my name. They called me a prisoner. Then a gladiator. Then a legend. And when I finally won my freedom… they gave me a crown.”",
        "“My name is Varro. And once, I was you.”",
      ],
      choices: [
        {
          text: "…",
          tone: "grit",
          reply: [
            "The health bar refills. The name on the High Box board burns new letters.",
            "VARRO — THE FIRST LEGEND. The stands find their throat: VAR-RO. VAR-RO. VAR-RO.",
          ],
          effects: {
            reputation: { defiant: 1 }, attitude: { spite: 1 },
            flag: "crown-scar-revealed", flag2: "leader-named", flag3: "act5-varro-phase2",
            clue: "torn-shackle", crownScar: true,
          },
        },
      ],
    },
    {
      id: "leader-act5-accession",
      character: "leader",
      priority: 205,
      once: true,
      scene: "grandstand",
      stageClass: "crown-stage",
      when: { requireFlags: ["act5", "act5-varro-defeated"], forbidFlag: "crown-taken" },
      lines: [
        "He stays on one knee in the sand. Gilded glove already off. Torn-shackle scar bare.",
        "“I hope you're stronger than I was.”",
        "He glances toward the cheap seats. “There’s a dealer down there who never misses a bout. He’s not wrong about what they want.”",
        "“Every fighter who sits here says the same thing. End the pit. Spare the district. Feed the clinic.”",
        "“Then the stands go quiet. Then the Empire asks where its sand-tax went. Then someone burns a street to make the point.”",
        "He steps aside from the Chair. “Take it. Mean well. See what morning brings.”",
      ],
      choices: [
        {
          text: "I’ll end it. Watch me.",
          tone: "defiant",
          reply: [
            "You sit. The marble is cold under your palms.",
            "For one breath the district feels solvable.",
            "Then the roar from below arrives — hungry, unpaid, on time.",
            "Varro almost smiles. “There. You heard it. Keep the sand wet, or watch Rome burn the street that raised you.”",
          ],
          effects: {
            reputation: { defiant: 1 }, flag: "crown-taken", flag2: "act5-crowned",
            crownAscend: true, clue: "the-crown", attitude: { spite: 1 },
          },
        },
        {
          text: "Tell me the numbers. Not the poetry.",
          tone: "pragmatic",
          reply: [
            "You sit. He lists quotas like a clerk: senators, riots if the sand goes quiet, blades by morning.",
            "The Chair fits.",
            "“Enforce it,” Varro says. “Or someone crueler will.”",
          ],
          effects: {
            reputation: { pragmatic: 1 }, flag: "crown-taken", flag2: "act5-crowned",
            crownAscend: true, clue: "the-crown",
          },
        },
        {
          text: "I’ll keep the worst off the people I love.",
          tone: "kind",
          reply: [
            "You sit. You already know which doors you’ll protect first — and which you’ll feed.",
            "Varro nods once. “That’s how I started. See how long it lasts.”",
          ],
          effects: {
            reputation: { kind: 1 }, flag: "crown-taken", flag2: "act5-crowned",
            crownAscend: true, clue: "the-crown", attitude: { mercy: 1 },
          },
        },
        {
          text: "I’ll collect. Someone has to.",
          tone: "greedy",
          reply: [
            "You sit. The purse math is already writing itself.",
            "Varro steps back into shadow. “Then you already understand. Collect.”",
          ],
          effects: {
            reputation: { greedy: 1 }, flag: "crown-taken", flag2: "act5-crowned",
            crownAscend: true, clue: "the-crown", attitude: { humor: 1 },
          },
        },
      ],
    },
    {
      id: "leader-act5-crown",
      character: "leader",
      priority: 200,
      once: true,
      scene: "grandstand",
      stageClass: "crown-stage",
      /* Legacy / dialogue-only path — combat finale sets act5-varro-defeated instead. */
      when: { requireFlags: ["act5"], forbidFlags: ["crown-scar-revealed", "act5-varro-defeated"] },
      lines: [
        "Empty High Box. Then he’s simply there — closer than rumor allowed.",
        "“You’ve worn every nickname they gave me,” he says. “High Box. Crown. Chair. Pale Man. None of them were mine.”",
        "He raises the gilded left glove. Starts to pull it off.",
      ],
      choices: [
        {
          text: "Show me what’s under the gold.",
          tone: "defiant",
          reply: [],
          effects: {
            reputation: { defiant: 1 }, attitude: { spite: 1 },
            flag: "crown-scar-revealed", flag2: "leader-named",
            clue: "torn-shackle", crownScar: true,
          },
          followUp: {
            lines: [
              "The glove hits the marble. Underneath: an iron chain brand, split by a jagged tear — the cuff ripped free before a Crown fight twenty years ago.",
              "“I was that prisoner,” he says. No theater. “I tore the cuff. The stands copied the salute. Then I took the Chair.”",
              "“My name is Varro. And once, I was you.”",
            ],
            choices: [
              {
                text: "You became the thing that owned you.",
                tone: "defiant",
                reply: [],
                effects: {
                  reputation: { defiant: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  clue: "torn-shackle", crownScar: true, attitude: { spite: 1 },
                },
                followUp: {
                  id: "leader-act5-truth",
                  lines: [
                    "Varro doesn’t flinch. “Every fighter who sits here says the same thing. End the pit. Spare the district. Feed the clinic.”",
                    "“Then the stands go quiet. Then the Empire asks where its sand-tax went. Then someone burns a street to make the point.”",
                    "He glances toward the cheap seats. “There’s a dealer down there who never misses a bout. He’s not wrong about what they want.”",
                    "He steps aside from the Chair. “Take it. Mean well. See what morning brings.”",
                  ],
                  choices: [
                    {
                      text: "I’ll end it. Watch me.",
                      tone: "defiant",
                      reply: [
                        "You sit. The marble is cold under your palms.",
                        "For one breath the district feels solvable.",
                        "Then the roar from below arrives — hungry, unpaid, on time.",
                        "Varro almost smiles. “There. You heard it. Keep the sand wet, or watch Rome burn the street that raised you.”",
                      ],
                      effects: {
                        reputation: { defiant: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown", attitude: { spite: 1 },
                      },
                    },
                    {
                      text: "Tell me the numbers. Not the poetry.",
                      tone: "pragmatic",
                      reply: [
                        "You sit. He lists quotas like a clerk: senators, riots if the sand goes quiet, blades by morning.",
                        "The Chair fits.",
                        "“Enforce it,” Varro says. “Or someone crueler will.”",
                      ],
                      effects: {
                        reputation: { pragmatic: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                    {
                      text: "I’ll keep the worst off the people I love.",
                      tone: "kind",
                      reply: [
                        "You sit. You already know which doors you’ll protect first — and which you’ll feed.",
                        "Varro nods once. “That’s how I started. See how long it lasts.”",
                      ],
                      effects: {
                        reputation: { kind: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown", attitude: { mercy: 1 },
                      },
                    },
                    {
                      text: "If the Chair pays, I’ll wear it.",
                      tone: "greedy",
                      reply: [
                        "You sit. Gold looks different from up here — heavier, quieter, already spent.",
                        "The stands cheer the shape of a King.",
                        "Varro steps back into shadow. “Then you already understand. Collect.”",
                      ],
                      effects: {
                        reputation: { greedy: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown", attitude: { humor: 1 },
                      },
                    },
                  ],
                },
              },
              {
                text: "Same scar. Twenty years. Same trap.",
                tone: "pragmatic",
                reply: [],
                effects: {
                  reputation: { pragmatic: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  clue: "torn-shackle", crownScar: true,
                },
                followUp: {
                  id: "leader-act5-truth-b",
                  lines: [
                    "“Correct,” Varro says. “The stands starve without blood. The Empire taxes sand. Fighters who take the Chair learn the same lesson.”",
                    "“The pit doesn’t end. It changes the face in the High Box.”",
                    "He yields the rail. “Sit. Mean it. Then keep the sand wet.”",
                  ],
                  choices: [
                    {
                      text: "I’ll break the pattern.",
                      tone: "defiant",
                      reply: [
                        "You take the Chair.",
                        "Varro: “They all say that. Then morning’s prisoner blades come due.”",
                      ],
                      effects: {
                        reputation: { defiant: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                    {
                      text: "I see the trap. I’ll sit anyway.",
                      tone: "pragmatic",
                      reply: [
                        "You sit.",
                        "The district below keeps breathing because the sand stays wet.",
                      ],
                      effects: {
                        reputation: { pragmatic: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                    {
                      text: "I’ll try to close fewer doors.",
                      tone: "kind",
                      reply: [
                        "You sit.",
                        "Varro leaves you with the roar and a stack of warrants.",
                      ],
                      effects: {
                        reputation: { kind: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown", attitude: { mercy: 1 },
                      },
                    },
                    {
                      text: "Fine. Show me the ledgers.",
                      tone: "greedy",
                      reply: [
                        "You sit. The ledgers are already open.",
                        "Blood is what’s counted. Everything else is a margin note.",
                      ],
                      effects: {
                        reputation: { greedy: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                  ],
                },
              },
              {
                text: "Varro. I’ll remember the name.",
                tone: "kind",
                reply: [],
                effects: {
                  reputation: { kind: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  clue: "torn-shackle", crownScar: true, attitude: { mercy: 1 },
                },
                followUp: {
                  id: "leader-act5-truth-c",
                  lines: [
                    "Something like gratitude flickers — then dies. “Don’t. Names don’t last up here.”",
                    "“Rome needs blood. The Empire razes districts that forget. Take the seat. Keep what you can of the people you love — and feed the rest to the sand.”",
                  ],
                  choices: [
                    {
                      text: "I won’t become you.",
                      tone: "defiant",
                      reply: [
                        "You sit. The promise sounds loud in an empty box.",
                        "Varro: “Neither did I.”",
                      ],
                      effects: {
                        reputation: { defiant: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                    {
                      text: "I’ll take the weight. Eyes open.",
                      tone: "pragmatic",
                      reply: [
                        "You sit. Eyes open still sign the morning blade order.",
                        "The warrants don’t need your enthusiasm. Only your hand.",
                      ],
                      effects: {
                        reputation: { pragmatic: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                    {
                      text: "I’ll protect who I can.",
                      tone: "kind",
                      reply: [
                        "You sit. Protection becomes a short list.",
                        "Varro leaves without a blessing. The stands do not notice.",
                      ],
                      effects: {
                        reputation: { kind: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown", attitude: { mercy: 1 },
                      },
                    },
                    {
                      text: "If I’m King, I collect.",
                      tone: "greedy",
                      reply: [
                        "You sit. Collection starts with the roar.",
                        "Varro: “Then you’re already useful.”",
                      ],
                      effects: {
                        reputation: { greedy: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                  ],
                },
              },
              {
                text: "So the First Legend sold out. Figures.",
                tone: "greedy",
                reply: [],
                effects: {
                  reputation: { greedy: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  clue: "torn-shackle", crownScar: true, attitude: { humor: 1 },
                },
                followUp: {
                  id: "leader-act5-truth-d",
                  lines: [
                    "“Sold in,” Varro corrects. “Rome pays in blood. Sit down.”",
                    "“Every soft King learns the hard price. Faster if they’re clever.”",
                  ],
                  choices: [
                    {
                      text: "I’ll rewrite what Rome pays for.",
                      tone: "defiant",
                      reply: [
                        "You sit.",
                        "The ledgers do not rewrite. They revise you.",
                      ],
                      effects: {
                        reputation: { defiant: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                    {
                      text: "Margins and mercy. I’ll balance both.",
                      tone: "pragmatic",
                      reply: [
                        "You sit.",
                        "Varro steps away. Your problem now.",
                      ],
                      effects: {
                        reputation: { pragmatic: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                    {
                      text: "Still going to try to be decent.",
                      tone: "kind",
                      reply: [
                        "You sit.",
                        "The stands cheer volume. They don’t cheer kindness.",
                      ],
                      effects: {
                        reputation: { kind: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                    {
                      text: "Fine. Where’s the purse from here?",
                      tone: "greedy",
                      reply: [
                        "You sit. The purse is the district’s pulse.",
                        "Varro: “Don’t spend it all on hinges.”",
                      ],
                      effects: {
                        reputation: { greedy: 1 }, flag: "crown-taken", flag2: "act5-crowned",
                        crownAscend: true, clue: "the-crown",
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
        {
          text: "No speeches. Just the scar.",
          tone: "pragmatic",
          reply: [],
          effects: {
            reputation: { pragmatic: 1 },
            flag: "crown-scar-revealed", flag2: "leader-named",
            clue: "torn-shackle", crownScar: true,
          },
          followUp: {
            lines: [
              "The glove drops. Torn-shackle scar through an iron chain brand. Prisoner cuff, ripped free.",
              "“Varro,” he says. “That was my name when I still thought winning meant leaving.”",
              "“It doesn’t. Sit.”",
            ],
            choices: [
              {
                text: "I sit. I mean to end this.",
                tone: "defiant",
                reply: [
                  "The Chair accepts you without argument.",
                  "Morning’s blade order is already on the table.",
                ],
                effects: {
                  reputation: { defiant: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
              {
                text: "I sit with my eyes open.",
                tone: "pragmatic",
                reply: [
                  "You sit. The roar does not care about your eyes.",
                  "Varro: “Good. Blind Kings break faster.”",
                ],
                effects: {
                  reputation: { pragmatic: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
              {
                text: "I sit. I’ll spare who I can.",
                tone: "kind",
                reply: [
                  "You sit. Sparing becomes a short list.",
                  "The rest of the list is blood.",
                ],
                effects: {
                  reputation: { kind: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown", attitude: { mercy: 1 },
                },
              },
              {
                text: "I sit. Pay me in power.",
                tone: "greedy",
                reply: [
                  "You sit. Power arrives as paperwork and screaming.",
                  "Varro fades. The High Box has a new silhouette.",
                ],
                effects: {
                  reputation: { greedy: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
            ],
          },
        },
        {
          text: "I’ve bled for this street. Don’t lecture me.",
          tone: "kind",
          reply: [],
          effects: {
            reputation: { kind: 1 }, attitude: { mercy: 1 },
            flag: "crown-scar-revealed", flag2: "leader-named",
            clue: "torn-shackle", crownScar: true,
          },
          followUp: {
            lines: [
              "He pulls the glove. The scar. The brand. He sets the gold aside.",
              "“Varro,” he says. “I’m not lecturing. I’m handing you the bill.”",
              "“Take the Chair. Love them. Feed the sand anyway.”",
            ],
            choices: [
              {
                text: "I’ll find another way.",
                tone: "defiant",
                reply: ["You sit. The warrants on the rail do not negotiate."],
                effects: {
                  reputation: { defiant: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
              {
                text: "I heard the bill. I’m sitting.",
                tone: "pragmatic",
                reply: ["You sit. The bill does not negotiate."],
                effects: {
                  reputation: { pragmatic: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
              {
                text: "I’ll pay it as gently as I can.",
                tone: "kind",
                reply: ["You sit. Gentle is still payment."],
                effects: {
                  reputation: { kind: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
              {
                text: "At least the Chair has a view.",
                tone: "greedy",
                reply: ["You sit. The view is other people’s funerals."],
                effects: {
                  reputation: { greedy: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
            ],
          },
        },
        {
          text: "If you’re yielding, I’ll take the inventory.",
          tone: "greedy",
          reply: [],
          effects: {
            reputation: { greedy: 1 },
            flag: "crown-scar-revealed", flag2: "leader-named",
            clue: "torn-shackle", crownScar: true,
          },
          followUp: {
            lines: [
              "Glove off. Scar through the brand. He names himself Varro and sets the gold aside.",
              "“Crowd. Empire. Sand-tax. Same numbers I inherited.”",
              "“Your move.”",
            ],
            choices: [
              {
                text: "I’ll audit every warrant on that rail.",
                tone: "defiant",
                reply: ["You sit. Audits don’t stop the roar."],
                effects: {
                  reputation: { defiant: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
              {
                text: "Numbers first. Mercy later.",
                tone: "pragmatic",
                reply: ["You sit. Later gets shorter every morning."],
                effects: {
                  reputation: { pragmatic: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
              {
                text: "I’ll still try to be better than you.",
                tone: "kind",
                reply: ["You sit. The stands do not keep that score."],
                effects: {
                  reputation: { kind: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
              {
                text: "Crown me. Let’s count.",
                tone: "greedy",
                reply: ["You sit. Counting begins with blades by morning."],
                effects: {
                  reputation: { greedy: 1 }, flag: "crown-scar-revealed", flag2: "leader-named",
                  flag3: "crown-taken", crownScar: true, crownAscend: true,
                  clue: "torn-shackle", clue2: "the-crown",
                },
              },
            ],
          },
        },
      ],
    },

    {
      id: "bookie-act5-judgment",
      character: "bookie",
      priority: 190,
      once: true,
      when: { requireFlags: ["act5-crowned"], forbidFlag: "felix-fate-done" },
      lines: [
        "Felix is dragged into the High Box light looking smaller without an audience that owes him money.",
        "Silk ruined. Rings confiscated. The smile tries to negotiate and finds no market.",
        "“My King,” he tries. “That dive made you rich enough to sit there. That’s partnership.”",
        "He waits. The stands lean in for a verdict.",
      ],
      choices: [
        {
          text: "Throw him in the pit. Laugh from the Box.",
          tone: "defiant",
          reply: [
            "Felix’s gold hits the marble in a cheap rain. The stands love a bookie who can’t buy a call.",
            "He lasts less than a prayer. You do not look away.",
            "The stall will need a new face. Someone hungrier. Someone who never met you.",
          ],
          effects: {
            reputation: { defiant: 1 }, flag: "felix-fate-done", flag2: "felix-fate-pit",
            felixFatePit: true, clue: "felix-fate", attitude: { spite: 1 },
          },
        },
        {
          text: "Zero him out. Keep him on a short leash.",
          tone: "pragmatic",
          reply: [
            "You strip him to chalk dust and a collar of debt.",
            "“Run my books,” you say. “Badly, and the pit still has a vacancy.”",
            "Felix bows. Bitter. Useful. Alive.",
          ],
          effects: {
            reputation: { pragmatic: 1 }, flag: "felix-fate-done", flag2: "felix-fate-leash",
            felixFateLeash: true, clue: "felix-fate",
          },
        },
        {
          text: "Spare him. Broke. No silk. No speeches.",
          tone: "kind",
          reply: [
            "You leave him breathing and penniless.",
            "He will hustle again — smaller, meaner, under your shadow.",
          ],
          effects: {
            reputation: { kind: 1 }, flag: "felix-fate-done", flag2: "felix-fate-zero",
            felixFateZero: true, clue: "felix-fate", attitude: { mercy: 1 },
          },
        },
        {
          text: "Make him pay the house back with interest — then leash him.",
          tone: "greedy",
          reply: [
            "You audit his rings into the Crown purse and pin him to the desk.",
            "“Profit for me. Survival for you. Betray me again and we skip to the pit.”",
            "Felix understands markets. He understands this one.",
          ],
          effects: {
            reputation: { greedy: 1 }, flag: "felix-fate-done", flag2: "felix-fate-leash",
            felixFateLeash: true, clue: "felix-fate", attitude: { humor: 1 },
          },
        },
      ],
    },

    {
      id: "smith-act5-heartbreak",
      character: "smith",
      priority: 180,
      once: true,
      when: { requireFlags: ["act5-crowned", "felix-fate-done"], forbidFlag: "ending-kaeso" },
      lines: [
        "Kaeso is already at the forge when the decree arrives — twenty fresh prisoner blades by morning.",
        "He reads it twice. Folds it once. Sets it on the workbench he cleared for hinges.",
        "He looks at the empty peg on the wall, then at you.",
        "“You were supposed to end it.”",
      ],
      choices: [
        {
          text: "Rome will burn us if the sand goes quiet.",
          tone: "pragmatic",
          reply: [
            "He nods once.",
            "“Then don’t ask me to believe again.” He picks up the hammer and starts on the first blade.",
          ],
          effects: { reputation: { pragmatic: 1 }, flag: "ending-kaeso", endingKaeso: true, bond: -1 },
        },
        {
          text: "I meant to. The warrant didn’t ask what I meant.",
          tone: "kind",
          reply: [
            "Kaeso’s mouth twists. Almost a laugh. Almost.",
            "“I forged you a blade. You forged me a quota.” He turns back to the iron. “Go be King somewhere I can’t see.”",
          ],
          effects: { reputation: { kind: 1 }, flag: "ending-kaeso", endingKaeso: true, attitude: { mercy: 1 } },
        },
        {
          text: "Spite kept me alive. It doesn’t forge plowshares.",
          tone: "defiant",
          reply: [
            "“Then stop pretending you came for my son.”",
            "The bellows groan. Twenty blades by morning. He will make them.",
          ],
          effects: { reputation: { defiant: 1 }, flag: "ending-kaeso", endingKaeso: true, attitude: { spite: 1 } },
        },
        {
          text: "You’ll be paid well. Best steel in Rome.",
          tone: "greedy",
          reply: [
            "Kaeso stares through you. “Pay doesn’t put dust back on a bench.”",
            "He takes the order. He does not take your hand.",
          ],
          effects: { reputation: { greedy: 1 }, flag: "ending-kaeso", endingKaeso: true },
        },
      ],
    },

    {
      id: "healer-act5-patients",
      character: "healer",
      priority: 175,
      once: true,
      when: { requireFlags: ["act5-crowned", "felix-fate-done"], forbidFlag: "ending-livia" },
      lines: [
        "Livia does not look surprised. Same tired eyes as the night she restocked linen for weather that never broke.",
        "“King,” she says, testing the word like a bad suture.",
        "She meets your eyes. No flinch. “Keep the worst of it off my patients. That’s the ask.”",
      ],
      choices: [
        {
          text: "I’ll keep the clinic off the quota sheets.",
          tone: "kind",
          reply: ["“Good. Bring bodies when you can spare them living.” She turns back to the bandage roll."],
          effects: { reputation: { kind: 1 }, flag: "ending-livia", endingLivia: true, bond: 1, attitude: { mercy: 1 } },
        },
        {
          text: "I’ll try. Triage is still triage.",
          tone: "pragmatic",
          reply: ["“Honest. I can work with honest.”"],
          effects: { reputation: { pragmatic: 1 }, flag: "ending-livia", endingLivia: true, bond: 1 },
        },
        {
          text: "Rome still owns your debt. I’ll lean on it.",
          tone: "defiant",
          reply: ["“Lean carefully. My floor fills either way.”"],
          effects: { reputation: { defiant: 1 }, flag: "ending-livia", endingLivia: true },
        },
        {
          text: "The clinic stays open if it stays useful.",
          tone: "greedy",
          reply: ["“Useful is fine. I’ll take open.”"],
          effects: { reputation: { greedy: 1 }, flag: "ending-livia", endingLivia: true },
        },
      ],
    },

    {
      id: "yard-act5-promote",
      character: "yard",
      priority: 175,
      once: true,
      when: {
        requireFlags: ["act5-crowned", "felix-fate-done"],
        forbidFlag: "ending-bran",
        forbidFlags: ["bran-away"],
      },
      lines: [
        "Bran leans on the spear rack like the sundial still owes him money.",
        "“So you’re the Chair now,” he says. Clocked-in.",
        "“I don’t do politics. I do shift length. Wife. Kids. Coast if the gods allow.”",
        "He glances at the sundial. “You needing something, or just showing the new coat?”",
      ],
      choices: [
        {
          text: "Personal guard. Steady pay. Go home alive.",
          tone: "kind",
          reply: [
            "Bran blinks. Then something rare: a real smile.",
            "“That’s… actually good.” He salutes wrong on purpose. “My kid’ll take the Yard someday. Tell him the sundial’s evil.”",
          ],
          effects: {
            reputation: { kind: 1 }, flag: "ending-bran", flag2: "bran-promoted",
            endingBran: true, bond: 1, attitude: { mercy: 1 },
          },
        },
        {
          text: "Promote him. I need someone steady who shows up.",
          tone: "pragmatic",
          reply: [
            "“I can do steady.” He nods. “Personal guard. Fine. Kids eat. Wife sleeps. I can live with that.”",
          ],
          effects: {
            reputation: { pragmatic: 1 }, flag: "ending-bran", flag2: "bran-promoted",
            endingBran: true, bond: 1,
          },
        },
        {
          text: "You earned an easy post. Take it.",
          tone: "defiant",
          reply: [
            "“Easy’s relative.” He shrugs. “Still better than glory. Glory was empty. This pays.”",
          ],
          effects: {
            reputation: { defiant: 1 }, flag: "ending-bran", flag2: "bran-promoted",
            endingBran: true,
          },
        },
        {
          text: "Guard the Crown. I’ll fund the coast twice over.",
          tone: "greedy",
          reply: [
            "“Now you’re speaking my language — which is nap schedules.” He accepts without theater.",
          ],
          effects: {
            reputation: { greedy: 1 }, flag: "ending-bran", flag2: "bran-promoted",
            endingBran: true, bond: 1,
          },
        },
      ],
    },

    {
      id: "market-act5-cheer",
      character: "market",
      priority: 170,
      once: true,
      when: { requireFlags: ["act5-crowned", "felix-fate-done"], forbidFlag: "ending-nix" },
      lines: [
        "Nix is already chalking tomorrow’s bracket on a shutter, stool parked by the rail.",
        "“Pit keeps going,” he says, delighted. “I knew you’d keep the sand wet. Or the Chair would teach you.”",
        "He turns to the alley and raises both arms. The first roar answers like it was waiting on a cue.",
        "“Front row’s mine. Welcome to the job.”",
      ],
      choices: [
        {
          text: "Keep them loud.",
          tone: "pragmatic",
          reply: ["“Wasn’t planning to stop.” He starts the next chant."],
          effects: { reputation: { pragmatic: 1 }, flag: "ending-nix", endingNix: true, bond: 1 },
        },
        {
          text: "Don’t pretend this is friendship.",
          tone: "defiant",
          reply: ["“It isn’t. It’s Saturday.” He keeps cheering anyway."],
          effects: { reputation: { defiant: 1 }, flag: "ending-nix", endingNix: true },
        },
        {
          text: "Lead the chant. Make it mean something soft.",
          tone: "kind",
          reply: ["“Soft chants don’t sell.” He softens half a note. Half is all you get."],
          effects: { reputation: { kind: 1 }, flag: "ending-nix", endingNix: true, bond: 1 },
        },
        {
          text: "Cheer louder. Fill my box.",
          tone: "greedy",
          reply: ["“Already booked through next week.”"],
          effects: { reputation: { greedy: 1 }, flag: "ending-nix", endingNix: true, bond: 1 },
        },
      ],
    },

    {
      id: "tavern-act5-pour",
      character: "tavern",
      priority: 170,
      once: true,
      when: { requireFlags: ["act5-crowned", "felix-fate-done"], forbidFlag: "ending-mara" },
      lines: [
        "Mara pours without asking what you drink. The Crooked Crown already knows the new face upstairs.",
        "“Same pour,” she says. Sharp. Clear-eyed. “New silhouette.”",
        "She slides the cup over. “I’ll keep listening when senators get stupid. You keep the district from burning. Deal?”",
      ],
      choices: [
        {
          text: "Deal. Keep the quiet intel coming.",
          tone: "pragmatic",
          reply: ["“House rule.” She taps the cup. “Welcome to the worst promotion in Rome.”"],
          effects: { reputation: { pragmatic: 1 }, flag: "ending-mara", endingMara: true, bond: 1 },
        },
        {
          text: "Don’t toast me. Toast the street.",
          tone: "kind",
          reply: ["She does — short, honest, no hymn."],
          effects: { reputation: { kind: 1 }, flag: "ending-mara", endingMara: true, bond: 1 },
        },
        {
          text: "If things turn, I want the leverage.",
          tone: "defiant",
          reply: ["“Then tip well and don’t get cute with my regulars.”"],
          effects: { reputation: { defiant: 1 }, flag: "ending-mara", endingMara: true },
        },
        {
          text: "Put the Crown’s tab on the house.",
          tone: "greedy",
          reply: ["“Cute. The house puts the Crown on a meter.” She smiles with teeth."],
          effects: { reputation: { greedy: 1 }, flag: "ending-mara", endingMara: true },
        },
      ],
    },

    /* Act V reactive barks */
    {
      id: "react-act5-kaeso",
      character: "smith",
      priority: 100,
      once: false,
      when: { requireFlags: ["act5", "ending-kaeso"], cooldown: 1 },
      lines: ["Kaeso doesn’t look up. The morning blades are already singing."],
      choices: [
        {
          text: "I’ll leave you to the quota.",
          tone: "pragmatic",
          reply: ["The hammer answers for him."],
          effects: { reputation: { pragmatic: 1 } },
        },
      ],
    },
    {
      id: "react-act5-nix",
      character: "market",
      priority: 100,
      once: false,
      when: { requireFlags: ["act5", "ending-nix"], afterWin: true, cooldown: 1 },
      lines: ["Nix is still cheering like the pit invented joy. “Told you. Best week of the year.”"],
      choices: [
        {
          text: "Louder.",
          tone: "greedy",
          reply: ["“Always.”"],
          effects: { reputation: { greedy: 1 }, clearBout: true },
        },
      ],
    },

    /* NG+ continuity voices */
    {
      id: "bookie-ng-cassius",
      character: "bookie",
      priority: 130,
      once: true,
      when: { requireFlags: ["ng-plus", "bookie-cassius"], forbidFlag: "cassius-intro-done", runMin: 1 },
      lines: [
        "New coat. Same chalk smell. He grins like a man who bought a stall at a fire sale.",
        "“Cassius,” he says. “Previous guy made a bad bet. I’m not him. I’m hungrier.”",
        "“You look familiar. Don’t care. Read the board. Blind tickets feed me.”",
      ],
      choices: [
        {
          text: "Don’t make his mistake.",
          tone: "defiant",
          reply: ["“I make profitable mistakes only.”"],
          effects: { reputation: { defiant: 1 }, flag: "cassius-intro-done", bond: 1 },
        },
        {
          text: "Show me the lines.",
          tone: "pragmatic",
          reply: ["“Already up.”"],
          effects: { reputation: { pragmatic: 1 }, flag: "cassius-intro-done" },
        },
        {
          text: "The street remembers the last bookie.",
          tone: "kind",
          reply: ["“Street can remember. I bill in the present.”"],
          effects: { reputation: { kind: 1 }, flag: "cassius-intro-done" },
        },
        {
          text: "Hungry’s fine. Loyalty has a price.",
          tone: "greedy",
          reply: ["“Now we’re negotiating.”"],
          effects: { reputation: { greedy: 1 }, flag: "cassius-intro-done", bond: 1 },
        },
      ],
    },
    {
      id: "bookie-ng-felix-leash",
      character: "bookie",
      priority: 130,
      once: true,
      when: { requireFlags: ["ng-plus", "felix-fate-leash"], forbidFlag: "felix-leash-intro", runMin: 1 },
      lines: [
        "Felix is back behind the slate — thinner silk, shorter leash, eyes that do math out of spite.",
        "“Still your books,” he says. “Still my hustle. Betrayal’s a sunk cost. Don’t make me invent a new one.”",
      ],
      choices: [
        {
          text: "Stay useful and you’ll keep breathing.",
          tone: "pragmatic",
          reply: ["“Usefulness is my religion now.”"],
          effects: { reputation: { pragmatic: 1 }, flag: "felix-leash-intro" },
        },
        {
          text: "Remember the Box.",
          tone: "defiant",
          reply: ["He does. The smile flickers."],
          effects: { reputation: { defiant: 1 }, flag: "felix-leash-intro" },
        },
        {
          text: "Earn a softer leash.",
          tone: "kind",
          reply: ["“…Unexpected. I’ll take it.”"],
          effects: { reputation: { kind: 1 }, flag: "felix-leash-intro", bond: 1 },
        },
        {
          text: "Profit first. Ego never again.",
          tone: "greedy",
          reply: ["“House rules.”"],
          effects: { reputation: { greedy: 1 }, flag: "felix-leash-intro" },
        },
      ],
    },
    {
      id: "bookie-ng-felix-zero",
      character: "bookie",
      priority: 130,
      once: true,
      when: { requireFlags: ["ng-plus", "felix-fate-zero"], forbidFlag: "felix-zero-intro", runMin: 1 },
      lines: [
        "Felix is back in the mud — worn sandals, chalk dust, hustle only.",
        "“You zeroed me,” he says, almost cheerful. “Cute. Watch me climb the coat rack again.”",
      ],
      choices: [
        {
          text: "Climb. Don’t sell me upstairs.",
          tone: "defiant",
          reply: ["“Lesson purchased.”"],
          effects: { reputation: { defiant: 1 }, flag: "felix-zero-intro" },
        },
        {
          text: "Same desk. Smaller lies.",
          tone: "pragmatic",
          reply: ["“Smaller lies cost less to insure.”"],
          effects: { reputation: { pragmatic: 1 }, flag: "felix-zero-intro" },
        },
        {
          text: "Try being less fatal this time.",
          tone: "kind",
          reply: ["“No promises. Only odds.”"],
          effects: { reputation: { kind: 1 }, flag: "felix-zero-intro" },
        },
        {
          text: "I’ll bet against your coat.",
          tone: "greedy",
          reply: ["“Please do. I love free advertising.”"],
          effects: { reputation: { greedy: 1 }, flag: "felix-zero-intro" },
        },
      ],
    },
    {
      id: "yard-ng-rufus",
      character: "yard",
      priority: 130,
      once: true,
      when: { requireFlags: ["ng-plus", "yard-rufus"], forbidFlag: "rufus-intro-done", runMin: 1 },
      lines: [
        "The Yard guard is younger. Same spear angle. Same bored lean — inherited.",
        "“Rufus,” he says. “Dad got the soft post. Personal guard money. Mom sleeps.”",
        "“He said the sundial’s evil and if you ask about drills I should say ‘elbows.’ …Elbows.”",
      ],
      choices: [
        {
          text: "Tell Bran the street’s still standing.",
          tone: "kind",
          reply: ["“I’ll tell him. He’ll pretend not to care. He’ll care.”"],
          effects: { reputation: { kind: 1 }, flag: "rufus-intro-done", bond: 1 },
        },
        {
          text: "Same post. Same rules as your dad.",
          tone: "pragmatic",
          reply: ["“Clocked in. Don’t die cute.”"],
          effects: { reputation: { pragmatic: 1 }, flag: "rufus-intro-done" },
        },
        {
          text: "You’re not your father. Good.",
          tone: "defiant",
          reply: ["“I’m his hours with better knees.”"],
          effects: { reputation: { defiant: 1 }, flag: "rufus-intro-done" },
        },
        {
          text: "Keep the Yard dull. Dull is safe.",
          tone: "greedy",
          reply: ["“Dull pays. I like paid.”"],
          effects: { reputation: { greedy: 1 }, flag: "rufus-intro-done" },
        },
      ],
    },

    /* ========== Crowd betrayal aftermath — Drusus fight 5 ========== */
    {
      id: "react-felix-drusus-dead",
      character: "bookie",
      priority: 88,
      once: true,
      when: { requireFlag: "drusus-fallen", afterWin: true },
      lines: [
        "Felix's board has a wet scratch where the darling line used to live.",
        "“You killed my favorite horse.” Pause. Smile wrong. “Odds just got honest. House likes honest.”",
        "“Cold stands for a bout or two. Then they'll chant whoever bleeds prettier. Math.”",
      ],
      choices: [
        {
          text: "Rewrite quieter.",
          tone: "pragmatic",
          reply: ["“Never quiet. Always accurate.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, clearBout: true },
        },
        {
          text: "Don't price his ghost.",
          tone: "kind",
          reply: ["“…Fine. Soft mourning. One day. Then chalk.”"],
          effects: { bond: 1, reputation: { kind: 1 }, clearBout: true },
        },
        {
          text: "I'm not your new horse.",
          tone: "defiant",
          reply: ["“You're the stakes. Horses die. Stakes compound.”"],
          effects: { reputation: { defiant: 1 }, clearBout: true },
        },
        {
          text: "Cut me into the darling vacuum.",
          tone: "greedy",
          reply: ["He loves you for a dangerous second. Coin already moving."],
          effects: { gold: 10, reputation: { greedy: 1 }, clearBout: true },
        },
      ],
    },
    {
      id: "react-nix-drusus-dead",
      character: "market",
      priority: 87,
      once: true,
      when: { requireFlag: "drusus-fallen", afterWin: true },
      lines: [
        "Nix wipes a silhouette board with the wrong kind of care.",
        "“Crowd begged. You didn't.” Eyes bright. Disturbed. Thrilled.",
        "“Scarves of a dead darling sell once. Scarves of the one who made him dead sell longer.”",
      ],
      choices: [
        {
          text: "Don't put my face on his blood.",
          tone: "kind",
          reply: ["“…Temporary hold. Market disagrees later.”"],
          effects: { bond: 1, reputation: { kind: 1 }, clearBout: true },
        },
        {
          text: "Spectacle paid. Move inventory.",
          tone: "pragmatic",
          reply: ["Already moved. Of course."],
          effects: { reputation: { pragmatic: 1 }, clearBout: true },
        },
        {
          text: "Keep his name off the crate.",
          tone: "defiant",
          reply: ["She chalks a blank. Louder than a face."],
          effects: { reputation: { defiant: 1 }, clearBout: true },
        },
        {
          text: "License the silence. Limited run.",
          tone: "greedy",
          reply: ["She laughs wrong. “Already numbered.”"],
          effects: { gold: 7, reputation: { greedy: 1 }, clearBout: true },
        },
      ],
    },
    {
      id: "react-mara-drusus-dead",
      character: "tavern",
      priority: 86,
      once: true,
      when: { requireFlag: "drusus-fallen", afterWin: true },
      lines: [
        "Mara sets a cup down harder than the wood deserves.",
        "“They spared four for you. He was the fifth. The stands felt that.”",
        "“Cold rail tastes like old wine. Drink slower. Or don't — your funeral either way.”",
      ],
      choices: [
        {
          text: "I heard them beg.",
          tone: "kind",
          reply: ["“Hearing isn't the same as listening. They know.”"],
          effects: { bond: 1, reputation: { kind: 1 }, clearBout: true },
        },
        {
          text: "Mercy was a streak. Streaks end.",
          tone: "pragmatic",
          reply: ["She wipes the ring. “Say it to the chalk, not me.”"],
          effects: { reputation: { pragmatic: 1 }, clearBout: true },
        },
        {
          text: "Rome wanted blood. It got some.",
          tone: "defiant",
          reply: ["“Rome wants a story. You wrote a mean one.”"],
          effects: { reputation: { defiant: 1 }, clearBout: true },
        },
        {
          text: "Pour something that isn't pity.",
          tone: "greedy",
          reply: ["She pours. Charges double. Fair."],
          effects: { gold: -3, reputation: { greedy: 1 }, clearBout: true },
        },
      ],
    },

  ];

  const SMITH_PIECES = [
    { id: "notched-guard", name: "Notched Guard", blurb: "Kaeso’s son’s wrist steel. Auction notches still catch light." },
    { id: "scarred-pauldron", name: "Scarred Pauldron", blurb: "Shoulder plate with a forge scar only a father would know." },
    { id: "makers-clasp", name: "Maker's Clasp", blurb: "Tiny maker’s mark. Family steel, not trophy scrap." },
  ];

  const ACT3_SMITH_PIECES = [
    { id: "sons-heartsteel", name: "Heartsteel Fragment", blurb: "Centerpiece of Kaeso’s son’s kit. Auctioned to marble as a trophy spine." },
  ];

  const LEGEND_RELICS = [
    { id: "charcoal-rubbing", name: "Charcoal Cell Rubbing", blurb: "Notches counted into stone. Stopped mid-week." },
    { id: "scrubbed-bill", name: "Scrubbed Fight-Bill", blurb: "A name blacked out until the slate tore." },
    { id: "broken-cuff", name: "Broken Iron Cuff", blurb: "Jagged rip through a prisoner brand. Salute’s ghost." },
  ];

  const ACT3_LEGEND_RELICS = [
    { id: "rail-etching", name: "High Box Rail Etching", blurb: "Scratch marks under the rail where a gilded glove rests each season." },
  ];

  const MARA_CONTRACTS = [
    { id: "salute-show", label: "Salute Show", blurb: "Win a bout with at least 2 crowd salutes (Q).", type: "salutes", need: 2 },
    { id: "fast-steel", label: "Fast Steel", blurb: "Win a bout in under 45 seconds.", type: "time", need: 45 },
    { id: "trident-night", label: "Trident Night", blurb: "Win a bout with the Arena spear or Trident and net.", type: "weapon", need: "spear", alternate: "trident" },
    { id: "sica-flash", label: "Sica Flash", blurb: "Win a bout with the Thracian sica equipped.", type: "weapon", need: "sica" },
    { id: "bloody-comeback", label: "Bloody Comeback", blurb: "Win a bout while below 40% HP.", type: "lowhp", need: 0.4 },
  ];

  const MARA_ACT3_CONTRACTS = [
    { id: "triple-salute", label: "Triple Salute", blurb: "Win a bout with at least 3 crowd salutes (Q) — humiliate a senator’s favorite.", type: "salutes", need: 3 },
    { id: "near-death-marble", label: "Near-Death Marble", blurb: "Win a bout while below 35% HP.", type: "lowhp", need: 0.35 },
    { id: "marble-dash", label: "Marble Dash", blurb: "Win a bout in under 40 seconds.", type: "time", need: 40 },
    { id: "trident-palace", label: "Trident for the Palace", blurb: "Win a bout with the Arena spear or Trident and net.", type: "weapon", need: "spear", alternate: "trident" },
  ];

  const MISSIONS = {
    smith: {
      id: "sons-steel",
      title: "His Son's Steel",
      titleAct3: "Heartsteel Home",
      titleAct4: "Finale Steel",
      titleAct5: "Twenty Blades by Morning",
      character: "smith",
      summary: "Recover 3 pieces of Kaeso's son's auctioned kit from rivals.",
    },
    healer: {
      id: "keep-clinic",
      title: "Keep the Clinic Open",
      titleAct3: "Too Real",
      titleAct4: "Keep It Off the Floor",
      titleAct5: "Keep the Worst Off Them",
      character: "healer",
      summary: "Fund Livia's clinic and spare rivals for her to patch.",
    },
    yard: {
      id: "coast-days",
      title: "Two Days at the Coast",
      titleAct3: "Chalk for the Kids",
      titleAct4: "Coworker Check-In",
      titleAct5: "Personal Guard",
      character: "yard",
      summary: "Help Bran fund leave for a family trip to the coast.",
    },
    market: {
      id: "first-legend",
      title: "The First Legend",
      titleAct3: "Rail Etching",
      titleAct4: "I Am the Crowd",
      titleAct5: "Front Row Forever",
      character: "market",
      summary: "Hunt Legend relics with Nix across the arenas.",
    },
    tavern: {
      id: "crooked-crown",
      title: "The Crooked Crown Intel",
      titleAct3: "Palace Tongue",
      titleAct4: "Legend + Glove",
      titleAct5: "Same Wheel, New Face",
      character: "tavern",
      summary: "VIP bait + combat stunts to loosen Roman tongues.",
    },
    bookie: {
      id: "growing-ledger",
      title: "Growing the Ledger",
      titleAct3: "Once-in-a-Lifetime Payday",
      titleAct4: "The Fix",
      titleAct5: "Pit or Leash",
      character: "bookie",
      summary: "Fan Club climbs; Felix's wealth gets louder.",
    },
    leader: {
      id: "high-box",
      title: "The High Box",
      titleAct3: "Gilded Silence",
      titleAct4: "Mercy Salute",
      titleAct5: "The Crown",
      character: "leader",
      summary: "Silent acknowledgment. Sealed Gate Decree. Stakes rise.",
    },
  };

  const FELIX_WEALTH_CASSIUS = [
    "New chalk. Fire-sale coat. Hunger with a smile.",
    "Boots that still squeak — bought with someone else's bad bet.",
    "Rings that don't know your name yet. Working on it.",
    "Schmoozing like he invented the word. Not Felix. Worse timing.",
    "Palace perfume sample size. Ambition full size.",
    "High-roller grin rented by the hour. Previous tenant vacated permanently.",
  ];

  const FELIX_WEALTH_LEASHED = [
    "Worn sandals. Crown collar. Hustle on a meter.",
    "Chalk dust and short leash. Smile rationed.",
    "One cheap ring. Zero silk. Still counting.",
    "Running your books. Bitter. Precise. Alive.",
    "Leash polished. Ego filed down. Odds still crooked.",
    "Useful. Broke-adjacent. Remembers the Box when he gets cute.",
  ];

  const FELIX_WEALTH = [
    "Worn sandals. Chalk dust. Hustle only.",
    "New boots that still squeak.",
    "Gold rings and a silk coat. Hired slate-boy in tow.",
    "Openly bragging about drinking with higher-ups.",
    "Palace perfume on the coat. Rings that know senators. Teasing a payday that eats the 60d house cap.",
    "High-roller silk. Untouchable grin. House cap dead. Selling you upstairs.",
  ];

  const LEADER_NICKNAMES = [
    "The Gilded Hand",
    "The Boxman",
    "The Old Lion",
    "The First Chair",
    "The High Box",
    "The Crown",
    "The Pale Man",
    "The Chair",
  ];

  const EPITAPHS = {
    "spared rivals": [
      "{prevName} left rivals breathing. The street still argues if that was mercy or mistake.",
      "They say {prevName} paid Livia’s tab in living bodies — then {prevCause} closed the books.",
    ],
    gambler: [
      "{prevName} played Felix’s board like a hymn. {prevCause} collected the last marker.",
      "Chalk still ghosts {prevName}’s underdog tickets. The house remembers the bust.",
    ],
    "crowd darling": [
      "Cheap seats still try to chant {prevName}. Rome hates unfinished choruses.",
      "{prevName} made the stands loud — then {prevCause} taught them silence again.",
    ],
    "dive-taker": [
      "{prevName} fell pretty for a purse. The street still debates which bruise was acting.",
      "Dive money spends. {prevName} didn’t. {prevCause} kept the receipt.",
    ],
    "pit meat": [
      "{prevName} · {prevWins} wins · gone to {prevCause}. Another name the sand keeps short.",
      "The district shrugs: {prevName} fought, fell, and left an echo anyway.",
    ],
    default: [
      "{prevName} · {prevWins} wins · {prevCause}. The street keeps the one-line version.",
    ],
  };

  /* Street events: fire at most once per bout return, act-gated, once per cycle.
     Engine: story.js · STREET_EVENTS. Do not fold into BEATS talk picks. */
  const STREET_EVENTS = [
    {
      id: "event-act1-collector",
      act: "I",
      order: 10,
      once: true,
      character: "healer",
      scene: "district",
      title: "Debt at Livia’s door",
      ledger: "A sweaty collector leaned on the clinic counter over unpaid linen while Livia stitched a dockworker’s forearm.",
      lines: [
        "Collector elbows Livia’s counter, wax tablet out, coin-pouch fat. She’s mid-stitch. Doesn’t look up.",
        "“Interest compounds,” he says. “Linen doesn’t. Pay up or I inventory the thread.”",
      ],
      choices: [
        {
          text: "Put it on my tab. Clinic stays open.",
          tone: "kind",
          reply: [
            "You drop denarii on the counter. The tablet snaps shut.",
            "Livia ties the knot, finally looks at you. “That was stupid. Come back if the stitch pulls.”",
          ],
          effects: { gold: -18, bond: 1, attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "street-paid-livia-debt", flag: "street-collector-paid" },
        },
        {
          text: "Tell him the needle’s busy. Bill waits.",
          tone: "defiant",
          reply: [
            "The collector’s mouth goes thin. “Rome remembers the ones who stall.”",
            "Livia snorts without smiling. “Rome also remembers unpaid wards. Get out before you drip on my floor.”",
          ],
          effects: { bond: 1, attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "street-stalled-collector", flag: "street-collector-stalled" },
        },
        {
          text: "How many denarii, exactly — no poetry.",
          tone: "pragmatic",
          reply: [
            "He names a number that makes the dockworker flinch. You count out half. The tablet gets a fresh mark, not a clean wipe.",
            "“Partial,” he says. “Cute.” Livia keeps stitching. “Cute keeps patients breathing.”",
          ],
          effects: { gold: -9, bond: 1, attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "street-partial-livia-debt" },
        },
        {
          text: "Got change for a fighter’s purse? I’ll take a cut of the drama.",
          tone: "greedy",
          reply: [
            "The collector laughs once — dry. “You want a finder’s fee for my own collection route?”",
            "Livia points the needle at the door. “Out. Both of you. My floor isn’t a betting board.”",
          ],
          effects: { attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "street-collector-hustle" },
        },
      ],
    },
    {
      id: "event-act1-grain-riot",
      act: "I",
      order: 20,
      once: true,
      character: "yard",
      scene: "district",
      title: "Grain cart riot",
      ledger: "Bread wagons stalled at the south arch. Dockworkers threw crusts and paving stones while guards held the gate.",
      lines: [
        "Bread wagons stuck at the south arch. Dockworkers lob crusts — then paving stones. Guards hold the gate like furniture.",
        "Bran leans on the sundial. “Don’t pick a side unless you like both kinds of bruise.”",
      ],
      choices: [
        {
          text: "Help shove the cart. Bread moves, rocks stop.",
          tone: "kind",
          reply: [
            "Shoulder to axle. Mud, flour, a curse that invents new gods. The wagon lurches. The alley exhales.",
            "Bran nods at the sundial like it did the work. “Smart. Still got blood left for the sand.”",
          ],
          effects: { heal: -6, bond: 1, fan: 1, attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "street-helped-grain-cart", flag: "street-grain-helped" },
        },
        {
          text: "Yell at the guards to open before someone dies cute.",
          tone: "defiant",
          reply: [
            "Your voice cuts the alley. A guard blinks. The line softens half a spear-width — enough for a sack to squeeze.",
            "A stone clips your shoulder anyway. Bran doesn’t move. “Told you. Both kinds.”",
          ],
          effects: { heal: -8, bond: 1, attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "street-yelled-grain-guards" },
        },
        {
          text: "Stay by the sundial. Count the rocks. Leave.",
          tone: "pragmatic",
          reply: [
            "You count. Seventeen stones. Two crusts. One sandal that will never find its twin.",
            "Bran almost smiles. “Career advice. Free.”",
          ],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "street-watched-grain-riot" },
        },
        {
          text: "Bet a chalk boy which wagon tips first.",
          tone: "greedy",
          reply: [
            "The chalk boy takes your denarii with religious speed. The wrong wagon tips. He vanishes into flour dust.",
            "Bran: “Congrats. You funded education.”",
          ],
          effects: { gold: -5, attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "street-bet-grain-riot" },
        },
      ],
    },
    {
      id: "event-act2-magistrate",
      act: "II",
      order: 10,
      once: true,
      character: "tavern",
      scene: "tavern",
      title: "Drunk magistrate at Mara’s",
      ledger: "A red-striped magistrate waved his signet at The Crooked Crown and explained net work to people who bleed for a living.",
      lines: [
        "Red-striped magistrate owns a corner stool, wine-breath lecturing the room on nets. “Like fishing, but with men.”",
        "People who actually bleed for a living go politely quiet.",
        "Mara wipes a clean cup. “He’s paying. That’s the tragedy.”",
      ],
      choices: [
        {
          text: "Show him a real grip. Make the ring look decorative.",
          tone: "defiant",
          reply: [
            "You take the practice net off the wall hook. One twist. The magistrate’s lecture dies mid-syllable.",
            "Mara pours you something that isn’t watered. “Education tax. On the house.”",
          ],
          effects: { bond: 1, fan: 1, attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "street-schooled-magistrate", flag: "street-magistrate-schooled" },
        },
        {
          text: "Buy his next cup. Keep him talking about palace doors.",
          tone: "pragmatic",
          reply: [
            "Coin hits wood. He beams. Names spill — not useful yet, but warm.",
            "Mara murmurs, “Drunk tongues are my favorite inventory.”",
          ],
          effects: { gold: -8, bond: 1, attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "street-plied-magistrate" },
        },
        {
          text: "Steer him outside before someone nets his teeth.",
          tone: "kind",
          reply: [
            "You and Mara frog-march silk and ego into the alley air. He thanks you for “security.”",
            "Inside, the room remembers how to breathe. Mara: “Saint of soft landings.”",
          ],
          effects: { bond: 1, attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "street-ejected-magistrate" },
        },
        {
          text: "Charge him for a private lesson. Cash up front.",
          tone: "greedy",
          reply: [
            "He pays with the wounded pride of a man who thinks gold buys competence. You demonstrate one knot. He applauds wrong.",
            "Mara pockets a cut without asking. “House percentage. Sacred.”",
          ],
          effects: { gold: 12, bond: 1, attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "street-taught-magistrate-paid" },
        },
      ],
    },
    {
      id: "event-act2-bad-iron",
      act: "II",
      order: 20,
      once: true,
      character: "smith",
      scene: "district",
      title: "Bad iron & the forge inspector",
      ledger: "Imperial iron split under Kaeso’s hammer. A treasury clerk fined him for “spoiled quota” while sparks cooled on the bench.",
      lines: [
        "Kaeso’s hammer comes down. The billet coughs and splits wrong. Sparks hit your shins.",
        "Treasury clerk already writing. “Spoiled imperial allotment. Pay or I padlock the quench.”",
        "Kaeso’s tongs flex. He stares at the crack like it insulted his dead.",
      ],
      choices: [
        {
          text: "Cover the fine. Keep the forge lit.",
          tone: "kind",
          reply: [
            "Denarii change hands. The clerk’s stylus pauses, disappointed it didn’t get to padlock something.",
            "Kaeso sets the ruined billet aside. “Debt’s a tool. You just bought one. Don’t romanticize it.”",
          ],
          effects: { gold: -22, bond: 1, attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "street-paid-kaeso-fine", flag: "street-bad-iron-paid" },
        },
        {
          text: "Argue the batch. Make him write the crack.",
          tone: "defiant",
          reply: [
            "You hold the split face up. The clerk’s eyes tick. He writes smaller. Fine halves. Pride doesn’t.",
            "Kaeso grunts. “Spite with paperwork. Rare.”",
          ],
          effects: { gold: -11, bond: 1, attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "street-argued-iron-fine" },
        },
        {
          text: "Ask what “good” iron costs if this is the official kind.",
          tone: "pragmatic",
          reply: [
            "The clerk names a supplier three alleys over who somehow isn’t on the tablet. Kaeso already knew. You didn’t.",
            "“Next time,” Kaeso says, “bring ears before coin.”",
          ],
          effects: { bond: 1, attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "street-learned-iron-route" },
        },
        {
          text: "Offer to buy the scrap cheap. Melts are still metal.",
          tone: "greedy",
          reply: [
            "Kaeso almost laughs. Sells you a cooled shard for less than the clerk’s ink.",
            "“Don’t swing it. Display it. Reminds Rome it ships garbage.”",
          ],
          effects: { gold: -4, attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "street-bought-bad-scrap" },
        },
      ],
    },
    {
      id: "event-act3-funeral-cart",
      act: "III",
      order: 10,
      once: true,
      character: "yard",
      scene: "district",
      title: "Rain-soaked funeral cart",
      ledger: "A wooden cart hauled a dead fighter past the Yard in the drizzle. Alley kids tried the greaves. Bran stared at the sundial.",
      lines: [
        "Funeral cart in the drizzle. Bronze greaves still buckled. Alley kids already working a strap.",
        "Bran stares at the sundial. Doesn’t look at the cart. Doesn’t look at the kids.",
      ],
      choices: [
        {
          text: "Shoo the kids. Leave the dead their bronze.",
          tone: "kind",
          reply: [
            "You clap once. The kids scatter, greaves still on the body. Rain keeps inventing new ways to be cold.",
            "Bran’s eyes flick off the sundial for half a heartbeat. “Shift’s ugly enough.”",
          ],
          effects: { bond: 1, attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "street-guarded-funeral-cart", flag: "street-funeral-guarded" },
        },
        {
          text: "Let them take the greaves. Dead don’t march.",
          tone: "pragmatic",
          reply: [
            "A strap comes free. One kid runs with a greave hugged like bread. The cart doesn’t complain.",
            "Bran: “Rome auctions the rest tomorrow. At least this went to ankles that still grow.”",
          ],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "street-let-greaves-go" },
        },
        {
          text: "Walk the cart to the tip. Someone should.",
          tone: "defiant",
          reply: [
            "Mud to the ankles. The cart’s axle complains. You don’t. At the tip, the rain sounds louder without an audience.",
            "Back at the gate, Bran pretends he needed the sundial the whole time. “You’re late for nothing. Good.”",
          ],
          effects: { heal: -4, bond: 1, attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "street-walked-funeral-cart" },
        },
        {
          text: "Ask Bran what the sundial costs in funerals this month.",
          tone: "greedy",
          reply: [
            "He names a number without blinking. Then: “Don’t put that on a slate. Some counts stay unpaid.”",
          ],
          effects: { attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "street-asked-funeral-count" },
        },
      ],
    },
    {
      id: "event-act3-forged-slips",
      act: "III",
      order: 20,
      once: true,
      character: "bookie",
      scene: "district",
      title: "Forged slips behind Nix’s stall",
      ledger: "A chalk-boy ran counterfeit betting slips behind Nix’s crate. Felix’s enforcers pinned him. Nix watched like a side match.",
      lines: [
        "Behind Nix’s crate: Felix’s enforcers pin a boy. Counterfeit slips everywhere. Almost his handwriting.",
        "Nix watches chin-on-fist. Felix arrives late enough to look important.",
        "“Counterfeit chalk,” Felix says soft. “Cute. Expensive cute.”",
      ],
      choices: [
        {
          text: "Vouch soft. Kid walks. Slips burn.",
          tone: "kind",
          reply: [
            "You talk. Felix listens with his teeth. The satchel burns in a clay bowl. The boy runs like his ankles owe rent.",
            "Felix: “Mercy’s a loan. I collect.” Nix chalks nothing, which means everything.",
          ],
          effects: { bond: 1, gold: -10, attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "street-spared-chalk-boy", flag: "street-forged-spared" },
        },
        {
          text: "Let Felix collect. Keep my name off the slate.",
          tone: "pragmatic",
          reply: [
            "The boy’s satchel empties into Felix’s coat. Enforcers ease up just enough for walking.",
            "Felix nods at you like you paid a bill. “Professional.” Nix: “Boring finish. Still a finish.”",
          ],
          effects: { bond: 1, attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "street-let-felix-collect" },
        },
        {
          text: "Call the slips out loud. Ruin the market for fakes.",
          tone: "defiant",
          reply: [
            "Your voice carries. Porters lean in. Felix’s smile thins to a line that costs someone later.",
            "He still takes the satchel. “Loud integrity. Charming. Don’t make a habit.”",
          ],
          effects: { fan: 1, attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "street-exposed-forged-slips", flag: "street-forged-exposed" },
        },
        {
          text: "Buy the blank stock off Felix. Resell cleaner odds later.",
          tone: "greedy",
          reply: [
            "Felix laughs for real. Sells you the unwritten scraps. “Entrepreneurship. Disgusting. I respect it.”",
            "Nix finally chalks a mark. “Side match goes to the purse.”",
          ],
          effects: { gold: -7, bond: 1, attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "street-bought-blank-slips" },
        },
      ],
    },
    {
      id: "event-act4-tax-sweep",
      act: "IV",
      order: 10,
      once: true,
      character: "tavern",
      scene: "district",
      title: "Festival levy sweep",
      ledger: "Treasury clerks slapped wax seals on shutters for an “extraordinary festival levy” before the big card. Livia, Mara, and Kaeso watched from their doors.",
      lines: [
        "Treasury clerks roll the street — tablet, wax, torch. Shutters get seals. “Extraordinary festival levy.”",
        "Livia in her doorway. Kaeso’s tongs forgotten. Mara holding the Crown’s frame like she might shut it forever.",
        "A clerk clocks your pit fame. “Fighter. Contribute. Or we seal the places that keep you standing.”",
      ],
      choices: [
        {
          text: "Pay enough to keep three doors unsealed.",
          tone: "kind",
          reply: [
            "Coin hits the tablet. Three seals stay in the pot instead of on wood. Livia’s shoulders drop a finger-width. Kaeso goes back inside without thanks — which is thanks.",
            "Mara: “You’re going to die broke and loved. Worst combination.”",
          ],
          effects: { gold: -35, bond: 1, attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "street-paid-festival-levy", flag: "street-levy-paid", flag2: "street-levy-doors-open" },
        },
        {
          text: "Dare them to seal the Yard gate. Watch them blink.",
          tone: "defiant",
          reply: [
            "You point at the gate Rome needs for tickets. The clerk’s stylus hesitates. Seals land on emptier doors instead.",
            "Mara’s laugh is short. “Weaponized bureaucracy. Learn from the best.”",
          ],
          effects: { bond: 1, fan: 1, attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "street-dared-levy-clerks", flag: "street-levy-bluffed" },
        },
        {
          text: "Negotiate: half now, half after the card pays.",
          tone: "pragmatic",
          reply: [
            "They hate it. They take it. Wax cools unused on two shutters.",
            "Kaeso, from the forge dark: “Paper cuts deeper than steel. Remember which bled.”",
          ],
          effects: { gold: -16, bond: 1, attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "street-negotiated-levy" },
        },
        {
          text: "Ask for a receipt. Sell the story to Felix’s chalk.",
          tone: "greedy",
          reply: [
            "You get a stamped scrap. Felix will pay for “levy panic” odds by sundown.",
            "Mara: “Hustle during a seizure. Classic district romance.”",
          ],
          effects: { gold: 8, attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "street-sold-levy-story" },
        },
      ],
    },
    {
      id: "event-act4-veteran",
      act: "IV",
      order: 20,
      once: true,
      character: "market",
      scene: "grandstand",
      title: "One-eyed veteran on the steps",
      ledger: "An older one-eyed ex-gladiator sat on warm grandstand stone, tapping his knee with a willow switch, measuring your shoulders before the Fix.",
      lines: [
        "One-eyed veteran on the grandstand steps. Willow switch ticking his knee. Eyes your shoulders like stock.",
        "“Before the pretty dive,” he says. “Or after. Keep your knees soft. Rome loves a stiff corpse.”",
      ],
      choices: [
        {
          text: "Ask what the switch taught him that steel didn’t.",
          tone: "kind",
          reply: [
            "He taps your shin once — light. “Timing. Steel’s loud. Timing’s the thing that sends you home.”",
            "He tosses you a strip of linen wrapped around a salve tin. “Old clinic habit. Don’t thank me in public.”",
          ],
          effects: { heal: 14, bond: 1, attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "street-veteran-salve", flag: "street-veteran-met" },
        },
        {
          text: "Tell him I’m not diving. Watch him not believe you.",
          tone: "defiant",
          reply: [
            "He smiles with the half that still can. “Belief’s optional. Soft knees aren’t.”",
            "The switch stops. “If the Chair stands up, don’t bow with your neck. Bow with your eyes. Survives longer.”",
          ],
          effects: { attitude: { spite: 1 }, reputation: { defiant: 1 }, fan: 1, callback: "street-veteran-warned", flag: "street-veteran-met" },
        },
        {
          text: "Ask which shoulder drops first when the fix is in.",
          tone: "pragmatic",
          reply: [
            "He demonstrates on empty air — a fall that looks like courage from the cheap seats.",
            "“Left if you’re right-handed. Crowd reads narrative. Give them one that doesn’t snap a hip.”",
          ],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "street-veteran-dive-tip", flag: "street-veteran-met" },
        },
        {
          text: "Offer denarii for the switch. Souvenir market loves props.",
          tone: "greedy",
          reply: [
            "He sells you a shorter twig from his belt instead. “The real one’s working. This one’s theater.”",
            "Nix would approve. You can already hear the markup.",
          ],
          effects: { gold: -6, attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "street-bought-veteran-switch", flag: "street-veteran-met" },
        },
      ],
    },
    {
      id: "event-act5-yard-kid",
      act: "V",
      order: 10,
      once: true,
      character: "yard",
      scene: "district",
      title: "Kid at the Yard gate",
      ledger: "A skinny runaway clutched a bent practice sword at the Yard gate and asked who signs the chalk list — while the Crown’s weight sat on your shoulders.",
      lines: [
        "Skinny runaway at the Yard chalk line. Bent practice sword. Wrists raw. “Who signs the list for the sand?”",
        "Bran’s sundial cuts the kid’s feet in half. The High Box is a shape you understand too well now.",
        "Sword tip ticks stone. Waiting for a name that isn’t mercy and isn’t a recruitment speech.",
      ],
      choices: [
        {
          text: "Point him to the coast road. Not the chalk.",
          tone: "kind",
          reply: [
            "You press a few denarii into a palm that flinches then closes. “Food first. Lists later — if ever.”",
            "Bran doesn’t stop you. The sundial keeps its opinions to itself.",
          ],
          effects: { gold: -12, bond: 1, attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "street-sent-yard-kid-away", flag: "street-yard-kid-sent" },
        },
        {
          text: "Tell him the truth: the list signs you back.",
          tone: "defiant",
          reply: [
            "No speech. Just the scar on your wrist turned to the light, and the gate, and the sound the crowd makes when it gets what it paid for.",
            "The kid’s grip loosens. He doesn’t drop the sword. He also doesn’t step over the chalk.",
          ],
          effects: { bond: 1, attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "street-told-yard-kid-truth", flag: "street-yard-kid-warned" },
        },
        {
          text: "Send him to Kaeso for honest work that isn’t sand.",
          tone: "pragmatic",
          reply: [
            "“Forge needs lungs more than the pit needs meat.” You walk him as far as the spark-light. Kaeso takes one look and points at the bellows.",
            "Bran: “That’s one less name on my headache.”",
          ],
          effects: { bond: 1, attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "street-sent-yard-kid-forge", flag: "street-yard-kid-forge" },
        },
        {
          text: "Buy the bent sword. Nix’ll call it a relic by morning.",
          tone: "greedy",
          reply: [
            "The kid sells too fast. You get a bent practice blade and a look that says he knows you won the trade.",
            "Bran: “Crown or not — still a hustler.”",
          ],
          effects: { gold: -5, attitude: { humor: 1 }, reputation: { greedy: 1 }, fan: 1, callback: "street-bought-yard-kid-sword" },
        },
      ],
    },
  ];

  const OVERHEARD = {
    idle: [
      "Two porters argue whether the next prisoner will last a lunch.",
      "Someone laughs too loud near Mara’s door — elite accent, cheap wine.",
    ],
    heckled: [
      "A kid throws a pebble at the gate. “Meat!” The sundial doesn’t care.",
      "Heckles bounce off the Yard wall. Bran doesn’t even look up.",
    ],
    whispered: [
      "Alley whispers: a freedman who salutes like they’ve done this before.",
      "Half a rumor about repeating faces. Nix is already taking notes.",
    ],
    cheered: [
      "Tavern backroom toast: “To the one who makes cups shake.”",
      "A chant starts, dies, restarts — practice for a bigger night.",
    ],
    idol: [
      "District cult ink on a shutter: a salute scrawled in charcoal.",
      "Someone swears the High Box leaned forward. Nobody agrees on the glove.",
    ],
    win: [
      "Street vendors raise prices “for the winner’s crowd.” Opportunists.",
      "“Did you see the finish?” “I heard the roar. Same thing.”",
    ],
    streak: [
      "Win streak gossip moves faster than Felix’s chalk.",
      "Porters bet lunch on whether the streak dies before sundown.",
    ],
    flawless: [
      "“Barely a scratch,” someone says, annoyed they lost a side bet.",
      "Kaeso’s hammer hits cleaner when the steel comes back unruined.",
    ],
    narrow: [
      "Clinic door bangs. “Under thirty and swaggering,” Livia’s voice carries.",
      "A neighbor mutters: “That one crawled home. Still crawling counts.”",
    ],
    spared: [
      "“Spared a rival. Soft or smart?” The argument buys Mara another round.",
      "Someone saw Livia take a living body on a fighter’s tab. Soft scandal.",
    ],
    stunt: [
      "Q-salute chatter: elites pretending they weren’t entertained.",
      "Mara’s bar gets louder after stunts. She pretends it’s a coincidence.",
    ],
    "bet-win": [
      "Felix’s laugh carries. Someone else’s denarii just changed coats.",
      "Pit Board chalk squeaks a smug little victory hymn.",
    ],
    underdog: [
      "Underdog cash-in. The alley howls like it invented math.",
      "“Long odds landed.” Felix sounds wounded. Felix sounds rich.",
    ],
    bust: [
      "A busted ticket floats in a gutter. Felix walks past whistling.",
      "“House always eats,” a porter says, chewing someone else’s lunch.",
    ],
    dive: [
      "Whispers about a pretty fall. Refs suddenly afford better sandals.",
      "“Dive money,” someone spit-whispers. “Next one’s going to be worse.”",
    ],
    fallen: [
      "They still say {prevName}’s name wrong — but they say it.",
      "{prevName} went to {prevCause}. The street keeps the short version.",
      "A kid asks if {prevName} is coming back. Nobody answers clean.",
    ],
    act3: [
      "Whispers about a mirrored salute in the High Box. Nobody agrees on the nickname — {leaderNick}, maybe.",
      "Felix was seen dining with senators. The alley calls it networking. Mara calls it a tell.",
      "Kaeso’s hammer is late again — clearing the bench late, not angry late.",
      "Someone swears a palace official got drunk at The Crooked Crown and talked about a glove.",
    ],
    "act3-highbox": [
      "“{leaderNick} mirrored the Q,” a porter insists. “Gilded left glove. Silent.”",
      "Cheap seats reenact the High Box salute with wine cups. Rome pretends not to watch.",
    ],
    "act3-glove": [
      "Loose tongue at Mara’s: the left glove never comes off. Feasts. Council. Warrants.",
      "“Never,” the rumor says. “Not even to eat.” The street keeps that one quiet.",
    ],
    "act3-felix": [
      "Felix’s new coat smells like palace perfume. He’s teasing a payday that laughs at the 60d cap.",
      "“Once-in-a-lifetime,” Felix told a chalk boy. The chalk boy told everyone.",
    ],
    "act3-kaeso": [
      "Forge light after midnight. Kaeso’s clearing the workbench like the pit might end.",
      "Someone heard Kaeso talk plow blades out loud. The alley doesn’t know whether to cheer or flinch.",
    ],
    act4: [
      "Street rumor: Felix locked a once-in-a-lifetime dive with someone upstairs.",
      "Cheap seats practice screaming for blood — then choking when a gilded glove says mercy.",
      "Kaeso’s forge burns late. Someone swears he’s making a blade for a fighter who clears the sand.",
      "Nix told a porter he kept a stool by the rail. The porter laughed. Nix didn’t.",
    ],
    "act4-fix": [
      "“Fall pretty,” a chalk boy whispers. “High Box stands up. Mercy. Then the purse that breaks the 60d joke.”",
      "Whispers about a rigged dive so loud the refs bought new sandals before the bell.",
    ],
    "act4-mercy": [
      "“{leaderNick} demanded mercy,” a porter insists. “Gilded left glove. First time the Chair spoke with a hand.”",
      "Cheap seats reenact the mercy salute with wine cups. Rome pretends it planned that.",
    ],
    "act4-betrayal": [
      "Felix’s new coat smells like palace perfume and wet ink. The alley says he sold the fighter upstairs.",
      "“Untouchable,” Felix told a senator. The senator told Mara. Mara told the street.",
    ],
    "act4-nix": [
      "Nix chalked FRONT ROW on a crate lid and slept great. Best week he’s had all year, he says.",
      "Market stall stool parked by the rail. Ink still wet on the bracket.",
    ],
    "act4-kaeso": [
      "Forge light after midnight. Kaeso talks like the pit can end. The alley doesn’t know whether to cheer or flinch.",
      "Someone heard Kaeso say “plow blades” out loud. He’s clearing the hinge hook on purpose.",
    ],
    act5: [
      "Whispers from the High Box: the gilded glove came off. Nobody agrees on the scar. Everybody agrees on the roar.",
      "Someone says the Chair has a new face. Someone else says the Chair always did.",
      "Kaeso’s forge is loud again — twenty blades by morning loud.",
      "Nix is already teaching kids the cheer for the next Crown. Stool still by the rail.",
    ],
    "act5-scar": [
      "“Torn shackle,” a porter insists. “First Legend. Same salute. Same damn Chair.”",
      "Cheap seats mime pulling off a left glove. Rome pretends not to watch the mime.",
    ],
    "act5-crown": [
      "The alley calls you King like a dare. The sundial doesn’t care.",
      "“Varro yielded,” someone swears. “Or fell upstairs. Same vacancy.”",
    ],
    "act5-felix": [
      "Bookie gossip splits: pit death or leash. Either way the slate stays hungry.",
      "Someone saw Felix without silk. The street called it overdue.",
    ],
    "act5-kaeso": [
      "Twenty prisoner blades by morning. Kaeso’s hammer doesn’t pause for conversation.",
      "Forge light after midnight — order light. The hinge hook is empty again.",
    ],
    ng: [
      "Fresh chalk on an old wall. The street swears the High Box looks familiar.",
      "Someone says the last Crown meant well. Someone else buys a ticket anyway.",
    ],
    "ng-cassius": [
      "New bookie. Cassius. Talks like Felix’s ghost went to finishing school for sharks.",
      "“Previous guy made a bad bet,” Cassius told a chalk boy. The chalk boy told everyone.",
    ],
    "ng-rufus": [
      "Yard’s got Bran’s kid on the post. Rufus. Same lean. Better knees. Sundial still evil.",
      "“Dad got the soft guard job,” Rufus told a porter. “I’m the new post. Same sundial.”",
    ],
    "street-collector": [
      "Clinic counter still sticky with wax. Someone paid a linen bill with pit money.",
      "A collector left Livia’s door lighter and louder. Interest doesn’t applaud — it just compounds.",
    ],
    "street-grain": [
      "South arch still smells like flour and temper. Bread wagons move when rocks stop winning.",
      "Bran counted paving stones like shifts. Dockworkers called it a riot. Guards called it Tuesday.",
    ],
    "street-magistrate": [
      "Crooked Crown’s still laughing about a magistrate who taught nets to people with scars.",
      "Mara’s cup-wipe got overtime. Red stripe, heavy ring, soft lesson.",
    ],
    "street-bad-iron": [
      "Forge sparks settled in the cracks. Imperial iron sang wrong; the fine sang on key.",
      "Kaeso’s quench almost got a padlock. Somebody’s denarii kept the fire legal.",
    ],
    "street-funeral": [
      "Rain made the Yard stones look expensive. A funeral cart didn’t. Kids still know bronze when they see it.",
      "Bran’s sundial got a long stare. The greaves got a short debate.",
    ],
    "street-forged": [
      "Behind Nix’s crate: chalk dust and a satchel that almost matched Felix’s hand.",
      "Counterfeit odds burn faster than real ones. Felix smiled like a receipt.",
    ],
    "street-levy": [
      "Wax seals on shutters. “Festival levy.” Extraordinary stationery for ordinary hunger.",
      "Livia, Mara, and Kaeso watched the clerks from three doorways. The street took attendance.",
    ],
    "street-veteran": [
      "Warm grandstand stone. One eye. Willow switch. Soft knees advice before a pretty fall.",
      "An old fighter measured shoulders on the steps. Nix’s chalk dust still haunted the rail.",
    ],
    "street-yard-kid": [
      "Skinny kid at the Yard gate with a bent practice sword. Asked who signs the chalk.",
      "The list doesn’t just take names. Sometimes it sends them to the forge — or the coast road.",
    ],
    "rival-sabina": [
      "Sabina's linen wrap showed house-deed ink again. Landlord math. Pit math. Same bruise color.",
      "Someone saw Sabina and a fighter share a cup at Mara's without a speech. District called it dangerous.",
    ],
    "rival-drusus": [
      "Drusus oils gilt for the cheap seats. Felix's chalk boy trails him like perfume.",
      "Crowd darling practice-bows to empty stands. Merch already priced for a fall that isn't his.",
    ],
    "rival-drusus-fallen": [
      "Empty gilt seat by the rail. Nix chalked a silhouette that isn't breathing.",
      "The stands go quiet when someone says his name wrong. Then they don't say it.",
      "Felix rewrote the board overnight. Darling line scratched. Cold chalk.",
    ],
    "rival-decimus": [
      "Decimus and Bran shared steam by the Yard. No toast. High Box warning included free of charge.",
      "Farm talk at the sundial. Soft-spoken heavy counting fence posts between bouts.",
    ],
    "rival-titus": [
      "Hungry kid at Kaeso's quench asking angle questions. Tongs remain sacred.",
      "Titus spit chalk and studied a shoulder drop like it owed him rent.",
    ],
    "rival-aurelius": [
      "Favorite got spared. Street argues whether mercy is a brand or a gift. Aurelius voted brand.",
      "The golden boy owes his life to a prisoner. No wonder he won’t look up.",
    ],
    "rival-quintus": [
      "Wax tablet at Mara's. MEASURED FEINT sketched with three question marks and a clinic column.",
      "Quintus says Felix's Act IV odds fail basic aqueduct math. Stylus agrees.",
    ],
  };



  /* Shown when a named rival beats the player (mercy/dead overlay + banner). */
  const RIVAL_VICTORY_LINES = {
    sabina: {
      kicker: "Sabina",
      line: "Too weak. Maybe a tougher man steps onto the sand next.",
      sub: "She doesn't offer a hand. She offers the future tense.",
    },
    titus: {
      kicker: "Titus",
      line: "I dropped my own mentor. Ha — don't look at me like that. Look proud.",
      sub: "Scrappy disbelief. Sand in his grin.",
    },
    decimus: {
      kicker: "Decimus",
      line: "Rushed your footing. Get up and learn.",
      sub: "No trash talk. Just homework with bruises.",
    },
    quintus: {
      kicker: "Quintus",
      line: "Angle was 38°. You blocked at 21. Timing failed the proof.",
      sub: "Stylus already ticking. Smug geometry.",
    },
    aurelius: {
      kicker: "Aurelius",
      line: "Mud can't stain gold. Stay down where you belong.",
      sub: "Peak pompous. Private trainer nods on cue.",
    },
    drusus: {
      kicker: "Drusus",
      line: "Hear that roar? That's for me — over your body.",
      sub: "Flashy showman. Playing the stands like a drum.",
    },
    valeria: {
      kicker: "Valeria",
      line: "You opened on the first beat. I keep a second for students who rush.",
      sub: "Cold curriculum. No hand offered.",
    },
    musca: {
      kicker: "Musca",
      line: "Ha! Little bastard wins — and you chased the fake run. Classic.",
      sub: "Knives laughing. Sand in his teeth.",
    },
    marius: {
      kicker: "Marius",
      line: "You fought like a circus. I drilled like a legion. Guess which one pays.",
      sub: "Shield still forward. Disgust neat as a crease.",
    },
    euclid: {
      kicker: "Euclid",
      line: "Repeated dodge. Same angle. I corrected you.",
      sub: "Chalk already rewriting your corpse.",
    },
    cassian: {
      kicker: "Cassian",
      line: "And scene! Keep the applause coming — he can't hear it anymore.",
      sub: "Scripted bow over your ribs. Felix mouths along.",
    },
    lucius: {
      kicker: "Lucius",
      line: "Habit three. I stopped counting after you died to it.",
      sub: "No gilt grin. Just a note taken.",
    },
  };

  /* When a rival ended the previous prisoner — sharp one-liners for the next chain. */
  const RIVAL_KILLER_TAUNTS = {
    sabina: "Fresh chain. Let's see if you last longer than the last one.",
    titus: "Fresh chain. Last kid bled pretty. You won't.",
    decimus: "Fresh chain. Learn faster than the one before you.",
    quintus: "Fresh chain. Previous sample size: one. Ending: failure.",
    aurelius: "Fresh chain. Mud again. How original.",
    drusus: "Fresh chain. The stands already forgot Prisoner #— whoever.",
    valeria: "Fresh chain. She flinched on two. Don't flinch on one.",
    musca: "Fresh chain. Last kid chased me. You look chasey.",
    marius: "Fresh chain. Form up. The last one broke ranks early.",
    euclid: "Fresh chain. Previous outlier: eliminated. New sample begins.",
    cassian: "Fresh chain. Smile for the cheap seats — they paid for a sequel.",
    lucius: "Fresh chain. Show me a new wound. I already own the old ones.",
  };

  /* Act IV Spare/Kill UI copy + ledger blurbs. Both paths rewarded. */
  const RIVAL_FATE_COPY = {
    sabina: {
      spare: {
        btn: "Spare · Tear the debt",
        choiceBlurb: "ride-or-die; tear her family's debt ledger",
        banner: "Debt ledger torn. She walks. Romance locks in.",
        toastTitle: "Sabina · Spared",
        toast: "You tear the debt pages. She doesn't thank you with words — with a future.",
        ledger: "Spared. Debt torn. Throne companion.",
        fans: 3,
        purse: 0,
        hint: "Spare = throne romance. Kill = purse + empty cup.",
      },
      kill: {
        btn: "Kill · Take the purse",
        choiceBlurb: "big purse, crowd hype; debt auctioned",
        banner: "Crowd roars. Her debt goes to auction. Mara leaves an empty cup.",
        toastTitle: "Sabina · Fallen",
        toast: "Fat purse. Empty cup at her table. Weight — not a lecture.",
        ledger: "Fallen. Debt auctioned. Empty cup at Mara's.",
        purse: 55,
        hint: "Rome wants blood. Pay the stands.",
      },
    },
    titus: {
      spare: {
        btn: "Spare · Keep him",
        choiceBlurb: "brief boo; loyal street captain into Act V",
        banner: "Brief boo. Titus stays your street right-hand.",
        toastTitle: "Titus · Spared",
        toast: "Crowd boos. He grins. Street captain ink starts here.",
        ledger: "Spared. Street captain. Loyal right-hand.",
        fans: 1,
        purse: 0,
      },
      kill: {
        btn: "Kill · Fat purse",
        choiceBlurb: "big roar, fat purse; he goes out grinning",
        banner: "Roar. Fat purse. He dies proud it was you.",
        toastTitle: "Titus · Fallen",
        toast: "Zero lecturing. Empty spot by the grates.",
        ledger: "Fallen. Grinned on the way out. Empty grate.",
        purse: 48,
      },
    },
    decimus: {
      spare: {
        btn: "Spare · Deny the exit",
        choiceBlurb: "he is pissed — refuses corner duty",
        banner: "Pity case. He walks disgusted. No corner-man.",
        toastTitle: "Decimus · Spared",
        toast: "You denied an old warrior his exit. He will not forgive the soft ending.",
        ledger: "Spared. Bitter. Corner refused.",
        fans: 0,
        purse: 0,
      },
      kill: {
        btn: "Kill · Clean exit",
        choiceBlurb: "respectful warrior's end + veteran's keepsake",
        banner: "Quiet nod. Big roar. Notched veteran's keepsake claimed.",
        toastTitle: "Decimus · Fallen",
        toast: "He meets your eyes ready. Gratitude in the nod. Legacy in your hand.",
        ledger: "Fallen. Clean exit. Veteran's keepsake.",
        purse: 52,
      },
    },
    quintus: {
      spare: {
        btn: "Spare · Hack the lines",
        choiceBlurb: "live odds edge + Act V pit sabotage",
        banner: "He lives at Mara's. Odds crack. Trapdoors wait.",
        toastTitle: "Quintus · Spared",
        toast: "Live betting lines tilt your way. Act V gates remember his survey.",
        ledger: "Spared. Odds hacker. Arena saboteur.",
        fans: 2,
        purse: 0,
      },
      kill: {
        btn: "Kill · Flatten the nerd",
        choiceBlurb: "stands love it; fat purse + surface notes",
        banner: "Know-it-all flattened. Fat purse. Surface notes claimed.",
        toastTitle: "Quintus · Fallen",
        toast: "Stylus stops. Stands cheer the silence.",
        ledger: "Fallen. Surface notes only.",
        purse: 50,
      },
    },
    aurelius: {
      spare: {
        btn: "Spare · Break the ego",
        choiceBlurb: "dark-comedy downfall — lotus-dust wreck",
        banner: "Ego vaporized. Poppy-wine wreck inbound.",
        toastTitle: "Aurelius · Spared",
        toast: "Humiliation completes him. Act V: back-corner secrets between hits.",
        ledger: "Spared. Drug wreck. High Box gossip on tap.",
        fans: 2,
        purse: 0,
      },
      kill: {
        btn: "Kill · Claim the gilt",
        choiceBlurb: "biggest roar & bounty; gilded trophy",
        banner: "Biggest roar in the pit. Gilded trophy. Leader drops the polite act.",
        toastTitle: "Aurelius · Fallen",
        toast: "Favorite erased. Clout claimed. The Chair stops smiling early.",
        ledger: "Fallen. Gilded trophy. Polite act dropped.",
        purse: 95,
      },
    },
    valeria: {
      spare: {
        btn: "Spare · Keep the drill",
        choiceBlurb: "clinic second-beat drills; Livia trust",
        banner: "She lowers the point. Starts counting your openings out loud.",
        toastTitle: "Valeria · Spared",
        toast: "Widow's Second Beat inked. She bills the clinic in bruises, not blood.",
        ledger: "Spared. Clinic drills. Second beat on your tab.",
        fans: 3,
        purse: 0,
        chest: 16,
        hint: "Spare = timing drills. Kill = foil trophy + purse.",
      },
      kill: {
        btn: "Kill · Take the foil",
        choiceBlurb: "fat purse; Widow's foil trophy",
        banner: "Precision ends. Grief files itself under steel.",
        toastTitle: "Valeria · Fallen",
        toast: "Practice foil claimed. The Needle seat does not mourn in public.",
        ledger: "Fallen. Widow's foil claimed.",
        purse: 52,
        hint: "Rome pays for a clean curriculum.",
      },
    },
    musca: {
      spare: {
        btn: "Spare · Keep the runner",
        choiceBlurb: "alley tips; street-captain chalk",
        banner: "Brief boo. He pockets a knife and a job.",
        toastTitle: "Musca · Spared",
        toast: "Little bastard routes open. Tips arrive bruised and early.",
        ledger: "Spared. Alley runner. Grate gossip on tap.",
        fans: 2,
        purse: 0,
        chest: 14,
        hint: "Spare = street tips. Kill = boot knife + purse.",
      },
      kill: {
        btn: "Kill · Boot knife",
        choiceBlurb: "stands love the rat-hunt; fat purse",
        banner: "He dies mid-joke. The knife stays interesting.",
        toastTitle: "Musca · Fallen",
        toast: "Boot knife claimed. Grates lose a laugh and gain a quiet.",
        ledger: "Fallen. Boot knife claimed. Grates quieter.",
        purse: 46,
      },
    },
    marius: {
      spare: {
        btn: "Spare · Take the drill",
        choiceBlurb: "pages on Bran's post; Yard trust",
        banner: "He hates mercy. He still leaves the count.",
        toastTitle: "Marius · Spared",
        toast: "Centurion Plant taped to the Yard. Forward on four.",
        ledger: "Spared. Drill pages. Yard listens.",
        fans: 1,
        purse: 0,
        chest: 18,
        hint: "Spare = drill pages. Kill = rim trophy + purse.",
      },
      kill: {
        btn: "Kill · Clean formation",
        choiceBlurb: "respectful end; shield-rim trophy",
        banner: "He salutes the blade. The circus learns.",
        toastTitle: "Marius · Fallen",
        toast: "Drill-sergeant rim claimed. Even Bran counts quieter.",
        ledger: "Fallen. Centurion rim claimed.",
        purse: 58,
      },
    },
    euclid: {
      spare: {
        btn: "Spare · Keep the proof",
        choiceBlurb: "odds edge + gate sabotage notes",
        banner: "He relocates to Mara's. Cups become chalkboards.",
        toastTitle: "Euclid · Spared",
        toast: "Impossible Proof filed. Odds tilt. Trapdoors take notes.",
        ledger: "Spared. Odds hacker. Arena corrections.",
        fans: 2,
        purse: 0,
        chest: 18,
        hint: "Spare = odds + sabotage. Kill = stylus trophy + purse.",
      },
      kill: {
        btn: "Kill · Close the proof",
        choiceBlurb: "stands love flattening certainty; fat purse",
        banner: "Chalk snaps. The outlier wins the argument.",
        toastTitle: "Euclid · Fallen",
        toast: "Corrected stylus claimed. Silence has better odds.",
        ledger: "Fallen. Corrected stylus claimed.",
        purse: 55,
      },
    },
    cassian: {
      spare: {
        btn: "Spare · Own the choir",
        choiceBlurb: "rented cheers answer your salute",
        banner: "Felix fumes. Cassian's choir learns a new cue.",
        toastTitle: "Cassian · Spared",
        toast: "Choir Cue inked. Applause still rents by the hour — now to you.",
        ledger: "Spared. Choir debt. Flourish still sells.",
        fans: 4,
        purse: 0,
        chest: 16,
        hint: "Spare = crowd debt. Kill = gilt leaf + purse.",
      },
      kill: {
        btn: "Kill · End the act",
        choiceBlurb: "big show death; leaf of gilt",
        banner: "He bows into the cut. The script had a longer ending.",
        toastTitle: "Cassian · Fallen",
        toast: "Leaf from a script claimed. Cheap seats want a rewrite.",
        ledger: "Fallen. Script ended mid-bow.",
        purse: 66,
      },
    },
    lucius: {
      spare: {
        btn: "Spare · Take the read",
        choiceBlurb: "Adaptive Guard notes; forge trust",
        banner: "He leaves without a speech. The notes stay.",
        toastTitle: "Lucius · Spared",
        toast: "Hound's Read pocketed. Your habits just became homework.",
        ledger: "Spared. Guard notes. Habits rewritten.",
        fans: 2,
        purse: 0,
        chest: 22,
        hint: "Spare = habit notes. Kill = imperial buckle + purse.",
      },
      kill: {
        btn: "Kill · Claim the buckle",
        choiceBlurb: "imperial purse; Hound's buckle",
        banner: "Efficient. The Box loses a tool without losing face.",
        toastTitle: "Lucius · Fallen",
        toast: "Hound's buckle claimed. No gilt speech. Just quieter rails.",
        ledger: "Fallen. Imperial buckle claimed.",
        purse: 100,
      },
    },

  };

  const RIVAL_ROMANCE = ["Steel Only", "Reluctant Respect", "Late-Night Tension", "Something Real"];

  /* Six named rivals. No hub stations — arena + clinic/tavern/post-bout beats.
     Fights 1–4 (Sabina/Titus/Decimus/Quintus): crowd mercy + clinic.
     Fight 5 Drusus: mandatory kill + crowd betrayal.
     Act IV rematches: player Spare/Kill — Kill = fallen; Spare = perk payoff. */
  const RIVALS = {
    sabina: {
      id: "sabina",
      name: "Sabina",
      title: "House Debt",
      role: "Debt-Fighter",
      hook: "Scout's daughter. Fast. Dry. Buying a house with other people's blood purses. Exclusive Needle Riposte.",
      portrait: "sabina",
      accent: "clinic",
      scene: "district",
      fightId: "sabina",
      kind: "sabina",
      romance: true,
      specialMove: "Needle Riposte",
    },
    drusus: {
      id: "drusus",
      name: "Drusus",
      title: "Crowd's Darling",
      role: "Showman",
      hook: "Gilded armor. Loud finishes. Felix's favorite horse. Exclusive Showboat Flourish.",
      portrait: "drusus",
      accent: "gilt",
      scene: "colosseum",
      fightId: "drusus",
      kind: "drusus",
      specialMove: "Showboat Flourish",
    },
    decimus: {
      id: "decimus",
      name: "Decimus",
      title: "Old Iron",
      role: "Veteran",
      hook: "Fought beside Bran. Soft-spoken heavy. Exclusive Veteran's Brace.",
      portrait: "decimus",
      accent: "torch",
      scene: "district",
      fightId: "decimus",
      kind: "decimus",
      specialMove: "Veteran's Brace",
    },
    titus: {
      id: "titus",
      name: "Titus",
      title: "Hungry Kid",
      role: "Street Climber",
      hook: "Scrappy. Bitter. Exclusive Sand Kick.",
      portrait: "titus",
      accent: "neon",
      scene: "pit",
      fightId: "titus",
      kind: "titus",
      specialMove: "Sand Kick",
    },
    aurelius: {
      id: "aurelius",
      name: "Aurelius",
      title: "King's Favorite",
      role: "Golden Boy",
      hook: "Imperial steel. Clean pairings. Exclusive Pride's Fury.",
      portrait: "aurelius",
      accent: "gilded",
      scene: "grandstand",
      fightId: "aurelius",
      kind: "aurelius",
      specialMove: "Pride's Fury",
    },
    quintus: {
      id: "quintus",
      name: "Quintus",
      title: "Wax Tablet",
      role: "Surveyor",
      hook: "Ex-aqueduct clerk. Geometry in the sand. Exclusive Measured Feint.",
      portrait: "quintus",
      accent: "forge",
      scene: "tavern",
      fightId: "quintus",
      kind: "quintus",
      specialMove: "Measured Feint",
    },
    valeria: {
      id: "valeria",
      name: "Valeria",
      title: "The Widow",
      role: "Fencing Instructor",
      hook: "Aristocrat steel. Delayed counters. Sabina's seat — colder syllabus.",
      portrait: "valeria",
      accent: "clinic",
      scene: "district",
      fightId: "valeria",
      kind: "valeria",
      specialMove: "Delayed Riposte",
      predecessorId: "sabina",
    },
    musca: {
      id: "musca",
      name: "Musca",
      title: "The Little Bastard",
      role: "Street Criminal",
      hook: "Fake retreats. Concealed knives. Titus's rung with worse manners.",
      portrait: "musca",
      accent: "neon",
      scene: "pit",
      fightId: "musca",
      kind: "musca",
      specialMove: "Fake Retreat",
      predecessorId: "titus",
    },
    marius: {
      id: "marius",
      name: "Marius",
      title: "The Centurion",
      role: "Disgraced Officer",
      hook: "Shield charges. Attack sequences. Decimus's wall without the farm dream.",
      portrait: "marius",
      accent: "torch",
      scene: "colosseum",
      fightId: "marius",
      kind: "marius",
      specialMove: "Shield Charge",
      predecessorId: "decimus",
    },
    euclid: {
      id: "euclid",
      name: "Euclid",
      title: "The Impossible",
      role: "Mathematician",
      hook: "Predictive cuts. Repeated patterns get graded. Quintus, corrected.",
      portrait: "euclid",
      accent: "forge",
      scene: "tavern",
      fightId: "euclid",
      kind: "euclid",
      specialMove: "Predictive Cut",
      predecessorId: "quintus",
    },
    cassian: {
      id: "cassian",
      name: "Cassian",
      title: "The People's Champion",
      role: "Manufactured Celebrity",
      hook: "Felix's newest act. Drusus's jokes with receipts. Crowd-dependent.",
      portrait: "cassian",
      accent: "gilt",
      scene: "colosseum",
      fightId: "cassian",
      kind: "cassian",
      specialMove: "Scripted Flourish",
      predecessorId: "drusus",
    },
    lucius: {
      id: "lucius",
      name: "Lucius",
      title: "The Emperor's Hound",
      role: "Imperial Gladiator",
      hook: "Earned steel. Adaptive Guard. Aurelius's seat without the peacock.",
      portrait: "lucius",
      accent: "gilded",
      scene: "grandstand",
      fightId: "lucius",
      kind: "lucius",
      specialMove: "Adaptive Guard",
      predecessorId: "aurelius",
    },

  };

  const RIVAL_BEATS = [
    /* ========== SABINA ========== */
    {
      id: "rival-sabina-act1",
      rival: "sabina",
      character: "sabina",
      act: "I",
      priority: 80,
      once: true,
      scene: "district",
      lines: [
        "Sabina wraps linen around her knuckles. House-deed ink on the pouch edge.",
        "“You took the purse I needed.” Flat. “Headline card. Fat chalk. My landlord doesn’t clap for undercards.”",
      ],
      choices: [
        {
          text: "Then take the next one off my ribs.",
          tone: "defiant",
          reply: [
            "She almost smiles. Doesn't. “Keep talking like that and I'll invoice you in bruises.”",
          ],
          effects: { attitude: { spite: 1 }, reputation: { defiant: 1 }, rivalMeet: "sabina", rivalAct: "I", flag: "rival-sabina-met" },
        },
        {
          text: "How much for the house. Exact.",
          tone: "pragmatic",
          reply: [
            "She names a number that makes the alley go quiet. “Don't offer charity. Offer a fair split when the card pays.”",
          ],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 }, rivalMeet: "sabina", rivalAct: "I", flag: "rival-sabina-met", flag2: "sabina-house-named" },
        },
        {
          text: "I didn't know. Still took it.",
          tone: "kind",
          reply: [
            "“Knowing isn't the point.” She checks the wrap again. “Surviving the knowing is.”",
          ],
          effects: { attitude: { mercy: 1 }, reputation: { kind: 1 }, rivalMeet: "sabina", rivalAct: "I", romance: 1, flag: "rival-sabina-met" },
        },
        {
          text: "Landlord sounds expensive. Want a cut of my next side bet?",
          tone: "greedy",
          reply: [
            "“Side bets bought my father's scout boots once. Then Rome bought the boots back.” She walks. “Don't hustle my roof.”",
          ],
          effects: { attitude: { humor: 1 }, reputation: { greedy: 1 }, rivalMeet: "sabina", rivalAct: "I", flag: "rival-sabina-met" },
        },
      ],
    },
    {
      id: "rival-sabina-act2-clinic",
      rival: "sabina",
      character: "sabina",
      act: "II",
      priority: 85,
      once: true,
      scene: "district",
      when: { requireFlag: "rival-sabina-met", forbidFlag: "sabina-fallen" },
      lines: [
        "Sabina half-patched in Livia’s clinic. After Drusus, the district’s air tastes like cold chalk.",
        "She doesn’t ask about the darling. She opens a different wound.",
        "“My family’s debt isn’t a landlord. It’s a High Box IOU — Felix’s friends on the rail wrote the interest.”",
        "“Help me dig the ledger… or don’t. Either way, don’t make a speech.”",
      ],
      choices: [
        {
          text: "Show me the pages. We dig.",
          tone: "kind",
          reply: [
            "At Mara’s she slides a smudged sheet. Names that smell like gilt gloves.",
            "Her knuckle brushes yours on the rim. Not accidental.",
          ],
          effects: { bond: 1, romance: 2, rivalAct: "II", flag: "sabina-drink", flag2: "sabina-debt-dig", attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "rival-sabina-clinic", clue: "debt-ledger" },
        },
        {
          text: "Felix’s board. I’ll lean on it.",
          tone: "pragmatic",
          reply: ["“Lean careful. Boards lean back.” Soldier’s nod."],
          effects: { rivalAct: "II", romance: 1, flag: "sabina-debt-dig", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "rival-sabina-clinic", clue: "debt-ledger" },
        },
        {
          text: "High Box debt dies when I say so.",
          tone: "defiant",
          reply: ["Almost a smile. “Keep that energy for the rematch.”"],
          effects: { rivalAct: "II", romance: 1, flag: "sabina-debt-dig", attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "rival-sabina-clinic" },
        },
        {
          text: "Debt pages sell. Want a cut of the scandal?",
          tone: "greedy",
          reply: ["“Don’t merchandise my roof.” Pause. “Dig first. Sell never.”"],
          effects: { rivalAct: "II", flag: "sabina-debt-dig", attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "rival-sabina-clinic" },
        },
      ],
    },
    {
      id: "rival-sabina-act3",
      rival: "sabina",
      character: "sabina",
      act: "III",
      priority: 90,
      once: true,
      scene: "tavern",
      when: { requireFlag: "rival-sabina-met", requireFlags: ["act3"], forbidFlag: "sabina-fallen" },
      lines: [
        "Late at the Crown. Ledger dust on her knuckles. Romance or rival-respect — both still breathing.",
        "“Every name we dug points upstairs. Felix smiles like interest.” Soft. “You flinch left when you’re tired. I flinch when someone mentions deeds.”",
      ],
      choices: [
        {
          text: "Stay. Tear the next page with me.",
          tone: "kind",
          reply: [
            "She talks about a courtyard tile — then the IOU that owns it.",
            "Cups closer. Debt and want tangled.",
          ],
          effects: { romance: 2, rivalAct: "III", flag: "sabina-late-night", flag2: "sabina-debt-dig", attitude: { mercy: 1 }, reputation: { kind: 1 }, clue: "debt-ledger" },
        },
        {
          text: "Keep it steel. Swap tells. Leave warm.",
          tone: "pragmatic",
          reply: ["Two tells. One almost-touch. “Respect. Invoice later.”"],
          effects: { rivalAct: "III", flag: "sabina-steel-only", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "If this is tension, say it with a blade tomorrow.",
          tone: "defiant",
          reply: ["“Tomorrow’s fine.” Mouth quirks. “Tonight’s louder than I budgeted.”"],
          effects: { romance: 1, rivalAct: "III", attitude: { spite: 1 }, reputation: { defiant: 1 }, flag: "sabina-late-night" },
        },
        {
          text: "Sell me the fig story. Nix pays for atmosphere.",
          tone: "greedy",
          reply: ["She stands. “Some courtyards aren’t merchandise.”"],
          effects: { rivalAct: "III", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-sabina-act4",
      rival: "sabina",
      character: "sabina",
      act: "IV",
      priority: 95,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4"], requireFlag: "rival-sabina-met" },
      lines: [
        "Sabina finds you by the Yard gate before the Fix noise gets official.",
        "She doesn't whisper like a conspirator. She talks like someone counting exits.",
        "“Felix's chalk is smiling too hard. Box odds that fat always come with a glove.”",
        "“Don't lose yourself to the Chair's math. Fall pretty if you must. Don't become pretty.”",
      ],
      choices: [
        {
          text: "I'll take the purse. I won't take the box's story.",
          tone: "defiant",
          reply: [
            "“Good. Stories are how they invoice your spine.” She bumps your shoulder — brief, real.",
          ],
          effects: { rivalAct: "IV", romance: 1, flag: "sabina-fix-warned", attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "rival-sabina-fix-warn" },
        },
        {
          text: "I heard. Soft knees. Soft pride. Hard exit.",
          tone: "pragmatic",
          reply: [
            "She nods. “Survive the performance. We'll argue about roofs after.”",
          ],
          effects: { rivalAct: "IV", flag: "sabina-fix-warned", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "rival-sabina-fix-warn" },
        },
        {
          text: "Stay clear of the dive. I don't want you on Felix's board.",
          tone: "kind",
          reply: [
            "“…Annoying.” Soft. “Fine. I'll be at Livia's with clean linen. Come back with your own blood still inside.”",
          ],
          effects: { rivalAct: "IV", romance: 2, flag: "sabina-fix-warned", attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "rival-sabina-fix-warn" },
        },
        {
          text: "Warn me in writing. I'll sell the tip to Mara's elites.",
          tone: "greedy",
          reply: [
            "She gives you one line. “That's free. The next one costs a house payment.”",
          ],
          effects: { rivalAct: "IV", gold: 8, flag: "sabina-fix-warned", attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "rival-sabina-fix-warn" },
        },
      ],
    },
    {
      id: "rival-sabina-act5-romance",
      rival: "sabina",
      character: "sabina",
      act: "V",
      priority: 110,
      once: true,
      scene: "grandstand",
      when: { requireFlags: ["act5", "rival-sabina-met", "sabina-throne"], forbidFlag: "sabina-fallen" },
      lines: [
        "High Box shade. New weight. Sabina stands where the rail ends — debt ledger ash still imagined on her boots.",
        "The Act V climax doesn’t hide her. The stands see her beside the Chair.",
        "“You took the throne. You took me with it.” Dry. Soft. “Don’t send decrees to my clinic tab. Send linen. And keep the left flinch.”",
      ],
      choices: [
        {
          text: "Ride or die. Announced.",
          tone: "kind",
          reply: ["She doesn’t bow. She stays. The epilogue will write her name next to yours."],
          effects: { rivalAct: "V", romance: 1, flag: "sabina-ending-romance", endingSabina: "romance", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Debt’s dead. Chair’s ours to survive.",
          tone: "pragmatic",
          reply: ["“Survive quieter. Crowns echo.”"],
          effects: { rivalAct: "V", flag: "sabina-ending-romance", endingSabina: "romance", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Let them chant both names.",
          tone: "defiant",
          reply: ["She almost smiles. Leaves before they invent the chant — then comes back."],
          effects: { rivalAct: "V", flag: "sabina-ending-romance", endingSabina: "romance", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Nix can sell ‘throne pair’ scarves. Cut for linen.",
          tone: "greedy",
          reply: ["“Linen first. Merch never.” Nix is already calculating."],
          effects: { rivalAct: "V", gold: 8, flag: "sabina-ending-romance", endingSabina: "romance", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-sabina-act5-rival",
      rival: "sabina",
      character: "sabina",
      act: "V",
      priority: 99,
      once: true,
      scene: "district",
      when: { requireFlags: ["act5", "rival-sabina-met"], forbidFlag: "sabina-ending-romance" },
      lines: [
        "Sabina leans on the Yard post like Bran taught the wood to hold grudges.",
        "“Crown fits. House still needs coin. We stay rivals who don't waste breath.”",
        "She taps her wrapped knuckles. “When you want a clean bout without theater, chalk my name. Not a decree. A bout.”",
      ],
      choices: [
        {
          text: "Chalk's yours when you want it.",
          tone: "pragmatic",
          reply: ["“Good. Keep the speeches for Nix.”"],
          effects: { rivalAct: "V", flag: "sabina-ending-rival", endingSabina: "rival", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "I meant more than chalk. Still do.",
          tone: "kind",
          reply: [
            "She looks away first. “Then don't become the Box. I'll decide if more is still possible.”",
          ],
          effects: { rivalAct: "V", romance: 1, flag: "sabina-ending-open", endingSabina: "open", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Survive my reign. I'll survive your rematch.",
          tone: "defiant",
          reply: ["“Deal with teeth.”"],
          effects: { rivalAct: "V", flag: "sabina-ending-rival", endingSabina: "rival", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "I'll float the deed if the books allow.",
          tone: "greedy",
          reply: ["“Books always allow until they don't. Keep your gold. Keep your distance.”"],
          effects: { rivalAct: "V", flag: "sabina-ending-rival", endingSabina: "rival", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },


    /* ========== DRUSUS — early minor darling; arc ends at rival fight 5 ========== */
    {
      id: "rival-drusus-act1",
      rival: "drusus",
      character: "drusus",
      act: "I",
      priority: 78,
      once: true,
      scene: "colosseum",
      when: { forbidFlag: "drusus-fallen" },
      lines: [
        "Drusus oils a gilt shoulder-plate until it blinds the cheap seats.",
        "Felix's chalk boy trails him like perfume. Odds fat. Smile louder than the horn.",
        "“New meat.” He looks at how the stands will photograph you falling.",
        "“Chin up when you die. Merch sells better that way.”",
      ],
      choices: [
        {
          text: "Chin up. Blade lower. Your gilt scratches.",
          tone: "defiant",
          reply: ["He laughs for the rail. Quietly: “Don't make me work.”"],
          effects: { rivalMeet: "drusus", rivalAct: "I", flag: "rival-drusus-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Felix juice isn't courage.",
          tone: "pragmatic",
          reply: ["“Courage is a brand. I renew mine yearly.”"],
          effects: { rivalMeet: "drusus", rivalAct: "I", flag: "rival-drusus-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Keep the show. Skip the corpse theater.",
          tone: "kind",
          reply: ["“…Boring.” He almost means thank you."],
          effects: { rivalMeet: "drusus", rivalAct: "I", flag: "rival-drusus-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Split the merch cut if I make you look good.",
          tone: "greedy",
          reply: ["Felix's boy coughs. Drusus grins. “Disgusting. I respect it.”"],
          effects: { rivalMeet: "drusus", rivalAct: "I", flag: "rival-drusus-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-drusus-act2",
      rival: "drusus",
      character: "drusus",
      act: "II",
      priority: 86,
      once: true,
      scene: "colosseum",
      when: { requireFlag: "rival-drusus-met", forbidFlag: "drusus-fallen" },
      lines: [
        "Same gilt. Coin spinning across knuckles. The stands already humming his wrong nickname.",
        "“You've been sparing everyone.” He bows to nobody. Showboat Flourishes for free.",
        "“When it's me, they'll beg for thumbs. Don't confuse that with a contract.”",
        "Felix waves from the rail like a man who owns the horse — and the funeral fund.",
      ],
      choices: [
        {
          text: "Contracts end where the sand starts.",
          tone: "defiant",
          reply: ["“Then rent ends.” Coin sheathed. Ready."],
          effects: { rivalAct: "II", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Crowd love isn't armor.",
          tone: "pragmatic",
          reply: ["A crack. Tiny. Covered with a practice bow."],
          effects: { rivalAct: "II", flag: "drusus-crack", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "I'll leave you the wave. Finish stays honest.",
          tone: "kind",
          reply: ["“Honest doesn't sell scarves.” Pause. “Do it anyway.”"],
          effects: { rivalAct: "II", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Sell me a scarf. I'll burn it after.",
          tone: "greedy",
          reply: ["Overpriced. “Performance art.”"],
          effects: { gold: -4, rivalAct: "II", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-drusus-killed",
      rival: "drusus",
      character: "drusus",
      /* No act gate — fires immediately after fight 5 whenever it lands. */
      priority: 120,
      once: true,
      scene: "colosseum",
      when: { requireFlag: "drusus-fallen" },
      lines: [
        "Gilt in the sand. The stands still have their thumbs up — late, useless, furious.",
        "Someone screams his nickname wrong. Then nobody screams it.",
        "Nix is already wiping a silhouette board. Felix's chalk squeaks like a throat clearing.",
        "The mercy streak ends here. Cold Stands follow you out.",
      ],
      choices: [
        {
          text: "They begged. I didn't.",
          tone: "defiant",
          reply: ["The rail goes quiet enough to hear Nix's chalk. Rome remembers."],
          effects: { rivalAct: "II", flag: "drusus-ending", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Odds change. So do stands.",
          tone: "pragmatic",
          reply: ["Felix doesn't look up. Already rewriting the board."],
          effects: { rivalAct: "II", flag: "drusus-ending", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "…He wanted a show. He got one.",
          tone: "kind",
          reply: ["Mara will hear. Livia will hear. The clinic tab stays empty for him."],
          effects: { rivalAct: "II", flag: "drusus-ending", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Merch the silence. Scarcer sells.",
          tone: "greedy",
          reply: ["Nix smiles wrong. “Already priced.”"],
          effects: { rivalAct: "II", flag: "drusus-ending", gold: 8, attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-drusus-ghost",
      rival: "drusus",
      character: "drusus",
      act: "III",
      priority: 70,
      once: true,
      scene: "colosseum",
      when: { requireFlags: ["act3", "drusus-fallen"] },
      lines: [
        "Empty gilt seat by the rail. Dust where a shoulder-plate used to catch the light.",
        "No bow. No coin trick. No living darling to sell the undercard.",
        "The stands glance at the seat, then at you, then pretend they were looking at the High Box.",
      ],
      choices: [
        {
          text: "Leave the seat empty.",
          tone: "kind",
          reply: ["Dust answers for him."],
          effects: { attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Undercards still need someone loud.",
          tone: "pragmatic",
          reply: ["Nix: “Loud is rented. Dead is exclusive.”"],
          effects: { attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "I don't apologize to empty chairs.",
          tone: "defiant",
          reply: ["The chair doesn't ask."],
          effects: { attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Auction the seat plaque.",
          tone: "greedy",
          reply: ["Nix already has a bidder. Of course."],
          effects: { gold: 5, attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },

    /* ========== DECIMUS ========== */
    {
      id: "rival-decimus-act1",
      rival: "decimus",
      character: "decimus",
      act: "I",
      priority: 76,
      once: true,
      scene: "district",
      lines: [
        "Decimus checks a strap. Nods at the sundial like Bran does. Doesn't perform a rivalry.",
        "“You're on the card.” Water skin offered. No toast. No insult.",
        "“Don't die cute. Messy paperwork.”",
      ],
      choices: [
        {
          text: "Thanks for the water. See you in the sand.",
          tone: "kind",
          reply: ["“Mm.” That's the whole speech."],
          effects: { rivalMeet: "decimus", rivalAct: "I", flag: "rival-decimus-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Coworker rules. No speeches.",
          tone: "pragmatic",
          reply: ["He almost smiles. “Good hire.”"],
          effects: { rivalMeet: "decimus", rivalAct: "I", flag: "rival-decimus-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "I'll still try to win.",
          tone: "defiant",
          reply: ["“Expected.” He drinks."],
          effects: { rivalMeet: "decimus", rivalAct: "I", flag: "rival-decimus-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Any tell worth buying?",
          tone: "greedy",
          reply: ["“Buy linen. Tells are free if you watch.”"],
          effects: { rivalMeet: "decimus", rivalAct: "I", flag: "rival-decimus-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-decimus-act2",
      rival: "decimus",
      character: "decimus",
      act: "II",
      priority: 84,
      once: true,
      scene: "district",
      when: { requireFlag: "rival-decimus-met", forbidFlag: "decimus-fallen" },
      lines: [
        "Decimus sharpens after Drusus. Stone sings quiet.",
        "“Now you know what the sand actually is.” Not a lecture. A measurement.",
        "“Brace your feet. Don’t rush the cut. And watch for a torn-shackle wrist brand — fighter climbed the stairs once. Never came back down.”",
      ],
      choices: [
        {
          text: "Torn-shackle. I’ll remember the stairs.",
          tone: "pragmatic",
          reply: ["“Do.” Stone keeps singing."],
          effects: { rivalAct: "II", flag: "decimus-shackle-hint", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, clue: "torn-shackle", callback: "rival-decimus-wisdom" },
        },
        {
          text: "Thanks for the blade talk. Farm still the plan?",
          tone: "kind",
          reply: ["“Farm’s still a number. Wisdom’s free.”"],
          effects: { rivalAct: "II", flag: "decimus-farm-number", attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "rival-decimus-wisdom" },
        },
        {
          text: "I’ll keep the bouts clean.",
          tone: "defiant",
          reply: ["“Appreciated.”"],
          effects: { rivalAct: "II", attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "rival-decimus-wisdom" },
        },
        {
          text: "Any tell worth buying?",
          tone: "greedy",
          reply: ["“Buy linen. Tells are free if you watch.”"],
          effects: { rivalAct: "II", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-decimus-act3",
      rival: "decimus",
      character: "decimus",
      act: "III",
      priority: 86,
      once: true,
      scene: "district",
      when: { requireFlags: ["act3", "rival-decimus-met"], forbidFlag: "decimus-fallen" },
      lines: [
        "Decimus and Bran share steam by the Yard. No toast.",
        "“High Box likes winners until it needs a mirror.” Soft-spoken. Heavy.",
        "“Torn-shackle climbed. Chair kept him. Remember that when the rematch crowd screams for blood.”",
      ],
      choices: [
        {
          text: "I’ll remember the warning.",
          tone: "kind",
          reply: ["“Memory’s cheaper than a funeral cart.”"],
          effects: { rivalAct: "III", flag: "decimus-box-warn", attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "rival-decimus-warn" },
        },
        {
          text: "What does the Box do to winners, exactly?",
          tone: "pragmatic",
          reply: ["“Keeps them winning for Rome. Then keeps them.”"],
          effects: { rivalAct: "III", flag: "decimus-box-warn", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "rival-decimus-warn" },
        },
        {
          text: "I’m not furniture.",
          tone: "defiant",
          reply: ["“Nobody is. Until they sit.”"],
          effects: { rivalAct: "III", flag: "decimus-box-warn", attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "rival-decimus-warn" },
        },
        {
          text: "Warnings sell. Want coin for the next one?",
          tone: "greedy",
          reply: ["Bran snorts. Decimus: “No.”"],
          effects: { rivalAct: "III", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-decimus-act4",
      rival: "decimus",
      character: "decimus",
      act: "IV",
      priority: 88,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4", "rival-decimus-met"] },
      lines: [
        "Fix week. Decimus oils nothing flashy. Just the strap that keeps a man standing.",
        "“If you dive, dive with soft knees. If you don't, don't let the glove write your ending.”",
        "He drinks with Bran in silence for a count of ten. That's the whole ritual.",
      ],
      choices: [
        {
          text: "Soft knees. Hard eyes. Got it.",
          tone: "pragmatic",
          reply: ["“Mm.”"],
          effects: { rivalAct: "IV", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Thank Bran for the quiet. Thank you for the oil tip.",
          tone: "kind",
          reply: ["Bran shrugs. Decimus: “Shift's long enough.”"],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "I won't be written.",
          tone: "defiant",
          reply: ["“Try.” Not mockery. Homework."],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Any edge on Felix's board worth a denarius?",
          tone: "greedy",
          reply: ["“Edge is leaving early.”"],
          effects: { rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-decimus-act5",
      rival: "decimus",
      character: "decimus",
      act: "V",
      priority: 90,
      once: true,
      scene: "grandstand",
      when: { requireFlags: ["act5", "rival-decimus-met"] },
      lines: [
        "Decimus hangs a practice blade on a peg that used to mean tomorrow.",
        "Or he doesn't — he watches you take Varro's seat with tired pity either way.",
        "“Farm or pity. Both quieter than this.” He nods once. Coworker farewell.",
      ],
      choices: [
        {
          text: "Go buy the fence post. I'll keep the worst off the Yard.",
          tone: "kind",
          reply: ["“Try.” He leaves the peg empty on purpose."],
          effects: { rivalAct: "V", flag: "decimus-retired", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Pity noted. Still have undercards if you want coin.",
          tone: "pragmatic",
          reply: ["“Maybe one. For the slate. Not for glory.”"],
          effects: { rivalAct: "V", flag: "decimus-ending", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Don't look at me like a funeral.",
          tone: "defiant",
          reply: ["“Not a funeral. A shift change.”"],
          effects: { rivalAct: "V", flag: "decimus-ending", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "I'll fund a plow if the books clear.",
          tone: "greedy",
          reply: ["“Books.” Soft snort. “Send coin to Bran for the kids instead.”"],
          effects: { rivalAct: "V", gold: -12, flag: "decimus-ending", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },


    /* ========== TITUS ========== */
    {
      id: "rival-titus-act1",
      rival: "titus",
      character: "titus",
      act: "I",
      priority: 77,
      once: true,
      scene: "pit",
      lines: [
        "Titus is all elbows and borrowed sand. Knuckles already taped wrong on purpose.",
        "“You got a rung.” He spits chalk dust. “I want it the way you took it — ugly, early, mine.”",
        "No gilt. No nickname. Just hunger with a pulse.",
      ],
      choices: [
        {
          text: "Then climb. Don't trip on my heels.",
          tone: "defiant",
          reply: ["“Heels are for kicking.”"],
          effects: { rivalMeet: "titus", rivalAct: "I", flag: "rival-titus-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Ugly works. Stupid doesn't. Watch feet.",
          tone: "pragmatic",
          reply: ["He watches despite himself."],
          effects: { rivalMeet: "titus", rivalAct: "I", flag: "rival-titus-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Eat first. Fight second. Here's crust.",
          tone: "kind",
          reply: ["He takes it like a theft. “Don't mother me.” Eats anyway."],
          effects: { rivalMeet: "titus", rivalAct: "I", flag: "rival-titus-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Bet against yourself once. Learn the board.",
          tone: "greedy",
          reply: ["“…Weird.” He listens. Hunger takes notes."],
          effects: { rivalMeet: "titus", rivalAct: "I", flag: "rival-titus-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-titus-act2",
      rival: "titus",
      character: "titus",
      act: "II",
      priority: 86,
      once: true,
      scene: "pit",
      when: { requireFlag: "rival-titus-met", forbidFlag: "titus-fallen" },
      lines: [
        "Cold Stands week. Most throats shut. One kid still screaming your name from the grates.",
        "Titus. Sand in his grin. Scout’s eyes.",
        "“They’re quiet. I’m not. I’ll run streets for you — Felix’s odds, next card, alley rumors. You stay ugly. I’ll stay loud.”",
      ],
      choices: [
        {
          text: "Run. Bring me the next fighter’s tell.",
          tone: "pragmatic",
          reply: ["He salutes wrong on purpose. Already gone."],
          effects: { rivalAct: "II", flag: "titus-street-runner", flag2: "titus-studying", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "rival-titus-runner" },
        },
        {
          text: "You’re the only cheer that counts. Eat first.",
          tone: "kind",
          reply: ["Takes the crust like a theft. “Don’t mother me.” Runs anyway."],
          effects: { rivalAct: "II", flag: "titus-street-runner", attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "rival-titus-runner" },
        },
        {
          text: "Loud is a weapon. Keep swinging it.",
          tone: "defiant",
          reply: ["“Assignment accepted.”"],
          effects: { rivalAct: "II", flag: "titus-street-runner", attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "rival-titus-runner" },
        },
        {
          text: "Sell Felix’s tip sheet back to Felix. Split.",
          tone: "greedy",
          reply: ["He considers capitalism. “Maybe. After I cheer.”"],
          effects: { rivalAct: "II", flag: "titus-street-runner", attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "rival-titus-runner" },
        },
      ],
    },
    {
      id: "rival-titus-act3",
      rival: "titus",
      character: "titus",
      act: "III",
      priority: 87,
      once: true,
      scene: "district",
      when: { requireFlags: ["act3", "rival-titus-met"], forbidFlag: "titus-fallen" },
      lines: [
        "Kaeso’s forge light. Titus hangs too close to tougher cards — climbing to make you proud.",
        "“Booked myself up. Don’t look at me like that. You did ugly early. I’m doing ugly faster.”",
        "Spite has homework. Homework has bruises.",
      ],
      choices: [
        {
          text: "Proud’s cheaper than dead. Slow the climb.",
          tone: "kind",
          reply: ["He hates how that lands. Keeps one slower step."],
          effects: { rivalAct: "III", flag: "titus-forge", attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "rival-titus-forge" },
        },
        {
          text: "Watch once. Don’t touch the tongs. Then earn the hard card.",
          tone: "pragmatic",
          reply: ["He watches. Kaeso pretends not to approve."],
          effects: { rivalAct: "III", flag: "titus-forge", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "rival-titus-forge" },
        },
        {
          text: "Steal the footwork. Leave the sermons.",
          tone: "defiant",
          reply: ["“Already stealing.”"],
          effects: { rivalAct: "III", flag: "titus-forge", attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "rival-titus-forge" },
        },
        {
          text: "Pay Kaeso scrap rate for a tip. Kid learns economics.",
          tone: "greedy",
          reply: ["Kaeso takes the coin. Titus learns both."],
          effects: { gold: -5, rivalAct: "III", flag: "titus-forge", attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "rival-titus-forge" },
        },
      ],
    },
    {
      id: "rival-titus-act4",
      rival: "titus",
      character: "titus",
      act: "IV",
      priority: 89,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4", "rival-titus-met"] },
      lines: [
        "Titus hears Fix rumors and tastes opportunity like blood.",
        "“You fall upstairs, I climb the empty rung.” No apology. Clear math.",
        "“Unless you don't fall. Then I keep studying.”",
      ],
      choices: [
        {
          text: "Climb clean. Don't inherit my mistakes.",
          tone: "kind",
          reply: ["“…Weird advice from a diving board.” He keeps it."],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Rung's occupied. Study the Fix odds instead.",
          tone: "pragmatic",
          reply: ["He scowls. Then listens. Hunger adapts."],
          effects: { rivalAct: "IV", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Try me after the glove stands up.",
          tone: "defiant",
          reply: ["“Calendar's marked.”"],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "I'll sell you my dive tell for lunch money.",
          tone: "greedy",
          reply: ["He pays too fast. “Don't make it fake.”"],
          effects: { gold: 4, rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-titus-act5",
      rival: "titus",
      character: "titus",
      act: "V",
      priority: 100,
      once: true,
      scene: "grandstand",
      when: { requireFlags: ["act5", "rival-titus-met"], forbidFlag: "titus-fallen" },
      lines: [
        "You in the Chair’s shadow. Titus on the sand line — or, if you spared him, already wearing street-captain chalk on his knuckles.",
        "“Your spot.” He taps his chest. Hungry. Loyal if you kept him. Climbing either way.",
      ],
      choices: [
        {
          text: "Street captain — keep the alleys honest.",
          tone: "pragmatic",
          reply: ["He salutes wrong on purpose. Already running."],
          effects: { rivalAct: "V", flag: "titus-ending", flag2: "titus-street-captain", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Then make it uglier than I did — and smarter.",
          tone: "defiant",
          reply: ["Too many teeth. “Assignment accepted.”"],
          effects: { rivalAct: "V", flag: "titus-ending", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Eat. Train. Don’t let the Chair invent you.",
          tone: "kind",
          reply: ["Hates how that lands. Keeps it."],
          effects: { rivalAct: "V", flag: "titus-ending", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Nix’ll sell ‘street captain’ shirts by morning.",
          tone: "greedy",
          reply: ["“I want a cut.” Nix: already calculating."],
          effects: { rivalAct: "V", flag: "titus-ending", gold: 5, attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },

    /* ========== AURELIUS — Act IV CENTERPIECE ========== */
    {
      id: "rival-aurelius-act1",
      rival: "aurelius",
      character: "aurelius",
      act: "I",
      priority: 70,
      once: true,
      scene: "grandstand",
      lines: [
        "Aurelius's imperial steel doesn't nick the way pit iron does. Custom edge. Private trainer shadowing the rail.",
        "He glances once — inventory, not introduction.",
        "“Warm-up meat.” To the trainer, not to you. “Keep the pairing clean. Don't scuff the polish.”",
      ],
      choices: [
        {
          text: "Polish scratches. Remember my name when it does.",
          tone: "defiant",
          reply: ["He doesn't ask for it. The trainer writes something anyway."],
          effects: { rivalMeet: "aurelius", rivalAct: "I", flag: "rival-aurelius-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Clean pairings still bleed.",
          tone: "pragmatic",
          reply: ["A flicker. Annoyance, not fear."],
          effects: { rivalMeet: "aurelius", rivalAct: "I", flag: "rival-aurelius-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Good luck with the inheritance fantasy.",
          tone: "kind",
          reply: ["“…What.” Too sharp. You hit a nerve you weren't aiming for."],
          effects: { rivalMeet: "aurelius", rivalAct: "I", flag: "rival-aurelius-met", flag2: "aurelius-chair-dream", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "How much for the trainer's notes?",
          tone: "greedy",
          reply: ["Trainer laughs. Aurelius doesn't. “Out.”"],
          effects: { rivalMeet: "aurelius", rivalAct: "I", flag: "rival-aurelius-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-aurelius-act2",
      rival: "aurelius",
      character: "aurelius",
      act: "II",
      priority: 74,
      once: true,
      scene: "colosseum",
      when: { requireFlag: "rival-aurelius-met", forbidFlag: "aurelius-fallen" },
      lines: [
        "After Drusus, Aurelius sneers from the rails — still above the mud, gilt catching cold light.",
        "“You killed their darling. Cute. Inheritance isn’t a riot. It’s a schedule.”",
        "Private trainer shadow. Warm-up meat still on his tongue.",
      ],
      choices: [
        {
          text: "Schedules slip. Ask the sand.",
          tone: "defiant",
          reply: ["He turns away first. Crack in the glance economy."],
          effects: { rivalAct: "II", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "I’ll be on whatever card they chalk.",
          tone: "pragmatic",
          reply: ["“They chalk what they’re told.”"],
          effects: { rivalAct: "II", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Hope the Chair’s fondness is real for your sake.",
          tone: "kind",
          reply: ["He hates pity. “Don’t pity blood.”"],
          effects: { rivalAct: "II", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Bet against your schedule. Long odds pay.",
          tone: "greedy",
          reply: ["“Vulgar.” Trainer coughs."],
          effects: { rivalAct: "II", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-aurelius-act3",
      rival: "aurelius",
      character: "aurelius",
      act: "III",
      priority: 88,
      once: true,
      scene: "grandstand",
      when: { requireFlags: ["act3", "rival-aurelius-met"], forbidFlag: "aurelius-fallen" },
      lines: [
        "Your name eclipses his. High Box gaze drifts. Aurelius finally steps down from the rail into the card-noise.",
        "Sweat at the hairline the gilt usually hid.",
        "“They’re watching you.” Accusation against the weather. “Warm-up meat doesn’t get mirrored salutes.”",
      ],
      choices: [
        {
          text: "Then stop calling me meat.",
          tone: "defiant",
          reply: ["Jaw tight. “Temporary elevation.”"],
          effects: { rivalAct: "III", flag: "aurelius-sweating", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Gaze moves. Steel still decides.",
          tone: "pragmatic",
          reply: ["“Steel I was given. Don’t forget who gives.”"],
          effects: { rivalAct: "III", flag: "aurelius-sweating", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "You can still walk away from a Chair that isn’t love.",
          tone: "kind",
          reply: ["Ill at the word love. “Inheritance isn’t romance.”"],
          effects: { rivalAct: "III", flag: "aurelius-sweating", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Felix’ll juice panic odds if you keep sweating.",
          tone: "greedy",
          reply: ["The sweat already priced itself."],
          effects: { rivalAct: "III", flag: "aurelius-sweating", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-aurelius-act4-spared",
      rival: "aurelius",
      character: "aurelius",
      act: "IV",
      priority: 1,
      once: true,
      scene: "colosseum",
      when: {
        requireFlags: ["act4", "rival-aurelius-met", "aurelius-spared", "__legacy-aurelius-centerpiece__"],
      },
      lines: ["Legacy beat disabled — Act IV fate choice owns this path."],
      choices: [
        {
          text: "…",
          tone: "pragmatic",
          reply: ["…"],
          effects: { rivalAct: "IV" },
        },
      ],
    },
    {
      id: "rival-aurelius-act4-killed",
      rival: "aurelius",
      character: "aurelius",
      act: "IV",
      priority: 130,
      once: true,
      scene: "district",
      when: {
        requireFlags: ["act4", "rival-aurelius-met", "aurelius-beaten"],
        forbidFlag: "aurelius-spared",
        forbidFlags: ["aurelius-act4-centerpiece"],
      },
      lines: [
        "Even without a spare, Act IV finds Aurelius outside Livia's with a bandage and a ruined schedule.",
        "“You beat the favorite.” Bitter. “Did you see the Chair turn away?”",
        "“I spent my whole life earning one nod from that box. You took it in one bout.”",
      ],
      choices: [
        {
          text: "I remember. Do you remember the sand?",
          tone: "defiant",
          reply: ["“Every grain.”"],
          effects: { rivalAct: "IV", flag: "aurelius-act4-beaten", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "I came for the purse. You can keep the nod.",
          tone: "pragmatic",
          reply: ["“Deals are how favorites die.”"],
          effects: { rivalAct: "IV", flag: "aurelius-act4-beaten", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Clinic first. Philosophy later.",
          tone: "kind",
          reply: ["Livia: “Both of you out of my doorway.”"],
          effects: { rivalAct: "IV", flag: "aurelius-act4-beaten", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Scandal purses pay. Stay alive for the rematch market.",
          tone: "greedy",
          reply: ["He hates that you're right."],
          effects: { rivalAct: "IV", flag: "aurelius-act4-beaten", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-aurelius-act5",
      rival: "aurelius",
      character: "aurelius",
      act: "V",
      priority: 105,
      once: true,
      scene: "tavern",
      when: { requireFlags: ["act5", "rival-aurelius-met", "aurelius-drug-wreck"], forbidFlag: "aurelius-fallen" },
      lines: [
        "Back corner of the district. Aurelius — lotus dust on gilt that isn’t gilt anymore.",
        "Between hits he spills High Box court secrets like loose change. Hilarious. Useful. Pathetic.",
        "“He never cared about pedigree…” Laugh-cough. “Only tickets. You sat. I drank.”",
      ],
      choices: [
        {
          text: "Keep talking. Mara’s listening.",
          tone: "pragmatic",
          reply: ["He does. Mara pretends to wipe a cup. Intel lands."],
          effects: { rivalAct: "V", flag: "aurelius-ending", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Drink water. Secrets can wait one hour.",
          tone: "kind",
          reply: ["He tries. Spills water too. Still talks."],
          effects: { rivalAct: "V", flag: "aurelius-ending", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Pedigree’s a punchline. Own it.",
          tone: "defiant",
          reply: ["Ugly laugh. “I’ll toast the Chair with the wrong hand.”"],
          effects: { rivalAct: "V", flag: "aurelius-ending", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Sell me the next secret. Cash only.",
          tone: "greedy",
          reply: ["He names a clerk. Takes coin. Forgets he sold it."],
          effects: { gold: -6, rivalAct: "V", flag: "aurelius-ending", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-aurelius-act5-fallen",
      rival: "aurelius",
      character: "aurelius",
      act: "V",
      priority: 104,
      once: true,
      scene: "grandstand",
      when: { requireFlags: ["act5", "rival-aurelius-met", "aurelius-gilded-trophy"], forbidFlag: "aurelius-drug-wreck", allowFallen: true },
      lines: [
        "Varro’s truth is out. Pedigree was never the point.",
        "Aurelius’s gilt is a trophy on your wall — or dust on the step where you left his helmet.",
        "The Chair he believed was inheritance has your shadow in it. Favorite erased.",
      ],
      choices: [
        {
          text: "Sand doesn’t do inheritance. Only occupancy.",
          tone: "pragmatic",
          reply: ["The rail agrees by staying empty."],
          effects: { rivalAct: "V", flag: "aurelius-ending", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Hate the Chair. Don’t haunt yourself.",
          tone: "kind",
          reply: ["Too late for him. Not for you — yet."],
          effects: { rivalAct: "V", flag: "aurelius-ending", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "You wanted a schedule. I took a seat.",
          tone: "defiant",
          reply: ["Favorites learn late. Some don’t learn."],
          effects: { rivalAct: "V", flag: "aurelius-ending", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Nix’ll sell ‘fallen favorite’ relics. Pass.",
          tone: "greedy",
          reply: ["Nix: already priced. You walk."],
          effects: { rivalAct: "V", flag: "aurelius-ending", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },


    /* ========== QUINTUS ========== */
    {
      id: "rival-quintus-act1",
      rival: "quintus",
      character: "quintus",
      act: "I",
      priority: 75,
      once: true,
      scene: "tavern",
      lines: [
        "Quintus at Mara’s bar. Wax tablet like scripture. Stylus ticking. Foot diagrams.",
        "“Stance. Forty-degree open. Recovery — sorry — pause after the cut looks long.” Blushes. Keeps writing.",
      ],
      choices: [
        {
          text: "Stop measuring me like an aqueduct.",
          tone: "defiant",
          reply: ["“Aqueducts don't dodge. You do. That's the interesting part.”"],
          effects: { rivalMeet: "quintus", rivalAct: "I", flag: "rival-quintus-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "What angle beats that pause?",
          tone: "pragmatic",
          reply: ["He brightens. Shows a triangle. “Hypothetically.”"],
          effects: { rivalMeet: "quintus", rivalAct: "I", flag: "rival-quintus-met", flag2: "quintus-notes", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Buy him a cup so the stylus slows down.",
          tone: "kind",
          reply: ["Mara pours. Tablet still ticks. “Thank you. Also: your left heel.”"],
          effects: { gold: -3, rivalMeet: "quintus", rivalAct: "I", flag: "rival-quintus-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Sell those notes to Felix. Split.",
          tone: "greedy",
          reply: ["“Data isn't chalk.” Pause. “Unless… no. Ethics. Also profit. Conflicted.”"],
          effects: { rivalMeet: "quintus", rivalAct: "I", flag: "rival-quintus-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-quintus-act2",
      rival: "quintus",
      character: "quintus",
      act: "II",
      priority: 83,
      once: true,
      scene: "tavern",
      when: { requireFlag: "rival-quintus-met", forbidFlag: "quintus-fallen" },
      lines: [
        "Wax tablet. New columns: GATE_WEIGHT · MATCHUP_ENGINE · ODDS_DRIFT.",
        "“High Box doesn’t just watch. It schedules.” Stylus tap. “I’m mapping how they engineer pairings.”",
        "“Please don’t die before the dataset finishes.”",
      ],
      choices: [
        {
          text: "Keep mapping. Feed me the soft matchups.",
          tone: "pragmatic",
          reply: ["“Correct. Unethical. Correct.”"],
          effects: { rivalAct: "II", flag: "quintus-notes", flag2: "quintus-box-map", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Call MEASURED FEINT loud so the cheap seats learn.",
          tone: "defiant",
          reply: ["“One shout allowed.”"],
          effects: { rivalAct: "II", flag: "quintus-notes", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Dataset includes clinic visits. Be careful.",
          tone: "kind",
          reply: ["Adds column LIVIA. Solemn."],
          effects: { rivalAct: "II", flag: "quintus-notes", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "License the map to Nix.",
          tone: "greedy",
          reply: ["“Absolutely not.” Pause. “…Royalty structure?”"],
          effects: { rivalAct: "II", flag: "quintus-notes", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-quintus-act3",
      rival: "quintus",
      character: "quintus",
      act: "III",
      priority: 85,
      once: true,
      scene: "tavern",
      when: { requireFlags: ["act3", "rival-quintus-met"], forbidFlag: "quintus-fallen" },
      lines: [
        "Tablet nearly full. Gate timings. Odds curves. Your recovery frames.",
        "“You’re a fascinating dataset.” Blush. “Also a person. Secondary.”",
        "“When the rematch comes and the crowd wants blood — remember I know which trapdoors lie.”",
      ],
      choices: [
        {
          text: "Secondary’s fine. Keep the math honest.",
          tone: "pragmatic",
          reply: ["“Honest math is the only romance I trust.”"],
          effects: { rivalAct: "III", flag: "quintus-obsessed", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Person first. Dataset if I say so.",
          tone: "kind",
          reply: ["Underlines PERSON. Twice."],
          effects: { rivalAct: "III", flag: "quintus-obsessed", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Solve me in the sand. Not on wax.",
          tone: "defiant",
          reply: ["“Hypothesis: bout. Control: pain.”"],
          effects: { rivalAct: "III", flag: "quintus-obsessed", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "I’ll sell anonymized timing to senators.",
          tone: "greedy",
          reply: ["“Anonymized.” Ethics collapsing. “No.”"],
          effects: { rivalAct: "III", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-quintus-act4",
      rival: "quintus",
      character: "quintus",
      act: "IV",
      priority: 96,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4", "rival-quintus-met"] },
      lines: [
        "Quintus intercepts you with the tablet held like a warrant.",
        "“Felix's Act IV odds don't match the math.” Stylus tap. Tap. “House juice. Dive geometry. Variance that isn't variance.”",
        "“Quietly: don't trust the pretty fall's payout curve without reading the glove as a variable.”",
      ],
      choices: [
        {
          text: "I hear you. Soft knees. Hard eyes.",
          tone: "pragmatic",
          reply: ["He sketches soft knees. Somehow helpful."],
          effects: { rivalAct: "IV", flag: "quintus-fix-warn", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "rival-quintus-odds-warn" },
        },
        {
          text: "Say it louder. Make Felix sweat.",
          tone: "defiant",
          reply: ["“Volume increases risk.” He still raises his voice half a notch."],
          effects: { rivalAct: "IV", flag: "quintus-fix-warn", attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "rival-quintus-odds-warn" },
        },
        {
          text: "Thanks. Go home before chalk boys notice.",
          tone: "kind",
          reply: ["“Home is the tablet.” He leaves anyway."],
          effects: { rivalAct: "IV", flag: "quintus-fix-warn", attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "rival-quintus-odds-warn" },
        },
        {
          text: "I'll buy the page. Mara's elites pay for anomalies.",
          tone: "greedy",
          reply: ["He sells a copy. Retains the original. “Science funding.”"],
          effects: { gold: -7, rivalAct: "IV", flag: "quintus-fix-warn", attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "rival-quintus-odds-warn" },
        },
      ],
    },
    {
      id: "rival-quintus-act5",
      rival: "quintus",
      character: "quintus",
      act: "V",
      priority: 96,
      once: true,
      scene: "grandstand",
      when: { requireFlags: ["act5", "rival-quintus-met"], forbidFlag: "quintus-fallen" },
      lines: [
        "Everyone else is loud about the Chair. Quintus flips a clean wax tablet — or, if you spared him, a trapdoor sketch.",
        "“New era. Variables: you, crowd hunger, Empire tax, Felix-or-Cassius.” Stylus ready.",
        "If the sabotage flag’s lit: “Gate three hangs heavy. I tilted it. Don’t thank me in public.”",
      ],
      choices: [
        {
          text: "Chart carefully. Include clinic capacity.",
          tone: "kind",
          reply: ["Column added: LIVIA_LOAD."],
          effects: { rivalAct: "V", flag: "quintus-ending", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Keep the Measured Feint column. Era still needs teeth.",
          tone: "pragmatic",
          reply: ["Underlines it. “Exclusive. Documented.”"],
          effects: { rivalAct: "V", flag: "quintus-ending", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Emotion’s optional. Loyalty isn’t.",
          tone: "defiant",
          reply: ["Writes LOYALTY as a constant. Surprised at himself."],
          effects: { rivalAct: "V", flag: "quintus-ending", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Sell the era chart to Nix as a souvenir map.",
          tone: "greedy",
          reply: ["Negotiates a percentage without looking up."],
          effects: { gold: 9, rivalAct: "V", flag: "quintus-ending", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },


    /* ===== ACT IV SPARE / KILL OUTCOMES (crowd demands blood) ===== */
    {
      id: "rival-sabina-act4-spare",
      rival: "sabina",
      character: "sabina",
      act: "IV",
      priority: 150,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4", "sabina-act4-spared"], forbidFlag: "sabina-fallen" },
      lines: [
        "Thumbs still down in the stands. You spare her anyway.",
        "You tear her family’s debt ledger in the alley behind Mara’s — pages fluttering like bad odds.",
        "Sabina doesn’t cry. She checks your left flinch like a promise. “Ride or die. Throne or mud. I’m not going back to their interest rates.”",
      ],
      choices: [
        {
          text: "Then we take the Chair with both names on it.",
          tone: "kind",
          reply: ["She bumps your shoulder. Brief. Real. “Don’t send decrees. Send linen. And show up.”"],
          effects: { romance: 2, rivalAct: "IV", flag: "sabina-throne", flag2: "sabina-debt-torn", endingSabina: "romance", attitude: { mercy: 1 }, reputation: { kind: 1 }, clue: "sabina-debt-torn" },
        },
        {
          text: "Debt’s dead. Rematch later — as partners.",
          tone: "pragmatic",
          reply: ["“Partners.” She tastes it. Keeps it."],
          effects: { romance: 1, rivalAct: "IV", flag: "sabina-throne", flag2: "sabina-debt-torn", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, clue: "sabina-debt-torn" },
        },
        {
          text: "Crowd can boo. We don’t.",
          tone: "defiant",
          reply: ["Almost a smile. “Good.”"],
          effects: { romance: 1, rivalAct: "IV", flag: "sabina-throne", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Nix’ll hate that we burned inventory.",
          tone: "greedy",
          reply: ["“Let him.” Debt ash on her boots."],
          effects: { rivalAct: "IV", flag: "sabina-throne", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-sabina-act4-kill",
      rival: "sabina",
      character: "sabina",
      act: "IV",
      priority: 150,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4", "sabina-fallen"], allowFallen: true },
      lines: [
        "Crowd roar fat as a festival. Purse hits your palm hard.",
        "By morning her family’s debt is chalked for auction on the market board.",
        "Mara leaves an empty cup at Sabina’s table. No speech. Just weight.",
      ],
      choices: [
        {
          text: "Rome wanted blood. I paid.",
          tone: "defiant",
          reply: ["Nix already prices a silhouette. Mara doesn’t look up."],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 }, clue: "sabina-debt-auction" },
        },
        {
          text: "Auction’s ugly. Empty cup noted.",
          tone: "pragmatic",
          reply: ["“Noted doesn’t fill cups,” Mara says. Pours for someone else."],
          effects: { rivalAct: "IV", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, clue: "sabina-debt-auction" },
        },
        {
          text: "Leave the cup. Don’t narrate it.",
          tone: "kind",
          reply: ["Mara: “Finally.”"],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Bid the debt myself. Flip it.",
          tone: "greedy",
          reply: ["Felix loves you for a second. Dangerous."],
          effects: { gold: 12, rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 }, clue: "sabina-debt-auction" },
        },
      ],
    },
    {
      id: "rival-titus-act4-spare",
      rival: "titus",
      character: "titus",
      act: "IV",
      priority: 148,
      once: true,
      scene: "pit",
      when: { requireFlags: ["act4", "titus-act4-spared"], forbidFlag: "titus-fallen" },
      lines: [
        "Brief boo from the stands. Titus spits chalk and grins anyway.",
        "“They wanted me dead. You kept the runner.” He taps his chest. “Street captain when you take the Chair. I already scout like one.”",
      ],
      choices: [
        {
          text: "Captain’s yours. Don’t die proving it.",
          tone: "kind",
          reply: ["“Boring advice. Keeping it.”"],
          effects: { rivalAct: "IV", flag: "titus-street-captain", flag2: "titus-loyal", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Bring me Act V odds before Felix smiles.",
          tone: "pragmatic",
          reply: ["Already moving."],
          effects: { rivalAct: "IV", flag: "titus-street-captain", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Boo louder next time. Loyalty’s quieter.",
          tone: "defiant",
          reply: ["“Loud’s my job. Quiet’s yours.”"],
          effects: { rivalAct: "IV", flag: "titus-street-captain", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Captain takes a cut of alley tips.",
          tone: "greedy",
          reply: ["Handshake. Street math."],
          effects: { gold: 6, rivalAct: "IV", flag: "titus-street-captain", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-titus-act4-kill",
      rival: "titus",
      character: "titus",
      act: "IV",
      priority: 148,
      once: true,
      scene: "pit",
      when: { requireFlags: ["act4", "titus-fallen"], allowFallen: true },
      lines: [
        "Big roar. Fat purse. Titus on the sand still grinning.",
        "“If anyone… ended the run…” Breath thin. Proud. “Glad it was you.”",
        "Later: empty spot by the grates. No lecture from the district.",
      ],
      choices: [
        {
          text: "He climbed ugly. He finished proud.",
          tone: "defiant",
          reply: ["Grates stay quiet where he used to scream."],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Purse noted. Grate noted. Move.",
          tone: "pragmatic",
          reply: ["Rome already moved."],
          effects: { rivalAct: "IV", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Leave the grate empty on purpose.",
          tone: "kind",
          reply: ["Kids chalk a wrong name once. Then stop."],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Nix — no ‘hungry kid’ merch.",
          tone: "greedy",
          reply: ["Nix: “Already decided. Temporary ethics.”"],
          effects: { rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-decimus-act4-spare",
      rival: "decimus",
      character: "decimus",
      act: "IV",
      priority: 147,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4", "decimus-act4-spared"], forbidFlag: "decimus-fallen" },
      lines: [
        "Decimus stands when he wanted to fall. Disgust like a clean blade.",
        "“You made me a pity case.” Soft. Furious. “I will not be your corner-man. Don’t ask.”",
        "He walks. Bran watches the sundial like it owes an apology.",
      ],
      choices: [
        {
          text: "Fair. I denied your exit.",
          tone: "pragmatic",
          reply: ["He doesn’t look back."],
          effects: { rivalAct: "IV", flag: "decimus-corner-refused", flag2: "decimus-bitter", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "I wanted you alive. That was selfish.",
          tone: "kind",
          reply: ["“Selfish’s honest. Still wrong.”"],
          effects: { rivalAct: "IV", flag: "decimus-corner-refused", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Corner yourself then. I’m not begging.",
          tone: "defiant",
          reply: ["Jaw tight. Door."],
          effects: { rivalAct: "IV", flag: "decimus-corner-refused", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Pity purses pay. Want a cut of the scandal?",
          tone: "greedy",
          reply: ["“No.” Absolute."],
          effects: { rivalAct: "IV", flag: "decimus-corner-refused", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-decimus-act4-kill",
      rival: "decimus",
      character: "decimus",
      act: "IV",
      priority: 147,
      once: true,
      scene: "colosseum",
      when: { requireFlags: ["act4", "decimus-fallen"], allowFallen: true },
      lines: [
        "He meets your eyes ready — clean warrior’s exit on the sand.",
        "Quiet nod. Gratitude without a speech. Big crowd roar. Fat purse.",
        "You claim his notched veteran’s keepsake. Legacy with teeth.",
      ],
      choices: [
        {
          text: "Exit earned. Keepsake carried.",
          tone: "pragmatic",
          reply: ["Bran nods once at the sundial. That’s the eulogy."],
          effects: { rivalAct: "IV", flag: "decimus-keepsake", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, clue: "decimus-keepsake" },
        },
        {
          text: "Thank you for the nod.",
          tone: "kind",
          reply: ["The nod was the thank-you."],
          effects: { rivalAct: "IV", flag: "decimus-keepsake", attitude: { mercy: 1 }, reputation: { kind: 1 }, clue: "decimus-keepsake" },
        },
        {
          text: "Sand keeps the honest ones.",
          tone: "defiant",
          reply: ["Roar answers for him."],
          effects: { rivalAct: "IV", flag: "decimus-keepsake", attitude: { spite: 1 }, reputation: { defiant: 1 }, clue: "decimus-keepsake" },
        },
        {
          text: "Nix — no farm-joke merch.",
          tone: "greedy",
          reply: ["Nix: “Keepsake exclusive. Fine.”"],
          effects: { rivalAct: "IV", flag: "decimus-keepsake", attitude: { humor: 1 }, reputation: { greedy: 1 }, clue: "decimus-keepsake" },
        },
      ],
    },
    {
      id: "rival-quintus-act4-spare",
      rival: "quintus",
      character: "quintus",
      act: "IV",
      priority: 149,
      once: true,
      scene: "tavern",
      when: { requireFlags: ["act4", "quintus-act4-spared"], forbidFlag: "quintus-fallen" },
      lines: [
        "Quintus lives at Mara’s bar now — tablet, stylus, coaster stained with odds.",
        "“I’ll crack Felix’s live lines for you. Real edge.” Eyes bright. “And the pit’s trapdoors? Gate weights? I surveyed them. Act V finale tilts if you want it to.”",
      ],
      choices: [
        {
          text: "Hack the lines. Sabotage the finale.",
          tone: "pragmatic",
          reply: ["Columns added: LIVE_EDGE · TRAPDOOR. “Responsible villainy.”"],
          effects: { rivalAct: "IV", flag: "quintus-odds-hacker", flag2: "quintus-arena-sabotage", flag3: "quintus-lives-at-mara", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, clue: "quintus-odds-edge" },
        },
        {
          text: "Do both. Don’t get caught.",
          tone: "defiant",
          reply: ["“Volume increases risk. Noted. Doing it quieter.”"],
          effects: { rivalAct: "IV", flag: "quintus-odds-hacker", flag2: "quintus-arena-sabotage", attitude: { spite: 1 }, reputation: { defiant: 1 }, clue: "quintus-odds-edge" },
        },
        {
          text: "Thanks. Sleep sometimes.",
          tone: "kind",
          reply: ["Adds SLEEP column. Leaves it blank."],
          effects: { rivalAct: "IV", flag: "quintus-odds-hacker", flag2: "quintus-arena-sabotage", attitude: { mercy: 1 }, reputation: { kind: 1 }, clue: "quintus-odds-edge" },
        },
        {
          text: "Take a cut of every cracked line.",
          tone: "greedy",
          reply: ["Negotiates a percentage without looking up."],
          effects: { gold: -4, rivalAct: "IV", flag: "quintus-odds-hacker", flag2: "quintus-arena-sabotage", attitude: { humor: 1 }, reputation: { greedy: 1 }, clue: "quintus-odds-edge" },
        },
      ],
    },
    {
      id: "rival-quintus-act4-kill",
      rival: "quintus",
      character: "quintus",
      act: "IV",
      priority: 149,
      once: true,
      scene: "colosseum",
      when: { requireFlags: ["act4", "quintus-fallen"], allowFallen: true },
      lines: [
        "Stands love seeing the know-it-all flattened. Fat lump-sum purse.",
        "You claim his surface notes — half a tablet of timings. The deep map dies with him.",
      ],
      choices: [
        {
          text: "Surface notes. Better than nothing.",
          tone: "pragmatic",
          reply: ["Stylus stops mid-angle."],
          effects: { rivalAct: "IV", flag: "quintus-surface-notes", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "They cheered the silence. Fine.",
          tone: "defiant",
          reply: ["Mara will miss the geometry tax."],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Clinic tab closes. Sorry, Livia.",
          tone: "kind",
          reply: ["Livia: “Don’t apologize to me. Apologize to the waiting list.”"],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Auction the tablet scraps.",
          tone: "greedy",
          reply: ["Nix: already bidding against himself."],
          effects: { gold: 10, rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-aurelius-act4-spare",
      rival: "aurelius",
      character: "aurelius",
      act: "IV",
      priority: 155,
      once: true,
      scene: "colosseum",
      stageClass: "rival-centerpiece",
      when: { requireFlags: ["act4", "aurelius-act4-spared"], forbidFlag: "aurelius-fallen" },
      lines: [
        "You spare the King’s Favorite. Ego doesn’t crack — it detonates.",
        "He looks up at the High Box. The crowd is chanting your name, and he’s still on his knees.",
        "By nightfall he’s laughing wrong in Mara’s back corner — poppy-wine, lotus dust, gilt rings sold for hits.",
      ],
      choices: [
        {
          text: "Let the wreck talk. Secrets spill between hits.",
          tone: "pragmatic",
          reply: ["He already spilled one High Box name. Mara pretends not to hear. She heard."],
          effects: { rivalAct: "IV", flag: "aurelius-drug-wreck", flag2: "aurelius-spared", aureliusGrudge: false, attitude: { grit: 1 }, reputation: { pragmatic: 1 }, clue: "aurelius-drug-wreck", callback: "rival-aurelius-wreck" },
        },
        {
          text: "Dark comedy. Don’t put it on merch yet.",
          tone: "kind",
          reply: ["Nix: “Yet.”"],
          effects: { rivalAct: "IV", flag: "aurelius-drug-wreck", attitude: { mercy: 1 }, reputation: { kind: 1 }, clue: "aurelius-drug-wreck", callback: "rival-aurelius-wreck" },
        },
        {
          text: "Pedigree ends in a cup. Good.",
          tone: "defiant",
          reply: ["He toasts you with the wrong hand. Spills."],
          effects: { rivalAct: "IV", flag: "aurelius-drug-wreck", attitude: { spite: 1 }, reputation: { defiant: 1 }, clue: "aurelius-drug-wreck", callback: "rival-aurelius-wreck" },
        },
        {
          text: "Buy his leftover gilt cheap.",
          tone: "greedy",
          reply: ["Trainer sells a ring. Aurelius doesn’t notice."],
          effects: { gold: -8, rivalAct: "IV", flag: "aurelius-drug-wreck", attitude: { humor: 1 }, reputation: { greedy: 1 }, clue: "aurelius-drug-wreck", callback: "rival-aurelius-wreck" },
        },
      ],
    },
    {
      id: "rival-aurelius-act4-kill",
      rival: "aurelius",
      character: "aurelius",
      act: "IV",
      priority: 155,
      once: true,
      scene: "colosseum",
      stageClass: "rival-centerpiece",
      when: { requireFlags: ["act4", "aurelius-fallen"], allowFallen: true },
      lines: [
        "Biggest roar in the pit. Bounty purse like a festival tax.",
        "You claim his gilded trophy. Clout sticks to your wrists.",
        "In the High Box, the polite act drops early — the Leader looks at you like a schedule that just tore.",
      ],
      choices: [
        {
          text: "Trophy claimed. Chair can stare.",
          tone: "defiant",
          reply: ["Gilt catches torchlight. The rail goes quiet."],
          effects: { rivalAct: "IV", flag: "aurelius-gilded-trophy", flag2: "leader-polite-dropped", attitude: { spite: 1 }, reputation: { defiant: 1 }, clue: "aurelius-gilded-trophy" },
        },
        {
          text: "Favorite erased. Next variable.",
          tone: "pragmatic",
          reply: ["Felix rewrites the board with both hands."],
          effects: { rivalAct: "IV", flag: "aurelius-gilded-trophy", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, clue: "aurelius-gilded-trophy" },
        },
        {
          text: "Leave the helmet on a step. No speech.",
          tone: "kind",
          reply: ["Someone eventually steals it. Of course."],
          effects: { rivalAct: "IV", flag: "aurelius-gilded-trophy", attitude: { mercy: 1 }, reputation: { kind: 1 }, clue: "aurelius-gilded-trophy" },
        },
        {
          text: "License the trophy silhouette to Nix.",
          tone: "greedy",
          reply: ["Handshake before the roar dies."],
          effects: { gold: 14, rivalAct: "IV", flag: "aurelius-gilded-trophy", attitude: { humor: 1 }, reputation: { greedy: 1 }, clue: "aurelius-gilded-trophy" },
        },
      ],
    },

    /* Town whispers reacting to rivals */
    {
      id: "react-livia-rival-clinic",
      character: "healer",
      priority: 55,
      once: false,
      when: { requireCallback: "rival-clinic-recovery", cooldown: 1 },
      lines: [
        "Livia rinses a bowl that recently held someone famous enough to complain.",
        "“Some rivals recover on your tab. Some don’t walk back. Act IV made that my problem — and Rome’s entertainment.”",
        "“Don't make me invent a waiting list with gilt names on it.”",
      ],
      choices: [
        {
          text: "Keep them walking. I'll keep paying.",
          tone: "kind",
          reply: ["“Stupid. Useful.”"],
          effects: { bond: 1, reputation: { kind: 1 }, clearBout: true },
        },
        {
          text: "Walking rivals mean rematches. Fine by me.",
          tone: "pragmatic",
          reply: ["“Economy of bruises. Charted.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 }, clearBout: true },
        },
        {
          text: "If Aurelius mouths off, sedate him politely.",
          tone: "defiant",
          reply: ["“I heard the spare. Whole street did.”"],
          effects: { reputation: { defiant: 1 }, clearBout: true },
        },
        {
          text: "Bill Felix for Drusus's gilt polish stains.",
          tone: "greedy",
          reply: ["“I bill you. Distribution's your hobby.”"],
          effects: { reputation: { greedy: 1 }, clearBout: true },
        },
      ],
    },
    {
      id: "react-bran-decimus",
      character: "yard",
      priority: 52,
      once: true,
      when: { requireCallback: "rival-decimus-warn", requireFlag: "rival-decimus-met" },
      lines: [
        "Bran and the sundial. “Decimus talks soft. Listen anyway.”",
        "“We fought same card once. He wanted dirt. I wanted shift end. Both still true.”",
      ],
      choices: [
        {
          text: "I'll keep the High Box warning.",
          tone: "kind",
          reply: ["“Good. Sundial's evil. Chairs are worse.”"],
          effects: { bond: 1, reputation: { kind: 1 } },
        },
        {
          text: "Farm fund still a number?",
          tone: "pragmatic",
          reply: ["“Number with weather. He'll get there.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 } },
        },
        {
          text: "Tell him the Yard's open for quiet drinks.",
          tone: "defiant",
          reply: ["“Already is.”"],
          effects: { reputation: { defiant: 1 } },
        },
        {
          text: "Any side bet on him retiring?",
          tone: "greedy",
          reply: ["“Don't.”"],
          effects: { reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "react-kaeso-titus",
      character: "smith",
      priority: 52,
      once: true,
      when: { requireCallback: "rival-titus-forge" },
      lines: [
        "Kaeso doesn't look up. “Hungry kid's hanging on my quench like a question mark.”",
        "“He wants your angles. I want him away from the tongs. Compromise: he watches. You owe me quiet.”",
      ],
      choices: [
        {
          text: "I'll keep him off the tongs.",
          tone: "kind",
          reply: ["“Mm.”"],
          effects: { bond: 1, reputation: { kind: 1 } },
        },
        {
          text: "Let him learn honest heat.",
          tone: "pragmatic",
          reply: ["“Heat's honest. Kids aren't.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 } },
        },
        {
          text: "If he steals a billet I'll drag him back.",
          tone: "defiant",
          reply: ["“Do.”"],
          effects: { reputation: { defiant: 1 } },
        },
        {
          text: "Charge him scrap tuition.",
          tone: "greedy",
          reply: ["Kaeso almost smiles. “Already did.”"],
          effects: { reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "react-mara-sabina",
      character: "tavern",
      priority: 52,
      once: false,
      when: { requireFlag: "sabina-drink", cooldown: 2 },
      lines: [
        "Mara wipes a cup that tasted like almost-romance.",
        "“Sabina pays in silence. You paid in hesitation. Cute. Dangerous. Don't do speeches at my bar.”",
      ],
      choices: [
        {
          text: "No speeches. Another quiet round if she wants.",
          tone: "kind",
          reply: ["“I'll pour. You don't narrate.”"],
          effects: { bond: 1, romance: 1, reputation: { kind: 1 } },
        },
        {
          text: "Keep it rival-respect on the ledger.",
          tone: "pragmatic",
          reply: ["“Ledger's my favorite romance novel.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 } },
        },
        {
          text: "If Felix chalks us, break his chalk.",
          tone: "defiant",
          reply: ["“Already pricing the chalk funeral.”"],
          effects: { reputation: { defiant: 1 } },
        },
        {
          text: "Quiet rounds are inventory. Mark it.",
          tone: "greedy",
          reply: ["She marks it. Of course."],
          effects: { reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "react-felix-drusus",
      character: "bookie",
      priority: 50,
      once: true,
      when: { requireFlag: "rival-drusus-met", forbidFlag: "drusus-fallen", fanMin: 1 },
      lines: [
        "Felix buffs a ring. “Drusus still sells. You sell harder. I'm diversified.”",
        "“Don't cry for the horse. Cry for the odds.”",
      ],
      choices: [
        {
          text: "Diversify quieter.",
          tone: "pragmatic",
          reply: ["“Never.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 } },
        },
        {
          text: "Leave him an undercard that isn't humiliation.",
          tone: "kind",
          reply: ["“…Fine. Soft booking. Don't tell the chalk.”"],
          effects: { bond: 1, reputation: { kind: 1 } },
        },
        {
          text: "I'm not your second horse.",
          tone: "defiant",
          reply: ["“You're the stakes. Different species.”"],
          effects: { reputation: { defiant: 1 } },
        },
        {
          text: "Cut me into Drusus merch decay.",
          tone: "greedy",
          reply: ["He loves you for a second. Dangerous."],
          effects: { gold: 6, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "react-nix-aurelius",
      character: "market",
      priority: 58,
      once: true,
      when: { requireCallback: "rival-aurelius-humiliated" },
      lines: [
        "Nix's chalk dust. Eyes bright. “Favorite got spared. Street's writing songs that don't rhyme yet.”",
        "“I am not making 'mercy brand' scarves. Yet. Ask me tomorrow.”",
      ],
      choices: [
        {
          text: "Don't. Some humiliations aren't merch.",
          tone: "kind",
          reply: ["“Boring ethics. Noted. Temporary.”"],
          effects: { bond: 1, reputation: { kind: 1 } },
        },
        {
          text: "Wait until Act V. Better ending inventory.",
          tone: "pragmatic",
          reply: ["He underlines WAIT. “Professional.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 } },
        },
        {
          text: "If you print it, print the High Box dive mercy too.",
          tone: "defiant",
          reply: ["“Oh I will. Pair set.”"],
          effects: { reputation: { defiant: 1 }, flag: "nix-mercy-pair" },
        },
        {
          text: "Cut me in if you print.",
          tone: "greedy",
          reply: ["Handshake. Destiny's worst business model."],
          effects: { reputation: { greedy: 1 }, flag: "nix-mercy-pair" },
        },
      ],
    },
    {
      id: "react-mara-quintus",
      character: "tavern",
      priority: 50,
      once: true,
      when: { requireFlag: "quintus-notes" },
      lines: [
        "Mara points at a wax-stained coaster. “Surveyor's filing my bar as a lab.”",
        "“If he shouts MEASURED FEINT during last call, I'm charging a geometry tax.”",
      ],
      choices: [
        {
          text: "I'll pay the tax if he lands it.",
          tone: "kind",
          reply: ["“Romantic. Weird. Fine.”"],
          effects: { bond: 1, reputation: { kind: 1 } },
        },
        {
          text: "Let him. Math drinks quiet.",
          tone: "pragmatic",
          reply: ["“Quiet's relative.”"],
          effects: { bond: 1, reputation: { pragmatic: 1 } },
        },
        {
          text: "Tax Felix instead. Odds are geometry.",
          tone: "defiant",
          reply: ["She likes that too much."],
          effects: { reputation: { defiant: 1 } },
        },
        {
          text: "Sell 'Measured Feint' as a cocktail name.",
          tone: "greedy",
          reply: ["Already inventing the garnish."],
          effects: { gold: 5, reputation: { greedy: 1 } },
        },
      ],
    },
    /* ========== VALERIA — The Widow (after Sabina) ========== */
    {
      id: "rival-valeria-act1-killed",
      rival: "valeria",
      character: "valeria",
      act: "I",
      priority: 82,
      once: true,
      scene: "district",
      when: { requireFlag: "outcome-sabina-killed" },
      lines: [
        "Valeria oils a practice foil that never saw a parade. Knuckle wrap too neat for the pit.",
        "“She was better than me.” Flat. “That’s what concerns me about you.”",
        "No eulogy. Just a syllabus with blood in the margins.",
      ],
      choices: [
        {
          text: "Then stop comparing. Start cutting.",
          tone: "defiant",
          reply: ["“Students who talk get the second beat.” Almost a smile. Almost."],
          effects: { rivalMeet: "valeria", rivalAct: "I", flag: "rival-valeria-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "She rushed the deed. I rushed the blade. Different mistakes.",
          tone: "pragmatic",
          reply: ["She files that. “Interesting. Recalculating.”"],
          effects: { rivalMeet: "valeria", rivalAct: "I", flag: "rival-valeria-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "I didn’t want her debt auctioned.",
          tone: "kind",
          reply: ["“Wanting isn’t technique.” Pause. “Livia still sets a cup where her wrap used to dry.”"],
          effects: { rivalMeet: "valeria", rivalAct: "I", flag: "rival-valeria-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Grief sells. Nix’ll carve ‘Widow’ into pins by morning.",
          tone: "greedy",
          reply: ["“Merchandise my predecessor and I’ll invoice your tendons.”"],
          effects: { rivalMeet: "valeria", rivalAct: "I", flag: "rival-valeria-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-valeria-act1-spared",
      rival: "valeria",
      character: "valeria",
      act: "I",
      priority: 82,
      once: true,
      scene: "district",
      when: { requireFlag: "outcome-sabina-spared" },
      lines: [
        "Valeria finds you near the clinic rail. Sabina’s laugh is somewhere else — still breathing, still inconvenient.",
        "“I hear my predecessor has taken a particular interest in your little club.”",
        "The foil tips toward your left flinch like a teacher marking a wrong answer.",
      ],
      choices: [
        {
          text: "She chose a future. You chose a syllabus. Different weapons.",
          tone: "defiant",
          reply: ["“We’ll see which one still cuts.”"],
          effects: { rivalMeet: "valeria", rivalAct: "I", flag: "rival-valeria-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Interest isn’t ownership. Seat’s still open steel.",
          tone: "pragmatic",
          reply: ["Nod. “Then earn the delay. Sabina-timing will get you stabbed.”"],
          effects: { rivalMeet: "valeria", rivalAct: "I", flag: "rival-valeria-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "She’s alive. That still counts for something.",
          tone: "kind",
          reply: ["“It counts for unfinished homework.” Soft. Mean."],
          effects: { rivalMeet: "valeria", rivalAct: "I", flag: "rival-valeria-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Club dues are steep. Want a cut of the romance rumor?",
          tone: "greedy",
          reply: ["She walks. “Some ledgers aren’t for sale. Some are for stabbing.”"],
          effects: { rivalMeet: "valeria", rivalAct: "I", flag: "rival-valeria-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-valeria-act2",
      rival: "valeria",
      character: "valeria",
      act: "II",
      priority: 86,
      once: true,
      scene: "district",
      when: { requireFlag: "rival-valeria-met", forbidFlag: "valeria-fallen" },
      lines: [
        "Livia’s clinic. Valeria counting breaths the way she counts openings.",
        "“Aristocrats paid me to make their sons look sharp at dinners.” Dry. “You people bleed like you’re trying to pass a test.”",
        "She taps your guard twice. Waits. The third tap would have hurt.",
      ],
      choices: [
        {
          text: "Show me the second beat. I’ll pay in bruises.",
          tone: "pragmatic",
          reply: ["She does. Livia pretends not to watch. “Don’t thank me. Correct yourself.”"],
          effects: { rivalAct: "II", flag: "valeria-drill", attitude: { grit: 1 }, reputation: { pragmatic: 1 }, callback: "rival-valeria-drill" },
        },
        {
          text: "I’m not your pupil.",
          tone: "defiant",
          reply: ["“Good. Pupils flinch on one. Opponents die on two.”"],
          effects: { rivalAct: "II", flag: "valeria-drill", attitude: { spite: 1 }, reputation: { defiant: 1 }, callback: "rival-valeria-drill" },
        },
        {
          text: "Leave Livia’s floor cleaner than you found it.",
          tone: "kind",
          reply: ["“…Annoying.” She sheathes. “Fine. Cleaner.”"],
          effects: { rivalAct: "II", flag: "valeria-drill", attitude: { mercy: 1 }, reputation: { kind: 1 }, callback: "rival-valeria-drill" },
        },
        {
          text: "Bill the aristocrats for my lesson.",
          tone: "greedy",
          reply: ["“Already did. They think it’s fencing theory.” Coin finds your palm."],
          effects: { gold: 6, rivalAct: "II", flag: "valeria-drill", attitude: { humor: 1 }, reputation: { greedy: 1 }, callback: "rival-valeria-drill" },
        },
      ],
    },
    {
      id: "rival-valeria-act4",
      rival: "valeria",
      character: "valeria",
      act: "IV",
      priority: 92,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4", "rival-valeria-met"], forbidFlag: "valeria-fallen" },
      lines: [
        "Blood Games chalk on the gate. Valeria doesn’t whisper. She measures exits.",
        "“Crowds buy endings. I sell timing.” The foil rests like a period.",
        "“If you keep me, I drill. If you don’t — make it precise. She hated theater. So do I.”",
      ],
      choices: [
        {
          text: "Precision either way. No speeches.",
          tone: "pragmatic",
          reply: ["“Finally. A student who reads the room.”"],
          effects: { rivalAct: "IV", flag: "valeria-fate-warned", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "I’ll keep the second beat. Not the pity.",
          tone: "defiant",
          reply: ["Almost a smile. “Pity’s a first-beat mistake.”"],
          effects: { rivalAct: "IV", flag: "valeria-fate-warned", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Clinic still gets linen if you walk.",
          tone: "kind",
          reply: ["She looks toward Livia’s door. “Then walk me there after. Or don’t.”"],
          effects: { rivalAct: "IV", flag: "valeria-fate-warned", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Nix wants odds on ‘widow walks.’ Feed him a lie.",
          tone: "greedy",
          reply: ["One line. “That’s free. The next costs a tendon.”"],
          effects: { gold: 5, rivalAct: "IV", flag: "valeria-fate-warned", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-valeria-act4-spare",
      rival: "valeria",
      character: "valeria",
      act: "IV",
      priority: 148,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4", "valeria-act4-spared"], forbidFlag: "valeria-fallen" },
      lines: [
        "She lowers the point. Starts counting your openings out loud where Livia can hear.",
        "“Second beat. Again.” Not gratitude. Curriculum with a pulse.",
      ],
      choices: [
        {
          text: "Bill me in bruises. Keep the clinic clear.",
          tone: "kind",
          reply: ["“Deal.” Soft. “Don’t romanticize the syllabus.”"],
          effects: { rivalAct: "IV", flag: "valeria-clinic-drill", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Drill until Act V. Then we argue about roofs.",
          tone: "pragmatic",
          reply: ["Nod. Already chalking the next opening."],
          effects: { rivalAct: "IV", flag: "valeria-clinic-drill", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "I kept you. Don’t make me regret the delay.",
          tone: "defiant",
          reply: ["“Regret is a first-beat feeling. Move.”"],
          effects: { rivalAct: "IV", flag: "valeria-clinic-drill", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Sell ‘Second Beat’ as a clinic special.",
          tone: "greedy",
          reply: ["Livia: already inventing the price. Valeria: already correcting it."],
          effects: { gold: 4, rivalAct: "IV", flag: "valeria-clinic-drill", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-valeria-act4-kill",
      rival: "valeria",
      character: "valeria",
      act: "IV",
      priority: 148,
      once: true,
      scene: "pit",
      when: { requireFlags: ["act4", "valeria-fallen"], allowFallen: true },
      lines: [
        "Practice foil cooling in your hand. Valeria on the sand still counting — out of habit, not hope.",
        "“Interesting…” Breath thin. “Recalculating…”",
        "Livia sets an empty cup beside Sabina’s old spot. No lecture. Just arithmetic.",
      ],
      choices: [
        {
          text: "She wanted precision. She got it.",
          tone: "pragmatic",
          reply: ["The stands prefer louder endings. They take what they’re given."],
          effects: { rivalAct: "IV", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Curriculum closed.",
          tone: "defiant",
          reply: ["Kaeso eyes the foil like it might still teach."],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Leave the cup. Don’t fill it with speeches.",
          tone: "kind",
          reply: ["Mara nods once. That’s the whole sermon."],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Nix — no ‘Widow’ merch this week.",
          tone: "greedy",
          reply: ["Nix: “Temporary ethics. Noted.”"],
          effects: { rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },

    /* ========== MUSCA — The Little Bastard (after Titus) ========== */
    {
      id: "rival-musca-act1-killed",
      rival: "musca",
      character: "musca",
      act: "I",
      priority: 81,
      once: true,
      scene: "pit",
      when: { requireFlag: "outcome-titus-killed" },
      lines: [
        "Musca juggles a knife he shouldn’t own yet. Sand in his grin like a borrowed habit.",
        "“I’ve been practicing that sand trick of his. Want to see?”",
        "He says it like a dare and a prayer with the same mouth.",
      ],
      choices: [
        {
          text: "Show me. Don’t cry when it fails.",
          tone: "defiant",
          reply: ["“Failing’s free. Crying costs teeth.”"],
          effects: { rivalMeet: "musca", rivalAct: "I", flag: "rival-musca-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "He died proud. Don’t wear him like a costume.",
          tone: "pragmatic",
          reply: ["Grin flickers. “Costume’s all I got.”"],
          effects: { rivalMeet: "musca", rivalAct: "I", flag: "rival-musca-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Eat first. Knives second.",
          tone: "kind",
          reply: ["Takes the crust like theft. “Don’t mother me.” Eats anyway."],
          effects: { rivalMeet: "musca", rivalAct: "I", flag: "rival-musca-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Sell me the trick. I’ll sell it back to Felix.",
          tone: "greedy",
          reply: ["“…Weird.” He names a price too low. Hunger negotiating."],
          effects: { rivalMeet: "musca", rivalAct: "I", flag: "rival-musca-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-musca-act1-spared",
      rival: "musca",
      character: "musca",
      act: "I",
      priority: 81,
      once: true,
      scene: "pit",
      when: { requireFlag: "outcome-titus-spared" },
      lines: [
        "Musca leans on the grate Titus still cheers from — sometimes. Coin-smell on his jokes.",
        "“Titus told me your weaknesses. For three coins. Should’ve offered him four.”",
        "Proud of the betrayal. Hurt by the price.",
      ],
      choices: [
        {
          text: "Three coins buys rumors. Not endings.",
          tone: "defiant",
          reply: ["“Then buy a better ending.” Too many teeth."],
          effects: { rivalMeet: "musca", rivalAct: "I", flag: "rival-musca-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "What else did he sell? Exact.",
          tone: "pragmatic",
          reply: ["Lists two tells. Lies about a third. You catch the lie. He likes that."],
          effects: { rivalMeet: "musca", rivalAct: "I", flag: "rival-musca-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "He’s still breathing. Don’t make me choose between you.",
          tone: "kind",
          reply: ["“Already chose. I’m the upgrade.” Unconvinced."],
          effects: { rivalMeet: "musca", rivalAct: "I", flag: "rival-musca-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "I’ll pay five for his real tells. Outbid the ghost.",
          tone: "greedy",
          reply: ["Handshake too fast. Capitalism with scraped knuckles."],
          effects: { gold: -5, rivalMeet: "musca", rivalAct: "I", flag: "rival-musca-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-musca-act2",
      rival: "musca",
      character: "musca",
      act: "II",
      priority: 85,
      once: true,
      scene: "pit",
      when: { requireFlag: "rival-musca-met", forbidFlag: "musca-fallen" },
      lines: [
        "Mara’s door has a knife in it from across the street. Musca pretends innocence badly.",
        "“Fake retreat’s easy. Fake friendship’s harder.” He watches your feet. “You chase. I throw. Titus would be proud — or furious.”",
      ],
      choices: [
        {
          text: "Don’t chase. Cut the throw. Homework.",
          tone: "pragmatic",
          reply: ["He salutes wrong on purpose. Already practicing."],
          effects: { rivalAct: "II", flag: "musca-study", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Proud and furious can share a grate.",
          tone: "defiant",
          reply: ["“Assignment accepted.”"],
          effects: { rivalAct: "II", flag: "musca-study", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Pay Mara for the door. Then run tips for me.",
          tone: "kind",
          reply: ["Groans. Pays. Runs. Loyalty by accident."],
          effects: { gold: -3, rivalAct: "II", flag: "musca-study", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Sell Felix ‘fake retreat’ as a betting tell.",
          tone: "greedy",
          reply: ["Felix smiles like interest. Musca wants a cut of the smile."],
          effects: { gold: 5, rivalAct: "II", flag: "musca-study", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-musca-act4",
      rival: "musca",
      character: "musca",
      act: "IV",
      priority: 91,
      once: true,
      scene: "pit",
      when: { requireFlags: ["act4", "rival-musca-met"], forbidFlag: "musca-fallen" },
      lines: [
        "Blood Games heat. Musca tastes opportunity like blood and candy.",
        "“You fall, I climb. You keep me, I run alleys uglier than he did.” No apology. Clear math with a knife in it.",
      ],
      choices: [
        {
          text: "Run clean. Don’t inherit my mistakes.",
          tone: "kind",
          reply: ["“…Weird advice.” He keeps it anyway."],
          effects: { rivalAct: "IV", flag: "musca-fate-warned", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Alleys open either way. Study the Fix board.",
          tone: "pragmatic",
          reply: ["Scowls. Then listens. Hunger adapts."],
          effects: { rivalAct: "IV", flag: "musca-fate-warned", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Try me after the glove stands up.",
          tone: "defiant",
          reply: ["“Calendar’s marked. In knife.”"],
          effects: { rivalAct: "IV", flag: "musca-fate-warned", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "I’ll sell you my dive tell for lunch money.",
          tone: "greedy",
          reply: ["Pays too fast. “Don’t make it fake.”"],
          effects: { gold: 4, rivalAct: "IV", flag: "musca-fate-warned", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-musca-act4-spare",
      rival: "musca",
      character: "musca",
      act: "IV",
      priority: 148,
      once: true,
      scene: "pit",
      when: { requireFlags: ["act4", "musca-act4-spared"], forbidFlag: "musca-fallen" },
      lines: [
        "Brief boo. Musca pockets a knife and a job like they’re the same object.",
        "“Little bastard routes. Tips bruised. Early.” He taps his chest. “Don’t mother me. Do promote me.”",
      ],
      choices: [
        {
          text: "Grates are yours. Don’t die proving it.",
          tone: "kind",
          reply: ["“Boring advice. Keeping it.”"],
          effects: { rivalAct: "IV", flag: "musca-alley-runner", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Bring me Act V odds before Felix smiles.",
          tone: "pragmatic",
          reply: ["Already moving. Wrong salute. Right direction."],
          effects: { rivalAct: "IV", flag: "musca-alley-runner", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Boo louder. Loyalty’s quieter.",
          tone: "defiant",
          reply: ["“Loud’s my job. Quiet’s yours.”"],
          effects: { rivalAct: "IV", flag: "musca-alley-runner", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Runner takes a cut of alley tips.",
          tone: "greedy",
          reply: ["Handshake. Street math."],
          effects: { gold: 6, rivalAct: "IV", flag: "musca-alley-runner", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-musca-act4-kill",
      rival: "musca",
      character: "musca",
      act: "IV",
      priority: 148,
      once: true,
      scene: "pit",
      when: { requireFlags: ["act4", "musca-fallen"], allowFallen: true },
      lines: [
        "He dies mid-joke. Boot knife still warm. Stands love a rat-hunt.",
        "“Ow. Ok. Ow—” Grin anyway. “Tell Titus… or don’t…”",
        "Grates quieter. No district lecture. Just missing noise.",
      ],
      choices: [
        {
          text: "He climbed ugly. He finished loud.",
          tone: "defiant",
          reply: ["Kids chalk a wrong name once. Then stop."],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Purse noted. Knife noted. Move.",
          tone: "pragmatic",
          reply: ["Rome already moved."],
          effects: { rivalAct: "IV", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Leave the grate empty on purpose.",
          tone: "kind",
          reply: ["Mara pours nothing into nowhere. That’s the toast."],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Nix — no ‘little bastard’ shirts.",
          tone: "greedy",
          reply: ["Nix: “Already decided. Temporary ethics.”"],
          effects: { rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },

    /* ========== MARIUS — The Centurion (after Decimus) ========== */
    {
      id: "rival-marius-act1-killed",
      rival: "marius",
      character: "marius",
      act: "I",
      priority: 80,
      once: true,
      scene: "colosseum",
      when: { requireFlag: "outcome-decimus-killed" },
      lines: [
        "Marius stands like the sand owes him a formation. Shield rim heavier than your kit.",
        "“A proper death for a proper soldier. I respect that.”",
        "He does not respect the circus that paid for it.",
      ],
      choices: [
        {
          text: "Respect the exit. Fear the charge.",
          tone: "defiant",
          reply: ["“Fear is optional. Footing isn’t.”"],
          effects: { rivalMeet: "marius", rivalAct: "I", flag: "rival-marius-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "He wanted a farm. You want a drill. Different wars.",
          tone: "pragmatic",
          reply: ["“Farms don’t hold lines.” Pause. “Neither do speeches.”"],
          effects: { rivalMeet: "marius", rivalAct: "I", flag: "rival-marius-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Bran still keeps his water skin warm.",
          tone: "kind",
          reply: ["Something softens. Then hardens. “Then Bran can watch the count.”"],
          effects: { rivalMeet: "marius", rivalAct: "I", flag: "rival-marius-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Sell ‘proper death’ to the stands as a package.",
          tone: "greedy",
          reply: ["“Rome already did.” Disgust neat as a crease."],
          effects: { rivalMeet: "marius", rivalAct: "I", flag: "rival-marius-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-marius-act1-spared",
      rival: "marius",
      character: "marius",
      act: "I",
      priority: 80,
      once: true,
      scene: "colosseum",
      when: { requireFlag: "outcome-decimus-spared" },
      lines: [
        "Marius watches the Yard like it personally demoted him.",
        "“Twenty years of service, and now he spends his afternoons drinking with a gate guard.”",
        "Pity, to Marius, is a court-martial.",
      ],
      choices: [
        {
          text: "He chose his corner. You chose a shield. Move.",
          tone: "defiant",
          reply: ["“Corners are for men who quit the line.”"],
          effects: { rivalMeet: "marius", rivalAct: "I", flag: "rival-marius-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Soft endings make hard rematches. Noted.",
          tone: "pragmatic",
          reply: ["Nod. “Then don’t offer me one.”"],
          effects: { rivalMeet: "marius", rivalAct: "I", flag: "rival-marius-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "He’s bitter. You’re loud. Bran’s tired of both.",
          tone: "kind",
          reply: ["Bran, across the yard, pretends the sundial is fascinating."],
          effects: { rivalMeet: "marius", rivalAct: "I", flag: "rival-marius-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "I can sell ‘pity case’ odds. Want a cut?",
          tone: "greedy",
          reply: ["“Sell silence.” He walks. Shield first."],
          effects: { rivalMeet: "marius", rivalAct: "I", flag: "rival-marius-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-marius-act2",
      rival: "marius",
      character: "marius",
      act: "II",
      priority: 84,
      once: true,
      scene: "district",
      when: { requireFlag: "rival-marius-met", forbidFlag: "marius-fallen" },
      lines: [
        "Yard post. Marius tapes a page that only says FORWARD. Bran pretends not to approve.",
        "“He still marches on the fourth count,” Bran mutters. “Step aside on three.”",
        "Marius: “The circus gets a drill sergeant. Whether it asked.”",
      ],
      choices: [
        {
          text: "I’ll take the count. Keep the charge readable.",
          tone: "pragmatic",
          reply: ["“Readable is the point. Sidestep or break.”"],
          effects: { rivalAct: "II", flag: "marius-yard", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Sergeant the sand. Don’t sergeant my town.",
          tone: "defiant",
          reply: ["“Town’s already a formation. You’re just late.”"],
          effects: { rivalAct: "II", flag: "marius-yard", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Help Bran’s shift. Then drill me.",
          tone: "kind",
          reply: ["He hates how that lands. Helps anyway. Bran owes nobody a speech."],
          effects: { rivalAct: "II", flag: "marius-yard", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Sell the drill book. Page one prints cheap.",
          tone: "greedy",
          reply: ["Bran takes a coin for ‘ink.’ Marius pretends not to notice."],
          effects: { gold: 4, rivalAct: "II", flag: "marius-yard", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-marius-act4",
      rival: "marius",
      character: "marius",
      act: "IV",
      priority: 90,
      once: true,
      scene: "colosseum",
      when: { requireFlags: ["act4", "rival-marius-met"], forbidFlag: "marius-fallen" },
      lines: [
        "Blood Games. Marius oils the rim like a sacrament.",
        "“If you spare me, I leave pages. If you kill me, make it a formation ending — not a circus.”",
        "He means it. Softness is the only insult left.",
      ],
      choices: [
        {
          text: "Formation ending. Either way.",
          tone: "pragmatic",
          reply: ["Salute without gilt. “Accepted.”"],
          effects: { rivalAct: "IV", flag: "marius-fate-warned", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Circus paid for this seat. I collect.",
          tone: "defiant",
          reply: ["“Then collect clean.”"],
          effects: { rivalAct: "IV", flag: "marius-fate-warned", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Pages help Bran more than your corpse does.",
          tone: "kind",
          reply: ["He hates the truth. Files it under duty."],
          effects: { rivalAct: "IV", flag: "marius-fate-warned", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "I’ll sell ‘formation ending’ as a special.",
          tone: "greedy",
          reply: ["“Rome already owns the trademark.”"],
          effects: { rivalAct: "IV", flag: "marius-fate-warned", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-marius-act4-spare",
      rival: "marius",
      character: "marius",
      act: "IV",
      priority: 148,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4", "marius-act4-spared"], forbidFlag: "marius-fallen" },
      lines: [
        "He hates the mercy. He still leaves the count taped to Bran’s post.",
        "“Forward on four. Don’t make me watch you waste it.”",
      ],
      choices: [
        {
          text: "Yard keeps the pages. I keep the habit.",
          tone: "pragmatic",
          reply: ["Nod. Already gone. Shield first."],
          effects: { rivalAct: "IV", flag: "marius-drill-pages", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Mercy isn’t pity. It’s logistics.",
          tone: "defiant",
          reply: ["“…Acceptable framing.”"],
          effects: { rivalAct: "IV", flag: "marius-drill-pages", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Thank Bran for the post. Not me.",
          tone: "kind",
          reply: ["Bran pretends the sundial answered."],
          effects: { rivalAct: "IV", flag: "marius-drill-pages", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Charge for copies of page one.",
          tone: "greedy",
          reply: ["Bran: “Ink tax.” Marius: does not smile."],
          effects: { gold: 5, rivalAct: "IV", flag: "marius-drill-pages", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-marius-act4-kill",
      rival: "marius",
      character: "marius",
      act: "IV",
      priority: 148,
      once: true,
      scene: "colosseum",
      when: { requireFlags: ["act4", "marius-fallen"], allowFallen: true },
      lines: [
        "He salutes the blade. Rim cooling in your grip. The circus learns.",
        "“Discipline…” Breath. “…beats improvisation.”",
        "Bran marks the sundial like it owes an apology.",
      ],
      choices: [
        {
          text: "Clean exit. Formation held.",
          tone: "pragmatic",
          reply: ["Even Nix forgets to invent a slogan for a minute."],
          effects: { rivalAct: "IV", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "The line breaks. We don’t.",
          tone: "defiant",
          reply: ["Kaeso eyes the rim like scrap that remembers orders."],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Tell Bran it was proper.",
          tone: "kind",
          reply: ["Bran: already knew. Still hates the sundial."],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "No ‘centurion’ merch. Not this week.",
          tone: "greedy",
          reply: ["Nix: “Temporary ethics.”"],
          effects: { rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },

    /* ========== EUCLID — The Impossible (after Quintus) ========== */
    {
      id: "rival-euclid-act1-killed",
      rival: "euclid",
      character: "euclid",
      act: "I",
      priority: 79,
      once: true,
      scene: "tavern",
      when: { requireFlag: "outcome-quintus-killed" },
      lines: [
        "Euclid at Mara’s with cups upside down and still winning. Chalk on your footprints between bouts.",
        "“His calculations were remarkably accurate. Unfortunately, you were an outlier.”",
        "He says unfortunately like a compliment that cuts.",
      ],
      choices: [
        {
          text: "Outliers rewrite proofs. Ready?",
          tone: "defiant",
          reply: ["“I’m counting on it.” Stylus already hungry."],
          effects: { rivalMeet: "euclid", rivalAct: "I", flag: "rival-euclid-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Show me where his model failed. Exact.",
          tone: "pragmatic",
          reply: ["He does. Gate timings. Odds. Your left flinch. All inked."],
          effects: { rivalMeet: "euclid", rivalAct: "I", flag: "rival-euclid-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "He was a person. Not a dataset.",
          tone: "kind",
          reply: ["“Both can be true. Only one fits on a tablet.”"],
          effects: { rivalMeet: "euclid", rivalAct: "I", flag: "rival-euclid-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Sell me the failed model. Felix pays for ghosts.",
          tone: "greedy",
          reply: ["Mara: “House fee.” Euclid: already calculating your cut."],
          effects: { gold: 5, rivalMeet: "euclid", rivalAct: "I", flag: "rival-euclid-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-euclid-act1-spared",
      rival: "euclid",
      character: "euclid",
      act: "I",
      priority: 79,
      once: true,
      scene: "tavern",
      when: { requireFlag: "outcome-quintus-spared" },
      lines: [
        "Euclid sharpens a stylus like a grudge. Quintus somewhere with living odds and soft exile.",
        "“Tell Quintus I corrected his work.”",
        "Competitive. Precise. Almost jealous of the man who got to keep breathing and the chalkboard.",
      ],
      choices: [
        {
          text: "Correct me first. Then send mail.",
          tone: "defiant",
          reply: ["“Gladly.”"],
          effects: { rivalMeet: "euclid", rivalAct: "I", flag: "rival-euclid-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "He’s hacking lines. You’re hunting repeats. Overlap?",
          tone: "pragmatic",
          reply: ["“Overlap is inefficiency. Unless it’s sabotage.” Eyes bright."],
          effects: { rivalMeet: "euclid", rivalAct: "I", flag: "rival-euclid-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Leave him the cups. Take the gates.",
          tone: "kind",
          reply: ["“…Acceptable partition.”"],
          effects: { rivalMeet: "euclid", rivalAct: "I", flag: "rival-euclid-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "I’ll sell ‘corrected work’ as a Mara special.",
          tone: "greedy",
          reply: ["Mara invents the garnish. Euclid invents the price."],
          effects: { gold: 4, rivalMeet: "euclid", rivalAct: "I", flag: "rival-euclid-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-euclid-act2",
      rival: "euclid",
      character: "euclid",
      act: "II",
      priority: 83,
      once: true,
      scene: "tavern",
      when: { requireFlag: "rival-euclid-met", forbidFlag: "euclid-fallen" },
      lines: [
        "He asked Kaeso for a blade the length of your stride. Kaeso charged twice out of spite.",
        "“Dodge left twice and I need no eyes for the third.” Chalk dust like snow on his knuckles.",
      ],
      choices: [
        {
          text: "Then I’ll dodge wrong on purpose.",
          tone: "defiant",
          reply: ["“Please. I love noise in the data.”"],
          effects: { rivalAct: "II", flag: "euclid-study", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Mix movement. Make him pay for certainty.",
          tone: "pragmatic",
          reply: ["He smiles like a trapdoor. “Good thesis.”"],
          effects: { rivalAct: "II", flag: "euclid-study", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Pay Kaeso’s spite fee. Keep the forge friendly.",
          tone: "kind",
          reply: ["Kaeso takes the coin. Pretends not to soften."],
          effects: { gold: -4, rivalAct: "II", flag: "euclid-study", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Bet Felix I break the pattern in under a minute.",
          tone: "greedy",
          reply: ["Felix loves stupid certainty. Euclid loves your money more."],
          effects: { gold: 6, rivalAct: "II", flag: "euclid-study", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-euclid-act4",
      rival: "euclid",
      character: "euclid",
      act: "IV",
      priority: 89,
      once: true,
      scene: "tavern",
      when: { requireFlags: ["act4", "rival-euclid-met"], forbidFlag: "euclid-fallen" },
      lines: [
        "Blood Games. Euclid’s tablet is already mourning or celebrating — hard to tell.",
        "“Spare me and I live under Mara’s cups. Odds. Gates. Corrections.” Soft. “Kill me and keep the stylus. Surface notes only.”",
      ],
      choices: [
        {
          text: "I like living math better than trophies.",
          tone: "pragmatic",
          reply: ["“Then don’t die stupid before the rematch.”"],
          effects: { rivalAct: "IV", flag: "euclid-fate-warned", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Proofs end. So can you.",
          tone: "defiant",
          reply: ["“As predicted — possibly.”"],
          effects: { rivalAct: "IV", flag: "euclid-fate-warned", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Cups and gates. Leave the stands their roar.",
          tone: "kind",
          reply: ["“Roar is a variable. I can work with it.”"],
          effects: { rivalAct: "IV", flag: "euclid-fate-warned", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Price the spare in future odds cuts.",
          tone: "greedy",
          reply: ["Handshake. Tablet already amortizing you."],
          effects: { rivalAct: "IV", flag: "euclid-fate-warned", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-euclid-act4-spare",
      rival: "euclid",
      character: "euclid",
      act: "IV",
      priority: 148,
      once: true,
      scene: "tavern",
      when: { requireFlags: ["act4", "euclid-act4-spared"], forbidFlag: "euclid-fallen" },
      lines: [
        "He relocates under Mara’s cups. Trapdoors take dictation.",
        "“Impossible Proof filed. Try not to become a boring constant.”",
      ],
      choices: [
        {
          text: "Tilt the lines. Jam the gates when it counts.",
          tone: "pragmatic",
          reply: ["Already sketching Act V like a love letter to sabotage."],
          effects: { rivalAct: "IV", flag: "euclid-odds-notes", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Correct Rome. I’ll handle the outlier.",
          tone: "defiant",
          reply: ["“Division of labor. Elegant.”"],
          effects: { rivalAct: "IV", flag: "euclid-odds-notes", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Leave Quintus his corner if he’s breathing.",
          tone: "kind",
          reply: ["“…Fine. Parallel proofs.”"],
          effects: { rivalAct: "IV", flag: "euclid-odds-notes", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "I want a cut of every tilted ticket.",
          tone: "greedy",
          reply: ["Mara notarizes with a pour. Euclid initials the foam."],
          effects: { gold: 8, rivalAct: "IV", flag: "euclid-odds-notes", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-euclid-act4-kill",
      rival: "euclid",
      character: "euclid",
      act: "IV",
      priority: 148,
      once: true,
      scene: "tavern",
      when: { requireFlags: ["act4", "euclid-fallen"], allowFallen: true },
      lines: [
        "Chalk snaps. Corrected stylus in your hand. Stands cheer the silence.",
        "“Recalibrate…” He doesn’t finish the verb.",
        "Mara wipes a ring of chalk off the bar like it was never a cathedral.",
      ],
      choices: [
        {
          text: "Proof closed.",
          tone: "pragmatic",
          reply: ["Felix marks a board. Certainty sells until it doesn’t."],
          effects: { rivalAct: "IV", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Outlier wins.",
          tone: "defiant",
          reply: ["Kaeso weighs the stylus. “Sharp enough.”"],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Leave his last tablet uncopied.",
          tone: "kind",
          reply: ["Mara nods. Some math deserves privacy."],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "No ‘Impossible’ cocktail specials.",
          tone: "greedy",
          reply: ["Mara: “Already renamed it Quiet.”"],
          effects: { rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },

    /* ========== CASSIAN — People's Champion (after Drusus) ========== */
    {
      id: "rival-cassian-act1",
      rival: "cassian",
      character: "cassian",
      act: "I",
      priority: 78,
      once: true,
      scene: "colosseum",
      lines: [
        "Cassian arrives with gold leaf that comes off in hot rooms and a cheer section with a receipt.",
        "“The previous Peacock entertained. I sell out.”",
        "Felix mouths the next line with him. Drusus is ash and cold stands and a flourish you already stole.",
      ],
      choices: [
        {
          text: "Sellouts flinch when the receipt ends.",
          tone: "defiant",
          reply: ["Smile cracks. “Then keep buying tickets.”"],
          effects: { rivalMeet: "cassian", rivalAct: "I", flag: "rival-cassian-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Show me the script. I’ll mark the blank pages.",
          tone: "pragmatic",
          reply: ["He hates that you asked. Hands it over anyway."],
          effects: { rivalMeet: "cassian", rivalAct: "I", flag: "rival-cassian-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "He died loud. You don’t have to.",
          tone: "kind",
          reply: ["“…That wasn’t in the notes.” Soft. Dangerous."],
          effects: { rivalMeet: "cassian", rivalAct: "I", flag: "rival-cassian-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "I’ll rent your choir for my salute.",
          tone: "greedy",
          reply: ["Felix: “Package deal.” Cassian: already posing for the deposit."],
          effects: { gold: -6, rivalMeet: "cassian", rivalAct: "I", flag: "rival-cassian-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-cassian-act2",
      rival: "cassian",
      character: "cassian",
      act: "II",
      priority: 82,
      once: true,
      scene: "colosseum",
      when: { requireFlag: "rival-cassian-met", forbidFlag: "cassian-fallen" },
      lines: [
        "He’s been rehearsing a toast in Mara’s mirror for a week. Nix sold him a bruise painted on his jaw.",
        "“Felix says the old act still tests well. I improved the delivery.”",
        "Improved means louder. Emptier. Sweat under the leaf.",
      ],
      choices: [
        {
          text: "Steal the crowd mid-bow. Then we’ll talk.",
          tone: "defiant",
          reply: ["Panic flickers. Scripted flourish hates silence."],
          effects: { rivalAct: "II", flag: "cassian-rehearse", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "When he turns to the seats, hit before the last word.",
          tone: "pragmatic",
          reply: ["Bran, somehow: “That’s just good shift work.”"],
          effects: { rivalAct: "II", flag: "cassian-rehearse", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Buy him a real bruise. Mercy’s uglier than paint.",
          tone: "kind",
          reply: ["He laughs wrong. Keeps the paint. Thinks about the offer."],
          effects: { rivalAct: "II", flag: "cassian-rehearse", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Undercut Felix. Rent the choir yourself.",
          tone: "greedy",
          reply: ["Nix brokers it. Felix fumes like spoiled silk."],
          effects: { gold: -8, rivalAct: "II", flag: "cassian-rehearse", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-cassian-act4",
      rival: "cassian",
      character: "cassian",
      act: "IV",
      priority: 88,
      once: true,
      scene: "colosseum",
      when: { requireFlags: ["act4", "rival-cassian-met"], forbidFlag: "cassian-fallen" },
      lines: [
        "Blood Games lights. Cassian’s leaf is peeling. The choir waits for a cue like dogs for a whistle.",
        "“Spare me and they learn your salute. Kill me and keep a scrap of gilt — the script had a longer ending.”",
      ],
      choices: [
        {
          text: "I want the choir. Not the costume.",
          tone: "pragmatic",
          reply: ["“Deal.” Voice smaller without the stands."],
          effects: { rivalAct: "IV", flag: "cassian-fate-warned", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Longer ending’s for people who write their own lines.",
          tone: "defiant",
          reply: ["That one lands. No Felix to feed him the comeback."],
          effects: { rivalAct: "IV", flag: "cassian-fate-warned", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "You can walk without a receipt.",
          tone: "kind",
          reply: ["“…Write that down. Somebody.”"],
          effects: { rivalAct: "IV", flag: "cassian-fate-warned", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Price the spare against Felix’s frown.",
          tone: "greedy",
          reply: ["Felix frowns. That’s already profit."],
          effects: { rivalAct: "IV", flag: "cassian-fate-warned", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-cassian-act4-spare",
      rival: "cassian",
      character: "cassian",
      act: "IV",
      priority: 148,
      once: true,
      scene: "colosseum",
      when: { requireFlags: ["act4", "cassian-act4-spared"], forbidFlag: "cassian-fallen" },
      lines: [
        "Felix fumes. Cassian’s choir learns a new cue — yours.",
        "“And… scene?” He tries. Softer. “Maybe not. Maybe just… stay.”",
      ],
      choices: [
        {
          text: "Salute once. They answer. That’s the contract.",
          tone: "pragmatic",
          reply: ["Choir hits on Q. Felix bills nobody. Furious."],
          effects: { rivalAct: "IV", flag: "cassian-choir-debt", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Write your own toast. Burn Felix’s pages.",
          tone: "defiant",
          reply: ["He burns one. Keeps two. Progress."],
          effects: { rivalAct: "IV", flag: "cassian-choir-debt", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Keep the leaf off. Face the heat.",
          tone: "kind",
          reply: ["Peels a strip. Winces. Stays."],
          effects: { rivalAct: "IV", flag: "cassian-choir-debt", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Choir rents to me. You take a finder’s fee.",
          tone: "greedy",
          reply: ["Handshake. Capitalism with stage makeup."],
          effects: { gold: 7, rivalAct: "IV", flag: "cassian-choir-debt", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-cassian-act4-kill",
      rival: "cassian",
      character: "cassian",
      act: "IV",
      priority: 148,
      once: true,
      scene: "colosseum",
      when: { requireFlags: ["act4", "cassian-fallen"], allowFallen: true },
      lines: [
        "He bows into the cut. Leaf of gilt in your hand. Cheap seats want a rewrite.",
        "“…that wasn’t in the script.”",
        "Felix already auditioning a voice that sounds like both of them.",
      ],
      choices: [
        {
          text: "Script ended. Seat doesn’t.",
          tone: "pragmatic",
          reply: ["Rome staples a new flyer before the blood dries."],
          effects: { rivalAct: "IV", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Write your own lines next life.",
          tone: "defiant",
          reply: ["No next life for him. The advice hangs anyway."],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Leave the choir unpaid. Let silence work.",
          tone: "kind",
          reply: ["They shuffle off. Receipts flutter. Better noise."],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Nix — retire the ‘People’s Champion’ pins.",
          tone: "greedy",
          reply: ["Nix: “Already melting the leaf into something honest.”"],
          effects: { rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },

    /* ========== LUCIUS — Emperor's Hound (after Aurelius) ========== */
    {
      id: "rival-lucius-act1-killed",
      rival: "lucius",
      character: "lucius",
      act: "I",
      priority: 77,
      once: true,
      scene: "grandstand",
      when: { requireFlag: "outcome-aurelius-killed" },
      lines: [
        "Lucius watches from shade that isn’t theatrical. Imperial steel without the peacock.",
        "“The last man who stood here wanted you to fear him. I have no such requirements.”",
        "He already owns a list of your last six attacks.",
      ],
      choices: [
        {
          text: "Fear’s cheap. Habits are expensive.",
          tone: "defiant",
          reply: ["“Then change them.” Already noting your mouth."],
          effects: { rivalMeet: "lucius", rivalAct: "I", flag: "rival-lucius-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Show me what you learned from his corpse.",
          tone: "pragmatic",
          reply: ["“He telegraphed pride. You telegraph patterns. Both are food.”"],
          effects: { rivalMeet: "lucius", rivalAct: "I", flag: "rival-lucius-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "He was loud. You don’t have to be kind to be quiet.",
          tone: "kind",
          reply: ["Almost a human blink. “Quiet isn’t kind. It’s efficient.”"],
          effects: { rivalMeet: "lucius", rivalAct: "I", flag: "rival-lucius-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "I’ll buy your list of my habits. Outbid the Box.",
          tone: "greedy",
          reply: ["“The Box already paid. You can tip.” Coin accepted without theater."],
          effects: { gold: -10, rivalMeet: "lucius", rivalAct: "I", flag: "rival-lucius-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-lucius-act1-spared",
      rival: "lucius",
      character: "lucius",
      act: "I",
      priority: 77,
      once: true,
      scene: "grandstand",
      when: { requireFlag: "outcome-aurelius-spared" },
      lines: [
        "Somewhere a lotus-dust favorite is still talking. Lucius does not look toward that corner.",
        "“The last man who stood here wanted you to fear him. I have no such requirements.”",
        "Contempt for the wreck. Interest in your wounds. Same calm mouth.",
      ],
      choices: [
        {
          text: "He’s a warning. You’re a tool. Different jobs.",
          tone: "defiant",
          reply: ["“Tools don’t boast. They cut.”"],
          effects: { rivalMeet: "lucius", rivalAct: "I", flag: "rival-lucius-met", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "What did the wreck leak that you already knew?",
          tone: "pragmatic",
          reply: ["“Schedules. Vanity. Nothing I needed. Something you might.”"],
          effects: { rivalMeet: "lucius", rivalAct: "I", flag: "rival-lucius-met", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Leave him his corner. Fight me clean.",
          tone: "kind",
          reply: ["Nod. “Clean is a habit. Keep yours mixed.”"],
          effects: { rivalMeet: "lucius", rivalAct: "I", flag: "rival-lucius-met", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Sell me High Box gossip before he slurries it.",
          tone: "greedy",
          reply: ["One schedule. Exact. “That’s not gossip. That’s inventory.”"],
          effects: { gold: 8, rivalMeet: "lucius", rivalAct: "I", flag: "rival-lucius-met", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-lucius-act2",
      rival: "lucius",
      character: "lucius",
      act: "II",
      priority: 81,
      once: true,
      scene: "district",
      when: { requireFlag: "rival-lucius-met", forbidFlag: "lucius-fallen" },
      lines: [
        "Kaeso finds scores for every weapon in town inside a guard Lucius left to be ‘repaired.’",
        "“He studies your last wound,” Kaeso says. “Change the way you protect it.”",
        "Lucius, later: “Whatever worked last time, stop.”",
      ],
      choices: [
        {
          text: "Mix signature tools. Make him relearn.",
          tone: "pragmatic",
          reply: ["“Good. Homework that bites.”"],
          effects: { rivalAct: "II", flag: "lucius-study", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "I’ll spam it louder until the note burns.",
          tone: "defiant",
          reply: ["“Then I’ll write a better note.”"],
          effects: { rivalAct: "II", flag: "lucius-study", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Pay Kaeso for the quiet warning.",
          tone: "kind",
          reply: ["Kaeso takes scrap rate. Pretends it was always free."],
          effects: { gold: -5, rivalAct: "II", flag: "lucius-study", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Sell the wound-map to Nix as ‘training lore.’",
          tone: "greedy",
          reply: ["Nix invents a title. Lucius does not sue. Yet."],
          effects: { gold: 6, rivalAct: "II", flag: "lucius-study", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-lucius-act4",
      rival: "lucius",
      character: "lucius",
      act: "IV",
      priority: 87,
      once: true,
      scene: "grandstand",
      when: { requireFlags: ["act4", "rival-lucius-met"], forbidFlag: "lucius-fallen" },
      lines: [
        "Blood Games. Lucius offers no speech — only a choice framed like inventory.",
        "“Spare me and keep the read. Kill me and keep the buckle. Either way, stop repeating yourself.”",
      ],
      choices: [
        {
          text: "I’ll take the read. Habits get rewritten.",
          tone: "pragmatic",
          reply: ["“Efficient.” Closest thing he has to warmth."],
          effects: { rivalAct: "IV", flag: "lucius-fate-warned", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Buckle’s fine. Tools break.",
          tone: "defiant",
          reply: ["Nod. “Then break clean.”"],
          effects: { rivalAct: "IV", flag: "lucius-fate-warned", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Walk. Leave the Box one less hound.",
          tone: "kind",
          reply: ["“…Noted.” He almost looks surprised."],
          effects: { rivalAct: "IV", flag: "lucius-fate-warned", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Price both endings. I’ll pick at the bell.",
          tone: "greedy",
          reply: ["He names two numbers. Both fair. Both ugly."],
          effects: { rivalAct: "IV", flag: "lucius-fate-warned", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-lucius-act4-spare",
      rival: "lucius",
      character: "lucius",
      act: "IV",
      priority: 148,
      once: true,
      scene: "district",
      when: { requireFlags: ["act4", "lucius-act4-spared"], forbidFlag: "lucius-fallen" },
      lines: [
        "He leaves without a speech. Adaptive Guard notes folded small enough for a wrist wrap.",
        "“Change the way you protect the wound. I’ll know if you don’t.”",
      ],
      choices: [
        {
          text: "Notes pocketed. Habits rewritten.",
          tone: "pragmatic",
          reply: ["He’s already gone. Efficient exit."],
          effects: { rivalAct: "IV", flag: "lucius-guard-notes", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Don’t haunt my climbs. Just the notes.",
          tone: "defiant",
          reply: ["“Haunt is inefficient.”"],
          effects: { rivalAct: "IV", flag: "lucius-guard-notes", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "Kaeso keeps a copy for the next prisoner.",
          tone: "kind",
          reply: ["Kaeso nods. Brotherhood math."],
          effects: { rivalAct: "IV", flag: "lucius-guard-notes", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Nix’ll sell ‘Hound’s Read’ pamphlets.",
          tone: "greedy",
          reply: ["Nix: already typesetting. Lucius: does not care."],
          effects: { gold: 5, rivalAct: "IV", flag: "lucius-guard-notes", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },
    {
      id: "rival-lucius-act4-kill",
      rival: "lucius",
      character: "lucius",
      act: "IV",
      priority: 148,
      once: true,
      scene: "grandstand",
      when: { requireFlags: ["act4", "lucius-fallen"], allowFallen: true },
      lines: [
        "Efficient ending. Hound’s buckle in your palm. Rails quieter without a speech.",
        "“Noted.” Last word. No gilt. No fear theater.",
        "The Box loses a tool and pretends it planned the vacancy.",
      ],
      choices: [
        {
          text: "Tool broken. Seat open.",
          tone: "pragmatic",
          reply: ["Rome files a requisition. You file a trophy."],
          effects: { rivalAct: "IV", attitude: { grit: 1 }, reputation: { pragmatic: 1 } },
        },
        {
          text: "Habits end here.",
          tone: "defiant",
          reply: ["Kaeso weighs the buckle. “Honest metal.”"],
          effects: { rivalAct: "IV", attitude: { spite: 1 }, reputation: { defiant: 1 } },
        },
        {
          text: "No toast. Just work.",
          tone: "kind",
          reply: ["Mara pours nothing. Best toast in the district."],
          effects: { rivalAct: "IV", attitude: { mercy: 1 }, reputation: { kind: 1 } },
        },
        {
          text: "Nix — no ‘Emperor’s Hound’ pins.",
          tone: "greedy",
          reply: ["Nix: “Temporary ethics. Melting the leaf elsewhere.”"],
          effects: { rivalAct: "IV", attitude: { humor: 1 }, reputation: { greedy: 1 } },
        },
      ],
    },

  ];

  window.GS_STORY_DATA = {
    VERSION: 13,
    ACT: "I",
    ACT_TITLE: "Disposable",
    ACT2_TITLE: "Echoes",
    ACT3_TITLE: "Gilded",
    ACT4_TITLE: "The Fix",
    ACT5_TITLE: "The Crown",
    BOND: BOND,
    FAN: FAN,
    CHARACTERS: CHARACTERS,
    LEADER: LEADER,
    CASSIUS: CASSIUS,
    RUFUS: RUFUS,
    OPENING_CAST: OPENING_CAST,
    SCENES: SCENES,
    PORTRAIT_BASE: PORTRAIT_BASE,
    CLUES: CLUES,
    BEATS: BEATS,
    MISSIONS: MISSIONS,
    SMITH_PIECES: SMITH_PIECES,
    ACT3_SMITH_PIECES: ACT3_SMITH_PIECES,
    LEGEND_RELICS: LEGEND_RELICS,
    ACT3_LEGEND_RELICS: ACT3_LEGEND_RELICS,
    MARA_CONTRACTS: MARA_CONTRACTS,
    MARA_ACT3_CONTRACTS: MARA_ACT3_CONTRACTS,
    FELIX_WEALTH: FELIX_WEALTH,
    FELIX_WEALTH_CASSIUS: FELIX_WEALTH_CASSIUS,
    FELIX_WEALTH_LEASHED: FELIX_WEALTH_LEASHED,
    LEADER_NICKNAMES: LEADER_NICKNAMES,
    EPITAPHS: EPITAPHS,
    STREET_EVENTS: STREET_EVENTS,
    RIVALS: RIVALS,
    RIVAL_BEATS: RIVAL_BEATS,
    RIVAL_VICTORY_LINES: RIVAL_VICTORY_LINES,
    RIVAL_KILLER_TAUNTS: RIVAL_KILLER_TAUNTS,
    RIVAL_FATE_COPY: RIVAL_FATE_COPY,
    RIVAL_ROMANCE: RIVAL_ROMANCE,
    OVERHEARD: OVERHEARD,
    CLINIC_DONATE: 20,
    YARD_LEAVE_COST: 25,
    FIX_PURSE: 520,
    HOUSE_CAP_ACT4: 250,
  };
})();
