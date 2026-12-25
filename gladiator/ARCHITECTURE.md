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
- `rivals[id].beaten/spared/romance` for the current climb (outcomes still drive permanence)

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
4. New prisoner; `cycleCount++`.

---

## Save migration

- VERSION **13**.
- V12 → V13: `legacyBackup` stored once; active-climb fate migrates into `rivalOutcomes`; Yard Wall history does **not** invent permanent deaths.
- Migrations are repeat-safe; seats validated on every load.

---

## Where to extend

| Content | Where |
| --- | --- |
| New seat successor | `seats.js` HANDCRAFTED + `career.js` KINDS/FIGHTS/pick |
| Prisoner identity pool | `brotherhood.js` |
| Town continuity lines | `story-data.js` BEATS with world/outcome flags |
| Fight booking | `career.js` `storyRivalOffers` |
| Fate rewards | `story.js` `grantPermanentRewards` / `applyAct4Fate` |

---

## Tests

`node --test tests/brotherhood.test.cjs` — scenarios 1–13 + stress + migration.  
`node --test tests/career.test.cjs` — existing career regression.
