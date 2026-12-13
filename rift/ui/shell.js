/* M25 - ui/shell.js
 *
 * The frame the player sees: the side rail's module pages, the header figures
 * and the action cards. Every button here posts one of the verbs a system
 * registered on RC.actions, and every page reads its figures from the module
 * that owns them, so a screen never keeps a number of its own.
 *
 * Owns:  SCREENS, ACTIONS, routeFor, render, show, hide, current, refresh,
 *        unread, mount.
 * Needs: RC.util, RC.items, RC.jail, RC.faction, RC.exchange, RC.racing,
 *        RC.companies, RC.travel, RC.events, RC.missions, RC.save, RC.actions.
 * Exposes: RC.shell.
 *
 * Ours:
 *  - The rail group is called "Modules" and holds the seven pages the bundled
 *    client does not draw: Faction, Organized Crime, Stock Exchange, Racing,
 *    Company, Travel Shops and the Event Log.
 *  - The bundled pages keep their own screens. Their missing verbs show in one
 *    action card the shell puts at the top of the page: Jail, Items, Missions,
 *    Points, Awards & Merits, Gym, Marketplace, Job Centre, Education,
 *    Properties, Crimes and the Travel Agency. The Casino verbs ride with the
 *    Travel Agency card because the tables live in the destinations.
 *  - The header figures sit under the cash card on Home: points, credits, the
 *    level bar and respect, all read from the save through their modules.
 *  - The unread count is RC.events.unreadCount, printed on the Events tab the
 *    client draws and on the Event Log tab this file draws.
 *  - The Events tab opens this file's log. The client's own Events page is
 *    never shown, so the city has one log, not two.
 *  - The shell takes the time from RC.env.now, never from Date: the host owns
 *    the clock, exactly as it does for every module under rift/.
 *  - Each module tab carries the game's own icon, drawn by __rift.icon from
 *    the same material table as the rail, so the tab wears the same metal.
 *  - The market's Buy verb sits on Items; the Marketplace page keeps pawn and
 *    list, because its own shelves carry the buy buttons.
 *  - The Modules menu is one panel: it shuts on a page choice, on a click
 *    outside it, on Escape and on its own tab, and any move to another page
 *    shuts it. While it is open the page's box moves aside (CSS, desktop) or
 *    leaves room below (CSS, phone), so no figure sits under it.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var doc = global.document;

  function state() { return (global.__rift && global.__rift.state) || null; }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  /* The host's clock, not the machine's: RC.env holds the only clock a module
     may read, so a fixed stamp makes this file repeatable in a test. */
  function now() { return tryCall(function () { return RC.env.now(); }, 0); }

  function money(n) { return "$" + Math.round(Number(n) || 0).toLocaleString("en-US"); }
  function num(n) { return Math.round(Number(n) || 0).toLocaleString("en-US"); }
  function mins(ms) {
    var m = Math.max(0, Math.ceil((Number(ms) || 0) / 60000));
    return m >= 60 ? Math.floor(m / 60) + "h " + (m % 60) + "m" : m + "m";
  }
  function tryCall(fn, fallback) {
    try { return fn(); } catch (e) { return fallback; }
  }

  /* ------------------------------------------------------------------ screens */

  var SCREENS = [
    { id: "faction", label: "Faction", icon: "faction" },
    { id: "oc", label: "Organized Crime", icon: "wolf" },
    { id: "exchange", label: "Stock Exchange", icon: "market" },
    { id: "racing", label: "Racing", icon: "car" },
    { id: "company", label: "Company", icon: "tower" },
    { id: "travel", label: "Travel Shops", icon: "travel" },
    { id: "events", label: "Event Log", icon: "events" }
  ];

  /* The bundled pages that carry an action card: the rail label, and the id the
     card is drawn under. */
  var PAGES = {
    "Jail": "jail",
    "Items": "items",
    "Missions": "missions",
    "Points": "points",
    "Awards & Merits": "merits",
    "Gym": "gym",
    "Marketplace": "market",
    "Job Centre": "jobs",
    "Education": "education",
    "Properties": "property",
    "Crimes": "crimes",
    "Travel Agency": "travelagency"
  };

  /* ------------------------------------------------------------------ actions
     One row per registered verb: the page it lives on, its button text and the
     boxes beside it. `opts` builds a select from the module's own table, so a
     new stock or car shows up without a second list. */
  var ACTIONS = {
    faction: [
      { a: "factionCreate", label: "Found faction", fields: [{ k: "name", ph: "Faction name" }] },
      { a: "factionApply", label: "Apply", fields: [{ k: "faction", ph: "Faction id" }] },
      { a: "factionWithdraw", label: "Withdraw", fields: [{ k: "faction", ph: "Faction id" }] },
      { a: "factionAccept", label: "Accept applicant", fields: [{ k: "applicant", ph: "Applicant id" }] },
      { a: "factionDecline", label: "Decline applicant", fields: [{ k: "applicant", ph: "Applicant id" }] },
      { a: "factionLeave", label: "Remove member", fields: [{ k: "member", ph: "Member id" }] },
      { a: "factionDelete", label: "Disband" },
      { a: "factionUpgrade", label: "Buy upgrade", fields: [
        { k: "group", opts: function () { return Object.keys(RC.faction.UPGRADES || {}); } },
        { k: "upgrade", ph: "Upgrade id" }
      ] },
      { a: "factionBranch", label: "Set branch", fields: [
        { k: "branch", opts: function () { return (RC.faction.BRANCHES || []).map(function (b) { return b.id; }); } },
        { k: "slot", ph: "Slot", n: 1 }
      ] },
      { a: "factionBranchUnset", label: "Clear branch", fields: [
        { k: "branch", opts: function () { return (RC.faction.BRANCHES || []).map(function (b) { return b.id; }); } }
      ] },
      { a: "factionArmoryAdd", label: "Add to armory", fields: [
        { k: "item", ph: "Item id" }, { k: "qty", ph: "1", n: 1 }
      ] },
      { a: "factionArmoryPoints", label: "Deposit points", fields: [{ k: "points", ph: "Points", n: 1 }] },
      { a: "factionHit", label: "Faction hit", fields: [{ k: "target", ph: "Target id" }] }
    ],
    oc: [
      { a: "factionOcGenerate", label: "Find a crime" },
      { a: "factionOcJoin", label: "Join", fields: [
        { k: "role", opts: function () { return ["picklock", "hacker", "muscle", "lookout", "driver"]; } },
        { k: "member", ph: "Member id" }
      ] },
      { a: "factionOcLeave", label: "Leave", fields: [{ k: "member", ph: "Member id" }] },
      { a: "factionOcExecute", label: "Execute" },
      { a: "factionOcSplit", label: "Set split", fields: [{ k: "split", ph: "50", n: 1 }] }
    ],
    exchange: [
      { a: "marketTicker", label: "Buy ticker" },
      { a: "marketBuy", label: "Buy block", fields: [{ k: "stock", opts: tickers }] },
      { a: "marketSell", label: "Sell shares", fields: [{ k: "stock", opts: tickers }, { k: "qty", ph: "1", n: 1 }] },
      { a: "marketCollect", label: "Collect payout", fields: [{ k: "stock", opts: tickers }] },
      { a: "stock", label: "Trade", fields: [{ k: "stock", opts: tickers }, { k: "qty", ph: "1", n: 1 }] }
    ],
    racing: [
      { a: "raceLicense", label: "Buy licence" },
      { a: "buyRacingLicense", label: "Buy licence (alias)" },
      { a: "raceRandomCar", label: "Random car" },
      { a: "raceBuyCar", label: "Buy car", fields: [{ k: "car", opts: carIds }] },
      { a: "raceNameCar", label: "Name car", fields: [{ k: "key", opts: carKeys }, { k: "name", ph: "Name" }] },
      { a: "raceEnlist", label: "Enlist", fields: [{ k: "key", opts: carKeys }] },
      { a: "raceUnenlist", label: "Withdraw car" },
      { a: "raceTune", label: "Buy tune", fields: [{ k: "key", opts: carKeys }, { k: "tune", opts: tuneIds }] },
      { a: "raceStartOfficial", label: "Start official race", fields: [{ k: "track", opts: trackIds }] },
      { a: "race", label: "Race (alias)", fields: [{ k: "track", opts: trackIds }] },
      { a: "raceResolve", label: "Resolve race" },
      { a: "raceStartCustom", label: "Start custom race", fields: [
        { k: "track", opts: trackIds }, { k: "name", ph: "Race name" }, { k: "password", ph: "Password" }
      ] },
      { a: "raceJoinCustom", label: "Join custom", fields: [{ k: "name", ph: "Race name" }, { k: "password", ph: "Password" }] },
      { a: "raceStartCustomRun", label: "Run custom race" },
      { a: "raceWithdrawCustom", label: "Withdraw custom" },
      { a: "raceCancelCustom", label: "Cancel custom" },
      { a: "raceClaimCheque", label: "Claim cheque", fields: [{ k: "cheque", ph: "Cheque id" }] },
      { a: "raceBuyPoints", label: "Buy racing points" }
    ],
    company: [
      { a: "companyFound", label: "Found company", fields: [{ k: "type", opts: companyTypes }] },
      { a: "companyReport", label: "Run the day report" },
      { a: "companyApply", label: "Apply for a job", fields: [
        { k: "companyId", opts: companyIds }, { k: "position", opts: companyPositions }
      ] },
      { a: "companyAccept", label: "Hire", fields: [{ k: "applicantId", ph: "Applicant id" }, { k: "position", opts: companyPositions }] },
      { a: "companyDecline", label: "Refuse", fields: [{ k: "applicantId", ph: "Applicant id" }] },
      { a: "companyQuit", label: "Fire", fields: [{ k: "employeeId", ph: "Employee id" }] },
      { a: "companyDeposit", label: "Deposit", fields: [{ k: "amount", ph: "1000", n: 1 }] },
      { a: "companyWithdraw", label: "Withdraw", fields: [{ k: "amount", ph: "1000", n: 1 }] },
      { a: "companyOrderStock", label: "Order stock", fields: [{ k: "item", ph: "Item id" }, { k: "qty", ph: "1", n: 1 }] },
      { a: "companySetPrice", label: "Set price", fields: [{ k: "item", ph: "Item id" }, { k: "price", ph: "100", n: 1 }] },
      { a: "companySellToSystem", label: "Sell the shop's stock" },
      { a: "companyTrain", label: "Train", fields: [{ k: "employeeId", ph: "Employee id" }] },
      { a: "companyWage", label: "Set wage", fields: [{ k: "employeeId", ph: "Employee id" }, { k: "wage", ph: "500", n: 1 }] },
      { a: "companySpecial", label: "Buy special", fields: [
        { k: "stars", opts: function () { return ["1", "2", "3", "4", "5", "6", "7"]; } },
        { k: "employeeId", ph: "Employee id" }, { k: "targetId", ph: "Target id" }
      ] },
      { a: "companyUpgrade", label: "Buy upgrade", fields: [{ k: "kind", opts: function () { return Object.keys(RC.companies.UPGRADE_STEPS || {}); } }] }
    ],
    travel: [
      { a: "fly", label: "Fly", fields: [{ k: "to", opts: destIds }, { k: "speed", opts: function () { return RC.travel.SPEEDS.map(function (s) { return s.id || s.name; }); } }] },
      { a: "travelReturn", label: "Fly home" },
      { a: "buyBusinessTicket", label: "Business class ticket" },
      { a: "buyAbroad", label: "Buy abroad", fields: [
        { k: "dest", opts: destIds }, { k: "shop", opts: shopIds }, { k: "item", ph: "Item id" }, { k: "qty", ph: "1", n: 1 }
      ] },
      { a: "sellAbroad", label: "Sell abroad", fields: [
        { k: "dest", opts: destIds }, { k: "shop", opts: shopIds }, { k: "item", ph: "Item id" }, { k: "qty", ph: "1", n: 1 }
      ] },
      { a: "caymanDeposit", label: "Cayman deposit", fields: [{ k: "amount", ph: "10000", n: 1 }] },
      { a: "caymanWithdraw", label: "Cayman withdraw", fields: [{ k: "amount", ph: "10000", n: 1 }] },
      { a: "rehab", label: "Rehab" },
      { a: "fortuneTeller", label: "Fortune teller" },
      { a: "hunt", label: "Hunt", fields: [{ k: "session", ph: "Session id" }] },
      { a: "setPilot", label: "Set pilot", fields: [{ k: "on", opts: function () { return ["yes", "no"]; } }] },
      { a: "openPackAbroad", label: "Open a pack", fields: [{ k: "item", ph: "Pack id" }] },
      { a: "reviveAbroad", label: "Revive abroad" },
      { a: "useMedicineAbroad", label: "Use medicine", fields: [{ k: "item", ph: "Item id" }] },
      { a: "sendMedicine", label: "Send medicine", fields: [{ k: "to", ph: "Player" }, { k: "item", ph: "Item id" }] },
      { a: "sendAbroad", label: "Send a parcel", fields: [{ k: "to", ph: "Player" }, { k: "item", ph: "Item id" }, { k: "qty", ph: "1", n: 1 }] }
    ],
    events: [],
    jail: [
      { a: "jailBail", label: "Pay bail" },
      { a: "jailBust", label: "Bust", fields: [{ k: "target", ph: "Target id" }] },
      { a: "jailSelfBust", label: "Bust myself" },
      { a: "lawyerCard", label: "Lawyer's Business Card" },
      { a: "trialLawyer", label: "Trial Lawyer" },
      { a: "craftSpecialFruitcake", label: "Bake the Special Fruitcake" },
      { a: "sendFruitcake", label: "Send the fruitcake", fields: [{ k: "to", ph: "Player" }] }
    ],
    items: [
      { a: "use", label: "Use", fields: [{ k: "item", ph: "Item id" }] },
      { a: "buy", label: "Purchase", fields: [{ k: "shop", ph: "Shop id" }, { k: "item", ph: "Item id" }, { k: "qty", ph: "1", n: 1 }] }
    ],
    missions: [
      { a: "accept", label: "Accept", fields: [{ k: "agent", ph: "Agent id" }, { k: "contract", ph: "Contract id" }] },
      { a: "completeMission", label: "Collect", fields: [{ k: "contract", ph: "Contract id" }] },
      { a: "decline", label: "Decline", fields: [{ k: "contract", ph: "Contract id" }] },
      { a: "buyReward", label: "Buy reward", fields: [{ k: "slot", ph: "Slot", n: 1 }] }
    ],
    points: [
      { a: "refill", label: "Refill", fields: [{ k: "which", opts: function () { return ["energy", "nerve", "life"]; } }] },
      { a: "buyMerit", label: "Buy a merit" },
      { a: "resetMerits", label: "Reset merits" }
    ],
    merits: [
      { a: "spendMerit", label: "Spend merit", fields: [{ k: "id", ph: "Merit id" }] },
      { a: "buyMeritUpgrade", label: "Buy upgrade", fields: [{ k: "merit", ph: "Merit id" }] }
    ],
    gym: [
      { a: "train", label: "Session", fields: [
        { k: "gym", opts: function (s) { return (RC.gym.gymList ? RC.gym.gymList(s).map(function (g) { return g.id; }) : Object.keys(RC.gym.GYMS || {})); } },
        { k: "stat", opts: function () { return RC.gym.STAT_KEYS.slice(); } }
      ] },
      { a: "buyGym", label: "Membership", fields: [{ k: "gym", opts: function (s) { return (RC.gym.gymList ? RC.gym.gymList(s).map(function (g) { return g.id; }) : Object.keys(RC.gym.GYMS || {})); } }] }
    ],
    market: [
      { a: "pawn", label: "Pawn", fields: [{ k: "item", ph: "Item id" }, { k: "qty", ph: "1", n: 1 }] },
      { a: "list", label: "List on the market", fields: [{ k: "item", ph: "Item id" }, { k: "qty", ph: "1", n: 1 }, { k: "price", ph: "100", n: 1 }] }
    ],
    jobs: [
      { a: "interview", label: "Interview", fields: [{ k: "ladder", ph: "Ladder id" }] },
      { a: "takeJob", label: "Take the job", fields: [{ k: "ladder", ph: "Ladder id" }] },
      { a: "promote", label: "Ask for a promotion" },
      { a: "jobSpecial", label: "Special" },
      { a: "quitJob", label: "Quit" }
    ],
    education: [{ a: "enroll", label: "Enrol", fields: [{ k: "course", ph: "Course id" }] }],
    property: [
      { a: "buyProperty", label: "Buy", fields: [{ k: "property", opts: propertyIds }] },
      { a: "sellProperty", label: "Sell", fields: [{ k: "property", opts: propertyIds }] },
      { a: "moveIn", label: "Move in", fields: [{ k: "property", opts: propertyIds }] },
      { a: "rentOffer", label: "Offer a tenancy", fields: [{ k: "property", opts: propertyIds }, { k: "tenantId", ph: "Tenant id" }] },
      { a: "rentAccept", label: "Accept an offer", fields: [{ k: "offerId", ph: "Offer id" }] },
      { a: "rentFromBot", label: "Rent from a landlord", fields: [{ k: "property", opts: propertyIds }] },
      { a: "rentToBot", label: "Rent to a tenant", fields: [{ k: "property", opts: propertyIds }] },
      { a: "rentCancel", label: "End the tenancy" }
    ],
    crimes: [{ a: "crime", label: "Commit", fields: [{ k: "id", ph: "Crime id" }, { k: "sub", ph: "Approach" }] }],
    travelagency: [
      { a: "casino", label: "Play a casino game", fields: [{ k: "game", ph: "Game" }, { k: "stake", ph: "1000", n: 1 }] },
      { a: "spinWheel", label: "Spin the wheel", fields: [{ k: "wheel", ph: "Wheel" }] }
    ]
  };

  /* ------------------------------------------------------- option builders */
  function tickers() { return []; }
  function carIds() { return (RC.racing.CARS || []).map(function (c) { return c.id; }); }
  function carKeys() { return []; }
  function tuneIds() { return (RC.racing.TUNES || []).map(function (t) { return t.id; }); }
  function trackIds() { return (RC.racing.TRACKS || []).map(function (t) { return t.id; }); }
  function companyTypes() { return (RC.companies.COMPANY_TYPES || []).map(function (t) { return t.id; }); }
  function companyIds() { return ((state() && state().companies) || []).map(function (c) { return c.id; }); }
  function companyPositions() { return (RC.companies.POSITIONS || []).map(function (p) { return p.id || p; }); }
  function destIds() { return (RC.travel.DESTS || []).map(function (d) { return d.id; }); }
  function shopIds() { return (RC.travel.SHOP_IDS || []).slice(); }
  function propertyIds() { return (RC.property.PROPERTIES || []).map(function (p) { return p.id; }); }

  /* The options that need the live save are built here, where a select is drawn. */
  function optsFor(spec, s) {
    try {
      if (spec.name === "tickers") return (RC.exchange.list ? RC.exchange.list(s).map(function (r) { return r.ticker; }) : []);
      if (spec.name === "carKeys") return ((s.racing && s.racing.cars) || []).map(function (c) { return c.key; });
      return spec.opts(s) || [];
    } catch (e) { return []; }
  }
  /* ------------------------------------------------------------- html bits */

  function wrap(name) {
    var row = ACTIONS[name] || [];
    return function (s) { return row.map(function (spec) { return form(spec, s); }).join(""); };
  }

  function form(spec, s) {
    var fields = (spec.fields || []).map(function (f) {
      if (f.opts) {
        var list = optsFor(f.opts, s);
        return '<select data-k="' + esc(f.k) + '">' + list.map(function (v) {
          return '<option value="' + esc(v) + '">' + esc(v) + "</option>";
        }).join("") + "</select>";
      }
      return '<input data-k="' + esc(f.k) + '"' + (f.n ? ' data-n="1" type="number"' : "") +
        ' placeholder="' + esc(f.ph || f.k) + '">';
    }).join("");
    return '<span data-form>' + fields +
      '<button type="button" class="btn btn-sm" data-action="' + esc(spec.a) + '">' + esc(spec.label) + "</button></span>";
  }

  function card(title, sub, body, id) {
    return '<section class="panel rf-shell-card" id="' + esc(id || "rift-shell-card") + '">' +
      '<header class="panel-head"><div><h2 class="panel-title">' + esc(title) + "</h2>" +
      (sub ? '<p class="panel-sub">' + esc(sub) + "</p>" : "") + "</div></header>" +
      '<div class="panel-body">' + body + "</div></section>";
  }

  function rowsOf(list) {
    return list.length ? '<div class="rows">' + list.join("") + "</div>" : '<p class="muted small">Nothing here yet.</p>';
  }

  function row(main, side) {
    return '<div class="row"><div class="row-main">' + main + '</div><div class="row-side">' + (side || "") + "</div></div>";
  }

  /* ------------------------------------------------------------- the screens */

  function factionScreen(s) {
    var out = [];
    if (!tryCall(function () { return RC.faction.hasFaction(s); }, false)) {
      out.push('<p class="small muted">You are not in a faction. Found one, or apply to a crew already in the city.</p>');
      out.push(rowsOf((tryCall(function () { return RC.faction.factionsInGame(s); }, []) || []).map(function (f) {
        return row('<div class="row-title">' + esc(f.name || f.id) + "</div>" +
          '<div class="row-meta">id ' + esc(f.id) + " · " + (f.members ? f.members.length : 0) + " members</div>");
      })));
    } else {
      var f = s.faction || {};
      out.push(rowsOf([
        row("<div class='row-title'>" + esc(f.name || "Faction") + "</div><div class='row-meta'>id " + esc(f.id) + "</div>",
          "<strong>" + num(tryCall(function () { return RC.faction.respectOf(s); }, 0)) + " respect</strong>"),
        row("<span>Members</span>", num((f.members || []).length) + " / " + num(tryCall(function () { return RC.faction.memberCap(s); }, 0))),
        row("<span>Territories held</span>", num(tryCall(function () { return RC.faction.territoriesHeld(s); }, 0))),
        row("<span>Armory items</span>", num(tryCall(function () { return RC.faction.armoryItemCount(s); }, 0)) +
          " · " + num(tryCall(function () { return RC.faction.armoryPoints(s); }, 0)) + " points"),
        row("<span>Upgrades owned</span>", num(tryCall(function () { return RC.faction.ownedUpgradeCount(s); }, 0))),
        row("<span>Pending applications</span>", num((tryCall(function () { return RC.faction.pendingApplications(f.applications || []); }, []) || []).length))
      ]));
      out.push("<h3 class='rf-shell-h'>Branches</h3><p class='small muted'>" +
        esc((tryCall(function () { return (RC.faction.branchById(s).map(function (b) { return b.name; })); }, []) || []).join(", ") || "None set") + "</p>");
    }
    out.push("<h3 class='rf-shell-h'>Actions</h3><div class='rf-actions'>" + wrap("faction")(s) + "</div>");
    return out.join("");
  }

  function ocScreen(s) {
    var oc = tryCall(function () { return RC.faction.ocOf(s); }, {}) || {};
    var tier = tryCall(function () { return RC.faction.ocTierById(oc.tier); }, null);
    var open = tryCall(function () { return RC.faction.ocOpenTiers(s).map(function (t) { return t.name; }); }, []) || [];
    var out = [rowsOf([
      row("<span>Scope</span>", num(oc.scope) + " of " + num(RC.faction.OC_SCOPE_MAX)),
      row("<span>Crimes completed</span>", num(oc.completed)),
      row("<span>Split</span>", num(oc.split) + "%"),
      row("<span>Current job</span>", esc(tier ? tier.name : "none")),
      row("<span>Roles</span>", esc(Object.keys(RC.faction.OC_TOOLS || {}).join(", ") || "none")),
      row("<span>Tiers open</span>", esc(open.join(", ") || "none"))
    ])];
    var log = (oc.log || []).slice(-6).reverse();
    if (log.length) {
      out.push(rowsOf(log.map(function (line) {
        return row('<span class="small muted">' + esc(typeof line === "string" ? line : line.text || line.note || "") + "</span>");
      })));
    }
    out.push("<h3 class='rf-shell-h'>Actions</h3><div class='rf-actions'>" + wrap("oc")(s) + "</div>");
    return out.join("");
  }

  function exchangeScreen(s) {
    var tape = tryCall(function () { return RC.exchange.list(s); }, []) || [];
    var out = [rowsOf(tape.map(function (r) {
      return row('<div class="row-title">' + esc(r.ticker) + ' <span class="muted small">' + esc(r.label || "") + "</span></div>" +
        '<div class="row-meta">' + num(r.blocks) + " blocks · " + num(r.qty) + " shares held</div>",
        "<strong>" + money(r.price) + "</strong>");
    }))];
    out.push("<h3 class='rf-shell-h'>Actions</h3><div class='rf-actions'>" + wrap("exchange")(s) + "</div>");
    return out.join("");
  }

  function racingScreen(s) {
    var st = tryCall(function () { return RC.racing.stateOf(s); }, {}) || {};
    var out = [rowsOf([
      row("<span>Licence</span>", st.license ? "Held" : "Not held"),
      row("<span>Racing points</span>", num(st.points) + " (" + num(tryCall(function () { return RC.racing.pointsHeld(s); }, 0)) + " held)"),
      row("<span>Skill</span>", num(st.skill)),
      row("<span>Record</span>", num(st.wins) + " wins · " + num(st.races) + " races · " + num(st.crashes) + " crashes"),
      row("<span>Cars</span>", ((st.cars || []).map(function (c) { return esc(c.name || c.car || c.key); }).join(", ")) || "none"),
      row("<span>Cheques</span>", ((st.cheques || []).map(function (c) { return money(c.amount); }).join(", ")) || "none")
    ])];
    out.push("<h3 class='rf-shell-h'>Tracks</h3><p class='small muted'>" +
      esc((RC.racing.TRACKS || []).slice(0, 8).map(function (t) { return t.name + " " + t.miles + "mi"; }).join(" · ")) + "</p>");
    out.push("<h3 class='rf-shell-h'>Actions</h3><div class='rf-actions'>" + wrap("racing")(s) + "</div>");
    return out.join("");
  }

  function companyScreen(s) {
    var c = s.player.company;
    var out = [];
    if (!c) {
      out.push('<p class="small muted">You do not run a company. The cheapest one costs ' +
        money(tryCall(function () { return Math.min.apply(null, RC.companies.COMPANY_TYPES.map(function (t) { return t.cost; })); }, 0)) + ".</p>");
    } else {
      var type = tryCall(function () { return RC.companies.companyType(c.type); }, null);
      out.push(rowsOf([
        row("<div class='row-title'>" + esc((type && type.name) || c.name || "Company") + "</div>", "<strong>" + money(c.cash) + "</strong>"),
        row("<span>Employees</span>", num((c.employees || []).length)),
        row("<span>Size</span>", num(tryCall(function () { return RC.companies.sizeLadder(s); }, 0))),
        row("<span>Stock rows</span>", num(((c.stock || [])).length)),
        row("<span>Applications</span>", num((c.applications || []).length))
      ]));
    }
    out.push("<h3 class='rf-shell-h'>Actions</h3><div class='rf-actions'>" + wrap("company")(s) + "</div>");
    return out.join("");
  }

  function travelScreen(s) {
    var dests = RC.travel.DESTS || [];
    var out = [rowsOf(dests.map(function (d) {
      var goods = tryCall(function () { return RC.travel.goodsFor(d.id, "general").slice(0, 3); }, []) || [];
      return row("<div class='row-title'>" + esc(d.name) + "</div>" +
        "<div class='row-meta'>" + num(d.minutes) + " min · general store: " +
        esc(goods.map(function (g) { return g.name + (g.buy == null ? "" : " " + money(g.buy)); }).join(", ") || "empty") + "</div>",
        "<strong>" + money(d.cost) + "</strong>");
    }))];
    out.push("<h3 class='rf-shell-h'>Actions</h3><div class='rf-actions'>" + wrap("travel")(s) + "</div>");
    return out.join("");
  }

  function eventsScreen(s) {
    var page = tryCall(function () { return RC.events.entries(s, { limit: 60 }); }, { rows: [], total: 0, unread: 0 });
    var rows = (page.rows || []).map(function (e) {
      return row('<div class="row-title">' + esc(e.text) + "</div>" +
        '<div class="row-meta">' + esc(e.type) + " · " + esc(RC.events.stamp(e.at)) + (e.seen ? "" : " · new") + "</div>");
    });
    return '<div class="rf-toolbar"><span class="small muted">' + num(page.total) + " entries · " + num(page.unread) +
      ' unread</span><button type="button" class="btn btn-sm" data-shell="read">Mark all read</button></div>' +
      rowsOf(rows);
  }

  var RENDER = {
    faction: factionScreen,
    oc: ocScreen,
    exchange: exchangeScreen,
    racing: racingScreen,
    company: companyScreen,
    travel: travelScreen,
    events: eventsScreen
  };

  var TITLES = {
    faction: ["Faction", "Respect, upgrades, branches and the armory."],
    oc: ["Organized Crime", "The crew's job, its roles and its split."],
    exchange: ["Stock Exchange", "The tape, what you hold and what it pays."],
    racing: ["Racing", "Licence, cars, tracks and the cheques."],
    company: ["Company", "Staff, stock, wages and the day report."],
    travel: ["Travel Shops", "Every destination and what its shelf sells."],
    events: ["Event Log", "Every line the city wrote, newest first."]
  };

  function screenHtml(id, s) {
    if (!s) return card("Rift City", "No save", '<p class="muted small">Name a character first.</p>', "rift-shell-page-card");
    var t = TITLES[id] || [id, ""];
    return card(t[0], t[1], (RENDER[id] || function () { return ""; })(s), "rift-shell-card-" + id);
  }

  /* ---------------------------------------------------------------- the mount */

  var active = null;
  var lastResult = null;
  var mounted = false;

  function navItem(label) {
    var list = doc ? doc.querySelectorAll(".sb-nav .nav-item") : [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].textContent || "").trim().replace(/\s*\(\d+\)$/, "") === label) return list[i];
    }
    return null;
  }

  /* The client marks its own tab while the shell's page is open, so the last
     label seen is kept: leaving the shell must land back on that page. */
  var pageMemory = "";
  function labelOf(el) { return String((el && el.textContent) || "").trim().replace(/\s*\(\d+\)$/, ""); }
  function pageLabel() {
    if (pageMemory) return pageMemory;
    return labelOf(doc ? doc.querySelector(".sb-nav .nav-item.active") : null);
  }

  function mainNode() {
    if (!doc) return null;
    return doc.querySelector(".content") || doc.querySelector(".main") || doc.querySelector("#root");
  }

  /* The shell's own box, a sibling of the client's page and never inside the
     tree the client reconciles. A card here cannot break a page's own state. */
  function pageHost() {
    var main = mainNode();
    if (!main) return null;
    var host = doc.getElementById("rift-shell-page");
    if (!host) {
      host = doc.createElement("div");
      host.id = "rift-shell-page";
      main.appendChild(host);
      if (doc.body && doc.body.classList) doc.body.classList.remove("rf-shell-mode");
    }
    return host;
  }

  function screenSlot() {
    var host = pageHost();
    if (!host) return null;
    var slot = doc.getElementById("rift-shell-slot");
    if (!slot) {
      slot = doc.createElement("div");
      slot.id = "rift-shell-slot";
      host.appendChild(slot);
    }
    return slot;
  }

  function stamp() {
    var s = state();
    if (!s) return "";
    return [s.player && s.player.cash, s.player && s.player.points, s.player && s.player.credits,
      s.player && s.player.xp, s.eventSeq, (s.faction && s.faction.respect) || 0].join("|");
  }

  function show(id) {
    if (!RENDER[id]) return null;
    closeRail();
    active = id;
    paint();
    return id;
  }

  function hide() {
    closeRail();
    active = null;
    paint();
  }

  function current() { return active; }

  /* The card the bundled page carries: its own verbs, the same live save. */
  function pageCardHtml(pageId, s) {
    if (pageId === "jail") {
      var status = tryCall(function () { return RC.jail.inJail(s); }, false);
      var left = tryCall(function () { return RC.jail.leftMs(s); }, 0);
      var bail = tryCall(function () { return RC.jail.bailCost(s); }, 0);
      var chance = tryCall(function () { return RC.jail.bustChance(s, 1); }, 0);
      var self = tryCall(function () { return RC.jail.selfBustCost(s); }, 0);
      return card("Jail actions", status ? "You are inside for " + mins(left) + "." : "You are on the street.",
        rowsOf([
          row("<span>Bail</span>", money(bail)),
          row("<span>Bust chance (level 1 target)</span>", num(chance) + "%"),
          row("<span>Busting myself</span>", money(self) + " · " + num(RC.jail.SELF_BUST_CHANCE) + "%")
        ]) + "<div class='rf-actions'>" + wrap("jail")(s) + "</div>" +
        (status ? "" : '<p class="small muted">These buttons answer only inside the cell block.</p>'), "rift-shell-card-jail");
    }
    var title = Object.keys(PAGES).filter(function (k) { return PAGES[k] === pageId; })[0] || pageId;
    return card(title + " actions", "Every verb this module registers, on its own page.", "<div class='rf-actions'>" +
      wrap(pageId)(s) + "</div>", "rift-shell-card-" + pageId);
  }

  function paint() {
    if (!doc) return;
    var s = state();
    var body = doc.body;
    ensureIcons();
    if (body && body.classList) body.classList.toggle("rf-shell-mode", !!active);
    var host = pageHost();
    if (active) {
      var slot = screenSlot();
      if (slot) slot.innerHTML = screenHtml(active, s);
      paintRail();
    }
    if (!active) {
      var slot = doc.getElementById("rift-shell-slot");
      if (slot && slot.innerHTML) slot.innerHTML = "";
    }
    syncCards(true);
    if (host) {
      var box = doc.getElementById("rift-shell-pages");
      var hasCard = !!(box && box.children.length);
      host.style.display = active || hasCard ? "" : "none";
    }
    paintHeader();
    paintBadges();
  }

  /* The action card for a page the client draws. It lives above the page in
     the shell's own box, so it never sits inside the client's tree. */
  function syncCards(force) {
    if (!doc) return;
    var host = pageHost();
    if (!host) return;
    var box = doc.getElementById("rift-shell-pages");
    if (active) {
      if (box) box.innerHTML = "";
      return;
    }
    var pageId = PAGES[pageLabel()];
    if (!pageId) {
      if (box) box.innerHTML = "";
      return;
    }
    if (!box) {
      box = doc.createElement("div");
      box.id = "rift-shell-pages";
      host.appendChild(box);
    }
    var mark = stamp() + "|" + pageId;
    if (!force && box.getAttribute("data-rf-stamp") === mark) return;
    box.setAttribute("data-rf-stamp", mark);
    box.innerHTML = pageCardHtml(pageId, state());
  }

  /* The rail's own group. It is drawn in the page's own layer, beside the
     client's tree, so a redraw of the side slider can never disturb it and it
     can never disturb the slider: the client owns every node in its root. */
  function syncNav() {
    if (!doc || !doc.body) return;
    var group = doc.getElementById("rift-shell-nav");
    if (!group) {
      group = doc.createElement("div");
      group.className = "nav-group";
      group.id = "rift-shell-nav";
      var title = doc.createElement("span");
      title.className = "nav-title";
      title.textContent = "Modules";
      group.appendChild(title);
      SCREENS.forEach(function (sc) {
        var b = doc.createElement("button");
        b.type = "button";
        b.className = "nav-item";
        b.setAttribute("data-rift-route", sc.id);
        b.innerHTML = icon(sc.icon) + "<span>" + esc(sc.label) + "</span>";
        group.appendChild(b);
      });
      doc.body.appendChild(group);
    }
    if (!doc.getElementById("rift-shell-tab")) {
      var tabBtn = doc.createElement("button");
      tabBtn.type = "button";
      tabBtn.id = "rift-shell-tab";
      tabBtn.textContent = "Modules";
      doc.body.appendChild(tabBtn);
    }
    paintRail();
  }

  function icon(key) {
    try {
      if (global.__rift && global.__rift.icon) return global.__rift.icon(key, 18);
    } catch (e) { /* no icon set yet */ }
    return "";
  }

  /* A tab wears the game's own icon. The rail is built once, and the palette
     may not be ready at that moment, so any tab without a drawing gets one on
     the next paint: no tab is ever left blank. */
  function ensureIcons() {
    if (!doc) return;
    var list = doc.querySelectorAll("#rift-shell-nav .nav-item");
    for (var i = 0; i < list.length; i++) {
      if (list[i].querySelector("svg")) continue;
      var route = list[i].getAttribute("data-rift-route"), sc = null;
      for (var j = 0; j < SCREENS.length; j++) if (SCREENS[j].id === route) sc = SCREENS[j];
      var svg = sc ? icon(sc.icon) : "";
      if (svg) list[i].insertAdjacentHTML("afterbegin", svg);
    }
  }

  /* The menu is one open/closed panel. It shuts on a page choice, on a click
     outside it, on Escape and on its own tab; and while it is open the page's
     own box makes room for it, so no figure is hidden under it. */
  function railEl() { return doc ? doc.getElementById("rift-shell-nav") : null; }
  function railOpen() {
    var r = railEl();
    return !!(r && r.classList && r.classList.contains("is-open"));
  }
  function setRail(open) {
    var r = railEl();
    if (!r) return false;
    if (r.classList) r.classList[open ? "add" : "remove"]("is-open");
    if (doc.body && doc.body.classList) doc.body.classList[open ? "add" : "remove"]("rf-rail-open");
    r.setAttribute("aria-hidden", open ? "false" : "true");
    var tab = doc.getElementById("rift-shell-tab");
    if (tab) tab.setAttribute("aria-expanded", open ? "true" : "false");
    return open;
  }
  function closeRail() { return setRail(false); }
  function toggleRail() { return setRail(!railOpen()); }

  function paintRail() {
    if (!doc) return;
    ensureIcons();
    var list = doc.querySelectorAll("#rift-shell-nav .nav-item");
    for (var i = 0; i < list.length; i++) {
      var on = list[i].getAttribute("data-rift-route") === active;
      if (on && !list[i].classList.contains("active")) list[i].classList.add("active");
      else if (!on && list[i].classList.contains("active")) list[i].classList.remove("active");
    }
  }

  /* Points, credits, the level bar and respect. The strip sits at the top of
     the page, beside the cash card on Home and above every other screen. */
  function paintHeader() {
    if (!doc) return;
    var side = doc.querySelector(".hero .hero-side");
    var s = state();
    if (!side || !s) return;
    var box = doc.getElementById("rift-shell-stats");
    if (!box || box.parentNode !== side) {
      if (!box) {
        box = doc.createElement("div");
        box.id = "rift-shell-stats";
        box.className = "rf-shell-stats";
      }
      side.appendChild(box);
    }
    var p = s.player || {};
    var level = p.level || 1;
    var need = tryCall(function () { return RC.travel.xpForLevel(level); }, 1) || 1;
    var have = Math.max(0, p.xp || 0);
    var pct = Math.max(0, Math.min(100, Math.round((have / need) * 100)));
    var respect = tryCall(function () { return RC.faction.respectOf(s); }, 0);
    var html = '<div class="kv"><span>Points</span><strong data-rf="points">' + num(p.points) + "</strong></div>" +
      '<div class="kv"><span>Credits</span><strong data-rf="credits">' + num(p.credits) + "</strong></div>" +
      '<div class="kv"><span>Respect</span><strong data-rf="respect">' + num(respect) + "</strong></div>" +
      '<div class="rf-shell-xp"><span class="small muted">Level ' + num(level) + "</span>" +
      '<div class="meter-track slim"><div class="meter-fill tone-xp" style="width:' + pct + '%"></div></div>' +
      '<span class="small muted" data-rf="xp">' + num(have) + " / " + num(need) + " XP</span></div>";
    if (box.getAttribute("data-rf-html") !== html) {
      box.setAttribute("data-rf-html", html);
      box.innerHTML = html;
    }
  }

  /* The count on the Events tab, drawn by the client, and on the Event Log tab. */
  var lastBadgePaint = -Infinity;
  function paintBadges() {
    if (!doc) return;
    lastBadgePaint = now();
    var s = state();
    if (!s) return;
    var n = tryCall(function () { return RC.events.unreadCount(s); }, 0);
    var items = doc.querySelectorAll(".sb-nav .nav-item");
    for (var i = 0; i < items.length; i++) {
      var label = String(items[i].textContent || "").trim().replace(/\s*\(\d+\)$/, "");
      var mine = items[i].getAttribute("data-rift-route") === "events";
      if (label !== "Events" && !mine) continue;
      var badge = items[i].querySelector(".rf-event-count");
      if (n > 0) {
        if (!badge) {
          badge = doc.createElement("span");
          badge.className = "rf-event-count";
          items[i].appendChild(badge);
        }
        if (badge.textContent !== "(" + n + ")") badge.textContent = "(" + n + ")";
        items[i].classList.add("rf-has-events");
      } else if (badge) {
        badge.textContent = "";
        items[i].classList.remove("rf-has-events");
      }
    }
    var logTab = doc.querySelector('#rift-shell-nav .nav-item[data-rift-route="events"]');
    if (logTab && n > 0) {
      var b2 = logTab.querySelector(".rf-event-count");
      if (!b2) {
        b2 = doc.createElement("span");
        b2.className = "rf-event-count";
        logTab.appendChild(b2);
      }
      if (b2.textContent !== "(" + n + ")") b2.textContent = "(" + n + ")";
    }
  }

  /* --------------------------------------------------------------- the wires */

  function collect(btn) {
    var body = {}, box = btn.closest ? btn.closest("[data-form]") : null;
    if (btn.getAttribute("data-args")) {
      try { Object.assign(body, JSON.parse(btn.getAttribute("data-args"))); } catch (e) { /* bad args */ }
    }
    if (!box) return body;
    var nodes = box.querySelectorAll("[data-k]");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i], k = n.getAttribute("data-k"), v = n.value;
      if (n.getAttribute("data-n")) {
        v = Number(v);
        if (v !== v) v = 0;
      }
      body[k] = v;
    }
    return body;
  }

  function perform(name, body) {
    lastResult = null;
    return global.fetch("/api/action", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.assign({ action: name }, body || {}))
    }).then(function (r) { return r.json(); }).then(function (res) {
      lastResult = res && res.error ? { bad: true, text: res.error } : { text: "Done." };
      paint();
      return res;
    }, function (err) {
      lastResult = { bad: true, text: String((err && err.message) || err) };
      paint();
    });
  }

  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;

    if (t.closest("#rift-shell-tab")) {
      e.preventDefault();
      toggleRail();
      return;
    }

    /* A click outside the panel shuts it before the click does its own work. */
    if (railOpen() && !t.closest("#rift-shell-nav")) closeRail();

    var routeBtn = t.closest("[data-rift-route]");
    if (routeBtn) {
      e.preventDefault();
      closeRail();
      show(routeBtn.getAttribute("data-rift-route"));
      return;
    }

    var shellBtn = t.closest("[data-shell]");
    if (shellBtn) {
      e.preventDefault();
      if (shellBtn.getAttribute("data-shell") === "read") {
        var s = state();
        if (s) { RC.events.markRead(s); RC.save.save(s); }
        paint();
      }
      return;
    }

    var actBtn = t.closest("[data-action]");
    if (actBtn) {
      e.preventDefault();
      perform(actBtn.getAttribute("data-action"), collect(actBtn));
      return;
    }

    /* Any click on the client's own rail leaves the shell's page, and the tab
       it names becomes the page the action cards follow. */
    var tab = t.closest(".sb-nav .nav-item") || t.closest(".mobile-nav .mnav-item");
    if (tab) {
      var label = labelOf(tab);
      if (label === "Events") {
        /* The client would draw its own log here. This file's log stands in
           its place, so the city never shows two of them. */
        pageMemory = "Events";
        show("events");
        return;
      }
      if (label && !tab.hasAttribute("data-rift-route")) pageMemory = label;
      if (active) hide();
      setTimeout(function () { syncCards(true); }, 40);
    }
  }

  /* Any move to another page shuts the panel, however the move was made: a
     click, a redraw of the client's rail, or a route the shell itself chose. */
  var lastPageLabel = null;
  function sync() {
    if (!doc) return;
    syncNav();
    var lbl = pageLabel();
    if (lbl !== lastPageLabel) {
      lastPageLabel = lbl;
      closeRail();
    }
    /* The client's Events page is replaced by this file's log on every path,
       not only on a click: the tab can be marked active by a redraw too. */
    if (!active && pageLabel() === "Events") {
      show("events");
      return;
    }
    if (active) {
      var slot = doc.getElementById("rift-shell-slot");
      if (!slot) paint();
    } else {
      syncCards(false);
    }
    paintHeader();
    paintBadges();
  }

  function mount() {
    if (mounted || !doc) return null;
    mounted = true;
    doc.addEventListener("click", onClick, true);
    doc.addEventListener("keydown", function (e) {
      if (!e || e.key !== "Escape" || !railOpen()) return;
      e.preventDefault();
      closeRail();
    }, true);
    sync();
    if (global.MutationObserver && doc.body) {
      var queued = false;
      new global.MutationObserver(function () {
        if (queued) return;
        queued = true;
        setTimeout(function () { queued = false; sync(); }, 50);
      }).observe(doc.body, { childList: true, subtree: true });
    }
    /* The badge repaints off RC.env's clock, so the file never reaches for the
       machine's own Date. */
    if (global.setInterval) global.setInterval(function () {
      if (now() - lastBadgePaint < 1000) return;
      lastBadgePaint = now();
      paintBadges();
    }, 1000);
    return null;
  }

  function refresh() { paint(); }

  function unread() {
    var s = state();
    return s ? tryCall(function () { return RC.events.unreadCount(s); }, 0) : 0;
  }

  /* --------------------------------------------------------------- the styles */

  function style() {
    if (!doc || doc.getElementById("rift-shell-style")) return;
    var el = doc.createElement("style");
    el.id = "rift-shell-style";
    el.textContent = [
      "#rift-shell-page{position:relative;z-index:1;}",
      "body.rf-shell-mode .content > *:not(#rift-shell-page){display:none !important;}",
      "body.rf-shell-mode #rift-shell-page{display:block;}",
      ".rf-shell-card{margin:0 0 16px 0;}",
      "#rift-shell-tab{position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:41;",
      "  padding:10px 6px;background:#1b1810;color:#ffd79a;border:1px solid rgba(138,106,34,.45);",
      "  border-right:0;font:inherit;font-size:11px;letter-spacing:.12em;text-transform:uppercase;",
      "  writing-mode:vertical-rl;cursor:pointer;}",
      "#rift-shell-nav{position:fixed;right:0;top:50%;transform:translate(100%,-50%);z-index:42;display:flex;",
      "  flex-direction:column;padding:6px 8px;gap:2px;background:rgba(11,13,18,.97);",
      "  border-left:1px solid rgba(138,106,34,.28);max-height:80vh;overflow:auto;",
      "  transition:transform .18s ease,visibility .18s ease;width:186px;",
      "  visibility:hidden;pointer-events:none;}",
      "#rift-shell-nav.is-open{transform:translate(0,-50%);visibility:visible;pointer-events:auto;}",
      /* While the panel is open the page's own box moves aside, so the figures at
         its right edge stay readable and no card sits under the panel. */
      "@media(min-width:901px){body.rf-rail-open .content{padding-right:210px;}}",
      "@media(max-width:900px){body.rf-rail-open .content{padding-bottom:52vh;}}",
      "#rift-shell-nav .nav-title{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;",
      "  color:#8d7a52;padding:4px 8px;}",
      "#rift-shell-nav .nav-item{display:flex;align-items:center;gap:9px;padding:7px 9px;",
      "  background:none;border:0;color:#cfc7b8;font:inherit;font-size:13px;text-align:left;cursor:pointer;}",
      "#rift-shell-nav .nav-item:hover{background:rgba(138,106,34,.12);color:#f1e9d8;}",
      "#rift-shell-nav .nav-item.active{background:rgba(138,106,34,.22);color:#ffd79a;}",
      "@media(max-width:900px){#rift-shell-tab{top:auto;bottom:132px;transform:none;writing-mode:horizontal-tb;",
      "  border:1px solid rgba(138,106,34,.45);border-right:0;}",
      "  #rift-shell-nav{top:auto;right:0;left:0;bottom:64px;transform:translateY(115%);width:auto;",
      "  max-height:46vh;border-left:0;border-top:1px solid rgba(138,106,34,.28);}",
      "  #rift-shell-nav.is-open{transform:translateY(0);visibility:visible;}}",
      ".rf-shell-h{font-family:'Barlow Condensed',sans-serif;font-size:15px;letter-spacing:.08em;",
      "  text-transform:uppercase;margin:16px 0 8px;color:var(--ochre-text,#c8a24a);}",
      ".rf-actions{display:flex;flex-wrap:wrap;gap:8px 10px;}",
      ".rf-actions [data-form]{display:inline-flex;align-items:center;gap:4px;padding:4px;",
      "  border:1px solid rgba(138,106,34,.28);border-radius:0;background:rgba(138,106,34,.05);}",
      ".rf-actions input,.rf-actions select{height:26px;min-width:84px;max-width:140px;padding:0 6px;",
      "  font-size:12px;background:#12100c;color:#f1e9d8;border:1px solid rgba(138,106,34,.35);border-radius:0;}",
      ".rf-actions .btn{white-space:nowrap;}",
      ".rf-shell-stats{display:flex;flex-wrap:wrap;gap:4px 12px;padding:7px 9px;margin:10px 0 0;",
      "  align-items:center;box-sizing:border-box;width:100%;border:1px solid rgba(26,23,20,.22);",
      "  background:rgba(26,23,20,.05);font-size:12px;color:#4b4234;}",
      ".rf-shell-stats .kv{display:flex;gap:4px;align-items:baseline;}",
      ".rf-shell-stats .kv strong{color:#1a1714;font-variant-numeric:tabular-nums;font-size:13px;}",
      ".rf-shell-stats .small{color:#5c5343;}",
      ".rf-shell-stats .rf-shell-xp{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 100%;}",
      ".rf-shell-stats .meter-track{flex:1 1 40px;}",
      ".rf-toolbar{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;}",
      "#rift-shell-nav .nav-item svg{flex:0 0 auto;}",
      /* The jail's corridor photo stays a backdrop: the inmates' names and the
         action card sit on their own paper, above it and easy to read. */
      "body.rf-jail-open::before{opacity:.22;}",
      "body.rf-jail-open .rf-inmates{position:relative;z-index:2;background:#f4efe2;",
      "  border:1px solid rgba(26,23,20,.18);}",
      "body.rf-jail-open .rf-inmates .note{color:#4b4234;padding:8px 12px 2px;margin:0 0 6px;}",
      "body.rf-jail-open .rf-inmates .rf-inmate{position:relative;z-index:2;padding:10px 12px;",
      "  background:#f4efe2;border-bottom:1px solid rgba(26,23,20,.18);}",
      "body.rf-jail-open .rf-inmate-name{color:#1a1714;}",
      "body.rf-jail-open .rf-inmate-time{color:#5c5343;}",
      "body.rf-jail-open #rift-shell-page{position:relative;z-index:2;}"
    ].join("\n");
    doc.head.appendChild(el);
  }

  /* ------------------------------------------------------------------ public */

  RC.shell = {
    SCREENS: SCREENS,
    ACTIONS: ACTIONS,
    PAGES: PAGES,
    show: show,
    hide: hide,
    current: current,
    render: screenHtml,
    refresh: refresh,
    now: now,
    unread: unread,
    perform: perform,
    lastResult: function () { return lastResult; },
    mount: mount
  };

  if (doc) {
    style();
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mount);
    else mount();
  } else {
    mounted = true;
  }
})(typeof window !== "undefined" ? window : globalThis);
