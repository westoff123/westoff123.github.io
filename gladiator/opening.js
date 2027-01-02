/* Rome Wants Blood — cage-wagon cold open (Act I entry).
   Story scenes only. Fights are never skipped. */
(function () {
  "use strict";

  const ROOT_ID = "story-overlay";

  function story() { return window.GS_STORY; }
  function data() { return window.GS_STORY_DATA; }
  function brotherhood() { return window.GS_BROTHERHOOD; }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function state() {
    return story() && story().getState ? story().getState() : null;
  }

  function prisoner() {
    const st = state();
    if (!st) return null;
    if (st.prisoner && st.prisoner.name) return st.prisoner;
    const B = brotherhood();
    if (B && B.generatePrisoner) {
      const p = B.generatePrisoner(
        Math.max(1, st.prisonerNumber | 0),
        (st.fallenPrisoners || []).map((f) => f.name),
        "opening"
      );
      st.prisoner = p;
      if (!st.fighterName) st.fighterName = p.name;
      if (story().save) story().save(st);
      return p;
    }
    return null;
  }

  function lastFallen() {
    if (story() && story().lastFallenPrisoner) return story().lastFallenPrisoner();
    const st = state();
    const list = (st && (st.fallenPrisoners || st.fallenRunners)) || [];
    return list.length ? list[list.length - 1] : null;
  }

  /** full = first prisoner, short = #2+, ng = New Cycle. */
  function planFor(st) {
    st = st || state() || {};
    if ((st.cycleCount | 0) > 0) return "ng";
    if ((st.prisonerNumber | 0) > 1) return "short";
    return "full";
  }

  function fill(str, p, st) {
    p = p || prisoner() || {};
    st = st || state() || {};
    const prev = lastFallen() || {};
    return String(str || "")
      .replace(/\{name\}/g, p.name || st.fighterName || "Prisoner")
      .replace(/\{number\}/g, String(Math.max(1, p.number | st.prisonerNumber | 1)))
      .replace(/\{crime\}/g, p.crime || "Nothing proven — Rome needed bodies")
      .replace(/\{ambition\}/g, p.ambition || "Die somewhere that isn't sand")
      .replace(/\{origin\}/g, p.origin || "?")
      .replace(/\{occupation\}/g, p.occupation || "?")
      .replace(/\{trait\}/g, (p.trait && p.trait.name) || "Unremarkable")
      .replace(/\{prevName\}/g, prev.name || "the last one")
      .replace(/\{prevNumber\}/g, String((prev.number | 0) || Math.max(1, (st.prisonerNumber | 0) - 1)))
      .replace(/\{cycle\}/g, String(Math.max(1, (st.cycleCount | 0) + 1)))
      .replace(/\{yardName\}/g, (story() && story().characterWho
        ? (story().characterWho("yard") || {}).name
        : null) || "Bran");
  }

  function identityLines(p) {
    p = p || prisoner();
    if (!p) return ["PRISONER — Unknown"];
    const B = brotherhood();
    if (B && B.formatPrisonerCard) {
      return B.formatPrisonerCard(p).split("\n").filter(Boolean);
    }
    return [
      "PRISONER #" + (p.number | 0) + " — " + (p.name || "Unknown").toUpperCase(),
      "Crime: " + (p.crime || "?"),
      "Ambition: " + (p.ambition || "?"),
    ];
  }

  /** Pure step lists — used by tests and the player. */
  function stepsFor(plan, st) {
    st = st || state() || {};
    const p = prisoner() || { number: 1, name: "Prisoner", crime: "?", ambition: "?" };
    const yard = fill("{yardName}", p, st);

    if (plan === "ng") {
      return [
        {
          id: "ng-echo",
          kind: "talk",
          scene: "district",
          accent: "torch",
          speaker: "yard",
          speakerName: yard,
          speakerRole: "Yard Guard",
          kicker: "New Cycle · Yard",
          lines: [
            fill("Cycle {cycle}. Same sundial. Same mop.", p, st),
            "He taps the dirt once. “Chair still wants meat. Try not to be early overtime.”",
          ],
          hint: "Space · continue · Esc skip scenes",
        },
        {
          id: "ng-sword",
          kind: "catch",
          scene: "pit",
          accent: "wine",
          speakerName: "The Sand",
          speakerRole: "Pit Floor",
          kicker: "Freedom ladder",
          lines: [
            "Iron hits the sand at your feet.",
            "Aim with the mouse. Left-click when you mean it.",
          ],
          gate: "attack",
          gateLabel: "Aim and left-click to catch the sword",
        },
      ];
    }

    if (plan === "short") {
      return [
        {
          id: "short-road",
          kind: "talk",
          scene: "road",
          accent: "torch",
          speaker: "wagon_guard",
          speakerName: "Road Guard",
          speakerRole: "Cage Detail",
          kicker: "Night road · Shorter wagon",
          lines: [
            fill("Left wrist. Brand’s already paid for — Prisoner #{number}.", p, st),
            fill("Ledger says {name}. Crime: {crime}.", p, st),
            "Same wagon. Different wrists. The wood still smells like iron.",
          ],
        },
        {
          id: "short-identity",
          kind: "identity",
          scene: "wagon",
          accent: "gilt",
          speakerName: "Cage Ledger",
          speakerRole: "Paperwork",
          kicker: "New chain",
          lines: [
            fill("Ambition on the slate: {ambition}.", p, st),
            "The guard doesn’t read that part out loud.",
          ],
        },
        {
          id: "short-scared",
          kind: "talk",
          scene: "wagon",
          accent: "wine",
          speaker: "wagon_scared",
          speakerName: "Cage Mate",
          speakerRole: "Other Prisoner",
          kicker: "Chains",
          lines: [
            fill("He taps a fresh cut under the slats. “{prevName}.” Just the name. Once.", p, st),
            "Other scratches sit beside it — a quiet tally nobody claims out loud.",
            "“Don’t look up when the stands go quiet. That’s worse.”",
          ],
        },
        {
          id: "short-yard",
          kind: "talk",
          scene: "district",
          accent: "torch",
          speaker: "yard",
          speakerName: yard,
          speakerRole: "Yard Guard",
          kicker: "Yard dump",
          lines: [
            "“Another prisoner. Great. Helmet’s still warm on the table.”",
            "He yawns. “Shield a hair higher. That’s free. Don’t make it weird.”",
          ],
        },
        {
          id: "short-sword",
          kind: "catch",
          scene: "pit",
          accent: "wine",
          speakerName: "The Sand",
          speakerRole: "Pit Floor",
          kicker: "Gate still closed",
          lines: [
            "They throw you a sword. The gate hasn’t opened yet.",
            "Aim with the mouse. Left-click to take it.",
          ],
          gate: "attack",
          gateLabel: "Aim and left-click to catch the sword",
        },
      ];
    }

    /* full — first prisoner */
    return [
      {
        id: "full-road",
        kind: "talk",
        scene: "road",
        accent: "torch",
        speaker: "wagon_guard",
        speakerName: "Road Guard",
        speakerRole: "Cage Detail",
        kicker: "Night road · Into Rome",
        lines: [
          "Wheels. Torch smoke. A city that smells like wet stone and ticket money.",
          "The guard doesn’t look at faces. He looks at wrists.",
          "“Left wrist out. Brand’s already paid for.”",
        ],
      },
      {
        id: "full-paper",
        kind: "identity",
        scene: "wagon",
        accent: "gilt",
        speaker: "wagon_guard",
        speakerName: "Road Guard",
        speakerRole: "Cage Detail",
        kicker: "Paperwork",
        lines: [
          fill("He scratches the slate. “{name}. Prisoner #{number}.”", p, st),
          fill("“Crime: {crime}.” He says it like a price, not a story.", p, st),
          fill("Under ambition he mutters, not writing: “{ambition}.” Then shrugs. “Sand doesn’t care.”", p, st),
        ],
      },
      {
        id: "full-scared",
        kind: "talk",
        scene: "wagon",
        accent: "wine",
        speaker: "wagon_scared",
        speakerName: "Cage Mate",
        speakerRole: "Other Prisoner",
        kicker: "Chains",
        lines: [
          "A scared kid across the boards won’t stop picking at the wood.",
          "Names are scratched under the slats — not prayers. A tally. Someone called it a brotherhood once, then stopped talking.",
          "“Don’t look up when the stands go quiet. That’s worse.”",
        ],
      },
      {
        id: "full-shuffle",
        kind: "shuffle",
        scene: "wagon",
        accent: "torch",
        speakerName: "The Cage",
        speakerRole: "Iron & Boards",
        kicker: "Learn the rattle",
        lines: [
          "Chains give you a little slack if you take it.",
          "Shift your weight. Feel how far the pit will let you move.",
        ],
        gate: "move",
        gateLabel: "WASD · shuffle in the wagon",
      },
      {
        id: "full-gates",
        kind: "talk",
        scene: "gates",
        accent: "gilded",
        speaker: "leader",
        speakerName: "The High Box",
        speakerRole: "Unnamed silhouette",
        kicker: "City gates",
        lines: [
          "Rome opens like a mouth.",
          "High above the arch, a dark shape in a gilded rail. No clap. No name. Just watching the cargo roll in.",
          "The guard spits. “Eyes forward. The Chair doesn’t wave.”",
        ],
        /* No fitting High Box bust — hide the frame entirely (no empty black box). */
        silhouette: true,
        hidePortrait: true,
      },
      {
        id: "full-yard",
        kind: "talk",
        scene: "district",
        accent: "torch",
        speaker: "yard",
        speakerName: yard,
        speakerRole: "Yard Guard",
        kicker: "Yard dump",
        lines: [
          "He leans on his spear like it’s furniture. Yawns without covering it.",
          "“Another prisoner. Great. Six seconds of cardio, then I mop.”",
          "“Shield a hair higher. That’s it. I’m not writing a manual on my break.”",
        ],
      },
      {
        id: "full-sword",
        kind: "catch",
        scene: "pit",
        accent: "wine",
        speakerName: "The Sand",
        speakerRole: "Pit Floor",
        kicker: "Gate still closed",
        lines: [
          "They throw you a sword. The gate hasn’t opened yet.",
          "Aim with the mouse. Left-click when you mean it.",
          "Four gates. Then the street. Prisoners don’t get Mercy — Blood is sealed.",
        ],
        gate: "attack",
        gateLabel: "Aim and left-click to catch the sword",
      },
    ];
  }

  let session = {
    active: false,
    plan: "full",
    steps: [],
    index: 0,
    gateDone: false,
    moved: 0,
    onDone: null,
    keyHandler: null,
    clickHandler: null,
    mouseHandler: null,
  };

  function overlay() {
    return document.getElementById(ROOT_ID);
  }

  function clearHandlers() {
    if (session.keyHandler) {
      window.removeEventListener("keydown", session.keyHandler, true);
      session.keyHandler = null;
    }
    if (session.clickHandler) {
      window.removeEventListener("mousedown", session.clickHandler, true);
      session.clickHandler = null;
    }
    if (session.mouseHandler) {
      window.removeEventListener("mousemove", session.mouseHandler, true);
      session.mouseHandler = null;
    }
  }

  function stop() {
    clearHandlers();
    const root = overlay();
    if (root) {
      root.hidden = true;
      if (root.removeAttribute) root.removeAttribute("data-open");
      if (root.classList && root.classList.remove) root.classList.remove("has-scene", "opening-on");
      else if (typeof root.className === "string") {
        root.className = root.className.replace(/\bhas-scene\b/g, "").replace(/\bopening-on\b/g, "").trim();
      }
      if (root.removeAttribute) {
        root.removeAttribute("data-scene");
        root.removeAttribute("data-accent");
      }
      if (root.replaceChildren) root.replaceChildren();
    }
    session.active = false;
    session.steps = [];
    session.index = 0;
    session.gateDone = false;
    session.moved = 0;
  }

  function sceneUrl(key) {
    const scenes = (data() && data().SCENES) || {};
    if (key === "wagon") return scenes.wagon || scenes.barracks || scenes.pit || "assets/barracks.webp";
    if (key === "road") return scenes.road || scenes.district || "assets/town-bg.webp";
    if (key === "gates") return scenes.gates || scenes.pit || "assets/arena-bg.webp";
    return scenes[key] || scenes.district || "assets/district.webp";
  }

  /** Only Bran/Yard has a fitting opening bust. Never show a wrong face or empty frame. */
  function portraitFor(step) {
    if (!step || step.hidePortrait || step.silhouette) return null;
    if (step.speaker !== "yard") return null;
    if (story() && story().portraitSrc) {
      try {
        const src = story().portraitSrc("yard");
        if (src) return src;
      } catch (err) { /* fall through */ }
    }
    return "assets/portraits/bran.webp";
  }

  function paint() {
    const root = overlay();
    if (!root || !session.active) return;
    const step = session.steps[session.index];
    if (!step) return finish();

    root.hidden = false;
    if (root.setAttribute) {
      root.setAttribute("data-open", "opening");
      root.setAttribute("data-scene", step.scene || "wagon");
      root.setAttribute("data-accent", step.accent || "torch");
    }
    if (root.classList && root.classList.add) root.classList.add("has-scene", "opening-on");
    if (root.dataset) {
      root.dataset.scene = step.scene || "wagon";
      root.dataset.accent = step.accent || "torch";
    }
    if (root.style && root.style.setProperty) {
      root.style.setProperty("--story-scene", 'url("' + sceneUrl(step.scene || "wagon") + '")');
    }
    if (root.replaceChildren) root.replaceChildren();

    const scene = el("div", "story-scene");
    scene.setAttribute("aria-hidden", "true");
    if (step.scene === "wagon") scene.classList.add("opening-wagon");
    if (step.scene === "road") scene.classList.add("opening-road");
    if (step.scene === "gates") scene.classList.add("opening-gates");
    root.appendChild(scene);

    const stage = el("div", "story-stage opening-stage" + (step.silhouette ? " is-silhouette" : ""));
    const src = portraitFor(step);
    if (src) {
      const bust = el("figure", "story-portrait dialogue-bust accent-" + (step.accent || "torch"));
      const img = document.createElement("img");
      img.src = src;
      img.alt = step.speakerName || "";
      img.width = 512;
      img.height = 512;
      img.draggable = false;
      bust.appendChild(img);
      bust.appendChild(el("span", "portrait-rim"));
      stage.appendChild(bust);
    }

    const card = el("div", "story-card accent-" + (step.accent || "torch") + " opening-card");
    card.appendChild(el("p", "story-kicker", step.kicker || "Opening"));
    const plate = el("div", "story-nameplate");
    plate.appendChild(el("h2", "story-name", step.speakerName || "Rome"));
    const role = el("p", "story-role");
    role.appendChild(el("span", "role-pill", step.speakerRole || "Cold open"));
    plate.appendChild(role);
    card.appendChild(plate);

    const lines = el("div", "story-lines");
    (step.lines || []).forEach((line, i) => {
      const p = el("p", i === (step.lines.length - 1) ? "story-line is-now" : "story-line", fill(line));
      lines.appendChild(p);
    });
    card.appendChild(lines);

    if (step.kind === "identity") {
      const sheet = el("pre", "opening-identity");
      sheet.textContent = identityLines().join("\n");
      card.appendChild(sheet);
    }

    if (step.gate) {
      const gate = el("p", "opening-gate" + (session.gateDone ? " is-done" : ""));
      gate.textContent = session.gateDone
        ? "Good. Continue when ready."
        : (step.gateLabel || "Complete the beat");
      card.appendChild(gate);
    }

    const actions = el("div", "story-actions");
    const next = el("button", "story-btn primary", session.index >= session.steps.length - 1
      ? "Open the gate"
      : "Continue");
    next.type = "button";
    next.dataset.opening = "next";
    if (step.gate && !session.gateDone) next.disabled = true;
    actions.appendChild(next);
    card.appendChild(actions);

    const foot = el("div", "story-foot");
    foot.appendChild(el("p", "story-hint",
      step.gate && !session.gateDone
        ? (step.gateLabel || "Complete the beat")
        : "Space · continue · Esc skip scenes (not the fight)"));
    const skip = el("button", "story-skip", "Skip scenes");
    skip.type = "button";
    skip.dataset.opening = "skip";
    foot.appendChild(skip);
    card.appendChild(foot);

    stage.appendChild(card);
    root.appendChild(stage);
  }

  function advance() {
    const step = session.steps[session.index];
    if (step && step.gate && !session.gateDone) return;
    session.index += 1;
    session.gateDone = false;
    session.moved = 0;
    if (session.index >= session.steps.length) finish();
    else {
      bindGates();
      paint();
    }
  }

  function finish() {
    const done = session.onDone;
    stop();
    const st = state();
    if (st) {
      st.flags = st.flags || {};
      st.flags["cage-opening-seen"] = true;
      st.flags["cage-opening-" + (st.prisonerNumber | 1)] = true;
      if (story().save) story().save(st);
    }
    if (typeof done === "function") done();
  }

  /** Finish story scenes only — always hands off to Fight I. Never skips combat. */
  function finishNow() {
    if (!session.active) return false;
    finish();
    return true;
  }

  function bindGates() {
    clearHandlers();
    const step = session.steps[session.index];
    if (!step || !step.gate) return;

    session.keyHandler = (e) => {
      if (!session.active) return;
      if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        if (step.gate === "move") {
          session.moved += 1;
          if (session.moved >= 3) {
            session.gateDone = true;
            paint();
          }
        }
      }
      if (e.code === "Space" || e.code === "Enter") {
        if (!(step.gate && !session.gateDone)) {
          e.preventDefault();
          advance();
        }
      }
      if (e.code === "Escape") {
        e.preventDefault();
        finishNow();
      }
    };
    window.addEventListener("keydown", session.keyHandler, true);

    if (step.gate === "attack") {
      let aimed = false;
      session.mouseHandler = () => { aimed = true; };
      session.clickHandler = (e) => {
        if (!session.active || e.button !== 0) return;
        /* Once caught, leave UI clicks alone — re-paint would eat Continue. */
        if (session.gateDone) return;
        if (!aimed) aimed = true;
        session.gateDone = true;
        /* Drop capture listeners before paint so the Continue click can land. */
        if (session.mouseHandler) {
          window.removeEventListener("mousemove", session.mouseHandler, true);
          session.mouseHandler = null;
        }
        if (session.clickHandler) {
          window.removeEventListener("mousedown", session.clickHandler, true);
          session.clickHandler = null;
        }
        paint();
      };
      window.addEventListener("mousemove", session.mouseHandler, true);
      window.addEventListener("mousedown", session.clickHandler, true);
    }
  }

  function onOverlayClick(e) {
    if (!session.active) return;
    const t = e.target && e.target.closest && e.target.closest("[data-opening]");
    if (!t) return;
    const act = t.dataset.opening;
    if (act === "next") advance();
    if (act === "skip") finishNow();
  }

  function play(opts) {
    opts = opts || {};
    stop();
    const st = state();
    if (!st) {
      if (typeof opts.onDone === "function") opts.onDone();
      return { ok: false, reason: "no-state" };
    }
    ensureCast();
    prisoner();
    const plan = opts.plan || planFor(st);
    session.active = true;
    session.plan = plan;
    session.steps = stepsFor(plan, st);
    session.index = 0;
    session.gateDone = false;
    session.moved = 0;
    session.onDone = opts.onDone || null;

    const root = overlay();
    if (root && !root._openingBound) {
      root.addEventListener("click", onOverlayClick);
      root._openingBound = true;
    }
    bindGates();
    paint();
    return { ok: true, plan: plan, steps: session.steps.length };
  }

  function ensureCast() {
    /* characterWho fallbacks live in story.js OPENING_CAST via data. */
  }

  function isPlaying() {
    return !!session.active;
  }

  function currentStep() {
    if (!session.active) return null;
    return session.steps[session.index] || null;
  }

  function shouldShowSeatsAudition(st) {
    st = st || state();
    if (!st) return false;
    if (st.flags && st.flags["seats-audition-seen"]) return false;
    /* Only after freedom — career tagged / run exists is the caller's job. */
    return true;
  }

  function markSeatsAuditionSeen(st) {
    st = st || state();
    if (!st) return false;
    st.flags = st.flags || {};
    st.flags["seats-audition-seen"] = true;
    if (story().save) story().save(st);
    return true;
  }

  /** Reset per-prisoner opening flags when a new chain starts. */
  function onNewPrisoner(st) {
    st = st || state();
    if (!st) return;
    st.flags = st.flags || {};
    delete st.flags["seats-audition-seen"];
    /* Keep cage-opening-seen campaign hint; per-number flags track history. */
  }

  window.GS_OPENING = {
    planFor: planFor,
    stepsFor: stepsFor,
    play: play,
    finishNow: finishNow,
    stop: stop,
    isPlaying: isPlaying,
    currentStep: currentStep,
    identityLines: identityLines,
    fill: fill,
    portraitFor: portraitFor,
    sceneUrl: sceneUrl,
    shouldShowSeatsAudition: shouldShowSeatsAudition,
    markSeatsAuditionSeen: markSeatsAuditionSeen,
    onNewPrisoner: onNewPrisoner,
    SEATS_BLURB: "These names own seats. You’re still auditioning.",
    FIGHT1_OBJECTIVE: "Four gates. Then the street.",
    MERCY_LINE: "Prisoners don’t get Mercy — Blood is sealed.",
  };
})();
