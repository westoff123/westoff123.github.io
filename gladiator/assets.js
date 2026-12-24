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

  function loadAll() {
    return Promise.all(MANIFEST.map(([k, f]) => loadOne(k, f))).then(() => {
      // Rasterize once at native resolution. Keep the hero's planted foot anchored.
      for (const [key, spec] of Object.entries(DRAW)) {
        const atlas = images[spec.sheet || "roster"];
        if (!spec.crop || !atlas) continue;
        const sprite = document.createElement("canvas");
        sprite.width = spec.w * 3;
        sprite.height = spec.h * 3;
        const g = sprite.getContext("2d");
        g.imageSmoothingQuality = "high";
        g.drawImage(atlas, ...spec.crop, 0, 0, sprite.width, sprite.height);
        images[key] = sprite;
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
    const ox = Math.round(x - anchor);
    const oy = Math.round(y - h + (spec.foot || 0) + bob);

    ctx.save();
    if (alpha < 1) ctx.globalAlpha = Math.max(0, alpha);
    if (o.flash && o.flash > 0.05) {
      ctx.filter = "brightness(" + (1.35 + o.flash * 1.4) + ")";
    }
    if (doFlip) {
      ctx.translate(Math.round(x), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, Math.round(-anchor), oy, w, h);
    } else {
      ctx.drawImage(img, ox, oy, w, h);
    }
    ctx.restore();

    if (o.tint) {
      ctx.save();
      ctx.globalAlpha = (typeof o.tintAlpha === "number" ? o.tintAlpha : 0.28) * alpha;
      const mask = silhouette(key,o.tint);
      if (doFlip) {
        ctx.translate(Math.round(x), 0);
        ctx.scale(-1, 1);
        ctx.drawImage(mask, Math.round(-anchor), oy, w, h);
      } else {
        ctx.drawImage(mask, ox, oy, w, h);
      }
      ctx.restore();
    }
    return true;
  }

  window.GS_ASSETS = {
    loadAll: loadAll,
    whenReady: whenReady,
    get: get,
    ready: () => ready,
    spriteKeyFor: spriteKeyFor,
    drawSprite: drawSprite,
    DRAW: DRAW,
  };
})();
