/* Procedural pixel sprites for Gladiator Secret — punk pit edition. No external images. */
(function () {
  const PAL = {
    o: "#050308",
    s: "#e8c4a8",
    S: "#b07858",
    e: "#0a0608",
    b: "#ffe14a",
    B: "#c8a020",
    y: "#fff6d0",
    m: "#d8dde8",
    M: "#5a6478",
    r: "#ff2d4a",
    R: "#9a1028",
    c: "#c41e3a",
    C: "#4a0818",
    p: "#2a1c28",
    P: "#140c14",
    w: "#f4efe6",
    g: "#6a8a3a",
    G: "#3a4a22",
    f: "#e0a878",
    F: "#8a4a28",
    k: "#1a1018",
    n: "#ff6a7a",
    u: "#7a8aa0",
    h: "#2a1820",
    l: "#a86838",
    L: "#5a3018",
    a: "#141828",
    z: "#ff3db8",
    Z: "#9a1860",
    x: "#2ef0e0",
    X: "#1a6a70",
    q: "#ffe14a",
    Q: "#a87810",
    d: "#c8c0b8",
    D: "#08060a",
    t: "#ff6a32",
    v: "#b8ff3a",
  };

  function hex(h) {
    return [
      parseInt(h.slice(1, 3), 16),
      parseInt(h.slice(3, 5), 16),
      parseInt(h.slice(5, 7), 16),
      255,
    ];
  }

  const RGB = {};
  Object.keys(PAL).forEach((k) => {
    RGB[k] = hex(PAL[k]);
  });

  function bake(rows) {
    const h = rows.length;
    const w = rows[0].length;
    for (let y = 0; y < h; y++) {
      if (rows[y].length !== w) {
        throw new Error("Sprite row " + y + " is " + rows[y].length + " wide, expected " + w + ": " + rows[y]);
      }
    }
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (ch === "." || ch === " ") continue;
        const col = RGB[ch];
        if (!col) throw new Error("Unknown pixel " + ch);
        const i = (y * w + x) * 4;
        img.data[i] = col[0];
        img.data[i + 1] = col[1];
        img.data[i + 2] = col[2];
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  /* Bold silhouettes: mohawks, spikes, war-paint, studs. Outlines stay `o`. */
  const RAW = {
    player: [[
      ".......r........",
      "......rrr.......",
      ".....orqro......",
      "....obyybo......",
      "....obmmbo......",
      "....obzzbo......",
      ".....ossso......",
      ".....oseeo......",
      "....oosssoo.....",
      "...ombrrmbo.....",
      "...obrrrrbo.....",
      "...obrzrrbo.....",
      "....orrrro......",
      "....oppppo......",
      "....oppppo......",
      "....oP..Po......",
      "....oP..Po......",
      "....oo..oo......",
    ]],
    prisoner: [[
      "................",
      "......oooo......",
      ".....osssso.....",
      ".....oshsso.....",
      ".....oseeso.....",
      ".....osrrso.....",
      "......oooo......",
      ".....oggggo.....",
      "....oggggggo....",
      "....ogGwwGgo....",
      "....oggggggo....",
      ".....oggggo.....",
      ".....oppppo.....",
      ".....oP..Po.....",
      ".....oP..Po.....",
      ".....oo..oo.....",
      "................",
      "................",
    ]],
    brute: [[
      "..................",
      "......oooooo......",
      ".....osssssso.....",
      ".....ossSSsso.....",
      ".....oseeeeso.....",
      ".....osrrrrso.....",
      "....oossssssoo....",
      "...osssssssssso...",
      "...osssllssssso...",
      "...olsssssssslo...",
      "....osssssssso....",
      "....obllllllbo....",
      ".....oppppppo.....",
      ".....oP....Po.....",
      ".....oP....Po.....",
      ".....oo....oo.....",
      "....oo......oo....",
      "..................",
      "..................",
      "..................",
    ]],
    boss: [[
      "........rr........",
      ".......rzrr.......",
      "......rrRRrr......",
      "......oooooo......",
      ".....oyyyyyo......",
      ".....obbbbbo......",
      ".....obmmbbo......",
      "......ossso.......",
      "......oseeo.......",
      ".....oosssoo......",
      "....occccccco.....",
      "...ocmczzzcmco....",
      "...occcccccccco...",
      "...occxccccxco....",
      "....occcccccco....",
      ".....opppp po.....",
      ".....oP....Po.....",
      ".....oP....Po.....",
      ".....oo....oo.....",
      "....oo......oo....",
      "..................",
      "..................",
    ]],
    hound: [[
      "....................",
      "............ooo.....",
      "...........ororo....",
      ".........ooffffoo...",
      "........ooffzfFoo...",
      ".......ooffffffkoo..",
      "......oofffffffkoo..",
      "......oofffffoooo...",
      "........oo..oo..oo..",
      ".......oo..oo..oo...",
      "....................",
      "....................",
    ], [
      "....................",
      "............ooo.....",
      "...........ororo....",
      ".........ooffffoo...",
      "........ooffzfFoo...",
      ".......ooffffffkoo..",
      "......oofffffffkoo..",
      "......oofffffoooo...",
      ".......oo..oo..oo...",
      "........oo..oo..oo..",
      "....................",
      "....................",
    ]],
    retiarius: [[
      "................",
      "......oooo......",
      ".....osssso.....",
      ".....oshhso.....",
      ".....oseeso.....",
      ".....osxxso.....",
      "....oosssoo.....",
      "...oosgggsso....",
      "...oss....sso...",
      "....oss..sso....",
      ".....osssso.....",
      ".....oppppo.....",
      ".....oP..Po.....",
      ".....oP..Po.....",
      ".....oo..oo.....",
      "................",
      "................",
      "................",
    ]],
    murmillo: [[
      "..................",
      "......brrrrb......",
      ".....obbbbbo......",
      ".....obmmmbo......",
      ".....obsssbo......",
      "......oseeo.......",
      ".....oosssoo......",
      "....ouusssuuo.....",
      "....ouuqssuuo.....",
      "....oousssuoo.....",
      ".....opppp po.....",
      ".....oP....Po.....",
      ".....oP....Po.....",
      ".....oo....oo.....",
      "..................",
      "..................",
      "..................",
      "..................",
    ]],
    veteran: [[
      "................",
      ".....brrrb......",
      "....obbbbbo.....",
      "....obmmmbo.....",
      "....obsssbo.....",
      ".....oseeo......",
      "....oosssoo.....",
      "...orrsssrrro...",
      "...orsszssrro...",
      "...oosssssso....",
      "....opppp po....",
      "....oP...Po.....",
      "....oP...Po.....",
      "....oo...oo.....",
      "................",
      "................",
      "................",
      "................",
    ]],
    twin: [[
      "................",
      "......oooo......",
      ".....ossso......",
      ".....osSso......",
      ".....oseeo......",
      ".....oszzso.....",
      "....oaaaaoo.....",
      "...oauuuuao.....",
      "...oauzxuao.....",
      "....oauuuao.....",
      ".....oppppo.....",
      ".....oP..Po.....",
      ".....oP..Po.....",
      ".....oo..oo.....",
      "................",
      "................",
      "................",
      "................",
    ]],
    varro: [[
      "................",
      ".....hhhhh......",
      "....ohhhhho.....",
      "....ossssso.....",
      "....oseeeso.....",
      "....osrrrso.....",
      "...owwbwwwo.....",
      "..owwwwwwwo.....",
      "..owwzwzwwo.....",
      "...owwwwwo......",
      "....oppppo......",
      "....oP..Po......",
      "....oP..Po......",
      "....oo..oo......",
      "................",
      "................",
      "................",
      "................",
    ]],
    aelia: [[
      ".......yy.......",
      "......yqyy......",
      ".....oyyyyo.....",
      ".....obbbbo.....",
      ".....obmmbo.....",
      "......ossso.....",
      "......oseeo.....",
      "....owwsswwo....",
      "...owwwzswwwo...",
      "...owwwsswwwo...",
      "....owwwswwo....",
      ".....oppppo.....",
      ".....oP..Po.....",
      ".....oP..Po.....",
      ".....oo..oo.....",
      "....oo....oo....",
      "................",
      "................",
    ]],
    lion: [[
      "....................",
      "..........oooo......",
      ".........orFro......",
      ".......ooFFFFFoo....",
      "......ooffffffFoo...",
      ".....oooffzfffkoo...",
      ".....oofffffffkoo...",
      "......oofffffooo....",
      "........oo..oo..oo..",
      ".......oo..oo..oo...",
      "....................",
      "....................",
    ], [
      "....................",
      "..........oooo......",
      ".........orFro......",
      ".......ooFFFFFoo....",
      "......ooffffffFoo...",
      ".....oooffzfffkoo...",
      ".....oofffffffkoo...",
      "......oofffffooo....",
      ".......oo..oo..oo...",
      "........oo..oo..oo..",
      "....................",
      "....................",
    ]],
    archer: [[
      "................",
      "......oooo......",
      ".....osssso.....",
      ".....oseeso.....",
      ".....osxxso.....",
      "....ooggoggo....",
      "...ooggggggo....",
      "....ogggvggo....",
      ".....oppppo.....",
      ".....oP..Po.....",
      ".....oP..Po.....",
      ".....oo..oo.....",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ]],
    rusher: [[
      ".......r........",
      "......rrr.......",
      ".....oshsso.....",
      ".....oseeso.....",
      ".....osrrso.....",
      "....orrssrro....",
      "...orsssssro....",
      "....orszssro....",
      ".....oppppo.....",
      ".....oP..Po.....",
      ".....oP..Po.....",
      ".....oo..oo.....",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ]],
    /* High-detail town gladiator — idle + walk. Punk + classic gladiator. */
    townHero: [[
      "..........r...........",
      ".........rrr..........",
      "........orqro.........",
      ".......oyyyyyo........",
      ".......obmmmbo........",
      ".......obzzzzo........",
      "........ossso.........",
      "........oseeo.........",
      ".......oosSsoo........",
      ".....oombrrrmboo......",
      "....oMmbrrrrrmMmo.....",
      "....oMmbrrzrrmMmo.....",
      ".....ombrrrrrmbo......",
      "......orRrrRro........",
      "......oppCpppo........",
      "......oppppppo........",
      "......oP....Po........",
      "......oP....Po........",
      "......oP....Po........",
      "......oo....oo........",
      "......................",
      "......................",
      "......................",
      "......................",
    ], [
      "..........r...........",
      ".........rrr..........",
      "........orqro.........",
      ".......oyyyyyo........",
      ".......obmmmbo........",
      ".......obzzzzo........",
      "........ossso.........",
      "........oseeo.........",
      ".......oosSsoo........",
      ".....oombrrrmboo......",
      "....oMmbrrrrrmMmo.....",
      "....oMmbrrzrrmMmo.....",
      ".....ombrrrrrmbo......",
      "......orRrrRro........",
      "......oppCpppo........",
      "......oppppppo........",
      ".....oP......Po.......",
      ".....oP......Po.......",
      "....oP........Po......",
      "....oo........oo......",
      "......................",
      "......................",
      "......................",
      "......................",
    ]],
  };

  const scratch = document.createElement("canvas");
  const sg = scratch.getContext("2d");

  const baked = {};
  Object.keys(RAW).forEach((name) => {
    baked[name] = RAW[name].map(bake);
  });

  function draw(ctx, name, x, y, opt) {
    opt = opt || {};
    const frames = baked[name];
    if (!frames) return;
    const frame = frames[(opt.frame | 0) % frames.length];
    const scale = opt.scale || 2;
    const flash = opt.flash || 0;
    const tint = opt.tint || null;
    const alpha = opt.alpha == null ? 1 : opt.alpha;
    let src = frame;
    if (flash > 0 || tint) {
      scratch.width = frame.width;
      scratch.height = frame.height;
      sg.clearRect(0, 0, scratch.width, scratch.height);
      sg.drawImage(frame, 0, 0);
      sg.globalCompositeOperation = "source-atop";
      if (tint) {
        sg.fillStyle = tint;
        sg.fillRect(0, 0, scratch.width, scratch.height);
      }
      if (flash > 0) {
        sg.fillStyle = "rgba(255,255,255," + Math.min(1, flash) + ")";
        sg.fillRect(0, 0, scratch.width, scratch.height);
      }
      sg.globalCompositeOperation = "source-over";
      src = scratch;
    }
    const dw = frame.width * scale;
    const dh = frame.height * scale;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (opt.flip) ctx.scale(-1, 1);
    if (opt.rot) ctx.rotate(opt.rot);
    ctx.drawImage(src, Math.round(-dw / 2), Math.round(-dh), dw, dh);
    ctx.restore();
  }

  window.GS_SPRITES = { draw, PAL };
})();
