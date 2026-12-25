# Rome Wants Blood — Story Bible

Canon for the 20+ hour rogue-lite career story. Living design notes for Easton & co.  
**Status:** Acts I–V playable in code (Crown narrative + NG+). **Six named rivals** locked: fights 1–4 mercy streak, Drusus fight-5 kill, **Act IV Spare/Kill permadeath** for the five survivors, rival-beats-you lines. **Act V Rigged Executioner + two-phase Varro finale** are live. **New Prisoner, New Season** death / ladder-reset + Yard Wall are live (save VERSION 12).  
**Rule:** Do not treat future-build notes as implemented features.

---

## 1. Core Premise, Tone & Loop

### Target scope

A *Hades*-inspired rogue-lite career story of **20+ hours**, built on:

- Small recurring town interactions between runs
- Personal character quests that deepen across deaths
- Multi-run progression (Legend, bonds, relics, gear, reputation)

The pit is the loop. The town is the soul. The Empire is the cage.

### Tone

- **Gritty and dark**, with **dry punk humor** throughout
- Builds toward an **emotional, haunting ending** — not a clean victory lap
- Early runs should feel disposable and mean; later runs should feel intimate and doomed

### Early pacing

| Phase | Feel |
| --- | --- |
| **Runs 1–2** | Completely “normal.” You are another disposable prisoner. Most of town does not care. |
| **Run 3+** | You and the townspeople start uncovering **the Legend** together across deaths and restarts. |

Do not spoil the myth in Act I. The district should feel ordinary before the echoes wake.

### Motivation & ending cycle

1. **Start:** Fight out of pure survival and punk spite — *they paid to see you die, so refuse to die*.
2. **Middle:** Fight for the people you grow to love (forge, clinic, yard, market, tavern, even the hustlers).
3. **End:** Defeat the Leader, take the throne with good intentions — then learn the pit can **never** end.
   - The crowd itself craves blood (**Nix** as the living face of that hunger).
   - The wider Empire would raze the district if the arena’s blood tax stopped.
4. **Cycle:** You enforce the exact same system. You become the new nameless figure in the **High Box**.

The tragedy is not that you fail to win. The tragedy is that winning *is* becoming the machine.

### New Prisoner, New Season (death / ladder-reset · **live**)

When a gladiator dies in any bout (rival, Rigged Executioner, Varro Phase 1 or 2), that prisoner **dies in the sand**. The next life is a **new prisoner** who must climb the **full ladder** again from Act I / Bout 1.

**Hard locks — no skipping:**

- Never skip rival bouts. All six (Sabina, Titus, Decimus, Quintus, Drusus, Aurelius) are alive again with fresh Spare/Kill storylines.
- Never skip the Rigged Executioner.
- Never skip Varro Phase 1 → 0%-HP reveal → harder Phase 2. `hasSeenVarroReveal` only adds a lore echo; it never short-circuits the fight.

**Yard Wall / Fallen Prisoners:** Persistent `prisonerNumber` + `fallenPrisoners[]` (number, killedBy, actReached, wins, rivalsKilled / Spared, reachedVarroPhase2, epitaph). District Ledger shows the Fallen Wall beside Fallen Rivals. Death screen names who ended Prisoner #N and offers **Step Into the Yard (Prisoner #N+1)**.

**Reset vs meta:**

| Resets each new prisoner | Carries over (meta) |
| --- | --- |
| Rivals (`fallen` / `fate` / `perk`), `rivalPerks`, `crowdColdBouts` | Legend unlocks / Hall (`career.js`) |
| Act III–V climb flags + Act V combat flags | Bonds, returned forge/relic blueprints, clues |
| Per-run held gear, season act gates, prisonerWins | Attitude / reputation / fan tier / NG+ identities |
| | `hasSeenVarroReveal`, Yard Wall history |

**Lore echoes (subtle, not cheats):** Bran / Kaeso / Livia acknowledge the previous chain when `prisonerNumber > 1`. If a rival killed the last prisoner, they get a sharp rematch taunt. If Varro’s reveal was seen once, later reveals name the previous salute — then refill the bar anyway.

---

## 2. How the Legends Connect

### The Torn-Shackle Scar

- Every prisoner receives an **iron chain brand on the left wrist**.
- Twenty years ago, the **First Legend** tore their cuff off before their Crown fight.
- That left a **jagged scar through the brand**.
- In the same moment, they invented the exact **crowd salute (`Q`)** that still drives the stands wild.

The salute is not just a hype button. It is a ghost of the first prisoner who refused to die quietly.

### The Reveal

- The **Leader of Rome** wears a **gilded left glove / gauntlet** for the entire game.
- It hides that exact torn-shackle scar.
- He *was* the First Legend.

The player’s myth and the Leader’s history are the same scar, twenty years apart.

---

## 3. The Leader of Rome

### Name & presence

- Real name stays **unknown until the finale**.
- Townsfolk use shifting nicknames: *The High Box*, *The Crown*, *The Chair*, *The Pale Man*, and others.
- He is atmosphere first, antagonist second, mirror last.

### Five-act spine

#### Act I — Runs 1–2

- Pure **ghost / background shadow**.
- Whispered nicknames only.
- No stage presence. No acknowledgment. No decree.

#### Act II — Runs 3–5

- First acknowledgment.
- Stands **silently** in the High Box (**no clapping**).
- Nails a **sealed decree** to the gate that raises your stakes.

#### Act III — Foreshadowing

Two small, crucial beats (player picked **1/2** for Act III):

1. **The mirrored salute.** After a huge crowd-salute bout, the Leader steps to the rail and **silently mirrors your exact `Q` salute** with his gilded left glove.
2. **The glove slip.** After you and Nix find an old **broken prisoner cuff**, a **drunk Roman officer at Mara’s bar** lets slip that the Leader **never removes his left gilded glove — not even to eat**.

#### Act IV — The Rigged Dive

- Steps forward for the **first time ever** to demand **mercy** for you during Felix’s rigged-loss mission.
- Then **double-crosses** you with Felix to rig the final Crown bout.

#### Act V — The Crown (finale combat + accession · **live**)

**Bout 1 — The Rigged Executioner**

- Before the Leader steps down, Felix and the High Box send a juiced **High Box Executioner / Praetorian Brute** with dirty arena rigging (trapdoors / weighted gates).
- **Spared rival payoffs** (`rivalPerks`):
  - **Quintus** (`arenaSaboteur`): jams trapdoor / gate weights mid-fight after the house tips its hand.
  - **Titus** (`streetCaptain`): shouts the Executioner's blind spot from the grates.
  - **Sabina** (`throneCompanion`): steadying look from the rail — nerve holds.
- Winning sends the stands nuclear — Nix leads the roar; the High Box has no proxies left.

**Bout 2 — Two-phase final boss: VARRO — THE FIRST LEGEND**

- **Phase 1 — THE LEADER OF ROME (gilded glove on):** almost trivial — stiff, ceremonial, predictable. Empty the bar thinking *“Wait, that's it?!”*
- **0%-HP fakeout (the big moment):** he does **not** die. Combat pauses. Glove off → torn-shackle scar → left hand raised in your `Q` salute. Arena silent.
  - *“Twenty years. Twenty years since anyone in this city has spoken my name…”*
  - *“My name is Varro. And once, I was you.”*
- **Boss bar refills to 100%** and renames live: **VARRO — THE FIRST LEGEND** / *Champion of Rome — Twenty Years Undefeated* (+ `VAR-RO` chant).
- **Phase 2:** much harder — aggressive combos, feints, exclusive **Mirror Salute** (steals hype unless you punish or answer with `Q`).
- Defeat line: **“I hope you're stronger than I was.”** → accession / Felix judgment / endings / New Cycle.

**Also live (narrative):**

- Accession: you take the Chair with good intentions; the weight closes around you.
- Felix fate choice (pit kill → **Cassius** replaces him next cycle; spare/leash/zero → Felix returns humbled).
- Character endings (Kaeso heartbreak / twenty new prisoner blades, Livia pragmatic, Bran → **Rufus** on NG+, Nix cheering, Mara pours, Sabina throne companion if spared).
- New Cycle / NG+ continuity (`cycleCount`, cross-cycle echoes). Real name: **Varro** (nickname-only through Acts I–IV).

---

## 4. The Six Town Characters

Hubs and roles as used in game data:

| ID | Name | Role | Hub |
| --- | --- | --- | --- |
| `smith` | **Kaeso** | Blacksmith | Forge |
| `healer` | **Livia** | Healer | Clinic |
| `yard` | **Bran** | Yard Guard | Yard |
| `market` | **Nix** | Market / Relics Dealer | Market |
| `tavern` | **Mara** | Tavern Keeper | The Crooked Crown |
| `bookie` | **Felix** | Town Bookie | Fan Club & Betting |

Each character has a **full five-act arc**. Bonds deepen across runs; quests can span deaths.

---

### Kaeso — Blacksmith (Forge)

**Wound:** Lost his **son** (not brother) to the pit. Rome auctioned his son’s **Kaeso-forged gear** out to arena rivals as trophy loot.

| Act | Arc |
| --- | --- |
| **I** | Cold wall. Doesn’t look up. Treats you like meat with borrowed steel. |
| **II** | Player recovers **3 pieces of his son’s gear** from rivals across runs. Recognition cracks the wall. |
| **III–IV** | You genuinely give him hope again. He clears dust off his son’s workbench, dreams of forging **normal tools** once the pit ends, and **reforges a finale weapon** for you. |
| **V** | **Heart crushed.** Your first decree as King orders **twenty fresh prisoner blades by morning**. |

Emotional thesis: hope restored, then weaponized by the same cycle he thought you would end.

---

### Livia — Healer (Clinic)

**Personality lock:** Grounded, normal, likable. **Not** overly cold or edgy. Ditch cheesy lines like *“I don’t learn names until fight four.”*

- Annoyed by her **Roman clinic debt**.
- Genuinely likes helping people — *“could be doing worse.”*

| Act | Arc |
| --- | --- |
| **I** | Practical, tired, human. Debt jokes without cartoon cruelty. |
| **II** | Helping her clinic survive opens human side stories about rivals; she can **patch up spared rivals on your tab**. |
| **III** | “Too real.” Sees straight through the hype. Understands how the system works. |
| **IV–V** | Never expects Rome to change overnight. Isn’t shocked when you become King — just asks you to **keep the worst of it off her patients**. |

Emotional thesis: the quiet adult in the room. She doesn’t need a revolution speech; she needs fewer corpses on her floor.

---

### Bran — Yard Guard (Yard)

**Personality lock:** Chronically bored, clock-watching, **non-political** ex-fighter.

- Chased glory, felt empty, took an easy **9-to-5** guard job.
- Has a **wife and young kids** at home.
- No grand goals. No ideology. Just shift length and sundial math.

**Personal quest (small and real):** Help him get a **family vacation to the coast**.

- He is literally **gone from the Yard for a run or two**, with a note taped to the post.
- Returns **sunburned and happy**.

**Happy ending:**

- As King, you promote him to your **personal guard**.
- On a **post-ending restart**, **his grown-up son takes over his old Yard Guard job**.

Emotional thesis: the one person who gets something small and good — and whose legacy is ordinary continuity, not martyrdom.

---

### Nix — Market / Relics Dealer (Market)

**Role:** Friendliest guy in town. In it for the love of the game. **Main story driver.**

- First tells you about **The Legend** (Run 3+).
- Sends you hunting **relics / history** together.

| Act | Arc |
| --- | --- |
| **I** | Real, useful gameplay tips: **`Q` to salute / hype the crowd**, **perfect-block timing** for hype. |
| **II–III** | Slowly reveals an **unsettling love** for bloody spectacle. |
| **IV** | Realizes he represents the people of Rome — he *wants* blood — and **makes complete peace with it** (not overly conflicted). |
| **V** | **Pumped** that the pit continues. Front row, leading the crowd’s cheers, knowing exactly what he is doing. |

Emotional thesis: Nix is not a secret villain reveal. He is the honest face of the stands. The ending needs him cheering.

---

### Mara — Tavern Keeper (The Crooked Crown)

**Personality lock:** Smart, confident, well-liked **town knowledge broker**. No economic trap / debt-villain framing.

- Roman higher-ups get drunk at her bar and **spill secrets**.
- Active quests mix **VIP bait** and **combat stunts**.

**Quest shape:**

1. Bring her rare **Senate bottles / luxuries**.
2. Pull off specific combat stunts to lure elites into drinking at her bar, e.g.:
   - Saluting / hyping a set number of times to humiliate a senator’s favorite
   - Winning fast
   - Winning with a specific weapon
   - Winning after taking heavy damage
3. Eventually expose **Felix** and the **Leader’s rigged endgame**.

Emotional thesis: information is power, and Mara is the district’s soft intelligence network with a hard pour.

---

### Felix — Town Bookie (Fan Club & Betting)

**Personality lock:** Purely **money-motivated**. No sob story.

- Visibly gets richer across runs (nicer coats, rings, silk, assistants).
- Builds your underground **Fan Club** purely to juice betting odds for higher profit.
- Openly schmoozes with higher-ups without shame.

#### Act IV big mission — “The Rigged Dive”

1. Convinces you to **lose a huge bout on purpose**.
2. Crowd screams for blood.
3. The Leader steps in for the first time to **demand mercy** (per his deal with Felix).
4. You receive a **massive gold payout** that lets you buy top-tier gear to enter Act V.
5. Felix **betrays you with the Leader** in the endgame.

#### Act V player choice & next-cycle continuity

| Choice | Outcome | Next playthrough |
| --- | --- | --- |
| **Throw him in the pit (Kill)** | Strip all his gold; make him fight and lose everything — and his life — while you laugh from the High Box. | **Cassius** — a money-hungry replacement bookie — takes over his stall (acknowledges “the previous guy’s bad bet”). |
| **Spare him (Keep on a leash / Strip back to zero)** | Felix survives, broke or collared. | Returns next playthrough — either **running your books on a leash**, or **starting back in the mud** repeating his hustle. |

Emotional thesis: Felix is the free market with a smile. Sparing or killing him both feed the cycle — only the face of the stall changes.

---

## 5. The Six Named Rivals

Named sand cast for Acts I–V. They recur across runs, recover when defeated, and carry personal arcs that climax with the Crown.

**Hard locks:**

- **Fights 1–4 mercy streak.** First four non-Drusus rival bouts (preferred order: **Sabina → Titus → Decimus → Quintus**) always end with **crowd mercy** + **Livia’s clinic** recovery. Sets the expectation that early rivals live — and lets the player bond with them in town.
- **Fight 5 — Drusus mandatory kill.** When you beat Drusus, the crowd begs for their darling — and you **never spare him**. Killing him is required to progress. Marks Drusus **permanently fallen** for the rest of the cycle (Ledger “Fallen,” no Act III–V living beats, no rematch). **Aftermath:** temporary **Cold Stands / Crowd Betrayed** (slower hype for ~2 bouts) plus sharp Nix / Mara / Felix reactions.
- **Act IV rematch Spare vs Kill (five survivors).** When the crowd demands thumbs-down, the player chooses. **Both paths are rewarded** — never guilt-trip the district for killing (*Rome Wants Blood*). **Kill** = permanent `fallen` this cycle (no living rematches; New Cycle resets). **Spare** = distinct relationship / tactical / endgame payoff.
- **Rival-beats-you lines.** All six named rivals have a punchy character-specific taunt when they defeat the player (mercy/dead overlay + banner).
- **Dialogue personality traits** (`Defiant` / `Pragmatic` / `Kind` / `Greedy`) stay **out of combat stats** (deferred).
- **Fighter sprite / frame animation** stays Easton’s lane. Rival combat flavor = AI timing, telegraphs, HUD callouts, palette/title — not new sprite work.

| ID | Name | Hook | Exclusive signature |
| --- | --- | --- | --- |
| `sabina` | **Sabina** | Scout’s daughter / debt-fighter buying back a family house. Fast, dry. Hates arena theater. **Slow-burn romance track.** | **Needle Riposte** |
| `drusus` | **Drusus** | Loud gilded showman. Felix’s favorite horse. Crowd darling. | **Showboat Flourish** |
| `decimus` | **Decimus** | Scarred soft-spoken heavy. Fought beside Bran. Wants a farm, not a chant. | **Veteran's Brace** |
| `titus` | **Titus** | Scrappy bitter street kid. Wants your ladder rung the way you took it. | **Sand Kick** |
| `aurelius` | **Aurelius** | High Box golden boy. Imperial steel, clean pairings, private trainer. Believes the Chair is his inheritance. | **Pride's Fury** |
| `quintus` | **Quintus** | Ex-aqueduct surveyor. Wax-tablet geometry fighter. | **Measured Feint** |

### Rival signature moves (all six)

Shared rules: AI timing + telegraph + HUD callout + Web Audio SFX (respects mute). **No new fighter sprite frames.** Each move is exclusive to that rival. District Ledger shows the signature name once the rival is met.

#### Sabina — Needle Riposte

- Crisp teal guard-ring telegraph + **`NEEDLE RIPOSTE!`** callout
- Swinging into the stance triggers a fast counter-lunge
- Waiting the stance out or dodging leaves a clear recover punish

#### Drusus — Showboat Flourish

- Interruptible gilt pose with **`SHOWBOAT FLOURISH!`** callout
- If he finishes uninterrupted: steals player hype and gains a brief speed/aggression burst
- If the player hits him mid-pose: he staggers and the player steals a burst of crowd hype

#### Decimus — Veteran's Brace

- Plants feet (`BRACE` absorb) with **`VETERAN'S BRACE!`** callout — light trades skid off without flinching
- Auto-follows into a heavy telegraphed crush that chunks block stamina
- Rewards circling/dodging around him instead of trading into the plant

#### Titus — Sand Kick

- Scrappy low-damage grit kick with **`SAND KICK!`** callout + sand-spray particles
- On connect: brief vision scramble overlay + snare; he retreats to reset range
- Punish the startup windup or dodge back — eating it muddies your read

#### Aurelius — Pride's Fury

- Below half HP, or right after a clean hit on him: relentless 3-hit royal flurry (**`PRIDE'S FURY!`**)
- Hits scale harder the lower his health gets
- Long recover after the third swing is the punish window (parry or survive the chain)

#### Quintus — Measured Feint

- Distinct delayed half-step / feint telegraph, HUD callout **`MEASURED FEINT!`**
- Baits an early block; snaps around a standard guard for a fast dirty punish unless the player waits the feint out or dodges/counters the real strike
- Implemented via AI timing, feint-pause / bait logic, guard-bypass hit flags, and existing HUD/telegraph callouts

### Sabina — Potential Love Interest · Act IV fate

Former legionary scout’s daughter. Fast. Dry humor. Spits on theatrical finishes.

| Act | Arc |
| --- | --- |
| **I** | Resents you for taking the headline purses she needs for the house deed. |
| **II** | After Drusus: opens up about **rigged family debt** tied to Felix / High Box backers. Digging the ledger deepens romance. |
| **III** | Late-night rapport + debt dig. Romance / rival-respect fork stays open. |
| **IV Rematch (crowd demands blood)** | **Spare:** tear her family’s debt ledger; ride-or-die romance; **takes the throne with you in Act V**. **Kill:** big purse + crowd hype; debt auctioned; Mara leaves an **empty cup** (weighty, not scolding). |
| **V** | If spared: explicitly celebrated beside the Chair. If fallen: empty-cup echo only. |

**Romance track:** Clinic / tavern / post-bout choices deepen bond; Act IV Spare locks **throne companion**. Ledger shows romance + fate.

### Drusus — The Crowd’s Darling · **early minor · Fight 5 betrayal**

Tight early-game showman. Arc climaxes at **rival fight 5**, not stretched through Acts III–V.

| Beat | Arc |
| --- | --- |
| **I** | Meet the gilt darling. Felix juices his odds. Merch already priced for *your* fall. |
| **II · pre-fight** | Notices your mercy streak. Warns that when it’s him, the stands will beg — that isn’t a contract. |
| **Fight 5** | You beat him. Crowd thumbs up for their golden boy. **Mandatory kill.** Mercy streak shatters. |
| **Aftermath** | Cold Stands (hype crawls). Nix thrills/disturbs at the spectacle. Mara names the betrayal. Felix rewrites odds. |
| **III+** | Empty gilt seat / ghost echo only — never alive again this cycle. New Cycle resets cleanly. |

### Decimus — The Old Veteran · Act IV fate

| Act | Arc |
| --- | --- |
| **I** | Coworker rules. Water skin. Zero trash talk. |
| **II** | Sharpens after Drusus (“Now you know what the sand actually is”). Blunt combat wisdom + **torn-shackle wrist brand** foreshadowing (climbed the stairs, never came down). |
| **III** | High Box warnings with Bran. Rematch will demand blood. |
| **IV Rematch** | **Kill is the respectful option:** clean warrior’s exit, quiet nod, roar, fat purse, **notched veteran’s keepsake**. **Spare:** he is *pissed* — pity case, refuses corner-man duty. |
| **V** | Fallen keepsake echo — or bitter living distance if spared. |

### Titus — The Hungry Kid · Act IV fate

| Act | Arc |
| --- | --- |
| **I** | Pure spite. Cheap shots. Wants your rung. |
| **II** | Right when stands go cold after Drusus: **the one kid still cheering from the grates**. Loyal street runner — scouts fighters, tips Felix’s odds, street rumors. |
| **III** | Jumps into tougher bouts too fast trying to make you proud. Forge homework. |
| **IV Rematch** | **Spare:** brief boo; stays loyal right-hand → **street captain** into Act V. **Kill:** big roar, fat purse (zero town lecturing); goes out grinning it was you; empty grate. |
| **V** | Street captain under your Chair — or empty grate echo. |

### Aurelius — The King’s Favorite · **Act IV centerpiece fate**

Hand-picked by the High Box. Custom imperial steel. Convinced the Chair is inheritance.

| Act | Arc |
| --- | --- |
| **I–II** | Above the early mud. After Drusus: sneers from the rails. |
| **III** | Steps down when your name eclipses his. Sweats. |
| **IV Centerpiece (crowd demands blood)** | **Kill:** biggest roar/bounty, **gilded trophy**, Leader drops the polite act early. **Spare:** ego vaporizes into a **hilarious Roman lotus-dust / poppy-wine wreck** who blows his fortune and spills High Box secrets in Act V. |
| **V** | Drug-wreck gossip in the back corner — or trophy dust if fallen. |

### Quintus — The Nerd · Measured Feint · Act IV fate

Ex-aqueduct surveyor. Geometry in the sand.

| Act | Arc |
| --- | --- |
| **I–II** | Notes your stance. Maps how the High Box engineers matchups / odds / gate timings. |
| **III** | Obsessed dataset energy. Warns that rematch crowds will want blood — he knows the trapdoors. |
| **IV Rematch** | **Kill:** stands love flattening the know-it-all; fat purse + surface notes. **Spare (hard choice):** lives at Mara’s to **crack Felix’s live betting lines** (real odds edge) **and** sabotage/tilt the Act V finale via pit trapdoors / gate weights. |
| **V** | Charts the era — with sabotage already in the gates if spared. |

### Rival victory lines (when they beat you)

| Rival | Tone |
| --- | --- |
| **Sabina** | Cold burn: too weak; maybe a tougher man next. |
| **Titus** | Scrappy disbelief — dropped his own mentor; look proud. |
| **Decimus** | Blunt: rushed your footing — get up and learn. |
| **Quintus** | Smug surveyor math (exact angles / timing). |
| **Aurelius** | “Mud can’t stain gold.” |
| **Drusus** | Flashy showman playing the stands over your body. |

See **Rival signature moves** above for Measured Feint and the other five exclusives.

---

## 6. Future Gameplay & Feature Notes (Not Built Yet)

These are **design locks / backlog**, not current scope.

### Rival permadeath

> **Live.** Drusus fight-5 mandatory kill + Act IV Spare/Kill for Sabina, Titus, Decimus, Quintus, Aurelius. Kill marks `fallen` for the cycle; Spare grants perks. New Cycle resets cleanly (VERSION 10+ `rivalPerks` / `fate`).

### Leader of Rome — final boss fight

> **Live.** Rigged Executioner bout → two-phase Varro (0%-HP fakeout refill) → accession handoff. VERSION 11+.

- Phase 1 trivial (gilded glove); Phase 2 unleashed with **Mirror Salute**.
- Glove / torn-shackle scar / name reveal at the 0% fakeout beat.
- Defeat → “I hope you're stronger than I was.” → Chair / Felix / endings / New Cycle.

### Post-freedom betting system (via Felix)

Once free (or as King / High Box continuity):

- Bet gold on bouts
- Spend gold to buy **pre-fight advantages**
- Intentionally **throw fights** for big payouts

Tie this to Felix’s Act V choice (leash vs replacement bookie).

### Act I minor cleanup notes

Landed in code (Act I alignment + Act II missions pass):

1. **Kaeso:** Act I line uses **son** (not brother); auctioned Kaeso-forged kit called out.
2. **Livia:** Act I lines softened to grounded / normal personality.
3. **Nix:** Act I tips cover **`Q` salute** and **perfect blocks**.
4. **District Ledger:** Empty-clues copy is spoiler-free (*“Just street noise so far…”*).

---

## 7. Quick Reference — Act Map

| Act | Runs (approx.) | Player | Leader | Town temperature |
| --- | --- | --- | --- | --- |
| **I** | 1–2 | Disposable prisoner; spite & survival | Ghost / nicknames only | Cold, transactional |
| **II** | 3–5 | Legend hunt begins; bonds open | Silent High Box + sealed decree | Curiosity, first cracks |
| **III** | Mid career | Relics, cuff, salute myth | Mirrors `Q`; glove rumor at Mara’s | Hope + unease |
| **IV** | Late career | Rigged Dive; huge payout | First public mercy → double-cross | Love, leverage, betrayal |
| **V** | Finale | Rigged Executioner → two-phase Varro → throne → New Cycle | 0% fakeout scar reveal + Phase 2 | Kaeso crushed; Nix cheering; Bran promoted; Livia pragmatic; Felix choice |

---

## 8. Canon Guardrails

- The ending is a **cycle**, not a liberation fantasy.
- The Leader is the **previous you**, not a cartoon tyrant with a secret soft heart.
- Nix’s bloodlust is structural (the crowd), not a mid-arc heel turn that needs redemption.
- Kaeso’s son (not brother) is locked.
- Bran’s vacation / son-as-guard is the intentional “small happy” counterweight.
- Felix never gets a tragic backstory that excuses the hustle.
- Act V **Rigged Executioner + two-phase Varro finale** are **in code**; do not re-defer them. Post-freedom betting remains deferred.
- Act V accession / Felix fate / New Cycle continuity are **in code**; do not re-defer those beats.
- Replacement bookie name after Felix’s pit death: **Cassius**. Bran’s son on NG+ Yard: **Rufus**. Leader’s revealed name: **Varro** (not Lucius Varro the marble rival).
- Six named rivals are **canon**. **Fights 1–4 mercy streak** + **Drusus fight-5 mandatory kill / crowd betrayal** + **Act IV Spare/Kill** (both rewarded; Kill = fallen) are locked.
- Aurelius Act IV is a **Spare/Kill centerpiece** (spare → drug-wreck comedy; kill → gilded trophy) — not clinic-only anti-mercy.
- All six rival **signature moves** are exclusive; no sprite/frame animation changes for them.
- Rival-beats-you taunts for all six are locked in `RIVAL_VICTORY_LINES`.
- **New Prisoner, New Season** is locked: real death → full ladder re-climb, Yard Wall, meta carryover, no Executioner / Varro Phase 1 skips. Save VERSION **12**.
- Dialogue traits stay out of combat stats until a later pass.

---

### District street events (Acts I–V)

Nine grounded Roman street / district moments fire **between bouts** when the player returns to the hub (at most one per return, act-gated, `once` per cycle). Data: `STREET_EVENTS` in `story-data.js`. Engine: `tryStreetEvent` / `triggerStreetEvent` / `listStreetEvents` in `story.js`. Ledger lists lived-through street moments; overheard lines react after key callbacks. Dialogue personality traits are **not** wired into combat yet.

*Last updated: New Prisoner, New Season (death / ladder-reset + Yard Wall); VERSION 12. Prior: Act V Rigged Executioner + two-phase Varro; Act IV Spare/Kill + rivalPerks.*
