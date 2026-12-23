/* Gladiator Secret — hi-res dark-pixel art assets (backgrounds + chroma-keyed sprites). */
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
    ["enemyHeavy", "enemy-heavy.png"],
    ["enemyFast", "enemy-fast.png"],
  ];

  function loadAll() {
    return Promise.all(MANIFEST.map(([k, f]) => loadOne(k, f))).then(() => {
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
    if (HEAVY[kind]) return "enemyHeavy";
    if (FAST[kind]) return "enemyFast";
    return "enemyFast";
  }

  /* Logical draw size (world units). Art faces: hero RIGHT, enemies LEFT. */
  const DRAW = {
    hero: { w: 30, h: 32, foot: 1, facesRight: true },
    enemyHeavy: { w: 34, h: 36, foot: 1, facesRight: false },
    enemyFast: { w: 28, h: 30, foot: 1, facesRight: false },
  };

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
    const ox = Math.round(x - w / 2);
    const oy = Math.round(y - h + (spec.foot || 0) + bob);

    ctx.save();
    if (alpha < 1) ctx.globalAlpha = Math.max(0, alpha);
    if (o.flash && o.flash > 0.05) {
      ctx.filter = "brightness(" + (1.35 + o.flash * 1.4) + ")";
    }
    if (doFlip) {
      ctx.translate(Math.round(x), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, Math.round(-w / 2), oy, w, h);
    } else {
      ctx.drawImage(img, ox, oy, w, h);
    }
    ctx.restore();

    if (o.tint) {
      ctx.save();
      ctx.globalAlpha = (typeof o.tintAlpha === "number" ? o.tintAlpha : 0.28) * alpha;
      ctx.fillStyle = o.tint;
      if (doFlip) {
        ctx.translate(Math.round(x), 0);
        ctx.scale(-1, 1);
        ctx.fillRect(Math.round(-w / 2), oy, w, h);
      } else {
        ctx.fillRect(ox, oy, w, h);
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
