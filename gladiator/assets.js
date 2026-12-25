/* Rome Wants Blood — hi-res dark-pixel art assets (backgrounds + chroma-keyed sprites). */
(function () {
  "use strict";

  const BASE = (function () {
    try {
      const scripts = document.getElementsByTagName("script");
      for (let i = scripts.length - 1; i >= 0; i--) {
        const src = scripts[i].src || "";
        if (src.indexOf("assets.js") !== -1) return src.replace(/assets\.js(?:\?.*)?$/, "assets/");
      }
    } catch (e) { /* ignore */ }
    return "assets/";
  })();

  const images = Object.create(null);
  const desktop = matchMedia("(pointer: fine)").matches;
  // Use the same pixel grid for cached sprites and the game canvas. Cap at 1080p.
  const scale = desktop ? Math.min(6, Math.max(4, Math.ceil(innerWidth * devicePixelRatio / 320))) : 3;
  let ready = false;
  let readyWaiters = [];

  function loadOne(key, file) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => { images[key] = img; resolve(img); };
      img.onerror = () => {
        /* jpg fallback for webp */
        if (file.endsWith(".webp")) {
          const fb = new Image();
          fb.onload = () => { images[key] = fb; resolve(fb); };
          fb.onerror = () => resolve(null);
          fb.src = BASE + file.replace(/\.webp$/, ".jpg");
        } else resolve(null);
      };
      img.src = BASE + file;
    });
  }

  const MANIFEST = [
    ["townBg", "town-bg.webp"],
    ["arenaBg", "arena-bg.webp"],
    ["hero", "hero.png"],
    ["eclipse", "eclipse.webp"],
    ["roster", "roster.webp"],
    ["arsenal", "arsenal.webp"],
    ["enemyHeavy", "enemy-heavy.png"],
    ["enemyFast", "enemy-fast.png"],
  ];
  if (desktop) MANIFEST.push(["cast", "cast.webp"], ["pit", "pit.webp"], ["marks","marks.webp"]);

  // Rasterize once at the canvas resolution. A few extended weapons reach
  // into adjacent cells, so those frames use a polygon in atlas coordinates.
  function rasterize(key, spec) {
    const atlas = images[spec.sheet || "roster"];
    if (!spec.crop || !atlas) return;
    const [x,y,w,h] = spec.crop;
    const sprite = document.createElement("canvas");
    sprite.width = spec.w * scale;
    sprite.height = spec.h * scale;
    const g = sprite.getContext("2d");
    g.imageSmoothingQuality = "high";
    const pad = spec.pad || 0;
    const width = sprite.width-2*pad*scale, height = sprite.height-2*pad*scale;
    g.translate(pad*scale,pad*scale);
    g.scale(width/w,height/h);
    g.translate(-x,-y);
    g.save();
    if (spec.clip) {
      g.beginPath();
      for (const [px,py] of spec.clip) g.lineTo(px,py);
      g.clip();
    }
    g.drawImage(atlas,x,y,w,h,x,y,w,h);
    g.restore();
    spec.layer?.(g);
    images[key] = sprite;
  }

  function loadAll() {
    return Promise.all(MANIFEST.map(([k, f]) => loadOne(k, f))).then(() => {
      for (const [key,spec] of Object.entries(DRAW)) rasterize(key,spec);
      // Subsequent career locations can stream while the title is open.
      if (desktop) {
        for (const key of ["district", "provincial", "colosseum"]) loadOne(key, key + ".webp");
        for (const sheet of ["strikes","leaps"]) {
          loadOne(sheet, sheet + ".webp").then(() => {
            for (const [key,spec] of Object.entries(DRAW)) {
              if (spec.sheet === sheet) rasterize(key,spec);
            }
          });
        }
        // These extra frames are optional. Keep the base poses playable while
        // loading, and release each full-resolution atlas after rasterizing.
        const queue = [...(window.GS_ASSETS.motionSheets || [])];
        async function stream() {
          while (queue.length) {
            const sheet = queue.shift();
            const atlas = await loadOne(sheet,sheet+".webp");
            if (!atlas) continue;
            for (const [key,spec] of Object.entries(DRAW)) {
              if (spec.sheet === sheet) rasterize(key,spec);
            }
            delete images[sheet];
          }
        }
        stream();
        stream();
      }
      ready = true;
      readyWaiters.splice(0).forEach((fn) => fn());
      return images;
    });
  }

  function whenReady(fn) {
    if (ready) fn();
    else readyWaiters.push(fn);
  }

  function get(key) { return images[key] || null; }

  /* Map gameplay kinds → art asset. Heavy plate / bosses vs agile rushers. */
  const HEAVY = {
    brute: 1, boss: 1, murmillo: 1, veteran: 1, varro: 1, aelia: 1, twin: 1,
    executioner: 1, firstLegend: 1,
  };
  const FAST = {
    prisoner: 1, hound: 1, retiarius: 1, lion: 1, archer: 1, rusher: 1,
  };

  function spriteKeyFor(kind, isPlayer) {
    if (isPlayer) return "hero";
    if (DRAW[kind]?.crop && images[kind]) return kind;
    if (HEAVY[kind]) return "enemyHeavy";
    if (FAST[kind]) return "enemyFast";
    return "enemyFast";
  }

  /* Logical draw size (world units). Art faces: hero RIGHT, enemies LEFT. */
  const DRAW = {
    rose:   {sheet:"marks",w:10,h:11,crop:[40,520,422,486]},
    laurel: {sheet:"marks",w:11,h:11,crop:[1024,23,491,470]},
    steel:  {sheet:"marks",w:11,h:11,crop:[1030,532,480,478]},
    prisoner: {sheet:"cast",w:29,h:30,foot:1,pivot:16,crop:[32,40,298,305]},
    brute:    {sheet:"cast",w:36,h:37,foot:1,pivot:20,crop:[375,8,336,343]},
    boss:     {sheet:"cast",w:39,h:38,foot:1,pivot:23,crop:[719,0,361,350]},
    rusher:   {sheet:"cast",w:28,h:33,foot:1,pivot:15,crop:[1126,8,296,343]},
    murmillo: {sheet:"cast",w:35,h:36,foot:1,pivot:19,crop:[10,356,346,362]},
    veteran:  {sheet:"cast",w:37,h:36,foot:1,pivot:21,crop:[360,355,369,360]},
    twin:     {sheet:"cast",w:34,h:34,foot:1,crop:[736,378,345,341]},
    varro:    {sheet:"cast",w:37,h:37,foot:1,pivot:20,crop:[1087,356,361,362]},
    pillar:   {sheet:"cast",w:21,h:30,crop:[66,740,233,335]},
    brazier:  {sheet:"cast",w:18,h:25,crop:[415,720,255,364]},
    spikes:   {sheet:"cast",w:28,h:22,crop:[755,807,299,234]},
    gold:     {sheet:"cast",w:10,h:10,crop:[1120,760,297,301]},
    hound: {w:34,h:24,foot:2,crop:[71,170,400,283]},
    lion: {w:44,h:37,foot:2,crop:[526,58,466,392]},
    vesper: {w:46,h:44,foot:1,crop:[1029,0,507,479]},
    retiarius: {w:35,h:34,foot:1,crop:[12,543,466,459]},
    aelia: {w:36,h:37,foot:1,crop:[526,513,476,490]},
    archer: {w:35,h:33,foot:1,crop:[1031,533,487,468]},
    hero: { w: 30, h: 32, foot: 1, facesRight: true },
    enemyHeavy: { w: 34, h: 36, foot: 1, facesRight: false },
    enemyFast: { w: 28, h: 30, foot: 1, facesRight: false },
  };

  const strikes = {
    prisoner: [40,27,25,[5,110,439,292],[[5,110],[425,110],[425,344],[444,375],[444,402],[5,402]]],
    brute: [48,32,28,[435,85,469,317],[[435,85],[815,85],[844,224],[904,224],[904,402],[453,402],[435,345]]],
    boss: [53,34,35,[845,69,515,335],[[845,69],[1324,69],[1324,230],[1360,230],[1360,404],[904,404],[910,233],[845,225]]],
    rusher: [41,30,23,[1328,71,439,334],[[1328,71],[1767,71],[1767,405],[1360,405],[1360,225],[1328,225]]],
    murmillo: [45,32,27,[0,511,473,340],[[0,511],[372,511],[372,655],[473,740],[473,851],[0,851]]],
    veteran: [51,33,31,[375,510,519,345],[[375,510],[840,510],[894,589],[894,855],[501,855],[460,705],[375,652]]],
    twin: [45,32,26,[865,509,479,345],[[865,509],[1267,509],[1267,654],[1344,664],[1344,854],[902,854],[902,583],[865,563]]],
    varro: [49,34,30,[1277,496,497,357],[[1277,496],[1774,496],[1774,853],[1354,853],[1354,654],[1277,654]]],
  };
  const leaps = {
    hound: [43,19,21,[5,155,473,218]],
    lion: [54,29,27,[480,116,518,284],[[480,116],[963,116],[963,218],[917,268],[998,324],[998,400],[480,400]]],
    vesper: [64,39,39,[938,88,598,362],[[987,88],[1536,88],[1536,450],[1025,450],[1025,290],[938,290],[938,231],[975,217]]],
    retiarius: [48,30,28,[3,595,537,340],[[3,595],[444,595],[444,708],[540,752],[540,935],[3,935]]],
    aelia: [51,33,29,[458,562,580,371],[[458,562],[923,562],[923,680],[1038,705],[1038,933],[545,933],[545,725],[458,696]]],
    archer: [50,30,32,[947,573,589,363],[[947,573],[1536,573],[1536,936],[1050,936],[1050,686],[947,678]]],
  };
  for (const [sheet,frames] of Object.entries({strikes,leaps})) {
    for (const [kind,[w,h,pivot,crop,clip]] of Object.entries(frames)) {
      DRAW[kind+"Strike"] = {sheet,w,h,pivot,crop,clip,foot:1};
    }
  }

  // Bounds in the source sheet and horizontal offset of each fighter's stance.
  const poses = {
    gladius:[[35,10,211,289,110],[348,10,205,289,104],[633,0,243,300,120],[932,30,322,269,114]],
    dual:[[25,315,248,299,110],[346,317,253,297,99],[640,310,267,308,119],[923,344,331,271,114]],
    spear:[[5,634,304,290,113],[318,632,305,292,109],[630,629,291,297,117],[908,663,346,264,106]],
    hammer:[[34,947,246,299,99],[334,950,257,296,99],[618,929,242,318,131],[891,971,363,278,128]],
  };
  for (const [style, frames] of Object.entries(poses)) {
    frames.forEach(([x,y,w,h,pivot],i) => {
      DRAW[style+i] = { sheet:"arsenal",crop:[x,y,w,h],w:Math.round(w/9),h:Math.round(h/9),
        pivot:Math.round(pivot/9),foot:1,facesRight:true };
    });
  }

  const tinted = new Map();
  function silhouette(key, color) {
    const id = key + color;
    if (!tinted.has(id)) {
      const mask = document.createElement("canvas");
      mask.width = images[key].width;
      mask.height = images[key].height;
      const g = mask.getContext("2d");
      g.drawImage(images[key], 0, 0);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = color;
      g.fillRect(0,0,mask.width,mask.height);
      tinted.set(id,mask);
    }
    return tinted.get(id);
  }

  function drawSprite(ctx, key, x, y, opt) {
    const img = images[key];
    if (!img) return false;
    const spec = DRAW[key] || DRAW.hero;
    const o = opt || {};
    const scale = o.scale == null ? 1 : o.scale;
    const w = (o.w || spec.w) * scale;
    const h = (o.h || spec.h) * scale;
    const flipWant = !!o.flip;
    /* Art default facing vs desired facing */
    const artFacesRight = !!spec.facesRight;
    const wantRight = o.facingRight == null ? !flipWant : !!o.facingRight;
    const doFlip = artFacesRight ? !wantRight : wantRight;
    const alpha = o.alpha == null ? 1 : o.alpha;
    const bob = o.bob || 0;
    const anchor = spec.pivot ? spec.pivot * scale : w / 2;
    const ox = snap(x - anchor);
    const oy = snap(y - h + (spec.foot || 0) + bob);

    ctx.save();
    if (doFlip) {
      ctx.translate(snap(x), 0);
      ctx.scale(-1, 1);
    }
    const left = doFlip ? snap(-anchor) : ox;
    if (o.rim) {
      ctx.globalAlpha = alpha * 0.8;
      const mask = silhouette(key, o.rim);
      ctx.drawImage(mask, left - 0.4, oy - 0.4, w, h);
      ctx.drawImage(mask, left + 0.4, oy - 0.2, w, h);
      ctx.globalAlpha = 1;
    }
    if (alpha < 1) ctx.globalAlpha = Math.max(0, alpha);
    if (!desktop && o.flash && o.flash > 0.05) {
      ctx.filter = "brightness(" + (1.35 + o.flash * 1.4) + ")";
    }
    ctx.drawImage(img, left, oy, w, h);
    if (desktop && o.flash > 0.05) {
      // A local glint preserves costume detail and avoids a filter per draw.
      ctx.globalAlpha = alpha * o.flash * 0.47;
      ctx.drawImage(silhouette(key,"#ffedce"), left, oy, w, h);
    }
    if (o.tint) {
      ctx.globalAlpha = (typeof o.tintAlpha === "number" ? o.tintAlpha : 0.28) * alpha;
      ctx.drawImage(silhouette(key,o.tint), left, oy, w, h);
    }
    ctx.restore();
    return true;
  }

  function snap(n) {
    return desktop ? Math.round(n * scale) / scale : Math.round(n);
  }

  // Menus use the original atlas bounds, independent of the arena zoom.
  function portrait(key) {
    // Named rivals on the fight card use the same base art as their bouts.
    if (!DRAW[key]) key = window.GS_CAREER?.KINDS?.[key]?.sprite || key;
    const spec = DRAW[key];
    if (!desktop || !spec?.crop || !images[key] || !images[spec.sheet || "roster"]) return null;
    const art = document.createElement("canvas");
    art.className = "portrait";
    art.setAttribute("aria-hidden", "true");
    if (spec.layer) {
      const pad=spec.pad*scale;
      art.width=images[key].width-pad;
      art.height=images[key].height-pad;
      art.getContext("2d").drawImage(images[key],-pad/2,-pad/2);
      return art;
    }
    art.width = spec.crop[2];
    art.height = spec.crop[3];
    art.getContext("2d").drawImage(images[spec.sheet || "roster"], ...spec.crop, 0, 0, art.width, art.height);
    return art;
  }

  window.GS_ASSETS = {
    desktop, scale, portrait,
    loadAll: loadAll,
    whenReady: whenReady,
    get: get,
    ready: () => ready,
    spriteKeyFor: spriteKeyFor,
    drawSprite: drawSprite,
    DRAW: DRAW,
  };
})();
