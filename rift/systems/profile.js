/* M29 - systems/profile.js
 *
 * A player's page: the name and level, the fighting and working figures, the
 * awards, the bazaar, and the three things a reader may do about them.
 *
 * Owns:  profileOf, homeOf, find, awardsOf, bazaarOf, message, bounty, and
 *        the "profileMessage" and "profileBounty" actions.
 * Needs: RC.util, RC.events, RC.items, RC.shops.
 * Exposes: RC.profile.
 *
 * Torn numbers: none. Torn prints a profile's figures and publishes no rule
 * about how they are arranged, so the layout here is ours.
 *
 * Ours, not Torn's:
 *   - The reader's three buttons. Attack opens the city's own Fight Club page,
 *     where fights already live; it is a door, not a second fight engine.
 *     Bounty posts a cash bounty on the target through RC.events.postBounty.
 *     Message writes a line into the target's own log through
 *     RC.events.append. A rival is a row on this save, so both land on that
 *     row and both are local: true delivery between two human players waits
 *     for the online work and nothing here claims it.
 *   - The figures shown for somebody else are the figures their row carries.
 *     A field the row does not carry prints "not published" instead of a
 *     made-up number.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var MIN_BOUNTY = 100;

  function find(s, who) {
    var key = String(who || "").trim().toLowerCase(), i;
    if (!key) return null;
    if (s.player && String(s.player.name || "").toLowerCase() === key) return s.player;
    if (s.player && s.player.id && String(s.player.id) === key) return s.player;
    var rows = (s && s.rivals) || [];
    for (i = 0; i < rows.length; i++) {
      if (!rows[i]) continue;
      if (String(rows[i].name || "").toLowerCase() === key) return rows[i];
      if (String(rows[i].id || "") === key) return rows[i];
    }
    return null;
  }

  /* The award names the city already uses on its own Awards page, plus the
     ones the other systems hand out. */
  var AWARD_NAMES = {
    blooded: "First Blood", thief: "Sticky Fingers", iron: "Iron Addict",
    earner: "Working Class", jailbird: "Jailbird", medic: "Field Medic",
    bust: "Bail Bondsman", mugger: "Street Tax", traveller: "Frequent Flyer",
    trader: "Market Maker", student: "Perpetual Student", rich: "Seven Figures",
    tough: "Hard Target", level: "Climbing", veteran: "City Veteran", bare: "Bare",
    moneybags: "Moneybags", dividend: "Dividend", monopoly: "Monopoly",
    city_slicker: "City Slicker", tendies: "Tendies", stonks: "Stonks",
    bullish: "Bullish", bearish: "Bearish", diamond_hands: "Diamond Hands",
    stock_analyst: "Stock Analyst", resolution: "Resolution", tornication: "Tornication",
    trick_or_treat: "Trick or Treat", torniversary: "Torniversary",
    christmas_in_torn: "Christmas in Torn", mile_high_club: "Mile High Club",
    cascado: "Cascado", tourist: "Tourist", mule: "Mule", souvenir: "Souvenir",
    international: "International", driving_elite: "Driving Elite",
    redline: "Redline", motorhead: "Motorhead", wrecked: "Wrecked",
    checkered_past: "Checkered Past", on_track: "On Track", historian: "Historian",
    hunting_50: "Hunting 50", hunting_75: "Hunting 75", hunting_100: "Hunting 100"
  };

  function awardNameOf(id) {
    var key = String(id), i, j;
    if (RC.awards) {
      var aw = RC.awards.byKey(key);
      if (aw && aw.name) return String(aw.name);
      var leg = RC.awards.LEGACY || [];
      for (i = 0; i < leg.length; i++) if (leg[i].id === key && leg[i].name) return leg[i].name;
    }
    if (Object.prototype.hasOwnProperty.call(AWARD_NAMES, key)) return AWARD_NAMES[key];
    var lists = [];
    if (RC.events && RC.events.AWARDS) lists.push(RC.events.AWARDS);
    if (RC.exchange && RC.exchange.AWARDS) lists.push(RC.exchange.AWARDS);
    if (RC.racing && RC.racing.AWARDS) lists.push(RC.racing.AWARDS);
    if (RC.travel && RC.travel.TRAVEL_AWARDS) lists.push(RC.travel.TRAVEL_AWARDS);
    for (i = 0; i < lists.length; i++) {
      for (j = 0; j < lists[i].length; j++) {
        if (lists[i][j] && String(lists[i][j].id) === key && lists[i][j].name) {
          return String(lists[i][j].name);
        }
      }
    }
    var words = key.replace(/_/g, " ").replace(/\s+/g, " ").trim();
    if (!words) return "Award";
    return words.split(" ").map(function (w) {
      return w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    }).join(" ");
  }

  function awardsOf(row) {
    var list = Array.isArray(row.awards) ? row.awards : [];
    return list.map(function (id) { return { id: String(id), name: awardNameOf(id) }; });
  }

  /* Torn prints a numeric player id in brackets after the name. The save key
     stays internal: the page reads a stable number derived from it, and
     rivals are folded in so no two players share one. */
  function hashText(text) {
    var h = 2166136261, i;
    for (i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
    }
    return h >>> 0;
  }

  function numericId(key) {
    return 1000000 + (hashText(key) % 9000000);
  }

  function publicIdOf(s, row) {
    var rows = [s && s.player].concat((s && s.rivals) || []);
    var taken = {}, i, r, key, n, found = null;
    for (i = 0; i < rows.length; i++) {
      r = rows[i];
      if (!r) continue;
      key = String(r.id != null ? r.id : (r.name || ""));
      n = numericId(key);
      while (taken[n]) n = n >= 9999999 ? 1000000 : n + 1;
      taken[n] = true;
      if (r === row) { found = String(n); break; }
    }
    if (found) return found;
    key = String((row && (row.id != null ? row.id : row.name)) || "");
    return key ? String(numericId(key)) : null;
  }

  function statusLabelOf(row, mine) {
    var raw = String((row && row.status) || "ok").toLowerCase();
    var at = RC.env && RC.env.now ? RC.env.now() : 0;
    if (raw === "hospital" || raw === "in hospital") return "Hospital";
    if (raw === "federal") return "Federal Jail";
    if (raw === "jail" || raw === "prison" || raw === "in jail") return row && row.federal ? "Federal Jail" : "Jail";
    if (row && row.federal === true) return "Federal Jail";
    if (mine || raw === "ok" || raw === "") {
      if (row && (row.jailUntil || 0) > at) return "Jail";
      if (row && (row.hospitalUntil || 0) > at) return "Hospital";
    }
    return "Okay";
  }

  /* The rows a bazaar would sell. A player's bazaar lives on s.bazaar for the
     reader and on the rival row for anybody else. */
  function bazaarOf(s, row) {
    if (row === s.player) {
      return (RC.bazaar && RC.bazaar.listings ? RC.bazaar.listings(s) : []) || [];
    }
    return Array.isArray(row.bazaar) ? row.bazaar.slice() : [];
  }

  function workOf(row) {
    var w = row.work || {};
    return [
      { key: "manual", name: "Manual labour", value: typeof w.manual === "number" ? w.manual : null },
      { key: "intelligence", name: "Intelligence", value: typeof w.intelligence === "number" ? w.intelligence : null },
      { key: "endurance", name: "Endurance", value: typeof w.endurance === "number" ? w.endurance : null }
    ];
  }

  function battleOf(row) {
    var b = row.battle || row.stats || {};
    return [
      { key: "strength", name: "Strength", value: typeof b.strength === "number" ? b.strength : null },
      { key: "defense", name: "Defense", value: typeof b.defense === "number" ? b.defense : null },
      { key: "speed", name: "Speed", value: typeof b.speed === "number" ? b.speed : null },
      { key: "dexterity", name: "Dexterity", value: typeof b.dexterity === "number" ? b.dexterity : null }
    ];
  }

  function skillsOf(row) {
    var sk = row.skills || {};
    var out = [], k;
    for (k in sk) {
      if (!Object.prototype.hasOwnProperty.call(sk, k)) continue;
      out.push({ key: k, name: k.charAt(0).toUpperCase() + k.slice(1), value: typeof sk[k] === "number" ? sk[k] : null });
    }
    return out;
  }

  function jobNameOf(row, mine) {
    var job = row && row.job;
    if (!job) return null;
    if (typeof job === "string") return job;
    if (job.name) return job.name;
    if (mine && job.ladder && RC.jobs && RC.jobs.jobLadder) {
      var ladder = RC.jobs.jobLadder(job.ladder);
      if (ladder && ladder.name) return ladder.name;
    }
    return job.id || null;
  }

  function propertyNameOf(s, row, mine) {
    var id = row && (row.residence || row.property);
    if (!id && mine && s.player) id = s.player.residence || s.player.property;
    if (!id) return null;
    var list = (RC.property && RC.property.PROPERTIES) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return list[i].name;
    }
    if (mine && RC.property && RC.property.residenceRow) {
      var home = RC.property.residenceRow(s);
      return home ? home.name : null;
    }
    return null;
  }

  function lifeCapOf(s, row, mine) {
    if (row && typeof row.lifeCap === "number") return row.lifeCap;
    if (mine && util && typeof util.maxLife === "function") return util.maxLife(s);
    return null;
  }

  function medalsOf(s, row) {
    if (!s || !s.player || row !== s.player || !RC.awards) return [];
    var out = [];
    for (var i = 0; i < RC.awards.MEDALS.length; i++) {
      var m = RC.awards.MEDALS[i];
      if (RC.awards.isEarned(s, m.key)) out.push({ id: m.id, key: m.key, name: m.name, description: m.description, category: m.category });
    }
    return out;
  }
  function honourBarOf(s, row) {
    if (!s || !s.player || row !== s.player) return null;
    var id = s.player.honourBar;
    if (id == null || id === "") return null;
    var a = RC.awards ? RC.awards.byKey(id) : null;
    if (!a && RC.awards) a = RC.awards.byId("honour", id);
    return a ? { id: a.id, key: a.key, name: a.name } : null;
  }

  function profileOf(s, who) {
    var row = find(s, who == null ? (s.player && s.player.name) : who);
    if (!row) return null;
    var mine = row === s.player;
    var stats = row.stats || {};
    return {
      id: publicIdOf(s, row),
      name: row.name || "",
      gender: typeof row.gender === "string" ? row.gender : "",
      honor: typeof row.honor === "string" ? row.honor : "",
      honourBar: honourBarOf(s, row),
      medals: medalsOf(s, row),
      level: typeof row.level === "number" ? row.level : null,
      xp: typeof row.xp === "number" ? row.xp : null,
      life: typeof row.life === "number" ? row.life : null,
      lifeCap: lifeCapOf(s, row, mine),
      property: propertyNameOf(s, row, mine),
      jailUntil: typeof row.jailUntil === "number" ? row.jailUntil : 0,
      hospitalUntil: typeof row.hospitalUntil === "number" ? row.hospitalUntil : 0,
      mine: mine,
      status: row.status || "ok",
      statusLabel: statusLabelOf(row, mine),
      battle: battleOf(row),
      work: workOf(row),
      skills: skillsOf(row),
      awards: awardsOf(row),
      bazaar: bazaarOf(s, row),
      faction: row.faction && row.faction.name ? row.faction.name : (mine && s.faction ? (s.faction.name || null) : null),
      job: jobNameOf(row, mine),
      record: {
        attacks: typeof stats.attacks === "number" ? stats.attacks : null,
        won: typeof stats.won === "number" ? stats.won : null,
        lost: typeof stats.lost === "number" ? stats.lost : null,
        crimes: typeof stats.crimes === "number" ? stats.crimes : null,
        crimeWins: typeof stats.crimeWins === "number" ? stats.crimeWins : null,
        mugs: typeof stats.mugs === "number" ? stats.mugs : null,
        busts: typeof stats.busts === "number" ? stats.busts : null,
        work: typeof stats.work === "number" ? stats.work : null
      }
    };
  }

  /* A line into the other player's log. Local: the row is a rival on this
     save, and the same append the city uses writes it. */
  function message(s, who, text) {
    var row = find(s, who);
    if (!row) throw new util.Fail("There is no player called " + who + ".");
    if (row === (s.player && s.player) || row === s.player) throw new util.Fail("You cannot message yourself.");
    var body = String(text || "").trim().slice(0, 200);
    if (body.length < 2) throw new util.Fail("Write a message first.");
    var from = (s.player && s.player.name) || "A player";
    RC.events.append(row, "note", from + " sent you a message: " + body,
      { from: from, data: { from: from, kind: "message" } });
    return { to: row.name || who, text: body };
  }

  /* Cash on the target's head. The cash leaves the reader at once and the
     target's own log carries the line, through the city's bounty writer. */
  function bounty(s, who, amount) {
    var row = find(s, who);
    if (!row) throw new util.Fail("There is no player called " + who + ".");
    if (row === s.player) throw new util.Fail("You cannot put a bounty on yourself.");
    var n = Math.round(Number(amount) || 0);
    if (!(n >= MIN_BOUNTY)) throw new util.Fail("A bounty is at least " + util.money(MIN_BOUNTY) + ".");
    if ((s.player.cash || 0) < n) throw new util.Fail("You do not have " + util.money(n) + ".");
    s.player.cash -= n;
    var mine = (s.player && s.player.name) || "A player";
    var posted = RC.events.postBounty(row, mine, n);
    RC.events.append(s, "bounty", "You posted a " + util.money(n) + " bounty on " + (row.name || who) + ".",
      { data: { target: row.name || who, amount: n } });
    return { target: row.name || who, amount: n, row: posted };
  }

  /* --------------------------------------------------------------- the Home
     Issue #114: one source for the Home screen. Every figure comes from the
     save, run through the module that owns its rule; the shell draws the
     page and never reads the bundled client for a number. */
  var HOME_STATS = [
    { key: "strength", name: "Strength", note: "Increases the damage of every hit." },
    { key: "defense", name: "Defense", note: "Reduces the damage you take." },
    { key: "speed", name: "Speed", note: "Raises your chance to land a hit." },
    { key: "dexterity", name: "Dexterity", note: "Raises critical hit chance and evasion." }
  ];

  function homeDuration(ms) {
    if (!(ms > 0)) return "ready";
    var s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (h > 0) return h + "h " + m + "m";
    if (m > 0) return m + "m " + (sec < 10 ? "0" : "") + sec + "s";
    return sec + "s";
  }

  function homeStatusOf(row, at) {
    var p = row || {};
    if ((p.jailUntil || 0) > at) return { key: "jail", text: "In jail · " + homeDuration(p.jailUntil - at) };
    if ((p.hospitalUntil || 0) > at) return { key: "hospital", text: "Hospitalised · " + homeDuration(p.hospitalUntil - at) };
    if (p.travel) {
      var until = p.travel.landsAt || p.travel.endsAt || 0;
      return { key: "travel", text: "Travelling · " + homeDuration(until ? until - at : 0) };
    }
    return { key: "", text: "On the street" };
  }

  function homeJobOf(s, row) {
    var job = row && row.job;
    if (!job) return "Unemployed";
    var ladderId = typeof job === "string" ? job : (job.ladder || job.id);
    var idx = typeof job === "object" && job != null && typeof job.idx === "number" ? job.idx :
      (typeof job === "object" && job && typeof job.rank === "number" ? job.rank : 0);
    var api = RC.jobs;
    if (api && typeof api.jobLadder === "function") {
      var L = api.jobLadder(ladderId);
      if (L && L.positions && L.positions[idx]) return L.name + " · " + L.positions[idx].name;
    }
    return jobNameOf(row, true) || "Employed";
  }

  function homeEventsOf(s) {
    var log = Array.isArray(s.eventLog) ? s.eventLog : [];
    var src = log.length ? log : (Array.isArray(s.events) ? s.events : []);
    var copy = src.slice();
    copy.sort(function (a, b) {
      var d = (Number(b && b.at) || 0) - (Number(a && a.at) || 0);
      if (d) return d;
      return String((b && b.id) || "").localeCompare(String((a && a.id) || ""));
    });
    return copy.slice(0, 6).map(function (e, i) {
      return {
        id: (e && e.id) || ("h" + i),
        kind: String((e && (e.type || e.kind)) || "note"),
        text: String((e && e.text) || "")
      };
    });
  }

  function homeOf(s) {
    if (!s || !s.player) return null;
    var p = s.player;
    var at = RC.env && RC.env.now ? RC.env.now() : 0;
    var b = p.battle || {}, st = p.stats || {};
    var status = homeStatusOf(p, at);
    var level = typeof p.level === "number" ? p.level : 1;
    var xp = typeof p.xp === "number" ? p.xp : 0;
    var xpNeed = 80 * Math.pow(level || 1, 1.55);
    try {
      if (RC.travel && typeof RC.travel.xpForLevel === "function") xpNeed = RC.travel.xpForLevel(level);
      else xpNeed = Math.round(xpNeed);
    } catch (e) { xpNeed = Math.round(xpNeed); }
    var battlePower = 0;
    for (var i = 0; i < HOME_STATS.length; i++) battlePower += Number(b[HOME_STATS[i].key]) || 0;
    var maxEnergy = 100, maxNerve = 20, maxHappy = 100, maxLife = Number(p.life) || 0;
    try {
      if (RC.clock && typeof RC.clock.maxEnergy === "function") maxEnergy = RC.clock.maxEnergy(s);
      if (RC.clock && typeof RC.clock.maxNerve === "function") maxNerve = RC.clock.maxNerve(s);
      if (RC.clock && typeof RC.clock.happyBase === "function") maxHappy = RC.clock.happyBase(s);
      if (typeof util.maxLife === "function") maxLife = util.maxLife(s);
    } catch (e2) { /* the save still has the bar's own figure */ }
    var netWorth = Math.round(Number(p.cash) || 0);
    try {
      if (global.__rift && typeof global.__rift.netWorth === "function") {
        var nw = global.__rift.netWorth();
        if (typeof nw === "number" && isFinite(nw)) netWorth = Math.round(nw);
      }
    } catch (e3) { /* wallet is the floor */ }
    var respect = 0;
    try {
      if (RC.faction && typeof RC.faction.respectOf === "function") respect = RC.faction.respectOf(s);
      else if (s.faction && typeof s.faction.respect === "number") respect = s.faction.respect;
      else respect = Number(p.respect) || 0;
    } catch (e4) { respect = Number(p.respect) || 0; }
    var gym = "Premier Fitness";
    try {
      if (RC.gym && typeof RC.gym.gymFor === "function") {
        var g = RC.gym.gymFor(s, "strength");
        if (g && g.name) gym = g.name;
      }
    } catch (e5) { /* keep the default floor */ }
    var battle = HOME_STATS.map(function (row) {
      return { key: row.key, name: row.name, value: Number(b[row.key]) || 0, note: row.note };
    });
    return {
      name: String(p.name || ""),
      level: level,
      statusKey: status.key,
      statusText: status.text,
      job: homeJobOf(s, p),
      district: propertyNameOf(s, p, true) || "Street",
      hasFaction: !!s.faction,
      cash: Math.round(Number(p.cash) || 0),
      netWorth: netWorth,
      battlePower: battlePower,
      merits: Number(p.merits) || 0,
      points: Number(p.points) || 0,
      credits: Number(p.credits) || 0,
      respect: respect,
      xp: xp,
      xpNeed: xpNeed,
      energy: Number(p.energy) || 0,
      maxEnergy: maxEnergy,
      nerve: Number(p.nerve) || 0,
      maxNerve: maxNerve,
      happiness: Number(p.happiness) || 0,
      maxHappiness: maxHappy,
      life: Number(p.life) || 0,
      maxLife: maxLife,
      gym: gym,
      battle: battle,
      record: {
        attacks: Number(st.attacks) || 0,
        won: Number(st.won) || 0,
        lost: Number(st.lost) || 0,
        crimes: Number(st.crimes) || 0,
        crimeWins: Number(st.crimeWins) || 0,
        mugs: Number(st.mugs) || 0,
        busts: Number(st.busts) || 0
      },
      events: homeEventsOf(s)
    };
  }

  RC.actions.register("profileMessage", function (s, body) {
    return message(s, body.to, body.text);
  });
  RC.actions.register("profileBounty", function (s, body) {
    return bounty(s, body.to, body.amount);
  });

  RC.profile = {
    MIN_BOUNTY: MIN_BOUNTY,
    find: find,
    awardsOf: awardsOf,
    bazaarOf: bazaarOf,
    profileOf: profileOf,
    homeOf: homeOf,
    message: message,
    bounty: bounty
  };
})(typeof window !== "undefined" ? window : globalThis);
