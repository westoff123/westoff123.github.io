# Rome Wants Blood — AI / Agent Dev Tools

High-signal guide for humans and AI agents testing `gladiator/` without touching real player saves.

## Activate

| URL | Effect |
| --- | --- |
| `/gladiator/?dev=1` | Sandbox ON · badge · `window.RWBDev` |
| `/gladiator/?devtools=1` | Same as `?dev=1` |
| `/gladiator/?dev=1&preset=varro_phase2` | Boot straight into that preset |
| `/gladiator/` (no query) | **Zero** dev UI, CSS, or sandbox redirects |

Toggle the drawer with `F9`, the backtick key or the **DEV SANDBOX** badge. Press Escape inside the drawer to close it and return focus to the badge. Tab then moves through the six quick actions and skips the closed drawer. During combat with the drawer closed, Space still dodges and Enter activates the focused button.

Files:

- `dev-sandbox.js` — always loaded, **inert** unless `?dev=1`; wraps `localStorage` before career/story load
- `dev-tools.js` / `dev-tools.css` — dynamically loaded only when active
- Core bridge: `window.__RWB_DEV_HOOKS__` (game.js, only when active)

## Sandbox isolation

Game keys remapped to `rwb_dev_sandbox_<key>`:

`gs-run-v2`, `gs-run-v1`, `gs-legend-v2`, `gs-legend-v1`, `gs-story-v1`, `rwb-riot-v1`, `gs-music`, `gs-mute`

**Verify real saves untouched:**

```js
await page.goto('…/gladiator/?dev=1');
const check = await page.evaluate(() => {
  const before = window.__RWB_DEV_STORAGE__.snapshotReal();
  window.RWBDev.resetSandbox();
  window.RWBDev.loadPreset('act1_fresh');
  return window.__RWB_DEV_STORAGE__.realUntouched(before);
});
// check.ok === true
```

- **Clone Real Save → Sandbox**: `RWBDev.cloneRealSaveToSandbox()` (read-only copy of real keys into sandbox)
- **Reset Sandbox** clears sandbox keys and checkpoints and switches off God Mode, Unlimited Stamina and Auto Win. Normal saves stay intact.
- **Quick Save / Quick Load** use the named checkpoint `quick`. Version 2 checkpoints made during an entrance, a fight or a combat pause include both fighters, their resources, the boss phase, the arena and the fight clock. They work after a page reload and through export/import. A save during the Varro reveal restarts that dialogue.
- Quick Load and Import validate the saved entries and encounter before applying them. Combat uses its own copy. If restoration fails, the previous sandbox entries are restored and the destination slot is left alone.
- Checkpoints outside combat and older version 1 files restore persistent progress in town, or the title if no career exists. Ordinary game saves keep their usual behavior. Combat overrides belong to the current sandbox session and are independent of the checkpoint.

## Weapon testing

Open **Combat**, select a weapon and a refit, then press **Equip**. All 21 entries are available, including rival rewards. In town this grants the item in the sandbox locker without advancing the day. In a prisoner bout it changes the current fighter only. A live swap cancels an active swing while keeping HP, stamina and the special cooldown. Riot Run, Exhibition and spectator wagers retain their own loadouts.

From the repository root with Playwright and Chromium available, run the following checks. Set `CHROMIUM_PATH` if you use a system browser.

```sh
node --test tests/*.cjs
node --test tests/armory.browser.js tests/gladiator.browser.js
```

The armory checks exercise basic attacks, specials and mid-swing checkpoints against Sabina, Decimus, the solo Executioner and both Varro phases. They use controlled spacing and a stepped game clock for repeatability. The career browser tests cover actual selections, the finale and New Game Plus.

## Playwright cheat sheet

```js
// Open sandbox + preset
await page.goto('http://127.0.0.1:PORT/gladiator/?dev=1&preset=varro_phase2');
await page.waitForFunction(() => window.RWBDev && window.__RWB_DEV_HOOKS__);

// Boss phase 2
await page.evaluate(() => window.RWBDev.loadPreset('varro_phase2'));

// 2nd-gen successor fight
await page.evaluate(() => window.RWBDev.spawnChampion('valeria'));

// NG+ masked ruler
await page.evaluate(() => window.RWBDev.loadPreset('ng_plus_ruler'));

// Simulate 10 deaths (Fallen Wall / Barracks / succession)
await page.evaluate(() => window.RWBDev.simulateDeaths(10));

// Integrity
const smoke = await page.evaluate(() => window.RWBDev.runSmokeCheck());
// smoke.ok === true

// Combat helpers
await page.evaluate(() => {
  window.RWBDev.setGodMode(true);
  window.RWBDev.setUnlimitedStamina(true);
  window.RWBDev.instantWin();
});

// Checkpoint round-trip
await page.evaluate(() => {
  window.RWBDev.saveCheckpoint('qa');
  window.RWBDev.loadCheckpoint('qa');
});
```

UI controls use stable `data-dev="<action>"` attributes (e.g. `data-dev="instant-win"`, `data-dev="preset:varro_phase2"`). Prefer `window.RWBDev` over clicking when automating.

---

## `window.RWBDev` API

### Combat

| Method | Notes |
| --- | --- |
| `listWeapons()` | All IDs, names and styles |
| `equipWeapon('trident', 'weighted')` | Equip any listed ID with `standard` (default), `light` or `weighted` |
| `setGodMode(bool)` | Ignore damage |
| `setUnlimitedStamina(bool)` | Stam clamped full each frame |
| `setAutoWin(bool)` | Auto-KO current foe (handles Varro reveal) |
| `instantWin()` / `instantDefeat()` | |
| `setStats({ hp, maxHp, enemyHp, gold, fame, legend, hype })` | |
| `triggerVerdict('blood'\|'mercy')` | Act IV fate panel |

### Jump & Spawn

| Method | Notes |
| --- | --- |
| `listPresets()` / `loadPreset(id)` | Built-in scenarios |
| `jumpTo({ worldAct, arenaAct, bout, phase })` | |
| `listChampions()` / `spawnChampion(id)` | See champion table |

### World & Cast

| Method | Notes |
| --- | --- |
| `setSeat(seatId, { occupant, status })` | `original` / `handcrafted` / `procedural` · `alive` / `spared` / `killed` |
| `setRelationship(id, { trust, personalBond, romance, griefCooldown })` | |
| `setPersonality({ defiant, pragmatic, kind, greedy })` | |
| `simulateDeaths(n)` | Real `noteDeath` → `beginNewPrisonerSeason` pipeline |
| `startNewGamePlus(options)` | Force cycle with prior outcomes |

### Scenes & Endings

| Method | Notes |
| --- | --- |
| `listScenes()` / `triggerScene(id)` | Beats, street events, Blood Games, Crown finale/epilogue |

### Checkpoints & State

| Method | Notes |
| --- | --- |
| `saveCheckpoint(name)` / `loadCheckpoint` / `deleteCheckpoint` / `listCheckpoints` | |
| `exportCheckpoint(name)` / `importCheckpoint(name, json)` | |
| `cloneRealSaveToSandbox()` / `resetSandbox()` | |
| `getState()` | `{ meta, campaign, prisoner }` |
| `patchState(domain, partial)` | `meta` \| `campaign` \| `prisoner` |
| `runSmokeCheck()` | `{ ok, errors, warnings, summary }` |

---

## Preset IDs

| ID | Boots into |
| --- | --- |
| `act1_fresh` | Enter the Pit against the Weak Prisoner. Practice moving, blocking and dodging safely until the first attack. |
| `cage_opening` | Cage-wagon cold open into Fight I (story scenes; fights never skipped) |
| `fight5_drusus` | Drusus mandatory kill |
| `act3_foreshadow` | Act III Leader salute / glove |
| `act4_blood_games` | Blood Games + Act IV rematches |
| `act4_rigged_dive` | Felix Rigged Dive ready |
| `act5_executioner_allies` | Executioner · spared Sabina/Titus/Quintus/Aurelius |
| `act5_executioner_solo` | Executioner · killed rivals / Decimus keepsake |
| `varro_phase1` | Varro Phase 1 |
| `varro_phase2` | Varro Phase 2 unleashed |
| `ng_plus_ruler` | NG+ Cycle 2 · masked ruler, Rufus yard, Cassius books |

## Champion IDs

| ID | Group |
| --- | --- |
| `sabina` `titus` `decimus` `quintus` `drusus` `aurelius` | Original rivals |
| `valeria` `musca` `marius` `euclid` `cassian` `lucius` | Handcrafted 2nd-gen |
| `act5-executioner` | Rigged Executioner |
| `act5-varro` | Varro Phase 1 |
| `varro-phase2` | Spawn + force Phase 2 |
| `ng-masked-ruler` | NG+ previous crown as masked ruler |
| `procedural` | Mint a fresh procedural on Needle |

## Seat IDs

| Seat | Original | Successor |
| --- | --- | --- |
| `needle` | sabina | valeria |
| `rat` | titus | musca |
| `ironwall` | decimus | marius |
| `architect` | quintus | euclid |
| `peacock` | drusus | cassian |
| `goldenson` | aurelius | lucius |

## Scene / system IDs

- Dialogue beats: every key in `GS_STORY_DATA.BEATS` (use `RWBDev.listScenes()`)
- Street: `event-act1-collector`, `event-act1-grain-riot`, `event-act2-magistrate`, `event-act2-bad-iron`, `event-act3-funeral-cart`, `event-act3-forged-slips`, `event-act4-tax-sweep`, `event-act4-veteran`, `event-act5-yard-kid`
- System: `blood-games-announce`, `crown-finale`, `crown-epilogue`, `act5-accession`

---

## Extending Dev Tools

### New preset

In `dev-tools.js`, add to `PRESETS`:

```js
my_preset: {
  id: "my_preset",
  label: "My Scenario",
  blurb: "One-line description.",
  apply: function () {
    resetCampaignBase({ name: "Dev", gold: 200 });
    setActFlags("IV", "IV");
    // Set up the story and save any run edits. For a fight, return
    // { fight: "act5-varro", phase: 2 } to activate it after setup.
    return { arenaAct: "IV" };
  },
},
```

Document the ID in this file’s preset table.

### New champion spawn

Append to `CHAMPION_CATALOG` and teach `spawnChampion` any special boot path.

### New scene shortcut

`triggerScene` already covers beats + streets. For a one-click system action, add a branch next to `blood-games-announce` / `crown-finale`.

### Core hooks

Prefer extending `window.__RWB_DEV_HOOKS__` in `game.js` (gated by `rwbDev`) rather than scattering `if (dev)` through combat. Keep `RWBDev` as the public surface; UI buttons stay thin wrappers with `data-dev`.

---

## Automated tests

```bash
node --test tests/*.cjs
```

`tests/dev-tools.test.cjs` covers sandbox isolation, clone, every preset’s smoke check, checkpoints, deaths, NG+, and seat/relationship mutations.

For a browser pass, run `node --test tests/gladiator.browser.js` from the repository root with Playwright and Chromium installed. Set `CHROMIUM_PATH` if using a system Chromium. The test loads repository files into a disposable browser context, seeds a normal save, and verifies that it survives sandbox reloads and resets unchanged. It covers all ten scenarios, mid-fight checkpoints, the direct Phase 2 URL, Hall navigation, rival outcomes and payouts, both Rigged Dive outcomes, the Crown through New Game Plus, and career isolation during Riot Run and Exhibition.
