/* Rome Wants Blood — Dev Sandbox bootstrap.
   Always safe to load. Completely inert unless ?dev=1 / ?devtools=1
   (or window.__RWB_DEV_FORCE__ = true for automated tests).
   Must run BEFORE career.js / story.js so saves hit the sandbox namespace. */
(function (root) {
  "use strict";

  var PREFIX = "rwb_dev_sandbox_";
  var CP_PREFIX = PREFIX + "cp_";
  var GAME_KEYS = [
    "gs-run-v2",
    "gs-run-v1",
    "gs-legend-v2",
    "gs-legend-v1",
    "gs-story-v1",
    "rwb-riot-v1",
    "gs-music",
    "gs-mute",
  ];

  function isActive() {
    if (root.__RWB_DEV_FORCE__) return true;
    try {
      var p = new URLSearchParams(root.location && root.location.search || "");
      return p.get("dev") === "1" || p.get("devtools") === "1";
    } catch (err) {
      return false;
    }
  }

  function isGameKey(key) {
    return GAME_KEYS.indexOf(key) >= 0;
  }

  function sandboxKey(key) {
    if (!key) return key;
    if (key.indexOf(PREFIX) === 0) return key;
    return PREFIX + key;
  }

  /**
   * Install a localStorage redirect so game keys read/write the sandbox namespace.
   * Returns a handle with raw (real) accessors for Clone / Reset / verification.
   */
  function installSandbox(storage) {
    if (!storage) return null;
    if (root.__RWB_DEV_STORAGE__) return root.__RWB_DEV_STORAGE__;

    var rawGet = storage.getItem.bind(storage);
    var rawSet = storage.setItem.bind(storage);
    var rawRemove = storage.removeItem.bind(storage);
    var rawKey = storage.key ? storage.key.bind(storage) : null;
    var rawClear = storage.clear ? storage.clear.bind(storage) : null;

    function mapKey(key) {
      key = String(key);
      return isGameKey(key) ? sandboxKey(key) : key;
    }

    var handle = {
      prefix: PREFIX,
      checkpointPrefix: CP_PREFIX,
      gameKeys: GAME_KEYS.slice(),
      sandboxKey: sandboxKey,
      isGameKey: isGameKey,
      rawGet: rawGet,
      rawSet: rawSet,
      rawRemove: rawRemove,
      rawKey: rawKey,
      rawClear: rawClear,
      listSandboxKeys: function () {
        var out = [];
        var i;
        var k;
        if (rawKey) {
          for (i = 0; i < storage.length; i++) {
            k = rawKey(i);
            if (k && k.indexOf(PREFIX) === 0) out.push(k);
          }
        } else if (storage instanceof Map || (storage.forEach && storage.keys)) {
          /* Map-backed test storage */
          if (typeof storage.keys === "function") {
            Array.from(storage.keys()).forEach(function (key) {
              if (String(key).indexOf(PREFIX) === 0) out.push(String(key));
            });
          }
        }
        return out;
      },
      snapshotReal: function () {
        var snap = {};
        GAME_KEYS.forEach(function (key) {
          snap[key] = rawGet(key);
        });
        return snap;
      },
      snapshotSandbox: function () {
        var snap = {};
        GAME_KEYS.forEach(function (key) {
          snap[key] = rawGet(sandboxKey(key));
        });
        return snap;
      },
      cloneRealToSandbox: function () {
        var copied = {};
        GAME_KEYS.forEach(function (key) {
          var val = rawGet(key);
          if (val == null) {
            rawRemove(sandboxKey(key));
            copied[key] = null;
          } else {
            rawSet(sandboxKey(key), val);
            copied[key] = true;
          }
        });
        return copied;
      },
      resetSandbox: function () {
        var removed = [];
        /* Wipe known game keys in sandbox + checkpoints. */
        GAME_KEYS.forEach(function (key) {
          var sk = sandboxKey(key);
          if (rawGet(sk) != null) {
            rawRemove(sk);
            removed.push(sk);
          }
        });
        handle.listSandboxKeys().forEach(function (key) {
          if (key.indexOf(CP_PREFIX) === 0 || key.indexOf(PREFIX) === 0) {
            rawRemove(key);
            if (removed.indexOf(key) < 0) removed.push(key);
          }
        });
        return removed;
      },
      realUntouched: function (beforeSnap) {
        var errors = [];
        GAME_KEYS.forEach(function (key) {
          var now = rawGet(key);
          var was = beforeSnap ? beforeSnap[key] : undefined;
          if (beforeSnap) {
            if (now !== was) errors.push(key + " changed (was " + (was == null ? "null" : "set") + ")");
          }
        });
        return { ok: errors.length === 0, errors: errors };
      },
    };

    /* Storage turns property assignments (including functions and installation
       flags) into persistent strings. Keep the redirect on this window only.
       Ignore any stale __rwbSandbox* keys left by the previous bootstrap. */
    Object.defineProperty(root, "localStorage", {
      configurable: true,
      value: new Proxy(storage, {
        get: function (target, prop) {
          if (prop === "getItem") return function (key) { return rawGet(mapKey(key)); };
          if (prop === "setItem") return function (key, value) { rawSet(mapKey(key), value); };
          if (prop === "removeItem") return function (key) { rawRemove(mapKey(key)); };
          if (prop === "clear") return handle.resetSandbox;
          if (prop === "key") return rawKey;
          return target[mapKey(prop)];
        },
        set: function (target, prop, value) {
          rawSet(mapKey(prop), value);
          return true;
        },
        deleteProperty: function (target, prop) {
          rawRemove(mapKey(prop));
          return true;
        },
      }),
    });
    root.__RWB_DEV_STORAGE__ = handle;
    return handle;
  }

  root.__RWB_DEV_PREFIX__ = PREFIX;
  root.__RWB_DEV_CP_PREFIX__ = CP_PREFIX;
  root.__RWB_GAME_KEYS__ = GAME_KEYS.slice();
  root.__RWB_INSTALL_SANDBOX__ = installSandbox;
  root.__RWB_DEV_IS_ACTIVE__ = isActive;

  var active = isActive();
  root.__RWB_DEV_ACTIVE__ = active;

  if (!active) return;

  try {
    if (root.localStorage) installSandbox(root.localStorage);
  } catch (err) {
    console.error("[RWBDev] Storage isolation unavailable", err);
  }
  if (!root.__RWB_DEV_STORAGE__) {
    root.__RWB_DEV_ACTIVE__ = false;
    return;
  }

  /* Inject stylesheet early so the badge/panel paint cleanly. */
  try {
    if (root.document && root.document.head) {
      var link = root.document.createElement("link");
      link.rel = "stylesheet";
      link.href = "dev-tools.css?v=sandbox1";
      link.id = "rwb-dev-tools-css";
      root.document.head.appendChild(link);
    }
  } catch (err) { /* ignore */ }
})(typeof window !== "undefined" ? window : globalThis);
