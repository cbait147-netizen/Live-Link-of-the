/* M45 - systems/cityhall.js
 *
 * City Hall: the city's fourteen statistic panels, the daily snapshot row
 * behind them, and the daily series drawn from the city's own event log.
 *
 * Owns:  PANELS, PERIODS, CHARTS, dayKey, figures, ensure, snapshot, series.
 * Needs: RC.util, RC.env, RC.clock, RC.items, RC.places,
 *        RC.pointsMarket, RC.property, RC.jobs, RC.travel, RC.bounty,
 *        RC.crimes, RC.messages, RC.forum, RC.racing, RC.exchange.
 * Exposes: RC.cityHall.
 *
 * Torn publishes the page as a daily snapshot of the city's own figures.
 * Every figure here is read from the module that owns it, and the log is the
 * only history this city keeps.
 *
 * Ours:
 *   - The snapshot lives at s.cityHall = { day, at, figures }, written by the
 *     first open of a day and frozen until the next day.
 *   - The graph is live and reads s.eventLog one point per day. Its sixteen
 *     series cover the fifteen types the log writes, plus one that counts
 *     every line.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  function list(v) { return Array.isArray(v) ? v : []; }
  function obj(v) { return v && typeof v === "object" ? v : {}; }
  function count(v) { return list(v).length; }
  function number(v) { return Number(v) || 0; }
  function sum(rows, pick) {
    var total = 0, i;
    rows = list(rows);
    for (i = 0; i < rows.length; i++) total += number(pick(rows[i]));
    return total;
  }
  function logCount(types) {
    return function (s) {
      var rows = list(s.eventLog), want = types == null ? null : types, n = 0, i;
      for (i = 0; i < rows.length; i++) {
        if (!rows[i]) continue;
        if (!want || want.indexOf(rows[i].type) >= 0) n++;
      }
      return n;
    };
  }
  function inBed(until) {
    return function (s) { return (number(s.player && s.player[until])) > RC.env.now() ? "Yes" : "No"; };
  }
  function money(n) { return Number(n) || 0; }

  var PANELS = [
    {
      id: "citizen",
      name: "Citizen statistics",
      caption: "Who lives here, and how high the best of them has climbed.",
      rows: [
        { key: "citizens", label: "Citizens in Rift City", read: function (s) { return 1 + count(s.rivals); } },
        { key: "made", label: "Citizens the city made", read: function (s) { return count(s.rivals); } },
        { key: "top", label: "Highest level in the city", read: function (s) {
          var top = number(s.player && s.player.level), rows = list(s.rivals), i;
          for (i = 0; i < rows.length; i++) if (rows[i] && number(rows[i].level) > top) top = number(rows[i].level);
          return top;
        } }
      ]
    },
    {
      id: "item",
      name: "Item statistics",
      caption: "What the shelves hold, what your bag holds, and what the streets have given up.",
      rows: [
        { key: "kinds", label: "Item kinds in the shops", read: function () {
          return RC.items && RC.items.CITY ? Object.keys(RC.items.CITY).length : 0;
        } },
        { key: "placeKinds", label: "Item kinds the places sell", read: function () {
          return RC.places && RC.places.ITEMS ? Object.keys(RC.places.ITEMS).length : 0;
        } },
        { key: "bag", label: "Items in your bag", read: function (s) {
          return sum(s.player && s.player.inventory, function (r) { return r && r.qty; });
        } },
        { key: "dump", label: "Items in the dump", read: function (s) {
          return list(s.places && s.places.dump).length;
        } },
        { key: "finds", label: "Items found on the city map", read: function (s) {
          return list(s.player && s.player.books && s.player.books.finds).length;
        } },
        { key: "sold", label: "Items sold", read: function (s) {
          return number(s.player && s.player.stats && s.player.stats.sold);
        } }
      ]
    },
    {
      id: "trading",
      name: "Trading statistics",
      caption: "What is for sale in the city tonight, and how much of it changed hands.",
      rows: [
        { key: "market", label: "Market listings", read: function (s) { return count(s.listings); } },
        { key: "stalls", label: "Bazaar stalls", read: function (s) {
          return list(s.bazaar && s.bazaar.listings).length;
        } },
        { key: "orders", label: "Points market orders", read: function (s) {
          return list(s.pointsMarket && s.pointsMarket.orders).length;
        } },
        { key: "trades", label: "Trades accepted", read: logCount(["trade"]) },
        { key: "bought", label: "Bazaar purchases", read: logCount(["bazaar"]) }
      ]
    },
    {
      id: "currency",
      name: "Currency statistics",
      caption: "Every dollar and every point the city can account for in your name.",
      rows: [
        { key: "cash", label: "Cash on hand", money: true, read: function (s) { return number(s.player && s.player.cash); } },
        { key: "bank", label: "In the bank", money: true, read: function (s) {
          return number(s.bank && s.bank.balance);
        } },
        { key: "points", label: "Points held", read: function (s) { return number(s.player && s.player.points); } },
        { key: "merits", label: "Merits", read: function (s) { return number(s.player && s.player.merits); } },
        { key: "credits", label: "Credits", read: function (s) { return number(s.player && s.player.credits); } },
        { key: "property", label: "Property value", money: true, read: function (s) {
          var rows = list(RC.property && RC.property.PROPERTIES), owned = list(s.player && s.player.owned), total = 0, i, j, row;
          for (i = 0; i < owned.length; i++) {
            if (!owned[i]) continue;
            for (j = 0; j < rows.length; j++) {
              if (rows[j] && rows[j].id === owned[i].propertyId) { total += number(rows[j].value); break; }
            }
          }
          return total;
        } },
        { key: "bagWorth", label: "What your bag is worth", money: true, read: function (s) {
          var inv = list(s.player && s.player.inventory), total = 0, i, item;
          for (i = 0; i < inv.length; i++) {
            if (!inv[i]) continue;
            item = RC.items && RC.items.itemById ? RC.items.itemById(inv[i].id) : null;
            if (!item && RC.items && RC.items.CITY) item = RC.items.CITY[inv[i].id];
            total += number(inv[i].qty) * number(item && item.price);
          }
          return total;
        } }
      ]
    },
    {
      id: "attacking",
      name: "Attacking statistics",
      caption: "What your fists have done, and what they have cost you.",
      rows: [
        { key: "attacks", label: "Attacks made", read: function (s) { return number(s.player && s.player.stats && s.player.stats.attacks); } },
        { key: "won", label: "Attacks won", read: function (s) { return number(s.player && s.player.stats && s.player.stats.won); } },
        { key: "lost", label: "Attacks lost", read: function (s) { return number(s.player && s.player.stats && s.player.stats.lost); } },
        { key: "mugs", label: "Mugs", read: function (s) { return number(s.player && s.player.stats && s.player.stats.mugs); } },
        { key: "escapes", label: "Escapes", read: logCount(["escape"]) },
        { key: "bare", label: "Hits taken without armour", read: function (s) { return number(s.player && s.player.stats && s.player.stats.bare); } },
        { key: "respect", label: "Respect", read: function (s) { return number(s.player && s.player.respect); } },
        { key: "chain", label: "Chain", read: function (s) { return number(s.player && s.player.chain); } },
        { key: "targets", label: "Targets on your list", read: function (s) { return count(s.targets); } }
      ]
    },
    {
      id: "job",
      name: "Job statistics",
      caption: "The shift you hold, and the three working stats it pays into.",
      rows: [
        { key: "job", label: "Your job", read: function (s) {
          var pos = RC.jobs && RC.jobs.currentPosition ? RC.jobs.currentPosition(s) : null;
          return pos && pos.name ? pos.name : "Unemployed";
        } },
        { key: "shifts", label: "Shifts worked", read: function (s) { return number(s.player && s.player.stats && s.player.stats.work); } },
        { key: "jobPoints", label: "Job points", read: function (s) { return number(s.player && s.player.jobPoints); } },
        { key: "manual", label: "Manual", read: function (s) { return number(s.player && s.player.work && s.player.work.manual); } },
        { key: "intelligence", label: "Intelligence", read: function (s) { return number(s.player && s.player.work && s.player.work.intelligence); } },
        { key: "endurance", label: "Endurance", read: function (s) { return number(s.player && s.player.work && s.player.work.endurance); } },
        { key: "ladders", label: "Job ladders in the city", read: function () {
          return RC.jobs && RC.jobs.JOB_LADDERS ? RC.jobs.JOB_LADDERS.length : 0;
        } }
      ]
    },
    {
      id: "jail",
      name: "Jail statistics",
      caption: "The cells, the busts, and the nights you spent behind the door.",
      rows: [
        { key: "jailed", label: "Times jailed", read: function (s) { return number(s.player && s.player.stats && s.player.stats.jailed); } },
        { key: "busts", label: "Jail busts", read: function (s) { return number(s.player && s.player.stats && s.player.stats.busts); } },
        { key: "inside", label: "In a cell right now", read: inBed("jailUntil") },
        { key: "smuggled", label: "Smuggling lines", read: logCount(["smuggle"]) },
        { key: "bustSkill", label: "Bust skill", read: function (s) { return number(s.player && s.player.skills && s.player.skills.bust); } }
      ]
    },
    {
      id: "hospital",
      name: "Hospital statistics",
      caption: "The beds you took, and what it took to leave them.",
      rows: [
        { key: "meds", label: "Medicines used", read: function (s) { return number(s.player && s.player.stats && s.player.stats.meds); } },
        { key: "inBed", label: "In a bed right now", read: inBed("hospitalUntil") },
        { key: "revives", label: "Revives learned", read: function (s) { return number(s.player && s.player.skills && s.player.skills.revive); } }
      ]
    },
    {
      id: "drug",
      name: "Drug statistics",
      caption: "What you swallowed, and what it left behind.",
      rows: [
        { key: "taken", label: "Drugs taken", read: function (s) { return number(s.player && s.player.drugsTaken); } },
        { key: "addicted", label: "Addictions carried", read: function (s) { return Object.keys(obj(s.player && s.player.addiction)).length; } },
        { key: "drugLines", label: "Drug lines in the log", read: logCount(["drug"]) }
      ]
    },
    {
      id: "travel",
      name: "Travel statistics",
      caption: "The flights you took and the bag you brought back.",
      rows: [
        { key: "trips", label: "Trips taken", read: function (s) { return number(s.player && s.player.stats && s.player.stats.travelled); } },
        { key: "dests", label: "Destinations on the timetable", read: function () {
          return RC.travel && RC.travel.DESTS ? RC.travel.DESTS.length : 0;
        } },
        { key: "abroad", label: "Abroad right now", read: function (s) {
          var t = s.player && s.player.travel;
          if (!t || !t.to) return "No";
          var dest = RC.travel && RC.travel.destById ? RC.travel.destById(t.to) : null;
          return dest && dest.name ? dest.name : t.to;
        } },
        { key: "travelBag", label: "Rows in your travel bag", read: function (s) {
          return list(s.player && s.player.travelBag).length;
        } }
      ]
    },
    {
      id: "bounty",
      name: "Bounty statistics",
      caption: "The price on a head, and who paid it.",
      rows: [
        { key: "board", label: "Bounties on the board", read: function (s) { return list(s.bountyBoard).length; } },
        { key: "open", label: "Open right now", read: function (s) {
          return RC.bounty && RC.bounty.open ? RC.bounty.open(s).length : 0;
        } },
        { key: "money", label: "Money placed on bounties", money: true, read: function (s) {
          return sum(s.bountyBoard, function (b) { return b && b.amount; });
        } },
        { key: "claimed", label: "Bounties you claimed", read: function (s) {
          return list(s.bountyBoard).filter(function (b) { return b && b.claimed; }).length;
        } },
        { key: "bountyLines", label: "Bounty lines in the log", read: logCount(["bounty"]) }
      ]
    },
    {
      id: "crime",
      name: "Crime statistics",
      caption: "The crimes you ran, what they paid, and the nerve you spent.",
      rows: [
        { key: "crimes", label: "Crimes the city logged", read: logCount(["crime", "theft"]) },
        { key: "crimeKinds", label: "Crime types in the city", read: function () {
          return RC.crimes && RC.crimes.CRIMES ? RC.crimes.CRIMES.length : 0;
        } },
        { key: "earnings", label: "Crime earnings counted", money: true, read: function (s) {
          return number(s.places && s.places.crimeEarnings);
        } },
        { key: "crimeWon", label: "Your crimes won", read: function (s) { return number(s.player && s.player.stats && s.player.stats.crimeWins); } },
        { key: "crimeXp", label: "Crime experience", read: function (s) { return number(s.player && s.player.crimeXp); } },
        { key: "crimeSkill", label: "Crime skill", read: function (s) {
          return RC.crimes && RC.crimes.crimeSkillOf ? RC.crimes.crimeSkillOf(s, "search_for_cash") : number(s.player && s.player.crimeSkill);
        } },
        { key: "crimeChain", label: "Crime chain", read: function (s) { return number(s.player && s.player.crimeChain); } },
        { key: "nerve", label: "Nerve", read: function (s) { return number(s.player && s.player.nerve); } }
      ]
    },
    {
      id: "communication",
      name: "Communication statistics",
      caption: "The letters, the forum and the paper, counted.",
      rows: [
        { key: "sent", label: "Letters sent", read: function (s) {
          return list(s.mail && s.mail.sent).length;
        } },
        { key: "received", label: "Letters received", read: function (s) {
          return list(s.mail && s.mail.inbox).length;
        } },
        { key: "unread", label: "Unread letters", read: function (s) {
          return RC.messages && RC.messages.unread ? RC.messages.unread(s) : 0;
        } },
        { key: "threads", label: "Forum threads", read: function (s) {
          return list(s.forum && s.forum.threads).length;
        } },
        { key: "replies", label: "Forum replies", read: function (s) {
          return sum(s.forum && s.forum.threads, function (t) { return t && list(t.replies).length; });
        } },
        { key: "karma", label: "Forum karma", read: function (s) {
          var book = obj(s.forum && s.forum.karma), keys = Object.keys(book), total = 0, i;
          for (i = 0; i < keys.length; i++) total += number(book[keys[i]]);
          return total;
        } },
        { key: "stories", label: "Stories in the paper", read: function (s) { return count(s.news); } }
      ]
    },
    {
      id: "other",
      name: "Other statistics",
      caption: "Everything else the city keeps a count of.",
      rows: [
        { key: "logLines", label: "Lines the city logged", read: function (s) { return list(s.eventLog).length; } },
        { key: "awards", label: "Awards earned", read: function (s) { return list(s.player && s.player.awards).length; } },
        { key: "gymSessions", label: "Gym sessions", read: function (s) { return number(s.player && s.player.stats && s.player.stats.trains); } },
        { key: "gymExp", label: "Gym EXP", read: function (s) { return number(s.player && s.player.gymExp); } },
        { key: "courses", label: "Courses completed", read: function (s) { return list(s.player && s.player.courses).length; } },
        { key: "properties", label: "Properties owned", read: function (s) { return list(s.player && s.player.owned).length; } },
        { key: "races", label: "Races run", read: function (s) { return number(s.racing && s.racing.races); } },
        { key: "raceWins", label: "Races won", read: function (s) { return number(s.racing && s.racing.wins); } },
        { key: "exchangeSales", label: "Exchange sales", read: function (s) {
          return number(s.stocks && s.stocks.stats && s.stocks.stats.sales);
        } },
        { key: "mercCoins", label: "Mercenary coins", read: function (s) { return number(s.merc && s.merc.coins); } }
      ]
    }
  ];

  var PERIODS = [
    { id: "1", label: "1 month", days: 30 },
    { id: "3", label: "3 months", days: 90 },
    { id: "6", label: "6 months", days: 182 },
    { id: "12", label: "1 year", days: 365 },
    { id: "36", label: "3 years", days: 1095 },
    { id: "60", label: "5 years", days: 1825 },
    { id: "120", label: "10 years", days: 3650 },
    { id: "all", label: "All", days: null }
  ];

  var CHARTS = [
    { id: "all", label: "Every line the city wrote", types: null },
    { id: "attacks", label: "Attacks", types: ["fight"] },
    { id: "escapes", label: "Escapes", types: ["escape"] },
    { id: "crimes", label: "Crimes", types: ["crime"] },
    { id: "thefts", label: "Thefts", types: ["theft"] },
    { id: "drugs", label: "Drug lines", types: ["drug"] },
    { id: "books", label: "Book lines", types: ["book"] },
    { id: "travel", label: "Travel", types: ["travel"] },
    { id: "races", label: "Races", types: ["race"] },
    { id: "smuggling", label: "Jail smuggling", types: ["smuggle"] },
    { id: "bounties", label: "Bounties", types: ["bounty"] },
    { id: "oc", label: "Organized crime", types: ["oc"] },
    { id: "company", label: "Company lines", types: ["company"] },
    { id: "trades", label: "Market trades", types: ["trade"] },
    { id: "bazaar", label: "Bazaar purchases", types: ["bazaar"] },
    { id: "notes", label: "Notes", types: ["note"] }
  ];

  function dayKey(now) {
    return RC.clock.dayKey(now == null ? RC.env.now() : now);
  }

  function figures(s) {
    var out = {}, i, j, panel, row;
    for (i = 0; i < PANELS.length; i++) {
      panel = PANELS[i];
      for (j = 0; j < panel.rows.length; j++) {
        row = panel.rows[j];
        out[row.key] = row.read(s);
      }
    }
    return out;
  }

  function ensure(s) {
    if (!s) throw new util.Fail("There is no save to count.");
    var at = RC.env.now(), day = dayKey(at);
    if (!s.cityHall || typeof s.cityHall !== "object" || s.cityHall.day !== day || !s.cityHall.figures) {
      s.cityHall = { day: day, at: at, figures: figures(s) };
    }
    /* The crime figures are live from RC.crimes at paint time, so a crime moves
       them without a reload. The rest stay the day's snapshot. */
    if (!s.cityHall.figures) s.cityHall.figures = {};
    var fig = s.cityHall.figures;
    var pl = s.player || {};
    var C = RC.crimes;
    fig.crimeWon = number(pl.stats && pl.stats.crimeWins);
    fig.crimeXp = number(pl.crimeXp);
    fig.crimeSkill = C && C.crimeSkillOf ? C.crimeSkillOf(s, "search_for_cash") : number(pl.crimeSkill);
    fig.crimeChain = number(pl.crimeChain);
    fig.nerve = number(pl.nerve);
    return s.cityHall;
  }

  function snapshot(s) {
    return s && s.cityHall && typeof s.cityHall === "object" ? s.cityHall : null;
  }

  function parseDay(day) {
    var parts = String(day || "").split("-");
    return Date.UTC(Number(parts[0]) || 1970, (Number(parts[1]) || 1) - 1, Number(parts[2]) || 1);
  }

  function series(s, chartId, periodId) {
    var chart = null, period = null, i;
    for (i = 0; i < CHARTS.length; i++) if (CHARTS[i].id === chartId) chart = CHARTS[i];
    if (!chart) chart = CHARTS[0];
    for (i = 0; i < PERIODS.length; i++) if (PERIODS[i].id === periodId) period = PERIODS[i];
    if (!period) period = PERIODS[3];

    var at = RC.env.now(), today = dayKey(at), todayMs = parseDay(today);
    var log = list(s && s.eventLog), oldest = null, j, row;
    for (i = 0; i < log.length; i++) {
      row = log[i];
      if (!row || typeof row.at !== "number") continue;
      var key = dayKey(row.at), ms = parseDay(key);
      if (oldest == null || ms < oldest) oldest = ms;
    }
    var startMs;
    if (period.days == null) startMs = oldest == null ? todayMs : oldest;
    else startMs = todayMs - (period.days - 1) * 86400000;
    if (startMs > todayMs) startMs = todayMs;

    var days = [], counts = {};
    for (i = 0; i < log.length; i++) {
      row = log[i];
      if (!row || typeof row.at !== "number") continue;
      if (chart.types && chart.types.indexOf(row.type) < 0) continue;
      var day = dayKey(row.at);
      counts[day] = (counts[day] || 0) + 1;
    }
    for (var ms = startMs; ms <= todayMs; ms += 86400000) {
      var d = dayKey(ms);
      days.push({ day: d, count: counts[d] || 0 });
    }
    if (!days.length) days.push({ day: today, count: counts[today] || 0 });
    var max = 0, total = 0;
    for (i = 0; i < days.length; i++) {
      total += days[i].count;
      if (days[i].count > max) max = days[i].count;
    }
    return { id: chart.id, label: chart.label, days: days, max: max, total: total };
  }

  RC.cityHall = {
    PANELS: PANELS,
    PERIODS: PERIODS,
    CHARTS: CHARTS,
    dayKey: dayKey,
    figures: figures,
    ensure: ensure,
    snapshot: snapshot,
    series: series
  };
})(typeof window !== "undefined" ? window : globalThis);
