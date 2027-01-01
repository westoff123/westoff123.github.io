# Rome Wants Blood — Story Bible

Canon for the 20+ hour rogue-lite career story. Living design notes for Easton & co.  
**Status:** Acts I–V playable. **Brotherhood / Six Seats / Blood Games** live (save **VERSION 13**). The player represents a Brotherhood of prisoners. Individuals die permanently; the Brotherhood and campaign world persist. Permanent rival outcomes (kill/spare) happen during the Blood Games; early bouts are protected. Handcrafted + procedural seat successors. Dual relationships (Brotherhood Trust vs Personal Bond). See `ARCHITECTURE.md` for technical state domains.  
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

### The Brotherhood & death (VERSION 13 · **live**)

The player is no longer one gladiator escaping Rome. The player represents a **Brotherhood of prisoners** attempting to defeat the arena system. Every individual is mortal. The Brotherhood is the permanent protagonist. The Legend belongs to every prisoner who contributed.

When a prisoner dies in any bout (rival, Rigged Executioner, Varro Phase 1 or 2), that prisoner **dies in the sand**. The next life is a **new unique prisoner** who must climb the **full arena ladder** from Act I / Bout 1.

**Hard locks — no skipping:**

- Never skip seat encounters (current champion occupants).
- Never skip the Rigged Executioner.
- Never skip Varro Phase 1 → 0%-HP reveal → harder Phase 2. `hasSeenVarroReveal` only shortens lore presentation; it never skips combat.

**The world does not rewind.** Rival deaths and spares that were permanently resolved stay resolved. Town development, Brotherhood Trust, Blood Games status, and Varro knowledge persist. Personal bonds and romance with the dead prisoner end.

**Fallen Wall:** `prisonerNumber` + `fallenPrisoners[]` + Barracks journal. Death screen: **Take Up the Legend (Prisoner #N+1)**.

**World act vs arena act:** `worldAct` = district narrative (persists). `arenaAct` = current prisoner's climb (resets to I). A player may be in world Act V while fighting arena Act I.

**Reset vs persist:**

| Resets each new prisoner | Campaign (across deaths) | Permanent meta |
| --- | --- | --- |
| Arena act flags, prisonerWins, personal bonds, romance, run gear | Rival outcomes, seats, successors, Blood Games, Cold Stands remaining, Brotherhood Trust, rivalPerks, world act, town quests completed | Legend / Hall, armory blueprints & techniques, lifetime stats |
| Individual prisoner identity | Fallen Wall, champion history, Varro known | NG+ identities after New Cycle |

**Brotherhood pacing:** Runs 1–2 feel disposable. Run 3+ / world Act III+: inherited knowledge, journal, Nix on the Legend. Later: organized underground. Tier also advances from world milestones — **deaths are not required** for story progress.

**Lore echoes:** Town acknowledges previous prisoners; champions who killed a predecessor taunt; Varro later attempts acknowledge the Brotherhood.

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

## 5. The Six Seats of Rome

Rome maintains **six champion positions** (seats). Titles belong to the seats, not exclusively to their first occupants. Each seat always has a valid active champion for combat.

| Seat | Discipline | Initial occupant |
| --- | --- | --- |
| **The Needle** | Precision, counters, ripostes | Sabina |
| **The Rat** | Speed, mobility, dirty fighting | Titus |
| **The Iron Wall** | Defense, endurance, heavy attacks | Decimus |
| **The Architect** | Geometry, positioning, feints | Quintus |
| **The Peacock** | Showmanship, crowd, aggression | Drusus |
| **The Golden Son** | Power, mastery, imperial resources | Aurelius |

**Protected gladiators (early campaign):** Named champions are financial investments. If a prisoner loses, the prisoner dies. If a champion loses a protected bout, they get medical treatment and return. Livia / Bran / Felix explain the inequality.

**Blood Games (Act IV campaign event · once per campaign):** Varro opens permanent kill/spare. Announcement does not repeat after death. Early encounters for new prisoners remain protected qualification; permanent decisions only at designated Blood Games encounters while that prisoner’s **arena** act is IV.

**Hard locks:**

- **Fights 1–4 mercy / protected streak.** Sabina → Titus → Decimus → Quintus: clinic recovery. Bonding window.
- **Fight 5 — Drusus mandatory death · ONE-TIME CAMPAIGN EVENT.** Crowd begs; you never spare him. Permanently removes Drusus; Cold Stands (remaining duration persists across deaths); Nix / Mara / Felix reactions; unlocks **Showboat Flourish** (“He said he'd teach you.”); Cassian takes The Peacock. Does **not** repeat every run.
- **Blood Games Spare vs Kill (five originals).** Both rewarded. Kill → Armory. Spare → Alliance. Decision is permanent even if the prisoner dies next fight. Seat fills with handcrafted successor.
- After handcrafted successors are resolved → procedural champions (stable across reload).
- Dead originals never return as active opponents this campaign. Spared originals remain in the district as allies/civilians.
- **Rival-beats-you lines** for all six originals (+ successor lines).
- A clear reputation changes how the district treats the prisoner. Training Yard and Ledger show the active perk.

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

**Romance track:** Clinic / tavern / post-bout choices deepen **personal** bond with the current prisoner; Blood Games Spare locks Brotherhood throne-companion support + personal romance. If that prisoner dies: romance ends, Sabina may grief once (cooldown), Trust persists, she does not auto-love the replacement. Future romance remains possible. She joins the ruler only if the *surviving* prisoner personally earned it.

### Drusus — The Crowd’s Darling · **one-time campaign death · Blood Games hinge**

Charming, arrogant, hilarious, occasionally insufferable. Promises to teach his flourish before the final fight.

| Beat | Arc |
| --- | --- |
| **I** | Meet the gilt darling. Felix juices his odds. |
| **II · pre-fight** | Notices the mercy streak. Warns the stands will beg — that isn’t a contract. |
| **Fight 5 (once per campaign)** | Mandatory kill. Mercy streak shatters. First proof the rules are changing. |
| **Aftermath** | Cold Stands (remaining ticks persist across deaths). Showboat Flourish unlock: “He said he'd teach you.” Cassian takes The Peacock. |
| **Later runs** | Cassian (then procedural) occupies the seat. Drusus death scene does not repeat. |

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

### Handcrafted seat successors (2nd generation)

Titles belong to seats. After an original is permanently killed or spared (or Drusus’s mandatory death), a handcrafted successor takes the chair. The player’s earlier choice shapes their entrance — grief, revenge, imitation, or rejection. Both Spare and Kill still reward. After these six are resolved, procedural champions refill the seats.

Phone-friendly review copy: `SUCCESSORS_PREVIEW.md`.

#### Valeria — The Widow · Needle (after Sabina)

Former fencing instructor to aristocrats. Cold syllabus. Delayed Riposte punishes Sabina-timing.

- **Tie:** Measures herself against Sabina. If Sabina fell, Valeria is concerned you beat someone better than her. If Sabina lives as throne companion / debt-torn ally, Valeria treats the soft ending as unfinished homework.
- **Arc:** Grief filed under precision. Clinic drills with Livia’s floor as classroom. Blood Games: keep her and she counts openings out loud; kill her and the foil becomes curriculum closed.
- **Spare:** Widow’s Second Beat technique + clinic drills + Healer trust + fans.
- **Kill:** Fat purse + Widow’s Practice Foil blueprint/trophy + Smith trust.

#### Musca — The Little Bastard · Rat (after Titus)

Street criminal who idolized Titus. Fake retreats, concealed knives, worse manners.

- **Tie:** If Titus fell grinning, Musca wears the sand trick like a costume and a prayer. If Titus was spared as street captain, Musca brags that Titus sold your tells for three coins — proud of the betrayal, hurt by the price.
- **Arc:** Upgrade with scraped knuckles. Mara’s door collects his homework. Blood Games: alley runner or rat-hunt purse.
- **Spare:** Little Bastard Routes + street-captain chalk (Executioner grate tip) + Tavern/Bookie trust + fans.
- **Kill:** Fat purse + Boot Knife trophy + Bookie trust.

#### Marius — The Centurion · Iron Wall (after Decimus)

Disgraced officer. Shield Charge. Calls the arena an undisciplined circus.

- **Tie:** Respects a clean kill of Decimus as a proper soldier’s exit. Despises a spare — pity is a court-martial; Decimus drinking with Bran is demotion.
- **Arc:** Drill sergeant for a seat that wanted a farm. Pages on Bran’s post. Softness is the only insult left.
- **Spare:** Centurion Plant technique + Yard trust + drill pages (he hates the mercy, leaves the count anyway).
- **Kill:** Formation ending purse + Drill-Sergeant Rim trophy + Yard trust.

#### Euclid — The Impossible · Architect (after Quintus)

Arrogant mathematician. Predictive Cut. Believes Quintus misunderstood combat geometry.

- **Tie:** If Quintus fell, you’re the outlier that ruined a good model. If Quintus lives hacking odds at Mara’s, Euclid is competitive — “Tell Quintus I corrected his work.”
- **Arc:** Cups become chalkboards. Repeats get graded. Spare relocates him under Mara’s cups with living math; kill snaps the chalk.
- **Spare:** Impossible Proof + odds hacker + arena saboteur (gates/odds) + Tavern trust + fans.
- **Kill:** Fat purse + Corrected Stylus trophy + Tavern trust.

#### Cassian — The People’s Champion · Peacock (after Drusus)

Felix’s manufactured celebrity. Scripted Flourish. Drusus always died — Cassian only ever inherits ash, Cold Stands, and a stolen joke book.

- **Tie:** “The previous Peacock entertained. I sell out.” Choir with a receipt. Gold leaf that peels in heat.
- **Arc:** Hollow fame discovering blank pages when the crowd turns. Blood Games: own the choir or end the act mid-bow.
- **Spare:** Choir Cue technique + fans (rented cheers answer your salute) + Bookie/Market trust.
- **Kill:** Show-death purse + Leaf From a Script trophy + Market trust.

#### Lucius — The Emperor’s Hound · Golden Son (after Aurelius)

Imperial gladiator who earned the seat. Adaptive Guard. No interest in fame. Pride’s Fury still arms when you tag him (same imperial flurry tell as Aurelius).

- **Tie:** Rejects Aurelius’s fear-theater. If Aurelius fell, Lucius is the quieter tool. If Aurelius lives as lotus wreck, Lucius will not look toward that corner — contempt and inventory.
- **Arc:** Studies wounds, not applause. Spare leaves habit notes; kill takes the buckle without a speech.
- **Spare:** Hound’s Read technique + Smith trust + fans (habits rewritten).
- **Kill:** Imperial purse + Hound’s Buckle trophy + Smith trust.

| Successor | Victory taunt tone |
| --- | --- |
| **Valeria** | Cold curriculum — you opened on beat one; she keeps beat two. |
| **Musca** | Laughing knives — you chased the fake run. |
| **Marius** | Circus vs legion — footing lecture with a shield. |
| **Euclid** | Corrected dodge — chalk on the corpse. |
| **Cassian** | “And scene!” over your ribs; Felix mouths along. |
| **Lucius** | Habit three killed you; he stopped counting. |

---

## 6. Career and continuity

### Rival permadeath / Six Seats / Blood Games

> **Live (VERSION 13).** Drusus one-time campaign death → Cassian. Blood Games permanent Spare/Kill for five originals → handcrafted successors (Valeria, Musca, Marius, Euclid, Lucius) → procedural. New Cycle archives campaign and restores the original Six.

### Leader of Rome — final boss fight

> **Live.** Rigged Executioner bout → two-phase Varro (0%-HP fakeout refill) → accession handoff. VERSION 11+.

- Phase 1 trivial (gilded glove); Phase 2 unleashed with **Mirror Salute**.
- Glove / torn-shackle scar / name reveal at the 0% fakeout beat.
- Defeat → “I hope you're stronger than I was.” → Chair / Felix / endings / New Cycle.

In Cycle 2 and beyond the previous champion wears the glove. The stitch in the Brotherhood wrist wrap reveals who took the Chair. The two phases and the last line stay intact.

A spared Aurelius leaks the Executioner’s trap schedule. The buckle taken from Decimus carries the answer to Varro’s old salute. A spared Sabina sees the order for twenty blades and takes first watch at the cells. If this prisoner is her lover, she asks whose names they signed in her place.

### Post-freedom betting

The Bookie takes one ticket on a named career bout alongside the spectator board. Back yourself, buy an edge, or take a dive. Felix on a leash offers better win odds and cheaper edges. Cassius pays extra for a fall and takes a larger cut elsewhere.

The Chair signed a reprieve before the Rigged Dive. Losing takes the fighter to Livia with 25 HP and the promised purse. Winning earns the regular fight money and a point of Defiance. The bookie owes the House, which buys the debt. Both outcomes lead to betrayal.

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
- Act V **Rigged Executioner + two-phase Varro finale** are **in code**; do not re-defer them. The Bookie takes post-freedom wagers.
- Act V accession / Felix fate / New Cycle continuity are **in code**; do not re-defer those beats.
- Replacement bookie name after Felix’s pit death: **Cassius**. Bran’s son on NG+ Yard: **Rufus**. The first masked Leader is **Varro**. Lucius Varro is a separate marble rival.
- Six named rivals are **canon**. **Fights 1–4 mercy streak** + **Drusus fight-5 mandatory kill / crowd betrayal** + **Act IV Spare/Kill** (both rewarded; Kill = fallen) are locked.
- Aurelius Act IV is a **Spare/Kill centerpiece** (spare → drug-wreck comedy; kill → gilded trophy) — not clinic-only anti-mercy.
- Keep the signature moves readable. Each of the six successors has a distinct tell and a recovery window.
- Rival-beats-you taunts for all six are locked in `RIVAL_VICTORY_LINES`.
- **Brotherhood / Six Seats / Blood Games** locked (VERSION **13**): permanent campaign outcomes, arena re-climb every prisoner, dual relationships, seat successors, no Executioner / Varro Phase 1 skips. See `ARCHITECTURE.md`.
- Two points and a unique lead activate a dialogue trait. See `ARCHITECTURE.md` for effects.
- Each outgoing champion says “I hope you're stronger than I was.”

---

### District street events (Acts I–V)

Nine grounded Roman street / district moments fire **between bouts** when the player returns to the hub (at most one per return, act-gated, `once` per cycle). Data: `STREET_EVENTS` in `story-data.js`. Engine: `tryStreetEvent` / `triggerStreetEvent` / `listStreetEvents` in `story.js`. Ledger lists lived-through street moments; overheard lines react after key callbacks. The six town regulars react to each named successor and remember when the district is ahead of the current climb.

*Last updated: Brotherhood / Six Seats / Blood Games; VERSION 13. Prior: New Prisoner season (V12); Act V Varro; Act IV Spare/Kill.*
