/* Rome Wants Blood — Act I narrative beats.
   Pure data. Engine lives in story.js. Scale by appending beats. */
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
    },
    healer: {
      id: "healer",
      hub: "heal",
      name: "Livia",
      role: "Healer",
      hook: "Tired clinic hands. Roman debt. Still likes helping.",
    },
    yard: {
      id: "yard",
      hub: "yard",
      name: "Bran",
      role: "Yard Guard",
      hook: "Chronically bored on shift. Tips only if the show gets better.",
    },
    market: {
      id: "market",
      hub: "market",
      name: "Nix",
      role: "Relics Dealer",
      hook: "Friendliest stall on the street. In it for the love of the game.",
    },
    tavern: {
      id: "tavern",
      hub: "tavern",
      name: "Mara",
      role: "Tavern Keeper",
      hook: "Sharp tongue. Cheap wine. District heart.",
    },
    bookie: {
      id: "bookie",
      hub: "bookie",
      name: "Felix",
      role: "Town Bookie",
      hook: "Hustler. Hype merchant. Loyal to the purse.",
    },
  };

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
          text: "Got a joke with that sermon?",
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
          text: "Maybe the sand remembers.",
          reply: ["“Sand remembers nothing. Smiths do. Shut up.”"],
          effects: { flag: "smith-uneasy", attitude: { grit: 1 } },
        },
        {
          text: "Just a prisoner. Same as last week’s meat.",
          reply: ["He nods too fast. “That’s the story. Stick to it.”"],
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
          reply: ["He nods once. That’s the whole eulogy."],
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
          text: "Rome paid for a show. I’m the encore.",
          reply: ["“Encore means you’re still on stage. Don’t trip.”"],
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
          text: "Maybe the pit’s stuck on repeat.",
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
          text: "Weird’s my brand.",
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
          text: "Q. Salute. Got it.",
          reply: ["“Yes! Do it when you’re winning — or about to. Crowd loves a show-off who lives.”"],
          effects: { bond: 1, attitude: { grit: 1 }, flag: "nix-taught-salute" },
        },
        {
          text: "Geek out. I’m listening.",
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
        "“Second free tip, fight-nerd edition: perfect blocks.”",
        "“Don’t just hold the shield. Press it when the club flares white — stands erupt, foe staggers, you look like a legend.”",
        "Nix nudges a charm. “Trinkets help. Timing helps more.”",
      ],
      choices: [
        {
          text: "White flare. Perfect block. Locked in.",
          reply: ["“That’s my fighter. Metaphorically. Please don’t die.”"],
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
          text: "Flattery from the market. Dangerous.",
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
          reply: ["“Yes. That. Live long enough to make it a sequel.”"],
          effects: { bond: 1, clue: "first-legend", clue2: "broken-steel", attitude: { spite: 1 }, flag: "legend-seed" },
        },
        {
          text: "Rome scrubbed a name? That’s evil and kind of impressive.",
          reply: ["“Both. Welcome to the lore. You’re in it now.”"],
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
        "“Legend lore, deep cut: someone counted days. Stopped mid-week. Every ‘new’ prisoner finds them.”",
        "“I collect this stuff because I love the game. You’re the first who might finish the count.”",
      ],
      choices: [
        {
          text: "Then I’ll finish it loud.",
          reply: ["“Loud’s my favorite volume.”"],
          effects: { bond: 1, clue: "cell-notches", attitude: { spite: 1 } },
        },
        {
          text: "Thanks for trusting me with it.",
          reply: ["“Thanks for not dying before chapter two.”"],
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
        "“The Legend wore borrowed steel and a borrowed name. Rome liked the show so much they copyrighted the ending.”",
        "“I’m not selling fear. I’m selling context. And maybe a charm if you’re buying.”",
      ],
      choices: [
        {
          text: "I’ll write a worse ending for them.",
          reply: ["“That’s my fighter. Metaphorically. Please don’t die.”"],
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
        "Nix beams. “Living customers are my favorite genre. Come tell me the frame-by-frame.”",
      ],
      choices: [
        {
          text: "Later. Save me a seat in the lore.",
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
          text: "Sticky’s my brand.",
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
        "“If the high box leans in, you’re not free. You’re product.”",
      ],
      choices: [
        {
          text: "Product with teeth.",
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
          text: "Laugh now.",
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
          reply: ["He nods. That’s affection."],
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
          text: "I’ll try not to be a rewrite.",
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
          text: "Street first.",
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
        "“Bring them back. We’ll stitch the myth. And yes — the blood makes the story better. Don’t look at me like that.”",
      ],
      choices: [
        {
          text: "I’ll find them.",
          reply: ["“Front row for the sequel.”"],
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
          text: "File it. What’s next?",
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
  ];

  const SMITH_PIECES = [
    { id: "notched-guard", name: "Notched Guard", blurb: "Kaeso’s son’s wrist steel. Auction notches still catch light." },
    { id: "scarred-pauldron", name: "Scarred Pauldron", blurb: "Shoulder plate with a forge scar only a father would know." },
    { id: "makers-clasp", name: "Maker's Clasp", blurb: "Tiny maker’s mark. Family steel, not trophy scrap." },
  ];

  const LEGEND_RELICS = [
    { id: "charcoal-rubbing", name: "Charcoal Cell Rubbing", blurb: "Notches counted into stone. Stopped mid-week." },
    { id: "scrubbed-bill", name: "Scrubbed Fight-Bill", blurb: "A name blacked out until the slate tore." },
    { id: "broken-cuff", name: "Broken Iron Cuff", blurb: "Jagged rip through a prisoner brand. Salute’s ghost." },
  ];

  const MARA_CONTRACTS = [
    { id: "salute-show", label: "Salute Show", blurb: "Win a bout with at least 2 crowd salutes (Q).", type: "salutes", need: 2 },
    { id: "fast-steel", label: "Fast Steel", blurb: "Win a bout in under 45 seconds.", type: "time", need: 45 },
    { id: "trident-night", label: "Trident Night", blurb: "Win a bout with the Net & trident equipped.", type: "weapon", need: "spear" },
    { id: "sica-flash", label: "Sica Flash", blurb: "Win a bout with the Thracian sica equipped.", type: "weapon", need: "sica" },
    { id: "bloody-comeback", label: "Bloody Comeback", blurb: "Win a bout while below 40% HP.", type: "lowhp", need: 0.4 },
  ];

  const MISSIONS = {
    smith: {
      id: "sons-steel",
      title: "His Son's Steel",
      character: "smith",
      summary: "Recover 3 pieces of Kaeso's son's auctioned kit from rivals.",
    },
    healer: {
      id: "keep-clinic",
      title: "Keep the Clinic Open",
      character: "healer",
      summary: "Fund Livia's clinic and spare rivals for her to patch.",
    },
    yard: {
      id: "coast-days",
      title: "Two Days at the Coast",
      character: "yard",
      summary: "Help Bran fund leave for a family trip to the coast.",
    },
    market: {
      id: "first-legend",
      title: "The First Legend",
      character: "market",
      summary: "Hunt Legend relics with Nix across the arenas.",
    },
    tavern: {
      id: "crooked-crown",
      title: "The Crooked Crown Intel",
      character: "tavern",
      summary: "VIP bait + combat stunts to loosen Roman tongues.",
    },
    bookie: {
      id: "growing-ledger",
      title: "Growing the Ledger",
      character: "bookie",
      summary: "Fan Club climbs; Felix's wealth gets louder.",
    },
    leader: {
      id: "high-box",
      title: "The High Box",
      character: "leader",
      summary: "Silent acknowledgment. Sealed Gate Decree. Stakes rise.",
    },
  };

  const FELIX_WEALTH = [
    "Worn sandals. Chalk dust. Hustle only.",
    "New boots that still squeak.",
    "Gold rings and a silk coat. Hired slate-boy in tow.",
    "Openly bragging about drinking with higher-ups.",
  ];

  window.GS_STORY_DATA = {
    VERSION: 2,
    ACT: "I",
    ACT_TITLE: "Disposable",
    ACT2_TITLE: "Echoes",
    BOND: BOND,
    FAN: FAN,
    CHARACTERS: CHARACTERS,
    CLUES: CLUES,
    BEATS: BEATS,
    MISSIONS: MISSIONS,
    SMITH_PIECES: SMITH_PIECES,
    LEGEND_RELICS: LEGEND_RELICS,
    MARA_CONTRACTS: MARA_CONTRACTS,
    FELIX_WEALTH: FELIX_WEALTH,
    CLINIC_DONATE: 20,
    YARD_LEAVE_COST: 25,
  };
})();
