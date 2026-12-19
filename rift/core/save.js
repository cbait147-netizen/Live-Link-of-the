/* M2 - core/save.js
 *
 * The save ladder and the state holder. One key, one migration ladder, one
 * place where a module adds its own slice to a fresh game.
 *
 * Owns:  SAVE_KEY, SAVE_KEY_V2, SAVE_VERSION, state, setState, newGame,
 *        migrate, load, save, reset, onInit, onMigrate, dropItem, newId.
 * Needs: RC.util only (for the Fail type and money formatting in messages).
 * Exposes: RC.save. Every later module registers an onInit hook to add its
 *          own save fields, so this file never names a system.
 *
 * Torn has no save format to copy here; this is our own storage contract and
 * the plan says so. Source for the fields themselves is each system's module.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var SAVE_KEY = "riftcity.save.v3";
  var SAVE_KEY_V2 = "riftcity.save.v2";
  var SAVE_KEY_BACKUP = "riftcity.save.v2.backup";
  var SAVE_KEY_BACKUP_V3 = "riftcity.save.v3.backup";
  var SAVE_KEY_PAGE = "riftcity.page";
  var SAVE_VERSION = 5;

  var state = null;
  var initHooks = [];
  var migrateHooks = [];

  /* ------------------------------------------------------------- registration
     A system module calls RC.save.onInit(fn) once at load time. fn receives a
     fresh state and adds whatever it owns (gym counters, faction respect, a
     daily limit). Same for onMigrate(fn): fn(s, fromVersion) lifts an older
     save. Neither is called before the module that registered it has loaded,
     because a fresh game is only built at boot.
  */
  /* A player's own id, made once and kept for good. Torn gives every player an
     id; this city has one player, but a lease names two sides by id, so the
     player needs one from their first moment. */
  function newId() { return RC.env.newId("p"); }

  function onInit(fn) { initHooks.push(fn); return fn; }
  function onMigrate(fn) { migrateHooks.push(fn); return fn; }

  /* The hooks lift a system out of an old save. They run inside the version
     ladder and on every load, so a hook must guard itself: a save it has
     already lifted is left alone. A hook returns the save it was given. */
  function runMigrateHooks(s, from) {
    for (var i = 0; i < migrateHooks.length; i++) {
      try { migrateHooks[i](s, from); } catch (e) { if (global.console) console.error("migrate hook " + i + " failed", e); }
    }
    return s;
  }

  /* ---------------------------------------------------------------- new game
     The base player is what every system expects to find: the four battle
     stats, the bars, the wallet and the empty containers. A system's own
     fields come from its onInit hook, never from here.
  */
  function baseState() {
    return {
      saveVersion: SAVE_VERSION,
      player: {
        id: null,
        name: "",
        gender: "",
        honor: "",
        level: 1,
        xp: 0,
        cash: 2500,
        energy: 100,
        nerve: 20,
        happiness: 500,
        life: 112,
        battle: { strength: 10, defense: 10, speed: 10, dexterity: 10 },
        equipped: { weapon: "knife", armor: null },
        equipSlots: { primary: null, secondary: null, melee: null, temporary: null, helmet: null, chest: null, hands: null, legs: null, feet: null },
        pieces: {},
        inventory: [{ id: "knife", qty: 1, at: 0, rowId: null }, { id: "sfak", qty: 1, at: 0, rowId: null }],
        job: null,
        jobPoints: 5,
        jobAcc: 0,
        work: { manual: 0, intelligence: 0, endurance: 0 },
        education: null,
        courses: [],
        eduPerk: 0,
        owned: [{ propertyId: "shack", upgrades: [], upkeepOwed: 0, since: 0 }],
        residence: "shack",
        property: "shack",
        ownedProperty: "shack",
        upkeepDay: 0,
        faction: null,
        respect: 0,
        chain: 0,
        chainUntil: 0,
        travel: null,
        jailUntil: 0,
        hospitalUntil: 0,
        smoke: 0,
        bustUntil: 0,
        reviveUntil: 0,
        merits: 1,
        meritSpent: {},
        points: 0,
        credits: 0,
        crimeXp: 0,
        gyms: ["premier"],
        gymExp: 0,
        donator: false,
        consumeAt: {},
        addiction: {},
        skills: { revive: 0, spy: 0, bust: 0, craft: 0 },
        awards: [],
        counters: {},
        flags: {},
        honourBar: null,
        /* M42: books. RC.books.state() keeps this shape and fills it in. */
        books: {
          owned: {},
          reading: null,
          last: null,
          lastEffect: null,
          chance: 0.60,
          months: 0,
          freeResets: 0,
          capacity: 0,
          finds: [],
          findDay: null,
          prize: null,
          grantedAt: null,
          prizeYear: null
        },
        happyQuarter: 0,
        crimeSkill: 0,
        crimeSkillBy: {},
        crimeStats: {},
        crimeUniques: {},
        crimeApproach: {},
        crimeLedger: {},
        crimeJobs: [],
        crimeStock: {},
        crimeStore: { open: false, takings: 0 },
        crimeSites: [],
        crimeAddresses: 0,
        crimeWaste: [2, 2, 3, 1, 0],
        graffiti: {},
        hustle: { audience: 0, until: 0 },
        forgery: { project: null, step: 0, steps: 3 },
        jailRecord: { last: 0, count: 0, prints: 0 },
        stats: { attacks: 0, won: 0, lost: 0, crimes: 0, crimeWins: 0, mugs: 0, busts: 0, trains: 0, work: 0, jailed: 0, meds: 0, travelled: 0, sold: 0 }
      },
      mission: { idx: 0, progress: 0 },
      rivals: [],
      targets: [],
      prisoners: [],
      listings: [],
      events: [],
      news: [],
      hof: [],
      market: {},
      destStock: {},
      merc: { coins: 0, sets: 0, gear: [], made: {}, equipped: { long: null, short: null, melee: null, coat: null, helmet: null, chest: null, gloves: null, boots: null, trousers: null } },
      lastTick: RC.env.now(),
      targetsAt: 0,
      prisonersAt: 0
    };
  }

  function newGame() {
    var s = baseState();
    for (var i = 0; i < initHooks.length; i++) {
      try { initHooks[i](s); } catch (e) { if (global.console) console.error("init hook " + i + " failed", e); }
    }
    // A fresh game is born with an id, not given one by a later load.
    if (!s.player.id) s.player.id = newId();
    if (typeof s._prevTick !== "number") s._prevTick = s.lastTick;
    shape(s, RC.env.now());
    return s;
  }

  /* ---------------------------------------------------------------- shapes
     The v5 shapes: every inventory row has its own rowId so part of a stack
     can be sold on its own, every equip slot holds a piece serial instead of
     an item id, and every market listing is a contract with a seller. Every
     step is idempotent: a row that already has the field is left alone. */
  function shapeInv(s, now) {
    var p = s.player, inv = p.inventory || (p.inventory = []);
    for (var i = 0; i < inv.length; i++) {
      var row = inv[i];
      if (!row || row.id == null) continue;
      if (typeof row.qty !== "number") row.qty = 1;
      if (!row.rowId) row.rowId = RC.env.newId("row");
      if (typeof row.at !== "number") row.at = now;
    }
  }

  function shapePieces(s) {
    var p = s.player;
    p.pieces = p.pieces || {};
    var slots = p.equipSlots;
    if (!slots || typeof slots !== "object") return;
    for (var k in slots) {
      if (!Object.prototype.hasOwnProperty.call(slots, k)) continue;
      var v = slots[k];
      if (typeof v !== "string" || !v) continue;
      if (p.pieces[v]) continue;
      var piece = { serial: RC.env.newId("pc"), id: v, roll: 0, base: 0 };
      p.pieces[piece.serial] = piece;
      slots[k] = piece.serial;
    }
  }

  function shapeListings(s) {
    var list = s.listings || (s.listings = []);
    for (var i = 0; i < list.length; i++) {
      var l = list[i];
      if (!l) continue;
      if (l.listingId == null) l.listingId = l.id || RC.env.newId("l");
      if (l.id !== undefined) delete l.id;
      if (l.sellerId == null) l.sellerId = l.mine ? s.player.id : ("npc_" + l.listingId);
      /* The page reads createdAt and the module reads at: both carry the real
         time, and a listing with no time is stamped now, never left blank. */
      if (typeof l.at !== "number") l.at = typeof l.createdAt === "number" ? l.createdAt : RC.env.now();
      if (typeof l.createdAt !== "number") l.createdAt = l.at;
    }
  }

  function shape(s, now) {
    if (!s || !s.player) return s;
    shapeInv(s, now == null ? RC.env.now() : now);
    shapePieces(s);
    shapeListings(s);
    return s;
  }

  /* ---------------------------------------------------------------- migration
     The ladder is walked in order: a v2 save becomes v3 once, is written back
     as v3, and the old key is dropped. Nothing in an old save is discarded
     except the systems the removal list names.
  */
  function migrate(s) {
    if (!s || !s.player) return s;
    var from = s.saveVersion || 2;
    var p = s.player;

    if (from < 3) {
      if (typeof p.crimeXp !== "number") p.crimeXp = 0;
      if (!p.consumeAt || typeof p.consumeAt !== "object") p.consumeAt = {};
      if (!p.addiction || typeof p.addiction !== "object") p.addiction = {};
      if (typeof p.donator !== "boolean") p.donator = false;
      if (!Array.isArray(p.gyms)) p.gyms = [];
      if (typeof p.gymExp !== "number") p.gymExp = 0;
      if (!p.equipSlots || typeof p.equipSlots !== "object") {
        p.equipSlots = { primary: null, secondary: null, melee: null, temporary: null, helmet: null, chest: null, hands: null, legs: null, feet: null };
      }
      if (typeof p.happyQuarter !== "number") p.happyQuarter = 0;
      if (!p.skills || typeof p.skills !== "object") p.skills = { revive: 0, spy: 0, bust: 0, craft: 0 };
      if (!p.meritSpent || typeof p.meritSpent !== "object") p.meritSpent = {};
      s.saveVersion = 3;
      s.migratedAt = RC.env.now();
    }

    // v4 gives the player an id. One save, one id: a save that already has one
    // keeps it, so a lease that names this player still names them after the
    // lift.
    if (from < 4) {
      if (!p.id) p.id = newId();
      s.saveVersion = 4;
      s.migratedAt = RC.env.now();
    }

    // v5: a row id on every bag row, a serial on every equipped piece, and the
    // market's own listing shape. Old item ids and listing ids are lifted, not
    // dropped.
    if (from < 5) {
      shape(s, RC.env.now());
      s.saveVersion = 5;
      s.migratedAt = RC.env.now();
    }

    runMigrateHooks(s, from);
    return s;
  }

  /* ------------------------------------------------------------ dead systems
     The removal list is applied once per save: industry, bank loans and the
     recovery suite leave no trace. Names come from the plan page, not from a
     guess, and a system that still exists keeps its key.
  */
  function stripRemoved(s) {
    var dirty = false;
    if (s.industry) { delete s.industry; dirty = true; }
    if (s.bank) {
      if (s.bank.score !== undefined) { delete s.bank.score; dirty = true; }
      if (s.bank.loans) { delete s.bank.loans; dirty = true; }
      if (s.bank.contacts) { delete s.bank.contacts; dirty = true; }
    }
    if (s.player && s.player.upgrades) { delete s.player.upgrades; dirty = true; }
    if (s.player) {
      if (s.player.tokens !== undefined) { delete s.player.tokens; dirty = true; }
      if (s.player.tokenDay !== undefined) { delete s.player.tokenDay; dirty = true; }
      /* M42: the old private travel book is lifted into books.reading by the
         books migrate hook, then the old key is removed here. */
      if (s.player.travelBook !== undefined) { delete s.player.travelBook; dirty = true; }
    }
    return dirty;
  }

  /* ------------------------------------------------------------- item filter
     A save that still holds an item the catalogue dropped loses the row, the
     equipped slot and any listing of it. The catalogue is asked, never assumed.
  */
  function dropItem(s, exists) {
    var p = s.player;
    if (p.inventory) p.inventory = p.inventory.filter(function (row) { return row && exists(row.id); });
    if (p.equipped) {
      if (p.equipped.weapon && !exists(p.equipped.weapon)) p.equipped.weapon = null;
      if (p.equipped.armor && !exists(p.equipped.armor)) p.equipped.armor = null;
    }
    if (p.equipSlots) {
      for (var slot in p.equipSlots) {
        if (p.equipSlots[slot] && !exists(p.equipSlots[slot])) p.equipSlots[slot] = null;
      }
    }
    if (s.listings) s.listings = s.listings.filter(function (l) { return l && exists(l.id); });
  }

  /* ------------------------------------------------------------------ storage */
  /* A reset is a wipe, not a migration. Every key the ladder, the backup and
     the last screen have ever written leave together, so an older save cannot
     come back through the v2 fallback in load(). */
  function clearStorage() {
    var keys = [SAVE_KEY, SAVE_KEY_V2, SAVE_KEY_BACKUP, SAVE_KEY_BACKUP_V3, SAVE_KEY_PAGE];
    for (var i = 0; i < keys.length; i++) {
      try { global.localStorage.removeItem(keys[i]); } catch (e) {}
    }
  }

  /* ?reset=1 on the URL asks for that wipe before the first read, which is the
     only point where the old save could still be picked up. */
  function resetAsked() {
    try {
      return /[?&]reset=1/.test((global.location && global.location.search) || "");
    } catch (e) {
      return false;
    }
  }

  function load() {
    try {
      if (resetAsked()) { clearStorage(); return null; }
      var raw = global.localStorage.getItem(SAVE_KEY), fromOld = false, backupKey = SAVE_KEY_BACKUP_V3;
      if (!raw) {
        raw = global.localStorage.getItem(SAVE_KEY_V2);
        fromOld = !!raw;
        backupKey = SAVE_KEY_BACKUP;
      }
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.player) return null;
      // Keep the text as it arrived on the key the player travelled from, before
      // any hook lifts it and before this load writes over it. The backup is
      // written once and never removed, so a bad lift still has the original to
      // read.
      try { if (!global.localStorage.getItem(backupKey)) global.localStorage.setItem(backupKey, raw); } catch (e) {}
      if (fromOld || !s.saveVersion || s.saveVersion < SAVE_VERSION) {
        migrate(s);
        save(s);
        if (fromOld) { try { global.localStorage.removeItem(SAVE_KEY_V2); } catch (e) {} }
      }
      // The ladder above only runs for an old save. A hook that lifts a removed
      // system has to run on a save that is already current, so every load runs
      // the hooks once and writes the result back: the next load reads a save
      // that is already clean, and the guard inside each hook does nothing.
      runMigrateHooks(s, s.saveVersion || SAVE_VERSION);
      save(s);
      if (stripRemoved(s)) save(s);
      return s;
    } catch (e) {
      return null;
    }
  }

  function save(s) {
    try { global.localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) {}
  }

  function reset() {
    clearStorage();
    state = newGame();
    save(state);
    return state;
  }

  function getState() { return state; }
  function setState(s) { state = s; return state; }

  /* ----------------------------------------------------------------- exports */
  RC.save = {
    SAVE_KEY: SAVE_KEY,
    SAVE_KEY_V2: SAVE_KEY_V2,
    SAVE_KEY_BACKUP: SAVE_KEY_BACKUP,
    SAVE_KEY_BACKUP_V3: SAVE_KEY_BACKUP_V3,
    SAVE_KEY_PAGE: SAVE_KEY_PAGE,
    SAVE_VERSION: SAVE_VERSION,
    newId: newId,
    shape: shape,
    onInit: onInit,
    onMigrate: onMigrate,
    runMigrateHooks: runMigrateHooks,
    newGame: newGame,
    migrate: migrate,
    stripRemoved: stripRemoved,
    dropItem: dropItem,
    load: load,
    save: save,
    reset: reset,
    state: getState,
    setState: setState
  };
})(typeof window !== "undefined" ? window : globalThis);
