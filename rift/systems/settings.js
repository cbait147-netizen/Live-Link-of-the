/* M33 - systems/settings.js
 *
 * The preferences the shell and the fight engine read: General settings,
 * Attack settings and the player's gender and chosen honour. New fields live
 * in DEFAULTS and get(), never in a save-version bump.
 *
 * Owns:  DEFAULTS, GENDERS, get, set, setWeights, setGender, setHonor,
 *        gender, genderLabel, honor, guardPlayer and the three preference
 *        actions (settingsGeneral, settingsAttack, settingsGender).
 * Needs: RC.util, RC.save, RC.actions.
 * Exposes: RC.settings.
 *
 * Torn numbers: none. Torn publishes no settings screen; the preference names
 * and defaults are the ones issue #79 lists.
 *
 * Ours:
 *   - The old theme, language, notification and block-list settings are gone.
 *     A guarded migrate hook drops the dead s.settings key and the old
 *     localStorage["rift.theme"] key from every save that still carries them.
 *   - gender and honor belong on the player. onInit adds them to a fresh
 *     player and the guard fills them on an old row when it is first read.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var DEFAULTS = {
    honorNames: true,
    touchscreenNav: "flyout",
    tempItems: "off",
    defendPrimary: 100,
    defendSecondary: 100,
    defendMelee: 100,
    defendTemporary: 0
  };
  var GENDERS = [
    { id: "male", label: "Male" },
    { id: "female", label: "Female" },
    { id: "enby", label: "Enby" }
  ];
  var WEIGHT_KEYS = { primary: "defendPrimary", secondary: "defendSecondary", melee: "defendMelee", temporary: "defendTemporary" };

  function genderById(id) {
    for (var i = 0; i < GENDERS.length; i++) if (GENDERS[i].id === id) return GENDERS[i];
    return null;
  }

  function guardPlayer(s) {
    if (!s || !s.player) return {};
    var p = s.player;
    if (typeof p.gender !== "string" || (p.gender && !genderById(p.gender))) p.gender = "";
    if (typeof p.honor !== "string") p.honor = "";
    return p;
  }

  function whole(v, label) {
    var n = typeof v === "string" ? (v.trim() === "" ? NaN : Number(v)) : v;
    if (typeof n !== "number" || !isFinite(n) || Math.floor(n) !== n || n < 0 || n > 100) {
      throw new util.Fail(label + " must be a whole number from 0 to 100.");
    }
    return n;
  }

  function weightOr(cfg, key) {
    var v = cfg[key];
    if (typeof v === "string" && /^\d+$/.test(v.trim())) v = Number(v);
    if (typeof v !== "number" || !isFinite(v) || Math.floor(v) !== v || v < 0 || v > 100) {
      cfg[key] = DEFAULTS[key];
    }
    return cfg[key];
  }

  function get(s) {
    guardPlayer(s);
    if (!s.settings || typeof s.settings !== "object") s.settings = {};
    var out = s.settings;
    if (typeof out.honorNames !== "boolean") out.honorNames = DEFAULTS.honorNames;
    if (out.touchscreenNav !== "flyout" && out.touchscreenNav !== "topbar") {
      out.touchscreenNav = DEFAULTS.touchscreenNav;
    }
    if (out.tempItems !== "off" && out.tempItems !== "re-equip") {
      out.tempItems = DEFAULTS.tempItems;
    }
    weightOr(out, "defendPrimary");
    weightOr(out, "defendSecondary");
    weightOr(out, "defendMelee");
    weightOr(out, "defendTemporary");
    return out;
  }

  function set(s, key, value) {
    var cfg = get(s);
    if (key === "honorNames") {
      if (value === true || value === "on" || value === "true") cfg.honorNames = true;
      else if (value === false || value === "off" || value === "false") cfg.honorNames = false;
      else throw new util.Fail("Honor Names is On or Off.");
    } else if (key === "touchscreenNav") {
      if (value !== "flyout" && value !== "topbar") {
        throw new util.Fail("There is no touchscreen navigation called " + value + ".");
      }
      cfg.touchscreenNav = value;
    } else if (key === "tempItems") {
      if (value !== "off" && value !== "re-equip") {
        throw new util.Fail("Temporary Items is Re-equip after fight or Off.");
      }
      cfg.tempItems = value;
    } else {
      throw new util.Fail("There is no setting called " + key + ".");
    }
    return { key: key, value: cfg[key] };
  }

  function weights(s) {
    var cfg = get(s);
    return {
      primary: cfg.defendPrimary,
      secondary: cfg.defendSecondary,
      melee: cfg.defendMelee,
      temporary: cfg.defendTemporary
    };
  }

  function setWeights(s, values) {
    var cfg = get(s), body = values || {}, any = false;
    Object.keys(WEIGHT_KEYS).forEach(function (key) {
      if (body[key] === undefined) return;
      any = true;
      var label = key.charAt(0).toUpperCase() + key.slice(1) + " weapon";
      if (key === "temporary") label = "Temporary item";
      cfg[WEIGHT_KEYS[key]] = whole(body[key], label);
    });
    if (!any) throw new util.Fail("Give at least one weapon weight.");
    return weights(s);
  }

  function setGender(s, value) {
    var p = guardPlayer(s);
    var id = String(value == null ? "" : value).trim().toLowerCase();
    if (!genderById(id)) throw new util.Fail("Choose Male, Female or Enby.");
    p.gender = id;
    return { gender: id, label: genderById(id).label };
  }

  function setHonor(s, name) {
    var p = guardPlayer(s);
    var who = String(name == null ? "" : name).trim();
    if (!who) throw new util.Fail("Choose an honor first.");
    if (who.length > 60) throw new util.Fail("That honor name is too long.");
    p.honor = who;
    return { honor: who };
  }

  function gender(s) { return guardPlayer(s).gender || ""; }
  function genderLabel(s) {
    var g = genderById(gender(s));
    return g ? g.label : "not set";
  }
  function honor(s) { return guardPlayer(s).honor || ""; }

  RC.save.onInit(function (s) {
    if (s && s.player) { guardPlayer(s); get(s); }
  });

  /* Issue #79: the old settings key and its theme picker are dead. Delete
     s.settings only when it carries none of the new preference keys, so an old
     save loses the dead bag while the new preferences survive a reload. Drop
     the old localStorage theme key too; touch nothing else. */
  var LIVE_SETTING_KEYS = ["honorNames", "touchscreenNav", "tempItems",
    "defendPrimary", "defendSecondary", "defendMelee", "defendTemporary"];
  RC.save.onMigrate(function (s) {
    if (s && s.settings && typeof s.settings === "object") {
      var live = LIVE_SETTING_KEYS.some(function (k) { return Object.prototype.hasOwnProperty.call(s.settings, k); });
      if (!live) delete s.settings;
    }
    try { if (global.localStorage) global.localStorage.removeItem("rift.theme"); } catch (e) { /* no store */ }
  });

  RC.actions.register("settingsGeneral", function (s, body) {
    if (body && body.key != null) return set(s, body.key, body.value);
    return { saved: true, settings: get(s) };
  });

  RC.actions.register("settingsAttack", function (s, body) {
    var out = {};
    if (body && body.tempItems !== undefined) {
      out.tempItems = set(s, "tempItems", body.tempItems).value;
    }
    if (body && Object.keys(WEIGHT_KEYS).some(function (key) { return body[key] !== undefined; })) {
      out.weights = setWeights(s, body);
    }
    if (!Object.keys(out).length) throw new util.Fail("Give an attack setting to save.");
    return out;
  });

  RC.actions.register("settingsGender", function (s, body) {
    return setGender(s, body && body.gender);
  });

  RC.settings = {
    DEFAULTS: DEFAULTS,
    GENDERS: GENDERS,
    get: get,
    set: set,
    weights: weights,
    setWeights: setWeights,
    setGender: setGender,
    setHonor: setHonor,
    gender: gender,
    genderLabel: genderLabel,
    honor: honor,
    guardPlayer: guardPlayer
  };
})(typeof window !== "undefined" ? window : globalThis);
