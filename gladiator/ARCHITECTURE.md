# Rome Wants Blood — State Architecture (VERSION 13)

Technical map for the Brotherhood / Six Seats expansion.  
**Implemented** features are live in code. **Future** notes are not.

---

## State domains

Three domains. Death never erases campaign or permanent meta by accident.

### A. Permanent meta (account / Legend)

| Store | Key | Contents |
| --- | --- | --- |
| `career.js` Legend | `gs-legend-v2` | Legend points, Hall, unlocks (`blade`/`breath`/`scar`), endless best |
| Story clues / techniques | `gs-story-v1` subset | Lifetime clues, Brotherhood armory blueprints/techniques that survive NG+ |

Survives: prisoner death **and** NG+ (with documented exceptions).

### B. Campaign / world progression

Persists across prisoner deaths. Resets (or archives) on NG+.

- `worldAct` / `worldFlags` — district narrative act
- `brotherhood` — tier, chest, journal, armory, barracks level, Blood Games flags
- `brotherhoodTrust` — permanent NPC trust (quest access, services)
- `seats` / `champions` / `rivalOutcomes` — Six Seats occupancy + permanent kill/spare
- `bloodGames` — announced once per campaign
- `rivalPerks` — permanent alliances / armory payoffs
- `hasSeenVarroReveal` — Varro identity known to the Brotherhood
- `crowdColdBouts` / `coldStandsTotal` — remaining Cold Stands (not reapplied on death)
- `fallenPrisoners` — Yard Wall / Fallen Wall
- Town mission `returned[]`, donated totals, Felix fate, NG+ identities

### C. Individual prisoner progression

Resets on death via `beginNewPrisonerSeason`.

- `prisoner` identity (id, number, name, age, origin, occupation, crime, ambition, trait)
- `personalBonds` / romance with current prisoner
- `prisonerWins`, arena climb flags (`act3`/`act4`/`act5`)
- Per-run gear (`gs-run-v2`), temporary buffs, run dialogue flags
- Favors of Rome (`gs-run-v2`) stay with the gladiator through Mercy and title defenses. A new prisoner or NG+ starts empty.
- `rivals[id].beaten/spared/romance` for the current climb (outcomes still drive permanence)

### Career transitions

On a win, `recordBout` saves the payout, the story result and the next Favor draw at knockout, or after the player decides a rival’s fate. Continue advances the scene. Reloading during the reveal must preserve the same result and pay only once. Tips and coin pickups go into the purse immediately and appear in the final breakdown.

Death in the Endless Arena ends the current career, including on wave one. Choosing to retire a prisoner resets their climb and personal relationships without recording a death or awarding Legend. Both paths preserve the district and its current Seat holders.

### The Living Crowd

`crowd.js` reads the active arena, the current fighter’s wins, Fans, equipped Glory name, reputation, weapon and relevant public history. The five earned Glory names still use their original requirements. A new prisoner starts anonymous. Riot Run and Exhibition use no career history.

At death, the Yard Wall keeps a short `tribute` from the fighter’s own Seat decisions or Legend record. The Brotherhood journal records it too. Older entries can still draw from attributed decisions and matching Hall records. The crowd never infers a prisoner’s decisions from campaign totals.

`stands` belongs to the current bout. Events compete for one caption and sound per simulation step, then share a cooldown. The audience uses simulation time and consumes no combat randomness. Inactivity can draw boos without extra Hype loss or enemy speed changes. Contextual challenges use the existing timed dare and its single reward. The vote reads `verdict.bloodPercent` after scripted outcomes, with a separate display for player choices.

Live sandbox checkpoints keep crowd reactions, cooldowns and dares. An older checkpoint gets a quiet start. The Pause menu stores crowd volume and reduced motion in `gs-crowd-options` outside the campaign. Sandbox preferences use the sandbox prefix. SFX mute silences the crowd independently of music.

### Favors of Rome

`favors.js` defines six patrons, 36 powers and six automatic pairs. `run.favors` holds chosen IDs. `run.favorOffer` holds up to three unclaimed IDs. Both default to empty arrays for older careers. The first draw comes with freedom, then each career victory up to and including the Executioner. The last duel goes directly to the crown decisions. `pendingVarro` keeps the handoff intact if the player reloads during the Executioner reward.

The game saves each career draw alongside the victory payout. A draw excludes owned powers and offers different patrons while possible. Per-power weights for Common, Rare, Epic and Legendary are 10/6/3/1 for the first five draws and 7/6/4/2 afterward. The last two draws can offer fewer than three cards. Collecting all 36 ends the draws.

`favors-ui.js` shows the draw and collection. `game.js` builds `player.favor` at the start of career and Riot Run bouts. Charges and timers ride with the fighter and enemy in live sandbox checkpoints. Burn, shockwave and knife damage use the same knockout and phase transitions as weapon damage without triggering another weapon hit.

### Riot Run

A completed dare counts once per attempt, including losses and Mercy rematches. `Riot.settle` records attempts. `Riot.award` adds points only on a win, including 250 bonus points if the dare was completed in that winning bout.

- `riot.js` uses the same weapon profiles and favors as a career. Every attempt starts with a disposable fighter, independent of story progress, Legend and the Smith. Exhibition retains its four original weapons.
- The daily UTC seed picks five bouts and shuffles the twelve original perks before drawing twelve distinct favors. Each intermission offers three favors and three perks. Choose one. A win pays 40 temporary denarii. Gate Money and Side Bet add denarii and matching bonus points. Daily records use `rwb-riot-v1`.
- `#riot-test` opens Test a build. Choose any starting bout, weapon, refit and combination of favors. Tests skip the draft and record writes. Continuing carries remaining HP plus recovery and the earned purse. Repeating or editing restarts the selected bout at full health with its opening purse. The results compare the previous test against the same opponent. Only sandbox checkpoints serialize the fight.

---

## World act vs arena act

| API | Meaning |
| --- | --- |
| `GS_STORY.arenaAct()` / `actNumber()` | Current prisoner's climb. Fight card, rival offers, Blood Games fate UI. Always reopens at Act I after death. |
| `GS_STORY.worldAct()` | District narrative. Town temperature, Blood Games acknowledgment, environmental continuity. |

Do **not** blindly replace every `act` check with one variable. Audit: combat → arena; town/street/world events → world (or both).

---

## Six Seats

Module: `seats.js` → `window.GS_SEATS`

| Seat ID | Title | Original | Handcrafted successor |
| --- | --- | --- | --- |
| `needle` | The Needle | Sabina | Valeria |
| `rat` | The Rat | Titus | Musca |
| `ironwall` | The Iron Wall | Decimus | Marius |
| `architect` | The Architect | Quintus | Euclid |
| `peacock` | The Peacock | Drusus | Cassian |
| `goldenson` | The Golden Son | Aurelius | Lucius |

- Ladder booking uses `seatOccupantId(originalId)` / `fightCardForSeat`.
- Dead or retired champions never occupy a seat.
- After handcrafted successors die/retire → procedural champions (`generateProceduralChampion`), stable across reload until replaced.
- Unique rewards are idempotent (`rewardGranted` on outcomes).

---

## Death transition

`beginNewPrisonerSeason` (VERSION 13+):

1. Archive prisoner on Fallen Wall.
2. Preserve campaign outcomes, seats, perks, Blood Games, Cold Stands remaining, world act, trust.
3. Reset arena climb (Act I / Bout 1), personal bonds, romance, arena flags.
4. Generate new prisoner identity.
5. Validate seats.

CTA: **Take Up the Legend**.

---

## Blood Games

- Unlocked once per campaign when world/arena reaches Act IV (`announceBloodGames`).
- Permanent Spare/Kill only when `bloodGamesActive()` **and** `arenaAct() === "IV"` vs unresolved originals (or successor fate in IV/V).
- Early protected bouts: clinic recovery — champions live; prisoners die.

---

## Barracks

Press **B** in town or use the Barracks tab. The numbered stations show the Fallen Wall, Armory, Training Yard, Conspiracy Board, Chest and Journal. Escape returns to the hall or the street.

District milestones raise the minimum hall level. The chest can buy the next upgrade early for 20, 40 or 60 denarii. A contribution transfers 10 denarii from the current prisoner to the campaign. The active drill lives in `brotherhood.drill`. Footwork adds 4 stamina per hall level. Call and response adds 5 opening Hype per level. Heavy bag adds 1 damage and needs level II. Choose one in the Yard.

`district.js` supplies town reactions, the Barracks UI and career bonuses. It reads the current occupants from the Seats registry. The Conspiracy Board and Ledger retain the lineage after succession. The arena resolves a booked fighter by ID, even during the verdict that replaces them.

## Wagers and reputation

In a spectator fight, the Bookie deducts the wager and any trick cost before the bell. Only the ticket can pay the spectator. Crowd gifts, Frenzy and combat statistics belong to the fighters. Resolve wager from Pause uses the same settlement as Skip.

`betting.js` quotes an opponent selected from the current card. A career ticket stores its terms in `run.felixPlay`. Cancellation refunds the price that was paid. An edge is consumed at the bell. A winning wager pays into the saved winner at knockout. Diving protects only the player. A standard dive has a three-bout cooldown. A Rigged Dive records either a signed reprieve or a refusal, both of which lead to the bookie’s betrayal.

| Leading reputation | Effect |
| --- | --- |
| Defiant | Perfect blocks add 5 extra base Hype |
| Pragmatic | Gain 6 stamina and pay 3d less per edge |
| Kind | Restore up to 6 HP and start with 6 extra Hype |
| Greedy | Add 0.15× to a win ticket and 8d to a dive |

Two points and a unique lead activate a trait. A tie suspends the bonus. The Ledger and Training Yard show which trait is active.

## Relationships

| Layer | Field | Resets on death? |
| --- | --- | --- |
| Brotherhood Trust | `brotherhoodTrust[id]` | No |
| Personal Bond | `personalBonds[id]` + `characters[id].bond` | Yes (soft-start from high trust) |
| Romance | `romancePartnerId` / `romancePrisonerId` | Yes; grief cooldown for Sabina |

---

## NG+ (`startNewCycle`)

1. Archive campaign (outcomes, seats, Fallen Wall, winner) into `campaignArchive`.
2. Reset Six to originals; clear Blood Games / world act / rival outcomes.
3. Keep Legend Hall, Varro lore clues, Felix/Bran NG+ identities, partial armory/techniques.
4. Start with a new prisoner. The displayed cycle is `cycleCount + 1`.
5. The masked fighter is the latest archived champion. Varro appears in the first cycle and in saves without a recorded winner. Both versions fight through the same two phases.

---

## Save migration

- Loading a career from the title leaves the saved run untouched. If a newer entry is unreadable, the game checks the older key. Legend migration removes the old entry only after a successful write.
- VERSION **13**.
- V12 → V13: `legacyBackup` stored once; active-climb fate migrates into `rivalOutcomes`; Yard Wall history does **not** invent permanent deaths.
- Migrations are repeat-safe; seats validated on every load.

---

## Where to extend

| Content | Where |
| --- | --- |
| New seat successor | `seats.js` HANDCRAFTED + `career.js` KINDS/FIGHTS/pick |
| Prisoner identity pool | `brotherhood.js` |
| Town continuity lines | `story-data.js` BEATS and `district.js` town reactions |
| Fight booking | `career.js` `storyRivalOffers` |
| Fate rewards | `story.js` `grantPermanentRewards` / `applyAct4Fate` |

---

## Developer Tools Sandbox

Open `gladiator/index.html?dev=1` (or `?devtools=1`) to use the isolated `rwb_dev_sandbox_*` storage namespace. See [the sandbox guide](./AI_DEV_TOOLS.md) for the `window.RWBDev` API, presets and checkpoint behavior.

## Verification

Run `node --test tests/*.cjs` from the repository root. The district suite covers upgrades, save continuity, the six generated opponents, combat patterns, town responses, tickets, the Fix and the next cycle. Dev Tools coverage lives in `tests/dev-tools.test.cjs`.

With Playwright and Chromium installed, run `node --test --test-concurrency=1 tests/*.browser.js` from the repository root. Set `CHROMIUM_PATH` when using a system browser. The tests use disposable profiles, serve game files locally and intercept the feedback submission.

For manual verification, open all six stations with the keyboard and mouse. Check **Ledger → Six Seats** and the Blood Games notice. Follow a successor fight through **Take Up the Legend**, reload, and check the Fallen Wall. Test both outcomes of the Rigged Dive. Check **Ledger → Face the Crown**, the glove reveal, accession and the epilogue. On a touch-only device the desktop notice must fit in both orientations.
