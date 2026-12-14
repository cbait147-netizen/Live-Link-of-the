/* M33 - systems/settings.js
 *
 * The four skins, the notification switch, the block list and the interface
 * language. One place that reads and writes them, and one place that puts the
 * skin on the page.
 *
 * Owns:  THEMES, LANGUAGES, DEFAULTS, get, set, apply, block, unblock,
 *        isBlocked, notifications, language, and the three "settings*" actions.
 * Needs: RC.util only.
 * Exposes: RC.settings.
 *
 * Torn numbers: none. Torn publishes no settings screen, so every row here is
 * ours.
 *
 * Ours, not Torn's:
 *   - The four skins are the ones this city's stylesheet already carries:
 *     Record (the default, no attribute), Neon, Mint and Arcade. The buttons in
 *     the sidebar and this screen write the same <html data-theme> and the same
 *     localStorage key, so the two doors switch one skin.
 *   - The notification switch is read by the shell before it draws the unread
 *     badge. Off means no badge; it never hides a line from the log.
 *   - The block list is this save's own list of names. Nothing is sent and
 *     nothing is filtered out of the city yet: the screen states that.
 *   - The interface language is stored and shown. The screens are English in
 *     this build, and the screen says so instead of pretending to translate.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var THEMES = [
    { id: "heist", label: "Record", note: "Paper, ink and stamps." },
    { id: "neon", label: "Neon", note: "Cold cyan on deep blue." },
    { id: "mint", label: "Mint", note: "Pale green and quiet." },
    { id: "arcade", label: "Arcade", note: "Hard colour, hard edges." }
  ];
  var LANGUAGES = [{ id: "en", label: "English" }, { id: "ar", label: "Arabic" }];
  var DEFAULTS = { theme: "heist", notifications: true, language: "en", blocked: [] };
  var THEME_KEY = "rift.theme";

  function get(s) {
    if (!s.settings || typeof s.settings !== "object") s.settings = {};
    var out = s.settings;
    if (!themeById(out.theme)) out.theme = DEFAULTS.theme;
    if (typeof out.notifications !== "boolean") out.notifications = DEFAULTS.notifications;
    if (!LANGUAGES.some(function (l) { return l.id === out.language; })) out.language = DEFAULTS.language;
    if (!Array.isArray(out.blocked)) out.blocked = [];
    return out;
  }

  function themeById(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return null;
  }

  function set(s, key, value) {
    var cfg = get(s);
    if (key === "theme") {
      if (!themeById(value)) throw new util.Fail("There is no skin called " + value + ".");
      cfg.theme = value;
      apply(s);
    } else if (key === "notifications") {
      cfg.notifications = value === true || value === "on" || value === "true";
    } else if (key === "language") {
      if (!LANGUAGES.some(function (l) { return l.id === value; })) {
        throw new util.Fail("There is no interface language called " + value + ".");
      }
      cfg.language = value;
    } else {
      throw new util.Fail("There is no setting called " + key + ".");
    }
    return { key: key, value: cfg[key] };
  }

  /* The skin on the page. Record is the sheet with no attribute. The key is the
     same one the sidebar's buttons write. */
  function apply(s) {
    var cfg = get(s), name = cfg.theme;
    var root = global.document && global.document.documentElement;
    if (root && root.setAttribute) {
      if (name === "heist") { if (root.removeAttribute) root.removeAttribute("data-theme"); }
      else root.setAttribute("data-theme", name);
    }
    try { if (global.localStorage) global.localStorage.setItem(THEME_KEY, name); } catch (e) { /* no store */ }
    return name;
  }

  function block(s, name) {
    var cfg = get(s), who = String(name || "").trim();
    if (who.length < 2) throw new util.Fail("Name somebody to block.");
    if (cfg.blocked.indexOf(who) > -1) throw new util.Fail(who + " is already on the list.");
    cfg.blocked.push(who);
    return cfg.blocked.slice();
  }

  function unblock(s, name) {
    var cfg = get(s), who = String(name || "").trim();
    var at = cfg.blocked.indexOf(who);
    if (at < 0) throw new util.Fail(who + " is not on the list.");
    cfg.blocked.splice(at, 1);
    return cfg.blocked.slice();
  }

  function isBlocked(s, name) {
    return get(s).blocked.indexOf(String(name || "").trim()) > -1;
  }

  function notifications(s) { return get(s).notifications; }
  function language(s) { return get(s).language; }

  RC.actions.register("settingsSet", function (s, body) {
    return set(s, body.key, body.value);
  });
  RC.actions.register("settingsBlock", function (s, body) { return block(s, body.name); });
  RC.actions.register("settingsUnblock", function (s, body) { return unblock(s, body.name); });

  RC.settings = {
    THEMES: THEMES,
    LANGUAGES: LANGUAGES,
    DEFAULTS: DEFAULTS,
    THEME_KEY: THEME_KEY,
    get: get,
    set: set,
    apply: apply,
    block: block,
    unblock: unblock,
    isBlocked: isBlocked,
    notifications: notifications,
    language: language,
    themeById: themeById
  };
})(typeof window !== "undefined" ? window : globalThis);
