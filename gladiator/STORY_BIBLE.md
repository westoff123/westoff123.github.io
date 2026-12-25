# Rome Wants Blood — Story Bible

Canon for the 20+ hour rogue-lite career story. Living design notes for Easton & co.  
**Status:** Acts I–V playable in code (Crown narrative + NG+). **Six named rivals** with Acts I–V arcs are in code (clinic recovery — no permadeath yet). Leader **final boss combat** and **rival permadeath** remain deferred.  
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

#### Act V — The Crown (narrative climax in code; boss fight deferred)

**Built now (narrative / dialogue):**

- Face-to-face High Box confrontation (portrait stage + crown flash).
- Gilded left glove comes off → **torn-shackle scar** reveal → he was the First Legend.
- Real name revealed for the first time: **Severus** (stayed nickname-only through Acts I–IV).
- Unsentimental truth of the cycle (crowd hunger + Empire blood tax).
- Accession: you take the Chair with good intentions; the weight closes around you.
- Felix fate choice (pit kill → **Cassius** replaces him next cycle; spare/leash/zero → Felix returns humbled).
- Character endings (Kaeso heartbreak, Livia pragmatic, Bran personal guard → son **Rufus** on NG+, Nix cheering, Mara pours for the new Crown).
- New Cycle / NG+ continuity (`cycleCount`, cross-cycle echoes).

> **Future feature note — Leader final boss combat not built yet.**  
> Easton deferred the full boss fight. Slot it in later between the Crown summons and the accession / scar beat (or as a mid-confrontation phase). Canon below stays locked.

- The Leader steps down from the High Box as the game’s **final boss**.
- Combat phases use the Legend’s salute / moves; glove / scar can land mid-fight or at phase break.
- Yields / falls → player inherits the Chair (existing narrative accession continues after).

See also: [Future Gameplay & Feature Notes](#5-future-gameplay--feature-notes-not-built-yet).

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
- **Later-act permadeath for the other five rivals is still deferred.** Sabina, Titus, Decimus, Quintus, and Aurelius keep clinic recovery and their existing post-first-bout arcs (including Aurelius’s Act IV anti-mercy centerpiece).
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

### Sabina — Potential Love Interest

Former legionary scout’s daughter. Pit debt to buy the house back. Fast. Dry humor. Spits on theatrical finishes.

| Act | Arc |
| --- | --- |
| **I** | Resents you for taking the headline purses she needs for the house deed. |
| **II** | Patched at Livia’s; shares a reluctant drink at Mara’s. Respect cracks the ice. |
| **III** | Quiet late-night rapport — shared scars, real tension. Romance / rival-respect fork stays open. |
| **IV** | Sees the Fix coming. Tells you not to lose yourself to the box. |
| **V** | Hardest reckoning once you take the Chair — mirrors whether you romanced her or stayed steel-only rivals. |

**Romance track:** Clinic / tavern / post-bout choices can keep the bond as **rival respect** or deepen into a **real romance**. Neither path is mandatory. Ledger shows romance state.

### Drusus — The Crowd’s Darling · **early minor · Fight 5 betrayal**

Tight early-game showman. Arc climaxes at **rival fight 5**, not stretched through Acts III–V.

| Beat | Arc |
| --- | --- |
| **I** | Meet the gilt darling. Felix juices his odds. Merch already priced for *your* fall. |
| **II · pre-fight** | Notices your mercy streak. Warns that when it’s him, the stands will beg — that isn’t a contract. |
| **Fight 5** | You beat him. Crowd thumbs up for their golden boy. **Mandatory kill.** Mercy streak shatters. |
| **Aftermath** | Cold Stands (hype crawls). Nix thrills/disturbs at the spectacle. Mara names the betrayal. Felix rewrites odds. |
| **III+** | Empty gilt seat / ghost echo only — never alive again this cycle. New Cycle resets cleanly. |

### Decimus — The Old Veteran

| Act | Arc |
| --- | --- |
| **I–II** | Treats you like a coworker. Zero trash talk. Shares water, not speeches. |
| **III–IV** | Quiet warnings about what the High Box does to winners. Drinks with Bran without performing grief. |
| **V** | Hangs up the blade — or watches you take Severus’s seat with tired pity. |

### Titus — The Hungry Kid

| Act | Arc |
| --- | --- |
| **I–II** | Pure spite. Cheap shots. Wants your spot the exact way you started. |
| **III–IV** | Grudgingly studies your stance. Hangs around Kaeso’s forge asking the wrong questions the right way. |
| **V** | Hungry fighter climbing the ladder under the Chair you now sit in. |

### Aurelius — The King’s Favorite · **Act IV centerpiece**

Hand-picked by the High Box. Custom imperial steel. Clean pairings. Private trainer. Convinced the Leader is grooming him for the Chair.

| Act | Arc |
| --- | --- |
| **I–II** | Barely glances at you. Warm-up meat. Pedigree over pit-born. |
| **III** | Sweats as the High Box’s gaze drifts toward you. |
| **IV** | **CENTERPIECE:** After losing to you and **being spared**, Aurelius does **not** take mercy gracefully. Humiliation from a pit-born fighter’s spare breaks his pride worse than the loss. Pair that rage with outrage that the Leader stepped in to spare *you* during Felix’s rigged dive. Multi-beat confrontation — memorable, ugly, personal. |
| **V** | Shattered when he learns Severus never cared about pedigree — only who owns the sand — as you take the Chair he believed was his. |

### Quintus — The Nerd · Measured Feint

Ex-aqueduct surveyor / clerk. Treats fighting like geometry. Wax tablet of footwork diagrams. Mutters recovery frames at Mara’s bar.

| Act | Arc |
| --- | --- |
| **I–II** | Awkwardly takes notes on your stance between bouts. |
| **III** | Obsessed with solving your timing. You’re a fascinating dataset. |
| **IV** | Notices Felix’s Act IV odds don’t match the math. Quietly warns you. |
| **V** | Only person in Rome who isn’t emotional about you taking the Chair — flips to a clean wax tablet and charts the next era. |

See **Rival signature moves** above for Measured Feint and the other five exclusives.

---

## 6. Future Gameplay & Feature Notes (Not Built Yet)

These are **design locks / backlog**, not current scope.

### Rival permadeath (beyond Drusus)

> **Drusus fight-5 kill is live.** Later-act permadeath choices for Sabina / Titus / Decimus / Quintus / Aurelius remain deferred — clinic recovery keeps those arcs intact until a dedicated pass.

### Leader of Rome — final boss fight

> Deferred. Narrative Act V climax (scar reveal + accession) ships without this fight.

- Multi-phase **Act V** finale fight (to slot into the Crown confrontation later).
- Gilded glove removal / **torn-shackle scar** reveal mid-fight or at phase break.
- Uses the Legend’s own **salute / moves** against you.
- Ends with yield / fall → player inherits the Chair and the blood tax (handoff into existing accession / Felix judgment / endings).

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
| **V** | Finale | Crown confrontation → throne → same cycle (boss fight later) | Scar reveal + yield (combat deferred) | Kaeso crushed; Nix cheering; Bran promoted; Livia pragmatic; Felix choice |

---

## 8. Canon Guardrails

- The ending is a **cycle**, not a liberation fantasy.
- The Leader is the **previous you**, not a cartoon tyrant with a secret soft heart.
- Nix’s bloodlust is structural (the crowd), not a mid-arc heel turn that needs redemption.
- Kaeso’s son (not brother) is locked.
- Bran’s vacation / son-as-guard is the intentional “small happy” counterweight.
- Felix never gets a tragic backstory that excuses the hustle.
- Leader **final boss combat** and post-freedom betting are **explicitly deferred**.
- Act V narrative climax + New Cycle continuity are **in code**; do not re-defer the scar / accession / Felix fate beats.
- Replacement bookie name after Felix’s pit death: **Cassius**. Bran’s son on NG+ Yard: **Rufus**. Leader’s revealed name: **Severus**.
- Six named rivals are **canon**. **Fights 1–4 mercy streak** + **Drusus fight-5 mandatory kill / crowd betrayal** are locked. Later-act permadeath for the other five is deferred.
- Aurelius’s Act IV **anti-mercy humiliation** is a locked centerpiece beat (clinic spare — not a kill).
- All six rival **signature moves** are exclusive (Needle Riposte, Showboat Flourish, Veteran's Brace, Sand Kick, Pride's Fury, Measured Feint); no sprite/frame animation changes for them.
- Dialogue traits stay out of combat stats until a later pass.

---

### District street events (Acts I–V)

Nine grounded Roman street / district moments fire **between bouts** when the player returns to the hub (at most one per return, act-gated, `once` per cycle). Data: `STREET_EVENTS` in `story-data.js`. Engine: `tryStreetEvent` / `triggerStreetEvent` / `listStreetEvents` in `story.js`. Ledger lists lived-through street moments; overheard lines react after key callbacks. Dialogue personality traits are **not** wired into combat yet.

*Last updated: First-five rival arc (mercy streak fights 1–4 → Drusus fight-5 kill + Cold Stands); six signature moves; Aurelius Act IV anti-mercy; later-act rival permadeath deferred.*
