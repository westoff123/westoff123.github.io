// Combat Lab only. The same footwork and attack timings run in all five
// schemes. "focus" just groups useful matchups in the test selector.
(function () {
  "use strict";

  const roster = [
    { id: "cut", label: "Single cut", gear: "knife", focus: "A",
      speed: 41, distance: 25, pause: .58, cycle: ["cut"] },
    { id: "guard", label: "High guard", gear: "shield", focus: "A",
      speed: 37, distance: 26, pause: .42, cycle: ["guard", "cut"] },
    { id: "overhead", label: "Overhead", gear: "club", focus: "A",
      speed: 34, distance: 30, pause: .47, cycle: ["overhead", "tap"] },
    { id: "backstep", label: "Backstep", gear: "knife", focus: "B",
      speed: 51, distance: 22, pause: .34, cycle: ["retreat", "cut"] },
    { id: "thrust", label: "Long reach", gear: "spear", focus: "B",
      speed: 38, distance: 38, pause: .38, cycle: ["thrust", "withdraw"] },
    { id: "lunge", label: "Step in", gear: "spear", focus: "B",
      speed: 40, distance: 41, pause: .48, cycle: ["lunge", "thrust"] },
    { id: "pair", label: "Two quick cuts", gear: "knife", focus: "B",
      speed: 47, distance: 21, pause: .55, cycle: ["pair", "cut"] },
    { id: "circle", label: "Sidestep", gear: "knife", focus: "C",
      speed: 47, distance: 24, pause: .36, cycle: ["circle", "cut"] },
    { id: "sweep", label: "Wide swing", gear: "club", focus: "C",
      speed: 40, distance: 27, pause: .43, cycle: ["tap", "sweep"] },
    { id: "reply", label: "Counter", gear: "shield", focus: "C",
      speed: 42, distance: 24, pause: .46, cycle: ["brace", "cut", "guard"] },
  ];

  // A committed swing stops following its target before the gold flash.
  // Every hit has a separate wind-up, including the second cut of a pair.
  function swing(windup, hit, recovery, step = 0) {
    const flare = Math.min(.18, windup * .45);
    return [
      { tag: "windup", t: windup, flare, track: windup - flare - .09, step },
      { tag: "strike", t: .12, hit },
      { tag: "recover", t: recovery },
    ];
  }
  const cut = { range: 24, arc: 1.45, dmg: 8 };
  const jab = { range: 37, arc: .78, dmg: 9 };
  const quick = { range: 23, arc: 1.35, dmg: 5 };
  const patterns = {
    cut: swing(.52, cut, .47),
    guard: [{ tag: "guard", t: .78 }, { tag: "recover", t: .43 }],
    brace: [{ tag: "guard", t: .66 }, ...swing(.44, cut, .55)],
    riposte: swing(.35, { range: 25, arc: 1.35, dmg: 7 }, .56),
    answer: swing(.42, { range: 28, arc: 1.4, dmg: 12 }, .55, 16),
    overhead: swing(.78, { range: 31, arc: 1.1, dmg: 15, heavy: true }, .7),
    tap: swing(.5, { range: 28, arc: 1.35, dmg: 8 }, .43),
    sweep: swing(.68, { range: 27, arc: 2.38, dmg: 13, heavy: true }, .62),
    retreat: [...swing(.43, cut, .23), { tag: "back", t: .25, speed: 55 }],
    thrust: swing(.58, jab, .52),
    withdraw: [...swing(.5, jab, .26), { tag: "back", t: .28, speed: 38 }],
    lunge: swing(.75, { range: 34, arc: .72, dmg: 13, heavy: true }, .68, 15),
    pair: [...swing(.48, { ...quick, knockback: 45 }, .12), ...swing(.4, quick, .63, 7)],
    circle: [{ tag: "side", t: .35, speed: 42 }, ...swing(.49, cut, .48)],
  };
  window.LAB_PRISONERS = { roster, patterns };
})();
