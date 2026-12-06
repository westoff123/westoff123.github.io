/* Nine hand-built experiments. Coordinates are cells on a 16 by 10 board.
   Locked pieces are the lab. The player adds the rest from level.tools. */
(function (root) {
  "use strict";

  function wall(x, y, w, h, extra) {
    var piece = { type: "wall", x: x, y: y, w: w || 1, h: h || 1, locked: true };
    if (extra) {
      var k;
      for (k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) piece[k] = extra[k];
    }
    return piece;
  }

  function mountColumn(x, mounts) {
    var list = [];
    var y;
    for (y = 0; y < 10; y++) {
      list.push(wall(x, y, 1, 1, mounts.indexOf(y) >= 0 ? { mount: true } : null));
    }
    return list;
  }

  function emitter(x, y, rot, extra) {
    var piece = { type: "emitter", x: x, y: y, rot: rot || 0, speed: 5, q: 0, locked: true };
    if (extra) {
      var k;
      for (k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) piece[k] = extra[k];
    }
    return piece;
  }

  function sensor(id, x, y, min, label, extra) {
    var piece = {
      type: "detector", id: id, x: x, y: y, min: min, label: label || "Sensor",
      r: 0.68, locked: true
    };
    if (extra) {
      var k;
      for (k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) piece[k] = extra[k];
    }
    return piece;
  }

  function absorber(x, y, w, h) {
    return { type: "absorber", x: x, y: y, w: w || 1, h: h || 1, locked: true };
  }

  function block(x, y) {
    return { type: "block", x: x, y: y, locked: true };
  }

  var levels = [
    {
      id: 1,
      name: "Please Go Over There",
      teach: "Mirrors",
      blurb: "A mirror is literal. The particle leaves at the same angle it arrived.",
      hint: "Send it up, then send it across. Two corners.",
      grant: 60,
      tools: { mirror: 2 },
      pieces: [
        emitter(0, 5, 0),
        sensor("goal", 14, 2, 0.85, "Grant sensor"),
        wall(7, 8, 2, 1),
        wall(4, 7, 1, 2)
      ]
    },
    {
      id: 2,
      name: "Both Doors, Somehow",
      teach: "Superposition",
      blurb: "Until something checks, it takes both doors. Both trails are real, and both count.",
      hint: "Split it, then turn the upward half into the top sensor.",
      grant: 70,
      tools: { splitter: 1, mirror: 1 },
      pieces: [
        emitter(0, 5, 0),
        sensor("top", 13, 1, 0.4, "Top sensor"),
        sensor("side", 13, 5, 0.4, "Side sensor"),
        wall(6, 3, 10, 1)
      ]
    },
    {
      id: 3,
      name: "The Wall Is a Suggestion",
      teach: "Tunneling",
      blurb: "A thick wall is a no. A thin foil is a maybe. Some of the particle strolls through.",
      hint: "The sensor is not on the starting row. One brick will take a foil.",
      grant: 70,
      foilP: 0.5,
      tools: { mirror: 2, foil: 1 },
      pieces: [emitter(0, 8, 0), sensor("goal", 13, 2, 0.4, "Grant sensor")].concat(mountColumn(10, [2, 5, 8]))
    },
    {
      id: 4,
      name: "Do Look, Actually",
      teach: "Observation",
      blurb: "Look at one path and the other one was never there. Half a particle will not pass this audit.",
      hint: "Keep the upward path. Look at it, then turn it into the sensor.",
      grant: 80,
      tools: { mirror: 1, observer: 1 },
      pieces: [
        emitter(0, 5, 0),
        block(1, 5),
        { type: "splitter", x: 2, y: 5, rot: 45, locked: true },
        sensor("goal", 14, 1, 0.9, "Audit sensor"),
        { type: "detector", id: "decoy", x: 6, y: 5, r: 0.55, locked: true, label: "Halfway bin" },
        absorber(11, 5, 2, 1),
        wall(4, 3, 12, 1)
      ]
    },
    {
      id: 5,
      name: "A Door With Opinions",
      teach: "Uncertainty",
      blurb: "Pinch where it is, and it gets opinions about direction. A wide door stays sure and hits the block.",
      hint: "The slit is already in the wall. Narrow it.",
      grant: 80,
      tools: {},
      pieces: [
        emitter(0, 5, 0),
        wall(5, 0, 1, 4),
        wall(5, 7, 1, 3),
        {
          type: "slit", id: "door", x: 5, y: 5, mode: "wide", toggle: true, locked: true,
          wideSpread: 0.12, narrowSpread: 0.52
        },
        absorber(8, 5, 2, 2),
        sensor("goal", 12, 1, 0.18, "Grant sensor", { cx: 12.3, cy: 1.55, r: 0.95 })
      ]
    },
    {
      id: 6,
      name: "The Other One Already Knew",
      teach: "Entanglement",
      blurb: "These two share a rumor. Check one, and the other has already agreed — the opposite way.",
      hint: "The ring wants the lower trail on the right, all of it. That trail is tied to the upper trail on the left.",
      grant: 90,
      legend: "Cyan and amber are opposites. Looking picks one rumor for both particles.",
      notes: [
        { x: 4.15, y: 2.2, text: "cyan" },
        { x: 4.15, y: 7.85, text: "amber" }
      ],
      tools: { observer: 1 },
      pieces: [
        {
          type: "pair", ax: 1, ay: 5, arot: 0, bx: 14, by: 5, brot: 180, speed: 5, locked: true
        },
        block(1, 5),
        block(2, 5),
        block(14, 5),
        { type: "sg", id: "sgL", x: 3, y: 4, w: 1, h: 3, kick: 5, locked: true },
        { type: "sg", id: "sgR", x: 12, y: 4, w: 1, h: 3, kick: 5, locked: true },
        wall(7, 0, 1, 10),
        sensor("goal", 9, 8, 0.85, "Right sensor", { cx: 9.6, cy: 8.7, r: 0.75 })
      ]
    },
    {
      id: 7,
      name: "Bend, Don't Break",
      teach: "Fields",
      blurb: "A magnet bends a charged particle into a curve. Flip the magnet and the curve flips too.",
      hint: "Use the left pad and curl it upward. The sensor is back near the start, up high. Down meets the floor.",
      grant: 90,
      magnetB: 3.5,
      magnetSize: 3,
      notes: [
        { x: 3.2, y: 5.25, text: "left pad" },
        { x: 8.2, y: 5.25, text: "right pad" }
      ],
      tools: { magnet: 1 },
      pieces: [
        emitter(0, 7, 0, { q: 1 }),
        { type: "socket", id: "padA", x: 3, y: 5, w: 3, h: 3 },
        { type: "socket", id: "padB", x: 8, y: 5, w: 3, h: 3 },
        absorber(13, 7, 2, 1),
        absorber(0, 9, 16, 1),
        sensor("goal", 1, 2, 0.8, "Grant sensor", { cx: 1.4, cy: 2.55, r: 0.72 })
      ]
    },
    {
      id: 8,
      name: "Half of a Half",
      teach: "Stacked chances",
      blurb: "Split it, then ask a thin wall nicely. Both sensors have to feel something. Looking picks only one.",
      hint: "Skip the observer. Foil the lower brick. Turn the upper half into the top sensor.",
      grant: 100,
      foilP: 0.5,
      tools: { splitter: 1, mirror: 2, foil: 1, observer: 1 },
      pieces: [
        emitter(0, 5, 0),
        sensor("top", 13, 1, 0.4, "Top sensor"),
        sensor("low", 13, 5, 0.2, "Lower sensor"),
        wall(6, 3, 10, 1),
        wall(9, 4, 1, 1),
        wall(9, 5, 1, 1, { mount: true }),
        wall(9, 6, 1, 4)
      ]
    },
    {
      id: 9,
      name: "The Committee Is Watching",
      teach: "The whole grant",
      blurb: "The splitter is bolted down. Keep the upward path, look at it so it counts as a whole, then give that particle a thin door.",
      hint: "Look on the way up. Turn it. Foil the lit brick. The straight path is a waste bin.",
      grant: 140,
      foilP: 0.5,
      tools: { mirror: 1, observer: 1, foil: 1 },
      pieces: [
        emitter(0, 6, 0),
        block(1, 6),
        { type: "splitter", x: 2, y: 6, rot: 45, locked: true },
        sensor("goal", 13, 1, 0.4, "Final sensor"),
        wall(8, 0, 1, 1),
        wall(8, 1, 1, 1, { mount: true }),
        wall(8, 2, 1, 1),
        absorber(9, 6, 3, 1),
        wall(4, 4, 12, 1)
      ]
    }
  ];

  root.QUANTUM_LEVELS = levels;
})(typeof globalThis !== "undefined" ? globalThis : this);
