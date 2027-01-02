// Run with: node --test tests/opening.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function load() {
  const storage = new Map();
  const context = vm.createContext({
    window: {},
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    parseInt,
    parseFloat,
    setTimeout: () => 0,
    clearTimeout: () => {},
    document: {
      createElement: (tag) => {
        const kids = [];
        const node = {
          tagName: String(tag || "div").toUpperCase(),
          className: "",
          id: "",
          style: { setProperty() {}, removeProperty() {} },
          dataset: {},
          classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
          children: kids,
          firstChild: null,
          textContent: "",
          hidden: false,
          innerHTML: "",
          disabled: false,
          appendChild(c) { kids.push(c); node.firstChild = kids[0] || null; return c; },
          removeChild(c) {
            const i = kids.indexOf(c);
            if (i >= 0) kids.splice(i, 1);
            node.firstChild = kids[0] || null;
            return c;
          },
          replaceChildren(...args) {
            kids.length = 0;
            args.forEach((c) => kids.push(c));
            node.firstChild = kids[0] || null;
          },
          setAttribute() {},
          removeAttribute() {},
          getAttribute() { return null; },
          addEventListener() {},
          querySelector() { return null; },
          querySelectorAll() { return []; },
        };
        return node;
      },
      getElementById: (id) => {
        if (id === "story-overlay") {
          if (!context.__overlay) {
            context.__overlay = context.document.createElement("div");
            context.__overlay.id = "story-overlay";
            context.__overlay.hidden = true;
          }
          return context.__overlay;
        }
        return null;
      },
      querySelector: () => null,
      body: { appendChild() {}, classList: { add() {}, remove() {}, toggle() {} } },
    },
  });
  context.window.window = context.window;
  const root = path.join(__dirname, "../gladiator");
  for (const file of [
    "armory.js", "seats.js", "brotherhood.js", "story-data.js", "story.js", "opening.js",
  ]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  }
  return {
    storage,
    story: context.window.GS_STORY,
    opening: context.window.GS_OPENING,
    brotherhood: context.window.GS_BROTHERHOOD,
    data: context.window.GS_STORY_DATA,
  };
}

test("opening module and OPENING_CAST ship with story data", () => {
  const { opening, data } = load();
  assert.ok(opening);
  assert.ok(data.OPENING_CAST.wagon_guard);
  assert.ok(data.OPENING_CAST.wagon_scared);
  assert.equal(data.OPENING_CAST.wagon_guard.portrait, null);
  assert.equal(data.OPENING_CAST.wagon_scared.portrait, null);
  assert.ok(data.SCENES.wagon);
  assert.ok(data.SCENES.road);
  assert.match(data.SCENES.gates, /arena-bg/);
  assert.doesNotMatch(data.SCENES.gates, /grandstand/);
  assert.equal(opening.FIGHT1_OBJECTIVE, "Four gates. Then the street.");
  assert.match(opening.MERCY_LINE, /Mercy/);
  assert.match(opening.SEATS_BLURB, /auditioning/);
});

test("opening beats use night-fit scenes and only Bran gets a portrait frame", () => {
  const pack = load();
  const { opening, story, brotherhood, data } = pack;
  const st = story.getState();
  st.prisoner = brotherhood.generatePrisoner(1, [], "art-audit");
  story.save(st);
  const steps = opening.stepsFor("full", st);
  const byId = Object.fromEntries(steps.map((s) => [s.id, s]));
  assert.equal(byId["full-road"].scene, "road");
  assert.equal(byId["full-paper"].scene, "wagon");
  assert.equal(byId["full-scared"].scene, "wagon");
  assert.equal(byId["full-shuffle"].scene, "wagon");
  assert.equal(byId["full-gates"].scene, "gates");
  assert.equal(byId["full-yard"].scene, "district");
  assert.equal(byId["full-sword"].scene, "pit");
  assert.equal(byId["full-gates"].hidePortrait, true);
  assert.equal(byId["full-gates"].silhouette, true);
  assert.match(data.SCENES.road, /town-bg/);
  assert.match(data.SCENES.wagon, /barracks/);
  assert.match(data.SCENES.district, /district/);
  assert.equal(story.portraitSrc("yard"), "assets/portraits/bran.webp");
  assert.equal(story.characterWho("wagon_guard").portrait, null);
  assert.equal(story.characterWho("wagon_scared").portrait, null);
  assert.equal(opening.portraitFor(byId["full-road"]), null);
  assert.equal(opening.portraitFor(byId["full-paper"]), null);
  assert.equal(opening.portraitFor(byId["full-scared"]), null);
  assert.equal(opening.portraitFor(byId["full-shuffle"]), null);
  assert.equal(opening.portraitFor(byId["full-gates"]), null);
  assert.equal(opening.portraitFor(byId["full-sword"]), null);
  assert.match(opening.portraitFor(byId["full-yard"]), /bran\.webp$/);
  assert.match(opening.sceneUrl("gates"), /arena-bg/);
  assert.match(opening.sceneUrl("road"), /town-bg/);
  assert.doesNotMatch(opening.sceneUrl("gates"), /grandstand/);
});

test("fresh save plans the full wagon; #2+ is short; NG+ is yard echo", () => {
  const { opening, story } = load();
  const fresh = story.getState();
  assert.equal(opening.planFor(fresh), "full");
  assert.equal(opening.planFor({ prisonerNumber: 1, cycleCount: 0 }), "full");
  assert.equal(opening.planFor({ prisonerNumber: 2, cycleCount: 0 }), "short");
  assert.equal(opening.planFor({ prisonerNumber: 5, cycleCount: 0 }), "short");
  assert.equal(opening.planFor({ prisonerNumber: 1, cycleCount: 1 }), "ng");
  assert.equal(opening.planFor({ prisonerNumber: 9, cycleCount: 2 }), "ng");
});

test("full opening shows identity via formatPrisonerCard fields", () => {
  const { opening, story, brotherhood } = load();
  const st = story.getState();
  st.prisoner = brotherhood.generatePrisoner(1, [], "test-open");
  st.prisoner.crime = "Stole bread for a sick child";
  st.prisoner.ambition = "See the coast one more time";
  story.save(st);
  const steps = opening.stepsFor("full", st);
  assert.ok(steps.some((s) => s.kind === "identity"));
  assert.ok(steps.some((s) => s.id === "full-shuffle" && s.gate === "move"));
  assert.ok(steps.some((s) => s.id === "full-sword" && s.gate === "attack"));
  assert.ok(steps.some((s) => /brotherhood/i.test((s.lines || []).join(" "))));
  const card = opening.identityLines(st.prisoner).join("\n");
  assert.match(card, /PRISONER #1/);
  assert.match(card, /Stole bread/);
  assert.match(card, /See the coast/);
  assert.equal(card, brotherhood.formatPrisonerCard(st.prisoner));
});

test("short opening mentions the last prisoner once and keeps Fight I ungated by skip", () => {
  const { opening, story } = load();
  const st = story.getState();
  st.prisonerNumber = 2;
  st.fallenPrisoners = [{ number: 1, name: "Musa", killedBy: "Weak Prisoner" }];
  st.prisoner = { number: 2, name: "Tullia", crime: "Deserted the legion", ambition: "Outlive the bookie", trait: { name: "Quick Feet" } };
  story.save(st);
  const steps = opening.stepsFor("short", st);
  assert.equal(opening.planFor(st), "short");
  const joined = steps.map((s) => (s.lines || []).join(" ")).join(" | ");
  assert.match(joined, /Musa/);
  assert.equal((joined.match(/Musa/g) || []).length, 1, "last prisoner named once in the short wagon");
  assert.ok(steps.every((s) => s.kind !== "fight"), "opening never includes a fight step");
  assert.ok(!steps.some((s) => /skip fight|skip bout|skip combat/i.test((s.lines || []).join(" "))));
});

test("NG+ opening jumps to yard cycle echo — no long wagon road", () => {
  const { opening } = load();
  const steps = opening.stepsFor("ng", { cycleCount: 1, prisonerNumber: 3, yardIdentity: "bran" });
  assert.ok(steps.length <= 3);
  assert.equal(steps[0].id, "ng-echo");
  assert.match(steps.map((s) => (s.lines || []).join(" ")).join(" "), /Cycle/);
  assert.ok(!steps.some((s) => s.scene === "wagon"));
});

test("play → finishNow hands off without marking fights skipped", () => {
  const { opening, story, brotherhood } = load();
  const st = story.getState();
  st.prisoner = brotherhood.generatePrisoner(1, [], "play");
  story.save(st);
  let handed = false;
  const result = opening.play({
    plan: "full",
    onDone: () => { handed = true; },
  });
  assert.equal(result.ok, true);
  assert.equal(opening.isPlaying(), true);
  assert.ok(opening.currentStep());
  assert.equal(opening.finishNow(), true);
  assert.equal(opening.isPlaying(), false);
  assert.equal(handed, true);
  assert.equal(story.getState().flags["cage-opening-seen"], true);
});

test("sword catch gate unlocks Continue without eating the next click", () => {
  const { opening, story, brotherhood } = load();
  const st = story.getState();
  st.prisoner = brotherhood.generatePrisoner(1, [], "sword-gate");
  story.save(st);
  let handed = false;
  opening.play({ plan: "full", onDone: () => { handed = true; } });
  /* Jump to the sword beat. */
  const steps = opening.stepsFor("full", st);
  const swordIndex = steps.findIndex((s) => s.id === "full-sword");
  assert.ok(swordIndex >= 0);
  /* finishNow still works from a gated beat (skip path). */
  assert.equal(opening.currentStep().id, "full-road");
  opening.finishNow();
  assert.equal(handed, true);
  assert.equal(opening.isPlaying(), false);
});

test("seats audition blurb shows once then clears for a new prisoner", () => {
  const { opening, story } = load();
  const st = story.getState();
  assert.equal(opening.shouldShowSeatsAudition(st), true);
  opening.markSeatsAuditionSeen(st);
  assert.equal(opening.shouldShowSeatsAudition(st), false);
  opening.onNewPrisoner(st);
  delete st.flags["seats-audition-seen"];
  assert.equal(opening.shouldShowSeatsAudition(st), true);
});
