/* M25 - ui/shell.js
 *
 * The frame the player sees: the side rail's module pages, the header figures
 * and the action cards. Every button here posts one of the verbs a system
 * registered on RC.actions, and every page reads its figures from the module
 * that owns them, so a screen never keeps a number of its own.
 *
 * Owns:  SCREENS, GROUPS, ACTIONS, frame, table, render, show, hide, current,
 *        refresh, unread, mount.
 * Needs: RC.util, RC.items, RC.jail, RC.faction, RC.exchange, RC.racing,
 *        RC.companies, RC.travel, RC.events, RC.missions, RC.save, RC.actions,
 *        RC.city, RC.profile, RC.bazaar, RC.museum, RC.contests, RC.settings,
 *        RC.forum, RC.friends, RC.invites.
 * Exposes: RC.shell.
 *
 * Ours:
 *  - The rail carries two groups: the seven module pages (Modules) and the
 *    seven city pages this round adds (City): City Map, Profile, Hunting,
 *    Bazaar, Museum, Contests & Events and Settings. The city pages are drawn
 *    by one frame: a header with the title on the left and small links on the
 *    right, a light guide bar with an i under it, tables with a dark head and
 *    alternating rows, and each row's buttons in the right-hand column.
 *  - No page keeps a figure of its own. Every number on a city page is read
 *    from the module that owns it, and a Torn figure that module does not
 *    carry prints as "not published".
 *  - The map's pin opens the place: a city screen, or the rail's own page.
 *  - The rail group is called "Modules" and holds the seven pages the bundled
 *    client does not draw: Faction, Organized Crime, Stock Exchange, Racing,
 *    Company, Travel Shops and the Event Log.
 *  - The bundled pages keep their own screens. Their missing verbs show in one
 *    action card the shell puts at the top of the page: Jail, Items, Missions,
 *    Points, Awards & Merits, Gym, Marketplace, Job Centre, Education,
 *    Properties, Crimes and the Travel Agency. The travel verbs ride with the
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
    { id: "faction", label: "Faction", icon: "faction", group: "modules" },
    { id: "oc", label: "Organized Crime", icon: "wolf", group: "modules" },
    { id: "exchange", label: "Stock Exchange", icon: "market", group: "modules" },
    { id: "racing", label: "Racing", icon: "car", group: "modules" },
    { id: "company", label: "Company", icon: "tower", group: "modules" },
    { id: "travel", label: "Travel Shops", icon: "travel", group: "modules" },
    { id: "events", label: "Event Log", icon: "events", group: "modules" },
    { id: "citymap", label: "City Map", icon: "city", group: "city" },
    { id: "profile", label: "Profile", icon: "coat", group: "city" },
    { id: "hunting", label: "Hunting", icon: "saw", group: "city" },
    { id: "bazaar", label: "Bazaar", icon: "market", group: "city" },
    { id: "museum", label: "Museum", icon: "hof", group: "city" },
    { id: "contests", label: "Contests", icon: "awards", group: "city" },
    { id: "calendar", label: "Calendar", icon: "events", group: "city" },
    { id: "awards", label: "Awards", icon: "awards", group: "city" },
    { id: "settings", label: "Settings", icon: "robot", group: "city" },
    { id: "newspaper", label: "Newspaper", icon: "newspaper", group: "city" },
    { id: "bounty", label: "Bounty Board", icon: "attack", group: "city" },
    { id: "pointsmarket", label: "Points Market", icon: "bank", group: "city" },
    { id: "messages", label: "Messages", icon: "more", group: "city" },
    { id: "forum", label: "Forums", icon: "newspaper", group: "community" },
    { id: "rules", label: "Rules", icon: "newspaper", group: "community" },
    { id: "friends", label: "Friends", icon: "coat", group: "lists", count: "friends" },
    { id: "enemies", label: "Enemies", icon: "coat", group: "lists", count: "enemies" },
    { id: "targets", label: "Targets", icon: "attack", group: "lists", count: "targets" },
    { id: "invites", label: "Invite Players", icon: "tower", group: "community" },
    { id: "pharmacy", label: "Pharmacy", icon: "hospital", group: "places" },
    { id: "bigal", label: "Big Al's Gun Shop", icon: "armory", group: "places" },
    { id: "dump", label: "Dump", icon: "more", group: "places" },
    { id: "recycling", label: "Recycling Center", icon: "market", group: "places" },
    { id: "pawnshop", label: "Pawn Shop", icon: "bank", group: "places" },
    { id: "loanshark", label: "Loan Shark", icon: "bank", group: "places" },
    { id: "docks", label: "Docks", icon: "travel", group: "places" },
    { id: "bitsnbobs", label: "Bits 'n' Bobs", icon: "market", group: "places" },
    { id: "superstore", label: "Super Store", icon: "items", group: "places" },
    { id: "printstore", label: "Print Store", icon: "newspaper", group: "places" },
    { id: "cyberforce", label: "Cyber Force", icon: "robot", group: "places" },
    { id: "jewelry", label: "Jewelry Store", icon: "awards", group: "places" },
    { id: "nikeh", label: "Nikeh Performance", icon: "gym", group: "places" },
    { id: "sweetshop", label: "Sally's Sweet Shop", icon: "items", group: "places" },
    { id: "tcclothing", label: "TC Clothing", icon: "coat", group: "places" },
    { id: "postoffice", label: "Post Office", icon: "more", group: "places" },
    { id: "estateagents", label: "Estate Agents", icon: "property", group: "places" },
    { id: "cityhall", label: "City Hall", icon: "city", group: "places" },
    { id: "staff", label: "Staff", icon: "coat", group: "places" },
    { id: "committee", label: "Player Committee", icon: "faction", group: "places" },
    { id: "chronicle", label: "Chronicle Archives", icon: "newspaper", group: "places" },
    { id: "community", label: "Community Center", icon: "city", group: "places" },
    { id: "visitor", label: "Visitor Center", icon: "travel", group: "places" },
    { id: "donator", label: "Donator House", icon: "points", group: "places" }
  ];

  /* The rail draws two groups: the seven module pages it always had, and the
     seven city pages this round adds. Both are the same rail and the same
     panel; only the heading above them changes. */
  var GROUPS = [
    { id: "modules", label: "Modules" },
    { id: "city", label: "City" },
    { id: "community", label: "Community" },
    { id: "lists", label: "Lists" },
    { id: "places", label: "Places" }
  ];

  /* Issue #56: on a phone the city has one sidebar, and it holds every page
     once. The three groups follow the owner's own split (Areas, Lists and
     Account), not the wiki: the wiki has no Account group. Areas and Lists
     carry the pages the owner named; every other page sits in Account. A
     client page is opened by its own tab, so `page` names that tab's label and
     `screen` names a page this file draws. */
  var PHONE_NAV = [
    { id: "areas", label: "Areas", items: [
      { label: "Home", page: "Home", icon: "home" },
      { label: "Items", page: "Items", icon: "items" },
      { label: "City", screen: "citymap", icon: "city" },
      { label: "Job", page: "Job Centre", icon: "jobs" },
      { label: "Gym", page: "Gym", icon: "gym" },
      { label: "Properties", page: "Properties", icon: "property" },
      { label: "Education", page: "Education", icon: "education" },
      { label: "Crimes", page: "Crimes", icon: "crimes" },
      { label: "Mission", page: "Missions", icon: "missions" },
      { label: "Newspaper", screen: "newspaper", icon: "newspaper" },
      { label: "Jail", page: "Jail", icon: "jail" },
      { label: "Hospital", page: "Hospital", icon: "hospital" },
      { label: "Hall of Fame", page: "Hall of Fame", icon: "hof" },
      { label: "Forums", screen: "forum", icon: "newspaper" },
      { label: "Rules", screen: "rules", icon: "newspaper" },
      { label: "My Faction", screen: "faction", icon: "faction" },
      { label: "Recruit Citizens", screen: "invites", icon: "tower" },
      { label: "Competitions", screen: "contests", icon: "awards" },
      { label: "Calendar", screen: "calendar", icon: "events" },
      /* Issue #61: the twenty-four city places sit in the Areas group, in the
         same order the issue gives them. */
      { label: "Pharmacy", screen: "pharmacy", icon: "hospital" },
      { label: "Big Al's Gun Shop", screen: "bigal", icon: "armory" },
      { label: "Dump", screen: "dump", icon: "more" },
      { label: "Recycling Center", screen: "recycling", icon: "market" },
      { label: "Pawn Shop", screen: "pawnshop", icon: "bank" },
      { label: "Loan Shark", screen: "loanshark", icon: "bank" },
      { label: "Docks", screen: "docks", icon: "travel" },
      { label: "Bits 'n' Bobs", screen: "bitsnbobs", icon: "market" },
      { label: "Super Store", screen: "superstore", icon: "items" },
      { label: "Print Store", screen: "printstore", icon: "newspaper" },
      { label: "Cyber Force", screen: "cyberforce", icon: "robot" },
      { label: "Jewelry Store", screen: "jewelry", icon: "awards" },
      { label: "Nikeh Performance", screen: "nikeh", icon: "gym" },
      { label: "Sally's Sweet Shop", screen: "sweetshop", icon: "items" },
      { label: "TC Clothing", screen: "tcclothing", icon: "coat" },
      { label: "Post Office", screen: "postoffice", icon: "more" },
      { label: "Estate Agents", screen: "estateagents", icon: "property" },
      { label: "City Hall", screen: "cityhall", icon: "city" },
      { label: "Staff", screen: "staff", icon: "coat" },
      { label: "Player Committee", screen: "committee", icon: "faction" },
      { label: "Chronicle Archives", screen: "chronicle", icon: "newspaper" },
      { label: "Community Center", screen: "community", icon: "city" },
      { label: "Visitor Center", screen: "visitor", icon: "travel" },
      { label: "Donator House", screen: "donator", icon: "points" }
    ] },
    { id: "lists", label: "Lists", items: [
      { label: "Friends", screen: "friends", icon: "coat", count: "friends" },
      { label: "Enemies", screen: "enemies", icon: "coat", count: "enemies" },
      { label: "Targets", screen: "targets", icon: "attack", count: "targets" }
    ] },
    { id: "account", label: "Account", items: [
      { label: "Profile", screen: "profile", icon: "coat" },
      { label: "Settings", screen: "settings", icon: "robot" },
      { label: "Messages", screen: "messages", icon: "more" },
      { label: "Points", page: "Points", icon: "points" },
      { label: "Awards", screen: "awards", icon: "awards" },
      { label: "Events", screen: "events", icon: "events" },
      { label: "Fight Club", page: "Fight Club", icon: "attack" },
      { label: "Marketplace", page: "Marketplace", icon: "market" },
      { label: "Bank", page: "Bank", icon: "bank" },
      { label: "Travel Agency", page: "Travel Agency", icon: "travel" },
      { label: "Mercenary", page: "Mercenary", icon: "armory" },
      { label: "Bazaar", screen: "bazaar", icon: "market" },
      { label: "Museum", screen: "museum", icon: "hof" },
      { label: "Hunting", screen: "hunting", icon: "saw" },
      { label: "Bounty Board", screen: "bounty", icon: "attack" },
      { label: "Points Market", screen: "pointsmarket", icon: "bank" },
      { label: "Organized Crime", screen: "oc", icon: "wolf" },
      { label: "Stock Exchange", screen: "exchange", icon: "market" },
      { label: "Racing", screen: "racing", icon: "car" },
      { label: "Company", screen: "company", icon: "tower" },
      { label: "Travel Shops", screen: "travel", icon: "travel" }
    ] }
  ];

  /* The bundled pages that carry an action card: the rail label, and the id the
     card is drawn under. */
  var PAGES = {
    "Jail": "jail",
    "Hospital": "hospital",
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
    "Travel Agency": "travelagency",
    "Bank": "bank"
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
        { k: "group", opts: function () {
          return Object.keys(RC.faction.UPGRADES || {}).map(function (k) { return opt(k, (RC.faction.UPGRADES[k] || {}).name || k); });
        } },
        { k: "upgrade", ph: "Upgrade id" }
      ] },
      { a: "factionBranch", label: "Set branch", fields: [
        { k: "branch", opts: function () { return (RC.faction.BRANCHES || []).map(function (b) { return opt(b.id, b.name); }); } },
        { k: "slot", ph: "Slot", n: 1 }
      ] },
      { a: "factionBranchUnset", label: "Clear branch", fields: [
        { k: "branch", opts: function () { return (RC.faction.BRANCHES || []).map(function (b) { return opt(b.id, b.name); }); } }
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
        { k: "role", opts: function () { return ["picklock", "hacker", "muscle", "lookout", "driver"].map(function (r) { return opt(r, cap(r)); }); } },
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
        { k: "stars", opts: function () {
          return [1, 2, 3, 4, 5, 6, 7].map(function (i) { return opt(String(i), i + (i === 1 ? " star" : " stars")); });
        } },
        { k: "employeeId", ph: "Employee id" }, { k: "targetId", ph: "Target id" }
      ] },
      { a: "companyUpgrade", label: "Buy upgrade", fields: [{ k: "kind", opts: function () {
        return Object.keys(RC.companies.UPGRADE_STEPS || {}).map(function (k) { return opt(k, cap(k)); });
      } }] }
    ],
    travel: [
      { a: "fly", label: "Fly", fields: [        { k: "to", opts: destIds }, { k: "speed", opts: function () {
          return RC.travel.SPEEDS.map(function (s) { return opt(s.id || s.name, s.name); });
        } }] },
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
      { a: "setPilot", label: "Set pilot", fields: [{ k: "on", opts: function () { return [opt("yes", "Yes"), opt("no", "No")]; } }] },
      { a: "openPackAbroad", label: "Open a pack", fields: [{ k: "item", ph: "Pack id" }] },
      { a: "reviveAbroad", label: "Revive abroad" },
      { a: "useMedicineAbroad", label: "Use medicine", fields: [{ k: "item", ph: "Item id" }] },
      { a: "sendMedicine", label: "Send medicine", fields: [{ k: "to", ph: "Player" }, { k: "item", ph: "Item id" }] },
      { a: "sendAbroad", label: "Send a parcel", fields: [{ k: "to", ph: "Player" }, { k: "item", ph: "Item id" }, { k: "qty", ph: "1", n: 1 }] }
    ],
    events: [{ a: "claimPrize", label: "Claim prize", fields: [{ k: "pick", ph: "Option number (0 = first)", n: 1 }] }],
    jail: [
      { a: "jailBail", label: "Pay bail" },
      { a: "jailBust", label: "Bust", fields: [{ k: "target", ph: "Target id" }] },
      { a: "jailSelfBust", label: "Bust myself" },
      { a: "lawyerCard", label: "Lawyer's Business Card" },
      { a: "trialLawyer", label: "Trial Lawyer" },
      { a: "craftSpecialFruitcake", label: "Bake the Special Fruitcake" },
      { a: "sendFruitcake", label: "Send the fruitcake", fields: [{ k: "to", ph: "Player" }] }
    ],
    hospital: [
      { a: "hospitalRevive", label: "Revive", fields: [{ k: "patient", opts: function (s) {
        return (tryCall(function () { return RC.hospital.patients(s); }, []) || []).map(function (r) {
          return opt(r.name, r.name + " · " + mins(r.leftMs) + " left");
        });
      } }] },
      { a: "hospitalUse", label: "Use dose", fields: [{ k: "item", opts: function (s) {
        return (tryCall(function () { return RC.hospital.doseList(s); }, []) || [])
          .filter(function (d) { return d.held > 0; })
          .map(function (d) { return opt(d.id, d.name + " (" + d.held + ")"); });
      } }] },
      { a: "hospitalEarlyDischarge", label: "Early discharge" }
    ],
    items: [
      { a: "use", label: "USE / EQUIP", fields: [{ k: "item", opts: bagItems }] },
      { a: "buy", label: "Purchase", fields: [{ k: "shop", ph: "Shop id" }, { k: "item", ph: "Item id" }, { k: "qty", ph: "1", n: 1 }] },
      { a: "dumpTrash", label: "Trash item", fields: [{ k: "item", opts: bagItems }, { k: "qty", ph: "1", n: 1 }] }
    ],
    missions: [
      { a: "accept", label: "Accept", fields: [{ k: "agent", opts: missionAgents }, { k: "contract", opts: missionContracts }] },
      { a: "completeMission", label: "Complete / collect", fields: [{ k: "contract", opts: openContracts }] },
      { a: "decline", label: "Decline", fields: [{ k: "contract", opts: openContracts }] },
      { a: "buyReward", label: "Buy reward", fields: [{ k: "slot", opts: rewardSlots }] }
    ],
    points: [
      { a: "refill", label: "Refill", fields: [{ k: "which", opts: function () {
        return [["energy", "Energy"], ["nerve", "Nerve"]].map(function (a) { return opt(a[0], a[1]); });
      } }] },
      { a: "buyMerit", label: "Buy a merit" },
      { a: "resetMerits", label: "Reset merits" },
      { a: "pointsPost", label: "Post points order", fields: [
        { k: "side", opts: function () { return [opt("sell", "Sell points"), opt("buy", "Buy points")]; } },
        { k: "price", ph: "Price per point", n: 1 }, { k: "qty", ph: "Points", n: 1 }
      ] },
      { a: "pointsFill", label: "Fill an order", fields: [{ k: "id", opts: pointsOrders }, { k: "qty", ph: "Points", n: 1 }] },
      { a: "pointsCancel", label: "Remove my order", fields: [{ k: "id", opts: ownPointsOrders }] }
    ],
    merits: [
      { a: "spendMerit", label: "Spend merit", fields: [{ k: "id", opts: meritChoices }] },
      { a: "buyMeritUpgrade", label: "Buy upgrade", fields: [{ k: "merit", opts: meritChoices }] },
      { a: "meritResetStep", label: "Ask to reset merits" },
      { a: "meritResetStep", label: "Confirm reset", fields: [{ k: "confirm", ph: "yes" }] }
    ],
    gym: [
      { a: "train", label: "Session", fields: [
        { k: "gym", opts: gymChoices },
        { k: "stat", opts: function () { return RC.gym.STAT_KEYS.map(function (k) { return opt(k, cap(k)); }); } }
      ] },
      { a: "buyGym", label: "Membership", fields: [{ k: "gym", opts: gymChoices }] }
    ],
    market: [
      { a: "pawn", label: "Pawn", fields: [{ k: "item", opts: bagItems }, { k: "qty", ph: "1", n: 1 }] },
      { a: "list", label: "LIST ITEM", fields: [{ k: "item", opts: bagItems }, { k: "qty", ph: "1", n: 1 }, { k: "price", ph: "Unit price", n: 1 }] }
    ],
    jobs: [
      { a: "interview", label: "Ask for an interview", fields: [{ k: "ladder", opts: jobLadders }] },
      { a: "jobInterview", label: "Answer the three questions", fields: [{ k: "ladder", opts: jobLadders },
        { k: "a1", ph: "Q1 option number", n: 1 }, { k: "a2", ph: "Q2 option number", n: 1 }, { k: "a3", ph: "Q3 option number", n: 1 }] },
      { a: "takeJob", label: "Take the job", fields: [{ k: "ladder", opts: jobLadders }] },
      { a: "promote", label: "Ask for a promotion" },
      { a: "jobSpecial", label: "Use the job special" },
      { a: "quitJob", label: "Quit the job" }
    ],
    education: [{ a: "enroll", label: "Enrol in a course", fields: [{ k: "course", opts: courseChoices }] }],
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
    crimes: [{ a: "crime", label: "Attempt", fields: [{ k: "id", opts: crimeChoices }, { k: "sub", ph: "Approach number (0 = first)", n: 1 }] }],
    travelagency: [
      { a: "fly", label: "Fly", fields: [{ k: "to", opts: destIds }, { k: "speed", opts: travelSpeeds }] },
      { a: "travelReturn", label: "Fly home" }
    ],
    citymap: [{ a: "collectFind", label: "Collect a city find", fields: [{ k: "id", ph: "Find id" }] }],
    pharmacy: [{ a: "placeBuy", label: "Buy" }, { a: "placeSell", label: "Sell" }],
    bigal: [{ a: "placeBuy", label: "Buy" }],
    dump: [{ a: "dumpSearch", label: "Search the dump" }, { a: "dumpTrash", label: "Trash an item" }],
    recycling: [{ a: "placeSell", label: "Sell" }],
    pawnshop: [{ a: "placeSell", label: "Sell" }],
    loanshark: [{ a: "loanBorrow", label: "Borrow" }, { a: "loanRepay", label: "Repay" }],
    docks: [{ a: "dockBuy", label: "Buy" }, { a: "dockSell", label: "Sell" }],
    bitsnbobs: [{ a: "placeBuy", label: "Buy" }],
    superstore: [{ a: "placeBuy", label: "Buy" }, { a: "placeSell", label: "Sell" }],
    printstore: [{ a: "placeBuy", label: "Buy" }, { a: "placeSell", label: "Sell" }],
    cyberforce: [{ a: "placeSell", label: "Sell" }],
    jewelry: [{ a: "placeBuy", label: "Buy" }, { a: "placeSell", label: "Sell" }],
    nikeh: [{ a: "placeBuy", label: "Buy" }, { a: "placeSell", label: "Sell" }],
    sweetshop: [{ a: "placeBuy", label: "Buy" }, { a: "placeSell", label: "Sell" }],
    tcclothing: [{ a: "placeBuy", label: "Buy" }, { a: "placeSell", label: "Sell" }],
    postoffice: [{ a: "placeBuy", label: "Buy" }],
    rules: [{ a: "rulesAccept", label: "CONTINUE" }],
    committee: [{ a: "placeNote", label: "Apply to the committee" }],
    visitor: [{ a: "placeNote", label: "Read the visitor guide" }],
    donator: [{ a: "placeNote", label: "Read the Donator benefits" }],
    profile: [
      { a: "profileMessage", label: "Send message", fields: [{ k: "to", ph: "Player" }, { k: "text", ph: "Message" }] },
      { a: "profileBounty", label: "Post bounty", fields: [{ k: "to", ph: "Player" }, { k: "amount", ph: "1000", n: 1 }] }
    ],
    hunting: [
      { a: "hunt", label: "Hunt", fields: [{ k: "session", opts: huntSessions }] }
    ],
    bazaar: [
      { a: "bazaarOpenStall", label: "Buy a bazaar" },
      { a: "bazaarClose", label: "Shut the stall" },
      { a: "bazaarReopen", label: "Open the stall" },
      { a: "bazaarList", label: "List", fields: [
        { k: "item", opts: bagItems }, { k: "qty", ph: "1", n: 1 }, { k: "price", ph: "100", n: 1 }
      ] },
      { a: "bazaarRemove", label: "Take down", fields: [{ k: "id", opts: ownBazaarRows }] },
      { a: "bazaarBuy", label: "Buy", fields: [
        { k: "stall", opts: bazaarStalls }, { k: "row", opts: bazaarRowIds }, { k: "qty", ph: "1", n: 1 }
      ] }
    ],
    museum: [
      { a: "museumExchange", label: "Exchange a set", fields: [
        { k: "table", opts: museumTables }, { k: "sets", ph: "1", n: 1 }
      ] }
    ],
    contests: [],
    newspaper: [],
    bounty: [
      { a: "bountyPost", label: "Post bounty", fields: [
        { k: "target", opts: bountyTargets }, { k: "amount", ph: "1000", n: 1 }
      ] },
      { a: "bountyClaim", label: "Claim", fields: [{ k: "id", opts: bountyRows }] }
    ],
    pointsmarket: [
      { a: "pointsPost", label: "Post order", fields: [
        { k: "side", opts: function () { return [opt("sell", "Sell points"), opt("buy", "Buy points")]; } },
        { k: "price", ph: "45000", n: 1 }, { k: "qty", ph: "1", n: 1 }
      ] },
      { a: "pointsFill", label: "Fill", fields: [
        { k: "id", opts: pointsOrders }, { k: "qty", ph: "1", n: 1 }
      ] },
      { a: "pointsCancel", label: "Cancel", fields: [{ k: "id", opts: ownPointsOrders }] }
    ],
    forum: [
      { a: "forumReply", label: "Post reply", fields: [
        { k: "thread", opts: forumThreadOptions }, { k: "text", ph: "Reply" }
      ] },
      { a: "forumVote", label: "Vote", fields: [
        { k: "thread", opts: forumThreadOptions },
        { k: "dir", opts: function () { return [opt("up", "Up"), opt("down", "Down")]; } }
      ] },
      { a: "forumNewThread", label: "Post thread", fields: [
        { k: "board", opts: forumBoardOptions }, { k: "title", ph: "Title" }, { k: "text", ph: "First post" }
      ] }
    ],
    friends: [
      { a: "friendAdd", label: "Add friend", fields: [{ k: "name", opts: friendCandidates }] },
      { a: "friendRemove", label: "Remove friend", fields: [{ k: "name", opts: friendNames }] }
    ],
    enemies: [
      { a: "enemyAdd", label: "Add enemy", fields: [{ k: "name", opts: friendCandidates }] },
      { a: "enemyRemove", label: "Remove enemy", fields: [{ k: "name", opts: enemyNames }] }
    ],
    targets: [
      { a: "targetAdd", label: "Add target", fields: [{ k: "name", opts: targetCandidates }] },
      { a: "targetRemove", label: "Remove target", fields: [{ k: "name", opts: targetNames }] }
    ],
    invites: [
      { a: "inviteClaim", label: "Claim reward", fields: [{ k: "name", opts: inviteClaimable }] }
    ],
    messages: [
      { a: "mailSend", label: "Send", fields: [
        { k: "to", opts: mailTargets }, { k: "subject", ph: "Subject" },
        { k: "body", ph: "Letter" }, { k: "type", opts: mailTypes }
      ] },
      { a: "mailRead", label: "Read", fields: [{ k: "id", opts: mailRows }] }
    ],
    settings: [
      { a: "settingsGeneral", label: "Save general setting" },
      { a: "settingsAttack", label: "Save attack setting" },
      { a: "settingsGender", label: "Save gender" }
    ]
  };

  /* ------------------------------------------------------- option builders */
  /* Every list in the city is a list of names. A row carries the value the
     action reads and the name the reader sees. */
  function opt(v, l) { return { v: v, l: l == null ? v : l }; }
  function cap(s) { return String(s || "").charAt(0).toUpperCase() + String(s || "").slice(1); }
  /* One source for the bag: the city catalogue the inventory ids are written
     in (RC.shops.source), with the items module's own row as the fallback. The
     Items card, its item box and every bag-backed select read this one list. */
  function bagEntry(id) {
    var city = (RC.shops && RC.shops.source) || {};
    var it = city[id];
    if (it) return { id: id, name: it.name, type: it.cat || it.type || "" };
    var own = tryCall(function () { return RC.items.itemById(id); }, null);
    if (own) return { id: id, name: own.name, type: own.type || "" };
    return null;
  }
  function bagRows(s) {
    return ((s && s.player && s.player.inventory) || [])
      .filter(function (r) { return r && (r.qty || 0) > 0; })
      .map(function (r) {
        return { id: r.id, qty: r.qty, item: bagEntry(r.id) || { id: r.id, name: String(r.id), type: "" } };
      });
  }
  function itemName(id) {
    var it = bagEntry(id);
    return (it && it.name) || String(id);
  }
  function tickers(s) {
    return tryCall(function () {
      return RC.exchange.list(s).map(function (r) { return opt(r.ticker, r.ticker + " — " + (r.label || "")); });
    }, []);
  }
  function carIds() { return (RC.racing.CARS || []).map(function (c) { return opt(c.id, c.name); }); }
  function carKeys(s) {
    return ((s && s.racing && s.racing.cars) || []).map(function (c) { return opt(c.key, c.name || c.car || c.key); });
  }
  function tuneIds() { return (RC.racing.TUNES || []).map(function (t) { return opt(t.id, t.name); }); }
  function trackIds() { return (RC.racing.TRACKS || []).map(function (t) { return opt(t.id, t.name); }); }
  function companyTypes() { return (RC.companies.COMPANY_TYPES || []).map(function (t) { return opt(t.id, t.name); }); }
  function companyIds(s) { return ((s && s.companies) || []).map(function (c) { return opt(c.id, c.name || c.id); }); }
  function companyPositions() {
    return (RC.companies.POSITIONS || []).map(function (p) { return opt(p.id || p, p.name || p.id || p); });
  }
  function destIds() { return (RC.travel.DESTS || []).map(function (d) { return opt(d.id, d.name); }); }
  function shopIds() {
    return (RC.travel.SHOP_IDS || []).map(function (id) { return opt(id, (RC.travel.SHOP_NAMES || {})[id] || id); });
  }
  function propertyIds() { return (RC.property.PROPERTIES || []).map(function (p) { return opt(p.id, p.name); }); }
  function huntSessions() { return Object.keys(RC.travel.HUNT_ANIMALS || {}).map(function (k) { return opt(k, cap(k)); }); }
  function museumTables() { return (RC.museum.TABLES || []).map(function (t) { return opt(t.id, t.name); }); }
  function gymChoices(s) {
    return tryCall(function () {
      /* Unknown (2147483647) and The Jail Gym are not for sale. */
      var list = RC.gym.purchasableList ? RC.gym.purchasableList(s) :
        (RC.gym.gymList ? RC.gym.gymList(s) : Object.keys(RC.gym.GYMS || {}).map(function (id) { return { id: id, name: id }; }))
          .filter(function (g) { return !g.jail && g.cost !== 2147483647; });
      return list.map(function (g) { return opt(g.id, g.name || g.id); });
    }, []);
  }
  /* The bazaar's boxes are lists of what the save already holds, not typed ids. */
  function bagItems(s) {
    return bagRows(s).map(function (r) { return opt(r.id, r.item.name + " × " + r.qty); });
  }
  function ownBazaarRows(s) {
    return tryCall(function () {
      return RC.bazaar.listings(s).map(function (r) { return opt(r.id, r.name + " × " + r.qty); });
    }, []);
  }
  function bazaarStalls(s) {
    return tryCall(function () {
      return RC.bazaar.directory(s).filter(function (d) { return !d.mine; })
        .map(function (d) { return opt(d.id, d.name); });
    }, []);
  }
  function bazaarRowIds(s) {
    return tryCall(function () {
      var out = [];
      RC.bazaar.directory(s).forEach(function (d) {
        if (d.mine) return;
        d.rows.forEach(function (r) { out.push(opt(r.id, r.name + " × " + r.qty + " — " + d.name)); });
      });
      return out;
    }, []);
  }
  function pointsOrders(s) {
    return tryCall(function () {
      return RC.pointsMarket.orders(s).filter(function (o) { return !o.mine; })
        .map(function (o) { return opt(o.id, (o.side === "sell" ? "Sell " : "Buy ") + o.qty + " @ " + money(o.price) + " — " + o.from); });
    }, []);
  }
  function mailTargets(s) {
    return ((s && s.rivals) || []).filter(function (r) { return r && r.name; })
      .map(function (r) { return opt(r.name, r.name); });
  }
  function mailTypes() { return (RC.messages.TYPES || []).map(function (t) { return opt(t.id, t.name); }); }
  function bountyTargets(s) {
    return ((s && s.rivals) || []).filter(function (r) { return r && r.name; })
      .map(function (r) { return opt(r.name, r.name); });
  }
  function bountyRows(s) {
    return tryCall(function () {
      return RC.bounty.open(s).map(function (b) { return opt(b.id, b.target + " — " + money(b.amount)); });
    }, []);
  }
  function ownPointsOrders(s) {
    return tryCall(function () {
      return RC.pointsMarket.orders(s).filter(function (o) { return o.mine; })
        .map(function (o) { return opt(o.id, (o.side === "sell" ? "Sell " : "Buy ") + o.qty + " @ " + money(o.price)); });
    }, []);
  }
  function mailRows(s) {
    return tryCall(function () {
      return RC.messages.inbox(s).map(function (m) { return opt(m.id, m.from + " — " + m.subject); });
    }, []);
  }
  function museumTables() { return (RC.museum.TABLES || []).map(function (t) { return t.id; }); }
  function forumThreadOptions(s) {
    return tryCall(function () {
      return RC.forum.threads(s).map(function (t) { return opt(t.id, t.title); });
    }, []);
  }
  function forumBoardOptions() {
    return tryCall(function () {
      return RC.forum.allBoards().map(function (b) { return opt(b.id, b.name); });
    }, []);
  }
  function friendCandidates(s) {
    return tryCall(function () {
      return RC.friends.candidates(s).map(function (n) { return opt(n, n); });
    }, []);
  }
  function friendNames(s) {
    return tryCall(function () {
      return RC.friends.rows(s, "friends").map(function (r) { return opt(r.name, r.name); });
    }, []);
  }
  function enemyNames(s) {
    return tryCall(function () {
      return RC.friends.rows(s, "enemies").map(function (r) { return opt(r.name, r.name); });
    }, []);
  }
  function targetCandidates(s) {
    return tryCall(function () {
      return RC.targets.candidates(s).map(function (n) { return opt(n, n); });
    }, []);
  }
  function targetNames(s) {
    return tryCall(function () {
      return RC.targets.rows(s).map(function (r) { return opt(r.name, r.name); });
    }, []);
  }
  function inviteClaimable(s) {
    return tryCall(function () {
      return RC.invites.claimable(s).map(function (r) { return opt(r.name, r.name + " — level " + r.level); });
    }, []);
  }

  /* Choices drawn from each module's own table, so a select never carries a
     second copy of a list. */
  function crimeChoices() {
    return ((RC.crimes && RC.crimes.CRIMES) || []).map(function (c) { return opt(c.id, c.name); });
  }
  function jobLadders() {
    return ((RC.jobs && RC.jobs.JOB_LADDERS) || []).map(function (l) { return opt(l.id, l.name); });
  }
  function courseChoices() {
    return ((RC.education && RC.education.COURSES) || []).map(function (c) { return opt(c.id, c.code + " " + c.name); });
  }
  function meritChoices() {
    return ((RC.merits && RC.merits.MERITS) || []).map(function (m) { return opt(m.id, m.name); });
  }
  function missionAgents() {
    return ((RC.missions && RC.missions.AGENTS) || []).filter(function (a) { return a !== "Amanda"; })
      .map(function (a) { return opt(a, a); });
  }
  function missionContracts() {
    return ((RC.missions && RC.missions.CONTRACTS) || []).map(function (c) { return opt(c.id, c.name); });
  }
  function openContracts(s) {
    return tryCall(function () {
      return ((s.player && s.player.mission) || []).filter(function (m) { return m && m.active; })
        .map(function (m) { return opt(m.id, m.name + (m.done ? " — ready" : " — open")); });
    }, []);
  }
  function rewardSlots() {
    return [0, 1, 2, 3, 4, 5].map(function (i) { return opt(i, "Slot " + (i + 1)); });
  }
  function travelSpeeds() {
    return [["standard", "Standard"], ["airstrip", "Airstrip"], ["wlt", "WLT"], ["business", "Business Class"]]
      .map(function (a) { return opt(a[0], a[1]); });
  }

  /* The options that need the live save are built here, where a select is drawn. */
  function optsFor(spec, s) {
    try { return spec.opts(s) || []; } catch (e) { return []; }
  }
  /* ------------------------------------------------------------- html bits */

  function wrap(name) {
    var row = ACTIONS[name] || [];
    return function (s) { return row.map(function (spec) { return form(spec, s); }).join(""); };
  }

  function form(spec, s) {
    var fields = (spec.fields || []).map(function (f) {
      if (f.opts) {
        /* A field carries the builder itself, so it is handed over as the
           spec's own opts; the builder's name still selects the two that need
           the live save. */
        var list = optsFor({ name: f.opts.name, opts: f.opts }, s);
        /* An empty box still prints a line, so a reader never sees a blank
           select and the form keeps its shape. */
        if (!list.length) list = [{ v: "", l: "Nothing to pick yet" }];
        return '<select data-k="' + esc(f.k) + '">' + list.map(function (v) {
          /* A row is either a bare value or {v, l}: the value the action reads
             and the name the reader sees. */
          var val = v && typeof v === "object" ? v.v : v;
          var lab = v && typeof v === "object" ? (v.l == null ? v.v : v.l) : v;
          return '<option value="' + esc(val) + '">' + esc(lab) + "</option>";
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
      '<div class="panel-body">' +
      '<div id="rift-shell-result" class="rf-shell-result" role="status" aria-live="polite" hidden></div>' +
      body + "</div></section>";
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

  function logAge(at) {
    var diff = Math.max(0, now() - (Number(at) || 0));
    if (diff < 60000) return "just now";
    if (diff < 3600000) return Math.floor(diff / 60000) + "m ago";
    if (diff < 86400000) return Math.floor(diff / 3600000) + "h ago";
    return Math.floor(diff / 86400000) + "d ago";
  }
  function logIcon(type) {
    var map = { fight: "⚔", escape: "↩", bazaar: "▣", theft: "✹", trade: "⇄", smuggle: "✉", bounty: "◎", oc: "☠", drug: "✚", book: "▤", race: "➤", travel: "✈", company: "▦", crime: "⚑", note: "•" };
    return '<span class="rf-log-icon rf-log-' + esc(type || "note") + '" aria-hidden="true">' + (map[type] || "•") + "</span>";
  }
  function eventsScreen(s) {
    var page = tryCall(function () { return RC.events.entries(s, { limit: 200 }); }, { rows: [], total: 0, unread: 0 });
    var all = page.rows || [];
    var types = tryCall(function () { return RC.events.TYPES || {}; }, {}) || {};
    var kept = all.filter(function (e) {
      if (logCategory !== "all" && e.type !== logCategory) return false;
      if (logType === "unread" && e.seen) return false;
      if (logTime === "today" && (now() - e.at) > 86400000) return false;
      if (logTime === "week" && (now() - e.at) > 7 * 86400000) return false;
      return true;
    });
    var catOpts = '<option value="all"' + (logCategory === "all" ? " selected" : "") + '>All Categories</option>' + Object.keys(types).map(function (k) {
      return '<option value="' + esc(k) + '"' + (logCategory === k ? " selected" : "") + '>' + esc(types[k].label || k) + '</option>';
    }).join("");
    var typeOpts = '<option value="all"' + (logType === "all" ? " selected" : "") + '>All Logs</option><option value="unread"' + (logType === "unread" ? " selected" : "") + '>Unread only</option>';
    var timeOpts = '<option value="all"' + (logTime === "all" ? " selected" : "") + '>All Time</option><option value="today"' + (logTime === "today" ? " selected" : "") + '>Last 24 hours</option><option value="week"' + (logTime === "week" ? " selected" : "") + '>Last 7 days</option>';
    var filters = '<div class="rf-log-filters">' +
      '<select data-log-filter="category" aria-label="Category">' + catOpts + '</select>' +
      '<select data-log-filter="type" aria-label="Log">' + typeOpts + '</select>' +
      '<select data-log-filter="time" aria-label="Time">' + timeOpts + '</select></div>';
    var rows = kept.map(function (e) {
      return '<div class="rf-log-row">' + logIcon(e.type) +
        '<span class="rf-log-text">' + esc(e.text) + '</span>' +
        '<span class="rf-log-age">' + esc(logAge(e.at)) + (e.seen ? "" : " · new") + '</span></div>';
    }).join("");
    var prize = tryCall(function () { return RC.books.prizePanel(s, now()); }, "") || "";
    return prize + '<div class="rf-toolbar"><span class="small muted">' + num(kept.length) + " of " + num(page.total) + " entries · " + num(page.unread) +
      ' unread</span><button type="button" class="btn btn-sm" data-shell="read">Mark all read</button></div>' + filters +
      (rows ? '<div class="rf-log-list">' + rows + '</div>' : '<p class="muted small">No log entries in this filter yet.</p>') +
      '<div class="rf-actions">' + wrap("events")(s) + "</div>";
  }
  function paintTopClock() {
    if (!doc || !doc.body) return;
    var bar = doc.querySelector(".topbar");
    var s = state();
    if (!s) return;
    var wrapEl = doc.getElementById("rift-top-clock");
    if (!wrapEl) {
      wrapEl = doc.createElement("div");
      wrapEl.id = "rift-top-clock";
      wrapEl.className = "rf-top-clock";
      doc.body.appendChild(wrapEl);
    }
    if (wrapEl.parentNode !== doc.body) doc.body.appendChild(wrapEl);
    if (bar && bar.getBoundingClientRect) {
      var br = bar.getBoundingClientRect();
      var vw = (doc.documentElement && doc.documentElement.clientWidth) || global.innerWidth || 0;
      if (br && (br.width || br.height) && vw) {
        wrapEl.style.top = Math.max(4, Math.round(br.top + (br.height - 36) / 2)) + "px";
        wrapEl.style.right = Math.max(4, Math.round(vw - br.right + 8)) + "px";
      }
    }
    var page = tryCall(function () { return RC.events.entries(s, { limit: 5 }); }, { rows: [] }) || { rows: [] };
    var recent = (page.rows || []).map(function (e) {
      return '<button type="button" class="rf-top-clockrow" data-rift-route="events">' + logIcon(e.type) +
        '<span class="rf-top-clocktext">' + esc(e.text) + '</span><span class="rf-top-clockage">' + esc(logAge(e.at)) + '</span></button>';
    }).join("");
    var html = '<button type="button" class="rf-top-clockbtn" data-top-clock="1" aria-label="Event log" aria-expanded="' + (clockOpen ? "true" : "false") + '">' +
      '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="7"/><path d="M9 4.5V9l3 2"/></svg></button>';
    if (clockOpen) {
      html += '<div class="rf-top-clockmenu" role="menu"><div class="rf-top-clockhead">Recent entries</div>' +
        (recent || '<div class="rf-top-clockempty">No entries yet.</div>') +
        '<button type="button" class="rf-top-clockview" data-view-log="1">View Log</button></div>';
    }
    if (wrapEl.getAttribute("data-rf-html") !== html) {
      wrapEl.setAttribute("data-rf-html", html);
      wrapEl.innerHTML = html;
    }
  }

  /* Issue #128: Awards. Honours and medals come from data/awards.json through
     RC.awards; the player's own save decides which are locked. Merits stay the
     module's own twenty-seven upgrades. */
  var AWARD_MERIT_IDS = [
    "nerveBar", "critRate", "lifePoints", "crimeProgression", "eduLength", "awareness", "bankInterest",
    "looting", "stealth", "hospitalizing", "addictionMitigation", "employeeEffectiveness", "brawn",
    "protection", "sharpness", "evasion", "heavyArtillery", "machineGun", "rifle", "smg", "shotgun",
    "pistol", "club", "piercing", "slashing", "mechanical", "temporary"
  ];
  var AWARD_MERIT_EFFECTS = {
    nerveBar: "Increases maximum nerve bar by 1 point",
    critRate: "Increases critical hit rate by 0.5%",
    lifePoints: "Increases maximum life by 5%",
    crimeProgression: "Increases crime experience and skill gain by 1%",
    eduLength: "Decreases education course length by 2%",
    awareness: "Increases frequency of items appearing in the city by 20%",
    bankInterest: "Increases bank interest by 5%",
    looting: "Increases money gained from mugging by 5%",
    stealth: "Increases stealth during outgoing attacks by +0.2",
    hospitalizing: "Increases hospitalization time by 5%",
    addictionMitigation: "Reduces the negative effects of addiction by 2%",
    employeeEffectiveness: "Increases employee effectiveness by +1",
    brawn: "Gives a passive bonus to strength of 3%",
    protection: "Gives a passive bonus to defense of 3%",
    sharpness: "Gives a passive bonus to speed of 3%",
    evasion: "Gives a passive bonus to dexterity of 3%",
    heavyArtillery: "Increases damage by 1% and accuracy by 0.2 with Heavy Artillery weapons",
    machineGun: "Increases damage by 1% and accuracy by 0.2 with Machine Gun weapons",
    rifle: "Increases damage by 1% and accuracy by 0.2 with Rifle weapons",
    smg: "Increases damage by 1% and accuracy by 0.2 with SMG weapons",
    shotgun: "Increases damage by 1% and accuracy by 0.2 with Shotgun weapons",
    pistol: "Increases damage by 1% and accuracy by 0.2 with Pistol weapons",
    club: "Increases damage by 1% and accuracy by 0.2 with Club weapons",
    piercing: "Increases damage by 1% and accuracy by 0.2 with Piercing weapons",
    slashing: "Increases damage by 1% and accuracy by 0.2 with Slashing weapons",
    mechanical: "Increases damage by 1% and accuracy by 0.2 with Mechanical weapons",
    temporary: "Increases damage by 1% and accuracy by 0.2 with Temporary weapons"
  };
  /* Decorative ring marks, one per merit id; a star stands in for any other id. */
  var AWARD_MERIT_MARKS = {
    nerveBar: '<path d="M8.5 2v5H4l5.5 8V10H14z"/>',
    critRate: '<path d="M8.5 2l1.6 4 4.2.5-3.1 2.9.8 4.1-3.5-2-3.5 2 .8-4.1L2.7 6.5 6.9 6z"/>',
    lifePoints: '<path d="M8.5 14S3 10.6 3 6.8A3 3 0 0 1 8.5 5a3 3 0 0 1 5.5 1.8C14 10.6 8.5 14 8.5 14z"/>',
    crimeProgression: '<path d="M3 14l4-4 3 2 4-6"/><path d="M11 6h3v3"/>',
    eduLength: '<path d="M3 4h4a2 2 0 0 1 2 2 2 2 0 0 1 2-2h3v9h-3a2 2 0 0 0-2 1 2 2 0 0 0-2-1H3z"/><path d="M9 6v8"/>',
    awareness: '<path d="M2 8.5S4.5 4.5 8.5 4.5 15 8.5 15 8.5 12.5 12.5 8.5 12.5 2 8.5 2 8.5z"/><circle cx="8.5" cy="8.5" r="2"/>',
    bankInterest: '<path d="M2.5 6.5L8.5 3l6 3.5z"/><path d="M4 7v5M8.5 7v5M13 7v5M2.5 14h12"/>',
    looting: '<path d="M4 7h9l1 7H3z"/><path d="M6 7V5.5a2.5 2.5 0 0 1 5 0V7"/>',
    stealth: '<path d="M2.5 5.5c3-1 9-1 12 0 0 5-2 6-6 6s-6-1-6-6z"/><path d="M5.5 8h1.5M10 8h1.5"/>',
    hospitalizing: '<path d="M7 3h3v4h4v3h-4v4H7v-4H3V7h4z"/>',
    addictionMitigation: '<path d="M8.5 2.5S4.5 7 4.5 10a4 4 0 0 0 8 0c0-3-4-7.5-4-7.5z"/>',
    employeeEffectiveness: '<circle cx="8.5" cy="6" r="2.5"/><path d="M3.5 14a5 5 0 0 1 10 0"/>',
    brawn: '<path d="M2.5 8.5h12M4 5.5v6M6 6.5v4M11 6.5v4M13 5.5v6"/>',
    protection: '<path d="M8.5 2.5l5 2v4c0 3-2.2 5-5 6-2.8-1-5-3-5-6v-4z"/>',
    sharpness: '<path d="M9.5 2L4 9.5h4L7 15l5.5-7.5h-4z"/>',
    evasion: '<path d="M3 6h7a2 2 0 1 0-2-2M3 9h10a2 2 0 1 1-2 2M4 12h5a1.5 1.5 0 1 1-1.5 1.5"/>',
    heavyArtillery: '<path d="M3 12l6-6M7 14l7-7M9 4l4 4"/><circle cx="12" cy="12" r="2"/>',
    machineGun: '<path d="M2 7h10v3H7v4H5v-4H2z"/><path d="M12 8h3"/>',
    rifle: '<path d="M2 9l11-4 2 2-4 3H8l-2 4H4l1-4H2z"/>',
    smg: '<path d="M3 6h9v4H8v3H6v-3H3z"/><path d="M12 7h2M5 10v3"/>',
    shotgun: '<path d="M2 8h12v2H8v3H6v-3H2z"/>',
    pistol: '<path d="M4 5h9v3H9l-1 5H5l1-5H4z"/>',
    club: '<path d="M4 13l6-7M10 3l3 4-2 2-3-4z"/><path d="M3.5 13.5l1 1"/>',
    piercing: '<path d="M3 12L13 4M9 4h4v4"/><path d="M3 8l3 3M7 4l3 3"/>',
    slashing: '<path d="M3 13C7 9 10 6 14 3M5 4l8 9"/><path d="M4 13l2-2"/>',
    mechanical: '<circle cx="8.5" cy="8.5" r="2.5"/><path d="M8.5 2v2M8.5 13v2M2 8.5h2M13 8.5h2M3.9 3.9l1.4 1.4M11.7 11.7l1.4 1.4M13.1 3.9l-1.4 1.4M5.3 11.7l-1.4 1.4"/>',
    temporary: '<path d="M4 2.5h9M4 14.5h9M5 2.5c0 3 3.5 4.5 3.5 6S5 12 5 14.5M12 2.5c0 3-3.5 4.5-3.5 6s3.5 3.5 3.5 6"/>'
  };

  function awardGlyph() {
    return '<svg class="award-glyph" width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true" focusable="false">' +
      '<circle cx="5.5" cy="5.5" r="3.6"/><path d="M8.2 8.2L11.4 11.4"/></svg>';
  }
  function awardStarMark() {
    return '<path d="M8.5 2.2l1.9 4.1 4.4.6-3.2 3.1.8 4.4-3.9-2.1-3.9 2.1.8-4.4L2.2 6.9l4.4-.6z"/>';
  }
  function awardMeritMark(id) {
    return '<svg width="17" height="17" viewBox="0 0 17 17" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      (AWARD_MERIT_MARKS[id] || awardStarMark()) + '</svg>';
  }
  function awardInitialTab() {
    var h = String((global.location && global.location.hash) || "").replace(/^#/, "").toLowerCase();
    return h === "medals" || h === "merits" ? h : "honours";
  }
  function awardCategoryLabel(c) {
    var k = String(c || "");
    var map = { networth: "Net Worth", misc: "Miscellaneous", fight: "Fighting", weapon: "Weapon Mastery", default: "Default" };
    if (map[k]) return map[k];
    return k.replace(/_/g, " ").replace(/\b\w/g, function (ch) { return ch.toUpperCase(); });
  }
  function awardSelect(group, labels, labelText) {
    var cur = awardFilter[group] || "All";
    if (labels.indexOf(cur) < 0) cur = "All";
    var options = labels.map(function (label) {
      return '<option value="' + esc(label) + '"' + (label === cur ? " selected" : "") + ">" + esc(awardCategoryLabel(label)) + "</option>";
    }).join("");
    return '<div class="award-drop"><select class="award-select" data-award-filter="' + esc(group) +
      '" aria-label="' + esc(labelText) + '">' + options + "</select></div>";
  }
  function awardValue(s, a) {
    var c = a && a.condition, p = (s && s.player) || {};
    if (!c) return null;
    if (c.type === "counter" || c.type === "set") {
      var cur = Number((p.counters || {})[c.counter]) || 0;
      var need = Number(c.need) || 0;
      if (cur < 0) cur = 0;
      return { cur: cur, need: need, pct: need > 0 ? Math.min(100, Math.round(cur / need * 100)) : 0 };
    }
    if (c.type === "flag") {
      var on = !!(p.flags && p.flags[c.flag]);
      return { cur: on ? 1 : 0, need: 1, pct: on ? 100 : 0 };
    }
    return { cur: 0, need: 1, pct: 0 };
  }
  function awardProgressHtml(val) {
    if (!val) return "";
    var label = num(val.cur) + " / " + num(val.need);
    var pct = Math.max(0, Math.min(100, Number(val.pct) || 0));
    return '<div class="award-prog" role="img" aria-label="' + esc(label) + '">' +
      '<span class="award-prog-fill" style="width:' + pct + '%"></span>' +
      '<span class="award-prog-text">' + esc(label) + "</span></div>";
  }
  function awardLockSmall() {
    return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7.9 10.2V7.1a4.1 4.1 0 0 1 8.2 0v3.1"/><rect x="4.6" y="10.2" width="14.8" height="10.2" rx="2.5"/></svg>';
  }
  function awardLockSilhouette() {
    return '<svg class="award-locksil" viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true" focusable="false"><path d="M7.2 10.4V7.3a4.8 4.8 0 0 1 9.6 0v3.1h1.4c.9 0 1.6.7 1.6 1.6v7.6c0 .9-.7 1.6-1.6 1.6H5.8c-.9 0-1.6-.7-1.6-1.6V12c0-.9.7-1.6 1.6-1.6h1.4zm2.1 0h5.4V7.3a2.7 2.7 0 0 0-5.4 0v3.1z"/></svg>';
  }
  function awardChevron() {
    return '<svg class="award-chev" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 3l5 5-5 5"/></svg>';
  }
  function awardMedalFamilies(A) {
    var order = [], by = {};
    for (var i = 0; i < A.MEDALS.length; i++) {
      var m = A.MEDALS[i], c = m.category || "miscellaneous";
      if (!by[c]) { by[c] = []; order.push(c); }
      by[c].push(m);
    }
    return order.map(function (c) {
      return { id: c, name: awardCategoryLabel(c), medals: by[c] };
    });
  }
  function awardHonourCategories(A) {
    var labels = ["All"], seen = { "All": true };
    for (var i = 0; i < A.HONOURS.length; i++) {
      var c = A.HONOURS[i].category || "misc";
      if (!seen[c]) { seen[c] = true; labels.push(c); }
    }
    return labels;
  }
  function awardWhenText(at) {
    var text = tryCall(function () { return RC.events.stamp(at); }, "");
    return text ? String(text).slice(0, 10) : "Date not recorded";
  }
  function awardMedalWhen(s, m) {
    var p = (s && s.player) || null;
    if (!p) return "Date not recorded";
    var key = m.key || ("m" + m.id);
    var dates = p.awardDates && typeof p.awardDates === "object" ? p.awardDates : null;
    var at = dates ? Number(dates[key]) : 0;
    return at > 0 ? awardWhenText(at) : "Date not recorded";
  }
  function awardHonourRow(s, a, A, chosen) {
    var earned = A.isEarned(s, a.key);
    var on = earned && (chosen === a.key || chosen === String(a.key).replace(/^h/, "") || chosen === String(a.id));
    if (earned) {
      var n = String(a.name || "");
      var fs = n.length > 24 ? 8.5 : n.length > 19 ? 9.5 : 10.5;
      return '<div class="award-hrow award-honour is-earned' + (on ? " is-chosen" : "") +
        '" data-award-key="' + esc(a.key) + '" data-award-earned="1">' +
        '<button type="button" class="award-plate' + (on ? " is-chosen" : "") + '" data-award-honor="' + esc(a.key) +
        '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="' + esc(n + (on ? " — your chosen honour" : " — choose this honour")) +
        '" title="' + esc(n + (a.description ? ": " + a.description : "")) + '">' +
        '<img class="award-plate-art" src="/assets/awards/honours/' + esc(a.id) + '.png" srcset="/assets/awards/honours/' + esc(a.id) +
        '.png 1x, /assets/awards/honours/' + esc(a.id) + '@2x.png 2x" width="200" height="19" alt="">' +
        '<span class="award-plate-name" style="font-size:' + fs + 'px">' + esc(n) + '</span></button></div>';
    }
    var val = a.condition ? awardValue(s, a) : null;
    return '<div class="award-hrow award-honour is-locked" data-award-key="' + esc(a.key) + '" data-award-earned="0">' +
      '<span class="award-hlock" aria-hidden="true">' + awardLockSmall() + '</span>' +
      '<div class="award-hmain">' +
        '<div class="award-hname">' + esc(a.name) + '</div>' +
        (val ? awardProgressHtml(val) : "") +
        '<p class="award-req">' + esc(A.conditionText(a)) + "</p>" +
      "</div></div>";
  }
  function awardHonoursPanel(s) {
    var A = tryCall(function () { return RC.awards; }, null);
    if (!A) return '<p class="small muted">The awards module is not loaded.</p>';
    var p = s.player || {};
    var cats = awardHonourCategories(A);
    var cur = awardFilter.honours || "All";
    if (cats.indexOf(cur) < 0) cur = "All";
    var list = A.HONOURS.filter(function (a) { return cur === "All" || a.category === cur; });
    var chosen = p.honourBar != null ? String(p.honourBar) : "";
    var rows = list.map(function (a) { return awardHonourRow(s, a, A, chosen); }).join("");
    return awardSelect("honours", cats, "Honour category") +
      '<div class="award-hlist" data-award-list="honours">' + rows + "</div>";
  }
  function awardMedalRow(s, m, A) {
    var earned = A.isEarned(s, m.key);
    var cond = A.conditionText(m);
    var art;
    if (earned) {
      art = '<span class="award-medal-art"><img class="award-medal-img" src="/assets/awards/medals/' + esc(m.id) +
        '.png" srcset="/assets/awards/medals/' + esc(m.id) + '.png 1x, /assets/awards/medals/' + esc(m.id) +
        '@2x.png 2x, /assets/awards/medals/' + esc(m.id) + '@3x.png 3x" width="33" height="65" alt="" onerror="this.parentNode.classList.add(\'is-missing\')">' +
        '<span class="award-medal-fallback" aria-hidden="true">' + awardLockSilhouette() + "</span></span>";
    } else {
      art = '<span class="award-medal-art is-locked" aria-hidden="true"><span class="award-medal-fallback">' + awardLockSilhouette() + "</span></span>";
    }
    return '<div class="award-medalrow ' + (earned ? "is-earned" : "is-locked") + '" data-award-key="' + esc(m.key) +
      '" data-award-earned="' + (earned ? "1" : "0") + '">' + art +
      '<div class="award-medalmain"><div class="award-medalhead"><strong class="award-medalname">' + esc(m.name) + "</strong>" +
      (earned ? "" : '<span class="award-lock">Locked</span>') + "</div>" +
      '<p class="award-req">' + esc(cond) + "</p></div></div>";
  }
  function awardMedalsPanel(s) {
    var A = tryCall(function () { return RC.awards; }, null);
    if (!A) return '<p class="small muted">The awards module is not loaded.</p>';
    var fams = awardMedalFamilies(A);
    var cats = ["All"].concat(fams.map(function (f) { return f.id; }));
    var cur = awardFilter.medals || "All";
    if (cats.indexOf(cur) < 0) cur = "All";
    var shown = fams.filter(function (f) { return cur === "All" || f.id === cur; });
    var blocks = shown.map(function (f) {
      var earned = 0, i;
      for (i = 0; i < f.medals.length; i++) if (A.isEarned(s, f.medals[i].key)) earned++;
      var total = f.medals.length;
      var open = awardMedalOpen === f.id;
      var pct = total > 0 ? Math.round(earned / total * 100) : 0;
      var rows = open ? '<div class="award-fammedals">' + f.medals.map(function (m) { return awardMedalRow(s, m, A); }).join("") + "</div>" : "";
      return '<section class="award-family' + (open ? " is-open" : "") + '" data-award-family="' + esc(f.id) + '">' +
        '<button type="button" class="award-famrow" data-award-family-toggle="' + esc(f.id) + '" aria-expanded="' + (open ? "true" : "false") + '">' +
          '<span class="award-famname">' + esc(f.name) + "</span>" +
          '<span class="award-famcount">' + earned + " / " + total + "</span>" +
          '<span class="award-famchev" aria-hidden="true">' + awardChevron() + "</span>" +
        "</button>" +
        '<div class="award-fambar" role="img" aria-label="' + esc(f.name + ": " + earned + " of " + total) + '"><span class="award-fambar-fill" style="width:' + pct + '%"></span></div>' +
        rows + "</section>";
    }).join("");
    return awardSelect("medals", cats, "Medal family") +
      '<div class="award-famlist" data-award-list="medals">' + blocks + "</div>";
  }
  function awardMeritCard(s, id) {
    var M = tryCall(function () { return RC.merits; }, null);
    var info = M ? tryCall(function () { return M.meritById(id); }, null) : null;
    var name = (info && info.name) || id;
    var max = M ? Number(M.MAX_LEVEL) || 10 : 10;
    var level = M ? tryCall(function () { return Number(M.levelOf(s, id)) || 0; }, 0) : 0;
    var cost = M ? tryCall(function () { return Number(M.costOf(s, id)) || 0; }, 0) : level + 1;
    var merits = Number((s.player && s.player.merits) || 0);
    var effect = AWARD_MERIT_EFFECTS[id] || "";
    var maxed = level >= max;
    var short = !maxed && merits < cost;
    var off = maxed || short;
    var unit = cost === 1 ? "merit" : "merits";
    var aria = maxed
      ? name + ", level " + level + " of " + max + ". Maxed out."
      : short
        ? name + ", level " + level + " of " + max + ". You need " + cost + " " + unit + " for the next level."
        : name + ", level " + level + " of " + max + ". Spend " + cost + " " + unit + ": " + effect + ".";
    return '<button type="button" class="award-meritrow' + (off ? " is-off" : "") + '" data-action="spendMerit" data-args=\'' +
      esc(JSON.stringify({ id: id })) + '\'' + (off ? " disabled" : "") + ' aria-label="' + esc(aria) + '">' +
      '<span class="award-ring is-dashed" aria-hidden="true">' + awardMeritMark(id) + "</span>" +
      '<span class="award-meritmain"><span class="award-meritline"><span class="award-meritname">' + esc(name) +
      '</span><span class="award-count">Level <b>' + level + "</b> / " + max + "</span></span>" +
      '<span class="award-meriteffect">' + esc(effect) + "</span>" +
      '<span class="award-meritcost">' + (maxed ? "Max level reached" : "Next level costs " + cost + " " + unit) + "</span></span></button>";
  }
  function awardMeritsPanel(s) {
    var p = s.player || {};
    var available = Number(p.merits || 0);
    var medals = Number(p.medals || 0);
    var honors = Number(p.honors || 0);
    var spent = 0;
    if (p.meritSpent && typeof p.meritSpent === "object") {
      Object.keys(p.meritSpent).forEach(function (k) { spent += Number(p.meritSpent[k]) || 0; });
    }
    var brief = '<div class="award-brief"><p class="award-brief-copy">You have <strong>' + available +
      " merits</strong> to spend on anything you would like on the list below. You've earned these merits by attaining <strong>" +
      medals + " medals</strong> and <strong>" + honors + " honors</strong>. The enhancements are incremental and will go up in cost the more you upgrade them. For example, if you pay one merit to upgrade an improvement, next time you want to upgrade it you will need to pay two merits, after that three etc.</p>" +
      '<div class="award-stats"><span class="award-stat"><span class="award-disc is-ochre" aria-hidden="true">' +
      '<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M6 1l1.3 3.7L11 6 7.3 7.3 6 11 4.7 7.3 1 6l3.7-1.3z"/></svg></span>Available Merits: <strong class="award-fig is-ochre">' +
      available + '</strong></span><span class="award-stat"><span class="award-disc is-ink" aria-hidden="true">' +
      '<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M6 1.5L10.5 6 6 10.5 1.5 6z"/></svg></span>Merits Used: <strong class="award-fig">' +
      spent + "</strong></span></div></div>";
    var M = tryCall(function () { return RC.merits; }, null);
    var groups = ["All"], seenG = { "All": true };
    if (M && M.MERITS) {
      for (var mi = 0; mi < M.MERITS.length; mi++) {
        var g = M.MERITS[mi].group || "misc";
        if (!seenG[g]) { seenG[g] = true; groups.push(g); }
      }
    }
    var curG = awardFilter.merits || "All";
    if (groups.indexOf(curG) < 0) curG = "All";
    var ids = AWARD_MERIT_IDS.filter(function (id) {
      if (curG === "All") return true;
      var info = M ? tryCall(function () { return M.meritById(id); }, null) : null;
      return (info && info.group ? info.group : "misc") === curG;
    });
    var cards = ids.map(function (id) { return awardMeritCard(s, id); }).join("");
    return brief + awardSelect("merits", groups, "Merit category") +
      '<div class="award-merits" data-award-list="merits">' + cards + "</div>";
  }
  function awardsScreen(s) {
    if (awardsTab === null) awardsTab = awardInitialTab();
    var tab = awardsTab === "medals" || awardsTab === "merits" ? awardsTab : "honours";
    var tabs = [["honours", "HONORS"], ["medals", "MEDALS"], ["merits", "MERITS"]].map(function (t) {
      var on = t[0] === tab;
      return '<button type="button" role="tab" id="award-tab-' + t[0] + '" aria-controls="award-panel-' + t[0] +
        '" aria-selected="' + (on ? "true" : "false") + '" class="award-tab' + (on ? " is-on" : "") +
        '" data-award-tab="' + t[0] + '"><span>' + t[1] + "</span>" + awardGlyph() + "</button>";
    }).join("");
    function panel(id, html) {
      return '<div class="award-panel" role="tabpanel" id="award-panel-' + id + '" aria-labelledby="award-tab-' + id +
        '" data-award-panel="' + id + '"' + (tab === id ? "" : " hidden") + ">" + html + "</div>";
    }
    var body = '<div class="award-tabs" role="tablist" aria-label="Awards">' + tabs + "</div>" +
      panel("honours", awardHonoursPanel(s)) + panel("medals", awardMedalsPanel(s)) + panel("merits", awardMeritsPanel(s));
    return frame({ id: "awards", title: "Awards",
      guide: "Honours, medals and the merits they pay for.",
      links: [{ route: "citymap", label: "City map" }] }, body);
  }

  /* ------------------------------------------------------------ the frame
     One frame for the seven city pages. A page gives it a title, a line of
     guide, a short link strip on the right and its body; the frame draws the
     header, the guide bar with its i, and the box the body sits in. Every
     table on every page wears the same dark head and the same alternating
     rows, and every row's buttons sit in its own right-hand column. */
  var cityView = "territory";
  var cityTab = "quicklinks";
  var awardsTab = null;
  var awardFilter = { honours: "All", medals: "All", merits: "All" };
  var awardMedalOpen = null;
  var profileMedalOpen = null;
  var citySort = "area";
  var CITY_ZOOMS = [1, 1.25, 1.5, 2];
  var cityZoomIdx = 0;
  var cityShowTerritories = true;
  var cityBlock = null;
  var profileWho = null;

  function frame(spec, body) {
    var links = (spec.links || []).map(function (l) {
      var glyph = l.glyph ? communityGlyph(l.glyph, 14, "rf-frame-glyph") : (l.icon ? cityHallGlyph(l.icon) : "");
      var badge = l.count !== undefined && l.count !== null ? '<span class="rf-frame-count">' + esc(String(l.count)) + "</span>" : "";
      return '<button type="button" class="rf-frame-link" data-rift-route="' + esc(l.route) + '">' +
        glyph + esc(l.label) + badge + "</button>";
    }).join("");
    return '<section class="rf-frame" id="rift-shell-card-' + esc(spec.id) + '">' +
      '<header class="rf-frame-head"><div class="rf-frame-titles">' +
      '<h2 class="rf-frame-title">' + esc(spec.title) + "</h2>" +
      (spec.sub ? '<p class="rf-frame-sub">' + esc(spec.sub) + "</p>" : "") + "</div>" +
      '<nav class="rf-frame-links" aria-label="' + esc(spec.title) + ' links">' + links + "</nav></header>" +
      (spec.guide ? '<div class="rf-frame-guide"><span class="rf-frame-i" aria-hidden="true">i</span>' +
        '<p>' + esc(spec.guide) + "</p></div>" : "") +
      '<div class="rf-frame-body">' +
      '<div id="rift-shell-result" class="rf-shell-result" role="status" aria-live="polite" hidden></div>' +
      body + "</div></section>";
  }

  /* A table: a dark head, alternating rows, and the last cell of every row as
     the action column on the right. A cell is HTML the caller already built. */
  function table(head, rows, rowClass) {
    /* An empty table still wears the frame: one row that says so, so a page
       never loses its shape when the city has nothing to print yet. */
    if (!rows.length) {
      rows = [head.map(function (h, i) {
        return i === 0 ? '<span class="muted small">Nothing here yet.</span>' : "";
      })];
    }
    return '<div class="rf-frame-tablewrap"><table class="rf-frame-table"><thead><tr>' +
      head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r, ri) {
        return "<tr" + (rowClass ? ' class="' + esc(rowClass(r, ri)) + '"' : "") + ">" + r.map(function (c, i) {
          return '<td data-th="' + esc(head[i] == null ? "" : head[i]) + '"' +
            (i === r.length - 1 ? ' class="rf-frame-acts"' : "") + ">" +
            (c == null ? "" : c) + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }

  function actButton(verb, label, args) {
    return '<button type="button" class="btn btn-sm" data-action="' + esc(verb) + '"' +
      (args ? ' data-args="' + esc(JSON.stringify(args)) + '"' : "") + ">" + esc(label) + "</button>";
  }

  /* Issue #62: Quick Links tab. The place list follows the chosen sort; an
     unbuilt Torn place is disabled and tagged "Not built yet". */
  function quickLinksHtml(s) {
    var sorts = RC.city.QUICK_SORTS.map(function (o) {
      return '<option value="' + esc(o.id) + '"' + (o.id === citySort ? " selected" : "") + ">" + esc(o.name) + "</option>";
    }).join("");
    var groups = RC.city.quickLinks(s, citySort).map(function (g) {
      var head = g.name ? '<h3 class="rf-qgroup-head">' +
        (g.color ? '<span class="rf-cat-dot" style="background:' + esc(g.color) + '"></span>' : "") +
        esc(g.name) + '</h3>' : "";
      var items = g.items.map(function (it) {
        var dot = '<span class="rf-cat-dot" style="background:' + esc(it.color) + '"></span>';
        if (!it.built) {
          /* Issue #63: the row stays tappable and says on screen that the place
             is not built yet, in the same result bar. */
          return '<button type="button" class="rf-qitem is-off" data-unbuilt="' + esc(it.id) + '" title="' + esc(it.name) + ' \u00b7 Not built yet">' +
            dot + '<span class="rf-qname">' + esc(it.name) + '</span><span class="rf-qtag">Not built yet</span></button>';
        }
        var attr = it.ours
          ? (it.pin ? ' data-open-pin="' + esc(it.pin) + '"' : (it.route ? ' data-rift-route="' + esc(it.route) + '"' : ""))
          : ' data-open-torn="' + esc(it.id) + '"';
        return '<button type="button" class="rf-qitem"' + attr + ' title="' + esc(it.name) + " · " + esc(it.category) + '">' +
          dot + '<span class="rf-qname">' + esc(it.name) + "</span></button>";
      }).join("");
      return '<section class="rf-qgroup" data-qgroup="' + esc(g.id) + '">' + head + '<div class="rf-qlist">' + items + "</div></section>";
    }).join("");
    return '<div class="rf-city-sort"><label>Sort by <select data-city-sort aria-label="Sort by">' + sorts + "</select></label></div>" + groups;
  }

  function cityIncomeText(inc) {
    if (!inc) return "";
    var parts = [num(inc.respect) + " respect"];
    if (inc.cash) parts.push(money(inc.cash) + " racket cash");
    if (inc.points) parts.push(num(inc.points) + " racket points");
    Object.keys(inc.goods || {}).forEach(function (k) { parts.push(k + " " + num(inc.goods[k])); });
    return "Daily faction income: " + parts.join(" + ") + ".";
  }

  /* Issue #62: Map tab. The map zooms in and out with a floor and a ceiling,
     each pin is a button coloured by its category, and the Key of Symbols
     prints the six classes with their pin counts. */
  function mapHtml(s) {
    var zoom = CITY_ZOOMS[cityZoomIdx];
    var pins = RC.city.PLACES.map(function (p) {
      return '<button type="button" class="rf-pin" data-place="' + esc(p.id) + '" title="' + esc(p.name) + " · " + esc(RC.city.pinCategory(p.id)) + '">' +
        '<span class="rf-pin-dot" style="background:' + esc(RC.city.pinColor(p.id)) + '"></span>' +
        '<span class="rf-pin-name">' + esc(p.name) + "</span></button>";
    }).join("");
    var key = RC.city.keyOfSymbols().map(function (k) {
      return '<li class="rf-key-item"><span class="rf-key-dot" style="background:' + esc(k.color) + '"></span>' +
        esc(k.name) + ' <span class="rf-key-count">' + num(k.count) + "</span></li>";
    }).join("");
    var views = RC.city.VIEWS.map(function (v) {
      return '<button type="button" class="rf-view' + (v.id === cityView ? " is-on" : "") +
        '" data-city-view="' + esc(v.id) + '" title="' + esc(v.note) + '">' + esc(v.name) + "</button>";
    }).join("");
    /* Issue #63: the second column is the racket on the block, not a copy of
       the Size column. */
    var rows = RC.city.view(cityView, s).map(function (t) {
      return [esc(t.name), esc(t.racket), "Sector " + t.sector, "Size " + t.size, num(t.slots),
        num(t.respect), t.held ? "Held" : "Unclaimed"];
    });
    var heldCount = RC.city.TERRITORIES.filter(function (t) { return RC.city.held(s)[t.id]; }).length;
    var blocks = "";
    if (cityShowTerritories) {
      blocks = '<div class="rf-blocks" role="group" aria-label="Territory blocks">' +
        RC.city.view(cityView, s).map(function (t) {
          return '<button type="button" class="rf-block' + (cityBlock === t.id ? " is-on" : "") +
            '" data-city-block="' + esc(t.id) + '" style="background:' + esc(t.color) + '" title="' +
            esc(t.name) + " \u00b7 " + esc(t.value) + '">' +
            '<span class="rf-block-name">' + esc(t.name) + '</span><span class="rf-block-val">' + esc(t.value) + "</span></button>";
        }).join("") + "</div>";
    }
    var panel = "";
    if (cityBlock) {
      var blockT = RC.city.territoryById(cityBlock);
      var det = tryCall(function () { return RC.city.blockDetails(blockT, s); }, null);
      if (det) {
        panel = '<h3 class="rf-shell-h">Block details</h3><div class="rf-block-panel" data-block-panel="' + esc(det.id) + '">' +
          table(["Field", "Value"], [
            ["Name", esc(det.name)],
            ["Sector", "Sector " + det.sector],
            ["Size", "Size " + det.size],
            ["Density", esc(det.density)],
            ["Slots", num(det.slots)],
            ["Daily respect", num(det.dailyRespect)]
          ]);
        var ws = tryCall(function () { return RC.city.warStatus(blockT, s, now()); }, null);
        if (ws) {
          panel += '<p class="small rf-war-info" data-war-status="' + esc(ws.block) + '">Under attack by ' + esc(ws.attacker) +
            ': ' + num(ws.participants) + ' on the wall, score ' + num(ws.score) + ' / ' + num(ws.goal) +
            ', ' + esc(ws.hoursLeft) + 'h left.</p>';
        }
        panel += "</div>";
      }
    }
    var W = RC.city.WAR;
    var warInfo = '<h3 class="rf-shell-h">Territory war</h3><ul class="rf-war-rules" data-war-rules>' +
      '<li>At least ' + num(W.MIN_MEMBERS) + ' members to assault or claim territory.</li>' +
      '<li>' + num(W.EMPTY_SLOT_ENERGY) + ' energy to join an empty wall spot.</li>' +
      '<li>Wall: ' + num(W.WALL_MIN) + ' to ' + num(W.WALL_MAX) + ' spots.</li>' +
      '<li>Win goal: ' + num(W.GOAL_PER_SLOT) + ' \u00d7 wall spots (' + num(W.GOAL_MIN) + ' to ' + num(W.GOAL_MAX) + ').</li>' +
      '<li>Assault limit: ' + num(W.MAX_HOURS) + ' hours.</li>' +
      '<li>Cooldown: ' + num(W.COOLDOWN_HOURS) + ' hours after losing all territory or losing a war on a block.</li>' +
      '<li>Re-attack: the same territory can be attacked again inside a ' + num(W.REATTACK_DAYS) +
      '-day window, with ' + num(W.COOLDOWN_HOURS) + ' hours between wars on it.</li></ul>';
    /* M42: a city find is a marker in the same layer as the pins, drawn only
       past the first zoom level; a click collects it. */
    var bookState = tryCall(function () { return RC.books.state(s); }, null);
    var finds = (bookState && bookState.finds) || [];
    var findHtml = "";
    if (cityZoomIdx > 0) {
      findHtml = finds.map(function (f) {
        return '<button type="button" class="rf-find" data-action="collectFind" data-args=\'' +
          esc(JSON.stringify({ id: f.id })) + '\' style="left:' + Number(f.x || 0) + '%;top:' + Number(f.y || 0) + '%" title="City find">' +
          '<span class="rf-find-dot"></span></button>';
      }).join("");
    }
    var findHint = cityZoomIdx > 0
      ? (finds.length ? '<p class="small muted rf-find-hint">' + num(finds.length) + ' city ' + (finds.length === 1 ? "find" : "finds") + ' on the map. Click a marker to collect it.</p>'
        : '<p class="small muted rf-find-hint">No items on the map right now.</p>')
      : '<p class="small muted rf-find-hint">Zoom in to look for items.</p>';
    return '<div class="rf-map-tools"><div class="rf-zoom" role="group" aria-label="Map zoom">' +
      '<button type="button" class="rf-view" data-city-zoom="out" aria-label="Zoom out"' + (cityZoomIdx === 0 ? " disabled" : "") + ">\u2212 Zoom out</button>" +
      '<span class="rf-zoom-level" aria-live="polite">' + Math.round(zoom * 100) + "%</span>" +
      '<button type="button" class="rf-view" data-city-zoom="in" aria-label="Zoom in"' + (cityZoomIdx === CITY_ZOOMS.length - 1 ? " disabled" : "") + ">+ Zoom in</button></div>" +
      '<label class="rf-terr-toggle"><input type="checkbox" data-city-territories' + (cityShowTerritories ? " checked" : "") +
      '> Show territories</label></div>' +
      '<h3 class="rf-shell-h">Map views</h3><div class="rf-views">' + views + "</div>" +
      '<div class="rf-map-viewport"><div class="rf-map-stage" style="--rf-zoom:' + zoom + '">' +
      '<div class="rf-citymap" role="group" aria-label="City map">' + pins + findHtml + "</div>" + blocks + "</div></div>" +
      findHint +
      warInfo +
      '<h3 class="rf-shell-h">Key of Symbols</h3><ul class="rf-key">' + key + "</ul>" + panel +
      table(["Block", "Racket", "Sector", "Size", "Slots", "Respect a day", "Owner"], rows) +
      '<p class="small muted">A block pays ' + num(RC.city.BLOCK_RESPECT) + " respect a day times its sector, size and density multipliers. " +
      "Your crew holds " + num(heldCount) + " blocks for " + num(RC.city.respectOf(s)) + " respect a day. " +
      cityIncomeText(tryCall(function () { return RC.city.factionIncome(s); }, null)) + "</p>";
  }

  function citymapScreen(s) {
    var tabs = [["quicklinks", "Quick Links"], ["map", "Map"]].map(function (t) {
      var on = cityTab === t[0];
      return '<button type="button" role="tab" aria-selected="' + (on ? "true" : "false") + '" class="rf-city-tab' + (on ? " is-on" : "") +
        '" data-city-tab="' + t[0] + '">' + t[1] + "</button>";
    }).join("");
    var body = '<div class="rf-city-tabs" role="tablist" aria-label="City">' + tabs + "</div>" +
      '<div class="rf-city-panel" role="tabpanel" data-city-panel="' + esc(cityTab) + '">' +
      (cityTab === "map" ? mapHtml(s) : quickLinksHtml(s)) + "</div>" +
      '<div class="rf-actions">' + wrap("citymap")(s) + "</div>";
    return frame({ id: "citymap", title: "City", sub: "Every Rift City place, and every block on the map.",
      guide: "Quick Links lists the thirty-four Rift City places in their seven groups plus our own places; Map zooms, opens every pin and shows the blocks.",
      links: [{ route: "profile", label: "Profile" }, { route: "events", label: "Event log" }] }, body);
  }

  function profileScreen(s) {
    var who = profileWho || (s.player && s.player.name);
    var p = tryCall(function () { return RC.profile.profileOf(s, who); }, null);
    if (!p) {
      var rivals = (s.rivals || []).map(function (r) {
        return [esc(r.name || r.id), num(r.level), esc(r.status || "ok"),
          '<button type="button" class="btn btn-sm" data-profile="' + esc(r.name || r.id) + '">Open</button>'];
      });
      return frame({ id: "profile", title: "Profile", sub: "There is nobody called " + (who || "that") + ".",
        guide: "Pick a player from the street below, or open your own page from the Profile entry.",
        links: [{ route: "citymap", label: "City map" }] },
        table(["Player", "Level", "Status", ""], rivals));
    }
    var battle = p.battle.map(function (b) { return [esc(b.name), b.value == null ? "not published" : num(b.value)]; });
    var work = p.work.map(function (w) { return [esc(w.name), w.value == null ? "not published" : num(w.value)]; });
    var skills = p.skills.map(function (k) { return [esc(k.name), k.value == null ? "not published" : num(k.value)]; });
    var awards = p.awards.length
      ? p.awards.map(function (a) { return [esc(a.name)]; })
      : [["<span class='muted small'>No awards yet.</span>"]];
    var bazaar = p.bazaar.length
      ? p.bazaar.map(function (r) { return [esc(r.name || r.item), num(r.qty), money(r.price)]; })
      : [["<span class='muted small'>Empty stall.</span>", "", ""]];
    var honorOn = true;
    try { honorOn = RC.settings.get(s).honorNames !== false; } catch (e) { honorOn = true; }
    var honorRibbon = honorOn && p.honor
      ? '<span class="rf-profile-ribbon rf-profile-honor">' + esc(p.honor) + "</span>" : "";
    var honourBar = "";
    if (honorOn && p.mine) {
      if (p.honourBar && p.honourBar.id != null) {
        honourBar = '<div class="rf-profile-honourbar is-chosen" data-profile-honourbar data-honour-id="' + esc(p.honourBar.key || p.honourBar.id) + '">' +
          '<img class="rf-profile-honour-img" src="/assets/awards/honours/' + esc(p.honourBar.id) + '.png" srcset="/assets/awards/honours/' + esc(p.honourBar.id) + '.png 1x, /assets/awards/honours/' + esc(p.honourBar.id) + '@2x.png 2x" width="200" height="19" alt="' + esc(p.honourBar.name || "") + '">' +
          '<span class="rf-profile-honour-name">' + esc(p.name) + "</span></div>";
      } else {
        honourBar = '<div class="rf-profile-honourbar is-default" data-profile-honourbar data-honour-id=""><span class="rf-profile-honour-default">' + esc(p.name) + "</span></div>";
      }
    }
    var medals = (p.medals || []).map(function (m) {
      var mKey = m.key || ("m" + m.id);
      var mDate = awardMedalWhen(s, m);
      var mName = m.name || "";
      var mOpen = profileMedalOpen === mKey;
      return '<button type="button" class="rf-profile-medal' + (mOpen ? " is-open" : "") + '" data-profile-medal="' + esc(mKey) +
        '" data-medal-key="' + esc(mKey) + '" data-medal-name="' + esc(mName) + '" data-medal-date="' + esc(mDate) +
        '" aria-label="' + esc(mName + ", " + mDate) + '" title="' + esc(mName + " — " + mDate) + '">' +
        '<img class="rf-profile-medal-img" src="/assets/awards/medals/' + esc(m.id) + '.png" srcset="/assets/awards/medals/' + esc(m.id) + '.png 1x, /assets/awards/medals/' + esc(m.id) + '@2x.png 2x, /assets/awards/medals/' + esc(m.id) + '@3x.png 3x" width="33" height="65" alt="">' +
        '<span class="rf-profile-medal-cap"><strong class="rf-profile-medal-name">' + esc(mName) +
        '</strong><span class="rf-profile-medal-date">' + esc(mDate) + "</span></span></button>";
    }).join("");
    var medalsHtml = '<h3 class="rf-shell-h">Medals</h3><div class="rf-profile-medals" data-profile-medals>' +
      (medals || '<span class="muted small">No medals yet.</span>') + "</div>";
    var genderWord = p.gender === "male" ? "Male" : p.gender === "female" ? "Female" : p.gender === "enby" ? "Enby" : "not set";
    var summary = [
      ["Gender", esc(genderWord)],
      ["Experience", p.xp == null ? "not published" : num(p.xp)],
      ["Attacks", p.record.attacks == null ? "not published" : num(p.record.attacks)],
      ["Won / lost", (p.record.won == null ? "not published" : num(p.record.won)) + " / " +
        (p.record.lost == null ? "not published" : num(p.record.lost))],
      ["Crimes", p.record.crimes == null ? "not published" : num(p.record.crimes)],
      ["Work sessions", p.record.work == null ? "not published" : num(p.record.work)]
    ];
    var levelDigits = p.level == null ? "" : String(Math.max(0, Math.round(Number(p.level) || 0)));
    while (levelDigits.length < 3) levelDigits = "0" + levelDigits;
    var levelRibbon = p.level == null ? "" : '<span class="rf-profile-ribbon">Level ' + levelDigits + "</span>";
    var nameValue = esc(p.name) + (p.id ? " [" + esc(p.id) + "]" : "");
    var infoRows = [
      ["Name", nameValue],
      ["Faction", p.faction ? esc(p.faction) : "N/A"],
      ["Job", p.job ? esc(p.job) : "N/A"],
      ["Life", p.life == null ? "N/A" : num(p.life) + " / " + num(p.lifeCap == null ? p.life : p.lifeCap)],
      ["Property", p.property ? esc(p.property) : "N/A"],
      ["Awards", num(p.awards.length)]
    ];
    var infoTable = '<div class="rf-frame-tablewrap"><table class="rf-profile-info"><tbody>' +
      infoRows.map(function (r) {
        return "<tr><td>" + esc(r[0]) + "</td><td>" + r[1] + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    var actionsPanel = '<h3 class="rf-shell-h">Actions</h3><div class="rf-profile-actions">' +
      '<p class="rf-profile-history">Your self-interaction history will appear here.</p>' +
      '<p class="rf-profile-status">' + esc(p.statusLabel || "Okay") + '</p></div>';
    var options = '<div class="rf-profile-picks">' + (s.rivals || []).map(function (r) {
      return '<button type="button" class="rf-view' + (r.name === p.name ? " is-on" : "") +
        '" data-profile="' + esc(r.name) + '">' + esc(r.name) + "</button>";
    }).join("") + "</div>";
    var body = '<h3 class="rf-shell-h">User Information</h3><div class="rf-profile-ribbons">' +
      levelRibbon + honorRibbon + "</div>" + (p.mine ? honourBar : "") + actionsPanel +
      '<h3 class="rf-shell-h">Basic Information</h3>' + infoTable +
      '<div class="rf-profile-top">' + table(["Figure", "Value"], summary) +
      '<div class="rf-profile-side"><h3 class="rf-shell-h">Act</h3><div class="rf-actions">' +
      '<button type="button" class="btn btn-sm" data-open-page="Fight Club">Attack</button>' + wrap("profile")(s) +
      "</div></div></div>" +
      '<h3 class="rf-shell-h">Combat</h3>' + table(["Stat", "Value"], battle) +
      '<h3 class="rf-shell-h">Work</h3>' + table(["Stat", "Value"], work) +
      (skills.length ? '<h3 class="rf-shell-h">Skills</h3>' + table(["Skill", "Value"], skills) : "") +
      '<h3 class="rf-shell-h">Awards</h3>' + table(["Award"], awards) +
      (p.mine ? medalsHtml : "") +
      '<h3 class="rf-shell-h">Bazaar</h3>' + table(["Item", "Qty", "Price"], bazaar) +
      '<h3 class="rf-shell-h">Other players</h3>' + options;
    return frame({ id: "profile", title: p.name ? p.name + "'s Profile" : "Profile",
      sub: (p.mine ? "Your own page" : "A player on the street") +
      (p.faction ? " · " + p.faction : ""),
      guide: "Attack opens the city's Fight Club page. Bounty takes the cash from you and posts it on the target. A message lands in the other player's own log; both are local to this save.",
      links: [{ route: "citymap", label: "City map" }, { route: "bazaar", label: "Bazaar" }] }, body);
  }

  function huntingScreen(s) {
    var T = RC.travel, h = T.hunter(s), cost = T.HUNT_COST, energy = T.huntEnergy(s);
    var sessions = Object.keys(T.HUNT_ANIMALS);
    var rows = sessions.map(function (k) {
      var animals = T.HUNT_ANIMALS[k] || [];
      return [esc(k.charAt(0).toUpperCase() + k.slice(1)), num(animals.length), money(cost), num(energy),
        actButton("hunt", "Hunt", { session: k })];
    });
    var body = table(["Session", "Animals", "Cost", "Energy", ""], rows) +
      table(["Figure", "Value"], [
        ["Hunting skill", num(h.skill) + " / " + num(T.HUNT_SKILL_MAX || 100)],
        ["Sessions run", num(h.sessions)],
        ["Skill gained by the next session", Number(T.huntGain(h.skill) || 0).toFixed(2)]
      ]) +
      '<div class="rf-actions">' + wrap("hunting")(s) + "</div>" +
      '<p class="small muted">The gain rises with the skill: the session pays at once, and the skill feeds the next one.</p>';
    return frame({ id: "hunting", title: "Hunting", sub: "South Africa, three sessions, ten energy and five hundred dollars each.",
      guide: "Each session costs ten energy and $500 and pays its haul at once. The skill a session earns raises the next haul, so the last session of a day is worth more than the first.",
      links: [{ route: "travel", label: "Travel Shops" }, { route: "citymap", label: "City map" }] }, body);
  }

  function bazaarScreen(s) {
    var B = RC.bazaar, mine = B.listings(s), openSale = B.open(s);
    var head = B.owned(s)
      ? '<div class="rf-toolbar"><span class="small muted">Your stall is ' + (openSale ? "open" : "shut") +
        " · " + num(mine.length) + " rows</span><span class='rf-actions'>" +
        actButton(openSale ? "bazaarClose" : "bazaarReopen", openSale ? "Shut the stall" : "Open the stall") + "</span></div>"
      : '<div class="rf-toolbar"><span class="small muted">You do not own a bazaar. It costs ' +
        num((RC.points.POINT_COST || {}).bazaar || 0) + ' points.</span><span class="rf-actions">' +
        actButton("bazaarOpenStall", "Buy a bazaar") + "</span></div>";
    var ownRows = mine.length ? mine.map(function (r) {
      return [esc(r.name), num(r.qty), money(r.price), money(r.total), actButton("bazaarRemove", "Take down", { id: r.id })];
    }) : [["<span class='muted small'>No rows.</span>", "", "", "", ""]];
    var dir = B.directory(s);
    var flat = [];
    dir.forEach(function (stall) {
      if (!stall.rows.length) return;
      stall.rows.forEach(function (row, i) {
        flat.push([i === 0 ? esc(stall.name) + (stall.mine ? " (you)" : "") : "", esc(row.name), num(row.qty),
          money(row.price), stall.mine ? "" : actButton("bazaarBuy", "Buy", { stall: stall.id, row: row.id, qty: 1 })]);
      });
    });
    var body = head +
      '<h3 class="rf-shell-h">Your stall</h3>' + table(["Item", "Qty", "Each", "Total", ""], ownRows) +
      '<h3 class="rf-shell-h">List an item</h3><div class="rf-actions">' + wrap("bazaar")(s) + "</div>" +
      '<h3 class="rf-shell-h">Player bazaars</h3>' +
      table(["Stall", "Item", "Qty", "Price", ""], flat) +
      '<p class="small muted">A bazaar charges no sales fee. A purchase is capped at ' +
      num(RC.shops.BAZAAR_LIMIT) + " items at once.</p>";
    return frame({ id: "bazaar", title: "Bazaar", sub: "Your stall, and every player stall in the city.",
      guide: "List your own goods at your own price and shut the stall when you like. Buying from a player stall charges no five percent fee; the price on the row is the price you pay.",
      links: [{ route: "market", label: "Marketplace" }, { route: "profile", label: "Profile" }] }, body);
  }

  function museumScreen(s) {
    var M = RC.museum, locked = M.locked(s);
    var summary = M.TABLES.map(function (t) {
      var inBag = M.pieces(s, t.id).reduce(function (n, p) { return n + p.have; }, 0);
      return [esc(t.name), num(inBag), num(M.setsReady(s, t.id)), num(M.SET_POINTS)];
    });
    var blocks = M.TABLES.map(function (t) {
      var pieces = M.pieces(s, t.id), ready = M.setsReady(s, t.id);
      var rows = pieces.filter(function (p) { return p.have > 0; }).map(function (p) {
        return [esc(p.name), p.from ? esc(p.from) : "item table", num(p.have)];
      });
      return '<h3 class="rf-shell-h">' + esc(t.name) + " · " + num(ready) + " set" + (ready === 1 ? "" : "s") + " ready</h3>" +
        (rows.length ? table(["Piece", "From", "In the bag"], rows)
          : '<p class="muted small">No ' + esc(t.name.toLowerCase()) + " in the bag.</p>") +
        '<div class="rf-actions">' + actButton("museumExchange", "Exchange " + num(ready || 1) + " set" + ((ready || 1) === 1 ? "" : "s"),
          { table: t.id, sets: ready || 1 }) + "</div>";
    }).join("");
    var body = (locked
      ? '<p class="rf-museum-lock">The museum is shut until a History course is finished.</p>'
      : '<p class="small muted">A set is ' + num(M.SET_SIZE) + " different pieces and pays " + num(M.SET_POINTS) +
        " points. One exchange hands over at most " + num(M.SET_LIMIT) + " sets.</p>") +
      table(["Table", "Pieces in the bag", "Sets ready", "Points a set"], summary) + blocks +
      '<div class="rf-actions">' + wrap("museum")(s) + "</div>";
    return frame({ id: "museum", title: "Museum", sub: "Plushies, flowers and antiques, and the points a set pays.",
      guide: "A set is five different pieces from one table. The museum keeps the pieces and pays the points at once; Museum Day adds its multiplier to the payment.",
      links: [{ route: "education", label: "Education" }, { route: "items", label: "Items" }] }, body);
  }

  function contestsScreen(s) {
    var C = RC.contests;
    var running = C.running(s), soon = C.upcoming(s), mults = C.multRows(s);
    var runRows = running.length ? running.map(function (r) {
      return [esc(r.name), esc(r.fromText), esc(r.untilText), esc(r.prize)];
    }) : [["<span class='muted small'>No contest is running.</span>", "", "", ""]];
    var soonRows = soon.length ? soon.map(function (r) {
      return [esc(r.name), esc(r.fromText), esc(r.untilText), esc(r.prize)];
    }) : [["<span class='muted small'>Nothing on the calendar.</span>", "", "", ""]];
    var multRows = mults.length ? mults.map(function (m) {
      return [esc(m.event), esc(m.key), "×" + num(m.mult)];
    }) : [["<span class='muted small'>No event is running.</span>", "", ""]];
    var body = '<h3 class="rf-shell-h">Running now</h3>' +
      table(["Contest", "Starts", "Ends", "Prize"], runRows) +
      '<h3 class="rf-shell-h">Next on the calendar</h3>' +
      table(["Contest", "Starts", "Ends", "Prize"], soonRows) +
      '<h3 class="rf-shell-h">Live event multipliers</h3>' +
      table(["Event", "Key", "Multiplier"], multRows) +
      '<p class="small muted">The mult reading is the figure events.js hands the systems, not a second table.</p>';
    return frame({ id: "contests", title: "Contests & Events", sub: "What is running, when, and what it pays.",
      guide: "The dates come from the event calendar. A prize row that is not published reads as not published, and the multipliers are the ones the systems already read.",
      links: [{ route: "events", label: "Event log" }, { route: "citymap", label: "City map" }] }, body);
  }

  /* Issue #86/#88: Torn's Calendar page. Twelve month blocks with the event
     name on the month heading, the weekdays on top, and the player's own
     event start time above them. A day cell holds only its number; event
     windows draw as bands behind the numbers, today as a dark disc and a
     single-day window as a ring. All dates are read through RC.events; the
     shell never touches Date itself. */
  var CAL_MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  var CAL_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  function calTwo(n) { n = Number(n) || 0; return (n < 10 ? "0" : "") + n; }
  function calStampParts(ms) {
    var t = RC.events.stamp(ms);
    return {
      year: Number(t.slice(0, 4)), month: Number(t.slice(5, 7)), day: Number(t.slice(8, 10)),
      hm: t.slice(11, 16)
    };
  }
  function calDaysInMonth(year, month) {
    if (month === 2) return (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) ? 29 : 28;
    return [31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  }
  /* Days since 1 January 1970, by Howard Hinnant's civil calendar formula. */
  function calCivilDays(y, m, d) {
    y -= m <= 2 ? 1 : 0;
    var era = Math.floor(y / 400), yoe = y - era * 400;
    var doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    var doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  function calSlotLabel(slot) {
    var m = 10 * 60 + (Number(slot) || 0) * 15;
    return calTwo(Math.floor(m / 60)) + ":" + calTwo(m % 60);
  }
  /* The month heading's icon, drawn inline in this shell's own icon style.
     The row decides whether it has one; no icon is invented for a row. */
  function calIcon(name) {
    var body = "";
    if (name === "egg") {
      body = '<path d="M8 1.8C5.4 1.8 3.4 5 3.4 8.1c0 3.3 2 5.7 4.6 5.7s4.6-2.4 4.6-5.7C12.6 5 10.6 1.8 8 1.8z"/>';
    } else if (name === "skull") {
      body = '<path d="M8 1.8c-3.1 0-5.3 2.2-5.3 5.1 0 1.8.8 3.1 2 3.9v2.4c0 .6.5 1 1 1h4.6c.5 0 1-.4 1-1v-2.4c1.2-.8 2-2.1 2-3.9 0-2.9-2.2-5.1-5.3-5.1z"/>' +
        '<circle cx="5.9" cy="7.4" r="1"/><circle cx="10.1" cy="7.4" r="1"/><path d="M8 8.7v2.3"/>';
    } else if (name === "pumpkin") {
      body = '<path d="M8 4.1c-2.8 0-5 2-5 4.6s2.2 4.5 5 4.5 5-1.9 5-4.5-2.2-4.6-5-4.6z"/>' +
        '<path d="M8 4.1c0-1.5.9-2.5 2-2.9"/><path d="M8 4.1v9.1"/>';
    } else if (name === "snowflake") {
      body = '<path d="M8 1.6v12.8M2.5 4.8l11 6.4M13.5 4.8l-11 6.4"/>' +
        '<path d="M6.4 2.7L8 4.2l1.6-1.5M6.4 13.3L8 11.8l1.6 1.5"/>';
    }
    if (!body) return "";
    return '<svg class="rf-cal-icon" width="14" height="14" viewBox="0 0 16 16" fill="none" ' +
      'stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false">' + body + "</svg>";
  }

  /* Issue #92: one inline glyph for each of the forty-six forum board rows.
     The board carries the key; the shell draws the shape. Every glyph shares
     calIcon's grammar and stays inside the 16-unit box with a 1.5 margin. */
  var FORUM_GLYPHS = {
    megaphone: '<path d="M2.5 6.2h3l5-2.8v9.2l-5-2.8h-3z"/><path d="M12.2 5.4a3.2 3.2 0 0 1 0 5.2"/><path d="M13.6 4a5 5 0 0 1 0 8"/>',
    sprout: '<path d="M8 14V7"/><path d="M8 9C5.4 9 3.8 7.6 3.6 5.2 6.2 5.2 8 6.6 8 9z"/><path d="M8 7.6c0-2.4 1.8-4 4.4-4 0 2.6-1.8 4.2-4.4 4.2z"/>',
    bubble: '<path d="M2.5 3.5h11v7h-6l-3.2 2.5v-2.5h-1.8z"/>',
    grid4: '<rect x="2.5" y="2.5" width="4" height="4"/><rect x="9.5" y="2.5" width="4" height="4"/><rect x="2.5" y="9.5" width="4" height="4"/><rect x="10.5" y="10.5" width="3" height="3"/>',
    question: '<circle cx="8" cy="8" r="6"/><path d="M6.2 6.2c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8c0 1.4-1.8 1.5-1.8 3"/><circle cx="8" cy="11.7" r=".7" fill="currentColor" stroke="none"/>',
    book: '<path d="M2.2 3.8c2.3-.5 4.2 0 5.8 1.4 1.6-1.4 3.5-1.9 5.8-1.4v8.4c-2.3-.5-4.2 0-5.8 1.4-1.6-1.4-3.5-1.9-5.8-1.4z"/><path d="M8 5.2v8.4"/>',
    arrows: '<path d="M2.5 6.2h10M10.5 4l2 2.2-2 2.2"/><path d="M13.5 9.8h-10M5.5 7.6l-2 2.2 2 2.2"/>',
    die: '<rect x="2.5" y="2.5" width="11" height="11" rx="2"/><circle cx="5.4" cy="5.4" r="1" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="10.6" cy="10.6" r="1" fill="currentColor" stroke="none"/>',
    pennant: '<path d="M4 14V2.5"/><path d="M4 3h8l-2 2.7 2 2.7H4"/>',
    rosette: '<circle cx="8" cy="6" r="3.2"/><path d="M6.2 8.7L5 14l3-1.6 3 1.6-1.2-5.3"/>',
    shieldchat: '<path d="M8 2l4.8 1.8v3.9c0 3-2.1 4.9-4.8 6-2.7-1.1-4.8-3-4.8-6V3.8z"/><path d="M5.5 5.8h5v2.8H8.2l-1.4 1.1V8.6H5.5z"/>',
    shieldplus: '<path d="M8 2l4.8 1.8v3.9c0 3-2.1 4.9-4.8 6-2.7-1.1-4.8-3-4.8-6V3.8z"/><path d="M8 5v4M6 7h4"/>',
    towerchat: '<rect x="2.5" y="2.5" width="6.5" height="11"/><path d="M4.4 4.8h2.7M4.4 7.2h2.7M4.4 9.6h2.7"/><path d="M10 6.5h3.5v3.5h-2l-1.5 1.4V10H10z"/>',
    towerplus: '<rect x="2.5" y="2.5" width="6.5" height="11"/><path d="M4.4 4.8h2.7M4.4 7.2h2.7M4.4 9.6h2.7"/><path d="M11.8 5.8v4M9.8 7.8h4"/>',
    batons: '<path d="M3 3l10 10M13 3L3 13"/><path d="M2.2 4.2l2-2M11.8 14.8l2-2M11.8 2.2l2 2M4.2 13.8l-2-2"/>',
    bars: '<path d="M3 13V9.5M6.5 13V7M10 13V5"/><path d="M2.5 6.5l4-3 2.5 1.8 4-3.2"/><path d="M10.5 2h2.8v2.8"/>',
    house: '<path d="M2.5 8L8 3l5.5 5"/><path d="M3.8 7.5v6h8.4v-6"/><path d="M7 13.5v-3h2v3"/>',
    chips: '<ellipse cx="7.5" cy="10" rx="4.8" ry="2.2" fill="currentColor" stroke="none"/><ellipse cx="8.5" cy="6.5" rx="4.8" ry="2.2"/><ellipse cx="8.5" cy="6.5" rx="2.8" ry="1.1"/>',
    card: '<rect x="4" y="2.5" width="8" height="11" rx="1"/><path d="M8 5.2c-1.2 1.3-2.2 2.2-2.2 3.3 0 .8.6 1.4 1.4 1.4.4 0 .7-.1.8-.3-.1.7-.2 1.2-.6 1.7h1.2c-.4-.5-.5-1-.6-1.7.1.2.4.3.8.3.8 0 1.4-.6 1.4-1.4 0-1.1-1-2-2.2-3.3z" fill="currentColor" stroke="none"/>',
    chequer: '<path d="M4 14V2.5"/><path d="M4 3h8v6H4z"/><rect x="4" y="3" width="4" height="3" fill="currentColor" stroke="none"/><rect x="8" y="6" width="4" height="3" fill="currentColor" stroke="none"/>',
    target: '<circle cx="8" cy="8" r="5.8"/><circle cx="8" cy="8" r="3.2"/><circle cx="8" cy="8" r="1" fill="currentColor" stroke="none"/>',
    frame: '<rect x="2.5" y="2.5" width="9.5" height="9.5"/><path d="M8.5 13.5l5-5 .9 2.1-1.9 1.9-2 .9z"/><path d="M9.6 12.4l1.9 1.9"/>',
    wrench: '<path d="M4.2 2.5a3 3 0 0 0-1 4.6l1.1-1.8 1.8-.5.5-1.8A3 3 0 0 0 4.2 2.5z"/><path d="M5.8 6.2l7 7"/><path d="M4.8 7.2l-2.3 2.3 1.6 1.6 2.3-2.3"/>',
    headset: '<path d="M3 8.5V7a5 5 0 0 1 10 0v1.5"/><rect x="2.2" y="8" width="2.4" height="4" rx="1"/><rect x="11.4" y="8" width="2.4" height="4" rx="1"/>',
    code: '<path d="M4.8 4.5L2.2 8l2.6 3.5"/><path d="M11.2 4.5L13.8 8l-2.6 3.5"/><path d="M9.2 3.5L6.8 12.5"/>',
    beetle: '<ellipse cx="8" cy="8.5" rx="3.3" ry="4.5"/><path d="M8 4v9M4.7 6.5L2.5 5.5M4.7 8.5H2.2M4.7 10.5L2.5 11.5M11.3 6.5l2.2-1M11.3 8.5h2.5M11.3 10.5l2.2 1"/><path d="M6.5 4.3L5.5 2.3M9.5 4.3l1-2"/>',
    bulb: '<path d="M8 2.2a4.2 4.2 0 0 0-2.7 7.4c.5.4.8.9.8 1.5h3.8c0-.6.3-1.1.8-1.5A4.2 4.2 0 0 0 8 2.2z"/><path d="M6.1 12.7h3.8M6.8 14.3h2.4"/>',
    headstone: '<path d="M3.5 14V7a4.5 4.5 0 0 1 9 0v7z"/><path d="M5.5 9h5M2.5 14h11"/>',
    balance: '<path d="M8 2.5v11M2.5 13.5h11M2.2 5h11.6"/><path d="M2.2 5v2.5M13.8 5v2.5"/><path d="M1 7.5h2.4l-.6 2H1.6z"/><path d="M12.6 7.5H15l-.6 2h-1.2z"/>',
    shapes: '<rect x="2.2" y="2.2" width="3.2" height="3.2"/><path d="M11.2 2.6l2.4 3.8H8.8z"/><circle cx="12.8" cy="12.6" r="1" fill="currentColor" stroke="none"/>',
    gamepad: '<path d="M4.2 5.2h7.6a2.7 2.7 0 0 1 2.6 3.3l-.6 2.3a1.8 1.8 0 0 1-3 .7L9.8 10H6.2l-1 1.5a1.8 1.8 0 0 1-3-.7l-.6-2.3a2.7 2.7 0 0 1 2.6-3.3z"/><path d="M5.4 7v2.2M4.3 8.1h2.2"/><circle cx="10.4" cy="7.3" r=".7" fill="currentColor" stroke="none"/><circle cx="11.7" cy="8.7" r=".7" fill="currentColor" stroke="none"/>',
    note: '<path d="M6.2 12.2V3.5l5.2 2.2v2.1L6.2 5.7"/><ellipse cx="4.5" cy="12.2" rx="2" ry="1.5" fill="currentColor" stroke="none"/>',
    mask: '<ellipse cx="8" cy="8" rx="4.3" ry="5.6"/><path d="M5.6 6.8c.4-.6 1.2-.6 1.6 0M8.8 6.8c.4-.6 1.2-.6 1.6 0"/><path d="M5.5 10.2c1.5 1.5 3.5 1.5 5 0"/>',
    screen: '<rect x="2.2" y="3.2" width="11.6" height="8.6" rx="1"/><path d="M6.8 5.6v4.8L10.4 8z"/><path d="M5.5 13.5h5"/>',
    ball: '<circle cx="8" cy="8" r="5.8"/><path d="M4 3.3c1.4 2.6 1.4 6.8 0 9.4M12 3.3c-1.4 2.6-1.4 6.8 0 9.4"/>',
    quill: '<path d="M2.5 12.5l4-4M4 13.5h8V6.5H9"/><path d="M7 10c1.5-4.2 4-6.5 6.8-6.8-.2 3-2.2 5.6-6.8 6.8z"/><path d="M7 10l3-3"/>',
    chip: '<rect x="4.5" y="4.5" width="7" height="7"/><path d="M6.5 4.5V2.5M8 4.5V2.5M9.5 4.5V2.5M6.5 13.5v-2M8 13.5v-2M9.5 13.5v-2"/>',
    cutlery: '<path d="M4.5 2.5v4M3.2 2.5v3c0 .8.5 1.3 1.3 1.3s1.3-.5 1.3-1.3v-3M4.5 6.8V13.5"/><path d="M10.3 13.5V2.5c1.6 1.8 2.2 3.5 1.7 6.3h-1.7"/>',
    kite: '<path d="M8 2l4 4.5-4 4.5-4-4.5z"/><path d="M4 6.5h8M8 2v9"/><path d="M8 11c0 1.3.8 1.7.4 2.8L7.4 14"/>',
    dumbbell: '<path d="M4.5 8h7"/><rect x="2.2" y="5.2" width="2" height="5.6" rx=".6"/><rect x="11.8" y="5.2" width="2" height="5.6" rx=".6"/><path d="M4.2 4.2v7.6M11.8 4.2v7.6"/>',
    ghost: '<path d="M3.2 13V7.2a4.8 4.8 0 0 1 9.6 0V13l-1.6-1.3L9.6 13 8 11.7 6.4 13 4.8 11.7z"/><circle cx="6.3" cy="7.4" r=".7" fill="currentColor" stroke="none"/><circle cx="9.7" cy="7.4" r=".7" fill="currentColor" stroke="none"/>',
    globe: '<circle cx="8" cy="8" r="5.8"/><path d="M8 2.2c-2.2 1.7-2.2 9.9 0 11.6"/><path d="M2.4 8h11.2"/>',
    paw: '<ellipse cx="8" cy="10.2" rx="3.4" ry="2.8" fill="currentColor" stroke="none"/><ellipse cx="4.5" cy="6.4" rx="1.3" ry="1.7"/><ellipse cx="6.8" cy="4.6" rx="1.3" ry="1.7"/><ellipse cx="9.2" cy="4.6" rx="1.3" ry="1.7"/><ellipse cx="11.5" cy="6.4" rx="1.3" ry="1.7"/>',
    flask: '<path d="M6 2.5h4M6.8 2.5v3.2L3.2 12.6c-.3.6.1 1.4.9 1.4h7.8c.8 0 1.2-.8.9-1.4L9.2 5.7V2.5"/><circle cx="7.2" cy="11.4" r="1"/><path d="M5.8 9.2h4.4"/>',
    wheel: '<circle cx="8" cy="8" r="5.8"/><circle cx="8" cy="8" r="1.6"/><path d="M8 6.4V2.2M9.4 9l3.6 2.2M6.6 9L3 11.2"/>'
  };
  function forumSvg(body, size, cls) {
    return '<svg class="' + esc(cls || "") + '" width="' + size + '" height="' + size + '" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  function forumGlyph(key) {
    return forumSvg(FORUM_GLYPHS[key] || FORUM_GLYPHS.bubble, 18, "rf-forum-glyph");
  }
  function forumSpeech() {
    return forumSvg('<path d="M2.5 3.5h11v7h-6l-3.2 2.5v-2.5h-1.8z"/>', 14, "rf-forum-bubble");
  }
  function forumThumb(karma) {
    var k = Number(karma) || 0;
    var cls = k > 0 ? "pos" : k < 0 ? "neg" : "zero";
    var body = k < 0
      ? '<path d="M5.2 7.5v5H3.2V7.5z"/><path d="M5.2 7.5l2.6-4.2c.4-.7 1.5-.5 1.6.4l-.2 2.8h2.8c.9 0 1.4.8 1.2 1.6l-1 3.8c-.2.6-.8 1-1.4 1H5.2"/>'
      : '<path d="M10.8 8.5v-5h2v5z"/><path d="M10.8 8.5L8.2 12.7c-.4.7-1.5.5-1.6-.4l.2-2.8H4c-.9 0-1.4-.8-1.2-1.6l1-3.8c.2-.6.8-1 1.4-1h5.6"/>';
    return forumSvg(body, 14, "rf-forum-thumb is-" + cls);
  }

  /* Issue #93: one player banner drawing for the whole city. The FNV-1a
     32-bit hash of the name picks the stripe count, widths, positions and
     colours; the drawing carries no text, so the name is printed beside it. */
  function playerBanner(name) {
    var text = String(name == null ? "" : name);
    var h = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    var count = 2 + (h % 3);
    var cols = ["var(--ink)", "var(--ochre)", "var(--stamp)"];
    var stripes = "";
    var last = -1;
    for (var s = 0; s < count; s++) {
      var sw = 3 + ((h >>> ((s * 5) % 24)) % 4);
      var lane = 6 + s * 15;
      var off = (h >>> ((s * 4 + 2) % 24)) % 9;
      var x = lane + off;
      if (x + sw > 64) x = 64 - sw;
      var pick = s === 0 ? (h >>> 8) % 3 : (last + 1 + ((h >>> ((s * 3 + 12) % 24)) % 2)) % 3;
      last = pick;
      stripes += '<rect x="' + x + '" y="4" width="' + sw + '" height="12" fill="' + cols[pick] + '"/>';
    }
    return '<svg class="rf-player-banner" width="76" height="18" viewBox="0 0 76 18" fill="none" aria-hidden="true" focusable="false">' +
      '<rect x="0" y="0" width="76" height="18" fill="var(--paper-2)"/>' +
      '<rect x="0" y="0" width="76" height="2" fill="var(--ink)"/>' +
      stripes + '<path d="M70 3l6 6-6 6z" fill="var(--ink)"/>' + "</svg>";
  }
  function forumBanner(name) { return playerBanner(name); }
  /* Issue #98: the nine Rules drawings, in the shell's inline icon grammar.
     One viewBox for all nine; the block icon and the sub-item glyph are the
     same drawings at two sizes. The row carries the key, never the drawing. */
  var RULES_GLYPHS = {
    money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/>' +
      '<circle cx="12" cy="12" r="2.6"/><path d="M5.5 9.5l1.4 1.4M18.5 14.5l-1.4-1.4"/>',
    account: '<circle cx="9" cy="8" r="3"/>' +
      '<path d="M3.5 19.5c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5"/>' +
      '<path d="M15.5 10l2.5-2.5 2.5 2.5-2.5 2.5z"/><circle cx="17.2" cy="8.8" r=".5"/>' +
      '<path d="M13.2 11.5l2.3-1.5"/>',
    bug: '<ellipse cx="12" cy="13" rx="3.8" ry="5.5"/>' +
      '<path d="M8.2 9.5L4 8M8.2 13H3.5M8.2 16.5L4 18M15.8 9.5L20 8M15.8 13H20.5M15.8 16.5L20 18"/>' +
      '<path d="M10.5 7.8L8.5 4.5M13.5 7.8l2-3.3"/>',
    multiple: '<circle cx="8" cy="8" r="3" fill="currentColor" stroke="currentColor"/>' +
      '<circle cx="16" cy="8.5" r="2.6"/>' +
      '<path d="M2.5 20c0-2.8 2-5 5.5-5s5.5 2.2 5.5 5M13.5 20c0-2.3 1.5-4 3.5-4s3.5 1.7 3.5 4"/>',
    sharing: '<circle cx="12" cy="12" r="2.6"/>' +
      '<path d="M7.8 18.5c0-2.6 1.8-4.4 4.2-4.4s4.2 1.8 4.2 4.4"/>' +
      '<path d="M19.2 8.5A8 8 0 1 0 20 12"/><path d="M20.5 4.5v4.2h-4.2"/>',
    abetting: '<path d="M2.5 12.5l4.2-3.2 4 2.8 3.4-2.4 5.4 3.8"/>' +
      '<path d="M6.7 9.3l3.2 2.2a1.8 1.8 0 0 0 2.3-.1l1.8-1.6"/>' +
      '<path d="M7 14.5l2.6 2.2a1.6 1.6 0 0 0 2.1-.1l4.8-4.3"/>' +
      '<path d="M8.5 5.5l1.5-2M15.5 5.5l-1.5-2"/>',
    scripting: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15"/>',
    social: '<path d="M5 4.5h14a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-9L6 20l1-3.5H5A2.5 2.5 0 0 1 2.5 14V7A2.5 2.5 0 0 1 5 4.5z"/>' +
      '<path d="M8 10.5h8M10 8.5v4M12 8.5v4M14 8.5v4"/>',
    tag: '<path d="M4.5 5.5H19l-3 6.5 3 6.5H4.5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/>' +
      '<circle cx="7" cy="12" r="1.2" fill="currentColor" stroke="none"/>'
  };
  function rulesGlyph(name, cls) {
    var body = RULES_GLYPHS[name] || "";
    if (!body) return "";
    return '<svg class="' + esc(cls || "rf-rules-glyph") + '" width="64" height="64" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false">' + body + "</svg>";
  }

  /* Issue #118: City Hall's two header glyphs: a clipboard for Log and a pin
     for City. One viewBox for both, ink kept 1.5 units inside the edge. */
  var CITY_HALL_GLYPHS = {
    log: '<rect x="5" y="4.5" width="14" height="17" rx="2"/>' +
      '<path d="M9 4.5V3.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 3.5v1"/>' +
      '<path d="M8.5 10h7M8.5 13.5h7M8.5 17h4.5"/>',
    city: '<path d="M12 21c-3.6-3.4-6-6.4-6-9.6A6 6 0 0 1 18 11.4c0 3.2-2.4 6.2-6 9.6z"/>' +
      '<circle cx="12" cy="11.2" r="2.1"/>'
  };
  function cityHallGlyph(key) {
    var body = CITY_HALL_GLYPHS[key] || "";
    if (!body) return "";
    return '<svg class="rf-ch-glyph" width="16" height="16" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false">' + body + "</svg>";
  }

  /* Issue #118: the City Hall line chart, 640 by 220 units. It reads only the
     series it is handed: horizontal grid, the polyline, the last-point disc,
     the Y ticks and the X month or week ticks. */
  var CH_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function cityHallChart(series) {
    var W = 640, H = 220, left = 46, right = 24, top = 16, bottom = 176;
    var plotW = W - left - right, plotH = bottom - top;
    var days = (series && series.days) || [], max = Number(series && series.max) || 0, i;
    var ticks = max > 0 ? [0, Math.round(max / 3), Math.round(max * 2 / 3), max] : [0];
    ticks = ticks.filter(function (v, idx) { return ticks.indexOf(v) === idx; });
    function yOf(v) { return max > 0 ? bottom - (v / max) * plotH : bottom; }
    var grid = ticks.map(function (v) {
      var y = yOf(v).toFixed(1);
      return '<line x1="' + left + '" y1="' + y + '" x2="' + (W - right) + '" y2="' + y + '" stroke="var(--line-soft)" stroke-width="1"/>' +
        '<text x="' + (left - 8) + '" y="' + (Number(y) + 3) + '" text-anchor="end" font-size="10" fill="var(--ink-dim)">' + v + '</text>';
    }).join("");
    var axis = '<line x1="' + left + '" y1="' + top + '" x2="' + left + '" y2="' + bottom + '" stroke="var(--line-soft)" stroke-width="1"/>';
    var starts = [];
    for (i = 0; i < days.length; i++) {
      var parts = String(days[i].day || "").split("-");
      if (Number(parts[2]) === 1) starts.push(i);
    }
    if (starts.length < 2) {
      starts = [];
      for (i = days.length - 1; i >= 0; i -= 7) starts.unshift(i);
    }
    function xOf(idx) { return days.length <= 1 ? left + plotW / 2 : left + (idx / (days.length - 1)) * plotW; }
    var xTicks = starts.map(function (idx) {
      var d = days[idx], p = String(d.day || "").split("-"), x = xOf(idx).toFixed(1);
      var label = (p[2] && p[2].length < 2 ? "0" + p[2] : p[2]) + " " + (CH_MONTHS[Number(p[1]) - 1] || "");
      return '<line x1="' + x + '" y1="' + bottom + '" x2="' + x + '" y2="' + (bottom + 4) + '" stroke="var(--line-soft)" stroke-width="1"/>' +
        '<text x="' + x + '" y="' + (bottom + 18) + '" text-anchor="middle" font-size="10" fill="var(--ink-dim)">' + esc(label) + '</text>';
    }).join("");
    var pts = [], last = null;
    for (i = 0; i < days.length; i++) {
      last = { x: xOf(i), y: yOf(Number(days[i].count) || 0) };
      pts.push(last.x.toFixed(1) + "," + last.y.toFixed(1));
    }
    if (!pts.length) { last = { x: left, y: bottom }; pts.push(left + "," + bottom); }
    var line = '<polyline class="rf-ch-line" points="' + pts.join(" ") + '" fill="none" stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/>';
    var dot = '<circle class="rf-ch-last" cx="' + last.x.toFixed(1) + '" cy="' + last.y.toFixed(1) + '" r="3.2" fill="var(--ochre)"/>';
    return '<svg class="rf-ch-chart" width="640" height="220" viewBox="0 0 640 220" preserveAspectRatio="xMidYMid meet" ' +
      'role="img" aria-label="Historical graph" focusable="false">' + grid + axis + xTicks + line + dot + "</svg>";
  }

  /* Issue #107: the eleven Community Center drawings, one viewBox in the
     shell's inline icon grammar. The row and the tab carry only the key. */
  var COMMUNITY_GLYPHS = {
    trophy: '<path d="M7 3.5h10v4.5c0 3-2.2 5.1-5 5.1s-5-2.1-5-5.1z"/>' +
      '<path d="M7 5H4.5c0 2.6 1 4.2 2.6 4.7M17 5h2.5c0 2.6-1 4.2-2.6 4.7"/>' +
      '<path d="M12 13.1v4.2M8.5 19.5h7"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.8" ry="8.5"/><path d="M3.8 12h16.4"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="2"/>' +
      '<circle cx="8.5" cy="8.5" r="1.1" fill="currentColor" stroke="none"/>' +
      '<circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>' +
      '<circle cx="15.5" cy="15.5" r="1.1" fill="currentColor" stroke="none"/>',
    rings: '<circle cx="9" cy="12" r="4.3"/><circle cx="15" cy="12" r="4.3"/>',
    bear: '<circle cx="7.5" cy="6.5" r="2.5"/><circle cx="16.5" cy="6.5" r="2.5"/>' +
      '<circle cx="12" cy="13" r="6"/><ellipse cx="12" cy="15" rx="3.1" ry="2.3"/>' +
      '<circle cx="12" cy="14.2" r="1" fill="currentColor" stroke="none"/>',
    rose: '<path d="M12 4.8c-3.6-.5-6 1.7-6 4.2 0 2.2 2.2 3.8 6 3.8s6-1.6 6-3.8c0-2.5-2.4-4.7-6-4.2z"/>' +
      '<path d="M12 4.8c2.1.8 3 2.4 3 4.2-1 1.7-2 2.5-3 2.5s-2-.8-3-2.5c0-1.8.9-3.4 3-4.2z" fill="currentColor" stroke="none"/>' +
      '<path d="M12 13v7M12 16.6c-2.4-.6-3.6.5-4 2 2.2.3 3.5-.3 4-2z"/>',
    site: '<circle cx="10.5" cy="10.5" r="6.5"/><ellipse cx="10.5" cy="10.5" rx="2.8" ry="6.5"/>' +
      '<path d="M4 10.5h13M14.5 15.5l2.2-2.2a2.1 2.1 0 0 1 3 3l-2.2 2.2"/>' +
      '<path d="M17.8 19.8l-1.2 1.2a2.1 2.1 0 0 1-3-3l1.2-1.2"/>',
    extra: '<path d="M4 11.5V5.5A1.5 1.5 0 0 1 5.5 4h6l8.5 8.5-7.5 7.5z"/>' +
      '<circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none"/><path d="M18.5 12.5l1.8 1.8"/>',
    chevron: '<path d="M9 5.5l6.5 6.5L9 18.5"/>',
    medal: '<circle cx="12" cy="9" r="4.8"/><circle cx="12" cy="9" r="1.6" fill="currentColor" stroke="none"/>' +
      '<path d="M9.5 13.2L7 20l3-1.5M14.5 13.2L17 20l-3-1.5"/>',
    pin: '<path d="M12 21c-3.6-3.4-6-6.4-6-9.6A6 6 0 0 1 18 11.4c0 3.2-2.4 6.2-6 9.6z"/>' +
      '<circle cx="12" cy="11.2" r="2.1" fill="currentColor" stroke="none"/>'
  };
  function communityGlyph(key, size, cls) {
    var body = COMMUNITY_GLYPHS[key] || "";
    if (!body) return "";
    var px = Number(size) || 22;
    return '<svg class="' + esc(cls || "rf-cc-glyph") + '" width="' + px + '" height="' + px +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + "</svg>";
  }

  function calYearRows(s, at) {
    var E = RC.events, year = calStampParts(at).year, rows = [];
    (E.CALENDAR || []).forEach(function (e) {
      var wins = E.windowsOf(e, s, at), win = null, i;
      for (i = 0; i < wins.length; i++) {
        if (calStampParts(wins[i].start).year === year) { win = wins[i]; break; }
      }
      /* windowsOf adds the slot's 15-minute step to the day's midnight; the
         slot itself is 10:00 plus that step, as assignSlot gives. The calendar
         adds the 10:00 base for a slot event so its window, its printed stamp
         and the line at the top all agree. Contests keeps its own stamps. */
      if (win && e.slot) {
        var add = 10 * 60 * 60 * 1000;
        win = { start: win.start + add, end: win.end + add };
      }
      if (win) rows.push({ e: e, win: win });
    });
    rows.sort(function (a, b) { return a.win.start - b.win.start; });
    return rows;
  }
  function calendarScreen(s) {
    var at = now();
    var slot = tryCall(function () { return RC.events.slotOf(s); }, 0) || 0;
    var tp = calStampParts(at);
    var year = tp.year;
    var todayStr = year + "-" + calTwo(tp.month) + "-" + calTwo(tp.day);
    var rows = calYearRows(s, at);
    rows.forEach(function (r) {
      r.single = Math.floor(r.win.start / 86400000) === Math.floor((r.win.end - 1) / 86400000);
    });
    var opts = [];
    for (var oi = 0; oi <= 24; oi++) {
      opts.push('<option value="' + oi + '"' + (oi === slot ? " selected" : "") + ">" + calSlotLabel(oi) + "</option>");
    }
    var slotBar = '<div class="rf-cal-slot"><p class="rf-cal-start">Event start time ' + calSlotLabel(slot) + ' TCT</p>' +
      '<label class="rf-cal-slot-pick"><span class="small muted">Change start time</span>' +
      '<select data-cal-slot aria-label="Event start time">' + opts.join("") + "</select></label></div>";
    var months = [];
    for (var m = 1; m <= 12; m++) {
      var firstCol = ((calCivilDays(year, m, 1) + 3) % 7 + 7) % 7;
      var days = calDaysInMonth(year, m);
      var pm = m === 1 ? 12 : m - 1, py = m === 1 ? year - 1 : year;
      var nm = m === 12 ? 1 : m + 1, ny = m === 12 ? year + 1 : year;
      var pdays = calDaysInMonth(py, pm), ndays = calDaysInMonth(ny, nm);
      var grid = [];
      for (var idx = 0; idx < 42; idx++) {
        var off = idx - firstCol;
        var cell = { row: Math.floor(idx / 7), col: idx % 7, other: false, band: -1,
          single: false, today: false, dateStr: "", num: 0 };
        if (off < 0) {
          cell.other = true;
          cell.num = pdays + off + 1;
        } else if (off >= days) {
          cell.other = true;
          cell.num = off - days + 1;
        } else {
          var d = off + 1;
          cell.num = d;
          cell.dateStr = year + "-" + calTwo(m) + "-" + calTwo(d);
          var dayStart = calCivilDays(year, m, d) * 86400000;
          var dayEnd = dayStart + 86400000;
          for (var ri = 0; ri < rows.length; ri++) {
            var r = rows[ri];
            if (r.win.start < dayEnd && r.win.end > dayStart) {
              if (r.single) cell.single = true;
              else cell.band = ri;
            }
          }
          /* A single-day window draws its ring instead of a band, so the
             ring shows the card colour inside even where a band also runs. */
          if (cell.single) cell.band = -1;
          cell.today = cell.dateStr === todayStr;
        }
        grid.push(cell);
      }
      var cells = [];
      for (var ci = 0; ci < grid.length; ci++) {
        var c = grid[ci];
        if (c.other) {
          cells.push('<div class="rf-cal-day is-other" aria-hidden="true"><span class="rf-cal-num">' + c.num + "</span></div>");
          continue;
        }
        var cls = "rf-cal-day";
        if (c.today) cls += " is-today";
        if (c.single) cls += " is-single";
        if (c.band >= 0) {
          cls += rows[c.band].e.band === "lavender" ? " is-band-lavender" : " is-band-grey";
          var up = c.row > 0 ? grid[ci - 7].band : -1;
          var dn = c.row < 5 ? grid[ci + 7].band : -1;
          var lf = c.col > 0 ? grid[ci - 1].band : -1;
          var rt = c.col < 6 ? grid[ci + 1].band : -1;
          if (up !== c.band) cls += " b-t";
          if (dn !== c.band) cls += " b-b";
          if (lf !== c.band) cls += " b-l";
          if (rt !== c.band) cls += " b-r";
        }
        cells.push('<div class="' + cls + '" data-cal-day="' + c.dateStr + '"><span class="rf-cal-num">' + c.num + "</span></div>");
      }
      var monthEv = null;
      for (var mi = 0; mi < rows.length; mi++) {
        if (rows[mi].e.competition && calStampParts(rows[mi].win.start).month === m) {
          monthEv = rows[mi].e;
          break;
        }
      }
      var leftSlot = monthEv ? calIcon(monthEv.icon) + "<span>" + esc(monthEv.name) + "</span>" : "";
      months.push('<section class="rf-cal-month" data-cal-month="' + m + '">' +
        '<div class="rf-cal-head"><span class="rf-cal-head-event">' + leftSlot + "</span>" +
        '<span class="rf-cal-head-month">' + CAL_MONTHS[m - 1] + "</span></div>" +
        '<div class="rf-cal-weekdays">' + CAL_WEEKDAYS.map(function (w) { return "<span>" + w + "</span>"; }).join("") + "</div>" +
        '<div class="rf-cal-days">' + cells.join("") + "</div></section>");
    }
    var body = slotBar + '<div class="rf-cal-months">' + months.join("") + "</div>";
    return frame({ id: "calendar", title: "Calendar",
      guide: "The dates come from the event calendar, which is in Rift City Time (UTC). A slot event starts at your own event start time, and its end moves with it.",
      links: [{ route: "contests", label: "Contests" }, { route: "events", label: "Event log" }] }, body);
  }

  /* Issue #79: Torn's preferences shell. The fifteen rows keep Torn's order,
     the menu is a flyout with label-only rows, and each section is one panel
     of the shell's own frame. One panel is open at a time. */
  var SETTINGS_SECTIONS = [
    { id: "settings", label: "General settings" },
    { id: "security-settings", label: "Security settings" },
    { id: "attack-preferences", label: "Attack settings" },
    { id: "icon-settings", label: "Icon settings" },
    { id: "navigation-settings", label: "Navigation settings" },
    { id: "email-subscriptions", label: "Email subscriptions" },
    { id: "api-keys", label: "API Keys" },
    { id: "change-name", label: "Change name" },
    { id: "change-email", label: "Change email" },
    { id: "change-password", label: "Change password" },
    { id: "sex-change", label: "Change gender" },
    { id: "profile-signature", label: "Profile signature" },
    { id: "forum-signature", label: "Forum signature" },
    { id: "uploaded-images", label: "Uploaded images" },
    { id: "close-account", label: "Close Account" }
  ];
  var SETTINGS_PLAIN = {
    "security-settings": "This section arrives with accounts.",
    "icon-settings": "This section arrives when the city has more than one icon set to choose from.",
    "navigation-settings": "This section's panel is empty and was never recorded, so there is nothing to copy yet.",
    "email-subscriptions": "This section arrives with accounts.",
    "api-keys": "This section arrives with accounts.",
    "change-name": "This section arrives with accounts.",
    "change-email": "This section arrives with accounts.",
    "change-password": "This section arrives with accounts.",
    "profile-signature": "This section arrives when a profile can carry a signature.",
    "forum-signature": "This section arrives when a forum post can carry a signature.",
    "uploaded-images": "This section arrives with accounts.",
    "close-account": "This section arrives with accounts."
  };
  var settingsSection = null;
  var settingsMenuOpen = false;

  function settingsById(id) {
    for (var i = 0; i < SETTINGS_SECTIONS.length; i++) {
      if (SETTINGS_SECTIONS[i].id === id) return SETTINGS_SECTIONS[i];
    }
    return null;
  }
  function settingsSectionFromHash() {
    var h = String((global.location && global.location.hash) || "").replace(/^#/, "").toLowerCase();
    return h && settingsById(h) ? h : "";
  }
  function prefOption(on, action, args, label) {
    return '<button type="button" class="pref-option' + (on ? " is-on" : "") + '" role="radio" aria-checked="' +
      (on ? "true" : "false") + '" data-action="' + esc(action) + '" data-args=\'' + esc(JSON.stringify(args)) + '\'>' +
      '<span class="pref-radio" aria-hidden="true"></span><span class="pref-option-label">' + esc(label) + "</span></button>";
  }
  function prefButton(text, action, args) {
    return '<button type="button" class="pref-btn" data-action="' + esc(action) + '"' +
      (args ? ' data-args=\'' + esc(JSON.stringify(args)) + '\'' : "") + ">" + esc(text) + "</button>";
  }
  function settingsMenuHtml(current) {
    var rows = SETTINGS_SECTIONS.map(function (sec, i) {
      var on = sec.id === current.id;
      var html = '<button type="button" role="menuitemradio" aria-checked="' + (on ? "true" : "false") +
        '" class="pref-menu-item' + (on ? " is-on" : "") + (sec.id === "security-settings" ? " is-security" : "") +
        '" data-settings-section="' + sec.id + '">' + esc(sec.label) + "</button>";
      /* Issue #81: Torn splits the column into four blocks, with the gaps after
         rows 7, 11 and 14. Self-exclusion is absent, so the last block is one row. */
      if (i === 6 || i === 10 || i === 13) html += '<div class="pref-menu-space" role="presentation"></div>';
      return html;
    }).join("");
    return '<div class="pref-menu-wrap"><button type="button" class="pref-current" data-pref-menu-toggle aria-haspopup="menu" aria-expanded="' +
      (settingsMenuOpen ? "true" : "false") + '">' + esc(current.label) + "</button>" +
      '<div class="pref-menu' + (settingsMenuOpen ? " is-open" : "") + '" role="menu" aria-label="Settings sections">' + rows + "</div></div>";
  }
  function settingsPanelHtml(sec, s, cfg, open) {
    var html = "";
    if (sec.id === "settings") {
      var fly = cfg.touchscreenNav !== "topbar";
      html = '<div class="pref-block"><h3 class="pref-heading">Honor Names</h3>' +
        '<div class="pref-options" role="radiogroup" aria-label="Honor Names">' +
        prefOption(cfg.honorNames === true, "settingsGeneral", { key: "honorNames", value: true }, "On") +
        prefOption(cfg.honorNames !== true, "settingsGeneral", { key: "honorNames", value: false }, "Off") +
        "</div></div>" +
        '<div class="pref-block"><h3 class="pref-heading">Touchscreen Navigation</h3>' +
        '<div class="pref-options" role="radiogroup" aria-label="Touchscreen Navigation">' +
        prefOption(fly, "settingsGeneral", { key: "touchscreenNav", value: "flyout" }, "Fly-out sidebar") +
        prefOption(!fly, "settingsGeneral", { key: "touchscreenNav", value: "topbar" }, "Topbar (legacy)") +
        "</div></div>";
    } else if (sec.id === "attack-preferences") {
      var weights = [
        ["primary", "Primary weapon", cfg.defendPrimary],
        ["secondary", "Secondary weapon", cfg.defendSecondary],
        ["melee", "Melee weapon", cfg.defendMelee],
        ["temporary", "Temporary item", cfg.defendTemporary]
      ].map(function (w) {
        return '<label class="pref-weight"><span>' + esc(w[1]) + '</span><input type="number" min="0" max="100" step="1" inputmode="numeric" data-k="' +
          w[0] + '" data-n="1" value="' + esc(w[2]) + '"></label>';
      }).join("");
      var tempOn = cfg.tempItems === "re-equip";
      html = '<div class="pref-block"><h3 class="pref-heading">While attacking</h3>' +
        '<p class="pref-sub">Temporary Items</p>' +
        '<div class="pref-options" role="radiogroup" aria-label="Temporary Items">' +
        prefOption(tempOn, "settingsAttack", { tempItems: "re-equip" }, "Re-equip after fight") +
        prefOption(!tempOn, "settingsAttack", { tempItems: "off" }, "Off") +
        "</div></div>" +
        '<div class="pref-block"><h3 class="pref-heading">While defending</h3>' + weights + "</div>";
    } else if (sec.id === "sex-change") {
      var g = "";
      try { g = RC.settings.gender(s) || ""; } catch (e) { g = ""; }
      var genders = RC.settings.GENDERS.map(function (item) {
        return prefOption(g === item.id, "settingsGender", { gender: item.id }, item.label);
      }).join("");
      html = '<div class="pref-block"><p class="pref-question">Would you like to change your gender?</p>' +
        '<div class="pref-options pref-options-wide" role="radiogroup" aria-label="Change gender">' + genders + "</div></div>" +
        prefButton("CHANGE GENDER", "settingsGender", { gender: g });
    } else {
      html = '<div class="pref-block"><p class="pref-line">' + esc(Object.prototype.hasOwnProperty.call(SETTINGS_PLAIN, sec.id) ? SETTINGS_PLAIN[sec.id] : "This section arrives with accounts.") + "</p></div>";
    }
    return '<section class="pref-panel pref-' + sec.id + '" data-settings-panel="' + sec.id + '"' + (open ? "" : " hidden") +
      '><div data-form>' + html + "</div></section>";
  }
  function settingsScreen(s) {
    var cfg = RC.settings.get(s);
    if (!settingsSection || !settingsById(settingsSection)) settingsSection = "settings";
    var current = settingsById(settingsSection);
    var panels = SETTINGS_SECTIONS.map(function (sec) {
      return settingsPanelHtml(sec, s, cfg, sec.id === current.id);
    }).join("");
    var body = '<div class="pref-shell' + (settingsMenuOpen ? " is-menu-open" : "") + '">' + settingsMenuHtml(current) + '<div class="pref-panels">' + panels + "</div></div>";
    return frame({ id: "settings", title: current.label, sub: "Account and gameplay preferences.",
      guide: "Choose a section from the list. Each control saves as you change it.",
      links: [{ route: "profile", label: "Profile" }, { route: "events", label: "Event log" }] }, body);
  }

  /* ------------------------------------------------------- the paper, the board
     Five more city pages. Each one reads its module and prints no figure of
     its own. */
  var newsTab = "news";
  var mailOpen = null;

  function leftText(ms) {
    var m = Math.max(0, Math.ceil((Number(ms) || 0) / 60000));
    var d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
    if (d) return d + "d " + h + "h";
    if (h) return h + "h " + (m % 60) + "m";
    return m + "m";
  }

  /* Ours: three drawn panels. The paper picks one from the save, so the
     cartoon moves with the city instead of repeating one drawing for ever. */
  function cartoonPanel(c) {
    var panels = [
      '<circle cx="70" cy="46" r="18" fill="none" stroke="#1a1714" stroke-width="2"/>' +
        '<path d="M52 46h36M70 28v36" stroke="#1a1714" stroke-width="2"/>' +
        '<path d="M120 92c14-30 44-30 58 0" fill="none" stroke="#a3201c" stroke-width="3"/>' +
        '<path d="M132 74l8 10 8-10" fill="none" stroke="#a3201c" stroke-width="3"/>',
      '<rect x="36" y="30" width="48" height="58" fill="none" stroke="#1a1714" stroke-width="2"/>' +
        '<path d="M48 46h24M48 58h24M48 70h16" stroke="#1a1714" stroke-width="2"/>' +
        '<path d="M110 84l22-46 22 46z" fill="none" stroke="#a3201c" stroke-width="3"/>' +
        '<path d="M132 54v14M132 74v2" stroke="#a3201c" stroke-width="3"/>',
      '<circle cx="62" cy="38" r="12" fill="none" stroke="#1a1714" stroke-width="2"/>' +
        '<path d="M62 50v26M46 84h32" stroke="#1a1714" stroke-width="2"/>' +
        '<path d="M112 70h58M112 82h40" stroke="#a3201c" stroke-width="3"/>' +
        '<circle cx="184" cy="70" r="5" fill="#a3201c"/>'
    ];
    var at = Math.abs(Number(c && c.scene) || 0) % panels.length;
    return '<figure class="rf-cartoon" data-cartoon="' + at + '"><svg viewBox="0 0 240 120" role="img" aria-label="Cartoon">' +
      '<rect x="1" y="1" width="238" height="118" fill="#f4efe2" stroke="#1a1714" stroke-width="2"/>' +
      panels[at] + "</svg><figcaption>" + esc((c && c.caption) || "") +
      (c && c.stamp ? " · " + esc(c.stamp) : "") + "</figcaption></figure>";
  }

  function newspaperScreen(s) {
    var N = RC.newspaper;
    var tabs = N.TABS.map(function (t) {
      return '<button type="button" class="rf-view' + (t.id === newsTab ? " is-on" : "") +
        '" data-news-tab="' + esc(t.id) + '">' + esc(t.name) + "</button>";
    }).join("");
    var body = '<div class="rf-views">' + tabs + "</div>";
    if (newsTab === "news") {
      var lead = N.main(s), older = N.older(s, 6);
      body += lead
        ? '<article class="rf-story"><h3>' + esc(lead.headline) + '</h3>' +
          '<p class="rf-story-meta">' + esc(lead.typeLabel) + " · " + esc(lead.stamp) + "</p>" +
          '<p>' + esc(lead.body) + "</p></article>"
        : '<p class="muted small">The paper has no story yet. The city writes one when something happens.</p>';
      body += '<h3 class="rf-shell-h">Older stories</h3>' +
        table(["Story", "Type", "When"], older.map(function (a) {
          return [esc(a.headline), esc(a.typeLabel), esc(a.stamp)];
        }));
      body += '<h3 class="rf-shell-h">Archive</h3>' +
        table(["Story", "Type", "When"], N.archive(s).map(function (a) {
          return [esc(a.headline), esc(a.typeLabel), esc(a.stamp)];
        }));
    } else if (newsTab === "classifieds") {
      body += table(["Stall", "Item", "Qty", "Price"], N.classifieds(s).map(function (r) {
        return [esc(r.stall) + (r.mine ? " (you)" : ""), esc(r.item), num(r.qty), money(r.price)];
      }));
    } else if (newsTab === "jobs") {
      body += table(["Employer", "Positions", "Top pay"], N.jobs(s).map(function (j) {
        return [esc(j.name), num(j.positions), j.topPay == null ? "not published" : money(j.topPay)];
      }));
    } else if (newsTab === "property") {
      body += table(["Property", "Price", "Upkeep"], N.property(s).map(function (p) {
        return [esc(p.name), money(p.cost), p.upkeep == null ? "not published" : money(p.upkeep)];
      }));
    } else if (newsTab === "bounty") {
      body += table(["Target", "Amount", "Owner", "Time left", ""], N.bounties(s).map(function (b) {
        return [esc(b.target), money(b.amount), esc(b.from), leftText(b.until - now()),
          actButton("bountyClaim", "Claim", { id: b.id })];
      }));
    } else {
      body += cartoonPanel(N.cartoon(s));
    }
    return frame({ id: "newspaper", title: "Newspaper", sub: "The lead story, the archive, and the five tabs.",
      guide: "Every story is written from the event log, so the paper prints what the city did. The tabs read the bazaars, the job ladders, the property table and the bounty board.",
      links: [{ route: "bounty", label: "Bounty board" }, { route: "events", label: "Event log" }] }, body);
  }

  function bountyScreen(s) {
    var B = RC.bounty;
    if (B.seed) B.seed(s);
    var rows = B.open(s);
    var body = '<p class="small muted">A bounty costs the amount plus a ' + num(B.FEE * 100) +
      "% fee, the board holds " + num(B.SLOTS) + " at once, and a bounty stands for " +
      num(Math.round(B.TTL / 86400000)) + " days.</p>" +
      table(["Target", "Amount", "Owner", "Time left", ""], rows.map(function (b) {
        return [esc(b.target), money(b.amount), esc(b.from), leftText(b.until - now()),
          actButton("bountyClaim", "Claim", { id: b.id })];
      })) +
      '<h3 class="rf-shell-h">Post a bounty</h3><div class="rf-actions">' + wrap("bounty")(s) + "</div>" +
      '<p class="small muted">A claim pays only while the target is in hospital. A fight that lands the target there claims it on the next tick.</p>';
    return frame({ id: "bounty", title: "Bounty Board", sub: "The open list, the fee, and the claim.",
      guide: "Post a bounty on a player and the city holds the cash. Claim it when the target is in a hospital bed; the tick claims any of your bounties whose target is already there.",
      links: [{ route: "newspaper", label: "Newspaper" }, { route: "profile", label: "Profile" }] }, body);
  }


  function pointsMarketScreen(s) {
    var P = RC.pointsMarket;
    if (P.seed) P.seed(s);
    var orders = P.orders(s);
    var mine = orders.filter(function (o) { return o.mine; });
    var body = table(["Side", "Price a point", "Points", "From", ""], orders.map(function (o) {
      return [o.side === "sell" ? "Sell" : "Buy", money(o.price), num(o.qty), esc(o.from),
        o.mine ? actButton("pointsCancel", "Cancel", { id: o.id }) : actButton("pointsFill", "Fill 1", { id: o.id, qty: 1 })];
    })) +
      '<p class="small muted">A sell order holds its points and a buy order holds its cash. The market charges no fee.</p>' +
      '<h3 class="rf-shell-h">Post an order</h3><div class="rf-actions">' + wrap("pointsmarket")(s) + "</div>" +
      '<h3 class="rf-shell-h">Your orders</h3>' +
      table(["Side", "Price a point", "Points", ""], mine.map(function (o) {
        return [o.side === "sell" ? "Sell" : "Buy", money(o.price), num(o.qty),
          actButton("pointsCancel", "Cancel", { id: o.id })];
      }));
    return frame({ id: "pointsmarket", title: "Points Market", sub: "Buy and sell points with cash.",
      guide: "Post a sell order to offer points, or a buy order to ask for them, at your own price for one point. Filling an order moves the points and the cash at once.",
      links: [{ route: "points", label: "Points" }, { route: "bank", label: "Bank" }] }, body);
  }

  function messagesScreen(s) {
    var M = RC.messages;
    M.seed(s);
    var box = M.inbox(s), sent = M.sent(s);
    var open = mailOpen ? M.find(s, mailOpen) : null;
    var body = (open ? '<article class="rf-story"><h3>' + esc(open.subject) + '</h3>' +
      '<p class="rf-story-meta">' + esc(open.from) + " · " + esc(RC.events.stamp(open.at)) + " · " +
      esc((M.typeById(open.type) || {}).name || open.type) + "</p><p>" + esc(open.body) + "</p></article>" : "") +
      '<h3 class="rf-shell-h">Inbox · ' + num(M.unread(s)) + " unread</h3>" +
      table(["From", "Subject", "Type", "When", ""], box.map(function (m) {
        return [esc(m.from), esc(m.subject), esc((M.typeById(m.type) || {}).name || m.type), esc(RC.events.stamp(m.at)),
          '<button type="button" class="btn btn-sm" data-mail-open="' + esc(m.id) + '">Read</button>'];
      })) +
      '<h3 class="rf-shell-h">Sent</h3>' +
      table(["To", "Subject", "Type", "When"], sent.map(function (m) {
        return [esc(m.to), esc(m.subject), esc((M.typeById(m.type) || {}).name || m.type), esc(RC.events.stamp(m.at))];
      })) +
      '<h3 class="rf-shell-h">Write a letter</h3><div class="rf-actions">' + wrap("messages")(s) + "</div>" +
      '<p class="small muted">The inbox is filled from the rivals on this save, because there are no human players yet.</p>';
    return frame({ id: "messages", title: "Messages", sub: "Inbox, sent, and the four kinds of letter.",
      guide: "Write a normal letter, a faction newsletter, a company newsletter or an anonymous one. A newsletter needs the faction or the company it speaks for, and an anonymous letter hides the sender.",
      links: [{ route: "settings", label: "Settings" }, { route: "profile", label: "Profile" }] }, body);
  }

  var forumSection = null;
  var forumThread = null;
  var forumBoard = null;
  var forumPage = 1;
  var forumNew = false;
  var forumQuery = "";
  var cityHallChartType = "all";
  var cityHallPeriod = "12";
  var communityTab = "competitions";
  var chronicleOpen = null;

  function communityTabFromHash() {
    var h = String((global.location && global.location.hash) || "").replace(/^#/, "").toLowerCase();
    var keys = ["competitions", "sites", "extras", "knots", "spawn", "fallen"];
    return keys.indexOf(h) >= 0 ? h : null;
  }

  function forumWrite(s) {
    return (ACTIONS.forum || []).filter(function (sp) { return sp.a !== "forumNewThread"; })
      .map(function (sp) { return form(sp, s); }).join("");
  }
  function forumSigned(n) {
    n = Number(n) || 0;
    return n > 0 ? "+" + n : String(n);
  }
  function forumCut(text, max) {
    var t = String(text == null ? "" : text);
    return t.length <= max ? t : t.slice(0, max) + "\u2026";
  }
  function forumPosterHtml(name) {
    var full = String(name == null ? "" : name);
    return '<span class="rf-forum-posterwrap">' + forumBanner(full) +
      '<span class="rf-forum-poster" title="' + esc(full) + '">' + esc(forumCut(full, 14)) + "</span></span>";
  }
  function forumReplyLinks(n) {
    n = Number(n) || 0;
    if (n <= 30) return "";
    var pages = Math.ceil(n / 30), text, i;
    if (pages <= 3) {
      var nums = [];
      for (i = 1; i <= pages; i++) nums.push(i);
      text = "( " + nums.join(" ") + " )";
    } else {
      text = "( 1... " + (pages - 1) + " " + pages + " )";
    }
    return '<span class="rf-forum-plinks">' + esc(text) + "</span>";
  }
  function forumPageNums(cur, total) {
    if (total <= 7) {
      var all = [];
      for (var i = 1; i <= total; i++) all.push(i);
      return all;
    }
    var keep = {};
    keep[1] = true;
    keep[total] = true;
    for (var n = Math.max(1, cur - 2); n <= Math.min(total, cur + 2); n++) keep[n] = true;
    if (cur <= 3) { keep[2] = true; keep[3] = true; keep[4] = true; }
    if (cur >= total - 2) { keep[total - 3] = true; keep[total - 2] = true; keep[total - 1] = true; }
    var sorted = Object.keys(keep).map(Number).sort(function (a, b) { return a - b; });
    var out = [];
    for (var j = 0; j < sorted.length; j++) {
      if (j && sorted[j] - sorted[j - 1] > 1) out.push("...");
      out.push(sorted[j]);
    }
    return out;
  }

  function forumScreen(s) {
    var F = RC.forum;
    F.seed(s);
    var links = [{ route: "friends", label: "Friends" }, { route: "invites", label: "Invites" }];
    if (forumThread) {
      var th = F.thread(s, forumThread);
      if (th) {
        var rep = F.replies(th);
        var thBoard = F.boardById(th.section);
        var threadBody = '<div class="rf-toolbar"><span class="small muted">' + esc(thBoard ? thBoard.name : "") +
          " · " + num(th.karma) + ' karma</span>' +
          '<button type="button" class="btn btn-sm" data-forum-back="1">Sections</button></div>' +
          '<article class="rf-story"><h3>' + esc(th.title) + '</h3>' +
          '<p class="rf-story-meta">' + esc(th.author) + " · " + esc(RC.events.stamp(th.at)) + "</p>" +
          "<p>" + esc(th.body) + "</p></article>" +
          '<h3 class="rf-shell-h">Replies · ' + num(rep.length) + "</h3>" +
          table(["Author", "When", "Reply"], rep.map(function (r) {
            return [esc(r.author), esc(RC.events.stamp(r.at)), esc(r.text)];
          })) +
          '<h3 class="rf-shell-h">Karma for ' + esc(th.author) + "</h3>" +
          '<p class="small muted">' + num(F.karmaOf(s, th.author)) + " points on this save.</p>" +
          '<div class="rf-actions">' + forumWrite(s) + "</div>";
        return frame({ id: "forum", title: "Forums", sub: th.title,
          links: links }, threadBody);
      }
      forumThread = null;
    }
    if (forumBoard) {
      var board = F.boardById(forumBoard);
      if (!board) {
        forumBoard = null;
        forumPage = 1;
        forumNew = false;
      } else {
        var list = F.threadsOf(s, board.id);
        var pages = Math.max(1, Math.ceil(list.length / 30));
        if (forumPage < 1) forumPage = 1;
        if (forumPage > pages) forumPage = pages;
        var pageRows = list.slice((forumPage - 1) * 30, forumPage * 30);
        var strip = '<div class="rf-forum-pager" role="navigation" aria-label="Pages">' +
          '<button type="button" class="rf-forum-pgbtn" data-forum-page="prev"' + (forumPage <= 1 ? " disabled" : "") + ' aria-label="Previous page">&#8249;</button>' +
          forumPageNums(forumPage, pages).map(function (n) {
            if (n === "...") return '<span class="rf-forum-gap">...</span>';
            var on = n === forumPage;
            return '<button type="button" class="rf-forum-pgnum' + (on ? " is-on" : "") + '" data-forum-page="' + n +
              '"' + (on ? ' aria-current="page"' : "") + ">" + n + "</button>";
          }).join("") +
          '<button type="button" class="rf-forum-pgbtn" data-forum-page="next"' + (forumPage >= pages ? " disabled" : "") + ' aria-label="Next page">&#8250;</button></div>';
        var tabs = '<div class="rf-forum-tabs" role="tablist" aria-label="Forum">' +
          '<button type="button" class="rf-city-tab rf-forum-tab" role="tab" aria-selected="false" data-forum-back="1">Forum Main</button>' +
          '<button type="button" class="rf-city-tab rf-forum-tab is-on" role="tab" aria-selected="true">' + esc(board.name) + '</button></div>';
        var rows = pageRows.map(function (t) {
          var rep = F.replies(t), nr = rep.length, k = Number(t.karma) || 0;
          var postCell = nr ? forumPosterHtml(rep[nr - 1].author) : "No posts";
          return [
            '<span class="rf-forum-threadcell">' + forumSpeech() +
              '<a class="rf-forum-threadlink" href="#" data-forum-thread="' + esc(t.id) + '" title="' + esc(t.title) + '">' + esc(t.title) + '</a>' +
              forumReplyLinks(nr) + "</span>",
            '<span class="rf-forum-rating">' + forumThumb(k) + '<span>' + esc(forumSigned(k)) + "</span></span>",
            num(nr),
            forumPosterHtml(t.author),
            postCell
          ];
        });
        var tableHtml = '<div class="rf-forum-table">' + table(["Threads", "Rating", "Replies", "Starter", "Last Post"], rows) + "</div>";
        var formHtml = "";
        if (forumNew) {
          var opts = F.allBoards().map(function (b) {
            return '<option value="' + esc(b.id) + '"' + (b.id === board.id ? " selected" : "") + ">" + esc(b.name) + "</option>";
          }).join("");
          formHtml = '<div class="rf-forum-newform"><h3 class="rf-shell-h">New thread</h3>' +
            '<div class="rf-forum-form" data-form>' +
            '<label class="rf-forum-field"><span>Board</span><select data-k="board">' + opts + '</select></label>' +
            '<label class="rf-forum-field"><span>Title</span><input data-k="title" maxlength="120" placeholder="Title"></label>' +
            '<label class="rf-forum-field rf-forum-first"><span>First post</span><textarea data-k="text" maxlength="1000" rows="4" placeholder="First post"></textarea></label>' +
            '<span class="rf-forum-formacts"><button type="button" class="btn btn-sm" data-action="forumNewThread">Post thread</button></span></div></div>';
        }
        var bar = '<div class="rf-forum-bar"><button type="button" class="btn btn-sm rf-forum-mainbtn" data-forum-back="1">Back to Main</button>' +
          '<button type="button" class="btn btn-sm rf-forum-newbtn" data-forum-new="1" aria-expanded="' + (forumNew ? "true" : "false") + '">New Thread</button></div>';
        var boardBody = bar + strip + tabs + tableHtml + formHtml;
        return frame({ id: "forum", title: "Forums", links: [] }, boardBody);
      }
    }
    var playerName = (s.player && s.player.name) || "You";
    var allThreads = F.threads(s);
    var mineThreads = allThreads.filter(function (t) { return t.author === playerName; });
    var myReplyCount = 0;
    allThreads.forEach(function (t) {
      F.replies(t).forEach(function (r) { if (r.mine || r.author === playerName) myReplyCount += 1; });
    });
    var friendsRows = tryCall(function () {
      RC.friends.seed(s);
      return RC.friends.rows(s, "friends");
    }, []) || [];
    var friendsCount = friendsRows.length;
    var q = String(forumQuery || "").trim().toLowerCase();
    var groups = F.sections(s).map(function (sec) {
      var boards = q ? sec.boards.filter(function (b) { return b.name.toLowerCase().indexOf(q) > -1; }) : sec.boards;
      var rows = boards.map(function (b) {
        var first = '<button type="button" class="rf-forum-boardbtn" data-forum-section="' + esc(b.id) + '">' +
          forumGlyph(b.glyph) + '<span class="rf-forum-bname">' + esc(b.name) + '</span>' +
          '<span class="rf-forum-count">' + esc(String(b.count)) + "</span></button>";
        return [first, b.last ? forumPosterHtml(b.last.author) : "No posts"];
      });
      return '<section class="rf-forum-sec" data-forum-sec="' + esc(sec.id) + '">' +
        '<h3 class="rf-shell-h">' + esc(sec.name) + "</h3>" +
        table(["Threads", "Last Poster"], rows, function () { return "rf-forum-brow"; }) + "</section>";
    }).join("");
    var karma = F.karmaOf(s, playerName);
    var topKarma = Math.max(1, F.maxKarma(s));
    var fill = karma > 0 ? Math.min(100, Math.round(karma / topKarma * 100)) : 0;
    var totalPosts = mineThreads.length + myReplyCount;
    var popular = allThreads.slice().sort(function (a, b) {
      var d = F.replies(b).length - F.replies(a).length;
      return d || b.at - a.at;
    }).slice(0, 5);
    var rail =
      '<div class="rf-forum-block"><h3 class="rf-shell-h">Search Forum</h3><div class="rf-forum-search">' +
        '<select aria-label="Search where"><option>All Forums</option></select>' +
        '<select aria-label="Search what"><option>All Posts</option></select>' +
        '<input type="search" data-forum-q placeholder="Enter search term" aria-label="Enter search term" value="' + esc(forumQuery) + '">' +
        '<button type="button" class="btn btn-sm" data-forum-search="1">SEARCH</button></div></div>' +
      '<div class="rf-forum-block"><h3 class="rf-shell-h">Karma Rating</h3>' +
        '<div class="rf-forum-karma"><span class="rf-forum-kval">' + esc(forumSigned(karma)) + '</span>' +
        '<span class="rf-forum-kbar" aria-hidden="true"><span style="width:' + fill + '%"></span></span></div>' +
        '<p class="rf-forum-note">Total Post Count: ' + String(totalPosts) + '</p></div>' +
      '<div class="rf-forum-block"><h3 class="rf-shell-h">My Threads (' + String(mineThreads.length) + ')</h3>' +
        (mineThreads.length
          ? '<ul class="rf-forum-list">' + mineThreads.map(function (t) {
            return '<li><button type="button" class="rf-forum-link" data-forum-thread="' + esc(t.id) + '" title="' + esc(t.title) + '">' + esc(forumCut(t.title, 38)) + '</button></li>';
          }).join("") + '</ul>'
          : '<p class="rf-forum-note">You have not made any threads recently.</p>') + '</div>' +
      '<div class="rf-forum-block"><h3 class="rf-shell-h">Subscribed Threads (0)</h3>' +
        '<p class="rf-forum-note">You have no subscribed threads</p></div>' +
      '<div class="rf-forum-block"><h3 class="rf-shell-h">Feed (0)</h3>' +
        '<p class="rf-forum-note">You do not have any recent feeds.</p></div>' +
      '<div class="rf-forum-block"><h3 class="rf-shell-h">Friends (' + String(friendsCount) + ')</h3>' +
        (friendsCount
          ? '<ul class="rf-forum-list">' + friendsRows.map(function (r) { return '<li>' + esc(r.name) + '</li>'; }).join("") + '</ul>'
          : '<p class="rf-forum-note">You do not have any recent feeds.</p>') + '</div>' +
      '<div class="rf-forum-block"><h3 class="rf-shell-h">Popular Threads</h3>' +
        (popular.length
          ? '<ul class="rf-forum-pop">' + popular.map(function (t) {
            var n = F.replies(t).length;
            return '<li><button type="button" class="rf-forum-link" data-forum-thread="' + esc(t.id) + '" title="' + esc(t.title) + '">' +
              esc(forumCut(t.title, 38)) + '</button><span class="rf-forum-replies">' + num(n) + ' replies</span></li>';
          }).join("") + '</ul>'
          : '<p class="rf-forum-note">No thread yet.</p>') + '</div>';
    var write = '<h3 class="rf-shell-h">Write</h3><div class="rf-actions">' + forumWrite(s) + '</div>';
    var body = '<div class="rf-forum-layout"><div class="rf-forum-main">' + groups + write + '</div>' +
      '<aside class="rf-forum-rail">' + rail + '</aside></div>';
    return frame({ id: "forum", title: "Forums", links: [] }, body);
  }

  /* Issue #98: the Rules page. Six tabs, the eight offence blocks with their
     three punishment grades, the eleven social sub-items and the one saved
     acceptance. No table is drawn on this page. */
  var rulesTab = "rules";
  var rulesAgreed = false;

  function rulesTabList() {
    var D = (RC.rules && RC.rules.DOCUMENTS) || [];
    return [{ id: "rules", label: "City rules" }].concat(D.map(function (d) {
      return { id: d.id, label: d.tab };
    }));
  }

  function rulesScreen(s) {
    var R = RC.rules;
    var tabsList = rulesTabList();
    var current = rulesTab;
    if (current !== "rules" && !(R && R.document(current))) current = "rules";
    var tabs = '<div class="rf-city-tabs rf-rules-tabs" role="tablist" aria-label="Rules">' +
      tabsList.map(function (t) {
        var on = t.id === current;
        return '<button type="button" role="tab" aria-selected="' + (on ? "true" : "false") +
          '" class="rf-city-tab rf-rules-tab' + (on ? " is-on" : "") + '" data-rules-tab="' + esc(t.id) + '">' +
          esc(t.label) + "</button>";
      }).join("") + "</div>";
    var body = tabs;
    if (current !== "rules") {
      var doc = R && R.document(current);
      if (doc) {
        body += '<div class="rf-rules-doc"><h3 class="rf-rules-dochead">' + esc(doc.heading) + "</h3>" +
          (doc.paragraphs || []).map(function (p) {
            return '<p class="rf-rules-docp">' + esc(p) + "</p>";
          }).join("") + "</div>";
      }
    } else {
      var acceptedAt = R ? R.acceptedAt(s) : 0;
      var accepted = acceptedAt > 0;
      var stampText = accepted ? tryCall(function () { return RC.events.stamp(acceptedAt); }, "") : "";
      body += accepted
        ? '<div class="rf-rules-accepted">You accepted the city\'s rules on ' + esc(stampText) + ".</div>"
        : '<div class="rf-rules-banner">READ THE CITY\'S RULES, THEN TICK THE BOX AT THE FOOT OF THE PAGE AND PRESS CONTINUE</div>';
      body += '<div class="rf-rules-bar">THE CITY\'S OFFENCES AND THEIR PUNISHMENTS</div>';
      body += '<div class="rf-rules-blocks">' + ((R && R.BLOCKS) || []).map(function (b) {
        var html = '<section class="rf-rules-block" data-rules-block="' + esc(b.id) + '">' +
          '<div class="rf-rules-icon">' + rulesGlyph(b.glyph, "rf-rules-glyph") + "</div>" +
          '<div class="rf-rules-copy"><h3 class="rf-rules-heading">' + esc(b.name + ": " + b.punishment) + "</h3>" +
          '<p class="rf-rules-body">' + esc(b.body) + "</p>";
        if (b.id === "social") {
          html += '<div class="rf-rules-subs">' + ((R && R.SUBITEMS) || []).map(function (it) {
            return '<div class="rf-rules-sub" data-rules-sub="' + esc(it.id) + '">' +
              '<span class="rf-rules-subico">' + rulesGlyph("tag", "rf-rules-subglyph") + "</span>" +
              '<div class="rf-rules-subcopy"><h4 class="rf-rules-subhead">' + esc(it.name) + "</h4>" +
              '<p class="rf-rules-subbody">' + esc(it.body) + "</p></div></div>";
          }).join("") + "</div>";
        }
        return html + "</div></section>";
      }).join("") + "</div>";
      var ticked = accepted || rulesAgreed;
      body += '<div class="rf-rules-footer">' +
        '<label class="rf-rules-agree"><input type="checkbox" data-rules-agree' +
        (ticked ? " checked" : "") + (accepted ? " disabled" : "") + '><span>I accept the city\'s rules</span></label>' +
        '<span data-form><button type="button" class="btn btn-sm rf-rules-continue" data-action="rulesAccept"' +
        (ticked ? "" : " disabled") + ">CONTINUE</button></span></div>";
    }
    return frame({ id: "rules", title: "Rift City Rules",
      guide: "Six tabs, the city\'s rules and the punishment each one carries, and the box that accepts them.",
      links: [] }, body);
  }

  /* Issue #75 part 2.1: the Lists block carries three pages - Friends,
     Enemies and Targets - so the old two-list page is split in two. */
  function friendPage(s, list) {
    var B = RC.friends;
    B.seed(s);
    var rows = B.rows(s, list);
    var verb = list === "friends" ? "friendRemove" : "enemyRemove";
    var add = list === "friends" ? "friends" : "enemies";
    var title = list === "friends" ? "Friends" : "Enemies";
    var listTable = table(["Player", "Level", "State", ""], rows.map(function (r) {
      return [esc(r.name), r.level == null ? "not published" : num(r.level), esc(r.status),
        actButton(verb, "Remove", { name: r.name })];
    }));
    var body = '<h3 class="rf-shell-h">' + title + " · " + num(rows.length) + "</h3>" + listTable +
      '<h3 class="rf-shell-h">Add a name</h3><div class="rf-actions">' + wrap(add)(s) + "</div>" +
      '<p class="small muted">A name sits on one list at a time. The level and the state come from that player\'s own row on this save: Free, Hospital or Jail. The lists are filled from the rivals here, because there are no human players yet.</p>';
    return frame({ id: list, title: title, sub: list === "friends" ? "The people on your side." : "The people you keep an eye on.",
      guide: "A friend and an enemy are rows on this save, not people. A name on one list cannot sit on the other, and removing a name leaves the player on the street.",
      links: list === "friends"
        ? [{ route: "enemies", label: "Enemies" }, { route: "targets", label: "Targets" }]
        : [{ route: "friends", label: "Friends" }, { route: "targets", label: "Targets" }] }, body);
  }
  function friendsScreen(s) { return friendPage(s, "friends"); }
  function enemiesScreen(s) { return friendPage(s, "enemies"); }

  var targetsFilter = "all", targetsQuery = "", targetsShowAdd = false, targetsTutorial = false;
  var TARGET_COPY = "Here you can add people to your targets list. This list can be used to save suitable targets you wish to attack in the future. They'll also appear on your sidebar (on desktop view) if you keep the list open, this will display when they're online.";

  function targetsCss() {
    if (!doc || doc.getElementById("rift-target-style")) return;
    var st = doc.createElement("style");
    st.id = "rift-target-style";
    st.textContent = [
      ".rf-theadlinks{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px;}",
      ".rf-tcopy{margin:0 0 6px;font-size:13px;line-height:1.5;}",
      ".rf-tcount{margin:0 0 10px;font-size:12.5px;color:var(--muted,#b9b3a8);}",
      ".rf-tcontrols{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px;}",
      ".rf-tcontrols .rf-tsearch{min-width:180px;flex:1 1 200px;}",
      ".rf-tfilters{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}",
      ".rf-tfilter{display:inline-flex;align-items:center;gap:4px;font-size:12px;white-space:nowrap;}",
      ".rf-tadd{margin:0 0 10px;}",
      ".rf-tadd input{min-width:180px;}",
      ".rf-target-name{background:none;border:0;padding:0;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;}",
      ".rf-target-status{display:inline-block;margin-right:6px;}",
      ".rf-frame-table td .btn + .btn{margin-left:5px;}",
      ".rf-tadd[hidden]{display:none;}"
    ].join("\n");
    (doc.head || doc.documentElement).appendChild(st);
  }

  function targetsScreen(s) {
    var T = RC.targets;
    targetsCss();
    var all = T.rows(s);
    var shown = T.filtered(s, { filter: targetsFilter, q: targetsQuery });
    var tableRows = shown.map(function (r) {
      var acts = '<button type="button" class="btn btn-sm" data-target-attack="' + esc(r.name) + '">ATTACK</button> ' +
        actButton("targetRemove", "REMOVE", { name: r.name });
      return [
        '<button type="button" class="rf-target-name" data-profile="' + esc(r.name) + '">' + esc(r.name) + "</button>",
        r.level == null ? "not published" : num(r.level),
        esc(r.description),
        '<span class="rf-target-status">' + esc(r.status) + "</span>" + acts
      ];
    });
    var emptyText = all.length
      ? "No targets match this filter."
      : "You have not added anyone to your target list yet.";
    if (!tableRows.length) tableRows = [['<span class="muted small">' + emptyText + "</span>", "", "", ""]];
    var radios = T.FILTERS.map(function (f) {
      return '<label class="rf-tfilter"><input type="radio" name="rift-target-filter" value="' + esc(f.id) + '"' +
        (targetsFilter === f.id ? " checked" : "") + ' data-target-filter> ' + esc(f.label) + "</label>";
    }).join("");
    var rivals = (s.rivals || []).map(function (r) {
      return r && r.name ? '<option value="' + esc(r.name) + '"></option>' : "";
    }).join("");
    var addForm = '<div class="rf-tadd"' + (targetsShowAdd ? "" : " hidden") + '>' +
      '<span data-form><input class="input" data-k="name" list="rift-target-rivals" placeholder="Name" aria-label="Player name">' +
      '<datalist id="rift-target-rivals">' + rivals + '</datalist>' +
      '<button type="button" class="btn btn-sm" data-action="targetAdd">Add</button></span></div>';
    var tutorial = targetsTutorial
      ? '<p class="small muted">A target is a saved name you plan to attack. Put up to ' + num(T.MAX) +
        " names on the list, filter by their state (Okay, Traveling, Jail, Hospital, Federal), and press ATTACK to open the fight page. REMOVE takes a name off the list." +
        " The list lives on this save, so it is still here after a reload.</p>"
      : "";
    var body = '<div class="rf-theadlinks">' +
        '<button type="button" class="rf-frame-link" data-target-add>Add a target</button>' +
        '<button type="button" class="rf-frame-link" data-target-tutorial>Tutorial</button></div>' +
      '<p class="rf-tcopy">' + esc(TARGET_COPY) + "</p>" +
      '<p class="rf-tcount">You currently have ' + num(all.length) + "/" + num(T.MAX) + " targets on your list. " +
        num(T.addedMe(s)) + " people have added you to your target list.</p>" +
      tutorial + addForm +
      '<div class="rf-tcontrols">' +
        '<input type="search" class="input rf-tsearch" data-target-q placeholder="Search targets list" aria-label="Search targets list" value="' + esc(targetsQuery) + '">' +
        '<div class="rf-tfilters" role="radiogroup" aria-label="Target status">' + radios + "</div>" +
        '<button type="button" class="btn btn-sm" data-target-search>SEARCH</button>' +
      "</div>" +
      table(["Name", "Level", "Description", "Status"], tableRows);
    return frame({ id: "targets", title: "Targets List", sub: "People you plan to attack, and their state.",
      guide: "A target is a saved name. Status shows the state the street knows: Okay, Traveling, Jail, Hospital or Federal.",
      links: [{ route: "friends", label: "Friends" }, { route: "enemies", label: "Enemies" }] }, body);
  }

  function inviteScreen(s) {
    var I = RC.invites;
    I.seed(s);
    var rows = I.rows(s), ready = I.claimable(s);
    var body = '<div class="rf-invite"><span class="small muted">Your invite link</span>' +
      '<code class="rf-invite-link">' + esc(I.link(s)) + "</code></div>" +
      table(["Figure", "Value"], [
        ["Signed up with your link", num(I.joined(s))],
        ["Rewards ready to claim", num(ready.length)],
        ["Rewards paid", num(I.book(s).paid)],
        ["Points paid", num(I.book(s).paid * I.REWARD_POINTS)],
        ["Reward level", num(I.LEVEL)]
      ]) +
      '<h3 class="rf-shell-h">Players who signed up</h3>' +
      table(["Player", "Level", "Signed up", "Reward", ""], rows.map(function (r) {
        var label = r.paid ? "Paid" : r.level >= I.LEVEL ? num(I.REWARD_POINTS) + " points" : "Locked";
        return [esc(r.name), num(r.level), esc(RC.events.stamp(r.at)), label,
          r.paid || r.level < I.LEVEL ? "" : actButton("inviteClaim", "Claim", { name: r.name })];
      })) +
      '<h3 class="rf-shell-h">Claim a reward</h3><div class="rf-actions">' + wrap("invites")(s) + "</div>" +
      '<p class="small muted">The reward is ' + num(I.REWARD_POINTS) + " points once per player at level " +
      num(I.LEVEL) + ". The link and the reward are ours. " +
      "The sign-ups are the rivals on this save, because there are no human players yet.</p>";
    return frame({ id: "invites", title: "Invite Players", sub: "One link, its sign-ups and the reward.",
      guide: "Send the link and the page counts every player who signed up with it. When one of them reaches the reward level, the claim pays the points once.",
      links: [{ route: "friends", label: "Friends" }, { route: "forum", label: "Forums" }] }, body);
  }

  /* Issue #60: the twenty-four Torn city places. One screen reads one place
     row from RC.places: its published rules, its not-published notes, and its
     own shelf or service, with every button posting a registered verb. */
  var PLACE_IDS = ["pharmacy", "bigal", "dump", "recycling", "pawnshop", "loanshark", "docks",
    "bitsnbobs", "superstore", "printstore", "cyberforce", "jewelry", "nikeh", "sweetshop",
    "tcclothing", "postoffice", "estateagents", "cityhall", "committee",
    "visitor", "donator"];

  function pFormBtn(verb, label, args, fields) {
    return '<span data-form>' + (fields || "") +
      '<button type="button" class="btn btn-sm" data-action="' + esc(verb) + '"' +
      (args ? ' data-args="' + esc(JSON.stringify(args)) + '"' : "") + ">" + esc(label) + "</button></span>";
  }

  function placeScreen(s, id) {
    var P = tryCall(function () { return RC.places; }, null);
    var p = P && P.placeById(id);
    if (!p) return card(id, "The places module is not loaded.", "", "rift-shell-card-" + id);
    var body = "";
    body += (p.rules || []).map(function (r) {
      return '<p class="small rf-place-rule">' + esc(r) + "</p>";
    }).join("");
    if (p.note) body += '<p class="small muted">' + esc(p.note) + "</p>";
    if (p.eventNote) body += '<p class="small muted">' + esc(p.eventNote) + "</p>";
    var links = [{ route: "citymap", label: "City map" }];

    if (p.kind === "shop" || p.kind === "nikeh") {
      if (p.id === "nikeh") {
        var done = ((s.player && s.player.courses) || []).indexOf(P.CONFIG.NIKEH_COURSE) >= 0;
        body += '<p class="small"><strong>Sports Administration:</strong> ' +
          (done ? "completed — the counter is open." : "not completed — the counter is locked.") + "</p>";
      }
      if (p.id === "pawnshop") {
        body += '<p class="small muted">' +
          (P.CONFIG.PAWN_PACK_PRICE ? "Donator Pack price: " + money(P.CONFIG.PAWN_PACK_PRICE)
            : "The Pawn Shop does not buy Donator Packs at a published price yet.") + "</p>";
      }
      if (p.buy.length) {
        body += '<h3 class="rf-shell-h">For sale</h3>' + table(["Item", "Price", ""], p.buy.map(function (r) {
          return [esc(r.name), money(r.price), pFormBtn("placeBuy", "Buy", { place: p.id, item: r.id })];
        }));
      } else {
        body += '<p class="small muted">Nothing is sold here right now.</p>';
      }
      if (p.sell.length) {
        /* Issue #120: only items the player actually holds get a buy-back row,
           and the price and SELL figure both come from RC.shops.sellPrice. */
        var heldSell = p.sell.filter(function (r) { return r && r.id && RC.items.invCount(s, r.id) > 0; });
        body += '<h3 class="rf-shell-h">' + (p.id === "cyberforce" ? "Buys" : "Buy-back") + '</h3>';
        if (heldSell.length) {
          body += table(["Item", "Buy-back price", "Status", ""], heldSell.map(function (r) {
            var qty = RC.items.invCount(s, r.id);
            var price = RC.shops.sellPrice(r.id);
            return [esc(r.name), money(price), "you hold " + num(qty),
              pFormBtn("placeSell", "Sell · you hold " + num(qty), { place: p.id, item: r.id })];
          }));
        } else {
          body += '<p class="small muted">Nothing here to sell yet.</p>';
        }
      } else if (p.id !== "bigal" && p.id !== "bitsnbobs" && p.id !== "postoffice") {
        body += '<p class="small muted">This place does not buy anything.</p>';
      }
    } else if (p.kind === "dump") {
      var pool = tryCall(function () { return P.dumpPool(s); }, []) || [];
      body += '<p class="small">Energy: <strong>' + num(s.player.energy || 0) + "</strong> · Pool types: <strong>" +
        num(pool.length) + "</strong> · Level needed: " + P.CONFIG.DUMP_LEVEL + "</p>" +
        '<h3 class="rf-shell-h">Search</h3>' +
        pFormBtn("dumpSearch", "Search the dump (5 energy)", null) +
        '<h3 class="rf-shell-h">Trash an item</h3>' +
        '<p class="small muted">Trashed items leave your bag and join the Dump pool for anyone to find.</p>' +
        '<span data-form><select data-k="item">' +
        (bagRows(s).length ? bagRows(s).map(function (r) {
          return '<option value="' + esc(r.id) + '">' + esc(r.item.name) + " × " + num(r.qty) + "</option>";
        }).join("") : '<option value="">Nothing in your bag</option>') +
        '</select><input data-k="qty" data-n="1" type="number" min="1" value="1">' +
        '<button type="button" class="btn btn-sm" data-action="dumpTrash">Trash an item</button></span>';
    } else if (p.kind === "loan") {
      var l = tryCall(function () { return P.loanState(s); }, { principal: 0, fees: 0, weeks: 0, unpaidWeeks: 0, attacks: 0 });
      var limit = tryCall(function () { return P.creditLimit(s); }, 0);
      var ce = (s.places && s.places.crimeEarnings) || 0;
      body += '<h3 class="rf-shell-h">Your loan with Duke</h3>' + table(["Figure", "Value"], [
        ["Loan owed", money(l.principal)],
        ["Fees owed", money(l.fees)],
        ["Credit limit (20% of crime earnings)", money(limit)],
        ["Crime earnings counted", money(ce)],
        ["Weekly interest", (P.CONFIG.LOAN_WEEK_RATE * 100).toFixed(1) + "%"],
        ["Weeks running", num(l.weeks)],
        ["Weeks of fees unpaid", num(l.unpaidWeeks) + " / " + P.CONFIG.LOAN_ATTACK_WEEKS],
        ["Duke's attacks", num(l.attacks)],
        ["Cash in wallet", money(s.player.cash)]
      ]) +
        '<h3 class="rf-shell-h">Borrow</h3>' +
        '<span data-form><input data-k="amount" data-n="1" type="number" min="1" placeholder="Amount">' +
        '<button type="button" class="btn btn-sm" data-action="loanBorrow">Borrow from Duke</button></span>' +
        '<h3 class="rf-shell-h">Repay</h3>' +
        '<span data-form><input data-k="amount" data-n="1" type="number" min="1" placeholder="Amount (empty = all)">' +
        '<button type="button" class="btn btn-sm" data-action="loanRepay">Repay Duke</button></span>';
    } else if (p.kind === "docks") {
      var r = tryCall(function () { return RC.racing.stateOf(s); }, { cars: [], enlisted: null });
      var owned = r.cars || [];
      body += '<h3 class="rf-shell-h">Cars sold at the Docks</h3>' +
        table(["Car", "Buy price", "Sell price", ""], p.carBuy.map(function (c) {
          var sel = null, k;
          for (k = 0; k < p.carSell.length; k++) if (p.carSell[k].id === c.id) sel = p.carSell[k];
          return [esc(c.name), money(c.price), sel ? money(sel.price) : "—",
            pFormBtn("dockBuy", "Buy", { car: c.id })];
        })) +
        '<h3 class="rf-shell-h">Your cars</h3>' +
        '<p class="small muted">Cars owned: ' + num(owned.length) + (r.enlisted ? " · Enlisted: " + esc((function () {
          for (var j = 0; j < owned.length; j++) if (owned[j].key === r.enlisted) return owned[j].name;
          return "—";
        })()) : "") + "</p>" +
        table(["Car", "Docks pays", ""], owned.map(function (car) {
          var row = null, j;
          for (j = 0; j < p.carSell.length; j++) if (p.carSell[j].id === car.carId) row = p.carSell[j];
          return [esc(car.name), row ? money(row.price) : "—", pFormBtn("dockSell", "Sell", { key: car.key })];
        })) +
        (owned.length ? "" : '<p class="small muted">You own no cars.</p>' +
          '<span data-form><button type="button" class="btn btn-sm" data-action="dockSell" data-args="' +
          esc(JSON.stringify({ key: "" })) + '">Sell a car</button></span>') +
        '<h3 class="rf-shell-h">Cars purchased by the Docks</h3>' +
        table(["Car", "Sell price to the Docks"], p.carSell.map(function (c) {
          return [esc(c.name), money(c.price)];
        }));
    } else if (p.kind === "estate") {
      var props = tryCall(function () { return RC.property.PROPERTIES; }, []) || [];
      body += '<h3 class="rf-shell-h">Property register</h3>' +
        '<p class="small muted">Bought at the estate agency for the cost, sold back for the value; unpaid upkeep is taken off the sale.</p>' +
        table(["Property", "Cost", "Happy", "Upkeep a day", "Sale value"], props.slice(0, 14).map(function (x) {
          return [esc(x.name), money(x.cost), num(x.happy), money(x.upkeep), money(x.value)];
        })) +
        '<h3 class="rf-shell-h">Estate actions</h3><div class="rf-actions">' + wrap("property")(s) + "</div>";
      links.push({ route: "properties", label: "Open Properties" });
    } else {
      if (p.groups && p.groups.length) {
        body += '<h3 class="rf-shell-h">Sections</h3>' + table(["Section", "Members"], p.groups.map(function (g) {
          return [esc(g[0]), esc(g[1])];
        }));
      }
      var label = p.id === "donator" ? "Try to buy a Donator Pack" :
        p.id === "staff" ? "Ask a Helper" :
        p.id === "committee" ? "Apply to the committee" :
        p.id === "community" ? "Check the notice board" :
        p.id === "visitor" ? "Read the visitor guide" : "Mark as read";
      body += '<div class="rf-actions">' + pFormBtn("placeNote", label, { place: p.id }) + "</div>";
    }
    if (p.wiki) {
      links.push({ route: "citymap", label: "City map" });
    }
    return frame({ id: p.id, title: p.name, sub: p.zone + " · Rift City place", guide: p.summary,
      links: links }, body);
  }

  /* Issue #107: the Community Center page. Six tabs, six lists and a hidden
     empty row last in every list; Competitions come from the calendar and the
     other five read s.community, empty until a real row arrives. */
  function ccProfileName(name) {
    return '<button type="button" class="rf-cc-name" data-profile="' + esc(name || "") + '">' + esc(name || "") + "</button>";
  }
  function ccBanner() {
    var rects = "", x = 0, heights = [92, 68, 104, 54, 82, 118, 72, 96, 58, 110, 76, 100, 64, 88, 50, 114, 70, 98, 60, 86, 74, 106, 56, 90];
    for (var i = 0; i < heights.length; i++) {
      var w = 50, h = heights[i];
      rects += '<rect x="' + x + '" y="' + (150 - h) + '" width="' + w + '" height="' + h + '"/>';
      x += w;
    }
    var tear = "0,24 36,17 72,28 108,15 146,26 184,19 222,31 260,16 298,27 336,20 374,32 412,18 450,29 488,14 526,25 564,19 602,30 640,17 678,28 716,15 754,26 792,20 830,32 868,18 906,29 944,16 982,27 1020,21 1058,33 1096,19 1134,28 1172,16 1200,24";
    return '<div class="rf-cc-banner"><svg class="rf-cc-skyline" viewBox="0 0 1200 150" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<g fill="var(--ink-dim)" opacity=".45">' + rects + '</g>' +
      '<polyline points="' + tear + '" fill="none" stroke="var(--ink-dim)" stroke-opacity=".45" stroke-width="2"/></svg>' +
      '<span class="rf-cc-word">COMMUNITY</span></div>';
  }
  function ccRowList(list, rows) {
    var body = rows.join("");
    return '<ul class="rf-cc-list" data-cc-list="' + esc(list.key) + '">' + body +
      '<li class="rf-cc-empty"' + (rows.length ? " hidden" : "") + '>' + esc(RC.community.EMPTY) + "</li></ul>";
  }
  function ccPanelHtml(list, rows, rowHtml, isPaper) {
    var on = list.key === communityTab;
    return '<section class="rf-cc-panel' + (isPaper ? " rf-cc-paper" : "") + '" id="' + esc(list.key) +
      '" data-cc-panel="' + esc(list.key) + '" role="tabpanel" aria-labelledby="cc-tab-' + esc(list.key) + '"' +
      (on ? "" : " hidden") + '>' +
      (isPaper ? '<span class="rf-cc-watermark" aria-hidden="true">' + communityGlyph(list.glyph, 180, "rf-cc-wm-svg") + "</span>" : "") +
      ccRowList(list, rowHtml) + "</section>";
  }
  function communityScreen(s) {
    var C = RC.community;
    C.seed(s);
    var at = now();
    var LISTS = C.LISTS;
    var comps = C.competitions(s, at);
    var compRows = comps.map(function (c) {
      return '<li class="rf-cc-row"><button type="button" class="rf-cc-comp" data-rift-route="contests">' +
        communityGlyph("trophy", 18, "rf-cc-rowglyph") + '<span class="rf-cc-compname">' + esc(c.name) + "</span>" +
        communityGlyph("chevron", 12, "rf-cc-chev") + "</button></li>";
    });
    function siteRows(list, rows) {
      return rows.map(function (r) {
        if (!r) return "";
        var name = String(r.name || "");
        var link = r.url
          ? '<a class="rf-cc-link" href="' + esc(r.url) + '" rel="noopener noreferrer">' + esc(name) + "</a>"
          : '<span class="rf-cc-link">' + esc(name) + "</span>";
        var desc = String(r.desc || r.description || "");
        return '<li class="rf-cc-row rf-cc-siterow"><span class="rf-cc-rowico">' +
          communityGlyph(r.glyph || list.rowGlyph, 18, "rf-cc-rowglyph") + '</span><span class="rf-cc-rowmain">' +
          link + (desc ? " - " + esc(desc) : "") + "</span></li>";
      });
    }
    var knotRows = C.knots(s).map(function (r) {
      if (!r) return "";
      var names = Array.isArray(r.names) ? r.names : [r.a || r.first || r.one, r.b || r.second || r.two];
      return '<li class="rf-cc-row rf-cc-knot"><div class="rf-cc-line"><span class="rf-cc-names">' +
        ccProfileName(names[0]) + " &amp; " + ccProfileName(names[1]) + '</span><span class="rf-cc-year">' +
        esc(String(r.year == null ? "" : r.year)) + '</span></div>' +
        (r.message || r.text ? '<p class="rf-cc-sub">' + esc(r.message || r.text) + "</p>" : "") + "</li>";
    });
    var spawnRows = C.spawn(s).map(function (r) {
      if (!r) return "";
      var parents = Array.isArray(r.parents) ? r.parents : [r.a || r.parentA || r.first, r.b || r.parentB || r.second];
      return '<li class="rf-cc-row rf-cc-spawn"><div class="rf-cc-line"><span class="rf-cc-names">' +
        ccProfileName(parents[0]) + " + " + ccProfileName(parents[1]) + " = " + ccProfileName(r.child || r.name) +
        '</span><span class="rf-cc-year">' + esc(String(r.year == null ? "" : r.year)) + '</span></div>' +
        (r.born ? '<p class="rf-cc-sub">Born ' + esc(r.born) + "</p>" : "") + "</li>";
    });
    var fallenRows = C.fallen(s).map(function (r) {
      if (!r) return "";
      var range = (r.born || r.birth || "") + "\u2013" + (r.died || r.death || "");
      return '<li class="rf-cc-row rf-cc-fallen"><div class="rf-cc-line">' + ccProfileName(r.name) +
        '<span class="rf-cc-years">' + esc(range) + '</span></div>' +
        (r.tribute || r.text ? '<p class="rf-cc-sub">' + esc(r.tribute || r.text) + "</p>" : "") + "</li>";
    });
    var rowSets = {
      competitions: [compRows, false],
      sites: [siteRows(LISTS[1], C.sites(s)), false],
      extras: [siteRows(LISTS[2], C.extras(s)), false],
      knots: [knotRows, true],
      spawn: [spawnRows, true],
      fallen: [fallenRows, true]
    };
    var tabs = '<div class="rf-cc-tabs" role="tablist" aria-label="Community">' + LISTS.map(function (l) {
      var on = l.key === communityTab;
      return '<a class="rf-cc-tab' + (on ? " is-on" : "") + '" id="cc-tab-' + esc(l.key) + '" href="#' + esc(l.key) +
        '" data-cc-tab="' + esc(l.key) + '" role="tab" aria-controls="' + esc(l.key) + '" aria-selected="' +
        (on ? "true" : "false") + '">' + communityGlyph(l.glyph, 22, "rf-cc-tabico") +
        '<span class="rf-cc-tablabel">' + esc(l.label) + "</span></a>";
    }).join("") + "</div>";
    var panels = LISTS.map(function (l) { return ccPanelHtml(l, rowSets[l.key][0], rowSets[l.key][0], rowSets[l.key][1]); }).join("");
    var manager = '<div class="rf-cc-manager"><p>For an addition or a change on this page, ask the city\'s staff. ' +
      '<button type="button" class="rf-cc-stafflink" data-rift-route="staff">Staff</button></p></div>';
    var awardsCount = tryCall(function () {
      var p = RC.profile.profileOf(s, s.player && s.player.name);
      return p ? p.awards.length : null;
    }, null);
    var body = ccBanner() + manager + tabs + panels;
    return frame({ id: "community", title: "Rift City Community",
      guide: "Six lists about this city and its players, each on its own tab, and the tab's anchor in the address bar.",
      links: [{ route: "awards", label: "Awards", glyph: "medal", count: awardsCount }, { route: "citymap", label: "City", glyph: "pin" }] }, body);
  }

  /* Issue #122: the Chronicle Archives. The wall is a cabinet of five working
     drawers and five blank fronts; each drawer opens its article in place and
     its first opening stamps s.chronicleReadAt and grants historian. */
  function chronicleWall() {
    return '<svg class="rf-cr-carcass" viewBox="0 0 320 96" preserveAspectRatio="none" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M2 4H318M2 8H318M2 16H318M4 16V94M316 16V94"/>' +
      '<path d="M4 44H316M4 58H316M4 72H316M2 82H318V94H2Z"/>' +
      '</svg>';
  }
  function crPlateSvg(body, cls) {
    return '<svg class="' + esc(cls || "rf-cr-plate") + '" viewBox="0 0 300 200" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  function chroniclePlate(key, cls) {
    var b = "";
    if (key === "seam") {
      b = '<path d="M6 6H118L142 170H6Z"/><path d="M294 6H182L158 170H294Z"/>' +
        '<path d="M142 170H158"/><path d="M132 178Q142 172 152 178T172 178"/>' +
        '<path d="M184 6L160 34V84"/><path d="M134 86H162"/><path d="M136 86L140 116H158L162 86"/><path d="M136 86Q148 74 160 86"/>' +
        '<path d="M20 46L62 56M20 86L72 98M20 126L78 136"/><path d="M280 46L238 56M280 86L228 98M280 126L222 136"/>';
    } else if (key === "tin") {
      b = '<path d="M6 188H294"/><path d="M72 110H168L160 176H80Z"/><path d="M72 110L86 78H174L168 110"/>' +
        '<path d="M96 110V48H128L142 62V110"/><path d="M128 48V62H142"/><path d="M104 74H118M104 86H120M104 98H116"/>' +
        '<rect x="115" y="130" width="10" height="12" rx="1" fill="currentColor" stroke="none"/>' +
        '<path d="M192 136L260 128L268 160L200 168Z"/><path d="M216 133L222 166"/>' +
        '<path d="M40 180L78 168L98 182L60 190Z"/>';
    } else if (key === "wards") {
      b = '<path d="M150 82L142 98L158 112L148 128"/>' +
        '<rect x="143" y="27" width="14" height="14"/>' +
        '<path d="M196 42L206 60L186 60Z"/>' +
        '<circle cx="218" cy="100" r="7"/>' +
        '<path d="M188 140L206 154"/>' +
        '<path d="M142 158L158 174M158 158L142 174"/>' +
        '<path d="M104 142L94 150L104 158"/>' +
        '<circle cx="76" cy="100" r="3" fill="currentColor" stroke="none"/><circle cx="92" cy="100" r="3" fill="currentColor" stroke="none"/>' +
        '<path d="M94 48L112 48L104 62Z"/>';
    } else if (key === "corner") {
      b = '<path d="M36 20H264M36 180H264M28 28V172M272 28V172"/>' +
        '<rect x="58" y="36" width="180" height="132"/>' +
        '<path d="M74 90L90 66L106 90V114H74Z"/><path d="M120 82L136 58L152 82V106H120Z"/><path d="M164 96L178 78L192 96V120H164Z"/>' +
        '<path d="M210 126V38"/><rect x="210" y="42" width="24" height="14" fill="currentColor" stroke="none"/>';
    } else if (key === "wall") {
      b = '<rect x="44" y="18" width="212" height="164" rx="2"/>' +
        '<path d="M62 28Q56 62 64 98T60 172"/>' +
        '<rect x="78" y="40" width="128" height="26" fill="currentColor" stroke="none"/>' +
        '<path d="M78 76H240"/>' +
        '<rect x="78" y="90" width="104" height="15"/><rect x="78" y="114" width="94" height="15"/>' +
        '<rect x="78" y="138" width="84" height="15"/><rect x="78" y="160" width="74" height="15"/>';
    } else if (key === "ladders") {
      var heights = [100, 84, 108, 62, 92, 72], xs = [36, 70, 104, 138, 182, 216], i, j;
      b = '<rect x="24" y="18" width="252" height="164"/>';
      for (i = 0; i < xs.length; i++) {
        var x = xs[i], top = 174 - heights[i];
        b += '<path d="M' + x + " " + top + "V174M" + (x + 18) + " " + top + 'V174"/>';
        for (j = top + 10; j < 172; j += 13) b += '<path d="M' + x + " " + j + "H" + (x + 18) + '"/>';
      }
      b += '<rect x="126" y="24" width="48" height="32"/><circle cx="150" cy="31" r="2.2" fill="currentColor" stroke="none"/>' +
        '<path d="M134 41H166M134 48H158"/>' +
        '<path d="M160 158H178M162 158V174M176 158V174M165 166H175"/>';
    } else if (key === "clock") {
      b = '<circle cx="132" cy="100" r="78"/><circle cx="132" cy="100" r="64"/>';
      for (var t = 0; t < 12; t++) {
        var ang = Math.PI * 2 * t / 12, sx = Math.sin(ang), cz = Math.cos(ang);
        b += '<path d="M' + (132 + sx * 52).toFixed(1) + " " + (100 - cz * 52).toFixed(1) + "L" +
          (132 + sx * 60).toFixed(1) + " " + (100 - cz * 60).toFixed(1) + '"/>';
      }
      b += '<path d="M132 100V46"/><circle cx="132" cy="100" r="3.5" fill="currentColor" stroke="none"/>' +
        '<circle cx="234" cy="62" r="21"/><path d="M234 62V48"/><circle cx="234" cy="62" r="2" fill="currentColor" stroke="none"/>' +
        '<circle cx="132" cy="165" r="3.5" fill="currentColor" stroke="none"/><path d="M130 168L127 176H137L134 168"/>';
    } else if (key === "stall") {
      b = '<path d="M40 44H260L250 72H50Z"/>' +
        '<path d="M75 44V72M100 44V72M125 44V72M150 44V72M175 44V72M200 44V72M225 44V72"/>' +
        '<path d="M50 72Q62.5 84 75 72Q87.5 84 100 72Q112.5 84 125 72Q137.5 84 150 72Q162.5 84 175 72Q187.5 84 200 72Q212.5 84 225 72Q237.5 84 250 72"/>' +
        '<path d="M232 72V84"/><rect x="204" y="84" width="54" height="34"/><path d="M212 94H250M212 103H242"/>' +
        '<path d="M24 6V28"/><path d="M16 42L20 28H28L32 42Z"/><circle cx="24" cy="47" r="4" fill="currentColor" stroke="none"/>' +
        '<path d="M36 122H264V132H36Z"/><path d="M48 132V178M252 132V178"/>' +
        '<rect x="72" y="146" width="44" height="30"/><path d="M72 146L116 176M116 146L72 176"/>' +
        '<rect x="130" y="146" width="44" height="30"/><path d="M130 146L174 176M174 146L130 176"/>';
    } else if (key === "ticker") {
      b = '<rect x="28" y="28" width="244" height="144"/><path d="M44 48H256"/>' +
        '<path d="M44 156H76V138H112V120H148V102H184V82H216V66H244L262 164"/>' +
        '<circle cx="262" cy="164" r="4.5" fill="currentColor" stroke="none"/>';
    } else if (key === "ladder") {
      b = '<path d="M84 28V182M216 28V182"/>';
      for (var r = 0; r < 14; r++) b += '<path d="M84 ' + (44 + r * 9.5) + 'H216"/>';
      b += '<ellipse cx="150" cy="38" rx="36" ry="6" fill="currentColor" stroke="none"/>' +
        '<path d="M150 34V14M150 14L141 9M150 14L159 9M132 34V18M132 18L125 14M132 18L139 14M168 34V18M168 18L161 14M168 18L175 14"/>' +
        '<path d="M34 154H72V180H34Z"/><path d="M28 154L53 134L78 154"/><path d="M48 180V164H60V180"/>';
    } else if (key === "bill") {
      b = '<rect x="92" y="16" width="116" height="160"/><rect x="102" y="26" width="96" height="150"/>' +
        '<path d="M84 178H216V188H84Z"/>' +
        '<rect x="118" y="42" width="64" height="62"/><circle cx="150" cy="49" r="2.5" fill="currentColor" stroke="none"/>' +
        '<path d="M128 62H172M128 74H172M128 86H160"/>' +
        '<circle cx="176" cy="134" r="11"/>' +
        '<circle cx="173" cy="132" r="4.5" fill="currentColor" stroke="none"/><rect x="176" y="130" width="20" height="4" fill="currentColor" stroke="none"/><rect x="190" y="134" width="4" height="6" fill="currentColor" stroke="none"/>';
    } else {
      return "";
    }
    return crPlateSvg(b, cls);
  }
  function chronicleScreen(s) {
    var C = tryCall(function () { return RC.chronicle; }, null);
    if (!C) return card("chronicle", "The chronicle module is not loaded.", "", "rift-shell-card-chronicle");
    C.guard(s);
    var links = [{ route: "newspaper", label: "Newspaper" }, { route: "citymap", label: "City" }];
    var art = chronicleOpen ? C.article(chronicleOpen) : null;
    if (art) {
      var blocks = art.blocks.map(function (blk) {
        if (blk.t === "h") return '<h3 class="rf-cr-h">' + esc(blk.text) + "</h3>";
        if (blk.t === "plate") {
          var svg = chroniclePlate(blk.key, "rf-cr-plateart");
          if (!svg) return "";
          return '<figure class="rf-cr-platefig" data-plate="' + esc(blk.key) + '">' + svg +
            '<figcaption class="rf-cr-cap">' + esc(C.PLATES[blk.key] || "") + "</figcaption></figure>";
        }
        return '<p class="rf-cr-p">' + esc(blk.text) + "</p>";
      }).join("");
      var body = '<button type="button" class="rf-cr-back" data-chronicle-back="1">Back to Chronicle Archives</button>' +
        '<article class="rf-cr-article"><h2 class="rf-cr-articletitle">' + esc(art.title) + "</h2>" + blocks + "</article>";
      return frame({ id: "chronicle", title: "Chronicle Archives",
        guide: "Five chronicles on the wall, and the drawers you have already opened.",
        links: links }, body);
    }
    var drawers = C.DRAWERS.map(function (d) {
      var read = C.isRead(s, d.id);
      var word = read ? "read" : "unread";
      return '<li><button type="button" class="rf-cr-drawer' + (read ? " is-read" : "") +
        '" data-chronicle-open="' + esc(d.id) + '" aria-label="' + esc(d.label + " chronicle, " + word) + '">' +
        '<span class="rf-cr-slip' + (d.star ? " is-star" : "") + '" aria-hidden="true">' +
        (read ? "" : '<span class="rf-cr-dot"></span>') + (d.star ? '<span class="rf-cr-star"></span>' : "") + "</span>" +
        '<span class="rf-cr-plate"><span class="rf-cr-label">' + esc(d.label) + "</span></span>" +
        '<span class="rf-cr-state">' + (read ? "Read" : "Unread") + "</span>" +
        '<span class="rf-cr-pull" aria-hidden="true"></span></button></li>';
    }).join("");
    var blanks = "";
    for (var i = 0; i < 5; i++) {
      blanks += '<span class="rf-cr-blank"><span class="rf-cr-slip"></span><span class="rf-cr-plate"></span><span class="rf-cr-pull"></span></span>';
    }
    var wall = '<div class="rf-cr-wall">' + chronicleWall() +
      '<ul class="rf-cr-drawers">' + drawers + "</ul>" +
      '<div class="rf-cr-blanks" aria-hidden="true">' + blanks + "</div></div>";
    return frame({ id: "chronicle", title: "Chronicle Archives",
      guide: "Five chronicles on the wall, and the drawers you have already opened.",
      links: links }, wall);
  }

  /* Issue #118: the City Hall page. Fourteen panels read the day's snapshot
     written by RC.cityHall.ensure; the graph is live from the city's log and
     redraws from the period and chart type selects. */
  function cityHallPanelHtml(panel, figures) {
    var rows = panel.rows.map(function (r) {
      var val = figures ? figures[r.key] : 0;
      var text = typeof val === "string" ? val : (r.money ? money(val) : num(val));
      return '<div class="rf-ch-row" data-ch-fig="' + esc(r.key) + '"><span class="rf-ch-val">' + esc(text) +
        '</span><span class="rf-ch-lbl">' + esc(r.label) + "</span></div>";
    }).join("");
    return '<section class="rf-ch-panel" data-ch-panel="' + esc(panel.id) + '">' +
      '<h3 class="rf-ch-panelhead">' + esc(panel.name) + '</h3>' +
      '<p class="rf-ch-caption">' + esc(panel.caption) + '</p>' + rows + "</section>";
  }

  function cityHallScreen(s) {
    var C = RC.cityHall;
    var snap = C.ensure(s);
    var stamp = tryCall(function () { return RC.events.stamp(snap.at); }, "");
    var chart = null, period = null, i;
    for (i = 0; i < C.CHARTS.length; i++) if (C.CHARTS[i].id === cityHallChartType) chart = C.CHARTS[i];
    if (!chart) chart = C.CHARTS[0];
    for (i = 0; i < C.PERIODS.length; i++) if (C.PERIODS[i].id === cityHallPeriod) period = C.PERIODS[i];
    if (!period) period = C.PERIODS[3];
    cityHallChartType = chart.id;
    cityHallPeriod = period.id;
    var periodOpts = C.PERIODS.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === period.id ? " selected" : "") + ">" + esc(p.label) + "</option>";
    }).join("");
    var chartOpts = C.CHARTS.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (c.id === chart.id ? " selected" : "") + ">" + esc(c.label) + "</option>";
    }).join("");
    var ser = C.series(s, chart.id, period.id);
    var note = ser.total === 0 ? "The city has not written a line of this kind in this window." : "";
    var graphs = '<section class="rf-ch-graphs">' +
      '<h3 class="rf-ch-panelhead">Historical graphs</h3>' +
      '<p class="rf-ch-caption">One point per day, counted from the lines the city has written. The chart moves as the log moves, so it is not part of the daily count above.</p>' +
      '<p class="rf-ch-pick">Pick a period and a kind of line. Both redraw the chart.</p>' +
      '<div class="rf-ch-fields">' +
      '<label class="rf-ch-field"><span>Period</span><select data-ch-period>' + periodOpts + "</select></label>" +
      '<label class="rf-ch-field"><span>Chart type</span><select data-ch-chart>' + chartOpts + "</select></label>" +
      "</div>" +
      '<div class="rf-ch-art">' + cityHallChart(ser) + "</div>" +
      '<div class="rf-ch-legend"><span class="rf-ch-swatch" aria-hidden="true"></span><span class="rf-ch-legend-text">' +
      esc(ser.label) + " · " + num(ser.total) + " in this window</span></div>" +
      (note ? '<p class="rf-ch-note">' + esc(note) + "</p>" : "") +
      "</section>";
    var panels = C.PANELS.map(function (p) { return cityHallPanelHtml(p, snap.figures); }).join("");
    var body = '<p class="rf-ch-snap">These figures are not live. The city counts itself once a day and prints that count until the next one: taken ' +
      esc(stamp) + '.</p>' + graphs + '<div class="rf-ch-panels">' + panels + "</div>";
    return frame({ id: "cityhall", title: "City Hall",
      guide: "The city's own count of itself, written down once a day, with the graph the log can draw.",
      links: [{ route: "events", label: "Log", icon: "log" }, { route: "citymap", label: "City", icon: "city" }] }, body);
  }

  /* Issue #93: the Staff page. The roster is drawn from RC.staff in role
     order; the pencil opens the review form under the table. */
  var staffTab = "staff";
  var staffReviewFor = null;

  function staffPencil() {
    return '<svg class="rf-staff-pencil" width="14" height="14" viewBox="0 0 16 16" fill="none" ' +
      'stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false">' +
      '<path d="M11.3 2.1l2.6 2.6-7.9 7.9-3.4.8.8-3.4z"/><path d="M9.9 3.5l2.6 2.6"/></svg>';
  }
  function staffAge(delta) {
    if (typeof delta !== "number" || !isFinite(delta) || delta < 0) return "0 secs";
    var secs = Math.floor(delta / 1000);
    if (secs < 60) return secs + " secs";
    var minsN = Math.floor(secs / 60);
    if (minsN < 60) return minsN + " mins";
    var hrs = Math.floor(minsN / 60);
    if (hrs < 24) return hrs + " hrs";
    var days = Math.floor(hrs / 24);
    return days + (days === 1 ? " day" : " days");
  }
  function staffRoleClass(role) {
    return "rf-staff-row rf-staff-role-" + String(role || "").toLowerCase();
  }
  function staffScreen(s) {
    var S = RC.staff;
    S.seed(s);
    var at = now();
    var tabs = '<div class="rf-city-tabs rf-staff-tabs" role="tablist" aria-label="Staff">' +
      [["staff", "Rift City Staff"], ["careers", "Careers at Rift City"]].map(function (t) {
        var on = (staffTab === "careers" ? "careers" : "staff") === t[0];
        return '<button type="button" role="tab" aria-selected="' + (on ? "true" : "false") +
          '" class="rf-city-tab rf-staff-tab' + (on ? " is-on" : "") + '" data-staff-tab="' + t[0] + '">' +
          esc(t[1]) + "</button>";
      }).join("") + "</div>";
    var body = tabs;
    if (staffTab === "careers") {
      body += '<div class="rf-staff-careers">' +
        '<p class="rf-staff-copy">The people who run Rift City give their time to the city, not to a job. Each role asks for a clear head, a fair hand and the patience to hear both sides.</p>' +
        table(["Role", "What the role does", "What it asks for"], S.ROLES.map(function (r) {
          return [esc(r.role), esc(r.does), esc(r.asks)];
        }), function (row, i) { return staffRoleClass(S.ROLES[i].role); }) +
        '<p class="rf-staff-copy">If a role suits you, raise your hand in the Forum: <button type="button" class="rf-staff-link" data-rift-route="forum">open the Forum</button>.</p></div>';
      return frame({ id: "staff", title: "Rift City Staff",
        guide: "The people who run Rift City, what each of them does, and when they were last here.",
        links: [{ route: "citymap", label: "City map" }] }, body);
    }
    var roster = S.roster();
    var info = '<div class="rf-staff-bar"><p>Below is the staff of Rift City. There are ' + roster.length + ' staff members working in Rift City.</p>' +
      "<p>If you have an issue and you're not sure who to contact, <button type=\"button\" class=\"rf-staff-link\" data-rift-route=\"forum\">open the Forum</button>.</p></div>";
    var rows = roster.map(function (m) {
      var rec = s.staff.members[m.id] || {};
      var login = staffAge(at - rec.lastLoginAt);
      var rev = S.review(s, m.id);
      var tag = rev ? '<span class="rf-staff-review-tag">' + esc(rev.outcome + " · " + staffAge(at - rev.at)) + "</span>" : "";
      return [
        '<span class="rf-staff-name">' + playerBanner(m.name) + '<span class="rf-staff-nm">' + esc(m.name) + "</span></span>",
        esc(m.role), esc(m.duty), esc(login),
        tag + '<button type="button" class="btn btn-sm rf-staff-pencilbtn" data-staff-review="' + esc(m.id) +
          '" aria-label="Review ' + esc(m.name) + '">' + staffPencil() + "</button>"
      ];
    });
    var list = table(["Name", "Role", "Specific Duties", "Last Login", "Review"], rows,
      function (row, i) { return staffRoleClass(roster[i].role); });
    var form = "";
    var picked = staffReviewFor && S.memberById(staffReviewFor);
    if (picked) {
      var current = S.review(s, picked.id) || {};
      var options = S.OUTCOMES.map(function (o) {
        return '<option value="' + esc(o) + '"' + (current.outcome === o ? " selected" : "") + ">" + esc(o) + "</option>";
      }).join("");
      form = '<div class="rf-staff-reviewform">' +
        '<h3 class="rf-shell-h rf-staff-reviewtitle">' + esc(picked.name) + "</h3>" +
        '<div class="rf-staff-reviewbox" data-form>' +
        '<label class="rf-staff-field"><span>Outcome</span><select data-k="outcome">' + options + "</select></label>" +
        '<label class="rf-staff-field rf-staff-notefield"><span>Note</span><textarea data-k="note" maxlength="240" rows="3">' + esc(current.note || "") + "</textarea></label>" +
        '<span class="rf-staff-formacts"><button type="button" class="btn btn-sm" data-action="staffReview" data-args=\'' +
        esc(JSON.stringify({ id: picked.id })) + '\'>Save review</button>' +
        '<button type="button" class="btn btn-sm" data-staff-cancel="1">Cancel</button></span></div></div>';
    }
    body += info + list + form;
    return frame({ id: "staff", title: "Rift City Staff",
      guide: "The people who run Rift City, what each of them does, and when they were last here.",
      links: [{ route: "citymap", label: "City map" }] }, body);
  }

  /* Issue #114: the Home page. One photo band, the three shortcuts, then
     Vitals, Battle stats, Criminal record and Latest events, one cash card,
     one six-row figure block and the XP bar. Every figure comes from
     RC.profile.homeOf and the save; the bundled Lc() is never drawn. */
  function homeMoneyShort(n) {
    var v = Math.round(Number(n) || 0), d = Math.abs(v);
    if (d >= 1e9) return "$" + (v / 1e9).toFixed(2) + "b";
    if (d >= 1e6) return "$" + (v / 1e6).toFixed(2) + "m";
    return money(v);
  }
  function homeMeter(label, value, max, tone) {
    var v = Number(value) || 0, m = Number(max) || 0;
    var pct = m > 0 ? Math.max(0, Math.min(100, v / m * 100)) : 0;
    return '<div class="meter"><div class="meter-top"><span class="meter-label">' + esc(label) + "</span>" +
      '<span class="meter-value">' + num(Math.floor(v)) + '<span class="meter-max">/' + num(Math.floor(m)) + "</span></span></div>" +
      '<div class="meter-track"><div class="meter-fill tone-' + esc(tone) + '" style="width:' + pct + '%"></div></div></div>';
  }
  function homeKv(label, value) {
    return '<div class="kv"><span>' + esc(label) + "</span> <strong>" + esc(value) + "</strong></div>";
  }
  function homeScreen(s) {
    var h = tryCall(function () { return RC.profile.homeOf(s); }, null);
    if (!h) {
      return '<section class="rf-frame rf-home" data-rf-home="1"><div class="rf-frame-body rf-home-body">' +
        '<p class="muted small">Name a character first.</p></div></section>';
    }
    var quick = [
      ["grantLevel", "Level +1"], ["grantCash", "+$100m"], ["grantBust", "+1 Bust"],
      ["grantRevive", "+1 Revive"], ["grantMerc", "+100 Merc"], ["finishCourse", "End course"]
    ].map(function (b) {
      return '<button type="button" class="btn btn-ghost btn-sm" data-action="' + b[0] + '">' + esc(b[1]) + "</button>";
    }).join("");
    /* The paper theme labels the first chip LEVEL and the second STATUS. */
    var chips = '<span class="tag">Level ' + num(h.level) + "</span>" +
      '<span class="tag ' + (h.statusKey ? "tag-bad" : "tag-good") + '">' + esc(h.statusText) + "</span>" +
      '<span class="tag">' + esc(h.job) + "</span>" +
      '<span class="tag">' + esc(h.district) + "</span>" +
      (h.hasFaction ? '<span class="tag tag-gold">Faction</span>' : "");
    var hero = '<section class="hero rf-home-hero" aria-label="Home">' +
      '<div class="rf-plate"><img src="/assets/precinct/mugshot.jpg" alt="Mugshot on file"><span>EAST TERMINAL</span></div>' +
      '<div class="hero-main">' +
        '<span class="rf-kicker">SUBJECT OF RECORD</span>' +
        '<span class="eyebrow">East Terminal · Rift City</span>' +
        '<div class="hero-name-row"><h1 class="hero-name">' + esc(h.name) + "</h1>" +
        '<div class="hero-quick">' + quick + "</div></div>" +
        '<div class="chips">' + chips + "</div>" +
        '<div class="hero-actions">' +
          '<button type="button" class="btn btn-primary btn-md" data-open-page="Crimes">COMMIT A CRIME</button>' +
          '<button type="button" class="btn btn-dark btn-md" data-open-page="Gym">TRAIN AT THE GYM</button>' +
          '<button type="button" class="btn btn-ghost btn-md" data-open-page="Fight Club">FIND A TARGET</button>' +
        "</div>" +
      "</div>" +
      '<div class="rf-stamp">ACTIVE</div>' +
    "</section>";
    var vitals = '<section class="panel rf-home-panel"><header class="panel-head"><div><h2 class="panel-title">Vitals</h2>' +
      '<p class="panel-sub">Energy and nerve refill on their own. Happiness decays.</p></div></header>' +
      '<div class="panel-body"><div class="meters">' +
      homeMeter("Energy", h.energy, h.maxEnergy, "energy") +
      homeMeter("Nerve", h.nerve, h.maxNerve, "nerve") +
      homeMeter("Happiness", h.happiness, h.maxHappiness, "happy") +
      homeMeter("Life", h.life, h.maxLife, "life") +
      '</div><p class="note">Gym gains scale with happiness. Every session also burns happiness, so keep mood up with drugs and a better property.</p></div></section>';
    var battleRows = h.battle.map(function (b) {
      return '<div class="stat-cell"><span class="stat-name">' + esc(b.name) + "</span>" +
        '<strong class="stat-value">' + num(b.value) + "</strong>" +
        '<span class="stat-note">' + esc(b.note) + "</span></div>";
    }).join("");
    var battlePanel = '<section class="panel rf-home-panel"><header class="panel-head"><div><h2 class="panel-title">Battle stats</h2>' +
      '<p class="panel-sub">Training at ' + esc(h.gym) + "</p></div></header>" +
      '<div class="panel-body"><div class="stat-grid">' + battleRows + "</div>" +
      '<div class="rf-home-rowactions"><button type="button" class="btn btn-dark btn-sm" data-open-page="Gym">Go train</button></div></div></section>';
    var recordRows = [
      homeKv("Attacks", num(h.record.attacks)),
      homeKv("Fights won", num(h.record.won) + " / " + num(h.record.lost) + " lost"),
      homeKv("Crimes", num(h.record.crimeWins) + " / " + num(h.record.crimes)),
      homeKv("Mugs", num(h.record.mugs)),
      homeKv("Busts", num(h.record.busts))
    ].join(" ");
    var recordPanel = '<section class="panel rf-home-panel"><header class="panel-head"><div><h2 class="panel-title">Criminal record</h2></div></header>' +
      '<div class="panel-body"><div class="rf-home-kv">' + recordRows + "</div></div></section>";
    var eventsBody = h.events.length
      ? '<div class="rows compact">' + h.events.map(function (e) {
          return '<div class="event-row"><span class="dot dot-' + esc(e.kind) + '"></span>' +
            '<span class="event-text">' + esc(e.text) + "</span></div>";
        }).join("") + "</div>"
      : '<p class="muted">Nothing has happened yet.</p>';
    var eventsPanel = '<section class="panel rf-home-panel"><header class="panel-head"><div><h2 class="panel-title">Latest events</h2>' +
      '<p class="panel-sub">Everything that happens to you lands here.</p></div>' +
      '<div class="panel-right"><button type="button" class="btn btn-ghost btn-sm" data-rift-route="events">All events</button></div></header>' +
      '<div class="panel-body">' + eventsBody + "</div></section>";
    var cashPanel = '<section class="panel rf-home-panel rf-home-cash" id="rf-home-cash">' +
      '<header class="panel-head"><div><span class="eyebrow">Cash on hand</span></div></header>' +
      '<div class="panel-body"><div class="rf-home-cash-row">' +
      '<span class="rf-home-cash-value" data-rf="cash">' + money(h.cash) + "</span>" +
      '<span class="rf-home-cash-net" data-rf="networth">' + homeMoneyShort(h.netWorth) + " net worth</span></div>" +
      '<p class="small muted">anything on hand can be mugged</p></div></section>';
    var figureRows = [
      homeKv("Battle power", num(h.battlePower)),
      homeKv("Merits", num(h.merits)),
      homeKv("Points", num(h.points)),
      homeKv("Credits", num(h.credits)),
      homeKv("Respect", num(h.respect)),
      homeKv("Level", num(h.level))
    ].join(" ");
    var xpPct = h.xpNeed > 0 ? Math.max(0, Math.min(100, h.xp / h.xpNeed * 100)) : 0;
    var figuresPanel = '<section class="panel rf-home-panel rf-home-figures">' +
      '<div class="panel-body"><div class="rf-home-kv">' + figureRows + "</div>" +
      '<div class="xp-line"><div class="meter-track"><div class="meter-fill tone-xp" style="width:' + xpPct + '%"></div></div>' +
      '<span class="xp-text">' + num(h.xp) + " / " + num(h.xpNeed) + " XP</span></div></div></section>";
    return '<section class="rf-frame rf-home" data-rf-home="1">' +
      '<div class="rf-frame-body rf-home-body">' +
      '<div id="rift-shell-result" class="rf-shell-result" role="status" aria-live="polite" hidden></div>' +
      '<div class="stack rf-home-stack">' + hero +
      '<div class="grid grid-2">' + vitals + battlePanel + "</div>" +
      '<div class="grid grid-2">' + recordPanel + "</div>" +
      eventsPanel + cashPanel + figuresPanel +
      "</div></div></section>";
  }

  var RENDER = {
    /* Issue #114: the Home screen reads RC.profile and the save. */
    home: homeScreen,
    /* Issue #109: the Gym screen is drawn from RC.gym and the save. */
    gym: gymScreen,
    /* Issue #130: the Crimes hub, crime panel and Criminal Record. */
    crimes: crimesScreen,
    /* Issue #69 part 3: the Bank page mounts the shim's own Rift City Mutual
       panel into this slot. */
    bank: function () { return '<div id="rift-bank-page"></div>'; },
    forum: forumScreen,
    rules: rulesScreen,
    staff: staffScreen,
    community: communityScreen,
    chronicle: chronicleScreen,
    friends: friendsScreen,
    enemies: enemiesScreen,
    targets: targetsScreen,
    invites: inviteScreen,
    newspaper: newspaperScreen,
    bounty: bountyScreen,
    pointsmarket: pointsMarketScreen,
    messages: messagesScreen,
    citymap: citymapScreen,
    profile: profileScreen,
    hunting: huntingScreen,
    bazaar: bazaarScreen,
    museum: museumScreen,
    contests: contestsScreen,
    calendar: calendarScreen,
    awards: awardsScreen,
    settings: settingsScreen,
    faction: factionScreen,
    oc: ocScreen,
    exchange: exchangeScreen,
    racing: racingScreen,
    company: companyScreen,
    travel: travelScreen,
    events: eventsScreen
  };
  PLACE_IDS.forEach(function (id) {
    RENDER[id] = function (s) { return placeScreen(s, id); };
  });
  RENDER.cityhall = cityHallScreen;

  var TITLES = {
    forum: ["Forums", ""],
    rules: ["Rift City Rules", ""],
    chronicle: ["Chronicle Archives", ""],
    friends: ["Friends", "The people on your side."],
    enemies: ["Enemies", "The people you keep an eye on."],
    targets: ["Targets List", "People you plan to attack, and their state."],
    invites: ["Invite Players", "One link, its sign-ups and the reward."],
    crimes: ["Crimes", "The hub, each crime and the Criminal Record."],
    newspaper: ["Newspaper", "The lead story, the archive, and the five tabs."],
    bounty: ["Bounty Board", "The open list, the fee, and the claim."],
    pointsmarket: ["Points Market", "Buy and sell points with cash."],
    messages: ["Messages", "Inbox, sent, and the four kinds of letter."],
    citymap: ["City Map", "Every place in the rail, and every block on the map."],
    profile: ["Profile", "A player's figures, awards, bazaar and three buttons."],
    hunting: ["Hunting", "South Africa, three sessions, ten energy each."],
    bazaar: ["Bazaar", "Your stall and every player stall in the city."],
    museum: ["Museum", "Plushies, flowers and antiques for points."],
    contests: ["Contests & Events", "What is running, when, and what it pays."],
    calendar: ["Calendar", "The year's events, month by month."],
    settings: ["Settings", "Rift City's preference panels for this city."],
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
    var html = (RENDER[id] || function () { return ""; })(s);
    /* A city page brings its own frame and its own card id, so it is not
       wrapped a second time: one title, not two. */
    if (id === "crimes" || /^<section class="rf-frame"/.test(html)) return html;
    var t = TITLES[id] || [id, ""];
    return card(t[0], t[1], html, "rift-shell-card-" + id);
  }

  /* ---------------------------------------------------------------- the mount */

  var active = null, lastPaintScreen = null;
  var itemsFilter = "all";
  var itemCardId = null;
  var marketTab = "player";
  var openCounterId = null;
  var buyShopId = null;
  var lastResult = null;
  var mounted = false;

  /* A place opens whichever rail the window is showing: the side rail on a
     desk and the bottom bar on a phone. */
  function navItem(label) {
    if (!doc) return null;
    var lists = [doc.querySelectorAll(".sb-nav .nav-item"), doc.querySelectorAll(".mobile-nav .mnav-item")];
    for (var l = 0; l < lists.length; l++) {
      for (var i = 0; i < lists[l].length; i++) {
        if (String(lists[l][i].textContent || "").trim().replace(/\s*\(\d+\)$/, "") === label) return lists[l][i];
      }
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

  /* The shell's own box, a sibling of the client's page at body level and never
     inside the tree the client reconciles. The client hides .content on some
     routes; a page inside it would go away with it, so the frame stands beside
     the client, not under it. */
  function pageHost() {
    if (!doc || !doc.body) return null;
    var host = doc.getElementById("rift-shell-page");
    if (!host) {
      host = doc.createElement("div");
      host.id = "rift-shell-page";
      doc.body.appendChild(host);
      if (doc.body.classList) doc.body.classList.remove("rf-shell-mode");
    } else if (host.parentNode !== doc.body) {
      doc.body.appendChild(host);
    }
    return host;
  }

  /* The frame keeps the column the client's page uses: the same left edge and
     the same width, so no page slides under the side rail and none runs off
     the window. jsdom has no layout, so a zero box leaves the CSS in charge. */
  function fitHost(host) {
    var main = mainNode();
    if (!host || !main || !main.getBoundingClientRect) return;
    var vw = (doc.documentElement && doc.documentElement.clientWidth) || global.innerWidth || 0;
    var r = main.getBoundingClientRect();
    if (!r || !r.width) {
      /* A shell page hides .content, so its box is empty. The column it would
         fill is .main's, and .content never grows past 1220px. */
      var shell = doc.querySelector(".main");
      r = shell && shell.getBoundingClientRect ? shell.getBoundingClientRect() : null;
      if (!r || !r.width) { host.style.marginLeft = ""; host.style.width = ""; return; }
      var left0 = Math.max(0, Math.round(r.left));
      var width0 = Math.round(Math.min(r.width, 1220, (vw || r.right) - left0));
      host.style.marginLeft = left0 + "px";
      host.style.width = Math.max(0, width0) + "px";
      return;
    }
    var left = Math.max(0, Math.round(r.left));
    var width = Math.round(Math.min(r.width, (vw || r.right) - left));
    host.style.marginLeft = left + "px";
    host.style.width = Math.max(0, width) + "px";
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

  /* The ward's clocks move without any of the header's figures changing, so
     the Hospital card is redrawn when one of them crosses a minute. Rounded,
     because a repaint a second is a repaint nobody sees. */
  function hospitalMark() {
    var s = state();
    if (!s || !s.player) return "";
    var mins = function (at) { return at ? Math.ceil(at / 60000) : 0; };
    var beds = ((s.rivals || []).filter(function (r) { return r && r.status === "hospital"; }))
      .map(function (r) { return String(r.name || "") + ":" + mins(r.until); }).join(",");
    return [mins(s.player.hospitalUntil), mins(s.player.jailUntil),
      mins(s.player.medicalCooldown), beds].join("|");
  }

  function show(id) {
    if (!RENDER[id]) return null;
    closeRail();
    settingsMenuOpen = false;
    clockOpen = false;
    if (id !== "crimes") { crimeOpen = null; crimeTab = "hub"; crimeResult = null; crimeConfirm = null; crimeInquired = null; }
    if (id === "crimes") {
      var chs = crimeHashState();
      if (chs.crime) { crimeOpen = chs.crime; crimeTab = "hub"; crimeBeginLoad((crimeByIdSafe(chs.crime) || {}).id || null); }
      else if (chs.record) { crimeOpen = null; crimeTab = "record"; }
      else if (id !== active) { crimeOpen = null; crimeTab = "hub"; }
      crimeResult = null; crimeConfirm = null; crimeInquired = null;
    }
    if (id === "awards") { awardsTab = null; awardMedalOpen = null; }
    if (id === "gym") { gymTutorial = true; gymCurrent = null; gymLastTrain = null; }
    if (id === "profile" && active !== "profile") { profileWho = null; profileMedalOpen = null; }
    if (id === "settings") settingsSection = settingsSectionFromHash() || "settings";
    if (id === "community") communityTab = communityTabFromHash() || "competitions";
    if (id === "chronicle") chronicleOpen = null;
    lastResult = null;
    active = id;
    paint();
    return id;
  }

  function hide() {
    closeRail();
    settingsMenuOpen = false;
    clockOpen = false;
    lastResult = null;
    crimeResult = null; crimeConfirm = null; crimeInquired = null;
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
    if (pageId === "bank") return card("Bank", "Rift City Mutual.", '<div id="rift-bank-page"></div>', "rift-shell-card-bank");
    if (pageId === "gym") return gymScreen(s);
    if (pageId === "items") return itemsCard(s);
    if (pageId === "hospital") return hospitalCard(s);
    if (pageId === "crimes") return crimesScreen(s);
    if (pageId === "jobs") return jobsCard(s);
    if (pageId === "education") return educationCard(s);
    if (pageId === "merits") return meritsCard(s);
    if (pageId === "market") return marketCard(s);
    if (pageId === "missions") return missionsCard(s);
    if (pageId === "points") return pointsCard(s);
    if (pageId === "travelagency") return travelAgencyCard(s);
    var title = Object.keys(PAGES).filter(function (k) { return PAGES[k] === pageId; })[0] || pageId;
    return card(title + " actions", "Every verb this module registers, on its own page.", "<div class='rf-actions'>" +
      wrap(pageId)(s) + "</div>", "rift-shell-card-" + pageId);
  }

  /* The Items page: the stock the player holds, split into the three slots
     the items module already knows (gear, consumables, other), then the verbs.
     Every figure is read from RC.items; the stack cap is the module's own. */
  var ITEM_SLOTS = [
    { slot: "gear", label: "Equipment" },
    { slot: "consumable", label: "Useful Supplies" },
    { slot: "other", label: "Other items" }
  ];

  var ITEM_FILTERS = [
    ["all", "ALL"], ["weapons", "WEAPONS"], ["armor", "ARMOR"],
    ["medical", "MEDICAL"], ["drugs", "DRUGS"], ["boosters", "BOOSTERS"],
    ["collectibles", "COLLECTIBLES"]
  ];

  function itemKind(item) { return String((item && (item.type || item.cat)) || "").toLowerCase(); }
  function itemMatchesFilter(item, f) {
    var k = itemKind(item), c = String((item && item.category) || "");
    if (f === "all") return true;
    if (f === "weapons") return k === "weapon";
    if (f === "armor") return k === "armor";
    if (f === "medical") return k === "medical";
    if (f === "drugs") return k === "drug";
    if (f === "boosters") return k === "energy" || k === "alcohol" || k === "candy" || k === "booster" || k === "enhancer";
    if (f === "collectibles") return k === "collectible" || c === "Collectibles";
    return true;
  }
  function itemEffectText(item) {
    if (!item) return "No published effect.";
    var k = itemKind(item), stats = [];
    if (typeof item.damage === "number" && item.damage > 0) stats.push("Damage " + item.damage);
    if (typeof item.accuracy === "number" && item.accuracy > 0) stats.push("Accuracy " + item.accuracy);
    if (typeof item.armor === "number" && item.armor > 0) stats.push("Armor " + item.armor);
    if (k === "weapon" && !stats.length) stats.push("Weapon");
    var text = item.effect || item.desc || item.description || "";
    if (stats.length) return stats.join(" · ") + (text ? " — " + text : ".");
    return text || "No published effect.";
  }
  function itemAtCap(s, item) {
    var id = item && item.id;
    if (!id) return false;
    var old = tryCall(function () { return global.__rift.items.capped(id); }, false);
    if (old) return true;
    var k = itemKind(item), p = (s && s.player) || {};
    if (k === "energy") return (p.energy || 0) >= 1000 || item.energy == null;
    if (k === "alcohol") return (p.nerve || 0) >= 1000 || item.nerve == null;
    if (k === "candy") return (p.happiness || 0) >= 1000 || item.happy == null;
    if (k === "medical") {
      var max = tryCall(function () { return RC.util.maxLife(s); }, 100);
      return ((p.life || 0) >= max && !((p.hospitalUntil || 0) > now())) || item.lifePct == null;
    }
    if (k === "drug") return false;
    return false;
  }
  function shopNameFor(itemId) {
    var S = RC.shops, k = String(itemId);
    if (S.SHOP_PRICE && S.SHOP_PRICE[k]) return S.SHOP_PRICE[k].name;
    var sh = tryCall(function () { return S.shopOf(itemId); }, null);
    return sh ? sh.name : "";
  }
  function itemsCard(s) {
    var I = tryCall(function () { return RC.items; }, null);
    var S = tryCall(function () { return RC.shops; }, null);
    if (!I || !S) return card("Items", "The items module is not loaded.", "", "rift-shell-card-items");
    var inv = bagRows(s);
    var total = 0;
    inv.forEach(function (r) { total += r.qty || 0; });
    var tabs = ITEM_FILTERS.map(function (t) {
      return '<button type="button" role="tab" aria-selected="' + (itemsFilter === t[0] ? "true" : "false") +
        '" class="rf-item-filter' + (itemsFilter === t[0] ? " is-on" : "") + '" data-item-filter="' + t[0] + '">' + t[1] + "</button>";
    }).join("");
    var shown = inv.filter(function (r) { return itemMatchesFilter(r.item, itemsFilter); });
    var equippedW = s.player && s.player.equipped && s.player.equipped.weapon;
    var equippedA = s.player && s.player.equipped && s.player.equipped.armor;
    var rowsHtml = shown.map(function (r) {
      var it = r.item, id = r.id, k = itemKind(it);
      var isWeapon = k === "weapon", isArmor = k === "armor";
      var gear = isWeapon || isArmor;
      var equipped = (isWeapon && String(equippedW) === String(id)) || (isArmor && String(equippedA) === String(id));
      var base = S.priceOf(id), sell = S.sellPrice(id), shopName = shopNameFor(id);
      var acts = "";
      if (gear) {
        acts += equipped
          ? '<button type="button" class="btn btn-sm" disabled>EQUIPPED</button>'
          : actButton("equipItem", "EQUIP", { id: id });
      } else {
        if (itemAtCap(s, it)) acts += '<button type="button" class="btn btn-sm" data-action="use" disabled>At cap</button>';
        else acts += actButton("use", "USE", { id: id });
      }
      acts += actButton("listItem", "LIST", { id: id, qty: 1, price: base });
      acts += actButton("sell", "SELL " + money(sell), { id: id, qty: 1 });
      return '<div class="rf-item-row" data-item-row="' + esc(id) + '">' +
        '<div class="rf-item-main">' +
          '<button type="button" class="rf-item-link" data-rift-item="' + esc(id) + '">' + esc(it.name || String(id)) + "</button>" +
          '<div class="rf-item-meta">' + esc(itemEffectText(it)) + "</div>" +
          '<div class="rf-item-meta">' + esc(I.itemGroup(it) + " / " + I.itemCategory(it)) +
            (shopName ? " · " + esc(shopName) : "") + "</div>" +
          '<div class="rf-item-prices">BASE ' + money(base) + " · SELL " + money(sell) +
            ' · <strong>× ' + num(r.qty) + "</strong></div>" +
        "</div>" +
        '<div class="rf-item-acts rf-actions btn-row" data-form>' + acts + "</div>" +
      "</div>";
    }).join("");
    var lvl = (s.player && s.player.level) || 1;
    var buyShop = (buyShopId && tryCall(function () { return S.shopById(buyShopId); }, null)) ||
      S.SHOPS.find(function (sh) { return (sh.level || 1) <= lvl; }) || S.SHOPS[0];
    var shopOpts = S.SHOPS.map(function (sh) { return opt(sh.id, sh.name); });
    var itemOpts = S.catalogFor(buyShop, S.source).map(function (it) {
      return opt(String(it.id), it.name + " — " + buyShop.name);
    });
    var purchase = '<h3 class="rf-shell-h">Purchase</h3>' +
      '<span class="rf-buy-form" data-form>' +
        '<select data-k="shop" id="rf-buy-shop" data-buy-shop="1" aria-label="Counter">' + shopOpts.map(function (o) {
          return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(buyShop.id) ? " selected" : "") + ">" + esc(o.l) + "</option>";
        }).join("") + "</select>" +
        '<select data-k="item" id="rf-buy-item" aria-label="Item">' + itemOpts.map(function (o) {
          return '<option value="' + esc(o.v) + '">' + esc(o.l) + "</option>";
        }).join("") + "</select>" +
        '<input data-k="qty" data-n="1" id="rf-buy-qty" type="number" min="1" value="1" aria-label="Quantity">' +
        '<button type="button" class="btn btn-sm" data-action="buy">PURCHASE</button>' +
      "</span>";
    var modal = "";
    if (itemCardId != null) {
      var oi = tryCall(function () { return I.itemById(itemCardId); }, null);
      if (oi) {
        modal = '<div class="rf-item-scrim" data-item-scrim="1"><div class="rf-item-card" role="dialog" aria-modal="true" aria-label="' + esc(oi.name) + '">' +
          '<h3 class="rf-item-card-name">' + esc(oi.name) + "</h3>" +
          '<p class="rf-item-card-effect">' + esc(itemEffectText(oi)) + "</p>" +
          '<p class="rf-item-card-price">Price: ' + money(S.priceOf(oi.id != null ? oi.id : oi.slug)) + "</p>" +
          "</div></div>";
      }
    }
    var body = row("<span>Your stock</span>", num(inv.length) + " kinds · " + num(total) + " held") +
      '<div class="rf-item-filters" role="tablist" aria-label="Item filters">' + tabs + "</div>" +
      (rowsHtml ? '<div class="rf-item-list">' + rowsHtml + "</div>" :
        '<p class="muted small">Nothing here in this filter yet.</p>') +
      purchase +
      '<h3 class="rf-shell-h">Trash</h3>' +
      '<span class="rf-buy-form" data-form>' +
        '<select data-k="item" aria-label="Trash item">' +
          (bagRows(s).length ? bagRows(s).map(function (r) {
            return '<option value="' + esc(r.id) + '">' + esc(r.item.name) + " × " + num(r.qty) + "</option>";
          }).join("") : '<option value="">Nothing in your bag</option>') +
        "</select>" +
        '<input data-k="qty" data-n="1" id="rf-trash-qty" type="number" min="1" value="1" aria-label="Quantity">' +
        '<button type="button" class="btn btn-sm" data-action="dumpTrash">Trash an item</button>' +
      "</span>" +
      '<p class="small muted">Prices come from RC.shops.priceOf and RC.shops.sellPrice. A stack holds up to ' +
        num(I.STACK_CAP) + " of one item.</p>" + modal;
    return card("Items", "Gear, supplies and stock, in the item page's four groups.", body, "rift-shell-card-items");
  }

  /* The Hospital page: the stay, the clock, the doses and the ward, all read
     from RC.hospital, then the module's own verbs. The published figures the
     page cannot show (the life a revive returns) are said in words. */
  function hospitalCard(s) {
    var H = tryCall(function () { return RC.hospital; }, null);
    if (!H) return card("Hospital", "The hospital module is not loaded.", "", "rift-shell-card-hospital");
    var st = tryCall(function () { return H.state(s); }, {}) || {};
    var R = H.REVIVE;
    var where = st.abroad ? "Abroad" : st.away ? "Abroad" : "Rift City";
    var sub = st.inHospital ? "You are in a bed, out in " + mins(st.leftMs) + "."
      : st.jailed ? "You are in a cell, not a bed." : "You are on the street.";
    var status = [
      row("<span>Your stay</span>", st.inHospital ? mins(st.leftMs) + " left" : "Not admitted"),
      row("<span>Where</span>", esc(where)),
      row("<span>Cause</span>", "Not recorded for a stay"),
      row("<span>Medical clock</span>", st.medicalReady ? "Ready"
        : mins(st.medicalLeftMs) + " left · ceiling " + mins(H.MED_CEILING_MIN * 60000)),
      row("<span>Revive</span>", num(R.energy) + " energy · −" + num(R.perUpgrade) + " a Reviver · floor " +
        num(R.floor) + " · yours " + num(H.reviveEnergy(s))),
      row("<span>Life back from a revive</span>", R.lifePct == null ? "Not published" : num(R.lifePct) + "%")
    ];
    var doses = (H.doseList(s) || []).map(function (d) {
      var bits = [];
      if (d.hospitalMin) bits.push("−" + mins(d.hospitalMin * 60000));
      if (d.lifePct) bits.push("+" + num(d.lifePct) + "% life");
      if (d.cooldownMin) bits.push(num(d.cooldownMin) + "m clock");
      return row("<div class='row-title'>" + esc(d.name) + "</div>" +
        '<div class="row-meta">' + esc(bits.join(" · ")) + (d.note ? " · " + esc(d.note) : "") + "</div>",
        d.held ? "<strong>× " + num(d.held) + "</strong>" : '<span class="muted">none</span>');
    });
    var ward = (tryCall(function () { return H.patients(s); }, []) || []).map(function (r) {
      return row("<div class='row-title'>" + esc(r.name) + "</div>" +
        '<div class="row-meta">in a bed · ' + esc(mins(r.leftMs)) + " left</div>", "");
    });
    var limits = H.RESTRICTIONS.map(function (t) { return row("<span>" + esc(t) + "</span>", ""); });
    var ways = H.WAYS_IN.map(function (t) { return row("<span>" + esc(t) + "</span>", ""); });
    var body = rowsOf(status) +
      '<h3 class="rf-shell-h">The doses</h3>' + rowsOf(doses) +
      '<h3 class="rf-shell-h">In the ward</h3>' + rowsOf(ward) +
      '<p class="small muted">A stay lasts ' + mins((H.stayRange() || {}).floorMs || 0) + " to " +
        mins((H.stayRange() || {}).ceilMs || 0) + " (the combat module's own formula). Early discharge is free and adds no clock; the war lock is not modelled here.</p>" +
      "<div class='rf-actions'>" + wrap("hospital")(s) + "</div>" +
      '<h3 class="rf-shell-h">What a patient may do</h3>' + rowsOf(limits) +
      '<details class="small"><summary>Ways into a bed</summary>' + rowsOf(ways) + "</details>";
    return card("Hospital", sub, body, "rift-shell-card-hospital");
  }

  /* Issue #109 / #127: the Gym screen. Its source is RC.gym and the save:
     the seven blocks of the approved layout, in order. */
  var GYM_STATS = [
    ["strength", "Damage you make on impact", "Bench press", 20],
    ["defense", "Ability to withstand damage", "Squats", 5],
    ["speed", "Chance of hitting opponent", "Treadmill", 5],
    ["dexterity", "Ability to evade an attack", "Jump rope", 5]
  ];
  var gymTutorial = true, gymCurrent = null, gymLastTrain = null;
  var gymCounts = { strength: 20, defense: 5, speed: 5, dexterity: 5 };

  function gymOne(n) {
    var v = Number(n) || 0;
    return (Math.round(v * 10) / 10).toFixed(1);
  }
  function gymPadlock() {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 10.2V7.1a4.1 4.1 0 0 1 8.2 0v3.1"/><rect x="4.6" y="10.2" width="14.8" height="10.2" rx="2.5"/><circle cx="12" cy="14.6" r="1.35" fill="currentColor" stroke="none"/><path d="M12 15.5v2.3"/></svg>';
  }
  function gymThumb(id, cls, w, h) {
    var safe = esc(String(id || ""));
    return '<span class="' + cls + ' thumb-gym"><img src="/assets/gyms/' + safe + '.png" srcset="/assets/gyms/' + safe +
      '@2x.png 2x" alt="" loading="lazy"' + (w ? ' width="' + w + '" height="' + h + '"' : "") +
      ' onerror="this.style.display=\'none\'"></span>';
  }
  function gymMeter(label, value, tone) {
    var v = Math.max(0, Math.min(100, Number(value) || 0));
    return '<div class="rf-gym-meter"><div class="rf-gym-meterhead"><span class="rf-gym-meterlabel">' + esc(label) +
      '</span><span class="rf-gym-meternum">' + num(Math.floor(v)) + ' / 100</span></div>' +
      '<div class="rf-gym-meterbar"><div class="rf-gym-meterfill tone-' + esc(tone) + '" style="width:' + v + '%"></div></div></div>';
  }

  function gymScreen(s) {
    var G = tryCall(function () { return RC.gym; }, null);
    if (!G) return card("Gym", "The gym module is not loaded.", "", "rift-shell-card-gym");
    var p = s.player || {};
    var gym = tryCall(function () { return G.gymFor(s); }, null) || tryCall(function () { return G.byId("premier"); }, null);
    if (!gym) return card("Gym", "The gym module is not loaded.", "", "rift-shell-card-gym");
    if (gymCurrent && !gym.jail) {
      var curPick = tryCall(function () { return G.byId(gymCurrent); }, null);
      if (curPick && !curPick.jail && tryCall(function () { return G.unlocked(s, curPick); }, false)) gym = curPick;
    }
    var list = tryCall(function () { return G.gymList(s); }, []) || [];
    var byListId = {};
    list.forEach(function (g) { byListId[g.id] = g; });
    var ex = tryCall(function () { return G.exp(s); }, null);
    var curExp = ex ? ex.gymExp : Math.floor(p.gymExp || 0);
    var jailed = !!gym.jail;
    var energy = Math.max(0, Number(p.energy) || 0);
    var band = tryCall(function () { return G.gymHappyBand ? G.gymHappyBand(gym.energy) : { min: 2, max: 3 }; }, { min: 2, max: 3 });

    /* 1. Header. */
    var header = '<header class="rf-frame-head rf-gym-head"><div class="rf-frame-titles">' +
      '<span class="rf-gym-eyebrow">Gym</span>' +
      '<h2 class="rf-frame-title rf-gym-title" data-gym-name="1">' + esc(gym.name) + '</h2></div>' +
      '<nav class="rf-frame-links" aria-label="Gym links">' +
      '<button type="button" class="rf-frame-link rf-gym-tutorialbtn" data-gym-tutorial aria-pressed="' + (gymTutorial ? "true" : "false") + '">TUTORIAL</button>' +
      '<button type="button" class="rf-frame-link rf-gym-back" data-rift-route="home">BACK TO HUB</button>' +
      '</nav></header>';

    /* 2. Welcome strip. */
    var welcome = '<section class="rf-gym-welcome" data-gym-welcome>' +
      '<div class="rf-gym-welcometext">' +
      (gymTutorial ? '<p class="rf-gym-welcomeline rf-gym-tutorialtext">Welcome to ' + esc(gym.name) +
        '! You walk into the gym and begin browsing the exercises available.</p>' : '') +
      '<p class="rf-gym-welcomeline">You have ' + num(Math.floor(energy)) + '/100 energy available to use.</p>' +
      '</div>' + gymThumb(gym.id, "rf-gym-welcomeimg", 320, 90) + '</section>';

    /* 3. Energy and happiness meters. */
    var meters = '<section class="rf-gym-meters" aria-label="Vitals">' +
      gymMeter("Energy", energy, "energy") + gymMeter("Happiness", p.happiness || 0, "happy") + '</section>';

    /* 4. Four stat panels: Strength, Defense, Speed, Dexterity. */
    var panelHtml = GYM_STATS.map(function (row) {
      var stat = row[0], desc = row[1], defCount = row[3];
      var trains = !!(gym.dots && gym.dots[stat]) && tryCall(function () { return G.unlocked(s, gym); }, false);
      var count = gymCounts[stat] != null ? gymCounts[stat] : defCount;
      var statValue = Number((p.battle || {})[stat]) || 0;
      return '<section class="rf-gym-stat" data-gym-stat="' + esc(stat) + '" data-form>' +
        '<div class="rf-gym-stathead">' +
          '<h3 class="rf-gym-statname">' + esc(cap(stat)) + '</h3>' +
          '<span class="rf-gym-statvalue" data-gym-statvalue="' + esc(stat) + '">' + statValue.toFixed(2) + '</span>' +
        '</div>' +
        '<p class="rf-gym-statdesc">' + esc(desc) + '</p>' +
        '<p class="rf-gym-statenergy">' + num(gym.energy) + ' ENERGY PER TRAIN</p>' +
        '<div class="rf-gym-trainrow">' +
          '<div class="rf-gym-countbox">' +
            '<button type="button" class="rf-gym-step" data-gym-step="-1" data-gym-stat="' + esc(stat) + '" aria-label="Decrease ' + esc(stat) + ' count">−</button>' +
            '<input class="rf-gym-count" data-gym-count="' + esc(stat) + '" data-k="count" data-n="1" type="number" min="1" step="1" value="' + esc(String(count)) + '" aria-label="' + esc(cap(stat)) + ' sessions">' +
            '<button type="button" class="rf-gym-step" data-gym-step="1" data-gym-stat="' + esc(stat) + '" aria-label="Increase ' + esc(stat) + ' count">+</button>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm rf-gym-train" data-action="train" data-args=\'' +
            esc(JSON.stringify({ stat: stat, gym: gym.id })) + '\'' + (trains ? "" : " disabled") + '>TRAIN</button>' +
        '</div>' +
        '</section>';
    }).join("");
    var panels = '<div class="rf-gym-panels">' + panelHtml + '</div>';

    /* 5. Last train result, or the prompt before the first train. */
    var lastHtml;
    if (gymLastTrain && gymLastTrain.stat) {
      var lg = tryCall(function () { return G.byId(gymLastTrain.gym); }, null) || gym;
      var lgName = gymLastTrain.gymName || (lg && lg.name) || "";
      var sessions = Math.max(1, gymLastTrain.sessions || 1);
      var did = "You trained " + (sessions > 1 ? sessions + " sessions " : "") + "at " + lgName + ".";
      var gained = cap(gymLastTrain.stat) + " +" + (gymLastTrain.gain != null ? gymLastTrain.gain : 0);
      lastHtml = '<div class="rf-gym-last" data-gym-last><p class="rf-gym-last-line">' + esc(did) +
        '</p><p class="rf-gym-last-line rf-gym-last-gain">' + esc(gained) + '</p></div>';
    } else {
      lastHtml = '<div class="rf-gym-last" data-gym-last><p class="rf-gym-last-line">What would you like to train today?</p></div>';
    }

    /* 6. The 32-cell gym grid: four class rows of eight, no labels. */
    var tiers = ["Lightweight", "Middleweight", "Heavyweight", "Specialist"];
    var street = (G.GYMS || []).filter(function (g) { return !g.jail; });
    var gridHtml = tiers.map(function (tier) {
      var cells = street.filter(function (g) { return g.tier === tier; }).map(function (g) {
        var row = byListId[g.id] || { gateOpen: false, owned: false, unlocked: false, purchasable: false };
        var isNext = !jailed && !!ex && ex.nextGym === g.id && g.exp > 0;
        var pct = isNext ? Math.max(0, Math.min(100, Math.floor(curExp / g.exp * 100))) : null;
        var locked = jailed || !row.gateOpen;
        if (locked) {
          return '<div class="rf-gym-cell is-locked' + (isNext ? ' is-next' : '') + '" data-gym-tier="' + esc(g.tier || tier) + '" data-gym-locked="' + esc(g.id) + '" aria-label="Locked gym">' +
            '<span class="rf-gym-lockwrap">' + gymPadlock() +
            (isNext ? '<span class="rf-gym-cellpct" data-gym-pct>' + pct + '%</span>' : '') + '</span>' +
            (isNext ? '<span class="rf-gym-cellbar" data-gym-progress><span class="rf-gym-cellbarfill" style="width:' + pct + '%"></span></span>' : '') + '</div>';
        }
        var gateLocked = !row.owned;
        var cls = "rf-gym-cell" + (g.id === gym.id ? " is-current" : "") + (gateLocked ? " is-gate-locked" : "");
        return '<button type="button" class="' + cls + '" data-gym-tier="' + esc(g.tier || tier) + '" data-gym-select="' + esc(g.id) + '" aria-label="' + esc(g.name) + '"' + (gateLocked ? ' disabled' : '') + '>' +
          gymThumb(g.id, "rf-gym-cellimg") +
          (gateLocked ? '<span class="rf-gym-celllock" data-gym-celllock="1" aria-hidden="true">' + gymPadlock() + '</span>' : '') + '</button>';
      }).join("");
      return '<div class="rf-gym-tier" data-gym-tier="' + esc(tier) + '">' + cells + '</div>';
    }).join("");
    var legend = '<div class="rf-gym-legend" data-gym-legend>' + tiers.map(function (tier) {
      return '<span class="rf-gym-legenditem" data-gym-legend-tier="' + esc(tier) + '"><span class="rf-gym-legendbox" aria-hidden="true"></span>' + esc(tier) + '</span>';
    }).join("") + '</div>';
    var grid = '<section class="rf-gym-gridwrap" aria-label="Gyms"><div class="rf-gym-grid" data-gym-grid>' + gridHtml + '</div>' + legend + '</section>';

    return '<section class="rf-frame rf-gym" id="rift-shell-card-gym">' + header +
      '<div class="rf-frame-body">' +
      '<div id="rift-shell-result" class="rf-shell-result" role="status" aria-live="polite" hidden></div>' +
      welcome + meters + panels + lastHtml + grid +
      '</div></section>';
  }

  /* Issue #130: the Crimes package. The hub draws 16 cells (13 named and
     three locked), a crime opens in place with the design package's frame
     and cells, and the Criminal Record page carries the totals table and
     the ten-cell fingerprint card. */
  var crimeOpen = null, crimeTab = "hub", crimeResult = null, crimeConfirm = null,
    crimeInquired = null, crimeStatsOpen = false, crimeHubScrollY = 0, pendingScrollY = null;
  var crimePendingId = null, crimeCrackData = null, crimeSettleTimer = null;
  function crimeBeginLoad(id) {
    crimePendingId = id || null;
    if (crimeSettleTimer) { global.clearTimeout(crimeSettleTimer); crimeSettleTimer = null; }
    if (!crimePendingId) return;
    crimeSettleTimer = global.setTimeout(function () {
      crimeSettleTimer = null;
      if (crimePendingId === id) { crimePendingId = null; paint(); }
    }, 30);
  }
  var crimeExtra = { genre: "Comedy", template: "Delivery", delivery: "Delivery", location: "Bus Station", paint: "Black", project: "Parking Permit", disposal: {}, disposalPicker: null, crackingApp: null, burglaryCat: 0, property: "", arsonInquired: {} };
  var clockOpen = false, logCategory = "all", logType = "all", logTime = "all";

  var CRIME_PHOTO = {
    search_for_cash: "subway", bootlegging: "warehouse", graffiti: "graffiti", shoplifting: "shop",
    pickpocketing: "crowd", card_skimming: "atm", burglary: "house", hustling: "hustle",
    disposal: "junk", cracking: "server", forgery: "papers", scamming: "phone", arson: "fire"
  };
  var CRIME_THUMBS = {
    search_for_cash: ["alley", "subway", "junk", "beach", "cemetery", "fountain"],
    bootlegging: ["warehouse", "shop", "server"],
    graffiti: ["graffiti", "alley", "subway", "house", "shop", "atm", "fountain"],
    shoplifting: ["shop", "atm", "hustle", "warehouse", "graffiti", "server", "papers", "house"],
    pickpocketing: ["crowd", "beach", "shop", "junk", "hustle", "house", "atm", "graffiti"],
    card_skimming: ["atm", "phone"],
    burglary: ["house"],
    hustling: ["hustle", "crowd", "shop", "junk"],
    disposal: ["junk", "warehouse", "house", "papers", "server"],
    cracking: ["server"],
    forgery: ["papers", "shop"],
    scamming: ["phone", "atm"],
    arson: ["fire", "warehouse", "papers", "house", "shop", "junk", "graffiti", "alley", "crowd", "cemetery", "fountain", "atm", "hustle", "server"]
  };
  var CRIME_DAYS = ["M", "T", "W", "T", "F", "S", "S"];
  // M T W T F S S
  var CRIME_CELL_CLASS = {
    odds: "cell-odds", icons: "cell-icons icons2", money: "cell-money", pct: "cell-pct pctcell",
    reqs: "cell-reqs", slot: "cell-slot", item: "cell-item", tags: "cell-tags",
    state: "cell-state", cd: "cell-cd", dd: "cell-dd", val: "cell-val",
    note: "cell-note", sun: "cell-sun", site: "cell-site", seg3c: "cell-seg3c",
    methods: "cell-methods", tcell: "cell-tcell", flamecell: "cell-flamecell"
  };

  function crimePadlock() {
    return '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="9" width="12" height="8" rx="1"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9"/></svg>';
  }
  function crimeNoEntry() {
    return '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="9" cy="9" r="7"/><path d="M4.2 4.2l9.6 9.6"/></svg>';
  }
  function crimeNerveGlyph() {
    return '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M6.8 1L2.5 7h3L4.8 11 9.5 4.8h-3z"/></svg>';
  }
  function crimeWarnGlyph() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M12 4.2L21 19.6H3z"/><path d="M12 9.6v4.2M12 16.6h.01" stroke-width="2.2"/></svg>';
  }
  function crimeIcon(name, size) {
    size = size || 16;
    var paths = {
      trash: '<path d="M4 7h16l-1.5 11h-13z"/><path d="M9 7V5h6v2"/>',
      waves: '<path d="M4 9c2-2.2 4 2.2 6 0s4 2.2 6 0 3 1 4 0M4 14c2-2.2 4 2.2 6 0s4 2.2 6 0 3 1 4 0"/>',
      bin: '<path d="M5 7h14l-1 13H6z"/><path d="M9 7V4h6v3"/>',
      cone: '<path d="M12 4l6 15H6z"/><path d="M9 13h6"/>',
      seal: '<circle cx="12" cy="12" r="7"/><path d="M8.5 12l2.4 2.4 4.6-4.8"/>',
      person: '<circle cx="12" cy="7" r="3"/><path d="M6 20c0-4 2.7-6 6-6s6 2 6 6"/>',
      bag: '<path d="M5 8h14l-1.4 11H6.4z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
      clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3.2 2"/>',
      warn: '<path d="M12 4.2L21 19.6H3z"/><path d="M12 9.6v4.2M12 16.6h.01" stroke-width="2.2"/>',
      check: '<path d="M5 12.5l4.2 4.2L19 6.8"/>',
      cross: '<path d="M6 6l12 12M18 6L6 18"/>',
      buildings: '<path d="M3.6 20.4V8.4h6v12M9.6 20.4V4.2h6.6v16.2M16.2 20.4v-7.8h4.2v7.8"/>',
      house: '<path d="M4 11.4L12 4.6l8 6.8V20H4z"/><path d="M10 20v-5h4v5"/>',
      shop: '<path d="M4.4 9.6h15.2l-1.2-3.6H5.6z"/><path d="M5.4 9.6V20h13.2V9.6"/>',
      garage: '<path d="M3.6 20V9.6L12 5l8.4 4.6V20z"/><path d="M6.6 20v-6.8h10.8V20"/>',
      case: '<rect x="4" y="8.4" width="16" height="10.4" rx="1.4"/><path d="M9.2 8.4V6.4h5.6v2"/>',
      sun: '<path d="M4 17.4h16"/><circle cx="12" cy="13.6" r="3.4"/><path d="M12 5v2.4M6.4 7.4l1.7 1.7M17.6 7.4l-1.7 1.7"/>',
      flame: '<path d="M12 3c4 4.6 6 7 6 10a6 6 0 0 1-12 0c0-2 .8-3.2 2-4.2 0 2 1 3.2 2 3.2 0-3 2-6 2-9z"/>',
      can: '<rect x="6" y="8" width="12" height="11" rx="1.5"/><path d="M9 8V5.5h6V8M17 5.5h2M17 8.5h2"/>',
      phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M10 6h4M10 17h4"/>',
      card: '<rect x="3.5" y="6" width="17" height="11" rx="1.5"/><path d="M3.5 10h17"/>',
      disc: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.2"/>',
      laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
      copy: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.2v4h-4"/>',
      camera: '<rect x="3.5" y="7" width="13" height="10" rx="1.5"/><path d="M16.5 10.5l3.5-2.2v7.4l-3.5-2.2"/>',
      fountain: '<path d="M5 20h14M7 17c0-4 2-6 5-12 3 6 5 8 5 12M12 5V2"/>',
      pen: '<path d="M15 5l4 4-6 6-4 1 1-4z"/>',
      hammer: '<path d="M6.4 18.8l7.4-7.4"/><path d="M11.2 6.4l3 3-2.2 2.2-3-3z"/><path d="M13.4 4.6l5.8 5.8-1.8 1.8-5.8-5.8z"/>'
    };
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.case) + '</svg>';
  }
  function crimeAsset(name) { return "/assets/crimes/" + name + ".jpg"; }
  function crimePhoto(c) { return crimeAsset(CRIME_PHOTO[c.id] || "alley"); }
  function crimeThumb(c, idx) {
    var list = CRIME_THUMBS[c.id] || ["alley"];
    return crimeAsset(list[Math.abs(idx || 0) % list.length]);
  }
  /* Issue #136/#137: every hub tile is a photograph. Bootlegging shows the
     hard-disk photograph; the other tiles show their own crime photo. */
  function crimeHubPhoto(c) {
    if (c.id === "bootlegging") return '<img src="/assets/crimes/hdd-base.jpg" alt="" style="object-position:50% 42%">';
    var pos = { pickpocketing: "50% 38%", shoplifting: "50% 45%", search_for_cash: "50% 45%" };
    return '<img src="' + crimePhoto(c) + '" alt="" style="object-position:' + (pos[c.id] || "50% 45%") + '">';
  }
  function crimeOddsRamp(v) {
    var r = [[0, [162, 32, 28]], [0.3, [176, 84, 38]], [0.5, [184, 145, 46]], [0.7, [125, 138, 46]], [1, [79, 143, 47]]];
    v = Math.max(0, Math.min(1, Number(v) || 0));
    for (var i = 0; i < r.length - 1; i++) {
      if (v <= r[i + 1][0]) {
        var t = (v - r[i][0]) / (r[i + 1][0] - r[i][0] || 1);
        var a = r[i][1], b = r[i + 1][1];
        return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
      }
    }
    return r[r.length - 1][1];
  }
  // UNVERIFIED: the weekday bar's meaning is not documented on any Torn page or wiki page; this draws the element only.
  function crimeOddsHtml(C, s, c, idx) {
    if (c.id !== "search_for_cash") return "";
    var sub = c.subcrimes[idx];
    var chance = tryCall(function () { return C.successChance(s, c, sub); }, 0.5);
    var pct = Math.round(chance * 100);
    var values = [0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.94];
    var segs = values.map(function (v) {
      var col = crimeOddsRamp(v);
      var lite = col.map(function (x) { return Math.min(255, Math.round(x * 1.34 + 28)); });
      var dark = col.map(function (x) { return Math.round(x * 0.66); });
      return '<i class="seg" style="--c1:rgb(' + lite.join(",") + ');--c2:rgb(' + col.join(",") + ');--c3:rgb(' + dark.join(",") + ')"></i>';
    }).join("");
    var days = '<span class="days">' + CRIME_DAYS.map(function (d) { return "<b>" + d + "</b>"; }).join("") + "</span>";
    var mark = '<span class="mark" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 6.8"/></svg></span>';
    return crimeCell("odds", '<span class="segs">' + segs + '<span class="pin" style="left:' + pct + '%"></span></span>' + days + mark, "");
  }
  function crimeCell(type, inner, extra) {
    return '<span class="cell rf-crime-cell ' + (CRIME_CELL_CLASS[type] || "") + ' ' + type + ' ' + (extra || "") + '">' + inner + '</span>';
  }
  function crimeGateBadges(C, s, c) {
    var closed = 0;
    for (var i = 0; i < (c.subcrimes || []).length; i++) {
      if (tryCall(function () { return C.crimeGate(s, c, c.subcrimes[i], { template: crimeExtra.template, location: crimeExtra.location }); }, "")) closed++;
    }
    if (!closed) return "";
    var out = "";
    for (var b = 0; b < Math.min(closed, 5); b++) out += '<span class="ico g"><svg class="gl" width="14" height="14" viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 6.8"/></svg></span>';
    return out;
  }
  function crimeTitleFor(s) {
    if (crimeOpen) {
      var c = crimeOpen && typeof crimeOpen === "object" ? crimeOpen : crimeByIdSafe(crimeOpen);
      if (c) return String(c.name || "").toUpperCase();
    }
    if (crimeTab === "record") return "CRIMINAL RECORD";
    return "CRIMES";
  }
  /* Issue #142 items 1-3: the crimes list, rebuilt. One header line with the
     title and two links, and a card built from the five measured layers. */
  function crimeTabs(active, title) {
    var isRecord = active === "record";
    if (isRecord) {
      var backLabel = "Back to " + "Crimes";
      return '<div class="rf-cr-listhead rf-cr-rechead">' +
        '<div class="rf-cr-recordtitle">Criminal record</div>' +
        '<a class="rf-cr-backlink" href="#/crimes" data-crime-tab="hub" aria-label="' + esc(backLabel) + '">' +
          '<svg class="rf-cr-backarrow" width="15" height="16" viewBox="0 0 16 13" aria-hidden="true"><defs><g id="rf-cr-backarrow-path"><path d="M6.2 1.2L1.4 6.5l4.8 5.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M1.6 6.5h13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></g></defs><use href="#rf-cr-backarrow-path"/></svg>' +
          '<span>' + esc(backLabel) + '</span>' +
        '</a>' +
      '</div>' +
      '<hr class="rf-cr-hr rf-cr-rechr">';
    }
    return '<div class="rf-cr-listhead rf-cr-hubhead">' +
      '<h4 class="rf-cr-listtitle">Crimes</h4>' +
      '<div class="rf-cr-listlinks" aria-label="Crimes links">' +
        '<a class="rf-cr-listlink rf-cr-recordlink" href="#/criminalrecord" data-crime-tab="record">' +
          '<svg class="rf-cr-reclist" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 3.2h8.4M5 6.4h8.4M5 9.6h8.4M5 12.8h8.4"/><circle cx="2.2" cy="3.2" r=".8" fill="currentColor" stroke="none"/><circle cx="2.2" cy="6.4" r=".8" fill="currentColor" stroke="none"/><circle cx="2.2" cy="9.6" r=".8" fill="currentColor" stroke="none"/><circle cx="2.2" cy="12.8" r=".8" fill="currentColor" stroke="none"/></svg>' +
          '<span>Criminal Record</span></a>' +
        '<a class="rf-cr-listlink rf-cr-citylink" href="/city.php" data-crime-city="1">' +
          '<svg class="rf-cr-pin" width="11" height="18" viewBox="0 0 11 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5.5 16.8S1 11.5 1 6.8a4.5 4.5 0 0 1 9 0c0 4.7-4.5 10-4.5 10z"/><circle cx="5.5" cy="6.8" r="1.6"/></svg>' +
          '<span>City</span></a>' +
      '</div>' +
    '</div>' +
    '<hr class="rf-cr-hr rf-cr-hubhr">';
  }
  function crimeHubStar() {
    return '<span class="rf-hubstar" aria-hidden="true"><i class="rf-hubstar-shadow"></i><i class="rf-hubstar-graphic"></i></span>';
  }
  var HUB_SHEETS = {};
  function crimeHubRing(st, crimeId, pos) {
    var prog = Math.max(0, Math.min(1, Number(st.progress) || 0));
    var circ = 2 * Math.PI * 10;
    var dash = (circ * prog).toFixed(2);
    var gap = (circ - circ * prog).toFixed(2);
    var state = st.state || "plain";
    var glyph = state === "gray" ? "warn" : state === "red" ? "cross" : "check";
    var stroke = state === "red" ? "#b5342a" : state === "gray" ? "#8a847c" : state === "green" ? "#4c7f14" : "transparent";
    var sheet = HUB_SHEETS[String(crimeId || "")];
    var idx = Math.max(0, Number(pos) || 0);
    var frame = sheet ? (sheet.slots[idx] != null ? Number(sheet.slots[idx]) : idx) : -1;
    var mark;
    if (frame >= 0) {
      mark = '<i class="rf-hubglyph" aria-hidden="true"><span class="rf-hubico rf-hubtint-plain" style="--sheet:url(/assets/crimes/hub/' + sheet.file + ');--fx:-' + (frame * 24) + 'px"></span></i>';
    } else if (crimeId === "forgery") {
      mark = '<i class="rf-hubglyph rf-hubletter" aria-hidden="true">P</i>';
    } else {
      mark = '<i class="rf-hubglyph" aria-hidden="true">' + crimeIcon(glyph, 24) + '</i>';
    }
    return '<span class="rf-hubstatus rf-hubstate-' + esc(state) + '" data-status-state="' + esc(state) + '" title="' + esc(st.label || st.name || "") + '">' +
      '<svg class="rf-hubring" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">' +
        '<circle class="rf-hubring-trail" cx="11" cy="11" r="10"/>' +
        '<circle class="rf-hubring-path" cx="11" cy="11" r="10" stroke="' + stroke + '" stroke-width="2.2" stroke-dasharray="' + dash + ' ' + gap + '"/>' +
      '</svg>' +
      mark +
      (st.count != null ? '<b class="rf-hubcount">' + num(st.count) + '</b>' : '') +
    '</span>';
  }
  function crimeHubCardHtml(s, C, c) {
    var prog = Number(tryCall(function () { return C.hubProgress(s, c); }, 0)) || 0;
    prog = Math.max(0, Math.min(1, prog));
    var lvl = Math.max(1, Math.round(Number(tryCall(function () { return C.crimeSkillOf(s, c.id); }, 1)) || 1));
    var statuses = tryCall(function () { return C.hubStatuses(s, c); }, []) || [];
    var circles = "";
    for (var k = 0; k < statuses.length; k++) circles += crimeHubRing(statuses[k], c.id, k);
    var fill = Math.round(prog * 170);
    return '<a class="crime rf-crime-cell rf-hubcard" href="#/' + esc(crimeSlug(c)) + '" data-crime-open="' + esc(c.id) + '">' +
      '<span class="rf-hubimg"><img src="' + esc(crimePhoto(c)) + '" alt=""><span class="rf-hubgrad"></span><span class="rf-hublines"></span></span>' +
      '<span class="rf-hubstatuses" aria-hidden="true">' + circles + '</span>' +
      '<span class="rf-hubtitlebar"><span class="rf-hubtitle-shape"></span><span class="rf-hubname">' + esc(c.name) + '</span></span>' +
      crimeHubStar(lvl) +
      '<span class="rf-hublevelnum" data-n="' + esc(String(lvl)) + '" aria-hidden="true"></span>' +
      '<span class="rf-hubexpbar" aria-hidden="true">' +
        '<span class="rf-hubtrack"><i style="--rf-hubfill:' + prog + ';width:' + fill + 'px"></i></span>' +
        '<i class="rf-hubdiv" style="left:42px"></i><i class="rf-hubdiv" style="left:85px"></i><i class="rf-hubdiv" style="left:128px"></i>' +
      '</span>' +
    '</a>';
  }
  function crimeHub(s, C) {
    var cells = (C.CRIMES || []).map(function (c) { return crimeHubCardHtml(s, C, c); }).join("");
    var locked = "";
    for (var l = 0; l < (C.data().LOCKED_CELLS || 3); l++) {
      locked += '<div class="crime is-locked rf-crime-cell is-locked"><span class="rf-locktop"><img src="/assets/crimes/hub-padlock.svg" alt="" width="22.68" height="22.68"></span><span class="rf-lockbottom">Locked</span></div>';
    }
    return crimeTabs("hub") + '<div class="rf-crime-hub"><div class="grid rf-crime-grid" data-form>' + cells + locked + '</div></div>';
  }
  function crimeLastJailText(s) {
    var rec = (s.player && s.player.jailRecord) || {};
    if (!(rec.last > 0)) return "N/A";
    return tryCall(function () { return RC.crimes.formatJailDay(rec.last); }, "N/A");
  }
  function crimeRecordPage(s, C) {
    var p = s.player || {};
    var cats = (C.CATEGORIES || []).slice();
    var counts = {};
    for (var i = 0; i < cats.length; i++) counts[cats[i].toLowerCase()] = 0;
    var grand = 0;
    for (var ci = 0; ci < C.CRIMES.length; ci++) {
      var c = C.CRIMES[ci];
      var st = C.crimeStatsOf(s, c.id);
      var total = Number(st.s) || 0;
      var key = String(c.category || "").toLowerCase();
      counts[key] = (counts[key] || 0) + total;
      grand += total;
    }
    var rows = cats.map(function (cat) {
      return '<div class="rf-record-row"><span class="rf-record-cat">' + esc(cat) + '</span><span class="rf-record-count" data-record-cat="' + esc(cat) + '">' + num(counts[cat.toLowerCase()] || 0) + '</span></div>';
    }).join("");
    var who = global.__riftPlayer;
    var pnum = who && who.id != null && who.id !== "" ? who.id
      : (p.accountId != null && p.accountId !== "" ? p.accountId
        : (p.id != null && /^\d+$/.test(String(p.id)) ? p.id : null));
    var idText = pnum == null ? "N/A" : String(pnum);
    var fingers = ["1. Thumb", "2. Index Finger", "3. Middle Finger", "4. Ring Finger", "5. Little Finger"];
    var fingerCells = function (row) {
      var out = "";
      for (var idx = 0; idx < 5; idx++) {
        var printed = idx < 4;
        out += '<div class="rf-finger-cell"><div class="rf-finger-box' + (printed ? "" : " is-empty") + '">' +
          (printed ? '<span class="rf-finger-print" style="--fc:' + idx + ';--fr:' + row + '"></span><span class="rf-finger-id">' + esc(idText) + '</span>' : '') +
          '</div></div>';
      }
      return out;
    };
    var titleCells = fingers.map(function (fn) { return '<div class="rf-finger-title">' + esc(fn) + '</div>'; }).join("");
    var sheet = '<div class="rf-crime-record">' +
      '<div class="rf-record-table">' + rows + '</div>' +
      '<div class="rf-record-lines"><div class="rf-record-line rf-record-jail">Date of the last incarceration: ' + esc(crimeLastJailText(s)) + '</div>' +
        '<div class="rf-record-line rf-record-warrant">Arrest warrant: N/A</div></div>' +
      '<div class="rf-hand-heading rf-hand-right">Right Hand</div>' +
      '<div class="rf-finger-titles rf-titles-right">' + titleCells + '</div>' +
      '<div class="rf-finger-row rf-row-right">' + fingerCells(0) + '</div>' +
      '<div class="rf-hand-heading rf-hand-left">Left Hand</div>' +
      '<div class="rf-finger-titles rf-titles-left">' + titleCells + '</div>' +
      '<div class="rf-finger-row rf-row-left">' + fingerCells(1) + '</div>' +
    '</div>';
    var heading = '<div class="rf-cr-headingbar"><h4 class="rf-cr-sheetname">Criminal Record</h4><div class="rf-cr-headingtotal">Total: ' + num(grand) + '</div></div>';
    return crimeTabs("record") + heading + sheet;
  }
  function crimeFormatMins(m) {
    m = Math.max(0, Math.round(m || 0));
    if (m < 60) return m + "m";
    return Math.floor(m / 60) + "h " + (m % 60) + "m";
  }
  function crimeFormatSecs(ms) {
    var sec = Math.max(0, Math.ceil((ms || 0) / 1000));
    if (sec < 60) return sec + "s";
    return Math.floor(sec / 60) + "m " + (sec % 60) + "s";
  }
  function crimeSlug(c) { return String((c && c.id) || "").replace(/_/g, ""); }
  function crimeBySlug(slug) {
    var C = RC.crimes;
    if (!C) return null;
    slug = String(slug || "").toLowerCase();
    for (var i = 0; i < C.CRIMES.length; i++) if (crimeSlug(C.CRIMES[i]) === slug) return C.CRIMES[i];
    return null;
  }
  function crimeHashState() {
    var h = String((global.location && global.location.hash) || "").replace(/^#\/?/, "").toLowerCase();
    if (h === "criminalrecord" || h === "crimes/record") return { record: true, crime: null };
    var c = crimeBySlug(h);
    if (c) return { crime: c, record: false };
    return { crime: null, record: false };
  }
  function crimeSetHash(h) {
    try { if (global.location && global.location.hash !== h) global.location.hash = h; } catch (e) {}
  }
  function crimeKey(c, idx, target) { return c.id + ":" + idx + (target ? ":" + target : ""); }
  function crimeKeyFromArgs(args) {
    var c = crimeByIdSafe(args && args.crime);
    if (!c) return "";
    var extra = args.target || args.genre || args.game;
    if (args.row != null) extra = (extra || "") + ":" + args.row;
    return crimeKey(c, Number(args.sub) || 0, extra);
  }
  function crimeMoney(v) { return money(v); }
  function crimeRangeText(range) {
    if (!range || !(range[1] > 0)) return "";
    return money(range[0]) + " - " + money(range[1]);
  }
  /* Issue #148/#146/#147: every displayed nerve, money range, jail time,
     requirement and difficulty is read from crime_mechanics.js through these
     helpers. No screen file carries a fallback for any of them. */
  function crimeSubBy(c, name) {
    if (!c || !c.subcrimes) return null;
    for (var i = 0; i < c.subcrimes.length; i++) if (String(c.subcrimes[i].name).toLowerCase() === String(name).toLowerCase()) return c.subcrimes[i];
    return null;
  }
  function crimeSubIndex(c, name) {
    if (!c || !c.subcrimes) return -1;
    for (var i = 0; i < c.subcrimes.length; i++) if (String(c.subcrimes[i].name).toLowerCase() === String(name).toLowerCase()) return i;
    return -1;
  }
  function crimeReqItemNames(c, sub) {
    var req = sub && sub.requirement;
    if (!req) return [];
    if (req.type === "item" || req.type === "all") return (req.items || []).slice();
    return [];
  }
  function crimeReqLines(c, sub) {
    var req = sub && sub.requirement, lines = [];
    if (!req || req.type === "none" || req.type === "state") return lines;
    if (req.type === "crimeLevel") { lines.push("Requires crime level " + req.value); return lines; }
    if (req.type === "item" || req.type === "all") {
      if (req.type === "all" && req.level != null) lines.push("Requires crime level " + req.level);
      var items = req.items || [];
      for (var i = 0; i < items.length; i++) lines.push(items[i] + " required");
      var ed = req.education || [];
      for (var e = 0; e < ed.length; e++) lines.push(ed[e] + " module required");
      if (req.crew) lines.push("Requires a crew");
    }
    return lines;
  }
  function crimeSubNerve(sub) {
    return sub && sub.nerve != null ? sub.nerve : "";
  }
  function crimeSubRangeText(sub) {
    if (!sub || sub.moneyMin == null || sub.moneyMax == null) return "";
    return crimeRangeText([sub.moneyMin, sub.moneyMax]);
  }
  function crimeSubJailText(sub) {
    if (!sub || (sub.jailMin == null && sub.jailMax == null)) return "";
    if (sub.jailMin != null && sub.jailMax != null) return crimeFormatMins(sub.jailMin) + " - " + crimeFormatMins(sub.jailMax);
    if (sub.jailMin != null) return crimeFormatMins(sub.jailMin) + "+";
    return "up to " + crimeFormatMins(sub.jailMax);
  }
  function crimeSubDifficultyText(sub) {
    return sub && sub.difficulty != null ? String(sub.difficulty) : "";
  }
  function crimeButtonLabel(c, idx, sub, override) {
    var labels = {
      search_for_cash: "SEARCH",
      bootlegging: idx === 0 ? "COPY" : idx === 1 ? "SELL" : idx === 2 ? "SET UP ONLINE STORE" : "COLLECT",
      graffiti: "SPRAY", shoplifting: "SHOPLIFT", pickpocketing: "PICKPOCKET",
      card_skimming: idx === 0 ? "INSTALL" : idx === 1 ? "SELL" : "RECOVER",
      burglary: idx === 0 ? "SCOUT" : idx === 1 ? "FOCUSED SCOUT" : idx === 2 ? "CASE" : "BURGLARIZE",
      hustling: idx === 0 ? "GATHER" : "DEMO", disposal: "DISPOSE",
      cracking: idx === 0 ? "BRUTE-FORCE" : "CRACK", forgery: "DRAFT",
      scamming: idx === 0 ? "FARM" : "SPAM", arson: "BREACH"
    };
    if (override) return override;
    return labels[c.id] || "ATTEMPT";
  }
  function crimeResultHtml(r) {
    if (!r) return "";
    var ok = r.outcome === "success";
    var label = ok ? "SUCCESS" : "FAILED";
    var cls = ok ? "" : " fail";
    var moneyBit = ok && r.cash > 0 ? " » " + money(r.cash) : "";
    var lines = (r.lines || []).filter(function (l) { return !!l; }).map(function (l) { return esc(l); }).join("<br>");
    var stats = "";
    if (r.stats) {
      var st = r.stats;
      stats = '<div class="rf-cr-outcome">' +
        '<span><i>Successes</i><b>' + num(st.s || 0) + '</b></span>' +
        '<span><i>Fails</i><b>' + num(st.f || 0) + '</b></span>' +
        '<span><i>Critical fails</i><b>' + num(st.c || 0) + '</b></span>' +
        '<span><i>Nerve used</i><b>' + num(st.nerve || 0) + '</b></span>' +
        '<span><i>Enhancer</i><b>' + esc(st.enhancer || "None") + '</b></span>' +
        '<span><i>Total attempts</i><b>' + num(st.attempts || 0) + '</b></span>' +
      '</div>';
    }
    return '<div class="result rf-crime-result" data-crime-result-panel="1">' +
      '<button type="button" class="rx" data-crime-result-close="1" aria-label="Close result"><svg width="12" height="12" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<p class="story">' + lines + '</p>' +
      '<div class="rrule"></div>' +
      '<div class="rout"><span class="ok' + cls + '">' + label + moneyBit + '</span></div>' +
      stats +
    '</div>';
  }
  function crimePressButton(c, idx, sub, opts) {
    opts = opts || {};
    var key = opts.key || crimeKey(c, idx, opts.target);
    var cost = sub && sub.nerve != null ? sub.nerve : "";
    var arg = Object.assign({ crime: c.id, sub: opts.subIdx != null ? opts.subIdx : idx }, opts.args || {});
    if (opts.target) arg.target = opts.target;
    if (opts.game) arg.game = opts.game;
    if (opts.genre) arg.genre = opts.genre;
    var label = opts.label || crimeButtonLabel(c, idx, sub, opts.verb);
    var costTxt = opts.cost != null ? opts.cost : cost;
    var aria = opts.aria || (label + ", " + costTxt + " nerve");
    var inert = opts.inert || opts.disabled;
    var cls = "go rf-crime-go rf-crime-act rf-crime-btn hasng" + (inert ? " off" : "");
    var attrs = 'type="button" class="' + cls + '" data-action="crime" data-crime-press="1" data-crime-args=\'' + esc(JSON.stringify(arg)) + '\' aria-label="' + esc(aria) + '"';
    if (opts.title) attrs += ' title="' + esc(opts.title) + '"';
    if (opts.disabled) attrs += ' disabled';
    if (inert) attrs += ' aria-disabled="true"';
    return '<button ' + attrs + '><span class="t">' + esc(label) + '</span><span class="ng" aria-hidden="true">' + crimeNerveGlyph() + '</span><span class="n">' + esc(String(costTxt)) + '</span></button>';
  }
  function crimeLevelChip(level, title) {
    return '<span class="go lock rf-crime-levelchip rf-crime-lockchip" role="status" aria-label="Level ' + esc(level) + '" title="' + esc(title || ("Level " + level)) + '"><span class="padl">' + crimePadlock() + '</span><span class="lvchip">Level <b>' + esc(String(level)) + '</b></span></span>';
  }
  // Torn: SELL 5, FARM 8, BEGIN PROJECT 0.
  function crimeItemChip(text) {
    if (text.indexOf("required item") < 0) text = "You don't have the required item: " + text;
    return '<span class="go needitem rf-crime-missing" role="status" title="' + esc(text) + '" aria-label="' + esc(text) + '">' + crimeWarnGlyph() + '<span>' + esc(text) + '</span></span>';
  }
  function crimeMissingAction(c, idx, sub, opts, gate) {
    var msg = gate || opts.missing || "Required item missing";
    var btn = crimePressButton(c, idx, sub, Object.assign({}, opts, {
      key: opts.key || crimeKey(c, idx, opts.target), inert: true, disabled: true, title: msg, aria: msg
    }));
    return '<span class="rf-crime-missingact"><span class="rf-crime-actlock" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="9" width="12" height="8" rx="1"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9"/></svg></span>' + btn + '</span>';
  }
  function crimeNoEntryChip(label) {
    return '<span class="go rf-crime-noentry" role="status" aria-label="' + esc(label || "Closed today") + '" title="' + esc(label || "Closed today") + '">' + crimeNoEntry() + '</span>';
  }
  function crimeRowAction(s, C, c, idx, sub, opts) {
    opts = opts || {};
    var key = opts.key || crimeKey(c, idx, opts.target);
    if (opts.noEntry) return crimeNoEntryChip(opts.noEntryText);
    if (opts.lockedLevel) return crimeLevelChip(opts.lockedLevel, opts.lockTitle);
    if (opts.missing) return crimeMissingAction(c, idx, sub, opts, opts.missing);
    if (opts.inquire) {
      return '<button type="button" class="go rf-crime-go rf-crime-inquirebtn" data-crime-inquire="' + esc(opts.inquire) + '" aria-label="' + esc("Inquire about " + opts.inquire + " Arson job") + '"><span class="t">INQUIRE</span><span class="n">0</span></button>';
    }
    if (opts.confirm) {
      return '<span class="rf-crime-confirm"><button type="button" class="go rf-crime-go rf-crime-yes" data-crime-yes="1" aria-label="Yes"><span class="t">Yes</span></button>' +
        '<button type="button" class="go rf-crime-go rf-crime-no" data-crime-no="1" aria-label="No"><span class="t">No</span></button></span>';
    }
    var gate = opts.gate;
    if (gate) {
      var lv = /\b(?:crime level|Level)\s*(\d+)/i.exec(gate);
      if (lv) return crimeLevelChip(Number(lv[1]), gate);
      var it = /required item:\s*(.+)$/i.exec(gate);
      if (it) return crimeMissingAction(c, idx, sub, opts, gate);
    }
    var low = opts.lowNerve || (sub && (opts.cost != null ? opts.cost : sub.nerve || 0) > (s.player.nerve || 0));
    return crimePressButton(c, idx, sub, Object.assign({}, opts, { key: key, inert: low, title: low ? "You don't have enough nerve" : opts.title, aria: low ? "You don't have enough nerve" : opts.aria }));
  }
  function crimeReqHtml(name, iconName) {
    return crimeCell("item", '<span class="it" title="' + esc(name) + '">' + crimeIcon(iconName || "case", 15) + '<span class="itx" title="' + esc(name) + '">' + esc(name) + '</span></span>');
  }
  /* ===================== Issue #141: rebuilt crime screens ===================== */
  var GENRE_SLUGS = { action: "action", comedy: "comedy", drama: "drama", fantasy: "fantasy", horror: "horror", romance: "romance", thriller: "thriller", "sci-fi": "sci-fi", scifi: "sci-fi" };
  var GENRE_DISCS = { action: 1, comedy: 1, drama: 1, fantasy: 1, horror: 1, romance: 1, thriller: 1, "sci-fi": 1 };
  var GENRE_SHEET = false;
  var GENRE_FRAME = { action: 1, comedy: 2, drama: 3, fantasy: 4, horror: 5, romance: 6, thriller: 7, "sci-fi": 8, scifi: 8 };
  function genreDiscHtml(name, small) {
    var slug = GENRE_SLUGS[String(name || "").toLowerCase()] || "";
    var cls = small ? "rf-cr-grsm" : "rf-cr-grdisc";
    var frame = GENRE_FRAME[slug] || 0;
    if (frame && GENRE_SHEET) return '<i class="' + cls + ' rf-gdisc" style="--g:' + frame + '" aria-hidden="true"></i>';
    if (!slug) return "";
    return '<span class="' + cls + '"><img src="/assets/crimes/genres/' + slug + '.png" alt=""></span>';
  }
  var PORTRAIT_MAP = {
    "Businessman": "businessman", "Businesswoman": "businesswoman", "Classy Lady": "classy_lady",
    "Cyclist": "cyclist", "Drunk Man": "drunk_man", "Drunk Woman": "drunk_woman",
    "Elderly Man": "elderly_man", "Elderly Woman": "elderly_woman", "Gang Member": "gang_member",
    "Homeless Person": "homeless_person", "Jogger": "jogger", "Junkie": "junkie",
    "Laborer": "laborer", "Mobster": "mobster", "Police Officer": "police_officer",
    "Postal Worker": "postal_worker", "Rich Kid": "rich_kid", "Sex Worker": "sex_worker",
    "Student": "student", "Thug": "thug", "Young Man": "young_man", "Young Woman": "young_woman"
  };
  function portraitSlug(name) { return PORTRAIT_MAP[String(name || "")] || ""; }
  function portraitHtml(t) {
    var slug = portraitSlug(t && t.name);
    var src = slug ? "/assets/crimes/portraits/" + slug + ".jpg" : "/assets/crimes/crowd.jpg";
    return '<img class="rf-cr-portrait" data-portrait="' + esc(slug || "fallback") + '" src="' + esc(src) + '" alt="" width="40" height="40">';
  }
  var CRIME_SKILL_RAMP = ["#00ff2d", "#d4A800", "#d99e00", "#de9400", "#e48800", "#e97c00", "#ee6f00", "#f35f00", "#f74d00", "#fb3500", "#ff0000"];
  function crimeStageFor(level) {
    level = Math.max(1, Math.min(100, Number(level) || 1));
    return Math.max(1, Math.min(6, 1 + Math.floor((level - 1) / 17)));
  }
  function crimeSkillColor(level) {
    level = Math.max(1, Math.min(100, Number(level) || 1));
    return CRIME_SKILL_RAMP[Math.min(CRIME_SKILL_RAMP.length - 1, Math.round((level - 1) / 99 * (CRIME_SKILL_RAMP.length - 1)))];
  }
  function crimeSkeleton(n, rowClass) {
    var out = "";
    for (var i = 0; i < n; i++) {
      out += '<div class="' + (rowClass || "rf-crime-row rf-cr-skel") + '" data-crime="skeleton" aria-hidden="true">' +
        '<span class="rf-cr-skphoto"></span>' +
        '<span class="rf-cr-sktext"><i class="rf-cr-skbar a"></i><i class="rf-cr-skbar b"></i></span>' +
        '<span class="rf-cr-skcell"></span><span class="rf-cr-skcell"></span>' +
        '<span class="rf-cr-skbtn"></span>' +
      '</div>';
    }
    return out;
  }
  function crSec(cls, w, wm, html) {
    return '<span class="rf-cr-sec ' + cls + '" style="--w:' + w + 'px;--wm:' + wm + 'px">' + html + '</span>';
  }
  function crSep(wm) {
    return '<span class="rf-cr-sep" aria-hidden="true" style="--w:1px;--wm:' + (wm || 1) + 'px"></span>';
  }
  function crimeItemCell(name, icon, badge) {
    if (!name) return '<span class="rf-cr-itemcell is-empty" aria-hidden="true"></span>';
    return '<span class="rf-cr-itemcell" title="' + esc(name) + '">' +
      '<i class="rf-cr-itemicon" aria-hidden="true">' + crimeIcon(icon || "case", 14) + '</i>' +
      '<span class="rf-cr-itemname">' + esc(name) + '</span>' +
      (badge === false ? "" : '<span class="rf-cr-itembadge" aria-hidden="true">' + crimeWarnGlyph() + '</span>') +
    '</span>';
  }
  function crimeActButton(s, C, c, idx, sub, opts) {
    opts = opts || {};
    var key = opts.key || crimeKey(c, idx, opts.target);
    var cost = opts.cost != null ? opts.cost : (sub && sub.nerve != null ? sub.nerve : "");
    var arg = Object.assign({ crime: c.id, sub: opts.subIdx != null ? opts.subIdx : idx }, opts.args || {});
    if (opts.target) arg.target = opts.target;
    if (opts.game) arg.game = opts.game;
    if (opts.genre) arg.genre = opts.genre;
    var label = opts.label || crimeButtonLabel(c, idx, sub, opts.verb);
    var gate = opts.gate || "";
    var lv = /\b(?:crime level|Level)\s*(\d+)/i.exec(gate);
    if (opts.locked || (lv && !opts.noLock)) {
      var lockTxt = gate || (lv ? "Level " + lv[1] : "");
      return '<span class="rf-cr-lock" role="status" aria-label="' + esc(lockTxt) + '" title="' + esc(lockTxt) + '">' + crimePadlock() + '</span>';
    }
    var missing = opts.missing || (/required item/i.test(gate) ? gate : "");
    var low = opts.lowNerve || cost > (Number(s.player.nerve) || 0);
    var inert = !!(opts.inert || opts.disabled || missing || low);
    var title = opts.title || (missing ? missing : low ? "You don't have enough nerve" : "");
    var aria = opts.aria || (label + ", " + cost + " nerve");
    var attrs = 'type="button" class="rf-cr-btn' + (inert ? " is-off" : "") + '" data-action="crime" data-crime-press="1" data-crime-key="' + esc(key) + '" data-crime-args=\'' + esc(JSON.stringify(arg)) + '\' aria-label="' + esc(aria) + '"';
    if (title) attrs += ' title="' + esc(title) + '"';
    if (inert) attrs += ' disabled aria-disabled="true"';
    return '<button ' + attrs + '><span class="rf-cr-btn-g" aria-hidden="true">' + crimeIcon(opts.glyph || "check", 16) + '</span>' +
      '<span class="rf-cr-btn-t">' + esc(label) + '</span><span class="rf-cr-btn-n">' + esc(String(cost)) + '</span></button>';
  }
  function crimeRowBase(parts) {
    parts = parts || {};
    var cls = "rf-crime-row" + (parts.cls ? " " + parts.cls : "") + (parts.empty ? " is-empty" : "");
    var inner = "";
    if (!parts.empty) {
      if (parts.photo !== false) {
        var pw = parts.photoW != null ? parts.photoW : 100;
        var pwm = parts.photoWm != null ? parts.photoWm : 50;
        inner += '<span class="rf-cr-sec rf-cr-photo" style="--w:' + pw + 'px;--wm:' + pwm + 'px">' +
          (parts.photoHtml != null ? parts.photoHtml : '<img src="' + esc(parts.photoUrl || "") + '" alt="" style="object-position:' + esc(parts.photoPos || "50% 45%") + (parts.photoFilter ? ';filter:' + esc(parts.photoFilter) : '') + '">') +
        '</span>';
      }
      inner += (parts.sections || []).join("");
      if (parts.action != null) {
        var aw = parts.actionW != null ? parts.actionW : 120;
        var awm = parts.actionWm != null ? parts.actionWm : 70;
        inner += '<span class="rf-cr-sec rf-cr-action" style="--w:' + aw + 'px;--wm:' + awm + 'px">' + parts.action + '</span>';
      }
      if (parts.overlay) inner += parts.overlay;
    }
    var res = parts.result || "";
    return '<div class="rf-crime-rowwrap' + (res ? " is-open" : "") + '"' + (parts.targetId ? ' data-crime-target="' + esc(parts.targetId) + '"' : "") + ' data-crime-row="' + esc(parts.key || "") + '">' +
      '<div class="' + cls + '" data-crime="' + esc(parts.crime || "") + '">' + inner + '</div>' +
      res + (parts.below || "") +
    '</div>';
  }
  function crimeResultFor(key) {
    return crimeResult && crimeResult.key === key ? crimeResultHtml(crimeResult) : "";
  }
  function crimeCountersHtml(s, C, c) {
    var stats = tryCall(function () { return C.crimeStatsOf(s, c.id); }, { s: 0, f: 0, c: 0 }) || { s: 0, f: 0, c: 0 };
    return '<span class="rf-cr-counters" aria-label="Crime counters">' +
      '<span class="rf-cr-counter ok" title="Successes" aria-label="' + num(stats.s || 0) + ' Successes"><i aria-hidden="true">' + crimeIcon("check", 12) + '</i><b data-crime-counter="s">' + num(stats.s || 0) + '</b></span>' +
      '<span class="rf-cr-counter fail" title="Fails" aria-label="' + num(stats.f || 0) + ' Fails"><i aria-hidden="true">' + crimeIcon("cross", 12) + '</i><b data-crime-counter="f">' + num(stats.f || 0) + '</b></span>' +
      '<span class="rf-cr-counter crit" title="Critical fails" aria-label="' + num(stats.c || 0) + ' Critical fails"><i aria-hidden="true">' + crimeIcon("warn", 12) + '</i><b data-crime-counter="c">' + num(stats.c || 0) + '</b></span>' +
    '</span>';
  }
  function crimeTitleStrip(s, C, c) {
    return '<div class="rf-cr-titlebar" data-crime-titlebar="1">' +
      '<b class="rf-cr-titlename">' + esc(String(c.name || "")) + '</b>' +
      crimeCountersHtml(s, C, c) +
    '</div>';
  }
  function crimeBanner(s, C, c) {
    var p = s.player || {};
    var skill = Number(tryCall(function () { return C.crimeSkillOf(s, c.id); }, 0)) || 0;
    var isHdd = c.id === "bootlegging";
    var stage = C.stageFor ? C.stageFor(skill) : crimeStageFor(skill);
    var slug = String(c.id || "").replace(/_/g, "-");
    var slots = "";
    for (var i = 1; i <= 6; i++) {
      var cur = i === stage;
      var stageFile = "/assets/crimes/banner/" + slug + "/stage-" + i + ".webp";
      slots += '<span class="rf-cr-stage' + (cur ? " is-current" : "") + '" data-stage="' + i + '" data-stage-file="' + esc(stageFile) + '">' +
        '<img src="' + esc(stageFile) + '" alt="" draggable="false">' +
      '</span>';
    }
    var apps = "";
    if (c.id === "cracking") {
      var appList = ((C.data().CRIME_UI || {}).crackingApps) || ["My Computer", "VeilVPN", "Jobs", "Connect", "Terminal", "Netscan"];
      var appIcons = { "My Computer": "laptop", "VeilVPN": "case", "Jobs": "buildings", "Connect": "card", "Terminal": "pen", "Netscan": "phone" };
      apps = '<span class="rf-cr-apps" role="group" aria-label="Cracking applications">' + appList.map(function (nm) {
        return '<button type="button" class="rf-cr-app' + (crimeExtra.crackingApp === nm ? " is-on" : "") + '" data-crime-app="' + esc(nm) + '">' +
          '<i aria-hidden="true">' + crimeIcon(appIcons[nm] || "case", 22) + '</i><b>' + esc(nm) + '</b></button>';
      }).join("") + '</span>';
    }
    return '<div class="rf-cr-banner rf-crime-banner' + (isHdd ? " rf-hdd" : "") + (crimeStatsOpen ? " is-stats" : "") + '" data-crime-banner>' +
      '<button type="button" class="rf-cr-banner-toggle" data-crime-stats-toggle="1" aria-controls="crime-stats-panel" aria-expanded="' + (crimeStatsOpen ? "true" : "false") + '" aria-label="' + esc(c.name) + ' banner and statistics">' +
        (isHdd ? '<span class="rf-hdd-stage"><img class="rf-hdd-base" src="/assets/crimes/hdd-base.jpg" alt="Bootlegging"><img class="rf-hdd-platter" src="/assets/crimes/hdd-platter.png" alt=""><img class="rf-hdd-arm" src="/assets/crimes/hdd-arm.png" alt=""><img class="rf-hdd-glint" src="/assets/crimes/hdd-platter.png" alt=""></span>' : '<span class="rf-cr-stages">' + slots + '</span>') +
        crimeStatsPanelHtml(s, C, c) +
      '</button>' +
      '<button type="button" class="rf-cr-arrow l" data-crime-step="-1" aria-label="Previous crime"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.6 5.4L8 12l6.6 6.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<button type="button" class="rf-cr-arrow r" data-crime-step="1" aria-label="Next crime"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.4 5.4L16 12l-6.6 6.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      apps +
      '<span class="rf-cr-btab" aria-hidden="true"></span>' +
      '<span class="rf-cr-bexpand" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
    '</div>';
  }
  function crimeStar(n) {
    return '<span class="rf-cr-star"><svg width="25" height="25" viewBox="0 0 25 25" aria-hidden="true"><polygon points="12.5,1.8 15.6,8.7 23,9.6 17.5,14.8 19,22.2 12.5,18.4 6,22.2 7.5,14.8 2,9.6 9.4,8.7" fill="currentColor" stroke="#1a1714" stroke-width="0.8"/><text x="12.5" y="16" text-anchor="middle" font-family="Archivo,sans-serif" font-size="8" font-weight="700" fill="#1a1714">' + esc(String(n)) + '</text></svg></span>';
  }
  function crimeLevelStrip(s, C, c) {
    var raw = Number(tryCall(function () { return C.crimeSkillOf(s, c.id); }, 0)) || 0;
    raw = Math.max(0, Math.min(100, raw));
    var lvl = Math.max(1, Math.min(100, Math.floor(raw) || 1));
    var N = Math.max(1, Math.round(raw));
    var P = Math.round((raw - Math.floor(raw)) * 100);
    if (P >= 100) P = 0;
    var next = Math.min(100, lvl + 1);
    var col = crimeSkillColor(lvl);
    var aria = "Crime skill: " + N + " (" + P + "%)";
    return '<div class="rf-cr-level" role="img" aria-label="' + esc(aria) + '" title="' + esc(aria) + '" style="--cr-skill-color:' + col + '">' +
      '<span class="rf-cr-levelplate" aria-hidden="true"></span>' +
      '<span class="rf-cr-starslot l">' + crimeStar(lvl) + '</span>' +
      '<span class="rf-cr-starslot r">' + crimeStar(next) + '</span>' +
      '<span class="rf-cr-bar"><span class="rf-cr-track"><i class="rf-cr-fill" style="width:' + Math.round(raw * 100) / 100 + '%"></i></span>' +
        '<i class="rf-cr-div" style="left:25%"></i><i class="rf-cr-div" style="left:50%"></i><i class="rf-cr-div" style="left:75%"></i>' +
      '</span>' +
    '</div>';
  }
    function crimeHiddenNoticeHtml(s, C, c) {
    var hidden = 0;
    try { if (typeof C.hiddenJobs === "function") hidden = Number(C.hiddenJobs(s, c)) || 0; } catch (e) {}
    if (!(hidden > 0)) return "";
    return '<div class="rf-cr-notice" role="note">Some jobs are hidden until you increase your ' + esc(String(c.name || "")) + ' skill</div>';
  }
  var CRIME_PREVIEW_ICON = {
    search_for_cash: "trash", bootlegging: "disc", graffiti: "can", shoplifting: "bag",
    pickpocketing: "bag", card_skimming: "card", burglary: "house", hustling: "person",
    disposal: "bin", cracking: "laptop", forgery: "pen", scamming: "phone", arson: "flame"
  };
  function crimeNextPreview(C, c) {
    if (!c || c.id === "arson") return "";
    var list = (C && C.CRIMES) || [];
    if (!list.length) return "";
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i] === c || list[i].id === c.id) { idx = i; break; }
    if (idx < 0) return "";
    var next = list[(idx + 1) % list.length];
    if (!next) return "";
    var icon = CRIME_PREVIEW_ICON[next.id] || "case";
    var rows = "";
    for (var r = 0; r < 5; r++) {
      rows += '<div class="rf-cr-prevrow" data-crime-preview-row="1">' +
        '<span class="rf-cr-prevphoto" aria-hidden="true"></span>' +
        '<span class="rf-cr-prevtype" aria-hidden="true">' + crimeIcon(icon, 18) + '</span>' +
        '<span class="rf-cr-prevbars" aria-hidden="true"><i></i><i></i></span>' +
        '<span class="rf-cr-prevcell" aria-hidden="true"></span>' +
        '<span class="rf-cr-prevbtn" aria-hidden="true"></span>' +
      '</div>';
    }
    return '<div class="rf-cr-preview" data-crime-preview="' + esc(next.id) + '" aria-hidden="true" inert>' +
      '<div class="rf-cr-prevtitle" data-crime-preview-part="title">' +
        '<span class="rf-cr-prevname">' + esc(next.name) + '</span>' +
        '<span class="rf-cr-prevcounters" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '</div>' +
      '<div class="rf-cr-prevbanner" data-crime-preview-part="banner"><span class="rf-cr-prevart"></span><i class="rf-cr-prevarrow l"></i><i class="rf-cr-prevarrow r"></i></div>' +
      '<div class="rf-cr-prevlevel" data-crime-preview-part="level"><i></i></div>' +
      '<div class="rf-cr-prevrows" data-crime-preview-part="rows">' + rows + '</div>' +
    '</div>';
  }
  function crimeScreenShell(s, C, c, rowsHtml, extraClass) {
    var title = String(c.name || "");
    return '<div class="rf-cr-screen' + (extraClass ? " " + extraClass : "") + '" data-crime-screen="' + esc(c.id) + '">' +
      '<header class="rf-cr-head rf-crime-head">' +
        '<h2 class="rf-cr-title">' + esc(title) + '</h2>' +
        '<button type="button" class="rf-cr-back" data-crime-back="1" aria-label="Back to Hub">' +
          '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.6 5.4L8 12l6.6 6.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '<span>Back to Hub</span>' +
        '</button>' +
      '</header>' +
      '<div class="rf-cr-rule" aria-hidden="true"></div>' +
      crimeTitleStrip(s, C, c) +
      crimeBanner(s, C, c) +
      crimeLevelStrip(s, C, c) +
      '<div class="rf-cr-rows rf-crime-rows">' + rowsHtml + '</div>' +
      crimeHiddenNoticeHtml(s, C, c) +
      crimeNextPreview(C, c) +
    '</div>';
  }
  function crimeStatsExtraRows(s, C, c) {
    var p = s.player || {};
    var ledger = tryCall(function () { return C.crimeTotals(s, c.id); }, { cash: 0, items: 0 }) || { cash: 0, items: 0 };
    var extras = [];
    var i, a;
    function invRows() {
      var rows = [], inv = p.inventory || [];
      for (var k = 0; k < inv.length; k++) {
        var row = inv[k];
        if (!row || !row.id || !(Number(row.qty) > 0)) continue;
        var nm = String(row.id).replace(/_/g, " ");
        try { if (RC.items && RC.items.itemById) { var it = RC.items.itemById(row.id); if (it && it.name) nm = it.name; } } catch (e) {}
        rows.push([nm, num(row.qty)]);
      }
      return rows;
    }
    if (c.id === "search_for_cash") {
      extras.push(["Rotten items discovered", "0 / 7"]);
      for (i = 1; i < c.subcrimes.length; i++) {
        a = tryCall(function () { return C.approachStatsOf(s, c.id, i); }, { won: 0, attempts: 0 }) || { won: 0, attempts: 0 };
        var label = c.subcrimes[i].name.replace(/^Search\s+(the\s+)?/i, "").replace(/^./, function (ch) { return ch.toUpperCase(); }) + " searched";
        extras.push([label, num(a.attempts || 0)]);
      }
      extras.push(["Money found", money(Math.round(ledger.cash || 0))]);
      extras.push(["Total items found", num(ledger.items || 0)]);
      extras = extras.concat(invRows());
    } else if (c.id === "bootlegging") {
      a = tryCall(function () { return C.approachStatsOf(s, c.id, 0); }, { won: 0, attempts: 0 }) || { won: 0, attempts: 0 };
      extras.push(["Total DVDs copied", num(ledger.items || 0)]);
      extras.push(["Copy DVDs attempts", num(a.attempts || 0)]);
    } else if (c.id === "graffiti") {
      var best = 0, most = 0;
      for (var g in (p.graffiti || {})) {
        if (!Object.prototype.hasOwnProperty.call(p.graffiti, g)) continue;
        var tg = Number(p.graffiti[g].tags) || 0;
        if (tg > best) best = tg;
        most += tg;
      }
      a = tryCall(function () { return C.approachStatsOf(s, c.id, 0); }, { won: 0, attempts: 0 }) || { won: 0, attempts: 0 };
      extras.push(["East Side", num(a.attempts || 0)]);
      extras.push(["Most graffiti in one area", num(best)]);
      extras.push(["Most simultaneous graffiti", num(most)]);
    } else if (c.id === "shoplifting") {
      var noto = ((C.data().CRIME_UI || {}).shoplifting || {}).notoriety || [];
      var sumN = 0;
      for (i = 0; i < noto.length; i++) sumN += Number(noto[i]) || 0;
      extras.push(["Average notoriety", (noto.length ? (sumN / noto.length * 100) : 0).toFixed(2) + "%"]);
      for (i = 0; i < c.subcrimes.length; i++) {
        a = tryCall(function () { return C.approachStatsOf(s, c.id, i); }, { won: 0, attempts: 0 }) || { won: 0, attempts: 0 };
        extras.push([c.subcrimes[i].name, num(a.won || 0) + " / " + num(a.attempts || 0)]);
      }
      extras.push(["Total items stolen", num(ledger.items || 0)]);
      extras = extras.concat(invRows());
    } else if (c.id === "pickpocketing") {
      var wonAll = 0, attAll = 0;
      for (i = 0; i < c.subcrimes.length; i++) {
        a = tryCall(function () { return C.approachStatsOf(s, c.id, i); }, { won: 0, attempts: 0 }) || { won: 0, attempts: 0 };
        wonAll += Number(a.won) || 0; attAll += Number(a.attempts) || 0;
      }
      extras.push(["Total money stolen", money(Math.round(ledger.cash || 0))]);
      extras.push(["Targets pickpocketed", num(wonAll) + " / " + num(attAll)]);
      for (i = 0; i < c.subcrimes.length; i++) {
        var seenOne = !!(p.crimeUniques && p.crimeUniques.pickpocketing && p.crimeUniques.pickpocketing["t" + i]);
        extras.push([c.subcrimes[i].name, (seenOne ? 1 : 0) + " / 1"]);
      }
      extras.push(["Total items stolen", num(ledger.items || 0)]);
      extras = extras.concat(invRows());
    } else if (c.id === "burglary") {
      extras.push(["Distinct targets burgled", num(tryCall(function () { return C.approachStatsOf(s, c.id, 0).won; }, 0))]);
      extras.push(["Total items burgled", num(ledger.items || 0)]);
    } else if (c.id === "hustling") {
      a = tryCall(function () { return C.approachStatsOf(s, c.id, 0); }, { won: 0, attempts: 0 }) || { won: 0, attempts: 0 };
      extras.push(["Audience gather attempts", num(a.attempts || 0)]);
    } else if (c.id === "scamming") {
      extras.push(["Money rewarded", money(Math.round(ledger.cash || 0))]);
    } else if (c.id === "arson") {
      var inq = 0, breached = 0;
      for (var k in (crimeExtra.arsonInquired || {})) if (Object.prototype.hasOwnProperty.call(crimeExtra.arsonInquired, k)) inq++;
      if (crimeInquired && crimeInquired.target && !(crimeExtra.arsonInquired || {})[crimeInquired.target]) inq++;
      a = tryCall(function () { return C.approachStatsOf(s, c.id, 0); }, { won: 0, attempts: 0 }) || { won: 0, attempts: 0 };
      breached = Number(a.won) || 0;
      extras.push(["Targets Inquired", num(inq)]);
      extras.push(["Targets Breached", num(breached)]);
    }
    return extras;
  }
  function crimeStatsPanelHtml(s, C, c) {
    var st = tryCall(function () { return C.crimeStatsOf(s, c.id); }, { s: 0, f: 0, c: 0, attempts: 0 }) || { s: 0, f: 0, c: 0, attempts: 0 };
    var enh = ((C.data().ENHANCERS || {})[c.id]) || String(c.enhancer || "").replace(/^'|'$/g, "");
    var skill = Number(tryCall(function () { return C.crimeSkillOf(s, c.id); }, 0)) || 0;
    var bonus = Math.round((tryCall(function () { return C.progressionBonus(s, c); }, 0) || 0) * 100);
    var seen = 0;
    try { seen = Object.keys((s.player.crimeUniques && s.player.crimeUniques[c.id]) || {}).length; } catch (e) {}
    var total = c.uniqueOutcomes || (c.subcrimes || []).length || 1;
    var rows = [
      ["Skill", skill.toFixed(2)],
      ["Crime type", c.category || ""],
      ["Progression bonus", "+" + bonus + "%"],
      ["Enhancer", enh || "None"],
      ["Total attempts", num(st.attempts || 0)],
      ["Successes", num(st.s || 0)],
      ["Fails", num(st.f || 0)],
      ["Critical fails", num(st.c || 0)],
      ["Unique outcomes", num(seen) + " / " + num(total)]
    ].concat(crimeStatsExtraRows(s, C, c));
    var body = rows.map(function (r) {
      return '<span class="rf-cr-statrow"><span class="rf-cr-statlabel">' + esc(String(r[0])) + '</span><span class="rf-cr-statcolon">:</span><span class="rf-cr-statvalue">' + esc(String(r[1])) + '</span></span>';
    }).join("");
    return '<span id="crime-stats-panel" class="rf-cr-statspanel' + (crimeStatsOpen ? " is-open" : "") + '" aria-label="Crime statistics" role="region">' + body + '</span>';
  }
  function crimeRowsSearch(s, C, c) {
    var dayLetters = ["m", "t", "w", "t", "f", "s", "s"];
    var out = [];
    function densityBar(i) {
      var dense = tryCall(function () { return C.searchDenseDay ? C.searchDenseDay(s, c, i) : null; }, null);
      var di = dense && dense.index != null ? Number(dense.index) : -1;
      var label = di >= 0 ? ("Dense day: " + dense.day) : "No dense day";
      var cells = "", letters = "";
      for (var d = 0; d < 7; d++) {
        var on = d === di;
        cells += '<i class="rf-cr-dseg' + (on ? " is-on" : "") + '"></i>';
        letters += '<b class="' + (on ? "is-on" : "") + '">' + dayLetters[d] + '</b>';
      }
      return '<span class="rf-cr-densitybox" title="' + esc(label) + '" aria-label="' + esc(label) + '">' +
        '<span class="rf-cr-densitybar"><span class="rf-cr-densitytrack">' + cells + '</span></span>' +
        '<span class="rf-cr-densitydays">' + letters + '</span>' +
      '</span>';
    }
    for (var i = 0; i < c.subcrimes.length; i++) {
      var sub = c.subcrimes[i];
      var gate = tryCall(function () { return C.crimeGate(s, c, sub, {}); }, "") || "";
      var reqName = crimeReqItemNames(c, sub).join(" / ");
      var key = crimeKey(c, i);
      var titleSec = crSec("rf-cr-title rf-cr-searchtitle", 491, 208,
        '<span class="rf-cr-searchname"><b class="rf-cr-name">' + esc(sub.name) + '</b></span>' + densityBar(i));
      var itemSec = crSec("rf-cr-item", 80, 48, crimeItemCell(reqName, i === 3 ? "cone" : i === 4 ? "seal" : i === 5 ? "fountain" : "trash"));
      var act = crimeActButton(s, C, c, i, sub, { key: key, gate: gate, glyph: i === 0 ? "trash" : i === 1 ? "waves" : i === 2 ? "bin" : i === 3 ? "cone" : i === 4 ? "seal" : "fountain", label: "Search", aria: "Search, " + sub.nerve + " nerve" });
      out.push(crimeRowBase({ crime: c.id, key: key, photoUrl: crimeThumb(c, i), sections: [titleSec, itemSec], action: act, actionW: 110, actionWm: 70, result: crimeResultFor(key) }));
    }
    return out.join("");
  }
  /* Issue #142 items 5 and 10: Bootlegging rebuilt from scratch. One action
     control per row, no column headers, icon-only item cells, genre disc in
     the genre cell, and the circular-arrow glyph on the phone copy button. */
  function genreStripHtml(s, C, c, currentGenre) {
    var p = s.player || {};
    var ui = C.data().CRIME_UI || {};
    var genres = (ui.bootlegging && ui.bootlegging.genres) || ["Action", "Comedy", "Drama", "Fantasy", "Horror", "Romance", "Thriller", "Sci-Fi"];
    var at = now();
    var jobs = (p.crimeJobs || []).filter(function (j) { return j && j.crime === "bootlegging" && j.finishes > at; });
    var out = '<div class="rf-cr-genrestock" data-crime-genrestock="1" role="list" aria-label="Genres">';
    for (var i = 0; i < genres.length; i++) {
      var g = genres[i];
      var n = Number((p.crimeStock && p.crimeStock[g]) || 0) || 0;
      var q = 0;
      for (var j = 0; j < jobs.length; j++) if (String(jobs[j].genre) === g) q += Number(jobs[j].count) || 0;
      out += '<span class="rf-cr-gr' + (g === currentGenre ? " is-on" : "") + '" role="listitem">' +
        '<b class="rf-cr-grname">' + esc(g) + '</b>' +
        genreDiscHtml(g) +
        '<span class="rf-cr-grq">' + num(q) + ' queued</span>' +
        '<span class="rf-cr-grbar" aria-hidden="true"><i style="width:' + (q > 0 ? "100%" : "0") + '"></i></span>' +
        '<b class="rf-cr-grnum">' + num(n) + '</b>' +
      '</span>';
    }
    return out + '</div>';
  }
  function crimeRowsBootlegging(s, C, c) {
    var p = s.player || {};
    var ui = C.data().CRIME_UI || {};
    var genres = (ui.bootlegging && ui.bootlegging.genres) || ["Action", "Comedy", "Drama", "Fantasy", "Horror", "Romance", "Thriller", "Sci-Fi"];
    if (genres.indexOf(crimeExtra.genre) < 0) crimeExtra.genre = genres[0] || "Action";
    var genre = crimeExtra.genre;
    var at = now();
    var jobs = (p.crimeJobs || []).filter(function (j) { return j && j.crime === "bootlegging" && j.finishes > at; });
    var total = 0, qEnd = 0;
    for (var j = 0; j < jobs.length; j++) {
      total += Number(jobs[j].count) || 0;
      if (jobs[j].finishes > qEnd) qEnd = jobs[j].finishes;
    }
    var left = jobs.length ? Math.max(0, qEnd - at) : 0;
    var copying = !!(jobs.length && left > 0);
    var stock = Number((p.crimeStock && p.crimeStock[genre]) || 0) || 0;
    var genreOpts = genres.map(function (x) { return '<option' + (x === genre ? " selected" : "") + ' value="' + esc(x) + '">' + esc(x) + '</option>'; }).join("");
    var warehouse = "/assets/crimes/warehouse.jpg";
    var copyTitle = crSec("rf-cr-title rf-cr-boottitle", 262, 58,
      '<span class="rf-cr-name-full">Copy DVDs</span><span class="rf-cr-name-short">Copy</span>');
    var genreSec = crSec("rf-cr-genre", 99, 45,
      '<label class="rf-cr-genrepick" title="' + esc("Genre: " + genre) + '"><span class="rf-cr-genrename">' + esc(genre) + '</span>' + genreDiscHtml(genre, true) +
      '<select class="rf-cr-genresel" data-crime-extra="genre" data-genre-opts="' + esc(JSON.stringify(genres)) + '" aria-label="Genre">' + genreOpts + '</select></label>');
    var queueHtml = copying
      ? '<span class="rf-cr-qbox"><span data-crime-copytimer="' + esc(genre) + '">' + esc(crimeFormatSecs(left)) + '</span></span>'
      : '<span class="rf-cr-qbox"><span data-crime-idle="1">Idle</span></span>';
    var queueSec = crSec("rf-cr-queue", 55, 55, queueHtml);
    var itemsSec = crSec("rf-cr-items rf-cr-bootitems", 145, 96,
      '<span class="rf-cr-itemcell rf-cr-bootcell" title="Blank DVDs" aria-label="Blank DVDs"><i class="rf-cr-itemicon" aria-hidden="true">' + crimeIcon("disc", 16) + '</i></span>' +
      '<span class="rf-cr-itemcell rf-cr-bootcell rf-cr-dvdcount" data-crime-stock-genre="' + esc(genre) + '" data-crime-stock="' + num(stock) + '" title="' + esc("DVDs in stock (" + genre + "): " + num(stock)) + '" aria-label="' + esc("DVDs in stock (" + genre + "): " + num(stock)) + '"><i class="rf-cr-itemicon" aria-hidden="true">' + crimeIcon("disc", 16) + '</i><b class="rf-cr-stocknum">' + num(stock) + '</b></span>');
    var subCopy = crimeSubBy(c, "Copy DVDs"), subSell = crimeSubBy(c, "Sell Counterfeit DVDs"), subStore = crimeSubBy(c, "Set Up Online Store");
    var copyGate = tryCall(function () { return C.crimeGate(s, c, subCopy, {}); }, "") || "";
    var copyAct;
    if (copying) {
      copyAct = '<span class="rf-cr-copying" data-crime-copylabel="' + esc(genre) + '">' + num(total) + ' copying</span>' +
        '<span class="rf-cr-copyq" data-crime-copyq="1">Queued for copying: ' + num(total) + '</span>';
    } else {
      copyAct = crimeActButton(s, C, c, 0, subCopy, { key: crimeKey(c, 0, genre), genre: genre, gate: copyGate, label: "Copy", cost: crimeSubNerve(subCopy), glyph: "copy" });
    }
    var rows = crimeRowBase({
      crime: c.id, key: crimeKey(c, 0, genre), cls: "rf-cr-bootcopy", photoUrl: warehouse,
      sections: [copyTitle, genreSec, crSep(1), queueSec, crSep(1), itemsSec, crSep(1)],
      action: copyAct, actionW: 120, actionWm: 70, result: crimeResultFor(crimeKey(c, 0, genre))
    });
    var sKey = crimeKey(c, 1, genre);
    var sellGate = tryCall(function () { return C.crimeGate(s, c, subSell, {}); }, "") || "";
    var sellAct = crimeActButton(s, C, c, 1, subSell, { key: sKey, genre: genre, gate: sellGate, label: "Sell", cost: crimeSubNerve(subSell), glyph: "shop" });
    rows += crimeRowBase({
      crime: c.id, key: sKey, photoUrl: warehouse,
      sections: [crSec("rf-cr-title", 560, 252, '<span class="rf-cr-titlebox"><b class="rf-cr-name">Sell Counterfeit DVDs</b></span>')],
      action: sellAct, actionW: 120, actionWm: 70, result: crimeResultFor(sKey)
    });
    var uKey = crimeKey(c, 2);
    var uGate = tryCall(function () { return C.crimeGate(s, c, subStore, {}); }, "") || "";
    var uAct = crimeActButton(s, C, c, 2, subStore, { key: uKey, gate: uGate, label: "Set Up", cost: crimeSubNerve(subStore), glyph: "laptop" });
    rows += crimeRowBase({
      crime: c.id, key: uKey, photoUrl: warehouse,
      sections: [crSec("rf-cr-title", 560, 252, '<span class="rf-cr-titlebox' + (/crime level|required item/i.test(uGate) ? " is-dim" : "") + '"><b class="rf-cr-name">Set Up Online Store</b></span>')],
      action: uAct, actionW: 120, actionWm: 70, result: crimeResultFor(uKey)
    });
    rows += '<div class="rf-cr-emptyrow" data-crime="bootlegging" aria-hidden="true"></div>';
    rows += genreStripHtml(s, C, c, genre);
    return rows;
  }
  function crimeRowsGraffiti(s, C, c) {
    var p = s.player || {};
    var ui = C.data().CRIME_UI || {};
    var pctMap = ui.graffitiPct || {};
    var paints = ui.sprayPaints || ["Black", "Red", "Pink", "Purple", "Blue", "Green", "White", "Orange"];
    if (paints.indexOf(crimeExtra.paint) < 0) crimeExtra.paint = paints[0];
    var out = [];
    for (var i = 0; i < c.subcrimes.length; i++) {
      var sub = c.subcrimes[i];
      var gd = (p.graffiti && p.graffiti[sub.name]) || { tags: 0, rep: 0 };
      var gate = tryCall(function () { return C.crimeGate(s, c, sub, {}); }, "") || "";
      var key = crimeKey(c, i);
      var pct = pctMap[sub.name] != null ? pctMap[sub.name] : (i % 3 === 0 ? 78 : 100);
      var titleSec = crSec("rf-cr-title rf-cr-grafftitle", 444, 148,
        '<span class="rf-cr-grafftext"><b class="rf-cr-name">' + esc(sub.name) + '</b><span class="rf-cr-tagline">' + num(gd.tags || 0) + ' active tag' + ((Number(gd.tags) || 0) === 1 ? "" : "s") + '</span></span>' +
        '<span class="rf-cr-rep" title="Reputation" aria-label="Reputation">' + crimeIcon("buildings", 40) + '</span>');
      var canSec = crSec("rf-cr-spray", 118, 108,
        '<button type="button" class="rf-cr-spraybtn" data-crime-spray="1" aria-label="' + esc("Spray paint " + crimeExtra.paint + ", " + pct + "% left") + '">' +
          '<span class="rf-cr-cancell"><i class="rf-cr-canfill" style="width:' + pct + '%"></i><i class="rf-cr-canicon" aria-hidden="true">' + crimeIcon("can", 15) + '</i></span>' +
          '<span class="rf-cr-canpct">' + pct + '%</span>' +
        '</button>');
      var locked = /crime level/i.test(gate);
      var act = crimeActButton(s, C, c, i, sub, { key: key, gate: gate, label: "Spray", cost: sub.nerve, glyph: "can" });
      out.push(crimeRowBase({
        crime: c.id, key: key, cls: locked ? "is-locked" : "", photoUrl: crimeAsset("graffiti"),
        photoFilter: "sepia(.45) saturate(.8) contrast(1.04) hue-rotate(" + (i * 51) + "deg)",
        sections: [titleSec, canSec], action: act, actionW: 120, actionWm: 70, result: crimeResultFor(key)
      }));
    }
    return out.join("");
  }
  function crimeRowsShoplifting(s, C, c) {
    var ui = C.data().CRIME_UI || {};
    var shopUi = ui.shoplifting || {};
    var noto = shopUi.notoriety || [0.18, 0.35, 0.42, 0.66, 0.28, 0.52, 0.74, 0.58];
    var secMap = shopUi.security || {};
    var out = [];
    for (var i = 0; i < c.subcrimes.length; i++) {
      var sub = c.subcrimes[i];
      var gate = tryCall(function () { return C.crimeGate(s, c, sub, {}); }, "") || "";
      var key = crimeKey(c, i);
      var pct = Math.max(0, Math.min(100, Math.round((Number(noto[i]) || 0) * 100)));
      var notoDesk = '<span class="rf-cr-notobar" role="img" aria-label="Notoriety ' + pct + '%" title="Notoriety ' + pct + '%">' +
        '<span class="rf-cr-notofill" style="width:' + pct + '%"></span><b class="rf-cr-notomark" style="left:' + pct + '%"></b></span>';
      var notoMob = '<span class="rf-cr-notobar-m" role="img" aria-label="Notoriety ' + pct + '%"><span class="rf-cr-notomtrack"><i style="width:' + pct + '%"></i></span></span>';
      var titleSec = crSec("rf-cr-title rf-cr-shoptitle", 293, 168,
        '<span class="rf-cr-titlebox"><b class="rf-cr-name">' + esc(sub.name) + '</b>' + notoMob + '</span>');
      var notoSec = crSec("rf-cr-noto rf-cr-deskonly", 170, 0, notoDesk);
      var secState = secMap[sub.name] || "guards";
      var secSec = crSec("rf-cr-security", 98, 88,
        '<span class="rf-cr-secicon' + (secState === "green" ? " is-green" : "") + '" title="Security camera"><i aria-hidden="true">' + crimeIcon("camera", 17) + '</i></span>' +
        '<span class="rf-cr-secicon" title="Security guard"><i aria-hidden="true">' + crimeIcon("person", 17) + '</i></span>');
      var closed = /closed today/i.test(gate);
      var act = crimeActButton(s, C, c, i, sub, {
        key: key, label: "Shoplift", cost: sub.nerve, glyph: "bag",
        disabled: closed, title: closed ? "This shop is closed today" : "", gate: /crime level/i.test(gate) ? gate : ""
      });
      out.push(crimeRowBase({
        crime: c.id, key: key, photoUrl: crimeAsset("shop"), photoPos: ((i * 13) % 80) + "% 50%", cls: closed ? "is-dim" : "",
        sections: [titleSec, notoSec, secSec], action: act, actionW: 120, actionWm: 70, result: crimeResultFor(key)
      }));
    }
    return out.join("");
  }
  function crimePickRow(s, C, c, t) {
    var p = s.player || {};
    var key = crimeKey(c, t.index, t.id);
    var seen = !!(p.crimeUniques && p.crimeUniques.pickpocketing && p.crimeUniques.pickpocketing["t" + t.index]);
    var ring = Math.round((t.ring || 0) * 1000) / 1000;
    var personSec = crSec("rf-cr-pkperson", 549, 256,
      '<span class="rf-cr-pkmeta">' +
        '<b class="rf-cr-pkname">' + esc(t.name) + '</b>' +
        '<span class="rf-cr-pkprops">' + esc(t.build + " " + t.height + " " + t.weight) + '</span>' +
        '<span class="rf-cr-pkactivity">' + esc(t.activity) + '</span>' +
      '</span>' +
      '<span class="rf-cr-pkring" data-crime-ring="' + esc(t.id) + '" style="--p:' + ring + '" role="img" aria-label="Target timer"><canvas width="34" height="34" aria-hidden="true"></canvas><i class="rf-cr-ringfill"></i>' + crimeIcon("clock", 15) + '</span>' +
      '<span class="rf-cr-pkclock" data-crime-countdown="' + esc(t.id) + '"><canvas width="80" height="26" aria-hidden="true"></canvas><span class="rf-cr-pkclocktxt">' + esc(crimeFormatSecs(t.leftMs)) + '</span></span>');
    var stars = "";
    for (var st = 0; st < 5; st++) stars += '<i class="' + (seen ? "is-on" : "") + '"></i>';
    var act;
    if (t.lost) {
      act = '<button type="button" class="rf-cr-btn rf-cr-loss is-off" aria-disabled="true" disabled title="You have lost the target"><span class="rf-cr-btn-g" aria-hidden="true">' + crimeIcon("warn", 16) + '</span><span class="rf-cr-btn-t">You have lost the target</span></button>' +
        '<span class="rf-cr-starstrip" aria-label="Unique outcome ' + (seen ? "collected" : "not collected") + '">' + stars + '</span>';
    } else {
      var pkSub = c.subcrimes[t.index];
      var pkCost = crimeSubNerve(pkSub);
      var low = pkCost > (Number(p.nerve) || 0);
      act = crimeActButton(s, C, c, t.index, pkSub, {
        key: key, target: t.id, subIdx: t.index, genre: undefined, game: undefined, label: "Pickpocket", cost: pkCost, glyph: "bag",
        lowNerve: low, aria: "Pickpocket, " + pkCost + " nerve" + (seen ? "" : ", 1 unique outcome")
      }) + '<span class="rf-cr-starstrip' + (seen ? " is-seen" : "") + '" aria-label="Unique outcome ' + (seen ? "collected" : "not collected") + '">' + stars + '</span>';
    }
    return crimeRowBase({
      crime: c.id, key: key, targetId: t.id, cls: "rf-cr-pkrow" + (t.lost ? " is-lost" : ""),
      photo: true, photoW: 100, photoWm: 50, photoHtml: portraitHtml(t),
      sections: [personSec], action: act, actionW: 135, actionWm: 70, result: crimeResultFor(key)
    });
  }
  function crimeRowsPickpocketing(s, C, c) {
    var live = tryCall(function () { return C.livePickpockets(s); }, []) || [];
    var out = [];
    for (var i = 0; i < live.length; i++) out.push(crimePickRow(s, C, c, live[i]));
    return out.join("");
  }
  function crimeRowsCard(s, C, c) {
    var p = s.player || {};
    var installs = (c.subcrimes || []).filter(function (x) { return x.name.indexOf("Install ") === 0; });
    var recovers = (c.subcrimes || []).filter(function (x) { return x.name.indexOf("Recover ") === 0; });
    var sellSub = crimeSubBy(c, "Sell Card Details");
    if (!installs.length) installs = (c.subcrimes || []).slice(0, 1);
    var sel = crimeExtra.location || (installs[0] && installs[0].location) || "";
    var installSub = installs[0];
    for (var li = 0; li < installs.length; li++) if (installs[li].location === sel) installSub = installs[li];
    var locOpts = installs.map(function (sub) { return '<option' + (sub.location === sel ? " selected" : "") + ' value="' + esc(sub.location) + '">' + esc(sub.location) + '</option>'; }).join("");
    var locSel = function (cls) {
      return '<select class="rf-cr-select ' + cls + '" data-crime-extra="location" aria-label="Location">' + locOpts + '</select>';
    };
    var out = [];
    var k0 = crimeKey(c, 0);
    var gate0 = tryCall(function () { return C.crimeGate(s, c, installSub, { location: sel }); }, "") || "";
    var title0 = crSec("rf-cr-title rf-cr-cardtitle", 236, 175,
      '<span class="rf-cr-titlebox"><b class="rf-cr-name rf-cr-deskonly-inline">Install Skimmer</b>' +
      '<span class="rf-cr-mobonly rf-cr-mobselect">' + locSel("rf-cr-select-m") + '</span></span>');
    var loc0 = crSec("rf-cr-location rf-cr-deskonly", 180, 0, locSel("rf-cr-locsel"));
    var reqItems0 = crimeReqItemNames(c, installSub);
    var items0 = crSec("rf-cr-items", 145, 91, crimeItemCell(reqItems0[0] || "", "camera") + crimeItemCell(reqItems0[1] || "", "card"));
    var act0 = crimeActButton(s, C, c, crimeSubIndex(c, installSub.name), installSub, { key: k0, args: { location: sel }, gate: gate0, label: "Install", cost: installSub.nerve, glyph: "card" });
    out.push(crimeRowBase({ crime: c.id, key: k0, photoUrl: crimeAsset("atm"), sections: [title0, loc0, items0], action: act0, actionW: 120, actionWm: 70, result: crimeResultFor(k0) }));
    var k1 = crimeKey(c, 1);
    var details = 0;
    for (var i = 0; i < (p.crimeSites || []).length; i++) details += Number(p.crimeSites[i].details) || 0;
    var title1 = crSec("rf-cr-title", 236, 175, '<span class="rf-cr-titlebox"><b class="rf-cr-name">Sell Card Details</b></span>');
    var loc1 = crSec("rf-cr-location rf-cr-deskonly", 180, 0, '<span class="rf-cr-muted">' + num((p.crimeSites || []).length) + ' skimmer' + ((p.crimeSites || []).length === 1 ? "" : "s") + '</span>');
    var items1 = crSec("rf-cr-items", 145, 91, '<span class="rf-cr-valcell">' + num(details) + ' Card Details</span>');
    var gate1 = tryCall(function () { return C.crimeGate(s, c, sellSub, {}); }, "") || "";
    var act1 = crimeActButton(s, C, c, crimeSubIndex(c, "Sell Card Details"), sellSub, { key: k1, gate: gate1, label: "Sell", cost: crimeSubNerve(sellSub), glyph: "card" });
    out.push(crimeRowBase({ crime: c.id, key: k1, photoUrl: crimeAsset("atm"), sections: [title1, loc1, items1], action: act1, actionW: 120, actionWm: 70, result: crimeResultFor(k1) }));
    if ((p.crimeSites || []).length) {
      var siteLoc = p.crimeSites[0].location || sel;
      var recSub = recovers[0];
      for (var ri = 0; ri < recovers.length; ri++) if (recovers[ri].location === siteLoc) recSub = recovers[ri];
      var k2 = crimeKey(c, 2);
      var title2 = crSec("rf-cr-title", 236, 175, '<span class="rf-cr-titlebox"><b class="rf-cr-name">Recover Skimmer</b></span>');
      var loc2 = crSec("rf-cr-location rf-cr-deskonly", 180, 0, '<span class="rf-cr-muted">' + num((p.crimeSites || []).length) + ' installed</span>');
      var items2 = crSec("rf-cr-items", 145, 91, '<span class="rf-cr-valcell">' + num((p.crimeSites || []).length) + ' site' + ((p.crimeSites || []).length === 1 ? "" : "s") + '</span>');
      var act2 = crimeActButton(s, C, c, crimeSubIndex(c, recSub.name), recSub, { key: k2, label: "Recover", cost: crimeSubNerve(recSub), glyph: "card", args: { location: siteLoc } });
      out.push(crimeRowBase({ crime: c.id, key: k2, photoUrl: crimeAsset("atm"), sections: [title2, loc2, items2], action: act2, actionW: 120, actionWm: 70, result: crimeResultFor(k2) }));
    }
    return out.join("");
  }
  function crimeRowsBurglary(s, C, c) {
    var cats = ["Residential", "Commercial", "Industrial"];
    var glyphs = ["house", "shop", "garage"];
    var catIdx = Math.max(0, Math.min(2, Number(crimeExtra.burglaryCat) || 0));
    var realTargets = (c.targets || []).filter(function (t) { return t && !t.marker; });
    var allLocs = [];
    for (var u = 0; u < (c.subcrimes || []).length; u++) {
      var nm = c.subcrimes[u].name;
      if (/ - Burgle$/.test(nm)) { var ln = nm.replace(/ - Burgle$/, ""); if (allLocs.indexOf(ln) < 0) allLocs.push(ln); }
    }
    var resid = realTargets.map(function (t) { return t.name; });
    var others = allLocs.filter(function (n) { return resid.indexOf(n) < 0; });
    var half = Math.ceil(others.length / 2);
    var propLists = { 0: resid, 1: others.slice(0, half), 2: others.slice(half) };
    var props = propLists[catIdx] || [];
    var sel = crimeExtra.property || ("Any " + cats[catIdx]);
    var opts = '<option value="">' + esc("Any " + cats[catIdx]) + '</option>';
    for (var i = 0; i < props.length; i++) {
      opts += '<option' + (sel === props[i] ? " selected" : "") + ' value="' + esc(props[i]) + '">' + esc(props[i]) + '</option>';
    }
    var catBtns = cats.map(function (nm, idx) {
      return '<button type="button" class="rf-cr-catbtn' + (idx === catIdx ? " is-on" : "") + '" data-crime-bcat="' + idx + '" aria-label="' + esc(nm + " properties") + '" title="' + esc(nm + " properties") + '" aria-pressed="' + (idx === catIdx ? "true" : "false") + '">' + crimeIcon(glyphs[idx], 15) + '</button>';
    }).join("");
    var titleSec = crSec("rf-cr-title rf-cr-burgtitle rf-cr-deskonly", 106, 0, '<span class="rf-cr-titlebox"><b class="rf-cr-name">Scout for targets</b></span>');
    var catSec = crSec("rf-cr-cats", 432, 256,
      '<span class="rf-cr-titlebox rf-cr-burgmobiletitle rf-cr-mobonly"><b class="rf-cr-name">Scout for targets</b></span>' +
      '<span class="rf-cr-catgroup">' + catBtns + '</span>' +
      '<select class="rf-cr-select rf-cr-catsel" data-crime-extra="property" aria-label="Property type">' + opts + '</select>');
    var sub = crimeSubBy(c, "Residential targets") || c.subcrimes[0];
    var subIdx = crimeSubIndex(c, sub.name);
    var key = crimeKey(c, subIdx);
    var gate = tryCall(function () { return C.crimeGate(s, c, sub, {}); }, "") || "";
    var act = crimeActButton(s, C, c, subIdx, sub, { key: key, gate: gate, label: "Scout", cost: sub.nerve, glyph: "house" });
    return crimeRowBase({ crime: c.id, key: key, photoUrl: crimeThumb(c, 0), sections: [titleSec, catSec], action: act, actionW: 145, actionWm: 70, result: crimeResultFor(key) });
  }
  function crimeRowsHustling(s, C, c) {
    var p = s.player || {};
    var h = p.hustle || { audience: 0, until: 0 };
    var aud = (h.until || 0) > now() ? Number(h.audience) || 0 : 0;
    var ui = C.data().CRIME_UI || {};
    var out = [];
    var audSub = crimeSubBy(c, "Audience") || c.subcrimes[0];
    var audIdx = crimeSubIndex(c, audSub.name);
    var keyA = crimeKey(c, audIdx);
    var gateA = tryCall(function () { return C.crimeGate(s, c, audSub, {}); }, "") || "";
    var actA = crimeActButton(s, C, c, audIdx, audSub, { key: keyA, gate: gateA, label: "Gather", cost: audSub.nerve, glyph: "person" });
    out.push(crimeRowBase({
      crime: c.id, key: keyA, photoUrl: crimeAsset("crowd"),
      sections: [
        crSec("rf-cr-title", 163, 60, '<span class="rf-cr-titlebox"><b class="rf-cr-name">Audience</b></span>'),
        crSec("rf-cr-value", 374, 196, '<span class="rf-cr-val">' + (aud > 0 ? "Audience " + num(aud) : "No audience") + '</span>')
      ],
      action: actA, actionW: 145, actionWm: 70, result: crimeResultFor(keyA)
    }));
    var games = ui.hustleGames || ["Cornhole", "Snail Racing", "Find the Lady", "Shell Game"];
    for (var i = 0; i < games.length; i++) {
      var gameSub = null;
      for (var gs = 0; gs < c.subcrimes.length; gs++) {
        if (c.subcrimes[gs].game === games[i]) {
          if (!gameSub || / - Win$/.test(c.subcrimes[gs].name)) gameSub = c.subcrimes[gs];
        }
      }
      if (!gameSub) continue;
      var gameIdx = crimeSubIndex(c, gameSub.name);
      var keyG = crimeKey(c, gameIdx, games[i]);
      var gateG = tryCall(function () { return C.crimeGate(s, c, gameSub, {}); }, "") || "";
      var noAud = aud <= 0 || /audience/i.test(gateG);
      var actG = crimeActButton(s, C, c, gameIdx, gameSub, {
        key: keyG, game: games[i], label: "Demo", cost: gameSub.nerve, glyph: "case",
        disabled: noAud || /crime level/i.test(gateG), title: noAud ? "There's no audience" : "",
        gate: /crime level/i.test(gateG) ? gateG : ""
      });
      var gameRange = crimeSubRangeText(gameSub);
      out.push(crimeRowBase({
        crime: c.id, key: keyG, photoUrl: crimeAsset("hustle"),
        sections: [
          crSec("rf-cr-title", 163, 60, '<span class="rf-cr-titlebox"><b class="rf-cr-name">' + esc(games[i]) + '</b>' + (gameRange ? '<span class="rf-cr-sub">' + esc(gameRange) + '</span>' : '') + '</span>'),
          crSec("rf-cr-value", 374, 196, '<span class="rf-cr-val">' + (aud > 0 ? (gameRange || "Ready") : "No audience") + '</span>')
        ],
        action: actG, actionW: 145, actionWm: 70, result: crimeResultFor(keyG)
      }));
    }
    out.push('<div class="rf-cr-emptyrow" data-crime="hustling" aria-hidden="true"></div>');
    return out.join("");
  }
  function crimeRowsDisposal(s, C, c) {
    var methods = [
      { name: "Abandon", glyph: "bin" },
      { name: "Bury", glyph: "hammer" },
      { name: "Burn", glyph: "flame" },
      { name: "Sink", glyph: "waves" },
      { name: "Dissolve", glyph: "seal" }
    ];
    var jobs = [];
    for (var j = 0; j < (c.subcrimes || []).length; j++) {
      var jn = c.subcrimes[j].job;
      if (jn && jobs.indexOf(jn) < 0) jobs.push(jn);
    }
    var subFor = function (jobName, methodName) {
      for (var x = 0; x < c.subcrimes.length; x++) {
        if (c.subcrimes[x].job === jobName && c.subcrimes[x].method === methodName) return c.subcrimes[x];
      }
      return null;
    };
    var out = [];
    function methBtn(m, sub, mi, rowIdx, sel, avail, cls) {
      var title = m.name + (sub && sub.nerve != null ? " " + sub.nerve : "");
      return '<button type="button" class="rf-cr-meth' + (cls ? " " + cls : "") + (avail ? "" : " na") + (sel === mi ? " is-on" : "") + '" data-crime-method="' + mi + '" data-crime-waste="' + rowIdx + '" title="' + esc(title) + '" aria-label="' + esc(m.name) + '" aria-pressed="' + (sel === mi ? "true" : "false") + '"' + (avail ? "" : ' aria-disabled="true"') + '>' +
        '<i aria-hidden="true">' + crimeIcon(m.glyph, 20) + '</i></button>';
    }
    for (var r = 0; r < jobs.length; r++) {
      var jobName = jobs[r];
      var sel = (crimeExtra.disposal || {})[r];
      if (sel == null) sel = null;
      var rowSubs = methods.map(function (m) { return subFor(jobName, m.name); });
      var chosenSub = sel != null ? rowSubs[sel] : null;
      var chosenIdx = chosenSub ? crimeSubIndex(c, chosenSub.name) : -1;
      var key = crimeKey(c, chosenIdx >= 0 ? chosenIdx : 0, jobName + ":" + r);
      var deskBtns = methods.map(function (m, mi) { return methBtn(m, rowSubs[mi], mi, r, sel, !!rowSubs[mi], "rf-cr-methdesk"); }).join("");
      var overlayBtns = methods.map(function (m, mi) { return methBtn(m, rowSubs[mi], mi, r, sel, !!rowSubs[mi], "rf-cr-methover"); }).join("");
      var methodSec = crSec("rf-cr-methods", 220, 46,
        deskBtns +
        '<button type="button" class="rf-cr-methodpick" data-crime-method-toggle="' + r + '" aria-label="Choose disposal method" aria-expanded="' + (crimeExtra.disposalPicker === r ? "true" : "false") + '">' + crimeIcon("bin", 16) + '</button>');
      var overlay = '<span class="rf-cr-methodoverlay' + (crimeExtra.disposalPicker === r ? " is-open" : "") + '">' + overlayBtns + '</span>';
      var reqItems = chosenSub ? crimeReqItemNames(c, chosenSub) : [];
      var itemsHtml;
      if (reqItems.length) itemsHtml = crimeItemCell(reqItems[0], "case") + (reqItems.length > 1 ? crimeItemCell(reqItems[1], "case") : '<span class="rf-cr-itemcell is-empty" aria-hidden="true"></span>');
      else itemsHtml = '<span class="rf-cr-itemcell is-empty" aria-hidden="true"></span><span class="rf-cr-itemcell is-empty" aria-hidden="true"></span>';
      var itemsSec = crSec("rf-cr-items", 145, 91, itemsHtml);
      var act;
      if (sel == null || !chosenSub) {
        act = '<button type="button" class="rf-cr-btn is-off" disabled aria-disabled="true" aria-label="You haven\'t selected a disposal method" title="You haven\'t selected a disposal method"><span class="rf-cr-btn-g" aria-hidden="true">' + crimeIcon("bin", 16) + '</span><span class="rf-cr-btn-t">Dispose</span></button>';
      } else {
        var mSel = methods[sel];
        act = crimeActButton(s, C, c, chosenIdx, chosenSub, {
          key: key, subIdx: chosenIdx, label: "Dispose", cost: chosenSub.nerve, glyph: "bin",
          args: { method: sel, methodName: mSel.name, waste: r, wasteName: jobName, row: r }, target: jobName
        });
      }
      out.push(crimeRowBase({
        crime: c.id, key: key, cls: "rf-cr-disprow" + (crimeExtra.disposalPicker === r ? " is-method-open" : ""), photoUrl: crimeAsset("junk"),
        sections: [
          crSec("rf-cr-title", 191, 119, '<span class="rf-cr-titlebox"><b class="rf-cr-name">' + esc(jobName) + '</b></span>'),
          methodSec, itemsSec
        ],
        action: act, actionW: 125, actionWm: 70, overlay: overlay, result: crimeResultFor(key)
      }));
    }
    return out.join("");
  }
  function crimeCrackState() {
    if (!crimeCrackData) {
      crimeCrackData = {
        current: 0,
        targets: [
          { id: "pw1", targetID: "CORP-9182", title: "CORPORATION", password: "RIFT", layers: 3, reveal: [false, false, false, false], guesses: 0, done: false },
          { id: "pw2", targetID: "POL-4401", title: "POLICE_DEPARTMENT", password: "TERMINAL", layers: 5, reveal: [false, false, false, false, false, false, false, false], guesses: 0, done: false },
          { id: "pw3", targetID: "ISP-7730", title: "INTERNET_SERVICE_PROVIDER", password: "N3TSCAN99", layers: 7, reveal: [false, false, false, false, false, false, false, false, false], guesses: 0, done: false }
        ]
      };
    }
    return crimeCrackData;
  }
  /* Issue #142 item 6: Cracking rebuilt as an application frame. The page has
     no crime rows: the locked state shows skeleton rows under a fixed card,
     and the unlocked state shows the target row shape and the app panels. */
  function crimeCrackReqsMet(s, C, c) {
    var reqSub = c.subcrimes[0];
    for (var i = 0; i < c.subcrimes.length; i++) if (c.subcrimes[i].requirement) { reqSub = c.subcrimes[i]; break; }
    var gate = tryCall(function () { return C.crimeGate(s, c, reqSub, {}); }, "") || "";
    return !gate;
  }
  function crackBoxHtml(t) {
    var boxes = "";
    for (var i = 0; i < 10; i++) {
      var has = i < t.reveal.length;
      var on = has && t.reveal[i];
      boxes += '<span class="rf-cr-pwbox' + (has ? "" : " is-blank") + (on ? " is-on" : "") + '">' + (on ? esc(t.password.charAt(i) || "") : "") + '</span>';
    }
    return '<span class="rf-cr-pwgrid">' + boxes + '</span>';
  }
  function crimeCrackPanel(s, C, c) {
    var app = crimeExtra.crackingApp;
    if (!app) return "";
    var st = crimeCrackState();
    var cur = st.targets[st.current] || st.targets[0];
    var body = "";
    if (app === "My Computer") {
      body = '<p class="rf-cr-paneltext">Personal Computer online. All cracking requirements met.</p>' +
        '<p class="rf-cr-paneltext">Rig: Office Chair enhancer fitted.</p>';
    } else if (app === "VeilVPN") {
      body = '<p class="rf-cr-paneltext">VeilVPN connected. Traffic masked.</p><p class="rf-cr-paneltext">Encryption layers are brute-forced before a password can be guessed.</p>';
    } else if (app === "Jobs") {
      body = '<p class="rf-cr-paneltext">Unfinished targets roll over to the next day while they have progress. New jobs spawn at midnight TCT, 7 to 26 a day.</p>' +
        '<ul class="rf-cr-panellist">' + st.targets.map(function (t) { return '<li>' + esc(t.title + " (" + t.targetID + ") · layers " + t.layers) + '</li>'; }).join("") + '</ul>';
    } else if (app === "Connect") {
      body = '<p class="rf-cr-paneltext">Organization types:</p><ul class="rf-cr-panellist">' +
        ["CORPORATION", "CRIME_SYNDICATE", "POLICE_DEPARTMENT", "INTERNET_SERVICE_PROVIDER", "GOVERNMENT", "ARMED_FORCES", "INTELLIGENCE_AGENCY"].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul>';
    } else if (app === "Terminal") {
      body = '<p class="rf-cr-paneltext"><b>' + esc(cur.title) + '</b> · target ' + esc(cur.targetID) + ' · ' + esc(cur.layers + " layer" + (cur.layers === 1 ? "" : "s") + " left") + ' · ' + esc(String(3 - cur.guesses) + " guesses left") + '</p>' +
        crackBoxHtml(cur) +
        '<p class="rf-cr-paneltext">' + (cur.done ? "Password cracked." : cur.guesses >= 3 ? "Locked out after three wrong guesses." : "Reveal every character, then Crack.") + '</p>' +
        '<span class="rf-cr-panelact">' +
          '<button type="button" class="rf-cr-btn rf-cr-crackbtn" data-crime-crack="brute" data-crime-crack-id="' + esc(cur.id) + '"><span class="rf-cr-btn-t">Brute-Force</span>' + (crimeSubBy(c, "Brute force") && crimeSubBy(c, "Brute force").nerve != null ? '<span class="rf-cr-btn-n">' + esc(String(crimeSubBy(c, "Brute force").nerve)) + '</span>' : '') + '</button>' +
          '<button type="button" class="rf-cr-btn rf-cr-crackbtn" data-crime-crack="crack" data-crime-crack-id="' + esc(cur.id) + '"><span class="rf-cr-btn-t">Crack</span>' + (crimeSubBy(c, "Crack") && crimeSubBy(c, "Crack").nerve != null ? '<span class="rf-cr-btn-n">' + esc(String(crimeSubBy(c, "Crack").nerve)) + '</span>' : '') + '</button>' +
        '</span>';
    } else if (app === "Netscan") {
      var d = crimeCrackTargetsData();
      body = '<p class="rf-cr-paneltext">passwordsWithProgress: ' + d.passwordsWithProgress.length + '</p>' +
        '<p class="rf-cr-paneltext">numberOfPasswordsWithNoProgress: ' + d.numberOfPasswordsWithNoProgress + '</p>' +
        '<p class="rf-cr-paneltext">allRequirementsMet: ' + String(d.allRequirementsMet) + '</p>';
    }
    return '<div class="rf-cr-crackpanel" data-crime-crack-panel="' + esc(app) + '">' +
      '<div class="rf-cr-crackhead"><b>' + esc(app) + '</b><button type="button" class="rf-cr-crackclose" data-crime-app-close="1" aria-label="Close terminal panel">Close</button></div>' +
      '<div class="rf-cr-crackbody">' + body + '</div>' +
    '</div>';
  }
  function crimeRowsCracking(s, C, c) {
    var reqSub = c.subcrimes[0];
    for (var ri = 0; ri < c.subcrimes.length; ri++) if (c.subcrimes[ri].requirement) { reqSub = c.subcrimes[ri]; break; }
    var reqs = crimeReqLines(c, reqSub);
    if (!crimeCrackReqsMet(s, C, c)) {
      var card = '<div class="rf-cr-lockcard" role="status" aria-label="Cracking requirements">' +
        reqs.map(function (line) {
          return '<div class="rf-cr-lockrow"><i aria-hidden="true">' + crimeIcon(/Computer|Laptop/i.test(line) ? "laptop" : "pen", 24) + '</i><span>' + esc(line) + '</span></div>';
        }).join("") +
      '</div>';
      return crimeSkeleton(3, "rf-cr-crackskel rf-cr-skel") + card + crimeCrackPanel(s, C, c);
    }
    var st = crimeCrackState();
    var out = [];
    for (var i = 0; i < st.targets.length; i++) {
      var t = st.targets[i];
      var key = crimeKey(c, 0, t.id);
      var txtBlock = '<span class="rf-cr-cracktext"><b>' + esc(t.title) + '</b><span>' + esc(t.targetID) + '</span><span class="rf-cr-mobonly rf-cr-pwgridm">' + crackBoxHtml(t) + '</span></span>';
      var sig = '<span class="rf-cr-sig" aria-hidden="true">' + crimeIcon("person", 20) + '</span>';
      var secA = '<span class="rf-cr-cracka">' + sig + txtBlock + '</span>';
      var secB = '<span class="rf-cr-crackb rf-cr-deskonly">' + crackBoxHtml(t) + '</span>';
      var isBrute = t.layers > 0;
      var crackSub = crimeSubBy(c, isBrute ? "Brute force" : "Crack");
      var crackCost = crackSub && crackSub.nerve != null ? String(crackSub.nerve) : "";
      var act = t.done
        ? '<button type="button" class="rf-cr-btn is-off" disabled aria-disabled="true"><span class="rf-cr-btn-t">Cracked</span></button>'
        : '<button type="button" class="rf-cr-btn rf-cr-crackcommit" data-crime-crack="' + (isBrute ? "brute" : "crack") + '" data-crime-crack-id="' + esc(t.id) + '"' + (t.guesses >= 3 ? ' disabled aria-disabled="true"' : '') + '><span class="rf-cr-btn-g" aria-hidden="true">' + crimeIcon("pen", 16) + '</span><span class="rf-cr-btn-t">' + (isBrute ? "Brute-Force" : "Crack") + '</span>' + (crackCost !== "" ? '<span class="rf-cr-btn-n">' + esc(crackCost) + '</span>' : '') + '</button>';
      out.push('<div class="rf-cr-crackrow" data-crime-crackrow="' + esc(t.id) + '">' + secA + secB + '<span class="rf-cr-crackact">' + act + '</span>' + crimeResultFor(key) + '</div>');
    }
    out.push(crimeCrackPanel(s, C, c));
    return '<div class="rf-cr-crackframe">' + out.join("") + '</div>';
  }
  function crimeRowsForgery(s, C, c) {
    var projs = (c.projects || []).slice();
    if (!projs.length) {
      var seen = {};
      for (var pi = 0; pi < c.subcrimes.length; pi++) if (c.subcrimes[pi].project && !seen[c.subcrimes[pi].project]) { seen[c.subcrimes[pi].project] = 1; projs.push({ name: c.subcrimes[pi].project }); }
    }
    var levelFor = function (name) {
      for (var x = 0; x < c.subcrimes.length; x++) {
        var q = c.subcrimes[x];
        if (q.project === name && q.requirement && q.requirement.type === "crimeLevel") return q.requirement.value;
      }
      return null;
    };
    var beginSubFor = function (name) { return crimeSubBy(c, "Begin " + name + " project"); };
    var draftSubFor = function (name) {
      var first = null;
      for (var x = 0; x < c.subcrimes.length; x++) {
        var q = c.subcrimes[x];
        if (q.project !== name) continue;
        if (q.projectStep === 1) return q;
        if (!first) first = q;
      }
      return first;
    };
    var selName = crimeExtra.project || (projs[0] && projs[0].name) || "";
    var selProj = projs[0] || { name: selName };
    for (var i = 0; i < projs.length; i++) if (projs[i].name === selName) selProj = projs[i];
    var opts = projs.map(function (p) {
      var lv = levelFor(p.name);
      return '<option' + (p.name === selName ? " selected" : "") + ' value="' + esc(p.name) + '">' + esc((lv != null ? "Level " + lv + " - " : "") + p.name) + '</option>';
    }).join("");
    var selHtml = function (cls) { return '<select class="rf-cr-select ' + cls + '" data-crime-extra="project" aria-label="Project">' + opts + '</select>'; };
    var beginSub = beginSubFor(selName) || draftSubFor(selName) || c.subcrimes[0];
    var subIdx = crimeSubIndex(c, beginSub.name);
    var k0 = crimeKey(c, 0);
    var title0 = crSec("rf-cr-title rf-cr-forgtitle", 292, 246,
      '<span class="rf-cr-titlebox"><b class="rf-cr-name rf-cr-deskonly-inline">Begin a New Project</b>' +
      '<span class="rf-cr-mobonly rf-cr-mobselect">' + selHtml("rf-cr-select-m") + '</span></span>');
    var proj0 = crSec("rf-cr-project rf-cr-deskonly", 260, 0, selHtml("rf-cr-projsel"));
    var act0 = crimeActButton(s, C, c, subIdx, beginSub, { key: k0, label: "Begin Project", cost: beginSub.nerve, glyph: "pen", args: { begin: true, project: selName }, subIdx: subIdx });
    var rows = crimeRowBase({ crime: c.id, key: k0, photoUrl: crimeAsset("papers"), sections: [title0, proj0], action: act0, actionW: 130, actionWm: 70, result: crimeResultFor(k0) });
    var fg = (s.player && s.player.forgery) || { project: null, step: 0 };
    var k1 = crimeKey(c, 1, fg.project || "none");
    var pName = fg.project || "No active project";
    var stepTxt = fg.project ? ("Step #" + num(Math.max(1, (Number(fg.step) || 0) + 1)) + ": Drafting") : "Idle";
    var stateTxt = fg.project ? "Ready" : "Idle";
    var draftSub = fg.project ? draftSubFor(fg.project) : null;
    var fi = draftSub ? crimeSubIndex(c, draftSub.name) : -1;
    var title1 = crSec("rf-cr-title rf-cr-forgtitle", 292, 246, '<span class="rf-cr-titlebox"><b class="rf-cr-name">' + esc(pName) + '</b></span>');
    var proj1 = crSec("rf-cr-project", 260, 0, '<span class="rf-cr-stepbox"><b>' + esc(stepTxt) + '</b><span>' + esc(stateTxt) + '</span></span>');
    var act1;
    if (!fg.project || !draftSub) {
      act1 = '<button type="button" class="rf-cr-btn is-off" disabled aria-disabled="true" aria-label="No active project"><span class="rf-cr-btn-g" aria-hidden="true">' + crimeIcon("pen", 16) + '</span><span class="rf-cr-btn-t">Draft</span></button>';
    } else {
      act1 = crimeActButton(s, C, c, fi, draftSub, { key: k1, subIdx: fi, label: "Draft", cost: draftSub.nerve, glyph: "pen" });
    }
    rows += crimeRowBase({ crime: c.id, key: k1, photoUrl: crimeAsset("papers"), sections: [title1, proj1], action: act1, actionW: 130, actionWm: 70, result: crimeResultFor(k1) });
    return rows;
  }
  function indexSafeSub(c, name) { for (var i = 0; i < c.subcrimes.length; i++) if (c.subcrimes[i].name === name) return i; return -1; }
  function crimeRowsScamming(s, C, c) {
    var p = s.player || {};
    var spamSubs = (c.subcrimes || []).filter(function (x) { return x.name.indexOf("Spam : ") === 0; });
    var list = [];
    for (var si = 0; si < spamSubs.length; si++) if (spamSubs[si].scamType && list.indexOf(spamSubs[si].scamType) < 0) list.push(spamSubs[si].scamType);
    if (!crimeExtra.template || list.indexOf(crimeExtra.template) < 0) crimeExtra.template = list[0] || "";
    var addrs = Number(p.crimeAddresses) || 0;
    var farmSub = crimeSubBy(c, "Email Farming") || c.subcrimes[0];
    var farmIdx = crimeSubIndex(c, farmSub.name);
    var k0 = crimeKey(c, farmIdx);
    var gate0 = tryCall(function () { return C.crimeGate(s, c, farmSub, {}); }, "") || "";
    var title0 = crSec("rf-cr-title", 350, 176, '<span class="rf-cr-titlebox"><b class="rf-cr-name">' + esc(farmSub.name) + '</b></span>');
    var count0 = crSec("rf-cr-count", 200, 80,
      '<span class="rf-cr-countbox"><span class="rf-cr-counttxt">' + num(addrs) + ' email addresses</span>' +
      '<span class="rf-cr-emailchip">Email Addresses</span></span>');
    var act0 = crimeActButton(s, C, c, farmIdx, farmSub, { key: k0, gate: gate0, label: "Farm", cost: farmSub.nerve, glyph: "person" });
    var rows = crimeRowBase({ crime: c.id, key: k0, photoUrl: crimeAsset("phone"), sections: [title0, count0], action: act0, actionW: 116, actionWm: 70, result: crimeResultFor(k0) });
    var spamSub = null;
    for (var pi = 0; pi < spamSubs.length; pi++) if (spamSubs[pi].scamType === crimeExtra.template) { spamSub = spamSubs[pi]; break; }
    if (!spamSub) spamSub = spamSubs[0] || c.subcrimes[0];
    var spamIdx = crimeSubIndex(c, spamSub.name);
    var opts = list.map(function (t) { return '<option' + (t === crimeExtra.template ? " selected" : "") + ' value="' + esc(t) + '">' + esc(t + " scam") + '</option>'; }).join("");
    var k1 = crimeKey(c, spamIdx, crimeExtra.template);
    var gate1 = tryCall(function () { return C.crimeGate(s, c, spamSub, { template: crimeExtra.template }); }, "") || "";
    var title1 = crSec("rf-cr-title", 350, 176, '<span class="rf-cr-titlebox"><b class="rf-cr-name">' + esc(spamSub.name) + '</b></span>');
    var count1 = crSec("rf-cr-count", 200, 80, '<select class="rf-cr-select rf-cr-scamsel" data-crime-extra="template" aria-label="Scam type">' + opts + '</select>');
    var act1 = crimeActButton(s, C, c, spamIdx, spamSub, { key: k1, args: { template: crimeExtra.template }, gate: gate1, label: "Spam", cost: spamSub.nerve, glyph: "phone" });
    rows += crimeRowBase({ crime: c.id, key: k1, photoUrl: crimeAsset("phone"), sections: [title1, count1], action: act1, actionW: 116, actionWm: 70, result: crimeResultFor(k1) });
    return rows;
  }
  function crimeRowsArson(s, C, c) {
    var ui = C.data().CRIME_UI || {};
    var targets = ui.arsonTargets || [];
    var entrySub = crimeSubBy(c, "Make Entry") || c.subcrimes[0];
    var entryIdx = crimeSubIndex(c, entrySub.name);
    var inqSub = crimeSubBy(c, "Inquire") || c.subcrimes[1] || entrySub;
    var out = [];
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      var key = crimeKey(c, 0, t.name);
      var asked = !!(crimeInquired && crimeInquired.target === t.name) || !!(crimeExtra.arsonInquired && crimeExtra.arsonInquired[t.name]);
      var glyph = /Cottage|Home|Lodge|Ranch|Shack|Mobile|House|Apartment/i.test(t.property) ? "house" : /Factory|Plant|Facility|Workshop|Bazaar/i.test(t.property) ? "garage" : "shop";
      var dmg = asked ? 0 : 0;
      var titleSec = crSec("rf-cr-title rf-cr-arsontitle", 242, 218,
        '<span class="rf-cr-arson-desktop"><b class="rf-cr-name">' + esc(t.property) + '</b><span class="rf-cr-sub">' + esc(t.site) + '</span></span>' +
        '<span class="rf-cr-arson-mobile">' +
          '<i class="rf-cr-ambuild" aria-hidden="true">' + crimeIcon(glyph, 24) + '</i>' +
          '<span class="rf-cr-amtext"><b>' + esc(t.property) + '</b><span>' + esc(t.site) + '</span></span>' +
          '<span class="rf-cr-ammeter" aria-label="Building damage ' + dmg + '%"><i style="width:' + dmg + '%"></i></span>' +
          '<span class="rf-cr-amfire" aria-label="Fire meter"><i class="off"></i><i class="out"></i><i class="on"></i></span>' +
        '</span>');
      var stateSec = crSec("rf-cr-arsonstate rf-cr-deskonly", 245, 0,
        '<span class="rf-cr-responder' + (asked ? " is-on" : "") + '" role="img" aria-label="Responder ' + (asked ? "en route" : "not en route") + '"><i class="rf-cr-rinner"></i>' + crimeIcon("person", 14) + '</span>' +
        '<span class="rf-cr-damage"><i aria-hidden="true">' + crimeIcon(glyph, 26) + '</i><b aria-label="Damage ' + dmg + '%">' + dmg + '%</b></span>' +
        '<span class="rf-cr-dmgmeter" aria-hidden="true"><i style="width:' + dmg + '%"></i></span>' +
        '<span class="rf-cr-firemeter" role="img" aria-label="Fire meter"><i class="off"></i><i class="out"></i><i class="on"></i><em>' + crimeIcon("flame", 24) + '</em></span>');
      var arsonItems = crimeReqItemNames(c, entrySub);
      var itemsSec = crSec("rf-cr-item", 80, 38, crimeItemCell(arsonItems[0] || "", "flame"));
      var act;
      if (asked) {
        var confirming = crimeConfirm && crimeConfirm.key === key;
        if (confirming) {
          act = '<span class="rf-cr-confirm"><button type="button" class="rf-cr-btn rf-cr-yes" data-crime-yes="1" aria-label="Yes"><span class="rf-cr-btn-t">Yes</span></button>' +
            '<button type="button" class="rf-cr-btn rf-cr-no" data-crime-no="1" aria-label="No"><span class="rf-cr-btn-t">No</span></button></span>';
        } else {
          act = crimeActButton(s, C, c, entryIdx, entrySub, { key: key, target: t.name, label: "Breach", cost: entrySub.nerve, glyph: "flame" });
        }
      } else {
        act = '<button type="button" class="rf-cr-btn rf-cr-inquirebtn" data-crime-inquire="' + esc(t.name) + '" aria-label="' + esc("Inquire about " + t.name + " Arson job") + '"><span class="rf-cr-btn-g" aria-hidden="true">' + crimeIcon("seal", 16) + '</span><span class="rf-cr-btn-t">Inquire</span>' + (inqSub.nerve != null ? '<span class="rf-cr-btn-n">' + esc(String(inqSub.nerve)) + '</span>' : '') + '</button>';
      }
      out.push(crimeRowBase({
        crime: c.id, key: key, cls: "rf-cr-arsonrow", photoUrl: (asked || t.action === "breach") ? crimeAsset("fire") : crimeAsset("house"),
        sections: [titleSec, stateSec, itemsSec], action: act, actionW: 115, actionWm: 70, result: crimeResultFor(key)
      }));
    }
    return out.join("");
  }
  function crimeRowsFor(s, C, c) {
    if (c.id === "search_for_cash") return crimeRowsSearch(s, C, c);
    if (c.id === "bootlegging") return crimeRowsBootlegging(s, C, c);
    if (c.id === "graffiti") return crimeRowsGraffiti(s, C, c);
    if (c.id === "shoplifting") return crimeRowsShoplifting(s, C, c);
    if (c.id === "pickpocketing") return crimeRowsPickpocketing(s, C, c);
    if (c.id === "card_skimming") return crimeRowsCard(s, C, c);
    if (c.id === "burglary") return crimeRowsBurglary(s, C, c);
    if (c.id === "hustling") return crimeRowsHustling(s, C, c);
    if (c.id === "disposal") return crimeRowsDisposal(s, C, c);
    if (c.id === "cracking") return crimeRowsCracking(s, C, c);
    if (c.id === "forgery") return crimeRowsForgery(s, C, c);
    if (c.id === "scamming") return crimeRowsScamming(s, C, c);
    if (c.id === "arson") return crimeRowsArson(s, C, c);
    return "";
  }
  function crimeScreenPanel(s, C) {
    var c = crimeOpen && typeof crimeOpen === "object" ? crimeOpen : crimeByIdSafe(crimeOpen);
    if (!c) return crimeHub(s, C);
    var loading = crimePendingId === c.id;
    var rows = loading ? crimeSkeleton(6) : crimeRowsFor(s, C, c);
    return crimeScreenShell(s, C, c, rows, "rf-cr-" + crimeSlug(c));
  }

  function crimeByIdSafe(id) {
    var C = RC.crimes;
    return C ? C.crimeById(id) : null;
  }
  function crimesScreen(s) {
    var C = tryCall(function () { return RC.crimes; }, null);
    if (!C) return card("Crimes", "The crimes module is not loaded.", "", "rift-shell-card-crimes");
    tryCall(function () { C.ensureCrimes(s); C.syncJobs(s, now()); }, null);
    var inner = crimeOpen ? crimeScreenPanel(s, C) : (crimeTab === "record" ? crimeRecordPage(s, C) : crimeHub(s, C));
    return '<section class="rf-frame rf-crimes" id="rift-shell-card-crimes"><div class="rf-frame-body"><div class="rf-crime-col">' + inner + '</div></div></section>';
  }
  function crimeResultFromReply(res, key) {
    if (!res || res.error || !res.result) return { key: key, bad: true, outcome: "fail", lines: [String((res && res.error) || "That did not work.")], cash: 0 };
    var r = res.result;
    if (r.outcome) return { key: key, outcome: r.outcome, lines: r.lines || [], cash: r.cash || 0, jailMinutes: r.jailMinutes || 0 };
    return { key: key, outcome: r.inquired ? "success" : (r.lines ? "success" : "success"), lines: r.lines || [r.inquired ? "You inquired about the " + r.inquired + " Arson job" : ""], cash: 0 };
  }
  function crimePerform(name, body, key) {
    crimeResult = null;
    var perfBody = body || {};
    var perfCrime = crimeByIdSafe(perfBody.crime);
    var perfSub = perfCrime && perfCrime.subcrimes ? perfCrime.subcrimes[perfBody.method != null ? perfBody.method : (Number(perfBody.sub) || 0)] : null;
    var perfNerve = perfSub && perfSub.nerve != null ? Number(perfSub.nerve) || 0 : 0;
    var sBefore = state();
    var beforeNerve = sBefore && sBefore.player && sBefore.player.nerve != null ? Number(sBefore.player.nerve) : null;
    function attachStats(res) {
      var sNow = state(), cNow = tryCall(function () { return RC.crimes; }, null), cid = String(key || "").split(":")[0];
      var st = cNow ? tryCall(function () { return cNow.crimeStatsOf(sNow, cid); }, { s: 0, f: 0, c: 0 }) || { s: 0, f: 0, c: 0 } : { s: 0, f: 0, c: 0 };
      var enh = "";
      if (cNow) { try { var cObj = crimeByIdSafe(cid); enh = ((cNow.data().ENHANCERS || {})[cid]) || (cObj && cObj.enhancer) || ""; } catch (e0) {} }
      if (res && res.result && res.result.nerveSpent != null) perfNerve = Number(res.result.nerveSpent) || 0;
      else if (beforeNerve != null && sNow && sNow.player && sNow.player.nerve != null && Number(sNow.player.nerve) < beforeNerve) perfNerve = beforeNerve - Number(sNow.player.nerve);
      return { s: st.s || 0, f: st.f || 0, c: st.c || 0, attempts: st.attempts || 0, nerve: perfNerve, enhancer: String(enh || "None").replace(/^'|'$/g, "") };
    }
    return global.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.assign({ action: name }, body || {}))
    }).then(function (r) { return r.json(); }).then(function (res) {
      crimeResult = crimeResultFromReply(res, key);
      crimeResult.stats = attachStats(res);
      paint();
      return res;
    }, function (err) {
      crimeResult = { key: key, bad: true, outcome: "fail", lines: [String((err && err.message) || err)], cash: 0 };
      paint();
    });
  }
  /* Issue #137: the banner's three-state driver. State classes live on the
     layer elements and animationend moves them against the copy flag. */
  var hddCopyWas = false;
  function hddDrive(banner, copying) {
    if (!banner || banner.__hddCopying === copying) return;
    var was = banner.__hddCopying != null ? banner.__hddCopying : hddCopyWas;
    banner.__hddCopying = copying;
    var pl = banner.querySelector(".rf-hdd-platter");
    var arm = banner.querySelector(".rf-hdd-arm");
    var glint = banner.querySelector(".rf-hdd-glint");
    if (!pl || !arm) return;
    if (copying) {
      if (glint) glint.classList.add("reflection");
      if (!/spinStart|spinning|spinStop/.test(pl.className)) pl.classList.add(was ? "spinning" : "spinStart");
      if (!/movingIntoPosition|writing|returningToIdle/.test(arm.className)) arm.classList.add(was ? "writing" : "movingIntoPosition");
    } else {
      if (glint) glint.classList.remove("reflection");
      if (pl.classList.contains("spinning")) { pl.classList.remove("spinning"); pl.classList.add("spinStop"); }
      else if (!/spinStart|spinning|spinStop/.test(pl.className) && was) pl.classList.add("spinStop");
      if (arm.classList.contains("writing")) { arm.classList.remove("writing"); arm.classList.add("returningToIdle"); }
      else if (!/movingIntoPosition|writing|returningToIdle/.test(arm.className) && was) arm.classList.add("returningToIdle");
    }
    hddCopyWas = copying;
    if (!banner.__hddBound) {
      banner.__hddBound = true;
      banner.addEventListener("animationend", function (e) {
        var t = e.target;
        if (t.classList.contains("rf-hdd-platter")) {
          if (e.animationName === "rf-hdd-spinStart") {
            t.classList.remove("spinStart");
            t.classList.add(banner.__hddCopying ? "spinning" : "spinStop");
          } else if (e.animationName === "rf-hdd-spinStop") {
            t.classList.remove("spinStop");
            if (banner.__hddCopying) t.classList.add("spinStart");
          }
        } else if (t.classList.contains("rf-hdd-arm")) {
          if (e.animationName === "rf-hdd-arm-into") {
            t.classList.remove("movingIntoPosition");
            t.classList.add(banner.__hddCopying ? "writing" : "returningToIdle");
          } else if (e.animationName === "rf-hdd-arm-return") {
            t.classList.remove("returningToIdle");
            if (banner.__hddCopying) t.classList.add("movingIntoPosition");
          }
        }
      });
    }
  }
  function syncCrimeBanners(s) {
    if (!doc) return;
    var banner = doc.querySelector("#rift-shell-slot .rf-crime-banner.rf-hdd");
    if (!banner) return;
    var copying = false;
    try {
      copying = ((s.player && s.player.crimeJobs) || []).some(function (j) { return j && j.crime === "bootlegging" && j.finishes > now(); });
    } catch (e) {}
    hddDrive(banner, copying);
  }
  /* Issue #136: one-second target tick. It updates every pickpocket countdown
     and ring in place and inserts or removes only the rows whose id changed;
     it never repaints the page. */
  /* Issue #142 item 12: pickpocket countdowns and rings draw to canvas, so
     the live target ticker keeps running without writing to the DOM. */
  function drawPickTargetVisuals(root, t) {
    if (!root || !t) return;
    var rc = root.querySelector("[data-crime-ring] canvas");
    if (rc && rc.getContext) {
      var rctx = null;
      try { rctx = rc.getContext("2d"); } catch (e0) {}
      if (rctx) {
        rctx.clearRect(0, 0, 34, 34);
        rctx.lineWidth = 4;
        rctx.strokeStyle = "#d8ccb2";
        rctx.beginPath(); rctx.arc(17, 17, 15, 0, Math.PI * 2); rctx.stroke();
        var pr = Math.max(0, Math.min(1, Number(t.ring) || 0));
        if (pr > 0) {
          rctx.strokeStyle = "#2c4a37";
          rctx.beginPath(); rctx.arc(17, 17, 15, -Math.PI / 2, -Math.PI / 2 + pr * Math.PI * 2); rctx.stroke();
        }
      }
    }
    var cc = root.querySelector("[data-crime-countdown] canvas");
    if (cc && cc.getContext) {
      var cctx = null;
      try { cctx = cc.getContext("2d"); } catch (e1) {}
      if (cctx) {
        cctx.setTransform(2, 0, 0, 2, 0, 0);
        cctx.clearRect(0, 0, 40, 13);
        cctx.font = '700 11px "Courier Prime", monospace';
        cctx.textAlign = "right";
        cctx.textBaseline = "middle";
        cctx.fillStyle = "#1a1714";
        cctx.fillText(crimeFormatSecs(t.leftMs), 39, 6.5);
        cctx.setTransform(1, 0, 0, 1, 0, 0);
      }
    }
  }
  function drawPickpocketVisuals(s, live) {
    if (!doc) return;
    var openId = crimeOpen && typeof crimeOpen === "object" ? crimeOpen.id : crimeOpen;
    if (openId !== "pickpocketing") return;
    if (!live) {
      var C = tryCall(function () { return RC.crimes; }, null);
      if (!C) return;
      live = tryCall(function () { return C.livePickpockets(s, now()); }, null);
    }
    if (!live) return;
    var byId = {};
    for (var i = 0; i < live.length; i++) byId[live[i].id] = live[i];
    var wraps = doc.querySelectorAll(".rf-crimes [data-crime-target]");
    for (var w = 0; w < wraps.length; w++) {
      var t = byId[wraps[w].getAttribute("data-crime-target")];
      if (t) drawPickTargetVisuals(wraps[w], t);
    }
  }
  function updatePickpocketTick(s, C, at) {
    var openId = crimeOpen && typeof crimeOpen === "object" ? crimeOpen.id : crimeOpen;
    if (openId !== "pickpocketing") return;
    if (!doc.querySelector(".rf-crimes .rf-crime-rows")) return;
    var live = tryCall(function () { return C.livePickpockets(s, at); }, null);
    if (!live) return;
    drawPickpocketVisuals(s, live);
  }
  function updateCrimeTickers() {
    var s = state(), C = tryCall(function () { return RC.crimes; }, null);
    if (!s || !C || !doc) return;
    var repaint = false;
    try { if (C.syncJobs(s, now()) > 0) repaint = true; } catch (e) {}
    try { if (C.targetTick) C.targetTick(s, now()); } catch (e2) {}
    updatePickpocketTick(s, C, now());
    var lc = doc.querySelector("[data-crime-liveclock]");
    if (lc) {
      var ct = tryCall(function () { return C.formatClock(now()); }, "");
      if (ct && lc.textContent !== ct) lc.textContent = ct;
    }
    var jobs = s.player.crimeJobs || [];
    for (var j = 0; j < jobs.length; j++) {
      var rb = doc.querySelector('[data-crime-running="' + jobs[j].genre + '"]');
      if (rb) {
        var t = jobs[j].count + " copying · " + crimeFormatMins(Math.ceil(Math.max(0, jobs[j].finishes - now()) / 60000));
        if (rb.textContent !== t) rb.textContent = t;
      }
    }
    var bootJobs = jobs.filter(function (jb) { return jb && jb.crime === "bootlegging"; });
    if (bootJobs.length) {
      var totalDvds = 0, qEnd = 0;
      for (var bj = 0; bj < bootJobs.length; bj++) {
        totalDvds += Number(bootJobs[bj].count) || 0;
        if (bootJobs[bj].finishes > qEnd) qEnd = bootJobs[bj].finishes;
      }
      var left = Math.max(0, qEnd - now());
      var cl = doc.querySelector("[data-crime-copylabel]");
      if (cl) { var lt = num(totalDvds) + " copying"; if (cl.textContent !== lt) cl.textContent = lt; }
      var ctm = doc.querySelector("[data-crime-copytimer]");
      if (ctm) { var tt = crimeFormatSecs(left); if (ctm.textContent !== tt) ctm.textContent = tt; }
      var cq = doc.querySelector("[data-crime-copyq]");
      if (cq) { var qt = "Queued for copying: " + num(totalDvds); if (cq.textContent !== qt) cq.textContent = qt; }
    }
    if (repaint) paint();
  }

  /* The Job Centre: the 41 positions in six ladders, the interview and the
     player's own job, all read from RC.jobs. */
  function jobsCard(s) {
    var J = tryCall(function () { return RC.jobs; }, null);
    if (!J) return card("Job Centre", "The jobs module is not loaded.", "", "rift-shell-card-jobs");
    var p = s.player || {};
    var cur = tryCall(function () { return J.currentPosition(s); }, null);
    var ladder = p.job ? (J.JOB_LADDERS || []).filter(function (L) { return L.id === p.job.ladder; })[0] : null;
    var iv = p.jobInterview;
    var work = p.work || { manual: 0, intelligence: 0, endurance: 0 };
    var status = [
      row("<span>Current job</span>", p.job && cur ? esc(cur.name) : "Unemployed"),
      row("<span>Employer</span>", ladder ? esc(ladder.name) : "—"),
      row("<span>Job points</span>", p.job ? num(p.job.points || 0) : "—"),
      row("<span>Work stats (Man / Int / End)</span>", num(work.manual) + " / " + num(work.intelligence) + " / " + num(work.endurance)),
      row("<span>Interview today</span>", iv ? esc(iv.ladder) + " · " + (iv.passed ? "passed, take the job" : "failed, come back tomorrow") : "Not taken")
    ];
    var ladders = (J.JOB_LADDERS || []).map(function (L) {
      var rows = L.positions.map(function (pos) {
        return [esc(pos.name), pos.req.join(" / "), pos.gain.join(" / "), money(pos.pay),
          num(pos.points), pos.promo ? num(pos.promo) : "none", esc(pos.specialText || "none")];
      });
      var qs = (J.INTERVIEWS[L.id] || []).map(function (q, i) {
        return (i + 1) + ". " + esc(q.q) + "<br>" +
          q.options.map(function (o, k) { return k + ": " + esc(o); }).join(" · ");
      }).join("<br>");
      return '<h3 class="rf-shell-h">' + esc(L.name) + '</h3>' +
        table(["Position", "Required Man/Int/End", "Gained Man/Int/End", "Pay", "Job points", "Points to promote", "Job special"], rows) +
        (qs ? '<details class="small"><summary>Interview: three questions (option numbers)</summary>' + qs + "</details>" : "");
    });
    var body = rowsOf(status) + ladders.join("") +
      '<p class="small muted">A new hire starts with 5 job points, sits a three-question interview and joins at the first rank. One wrong answer sends you back tomorrow; quitting means sitting it again. A Passive special keeps working after you leave. 400 days away and the job is gone.</p>' +
      "<div class='rf-actions'>" + wrap("jobs")(s) + "</div>";
    return card("Job Centre", "Six ladders, 41 positions and the interview.", body, "rift-shell-card-jobs");
  }

  /* The Education page: the twelve degrees, their courses and fees, the
     reductions that add up, and the course the player is in. */
  function educationCard(s) {
    var E = tryCall(function () { return RC.education; }, null);
    if (!E) return card("Education", "The education module is not loaded.", "", "rift-shell-card-education");
    var p = s.player || {};
    var done = p.courses || [];
    var cur = p.education;
    var curCourse = cur ? tryCall(function () { return E.courseById(cur.id); }, null) : null;
    var red = Math.round((tryCall(function () { return E.reductionFor(s); }, 0)) * 100);
    var meritLvl = tryCall(function () { return RC.merits.levelOf(s, "eduLength"); }, 0);
    /* A table, not .rows: the client's own degree page already prints one .row
       per course, and this card must not change that count. */
    var status = [
      ["Current course", cur ? esc(curCourse ? curCourse.name : cur.id) : "None"],
      ["Time left", cur ? (Math.max(0, Math.ceil((cur.endsAt - now()) / 86400000)) + " days") : "—"],
      ["Completed courses", num(done.length)],
      ["Your reduction", red + "% (adds up, applies to new courses only)"],
      ["Reduction sources", "Merit Education Length " + num(meritLvl) + " × 2% · Principal job 10% · WSU block 10%"]
    ];
    var degrees = [], seen = {};
    (E.COURSES || []).forEach(function (c) {
      if (!seen[c.degree]) { seen[c.degree] = 1; degrees.push(c.degree); }
    });
    var degHtml = degrees.map(function (deg) {
      var list = (E.COURSES || []).filter(function (c) { return c.degree === deg; });
      var rows = list.map(function (c) {
        var st = done.indexOf(c.id) >= 0 ? "Done"
          : (cur && cur.id === c.id ? "Current"
          : ((c.req || []).some(function (r) { return done.indexOf(r) < 0; }) ? "Locked by prerequisite" : "Available"));
        return [esc(c.code), esc(c.name), money(c.fee), num(c.days || 0) + " days (" + num(c.weeks || 0) + "w)",
          esc((c.req || []).map(function (r) { return r.toUpperCase(); }).join(", ") || "none"), st];
      });
      return '<details class="small"><summary>' + esc(deg) + " — " + list.length + " courses</summary>" +
        table(["Code", "Course", "Fee", "Length", "Prerequisite", "Status"], rows) + "</details>";
    });
    var body = table(["Your studies", ""], status) +
      '<h3 class="rf-shell-h">The twelve degrees</h3>' + degHtml.join("") +
      '<p class="small muted">The list page prints 175 days for History with no reduction: 10% → 157.5 · 20% → 140 · 30% → 122.5 · 40% → 105. ' +
        "The merit gives 2% a level to 20%, the Principal job 10% passive and the WSU block 10%." +
        " High addiction during a course can throw you out; you need rehab and start the course over. The IST benefit waives fees.</p>" +
      "<div class='rf-actions'>" + wrap("education")(s) + "</div>";
    return card("Education", "Twelve degrees, 131 courses, fees and the reduction you carry.", body, "rift-shell-card-education");
  }

  /* Awards & Merits: the honour sections the award page prints, and the 27
     merit upgrades from RC.merits with their price ladder. */
  function meritsCard(s) {
    var M = tryCall(function () { return RC.merits; }, null);
    if (!M) return card("Awards & Merits", "The merits module is not loaded.", "", "rift-shell-card-merits");
    var p = s.player || {};
    var resets = p.meritResets || 0;
    var nextReset = tryCall(function () { return RC.points.meritResetCost(resets); }, 0);
    var status = [
      row("<span>Unspent merits</span>", num(p.merits || 0)),
      row("<span>Merit resets bought</span>", num(resets)),
      row("<span>Next reset price</span>", num(nextReset) + " points"),
      row("<span>Reset armed</span>", (p.meritResetArm || 0) > 0 && now() - p.meritResetArm < 60000 ? "Yes: confirm within a minute" : "No")
    ];
    var rows = (M.MERITS || []).map(function (m) {
      var lvl = tryCall(function () { return M.levelOf(s, m.id); }, 0);
      return [esc(m.name), esc(m.group), esc(m.unit), num(lvl) + " / " + num(M.MAX_LEVEL), num(lvl + 1)];
    });
    var honors = (M.HONOR_SECTIONS || []).map(function (h) {
      return [esc(h.name), num(h.rows)];
    });
    honors.push(["<strong>Total</strong>", "<strong>" + num(tryCall(function () { return M.honorTotal(); }, 0)) + "</strong>"]);
    var body = rowsOf(status) +
      '<h3 class="rf-shell-h">Merit upgrades</h3>' +
      table(["Upgrade", "Group", "One level", "Level", "Next cost"], rows) +
      '<p class="small muted">Every upgrade is incremental: each level costs one merit more than the last, to 10 levels, 55 merits for a full path. ' +
        "A merit is 300 points in Points Building, at most one per two levels. A reset is 500 points the first time, +250 each time after (750, 1,000…), to a cap of 5,000, and takes two confirmations. A free reset comes from the book High School For Adults, the yearly Christmas gift (since 2025 it does not stack), and sometimes from staff.</p>" +
      '<h3 class="rf-shell-h">Honors</h3>' +
      table(["Honor section", "Rows"], honors) +
      '<p class="small muted">The award page lists 20 sections and 346 rows in this city, each with the badge image, the name and its condition. ' +
        "This city holds the section counts so far, not the row-by-row table. The section split is 8 Defaults, 87 Attacking, 14 Camo, 51 Crimes, 3 Dirty Bombs, 11 Drugs, 20 Education, 29 Gyms & Stats, 19 Money & Trading, 16 Jail & Hospital, 5 Level, 6 Commitment, 16 Items, 28 Miscellaneous, 2 Newspaper, 3 Properties, 3 Missions, 6 Racing, 4 Recruit Citizens, 15 Competitions/Shop/Points Building.</p>" +
      "<div class='rf-actions'>" + wrap("merits")(s) + "</div>";
    return card("Awards & Merits", "Two tabs: Honors, and the merits you spend.", body, "rift-shell-card-merits");
  }

  /* The Marketplace (Item Market): the fees, categories and your listings,
     read from RC.shops. No level gate. */
  function counterPanelHtml(s, shop) {
    var S = RC.shops, shelf = tryCall(function () { return S.shelf(s, shop.id); }, {}) || {};
    var keys = Object.keys(shelf);
    var rows = keys.map(function (id) {
      var it = tryCall(function () { return RC.items.itemById(id); }, null) || { name: id };
      var have = tryCall(function () { return S.have(s, shop.id, id); }, 0);
      var buy = S.priceOf(id), sell = S.sellPrice(id);
      return '<div class="rf-counter-row" data-counter-item="' + esc(id) + '">' +
        '<span class="rf-counter-name">' + esc(it.name || String(id)) + "</span>" +
        '<span class="rf-counter-stock">Have ' + num(have) + "</span>" +
        '<span class="rf-counter-price">BUY ' + money(buy) + " · SELL " + money(sell) + "</span>" +
        actButton("buy", "BUY", { shop: shop.id, item: id, qty: 1 }) + "</div>";
    }).join("");
    return '<div id="rf-counter-panel" class="rf-counter-panel" data-counter-panel="' + esc(shop.id) + '">' +
      '<h4 class="rf-shell-h">' + esc(shop.name) + " shelf</h4>" +
      (rows || '<p class="small muted">This shelf is empty.</p>') + "</div>";
  }

  function marketCard(s) {
    var S = tryCall(function () { return RC.shops; }, null);
    if (!S) return card("Marketplace", "The shops module is not loaded.", "", "rift-shell-card-market");
    var all = (s.listings || []);
    var playerRows = all.filter(function (l) { return l && !l.mine; });
    var mine = all.filter(function (l) { return l && l.mine; });
    var tabs = [["player", "PLAYER LISTINGS"], ["shops", "SHOPS"], ["mine", "MY LISTINGS"]].map(function (t) {
      return '<button type="button" role="tab" aria-selected="' + (marketTab === t[0] ? "true" : "false") +
        '" class="rf-market-tab' + (marketTab === t[0] ? " is-on" : "") + '" data-market-tab="' + t[0] + '">' + t[1] + "</button>";
    }).join("");
    var body = '<div class="rf-market-tabs" role="tablist" aria-label="Marketplace">' + tabs + "</div>";
    if (marketTab === "player") {
      var cheapest = null;
      playerRows.forEach(function (l) {
        if (cheapest == null || (l.unitPrice || 0) < cheapest) cheapest = l.unitPrice || 0;
      });
      var lowName = "";
      if (cheapest != null) {
        var lowRow = playerRows.find(function (l) { return (l.unitPrice || 0) === cheapest; });
        lowName = itemName(lowRow && lowRow.itemId);
      }
      body += '<p class="small rf-market-cheapest">' +
        (cheapest == null ? "No player listings on the board right now." :
          "Cheapest item on the board: " + esc(lowName) + " at " + money(cheapest) + " each.") + "</p>";
      var listHtml = playerRows.map(function (l) {
        var base = S.priceOf(l.itemId), pays = S.sellPrice(l.itemId);
        var group = (l.qty || 0) * (l.unitPrice || 0);
        return '<div class="rf-listing-card" data-listing-id="' + esc(l.listingId) + '">' +
          '<div class="rf-listing-head"><strong>' + esc(itemName(l.itemId)) + "</strong>" +
            '<span class="small muted">' + esc(l.sellerName || l.sellerId || "Seller") + " · " +
            esc(tryCall(function () { return RC.events.stamp(l.at || l.createdAt || now()); }, "")) + "</span></div>" +
          '<div class="rf-listing-meta">Quantity: ' + num(l.qty) + " · price each: " + money(l.unitPrice) +
            " · price for all: " + money(group) + "</div>" +
          '<div class="rf-listing-meta">Base value: ' + money(base) + " · shop pays: " + money(pays) + "</div>" +
          '<div class="rf-actions btn-row">' +
            actButton("buyListing", "BUY", { listingId: l.listingId, qty: 1 }) +
          "</div></div>";
      }).join("");
      body += listHtml || '<p class="muted small">Nothing here yet.</p>';
      /* The Pawn and List forms live in the My Listings tab; keep the verbs
         addressable from the page for keyboard and older checks. */
      body += '<div class="rf-market-verb-forms" hidden>' + wrap("market")(s) + "</div>";
    } else if (marketTab === "shops") {
      var count = S.SHOPS.length;
      body += '<p class="small rf-market-count">There are ' + num(count) + " counters in Rift City.</p>";
      body += '<div class="rf-market-shops">' + S.SHOPS.map(function (sh) {
        return '<div class="rf-counter-card" data-shop-card="' + esc(sh.id) + '">' +
          '<div class="rf-counter-head"><strong>' + esc(sh.name) + "</strong>" +
            '<span class="small muted">' + esc(sh.district || "") + " · level " + num(sh.level || 1) + "</span></div>" +
          '<div class="rf-counter-meta">' + num((S.catalogFor(sh, S.source) || []).length) + " items</div>" +
          '<button type="button" class="btn btn-sm" data-counter-open="' + esc(sh.id) + '">OPEN COUNTER</button>' +
        "</div>";
      }).join("") + "</div>";
      if (openCounterId) {
        var osh = tryCall(function () { return S.shopById(openCounterId); }, null);
        if (osh) body += counterPanelHtml(s, osh);
      }
    } else {
      var mineHtml = mine.map(function (l) {
        var gross = (l.unitPrice || 0) * (l.qty || 0);
        return '<div class="rf-listing-card" data-listing-id="' + esc(l.listingId) + '">' +
          '<div class="rf-listing-head"><strong>' + esc(itemName(l.itemId)) + "</strong>" +
            '<span class="small muted">' + esc(tryCall(function () { return RC.events.stamp(l.at || l.createdAt || now()); }, "")) + "</span></div>" +
          '<div class="rf-listing-meta">Quantity: ' + num(l.qty) + " · price each: " + money(l.unitPrice) +
            " · price for all: " + money(gross) + "</div>" +
          '<div class="rf-listing-meta">Base value: ' + money(S.priceOf(l.itemId)) +
            " · shop pays: " + money(S.sellPrice(l.itemId)) + "</div>" +
          '<div class="rf-actions btn-row">' +
            actButton("cancelListing", "Cancel", { listingId: l.listingId }) +
          "</div></div>";
      }).join("");
      body += '<h3 class="rf-shell-h">Your listings</h3>' +
        (mineHtml || '<p class="muted small">Nothing here yet.</p>') +
        '<h3 class="rf-shell-h">List an item</h3>' +
        '<div class="rf-actions btn-row">' + wrap("market")(s) + "</div>";
    }
    body += '<p class="small muted">The market takes ' + Math.round(S.MARKET_FEE * 100) +
      "% when a listing sells. Filters on Equipment (all but Temporary): weapon, any or no bonus or a colour, log price bands, one-unit accuracy and damage ranges. Enemies cannot buy from the market or the bazaar.</p>";
    return card("Marketplace", "Player listings, the city's counters and your listings.", body, "rift-shell-card-market");
  }

  /* Missions: standing and difficulty, the held contracts and the six-slot
     mission credit board, all from RC.missions. */
  function missionsCard(s) {
    var M = tryCall(function () { return RC.missions; }, null);
    if (!M) return card("Missions", "The missions module is not loaded.", "", "rift-shell-card-missions");
    var p = s.player || {};
    var lvl = tryCall(function () { return M.difficultyOf(s, "Duke"); }, 0);
    var slots = tryCall(function () { return M.dukeSlots(s); }, 3);
    var held = (p.mission || []).filter(function (m) { return m && m.active; });
    var standing = (M.AGENTS || []).filter(function (a) { return a !== "Amanda"; }).map(function (a) {
      return a + " " + num(tryCall(function () { return M.standingOf(s, a); }, 0));
    }).join(" · ");
    var status = [
      row("<span>Mission credits</span>", num(p.credits || 0)),
      row("<span>Standing</span>", esc(standing)),
      row("<span>Difficulty</span>", esc(M.DIFFICULTIES[lvl] || "Easy") + " · all start at Easy; Expert pays on average 16× money and 5× credits"),
      row("<span>Contracts held</span>", num(held.length) + " / " + num(slots)),
      row("<span>Duke contracts</span>", num((M.CONTRACTS || []).length) + " in the list (the main page's 67 is older)")
    ];
    var heldRows = held.map(function (m) {
      return [esc(m.name || m.id), esc(m.agent || "Duke"), esc(M.DIFFICULTIES[m.level || 0] || "Easy"), m.done ? "Ready to complete" : "Open"];
    });
    var rewards = tryCall(function () { return M.refreshRewards(s); }, []) || [];
    var rewardRows = rewards.map(function (r) {
      return [esc("Slot " + ((r.slot || 0) + 1)),
        esc(itemName(r.item)) + (r.kind === "book" ? " · player-observed, not official" : ""),
        num(r.qty), num(r.price) + " credits"];
    });
    var body = rowsOf(status) +
      '<h3 class="rf-shell-h">Your contracts</h3>' +
      table(["Contract", "Agent", "Difficulty", "State"], heldRows) +
      '<h3 class="rf-shell-h">Mission credit rewards</h3>' +
      table(["Slot", "Item", "Qty", "Price"], rewardRows) +
      '<p class="small muted">Book rewards are priced from the player-observed band, not an official price. A book the player already owns is never offered, and Duke - My Story is never offered.</p>' +
      '<p class="small muted">A new Duke contract comes at midnight, up to 3 at once (5 in a Logistics Management company of 3★ or more). A finished contract waits for you until you press complete. ' +
        "The reward board has 6 rows; buying one swaps it, and unsold rows swap every 7 days. George gives new players their first contracts; Anonymous opens at level 5 with one mission: 10 contracts for an honor and 100 credits. Amanda is not released yet. Three mission awards exist: Introduction: Duke, Earn 10,000 mission credits, Complete 1,000 contracts.</p>" +
      "<div class='rf-actions'>" + wrap("missions")(s) + "</div>";
    return card("Missions", "Standing, contracts and the mission credit board.", body, "rift-shell-card-missions");
  }

  /* Points: the balance, the full Points Building table, the honour bars, the
     ways to earn and the points market, all read from RC.points. */
  function pointsCard(s) {
    var P = tryCall(function () { return RC.points; }, null);
    if (!P) return card("Points", "The points module is not loaded.", "", "rift-shell-card-points");
    var p = s.player || {};
    var resets = p.meritResets || 0;
    var orders = tryCall(function () { return RC.pointsMarket.orders(s).length; }, 0);
    var status = [
      row("<span>Points balance</span>", num(p.points || 0)),
      row("<span>Points Market orders open</span>", num(orders)),
      row("<span>Next merit reset</span>", num(tryCall(function () { return RC.points.meritResetCost(resets); }, 0)) + " points")
    ];
    var build = (P.BUILDING || []).map(function (b) {
      return [esc(b.name), num(b.cost), esc(b.note || "")];
    });
    var bars = (P.HONOR_BARS || []).map(function (b) {
      return [esc(b.name), num(b.cost), "Level " + num(b.level)];
    });
    var earn = (P.EARN || []).map(function (t) { return row("<span>" + esc(t) + "</span>", ""); });
    var styles = (P.OTHER_STYLES || []).map(function (t) { return "<li>" + esc(t.name) + " — " + num(t.cost) + " points</li>"; }).join("");
    var body = rowsOf(status) +
      '<h3 class="rf-shell-h">Points Building</h3>' +
      table(["Item", "Price", "Notes"], build) +
      '<p class="small muted">Also in the building: <ul>' + styles + "</ul></p>" +
      '<h3 class="rf-shell-h">Honor bars</h3>' +
      table(["Honor bar", "Points", "Level"], bars) +
      '<h3 class="rf-shell-h">Ways to earn points</h3>' + rowsOf(earn) +
      '<p class="small muted">Points Market: a point is capped at ' + money(P.MARKET_CAP) + ", the price moves with demand, your own order shows first and you can remove it. Enemies are blocked from the points market, the item market, the bazaar, property (Allow/Disallow Exchanges on the enemies list).</p>" +
      '<p class="small muted">This city wires Refill, One Merit and Reset Merits from the building table; the other rows show the published price only.</p>' +
      "<div class='rf-actions'>" + wrap("points")(s) + "</div>";
    return card("Points", "The Points Building, the points market and how to earn points.", body, "rift-shell-card-points");
  }

  /* Travel Agency: the eleven destinations with and without the book, the
     travel state and the three shop kinds, all read from RC.travel. */
  function travelAgencyCard(s) {
    var T = tryCall(function () { return RC.travel; }, null);
    if (!T) return card("Travel Agency", "The travel module is not loaded.", "", "rift-shell-card-travelagency");
    var p = s.player || {};
    var t = p.travel;
    var dest = t ? tryCall(function () { return T.destById(t.to); }, null) : null;
    var status = [
      row("<span>Your level</span>", num(p.level || 1) + " · travel opens at level " + num(T.MIN_LEVEL)),
      row("<span>Travel status</span>", t ? ((t.direction === "back" ? "Returning home from " : "In the air to ") + esc(dest ? dest.name : t.to) + " · " + mins(Math.max(0, t.landsAt - now())) + " left") : (T.isAway(s) ? "Abroad in " + esc(p.country || "?") : "On the ground in Rift City")),
      row("<span>Book Mailing Yourself Abroad</span>", tryCall(function () { return T.bookActive(s, now()); }, false) ? "Active: 25% off flight time" : "Not active"),
      row("<span>Carry slots</span>", num(T.BASE_CAPACITY) + " base · " + num(T.PERK_CAPACITY) + " with WLT, airstrip and pilot, or Business Class · " + num(T.CAPACITY_CAP) + " cap · " + num(T.TOURISM_CAPACITY) + " on Tourism Day"),
      row("<span>Flight variance and grace</span>", Math.round(T.VARIANCE * 100) + "% either way · " + Math.round(T.GRACE_MS / 1000) + " seconds after landing")
    ];
    var noBook = (T.DESTS || []).map(function (d) {
      return [esc(d.name), mins(d.minutes * 60000), mins(d.airstrip * 60000), mins(d.wlt * 60000), mins(d.business * 60000), money(d.cost)];
    });
    var withBook = (T.DESTS || []).map(function (d) {
      return [esc(d.name), mins(tryCall(function () { return T.bookMinutes(d, "standard"); }, d.minutes) * 60000),
        mins(tryCall(function () { return T.bookMinutes(d, "airstrip"); }, d.airstrip) * 60000),
        mins(tryCall(function () { return T.bookMinutes(d, "wlt"); }, d.wlt) * 60000),
        mins(tryCall(function () { return T.bookMinutes(d, "business"); }, d.business) * 60000), money(d.cost)];
    });
    var heads = ["Destination", "Standard", "Airstrip", "WLT", "Business Class", "Price"];
    var shops = (T.SHOP_IDS || []).map(function (id) { return esc((T.SHOP_NAMES || {})[id] || id); }).join(" · ");
    var body = rowsOf(status) +
      '<h3 class="rf-shell-h">Without Book</h3>' + table(heads, noBook) +
      '<details class="small"><summary>With Book (25% less time)</summary>' + table(heads, withBook) + "</details>" +
      '<p class="small muted">WLT flights are free and show as Private. Business Class needs a Business Class Ticket. Every kind of flight shares one carry bag: ' +
        "base 10 slots, 15 with an airstrip and pilot, WLT or Business Class. Suitcases (largest one only): Small $2,000,000 +1, Medium $4,000,000 +2, Large $10,000,000 +3. A Lingerie Store 3★ adds 2, a Cruise Line 3★ adds 2 and 10★ adds 3, the Excursion faction branch adds 1 per upgrade to 10, and the book Smuggling For Novices adds 10 for 31 days. Tourism Day doubles the slots. Flower Shop 7★ adds 5 for flowers and Toy Shop 7★ adds 5 for plushies (not doubled on Tourism Day). The cap is 43, or 86 on Tourism Day with Cruise Line 10★ and the book.</p>" +
      '<p class="small muted">Shops abroad: ' + shops + ". Black Market buys at its own price; the rest pay 75% of the shop price. You can sell up to " + num(T.SELL_LIMIT) + " of each weapon or armour per trip.</p>" +
      '<p class="small muted">Abroad you can only use the travel bag. Players in the same country can send each other items or cash if the bag has room. A player in hospital abroad must wait, get a revive, or take medicine (or have it sent). A 5★ Logistics Management company lets you fly home from hospital. Attacking is blocked while travelling; players on the same soil can fight, unless the target has not moved for 168 hours (hiding out). Weapons and armour are allowed on the plane again since October 2026; worn clothes take no slot.</p>' +
      "<div class='rf-actions'>" + wrap("travelagency")(s) + "</div>";
    return card("Travel Agency", "Eleven destinations, four flight kinds and the carry rules.", body, "rift-shell-card-travelagency");
  }

  /* Cards are redrawn when a figure they print moves, not only when the
     header's own figures do. */
  function pageMark(pageId) {
    var s = state();
    if (!s || !s.player) return "";
    var p = s.player;
    var parts = [p.nerve, p.energy, p.life, p.hospitalUntil, p.jailUntil, p.medicalCooldown,
      p.cash, p.points, p.credits, p.crimeChain, p.crimeXp, p.crimeSkill, p.demoralised,
      p.merits, p.education && p.education.id, p.education && p.education.endsAt,
      p.job && p.job.ladder, p.job && p.job.idx, p.job && p.job.points,
      p.jobInterview && p.jobInterview.passed, p.jobInterview && p.jobInterview.day,
      (p.mission || []).length, p.dukeDay, (p.courses || []).length, p.meritResetArm,
      (s.listings || []).length, ((s.pointsMarket && s.pointsMarket.orders) || []).length,
      p.travel && p.travel.to, p.travel && p.travel.direction, p.travel && p.travel.landsAt, p.country];
    parts.push((p.enhancers && Object.keys(p.enhancers).join(",")) || "");
    if (pageId === "hospital") parts.push(hospitalMark());
    return parts.join("|");
  }

  /* Issue #71 part 3: the sidebar gate. One table decides every gated row,
     using the city's own placeUnlocked table so Quick Links and the sidebar
     can never disagree, plus the Bazaar purchase. In bed only the in-bed
     items remain, and Missions still waits for level 2. */
  var NAV_PLACE = {
    "Missions": "missions", "Mission": "missions",
    "Racing": "raceway",
    "Nikeh Performance": "nikeh",
    "Travel Agency": "travelagency",
    "Museum": "museum",
    "Stock Exchange": "stockmarket",
  };
  var IN_BED_LABELS = ["Areas", "City Map", "City", "Items", "Missions", "Mission",
    "Newspaper", "Hospital", "Forum", "Forums", "Hall of Fame", "Faction",
    "My Faction", "Invite Players", "Recruit Citizens", "Calendar", "Rules", "Lists"];
  function navAllowed(label, s) {
    var name = String(label == null ? "" : label).trim().replace(/\s*\(\d+\)$/, "");
    if (!s || !s.player) return true;
    var inBed = (s.player.hospitalUntil || 0) > now();
    if (inBed && IN_BED_LABELS.indexOf(name) < 0) return false;
    if (name === "Bazaar") {
      return !!(RC.bazaar && typeof RC.bazaar.owned === "function"
        ? RC.bazaar.owned(s) : (s.player && s.player.bazaar));
    }
    var place = NAV_PLACE[name];
    if (place && RC.city && RC.city.placeUnlocked) {
      return !!RC.city.placeUnlocked(s, { id: place });
    }
    return true;
  }
  function applyNavGate(s) {
    if (!doc) return;
    var nodes = doc.querySelectorAll(".sb-nav .nav-item, .mobile-nav .mnav-item, #rift-shell-nav .nav-item");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var label = String(el.textContent || "").trim().replace(/\s*\(\d+\)$/, "");
      var allowed = navAllowed(label, s);
      /* Issue #143 item 2: compare before writing so an idle gate is silent. */
      if (allowed) {
        if (el.hasAttribute("hidden")) el.removeAttribute("hidden");
      } else if (!el.hasAttribute("hidden") || el.getAttribute("hidden") !== "") {
        el.setAttribute("hidden", "");
      }
    }
  }
  function trimHospitalNav(s) { applyNavGate(s); }

  /* Issue #79: the touchscreen preference puts the rail at the top on a phone
     when Topbar (legacy) is chosen. Above 981px the stylesheet ignores it. */
  function applyTouchNav(s) {
    if (!doc || !doc.documentElement) return;
    if (!s) s = state();
    var mode = "flyout";
    try { if (s && RC.settings && RC.settings.get) mode = RC.settings.get(s).touchscreenNav; } catch (e) { mode = "flyout"; }
    var root = doc.documentElement;
    if (mode === "topbar") {
      if (root.setAttribute && root.getAttribute("data-rf-touchnav") !== "topbar") root.setAttribute("data-rf-touchnav", "topbar");
    } else if (root.removeAttribute && root.getAttribute("data-rf-touchnav")) {
      root.removeAttribute("data-rf-touchnav");
    }
  }

  /* Issue #145 item 9: the sidebar bars carry the countdown or FULL, the
     four tick rows and the label colon. The phone row uses the same text but
     hides the name and counter. Values come from the engine state only. */
  function meterKindOf(m) {
    var fill = m && m.querySelector ? m.querySelector(".meter-fill") : null;
    var cls = fill ? String(fill.className || "") : "";
    var mm = /tone-(energy|nerve|happy|life)/.exec(cls);
    if (mm) return mm[1];
    var label = m && m.querySelector ? m.querySelector(".meter-label") : null;
    var txt = String((label && label.textContent) || "").toLowerCase();
    if (txt.indexOf("energy") >= 0) return "energy";
    if (txt.indexOf("nerve") >= 0) return "nerve";
    if (txt.indexOf("happy") >= 0) return "happy";
    if (txt.indexOf("life") >= 0) return "life";
    return "";
  }
  function meterMaxOf(kind, s) {
    var clock = RC.clock || {}, util = RC.util || {};
    if (kind === "energy") return Number(tryCall(function () { return clock.maxEnergy ? clock.maxEnergy(s) : 100; }, 100)) || 100;
    if (kind === "nerve") return Number(tryCall(function () { return clock.maxNerve ? clock.maxNerve(s) : 20; }, 20)) || 20;
    if (kind === "happy") return Number(tryCall(function () { return clock.maxHappy ? clock.maxHappy(s) : 100; }, 100)) || 100;
    if (kind === "life") return Number(tryCall(function () { return clock.maxLife ? clock.maxLife(s) : (util.maxLife ? util.maxLife(s) : 100); }, 100)) || 100;
    return 100;
  }
  function meterValueOf(kind, s) {
    var p = (s && s.player) || {};
    if (kind === "happy") return Number(p.happiness) || 0;
    return Number(p[kind]) || 0;
  }
  function meterStepMs(kind, s) {
    var clock = RC.clock || {};
    if (kind === "energy") return Number(tryCall(function () { return clock.donator && clock.donator(s) ? clock.ENERGY_STEP_MS_DONATOR : clock.ENERGY_STEP_MS; }, 900000)) || 900000;
    if (kind === "nerve") return Number(clock.NERVE_STEP_MS) || 300000;
    if (kind === "happy") return Number(clock.HAPPY_STEP_MS) || 900000;
    if (kind === "life") return Number(clock.LIFE_STEP_MS) || 300000;
    return 300000;
  }
  function meterCountdown(kind, s, at) {
    var step = meterStepMs(kind, s);
    var boostKey = kind === "energy" ? "energyRegen" : kind === "nerve" ? "nerveRegen" : kind === "life" ? "lifeRegen" : "happyRegen";
    var boost = 1 + Number(tryCall(function () { return RC.util.bonus(s, "regen"); }, 0) || 0) + Number(tryCall(function () { return RC.util.bonus(s, boostKey); }, 0) || 0);
    if (!(boost > 0)) boost = 1;
    var left = step - ((((Number(at) || 0) % step) + step) % step);
    if (left <= 0) left = step;
    left = left / boost;
    var sec = Math.max(0, Math.ceil(left / 1000));
    var mm = Math.floor(sec / 60), ss = sec % 60;
    return (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
  }
  function paintSidebarMeters() {
    if (!doc) return;
    var s = state();
    if (!s) return;
    var meters = doc.querySelectorAll(".sidebar .sb-meters .meter.meter-compact, .mob-vitals .meter.meter-compact");
    var at = now();
    for (var i = 0; i < meters.length; i++) {
      var m = meters[i];
      var kind = meterKindOf(m);
      if (!kind) continue;
      if (m.getAttribute("data-rf-meter") !== kind) m.setAttribute("data-rf-meter", kind);
      var label = m.querySelector(".meter-label");
      var proper = kind.charAt(0).toUpperCase() + kind.slice(1) + ":";
      if (label && label.textContent !== proper) label.textContent = proper;
      var top = m.querySelector(".meter-top");
      var counter = m.querySelector(".rf-meter-counter");
      if (top && !counter) {
        counter = doc.createElement("span");
        counter.className = "rf-meter-counter";
        top.appendChild(counter);
      }
      var val = meterValueOf(kind, s), max = meterMaxOf(kind, s);
      var txt = val >= max - 0.0001 ? "FULL" : meterCountdown(kind, s, at);
      if (counter && counter.textContent !== txt) counter.textContent = txt;
      var ticks = m.querySelector(".rf-meter-ticks");
      var want = kind === "energy" ? 3 : kind === "nerve" ? 3 : kind === "happy" ? 9 : 19;
      if (!ticks) {
        ticks = doc.createElement("span");
        ticks.className = "rf-meter-ticks";
        ticks.setAttribute("aria-hidden", "true");
        m.appendChild(ticks);
      }
      if (ticks.getAttribute("data-count") !== String(want)) {
        var marks = "";
        for (var k = 0; k < want; k++) marks += "<i></i>";
        ticks.innerHTML = marks;
        ticks.setAttribute("data-count", String(want));
      }
    }
  }

  /* Issue #124: one button family. The pass gives every row of buttons the
     grid row class, then fits the label to the cell instead of the cell to the
     label. A row that overflows at 11px drops to 10px and may wrap to two
     lines; a row that still overflows is marked data-btn-tight so a test can
     fail on it and the label has to be shortened in the source. */
  var btnFitQueued = false;
  var BTN_SKIP = "#rift-shell-nav, #rift-shell-tab, .sb-nav, .mobile-nav, .rf-frame-links, .sb-theme, #rf-drawer-close, .rf-drawer, .rift-drawer";
  function isBtnCell(el) {
    return !!(el && el.matches && el.matches(".btn, .tab, .award-tab, .award-filter, .rf-city-tab, .rf-view, .pref-btn, .rf-staff-pencilbtn"));
  }
  function isTabCell(el) {
    return !!(el && el.matches && el.matches(".tab, .award-tab, .rf-city-tab, .rf-view"));
  }
  function fitButtons() {
    if (!doc) return;
    var all = doc.querySelectorAll(".btn, .tab, .award-tab, .award-filter, .rf-city-tab, .rf-view, .pref-btn, .rf-staff-pencilbtn");
    var rows = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.closest && el.closest(BTN_SKIP)) continue;
      var parent = el.parentElement;
      if (!parent || !parent.children || !parent.children.length) continue;
      if (parent.closest && parent.closest(BTN_SKIP)) continue;
      var kids = parent.children, isRow = true, tabs = true;
      for (var k = 0; k < kids.length; k++) {
        if (!isBtnCell(kids[k])) { isRow = false; break; }
        if (!isTabCell(kids[k])) tabs = false;
      }
      if (!isRow) continue;
      if (!parent.classList.contains("btn-row")) parent.classList.add("btn-row");
      if (tabs && !parent.classList.contains("is-tabs")) parent.classList.add("is-tabs");
      if (rows.indexOf(parent) < 0) rows.push(parent);
    }
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r], cells = row.children, overflow = false, measured = false;
      for (var j = 0; j < cells.length; j++) {
        if (!isBtnCell(cells[j])) continue;
        if (cells[j].classList.contains("is-long")) cells[j].classList.remove("is-long");
        if (cells[j].clientWidth > 0) {
          measured = true;
          if (cells[j].scrollWidth > cells[j].clientWidth + 0.5) overflow = true;
        }
      }
      if (overflow) {
        for (var j2 = 0; j2 < cells.length; j2++) if (isBtnCell(cells[j2]) && !cells[j2].classList.contains("is-long")) cells[j2].classList.add("is-long");
        var still = false;
        for (var j3 = 0; j3 < cells.length; j3++) {
          if (!isBtnCell(cells[j3])) continue;
          if (cells[j3].clientWidth > 0 && cells[j3].scrollWidth > cells[j3].clientWidth + 0.5) still = true;
        }
        if (still) { if (!row.hasAttribute("data-btn-tight")) row.setAttribute("data-btn-tight", ""); }
        else if (row.hasAttribute("data-btn-tight")) row.removeAttribute("data-btn-tight");
      } else if (row.hasAttribute("data-btn-tight")) {
        row.removeAttribute("data-btn-tight");
      }
      void measured;
    }
  }
  function scheduleBtnFit() {
    if (btnFitQueued || !doc) return;
    btnFitQueued = true;
    var run = function () { btnFitQueued = false; try { fitButtons(); } catch (e) {} };
    if (typeof global.requestAnimationFrame === "function") global.requestAnimationFrame(run);
    else setTimeout(run, 0);
  }
  var BTN_QUERY = ".btn, .tab, .award-tab, .award-filter, .rf-city-tab, .rf-view, .pref-btn, .rf-staff-pencilbtn";
  function btnSubtreeRelevant(node) {
    if (!node) return false;
    if (node.nodeType === 3) node = node.parentNode;
    if (!node || node.nodeType !== 1) return false;
    if (node.closest && node.closest(BTN_SKIP)) return false;
    if (isBtnCell(node)) return true;
    if (node.closest && node.closest(BTN_QUERY)) return true;
    if (node.querySelector && node.querySelector(BTN_QUERY)) return true;
    return !!(node.classList && node.classList.contains("btn-row"));
  }
  function btnFitRecordRelevant(m) {
    if (!m) return false;
    if (m.type === "attributes") {
      var at = m.target;
      if (!at || at.nodeType !== 1) return false;
      if (at.closest && at.closest(BTN_SKIP)) return false;
      return isBtnCell(at) || !!(at.querySelector && at.querySelector(BTN_QUERY));
    }
    var t = m.target;
    if (t && t.nodeType === 3) t = t.parentNode;
    if (t && t.nodeType === 1 && t.closest && t.closest(BTN_QUERY) && !(t.closest(BTN_SKIP))) return true;
    var added = m.addedNodes || [], removed = m.removedNodes || [], i;
    for (i = 0; i < added.length; i++) if (btnSubtreeRelevant(added[i])) return true;
    for (i = 0; i < removed.length; i++) if (btnSubtreeRelevant(removed[i])) return true;
    return false;
  }

  function pageScrollY() {
    if (!doc) return 0;
    return global.pageYOffset || (doc.scrollingElement && doc.scrollingElement.scrollTop) ||
      (doc.documentElement && doc.documentElement.scrollTop) || 0;
  }
  function restorePageScrollY(y) {
    if (!doc || !y) return;
    if (typeof global.scrollTo === "function") global.scrollTo(global.scrollX || 0, y);
    if (doc.scrollingElement && doc.scrollingElement.scrollTop !== y) doc.scrollingElement.scrollTop = y;
    if (doc.documentElement && doc.documentElement.scrollTop !== y) doc.documentElement.scrollTop = y;
  }

  function paint() {
    if (!doc) return;
    var s = state();
    var body = doc.body;
    var keepY = pendingScrollY != null ? pendingScrollY : (active && active === lastPaintScreen ? pageScrollY() : 0);
    pendingScrollY = null;
    applyTouchNav(s);
    ensureIcons();
    if (body && body.classList) {
      body.classList.toggle("rf-shell-mode", !!active);
      body.classList.toggle("rf-home-open", active === "home");
    }
    var host = pageHost();
    if (active) {
      var slot = screenSlot();
      if (slot) slot.innerHTML = screenHtml(active, s);
      if (active === "crimes") { syncCrimeBanners(s); tryCall(function () { drawPickpocketVisuals(s); }, null); }
      paintRail();
    }
    if (!active) {
      var slot = doc.getElementById("rift-shell-slot");
      if (slot && slot.innerHTML) slot.innerHTML = "";
    }
    syncCards(true);
    paintHost();
    paintHeader();
    paintTitle();
    paintBadges();
    paintSidebarMeters();
    paintTopClock();
    paintResult();
    trimHospitalNav(s);
    scheduleBtnFit();
    restorePageScrollY(keepY);
    lastPaintScreen = active;
  }

  /* The frame's own display and column. It is drawn after every card pass, so
     a card made in a later sync can never be left hidden. */
  function paintHost() {
    var host = pageHost();
    if (!host) return;
    var box = doc.getElementById("rift-shell-pages");
    var hasCard = !!(box && box.children.length);
    host.style.display = active || hasCard ? "" : "none";
    host.setAttribute("data-rf-mode", active ? "page" : hasCard ? "card" : "none");
    if (doc.body && doc.body.classList) {
      doc.body.classList.toggle("rf-card-mode", !active && hasCard);
      /* Issue #112: Items and Marketplace are rebuilt as shell cards; the
         bundled client's own copies stay in the DOM but are not shown. */
      var pid = !active ? PAGES[pageLabel()] : "";
      doc.body.classList.toggle("rf-rebuilt-page", pid === "items" || pid === "market" || pid === "gym" || pid === "crimes");
    }
    fitHost(host);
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
    var mark = stamp() + "|" + pageId + "|" + pageMark(pageId);
    if (!force && box.getAttribute("data-rf-stamp") === mark) return;
    box.setAttribute("data-rf-stamp", mark);
    box.innerHTML = pageCardHtml(pageId, state());
  }

  /* The rail's own list sits in one box inside the panel. The panel holds the
     phone's whole height and the box scrolls, so a drag moves the list and the
     panel never grows past the bottom bar. */
  function railScroll(rail) {
    var box = rail.querySelector("#rift-shell-scroll");
    if (box) return box;
    box = doc.createElement("div");
    box.id = "rift-shell-scroll";
    var kids = [].slice.call(rail.childNodes);
    for (var i = 0; i < kids.length; i++) box.appendChild(kids[i]);
    rail.appendChild(box);
    return box;
  }

  /* The rail's own group. It is drawn in the page's own layer, beside the
     client's tree, so a redraw of the side slider can never disturb it and it
     can never disturb the slider: the client owns every node in its root. */
  /* The phone's own lists: three groups the owner can fold, and the theme
     buttons and Sign out at the foot. A client page carries `data-rift-page`,
     so a tap presses that page's own tab; a page this file draws carries
     `data-rift-route`, as it always has. */
  function phoneGroup(scroll, g) {
    var group = doc.createElement("div");
    group.className = "nav-group";
    group.setAttribute("data-group", g.id);
    var head = doc.createElement("button");
    head.type = "button";
    head.className = "nav-head";
    head.setAttribute("aria-expanded", "false");
    head.innerHTML = "<span>" + esc(g.label) + "</span><span class='nav-chev' aria-hidden='true'>\u25be</span>";
    group.appendChild(head);
    var list = doc.createElement("div");
    list.className = "nav-list";
    g.items.forEach(function (it) {
      var b = doc.createElement("button");
      b.type = "button";
      b.className = "nav-item";
      if (it.screen) b.setAttribute("data-rift-route", it.screen);
      else b.setAttribute("data-rift-page", it.page);
      b.setAttribute("data-rf-icon", it.icon || "");
      b.innerHTML = icon(it.icon) + "<span>" + esc(it.label) + "</span>" +
        (it.count ? '<b class="nav-count" data-rift-count="' + it.count + '">0</b>' : "");
      list.appendChild(b);
    });
    group.appendChild(list);
    scroll.appendChild(group);
  }

  function phoneFoot(scroll) {
    var foot = doc.createElement("div");
    foot.className = "nav-foot";
    var form = doc.createElement("form");
    form.className = "nav-signout";
    form.method = "post";
    form.action = "/auth/freebuff/signout";
    var out = doc.createElement("button");
    out.type = "submit";
    out.textContent = "Sign out";
    form.appendChild(out);
    foot.appendChild(form);
    scroll.appendChild(foot);
  }

  /* One width, one list. A desk keeps the three groups it always had; a phone
     gets every page in the owner's three groups. A change of width rebuilds
     the list and leaves the head and the foot in place. */
  function narrowNav() {
    var w = (doc && doc.documentElement && doc.documentElement.clientWidth) || global.innerWidth || 0;
    return w <= 980;
  }

  function bottomNavIcon(name) {
    var open = '<svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    if (name === "crimes") return open + '<path d="M9 2.2l5.8 2.1v4.3c0 3.3-2.4 5.8-5.8 7.2-3.4-1.4-5.8-3.9-5.8-7.2V4.3z"/><path d="M9 6.2v3.8"/><circle cx="9" cy="12.1" r=".55" fill="currentColor" stroke="none"/></svg>';
    if (name === "city") return open + '<path d="M2.4 15.8h13.2M3.4 15.8V7.2h4v8.6M7.4 15.8V4.2h4.2v11.6M11.6 15.8V8.4h3v7.4M5 9.4h.8M5 11.6h.8M9.2 6.4h.8M9.2 8.6h.8M9.2 10.8h.8M9.2 13h.8M13 10.4h.7M13 12.4h.7"/></svg>';
    if (name === "items") return open + '<path d="M2.6 6.2L9 2.8l6.4 3.4L9 9.6zM2.9 6.5v6.8L9 16.6l6.1-3.3V6.5M9 9.6v7"/></svg>';
    if (name === "messages") return open + '<rect x="2.2" y="4.1" width="13.6" height="9.8" rx="1"/><path d="M2.6 4.7L9 9.5l6.4-4.8"/></svg>';
    return open + '<circle cx="4" cy="9" r="1.15" fill="currentColor" stroke="none"/><circle cx="9" cy="9" r="1.15" fill="currentColor" stroke="none"/><circle cx="14" cy="9" r="1.15" fill="currentColor" stroke="none"/></svg>';
  }
  function syncBottomNav() {
    if (!doc || !doc.body) return;
    if (doc.querySelector(".rf-bottomnav")) return;
    var nav = doc.createElement("nav");
    nav.className = "rf-bottomnav";
    nav.setAttribute("aria-label", "Primary navigation");
    var pill = doc.createElement("div");
    pill.className = "rf-bottomnav-pill";
    [
      ["crimes", "Crimes"],
      ["city", "City"],
      ["items", "Items"],
      ["messages", "Messages"],
      ["more", "More"]
    ].forEach(function (it) {
      var b = doc.createElement("button");
      b.type = "button";
      b.className = "rf-bottomnav-item";
      b.setAttribute("data-rf-bottom", it[0]);
      b.setAttribute("aria-label", it[1]);
      b.title = it[1];
      b.innerHTML = bottomNavIcon(it[0]);
      pill.appendChild(b);
    });
    nav.appendChild(pill);
    doc.body.appendChild(nav);
  }

  function syncNav() {
    if (!doc || !doc.body) return;
    var rail = doc.getElementById("rift-shell-nav");
    if (!rail) {
      rail = doc.createElement("div");
      rail.id = "rift-shell-nav";
      doc.body.appendChild(rail);
    }
    var scroll = railScroll(rail);
    var kind = narrowNav() ? "phone" : "desk";
    if (rail.getAttribute("data-rf-nav") !== kind) {
      var old = scroll.querySelectorAll(".nav-group,.nav-foot");
      for (var o = 0; o < old.length; o++) old[o].parentNode.removeChild(old[o]);
      if (kind === "phone") {
        PHONE_NAV.forEach(function (g) { phoneGroup(scroll, g); });
        phoneFoot(scroll);
      } else {
        GROUPS.forEach(function (g) {
          var group = doc.createElement("div");
          group.className = "nav-group";
          group.setAttribute("data-group", g.id);
          var title = doc.createElement("span");
          title.className = "nav-title";
          title.textContent = g.label;
          group.appendChild(title);
          scroll.appendChild(group);
          SCREENS.filter(function (sc) { return (sc.group || "modules") === g.id; }).forEach(function (sc) {
            var b = doc.createElement("button");
            b.type = "button";
            b.className = "nav-item";
            b.setAttribute("data-rift-route", sc.id);
            b.innerHTML = icon(sc.icon) + "<span>" + esc(sc.label) + "</span>";
            group.appendChild(b);
          });
        });
      }
      rail.setAttribute("data-rf-nav", kind);
    }
    /* The MENU row and its close button sit on the panel itself, above the
       list, so they keep their place while the list scrolls under them. A
       long page list can never carry the close button off the screen. */
    var head = rail.querySelector("#rift-shell-head");
    if (!head) {
      head = doc.createElement("div");
      head.id = "rift-shell-head";
      var cap = doc.createElement("span");
      cap.textContent = "Menu";
      var shut = doc.createElement("button");
      shut.type = "button";
      shut.id = "rift-shell-close";
      shut.setAttribute("aria-label", "Close menu");
      shut.textContent = "\u00d7";
      head.appendChild(cap);
      head.appendChild(shut);
    }
    if (head.parentNode !== rail || head.nextSibling !== scroll) {
      rail.insertBefore(head, scroll);
    }
    if (!doc.getElementById("rift-shell-tab")) {
      var tabBtn = doc.createElement("button");
      tabBtn.type = "button";
      tabBtn.id = "rift-shell-tab";
      tabBtn.textContent = "Modules";
      doc.body.appendChild(tabBtn);
    }
    syncBottomNav();
    injectClientNav();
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
      var svg = sc ? icon(sc.icon) : icon(list[i].getAttribute("data-rf-icon") || "");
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
  /* The phone drawer takes the whole screen height and stops at the top of the
     bottom bar. The bar's height is measured when the drawer opens, so a bar
     with a safe-area inset never leaves the last page under it. The number goes
     on the root, because both phone lists read it: the rail below, and the
     client's own More drawer, which is drawn by the bundle. */
  function fitDrawer(target) {
    if (!doc) return;
    var bar = doc.querySelector(".mobile-nav");
    var br = bar && bar.getBoundingClientRect ? bar.getBoundingClientRect() : null;
    var vh = global.innerHeight || 0;
    var bottom = br && br.top > 0 && vh > 0 ? Math.max(0, Math.round(vh - br.top)) + "px" : "";
    [doc.documentElement, target].forEach(function (el) {
      if (!el || !el.style) return;
      el.style.removeProperty("--rf-drawer-top");
      if (bottom) el.style.setProperty("--rf-drawer-bottom", bottom);
      else el.style.removeProperty("--rf-drawer-bottom");
    });
  }
  /* The list inside a drawer starts at its first page every time it opens. */
  function resetScroll(el) {
    if (!el || !el.querySelector) return;
    var sc = el.querySelector("#rift-shell-scroll") || el.querySelector(".sb-nav") || el;
    if (sc && sc.scrollTop) sc.scrollTop = 0;
  }
  function fitRail(r) { fitDrawer(r); }

  /* The page behind the open drawer does not scroll: the drawer is the only
     thing that moves under a finger. The body's own overflow is put back when
     the drawer shuts. */
  var pageOverflow = null;
  function lockPage(on) {
    if (!doc || !doc.body) return;
    if (on) {
      if (pageOverflow === null) pageOverflow = doc.body.style.overflow || "";
      doc.body.style.overflow = "hidden";
    } else if (pageOverflow !== null) {
      doc.body.style.overflow = pageOverflow;
      pageOverflow = null;
    }
  }

  /* The client draws a second phone list of its own: the More drawer, which
     holds every page from Life down. It is not the same component as the rail
     above, so it cannot share its code; it shares the rules and the measured
     room instead, and this watch keeps the page behind it still while it is up
     and puts the page back when the drawer shuts. */
  var clientDrawer = null;
  function clientEl() { return doc ? doc.querySelector(".app > .sidebar") || doc.querySelector(".sidebar") : null; }

  /* Issue #61: the client's own sidebar is the one sidebar on a desk. The
     shell's screens and the twenty-four places are drawn into its nav, in one
     Areas group, so the visible sidebar carries every page and no rail sits
     off-screen. React redraws its nav; the dead-node watch below puts the
     extra groups back whenever a redraw drops them. */
  function injectClientNav() {
    if (!doc) return;
    var nav = doc.querySelector(".app > .sidebar .sb-nav") || doc.querySelector(".sidebar .sb-nav");
    if (!nav || nav.querySelector(".nav-group[data-rift-extra]")) return;
    var specs = [
      { id: "extra-modules", label: "Modules", group: "modules" },
      { id: "extra-city", label: "City Pages", group: "city" },
      { id: "extra-community", label: "Community", group: "community" },
      { id: "extra-lists", label: "Lists", group: "lists" },
      { id: "extra-areas", label: "Areas", group: "places" }
    ];
    specs.forEach(function (sp) {
      var list = SCREENS.filter(function (sc) { return (sc.group || "modules") === sp.group; });
      if (!list.length) return;
      var group = doc.createElement("div");
      group.className = "nav-group";
      group.setAttribute("data-group", sp.id);
      group.setAttribute("data-rift-extra", "1");
      var title = doc.createElement("span");
      title.className = "nav-title";
      title.textContent = sp.label;
      group.appendChild(title);
      list.forEach(function (sc) {
        var b = doc.createElement("button");
        b.type = "button";
        b.className = "nav-item";
        b.setAttribute("data-rift-route", sc.id);
        b.setAttribute("data-rift-extra", "1");
        if (!navAllowed(sc.label, state())) b.setAttribute("hidden", "");
        b.innerHTML = "<span>" + esc(sc.label) + "</span>" +
          (sc.count ? '<b class="nav-count" data-rift-count="' + sc.count + '">0</b>' : "");
        group.appendChild(b);
      });
      nav.appendChild(group);
    });
  }
  function clientOpen() {
    var side = clientEl();
    return !!(side && side.classList && side.classList.contains("open"));
  }
  function syncClientDrawer() {
    if (!doc) return;
    var side = clientEl();
    var open = clientOpen();
    var narrow = doc.documentElement ? (doc.documentElement.clientWidth || 0) <= 980 : false;
    if (open === clientDrawer) return;
    clientDrawer = open;
    if (open && narrow) {
      fitDrawer(side);
      resetScroll(side);
    }
    if (doc.body && doc.body.classList) {
      doc.body.classList[open && narrow ? "add" : "remove"]("rf-client-rail-open");
    }
  }

  function setRail(open) {
    var r = railEl();
    if (!r) return false;
    if (r.classList) r.classList[open ? "add" : "remove"]("is-open");
    if (doc.body && doc.body.classList) doc.body.classList[open ? "add" : "remove"]("rf-rail-open");
    r.setAttribute("aria-hidden", open ? "false" : "true");
    var tab = doc.getElementById("rift-shell-tab");
    if (tab) tab.setAttribute("aria-expanded", open ? "true" : "false");
    var narrow = narrowNav();
    if (open && narrow) {
      foldGroups(null);
      fitRail(r);
      resetScroll(r);
    }
    lockPage(open && narrow);
    return open;
  }
  function closeRail() { return setRail(false); }
  function toggleRail() { return setRail(!railOpen()); }

  /* Every page in the list marks itself while it is the page on screen: a
     screen by its route, a client page by the tab it pressed. */
  function paintRail() {
    if (!doc) return;
    ensureIcons();
    var lbl = active ? null : pageLabel();
    injectClientNav();
    applyNavGate(state());
    var list = doc.querySelectorAll("#rift-shell-nav .nav-item, .sb-nav .nav-item[data-rift-route]");
    for (var i = 0; i < list.length; i++) {
      var route = list[i].getAttribute("data-rift-route");
      var page = list[i].getAttribute("data-rift-page");
      var on = route ? route === active : (!!page && !active && page === lbl);
      if (on && !list[i].classList.contains("active")) list[i].classList.add("active");
      else if (!on && list[i].classList.contains("active")) list[i].classList.remove("active");
    }
  }

  /* The phone's groups start folded, and one open group folds the last, so the
     list never turns into the wall of forty rows it replaced. */
  function foldGroups(except) {
    if (!doc) return;
    var groups = doc.querySelectorAll("#rift-shell-nav .nav-group");
    for (var i = 0; i < groups.length; i++) {
      var on = groups[i] === except;
      groups[i].classList[on ? "add" : "remove"]("is-open");
      var head = groups[i].querySelector(".nav-head");
      if (head) head.setAttribute("aria-expanded", on ? "true" : "false");
    }
  }
  function toggleGroup(group) {
    if (!group) return;
    foldGroups(group.classList.contains("is-open") ? null : group);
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

  /* The client's top bar prints the name of its own route ("Gym"). While a
     shell page is open the bar prints that page's name, and when none is open
     it prints the client page's name, so the bar always names what is shown. */
  function pageTitle() {
    if (active) {
      for (var i = 0; i < SCREENS.length; i++) if (SCREENS[i].id === active) return SCREENS[i].label;
    }
    return pageLabel();
  }

  function paintTitle() {
    if (!doc) return;
    var el = doc.querySelector(".topbar-title h2");
    if (!el) return;
    var label = pageTitle();
    if (active === "crimes") label = crimeTitleFor(state());
    if (!label) return;
    if (el.textContent !== label) el.textContent = label;
  }

  /* The count on the Events tab, drawn by the client, and on the Event Log tab. */
  var lastBadgePaint = -Infinity;
  /* Issue #139: the ticker keeps its own clock. A badge paint for any other
     reason never postpones it. */
  var lastTickerTick = -Infinity;
  function paintBadges() {
    if (!doc) return;
    lastBadgePaint = now();
    var s = state();
    if (!s) return;
    var n = Number(tryCall(function () { return RC.events.unreadCount(s); }, 0)) || 0;
    var want = n > 0 ? "(" + n + ")" : "";
    var items = doc.querySelectorAll(".sb-nav .nav-item");
    for (var i = 0; i < items.length; i++) {
      var label = String(items[i].textContent || "").trim().replace(/\s*\(\d+\)$/, "");
      var mine = items[i].getAttribute("data-rift-route") === "events";
      if (label !== "Events" && !mine) continue;
      var badge = items[i].querySelector(".rf-event-count");
      if (n > 0 && !badge) {
        badge = doc.createElement("span");
        badge.className = "rf-event-count";
        items[i].appendChild(badge);
      }
      if (badge && badge.textContent !== want) badge.textContent = want;
      if (n > 0 && !items[i].classList.contains("rf-has-events")) items[i].classList.add("rf-has-events");
      if (n <= 0 && items[i].classList.contains("rf-has-events")) items[i].classList.remove("rf-has-events");
    }
    var logTab = doc.querySelector('#rift-shell-nav .nav-item[data-rift-route="events"]');
    if (logTab) {
      var b2 = logTab.querySelector(".rf-event-count");
      if (n > 0 && !b2) {
        b2 = doc.createElement("span");
        b2.className = "rf-event-count";
        logTab.appendChild(b2);
      }
      if (b2 && b2.textContent !== want) b2.textContent = want;
    }
    /* Issue #75: the Lists rows carry the live counts of their pages. */
    var countOf = function (key) {
      if (key === "friends" || key === "enemies") {
        tryCall(function () { RC.friends.seed(s); }, null);
        return tryCall(function () { return RC.friends.rows(s, key).length; }, 0);
      }
      if (key === "targets") return tryCall(function () { return RC.targets.rows(s).length; }, 0);
      return 0;
    };
    var cboxes = doc.querySelectorAll("[data-rift-count]");
    for (i = 0; i < cboxes.length; i++) {
      var ckey = cboxes[i].getAttribute("data-rift-count");
      var cval = String(countOf(ckey));
      if (cboxes[i].textContent !== cval) cboxes[i].textContent = cval;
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
        /* An empty number box stays empty, so a verb can say an answer is
           required instead of reading the blank as zero (issue #58). */
        v = String(v == null ? "" : v).trim();
        if (v !== "") {
          v = Number(v);
          if (v !== v) v = 0;
        }
      }
      body[k] = v;
    }
    return body;
  }

  /* Issue #89: the answer to a press prints at the top of the card body, the
     way the bank answers in its own panel. It lives in the card, so a new
     screen starts with it hidden and the route change clears it. */
  function resultBox() {
    if (!doc) return null;
    var el = doc.getElementById("rift-shell-result");
    if (el && el.parentNode && el.parentNode.classList &&
        (el.parentNode.classList.contains("panel-body") || el.parentNode.classList.contains("rf-frame-body"))) {
      return el;
    }
    var scope = active ? "#rift-shell-slot" : "#rift-shell-pages";
    var host = doc.querySelector(scope + " .panel-body, " + scope + " .rf-frame-body");
    if (!host) host = doc.querySelector("#rift-shell-slot .panel-body, #rift-shell-pages .panel-body, #rift-shell-slot .rf-frame-body, #rift-shell-pages .rf-frame-body");
    if (!host) return null;
    if (!el) {
      el = doc.createElement("div");
      el.id = "rift-shell-result";
      el.className = "rf-shell-result";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      el.setAttribute("hidden", "");
    } else if (el.parentNode) {
      el.parentNode.removeChild(el);
    }
    host.insertBefore(el, host.firstChild);
    return el;
  }

  function paintResult() {
    var el = resultBox();
    if (!el) return;
    var text = lastResult ? String(lastResult.text || "") : "";
    if (!text) {
      el.textContent = "";
      el.setAttribute("hidden", "");
      el.removeAttribute("data-bad");
      return;
    }
    if (el.textContent !== text) el.textContent = text;
    el.removeAttribute("hidden");
    if (lastResult.bad) el.setAttribute("data-bad", "1");
    else el.removeAttribute("data-bad");
    if (active !== "gym" && typeof el.scrollIntoView === "function" && el.getBoundingClientRect) {
      var r = el.getBoundingClientRect();
      var vh = global.innerHeight || (doc.documentElement && doc.documentElement.clientHeight) || 0;
      if (vh && (r.top < 0 || r.bottom > vh)) el.scrollIntoView({ block: "nearest" });
    }
  }

  function perform(name, body) {
    lastResult = null;
    paintResult();
    return global.fetch("/api/action", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.assign({ action: name }, body || {}))
    }).then(function (r) { return r.json(); }).then(function (res) {
      var result = res && !res.error ? res.result : null;
      var lines = result && Array.isArray(result.lines) ? result.lines.filter(function (x) {
        return String(x == null ? "" : x).trim() !== "";
      }) : [];
      lastResult = res && res.error ? { bad: true, text: res.error }
        : lines.length ? { text: lines.join("\n"), lines: lines } : { text: "" };
      if (result && !res.error && result.stat && result.gym && result.gain != null) gymLastTrain = result;
      paint();
      paintResult();
      return res;
    }, function (err) {
      lastResult = { bad: true, text: String((err && err.message) || err) };
      paint();
      paintResult();
    });
  }

  /* Count one open against the place it names and keep it in the save. */
  function countOpen(id) {
    var s0 = state();
    if (!s0 || !id) return;
    tryCall(function () { RC.city.recordOpen(s0, id); RC.save.save(s0); }, null);
  }

  function fillGenreSelect(t, reset) {
    if (!t || !t.getAttribute) return;
    var raw = t.getAttribute("data-genre-opts");
    if (!raw) return;
    var list = [];
    try { list = JSON.parse(raw) || []; } catch (e) { return; }
    if (!list.length) return;
    var val = t.value || list[0];
    if (t.options && t.options.length === list.length) {
      if (t.value !== val) t.value = val;
      return;
    }
    var html = "";
    for (var i = 0; i < list.length; i++) {
      var x = list[i];
      html += '<option' + (x === val ? " selected" : "") + ' value="' + esc(x) + '">' + esc(x) + '</option>';
    }
    t.innerHTML = html;
    t.value = val;
  }
  function onChange(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.getAttribute("data-award-filter") != null) {
      var afGroup = t.getAttribute("data-award-filter");
      if (afGroup === "honours" || afGroup === "medals" || afGroup === "merits") {
        awardFilter[afGroup] = String(t.value || "All");
        if (afGroup === "medals") awardMedalOpen = null;
      }
      paint();
      return;
    }
    if (t.getAttribute("data-crime-extra") != null) {
      var cexKey = t.getAttribute("data-crime-extra");
      crimeExtra[cexKey] = String(t.value || "");
      if (cexKey === "location") crimeExtra.property = "";
      crimeExtra.disposalPicker = null;
      paint();
      return;
    }
    if (t.getAttribute("data-log-filter") != null) {
      var lf = t.getAttribute("data-log-filter");
      if (lf === "category") logCategory = String(t.value || "all");
      else if (lf === "type") logType = String(t.value || "all");
      else if (lf === "time") logTime = String(t.value || "all");
      paint();
      return;
    }
    if (t.getAttribute("data-buy-shop") != null) {
      buyShopId = String(t.value || "");
      paint();
      return;
    }
    if (t.getAttribute("data-city-sort") != null) {
      citySort = t.value;
      paint();
    }
    if (t.getAttribute("data-ch-period") != null) {
      cityHallPeriod = String(t.value || "12");
      paint();
      return;
    }
    if (t.getAttribute("data-ch-chart") != null) {
      cityHallChartType = String(t.value || "all");
      paint();
      return;
    }
    if (t.getAttribute("data-rules-agree") != null) {
      rulesAgreed = !!t.checked;
      paint();
      return;
    }
    if (t.getAttribute("data-cal-slot") != null) {
      var cs = state();
      if (cs) {
        try {
          RC.events.setSlot(cs, Number(t.value));
          RC.save.save(cs);
        } catch (err) {
          lastResult = { bad: true, text: err.message || "That did not work." };
        }
        paint();
      }
      return;
    }
    if (t.getAttribute("data-city-territories") != null) {
      cityShowTerritories = !!t.checked;
      paint();
    }
    if (t.getAttribute("data-target-filter") != null) {
      targetsFilter = String(t.value || "all").toLowerCase();
      paint();
      return;
    }
    if (t.getAttribute("data-target-q") != null) {
      targetsQuery = String(t.value || "");
      paint();
    }
    if (t.getAttribute("data-gym-count") != null) {
      var gcStat = t.getAttribute("data-gym-count");
      var gcVal = Math.floor(Number(t.value));
      gymCounts[gcStat] = gcVal >= 1 ? gcVal : 1;
      return;
    }
    /* Issue #79: a defending weight saves as soon as the field changes. */
    if (t.closest && t.closest('[data-settings-panel="attack-preferences"]')) {
      var ws = state();
      if (ws) {
        var panel = t.closest(".pref-panel");
        var field = function (key) {
          var box = panel && panel.querySelector('input[data-k="' + key + '"]');
          return box ? box.value : undefined;
        };
        try {
          RC.settings.setWeights(ws, { primary: field("primary"), secondary: field("secondary"), melee: field("melee"), temporary: field("temporary") });
          RC.save.save(ws);
        } catch (err) {
          lastResult = { bad: true, text: err.message || "That did not work." };
          paintResult();
        }
      }
    }
  }

  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;

    /* Issue #112: the item name itself opens the centred card; a click outside
       the card closes it, and a click inside does nothing. */
    if (itemCardId != null) {
      if (t.closest(".rf-item-card")) return;
      itemCardId = null;
      paint();
      return;
    }
    var itemNameBtn = t.closest("[data-rift-item]");
    if (itemNameBtn) {
      e.preventDefault();
      itemCardId = itemNameBtn.getAttribute("data-rift-item");
      paint();
      return;
    }
    var itemFilterBtn = t.closest("[data-item-filter]");
    if (itemFilterBtn) {
      e.preventDefault();
      itemsFilter = itemFilterBtn.getAttribute("data-item-filter") || "all";
      paint();
      return;
    }
    var marketTabBtn = t.closest("[data-market-tab]");
    if (marketTabBtn) {
      e.preventDefault();
      marketTab = marketTabBtn.getAttribute("data-market-tab") || "player";
      paint();
      return;
    }
    var counterBtn = t.closest("[data-counter-open]");
    if (counterBtn) {
      e.preventDefault();
      openCounterId = counterBtn.getAttribute("data-counter-open");
      paint();
      return;
    }

    var clockBtn = t.closest("[data-top-clock]");
    if (clockBtn) {
      e.preventDefault();
      e.stopPropagation();
      clockOpen = !clockOpen;
      paintTopClock();
      return;
    }
    var viewLogBtn = t.closest("[data-view-log]");
    if (viewLogBtn) {
      e.preventDefault();
      clockOpen = false;
      show("events");
      return;
    }
    if (clockOpen && !t.closest(".rf-top-clock")) {
      clockOpen = false;
      paintTopClock();
    }

    var crimeCityLink = t.closest("[data-crime-city], a[href='/city.php']");
    if (crimeCityLink) {
      e.preventDefault();
      show("citymap");
      return;
    }
    var crimeOpenBtn = t.closest("[data-crime-open]");
    if (crimeOpenBtn) {
      e.preventDefault();
      var coId = crimeOpenBtn.getAttribute("data-crime-open");
      var coCrime = crimeByIdSafe(coId);
      crimeHubScrollY = pageScrollY();
      pendingScrollY = 0;
      crimeOpen = coCrime || coId;
      crimeTab = "hub";
      crimeResult = null; crimeConfirm = null; crimeInquired = null; crimeStatsOpen = false;
      crimeBeginLoad((coCrime || {}).id || coId);
      if (coCrime) crimeSetHash("#/" + crimeSlug(coCrime));
      paint();
      return;
    }
    var crimeBackBtn = t.closest("[data-crime-back]");
    if (crimeBackBtn) {
      e.preventDefault();
      crimeOpen = null; crimeTab = "hub";
      pendingScrollY = crimeHubScrollY;
      crimeResult = null; crimeConfirm = null; crimeInquired = null; crimeStatsOpen = false;
      crimeSetHash("#/crimes");
      paint();
      return;
    }
    var crimeTabBtn = t.closest("[data-crime-tab]");
    if (crimeTabBtn) {
      e.preventDefault();
      var ct = crimeTabBtn.getAttribute("data-crime-tab") === "record" ? "record" : "hub";
      crimeOpen = null; crimeTab = ct;
      crimeResult = null; crimeConfirm = null; crimeInquired = null;
      crimeSetHash(ct === "record" ? "#/criminalrecord" : "#/crimes");
      paint();
      return;
    }
    var crimeStepBtn = t.closest("[data-crime-step]");
    if (crimeStepBtn) {
      e.preventDefault();
      var Cstep = RC.crimes;
      var curCrime = crimeOpen && typeof crimeOpen === "object" ? crimeOpen : crimeByIdSafe(crimeOpen);
      if (Cstep && curCrime) {
        var curIdx = Cstep.CRIMES.indexOf(curCrime);
        if (curIdx < 0) curIdx = 0;
        var step = Number(crimeStepBtn.getAttribute("data-crime-step")) || 1;
        var nextCrime = Cstep.CRIMES[(curIdx + step + Cstep.CRIMES.length) % Cstep.CRIMES.length];
        crimeOpen = nextCrime;
        crimeResult = null; crimeConfirm = null; crimeInquired = null; crimeStatsOpen = false;
        crimeBeginLoad(nextCrime.id);
        crimeSetHash("#/" + crimeSlug(nextCrime));
        paint();
      }
      return;
    }
    var crimeStatsBtn = t.closest("[data-crime-stats-toggle]");
    if (crimeStatsBtn) {
      e.preventDefault();
      crimeStatsOpen = !crimeStatsOpen;
      paint();
      return;
    }
    var crimeResClose = t.closest("[data-crime-result-close]");
    if (crimeResClose) {
      e.preventDefault();
      crimeResult = null;
      paint();
      return;
    }
    var crimeBriefClose = t.closest("[data-crime-brief-close]");
    if (crimeBriefClose) {
      e.preventDefault();
      crimeInquired = null;
      paint();
      return;
    }
    var crimeInqBtn = t.closest("[data-crime-inquire]");
    if (crimeInqBtn) {
      e.preventDefault();
      var inqTarget = crimeInqBtn.getAttribute("data-crime-inquire") || "";
      if (!crimeExtra.arsonInquired || typeof crimeExtra.arsonInquired !== "object") crimeExtra.arsonInquired = {};
      crimeExtra.arsonInquired[inqTarget] = true;
      crimeInquired = { target: inqTarget };
      global.fetch("/api/action", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "crime", inquire: true, crime: "arson", target: inqTarget })
      }).catch(function () {});
      paint();
      return;
    }
    var crimePromptBtn = t.closest("[data-crime-prompt]");
    if (crimePromptBtn) {
      e.preventDefault();
      if (crimePromptBtn.disabled) return;
      var promptArgs = {};
      try { promptArgs = JSON.parse(crimePromptBtn.getAttribute("data-crime-args") || "{}"); } catch (err) { promptArgs = {}; }
      crimeConfirm = { key: crimeKeyFromArgs(promptArgs), args: promptArgs };
      paint();
      return;
    }
    var crimeYesBtn = t.closest("[data-crime-yes]");
    if (crimeYesBtn) {
      e.preventDefault();
      if (crimeConfirm) {
        var yesArgs = crimeConfirm.args, yesKey = crimeConfirm.key;
        crimeConfirm = null;
        crimePerform("crime", yesArgs, yesKey);
      }
      return;
    }
    var crimeNoBtn = t.closest("[data-crime-no]");
    if (crimeNoBtn) {
      e.preventDefault();
      crimeConfirm = null;
      paint();
      return;
    }
    var crimeMethodBtn = t.closest("[data-crime-method]");
    if (crimeMethodBtn) {
      e.preventDefault();
      if (crimeMethodBtn.getAttribute("aria-disabled") === "true") return;
      var mIdx = Number(crimeMethodBtn.getAttribute("data-crime-method"));
      var wIdx = Number(crimeMethodBtn.getAttribute("data-crime-waste"));
      if (!crimeExtra.disposal || typeof crimeExtra.disposal !== "object") crimeExtra.disposal = {};
      crimeExtra.disposal[wIdx] = mIdx;
      crimeExtra.disposalPicker = null;
      paint();
      return;
    }
    var crimeMethodToggle = t.closest("[data-crime-method-toggle]");
    if (crimeMethodToggle) {
      e.preventDefault();
      var mtIdx = Number(crimeMethodToggle.getAttribute("data-crime-method-toggle"));
      crimeExtra.disposalPicker = crimeExtra.disposalPicker === mtIdx ? null : mtIdx;
      paint();
      return;
    }
    var crimeBcatBtn = t.closest("[data-crime-bcat]");
    if (crimeBcatBtn) {
      e.preventDefault();
      crimeExtra.burglaryCat = Number(crimeBcatBtn.getAttribute("data-crime-bcat")) || 0;
      crimeExtra.property = "";
      paint();
      return;
    }
    var crimeSprayBtn = t.closest("[data-crime-spray]");
    if (crimeSprayBtn) {
      e.preventDefault();
      var paints = ((RC.crimes ? RC.crimes.data().CRIME_UI || {} : {}).sprayPaints) || ["Black", "Red", "Pink", "Purple", "Blue", "Green", "White", "Orange"];
      var pi = paints.indexOf(crimeExtra.paint);
      crimeExtra.paint = paints[(pi + 1) % paints.length];
      paint();
      return;
    }
    var crimeAppClose = t.closest("[data-crime-app-close]");
    if (crimeAppClose) {
      e.preventDefault();
      crimeExtra.crackingApp = null;
      paint();
      return;
    }
    var crimeCrackBtn = t.closest("[data-crime-crack]");
    if (crimeCrackBtn) {
      e.preventDefault();
      if (crimeCrackBtn.disabled) return;
      var cmode = crimeCrackBtn.getAttribute("data-crime-crack");
      var cidAttr = crimeCrackBtn.getAttribute("data-crime-crack-id") || "";
      var cstate = crimeCrackState();
      var ctgt = null;
      for (var ci = 0; ci < cstate.targets.length; ci++) if (cstate.targets[ci].id === cidAttr) { ctgt = cstate.targets[ci]; cstate.current = ci; break; }
      if (ctgt && !ctgt.done) {
        if (cmode === "brute") {
          for (var bi = 0; bi < ctgt.reveal.length; bi++) if (!ctgt.reveal[bi]) { ctgt.reveal[bi] = true; break; }
          if (ctgt.layers > 0) ctgt.layers--;
        } else if (cmode === "crack") {
          if (ctgt.reveal.length && ctgt.reveal.every(function (x) { return !!x; })) ctgt.done = true;
          else if (ctgt.guesses < 3) ctgt.guesses++;
        }
        paint();
      }
      return;
    }
    var crimeAppBtn = t.closest("[data-crime-app]");
    if (crimeAppBtn) {
      e.preventDefault();
      crimeExtra.crackingApp = crimeAppBtn.getAttribute("data-crime-app") || "";
      paint();
      return;
    }
    var crimePressBtn = t.closest("[data-crime-press]");
    if (crimePressBtn) {
      e.preventDefault();
      if (crimePressBtn.disabled) return;
      var pressArgs = {};
      try { pressArgs = JSON.parse(crimePressBtn.getAttribute("data-crime-args") || "{}"); } catch (err2) { pressArgs = {}; }
      var pressKey = crimePressBtn.getAttribute("data-crime-key") || crimeKeyFromArgs(pressArgs);
      if (pressArgs.crime === "bootlegging" && Number(pressArgs.sub) === 0 && pressArgs.genre) crimeExtra.genre = String(pressArgs.genre);
      crimePerform("crime", pressArgs, pressKey);
      return;
    }

    /* Issue #79: a press outside the preferences menu closes it. */
    if (settingsMenuOpen && active === "settings" && !t.closest(".pref-menu-wrap")) {
      settingsMenuOpen = false;
      paint();
      return;
    }

    /* Issue #56: on a phone the header's own menu button is the one key. The
       client would slide its old drawer in with this press, so the press is
       taken here, before the client reads it, and the one list opens instead. */
    var burger = narrowNav() ? t.closest('.topbar button[aria-label="Open menu"]') : null;
    if (burger) {
      e.preventDefault();
      e.stopPropagation();
      toggleRail();
      return;
    }

    if (t.closest("#rift-shell-tab")) {
      e.preventDefault();
      toggleRail();
      return;
    }

    var bottomBtn = t.closest ? t.closest(".rf-bottomnav [data-rf-bottom]") : null;
    if (bottomBtn) {
      e.preventDefault();
      e.stopPropagation();
      var bkind = bottomBtn.getAttribute("data-rf-bottom");
      if (bkind === "more") { toggleRail(); return; }
      closeRail();
      if (bkind === "crimes") { crimeSetHash("#/crimes"); pageMemory = "Crimes"; show("crimes"); return; }
      if (bkind === "city") { pageMemory = "City"; show("citymap"); return; }
      if (bkind === "items") { openPageLabel("Items"); return; }
      if (bkind === "messages") { pageMemory = "Messages"; show("messages"); return; }
      return;
    }

    /* A group's own heading folds it open and folds the last one shut. */
    var groupHead = t.closest("#rift-shell-nav .nav-head");
    if (groupHead) {
      e.preventDefault();
      toggleGroup(groupHead.parentNode);
      return;
    }

    /* A page the client draws opens by its own tab, and the list shuts. */
    var pageItem = t.closest("#rift-shell-nav [data-rift-page]");
    if (pageItem) {
      e.preventDefault();
      closeRail();
      openPageLabel(pageItem.getAttribute("data-rift-page"));
      return;
    }

    /* The drawer's own close control. A finger drag inside the list scrolls it
       and never shuts it: this button and a tap outside are the two ways out. */
    if (t.closest("#rift-shell-close")) {
      e.preventDefault();
      closeRail();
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

    /* A pin on the city map opens the place it names: a screen this file draws,
       or the rail's own page. */
    var placeBtn = t.closest("[data-place]");
    if (placeBtn) {
      e.preventDefault();
      var pinId = placeBtn.getAttribute("data-place");
      var dest = tryCall(function () { return RC.city.openPlace(pinId); }, null);
      if (dest) countOpen(pinId);
      if (dest && dest.screen) show(dest.screen);
      else if (dest && dest.page) openPageLabel(dest.page);
      return;
    }

    /* Issue #63: an unbuilt Quick Links row answers in the result bar. */
    var unbuiltBtn = t.closest("[data-unbuilt]");
    if (unbuiltBtn) {
      e.preventDefault();
      var unbuiltId = unbuiltBtn.getAttribute("data-unbuilt");
      var unbuiltP = tryCall(function () { return RC.city.tornPlaceById(unbuiltId); }, null);
      lastResult = { bad: true, text: (unbuiltP ? unbuiltP.name : "This place") + " is not built yet." };
      paint();
      return;
    }

    /* Issue #62: Quick Links entries and the two tabs. */
    var tornBtn = t.closest("[data-open-torn]");
    if (tornBtn) {
      e.preventDefault();
      var tornId = tornBtn.getAttribute("data-open-torn");
      var tornDest = tryCall(function () { return RC.city.openTornPlace(tornId); }, null);
      if (tornDest) countOpen(tornId);
      if (tornDest && tornDest.screen) show(tornDest.screen);
      else if (tornDest && tornDest.page) openPageLabel(tornDest.page);
      return;
    }
    var openPinBtn = t.closest("[data-open-pin]");
    if (openPinBtn) {
      e.preventDefault();
      var opId = openPinBtn.getAttribute("data-open-pin");
      var opDest = tryCall(function () { return RC.city.openPlace(opId); }, null);
      if (opDest) countOpen(opId);
      if (opDest && opDest.screen) show(opDest.screen);
      else if (opDest && opDest.page) openPageLabel(opDest.page);
      return;
    }
    var awardTabBtn = t.closest("[data-award-tab]");
    if (awardTabBtn) {
      e.preventDefault();
      var aTab = awardTabBtn.getAttribute("data-award-tab");
      awardsTab = aTab === "medals" || aTab === "merits" ? aTab : "honours";
      paint();
      return;
    }
    var familyBtn = t.closest("[data-award-family-toggle]");
    if (familyBtn) {
      e.preventDefault();
      var fId = familyBtn.getAttribute("data-award-family-toggle") || "";
      awardMedalOpen = awardMedalOpen === fId ? null : fId;
      paint();
      return;
    }
    var honorPlate = t.closest("[data-award-honor]");
    if (honorPlate) {
      e.preventDefault();
      var hs = state(), hKey = honorPlate.getAttribute("data-award-honor") || "";
      if (hs && RC.awards) {
        var haw = RC.awards.byKey(hKey);
        if (haw && RC.awards.isEarned(hs, haw.key)) {
          hs.player.honourBar = haw.key;
          hs.player.honor = haw.name;
          try { RC.save.save(hs); } catch (err) {}
          lastResult = { text: haw.name + " is now your honour." };
        }
      }
      paint();
      return;
    }

    /* Issue #79: the preferences menu opens, picks a section and writes its hash. */
    var prefToggle = t.closest("[data-pref-menu-toggle]");
    if (prefToggle) {
      e.preventDefault();
      settingsMenuOpen = !settingsMenuOpen;
      paint();
      return;
    }
    var prefRow = t.closest("[data-settings-section]");
    if (prefRow) {
      e.preventDefault();
      var secId = prefRow.getAttribute("data-settings-section");
      settingsSection = settingsById(secId) ? secId : "settings";
      settingsMenuOpen = false;
      try { if (global.location && global.location.hash !== "#" + settingsSection) global.location.hash = settingsSection; } catch (err) { /* no hash */ }
      paint();
      return;
    }
    var tabBtn = t.closest("[data-city-tab]");
    if (tabBtn) {
      e.preventDefault();
      cityTab = tabBtn.getAttribute("data-city-tab") === "map" ? "map" : "quicklinks";
      paint();
      return;
    }
    var zoomBtn = t.closest("[data-city-zoom]");
    if (zoomBtn) {
      e.preventDefault();
      if (zoomBtn.getAttribute("data-city-zoom") === "in") cityZoomIdx = Math.min(CITY_ZOOMS.length - 1, cityZoomIdx + 1);
      else cityZoomIdx = Math.max(0, cityZoomIdx - 1);
      paint();
      return;
    }

    var viewBtn = t.closest("[data-city-view]");
    if (viewBtn) { e.preventDefault(); cityView = viewBtn.getAttribute("data-city-view"); paint(); return; }

    /* Issue #62 phase 2: a block on the territory layer opens its panel. */
    var blockBtn = t.closest("[data-city-block]");
    if (blockBtn) {
      e.preventDefault();
      cityBlock = blockBtn.getAttribute("data-city-block");
      paint();
      return;
    }

    var profMedalBtn = t.closest("[data-profile-medal]");
    if (profMedalBtn) {
      e.preventDefault();
      var pmKey = profMedalBtn.getAttribute("data-profile-medal") || "";
      profileMedalOpen = profileMedalOpen === pmKey ? null : pmKey;
      paint();
      return;
    }
    var profBtn = t.closest("[data-profile]");
    if (profBtn) {
      e.preventDefault();
      profileWho = profBtn.getAttribute("data-profile");
      if (active !== "profile") show("profile");
      else paint();
      return;
    }

    var rulesTabBtn = t.closest("[data-rules-tab]");
    if (rulesTabBtn) {
      e.preventDefault();
      var rTab = rulesTabBtn.getAttribute("data-rules-tab") || "rules";
      rulesTab = rTab === "rules" || (RC.rules && RC.rules.document(rTab)) ? rTab : "rules";
      paint();
      return;
    }

    var ccTabBtn = t.closest("[data-cc-tab]");
    if (ccTabBtn) {
      e.preventDefault();
      var ccKey = communityTabFromHash();
      var pressed = ccTabBtn.getAttribute("data-cc-tab") || "";
      communityTab = ["competitions", "sites", "extras", "knots", "spawn", "fallen"].indexOf(pressed) >= 0 ? pressed : "competitions";
      try { if (global.location && global.location.hash !== "#" + communityTab) global.location.hash = communityTab; } catch (err) { /* no hash */ }
      paint();
      return;
    }

    var staffTabBtn = t.closest("[data-staff-tab]");
    if (staffTabBtn) {
      e.preventDefault();
      staffTab = staffTabBtn.getAttribute("data-staff-tab") === "careers" ? "careers" : "staff";
      staffReviewFor = null;
      paint();
      return;
    }
    var staffRevBtn = t.closest("[data-staff-review]");
    if (staffRevBtn) {
      e.preventDefault();
      var staffId = staffRevBtn.getAttribute("data-staff-review");
      staffReviewFor = staffReviewFor === staffId ? null : staffId;
      paint();
      return;
    }
    var staffCancel = t.closest("[data-staff-cancel]");
    if (staffCancel) {
      e.preventDefault();
      staffReviewFor = null;
      paint();
      return;
    }

    var forumSec = t.closest("[data-forum-section]");
    if (forumSec) {
      e.preventDefault();
      forumSection = forumSec.getAttribute("data-forum-section");
      forumBoard = forumSection;
      forumThread = null;
      forumPage = 1;
      forumNew = false;
      paint();
      return;
    }

    var forumOpen = t.closest("[data-forum-thread]");
    if (forumOpen) {
      e.preventDefault();
      forumThread = forumOpen.getAttribute("data-forum-thread");
      paint();
      return;
    }

    var forumBack = t.closest("[data-forum-back]");
    if (forumBack) {
      e.preventDefault();
      forumSection = null;
      forumBoard = null;
      forumThread = null;
      forumPage = 1;
      forumNew = false;
      paint();
      return;
    }

    var forumNewBtn = t.closest("[data-forum-new]");
    if (forumNewBtn) {
      e.preventDefault();
      forumNew = !forumNew;
      paint();
      return;
    }

    var forumPageBtn = t.closest("[data-forum-page]");
    if (forumPageBtn) {
      e.preventDefault();
      var sv = state();
      var pgList = sv && forumBoard ? RC.forum.threadsOf(sv, forumBoard) : [];
      var pgCount = Math.max(1, Math.ceil(pgList.length / 30));
      var pgVal = forumPageBtn.getAttribute("data-forum-page");
      if (pgVal === "prev") forumPage = Math.max(1, forumPage - 1);
      else if (pgVal === "next") forumPage = Math.min(pgCount, forumPage + 1);
      else {
        var pgNum = parseInt(pgVal, 10);
        if (pgNum >= 1 && pgNum <= pgCount) forumPage = pgNum;
      }
      forumNew = false;
      paint();
      return;
    }

    var forumSearchBtn = t.closest("[data-forum-search]");
    if (forumSearchBtn) {
      e.preventDefault();
      var fq = doc.querySelector("#rift-shell-slot [data-forum-q]");
      forumQuery = fq ? String(fq.value || "").trim() : "";
      paint();
      return;
    }

    var newsBtn = t.closest("[data-news-tab]");
    if (newsBtn) { e.preventDefault(); newsTab = newsBtn.getAttribute("data-news-tab"); paint(); return; }

    var chronOpenBtn = t.closest("[data-chronicle-open]");
    if (chronOpenBtn) {
      e.preventDefault();
      var chronId = chronOpenBtn.getAttribute("data-chronicle-open");
      var chronState = state();
      chronicleOpen = chronId;
      if (chronState && RC.chronicle) {
        tryCall(function () { RC.chronicle.read(chronState, chronId); }, null);
        tryCall(function () { RC.save.save(chronState); }, null);
      }
      paint();
      return;
    }
    var chronBackBtn = t.closest("[data-chronicle-back]");
    if (chronBackBtn) {
      e.preventDefault();
      chronicleOpen = null;
      paint();
      return;
    }

    var mailBtn = t.closest("[data-mail-open]");
    if (mailBtn) {
      e.preventDefault();
      mailOpen = mailBtn.getAttribute("data-mail-open");
      var box = state();
      if (box) tryCall(function () { RC.messages.read(box, mailOpen); }, null);
      paint();
      return;
    }

    var gymTutBtn = t.closest("[data-gym-tutorial]");
    if (gymTutBtn) {
      e.preventDefault();
      gymTutorial = !gymTutorial;
      paint();
      return;
    }
    var gymStepBtn = t.closest("[data-gym-step]");
    if (gymStepBtn) {
      e.preventDefault();
      var gsStat = gymStepBtn.getAttribute("data-gym-stat");
      var gsDelta = Number(gymStepBtn.getAttribute("data-gym-step")) || 0;
      var gsCur = gymCounts[gsStat] != null ? gymCounts[gsStat] : 1;
      gymCounts[gsStat] = Math.max(1, gsCur + gsDelta);
      var gsInput = gymStepBtn.parentNode && gymStepBtn.parentNode.querySelector('[data-gym-count="' + gsStat + '"]');
      if (gsInput) gsInput.value = String(gymCounts[gsStat]);
      return;
    }
    var gymCellBtn = t.closest("[data-gym-select]");
    if (gymCellBtn) {
      e.preventDefault();
      var gcId = gymCellBtn.getAttribute("data-gym-select");
      var gcState = state();
      var gcMod = RC.gym;
      var gcGym = gcId && gcMod && gcMod.byId ? gcMod.byId(gcId) : null;
      /* Tapping a locked cell or the current gym does nothing. */
      if (!gcState || !gcGym || !gcMod.unlocked(gcState, gcGym)) return;
      var gcAuto = tryCall(function () { return gcMod.gymFor(gcState); }, null);
      var gcNowId = gcId;
      if (gymCurrent) {
        var gcCur = tryCall(function () { return gcMod.byId(gymCurrent); }, null);
        if (gcCur && !gcCur.jail && gcMod.unlocked(gcState, gcCur)) gcNowId = gcCur.id;
        else gcNowId = gcAuto ? gcAuto.id : gcNowId;
      } else gcNowId = gcAuto ? gcAuto.id : gcNowId;
      if (gcId === gcNowId) return;
      gymCurrent = gcId;
      paint();
      return;
    }
    var pageBtn = t.closest("[data-open-page]");
    if (pageBtn) { e.preventDefault(); openPageLabel(pageBtn.getAttribute("data-open-page")); return; }

    /* Issue #75: the Targets List page's own links, search and ATTACK. */
    var targetAddLink = t.closest("[data-target-add]");
    if (targetAddLink) {
      e.preventDefault();
      targetsShowAdd = !targetsShowAdd;
      paint();
      return;
    }
    var targetTut = t.closest("[data-target-tutorial]");
    if (targetTut) {
      e.preventDefault();
      targetsTutorial = !targetsTutorial;
      paint();
      return;
    }
    var targetSearch = t.closest("[data-target-search]");
    if (targetSearch) {
      e.preventDefault();
      var qInput = doc.querySelector('#rift-shell-slot [data-target-q]');
      if (qInput) targetsQuery = String(qInput.value || "");
      paint();
      return;
    }
    var targetAtk = t.closest("[data-target-attack]");
    if (targetAtk) {
      e.preventDefault();
      var tName = targetAtk.getAttribute("data-target-attack"), tsv = state(), rid = null;
      for (var tri = 0; tri < ((tsv && tsv.rivals) || []).length; tri++) {
        if (String(tsv.rivals[tri].name).toLowerCase() === String(tName).toLowerCase()) rid = tsv.rivals[tri].id;
      }
      if (global.__riftFight75) global.__riftFight75.open(rid);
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
      if (actBtn.disabled) return;
      var actName = actBtn.getAttribute("data-action");
      if (actName === "train" && doc) {
        var gInputs = doc.querySelectorAll("[data-gym-count]");
        for (var gi = 0; gi < gInputs.length; gi++) {
          var gs = gInputs[gi].getAttribute("data-gym-count");
          var gv = Math.floor(Number(gInputs[gi].value));
          if (gv >= 1) gymCounts[gs] = gv;
        }
      }
      var acted = perform(actName, collect(actBtn));
      if (actName === "staffReview" && acted && acted.then) {
        acted.then(function (res) {
          if (res && !res.error) { staffReviewFor = null; paint(); }
        });
      }
      if (actName === "forumNewThread" && acted && acted.then) {
        acted.then(function (res) {
          if (res && !res.error) {
            if (res.result && res.result.board) forumBoard = res.result.board;
            forumNew = false;
            forumPage = 1;
            paint();
          }
        });
      }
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
      if (label === "Home") {
        /* Issue #114: this file's Home stands in the client Lc(). */
        pageMemory = "Home";
        show("home");
        return;
      }
      if (label === "Gym") {
        /* Issue #109: this file's Gym screen stands in the client Om(). */
        pageMemory = "Gym";
        show("gym");
        return;
      }
      if (label === "Crimes") {
        /* Issue #130: this file's Crimes screen stands in the client page. */
        pageMemory = "Crimes";
        show("crimes");
        return;
      }
      if (label && !tab.hasAttribute("data-rift-route")) pageMemory = label;
      if (active) hide();
      setTimeout(function () { syncCards(true); }, 40);
    }
  }

  /* Open the rail's own page by its label, from a link or a pin. */
  function openPageLabel(label) {
    var btn = navItem(label);
    if (active) hide();
    if (btn) {
      pageMemory = label;
      if (btn.click) btn.click();
      else btn.dispatchEvent(new (doc.defaultView || global).MouseEvent("click", { bubbles: true }));
    }
    setTimeout(function () { syncCards(true); }, 40);
    return !!btn;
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
    if (!active && pageLabel() === "Home") {
      show("home");
      return;
    }
    if (!active && pageLabel() === "Crimes") {
      show("crimes");
      return;
    }
    if (active) {
      var slot = doc.getElementById("rift-shell-slot");
      if (!slot) paint();
    } else {
      syncCards(false);
      paintHost();
    }
    paintHeader();
    paintTitle();
    paintBadges();
    paintSidebarMeters();
    paintTopClock();
  }

  /* Issue #139: true when a mutation record is a write the shell itself made:
     inside its own boxes, its rail, its top clock, or the badges it owns. */
  function shellOwnMutation(m) {
    var t = m && m.target;
    if (!t) return false;
    if (t.nodeType === 3) t = t.parentNode;
    if (!t || t.nodeType !== 1) return false;
    /* Issue #143 item 2: the nav gate's hidden writes are the shell's own. */
    if (m.type === "attributes" && m.attributeName === "hidden" && t.matches && t.matches(".nav-item, .mnav-item")) return true;
    if (t.closest && t.closest("#rift-shell-page, #rift-shell-nav, #rift-shell-stats, #rift-top-clock, #rift-shell-result, #rift-shell-pages, .rf-event-count, [data-rift-extra], .sb-meters, .mob-vitals")) return true;
    var nodes = [], i, n;
    for (i = 0; i < (m.addedNodes || []).length; i++) nodes.push(m.addedNodes[i]);
    for (i = 0; i < (m.removedNodes || []).length; i++) nodes.push(m.removedNodes[i]);
    if (t === doc.body && nodes.length) {
      var allOwn = true;
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        if (!(n && n.nodeType === 1 && n.id && /^rift-(shell|top)-/.test(n.id))) { allOwn = false; break; }
      }
      if (allOwn) return true;
    }
    if (t.closest && t.closest(".sb-nav") && nodes.length) {
      var allNav = true;
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        var ok = n && (n.nodeType === 3 || (n.nodeType === 1 && ((n.classList && n.classList.contains("rf-event-count")) || (n.getAttribute && n.getAttribute("data-rift-extra")))));
        if (!ok) { allNav = false; break; }
      }
      if (allNav) return true;
    }
    return false;
  }

  function mount() {
    if (mounted || !doc) return null;
    mounted = true;
    doc.addEventListener("click", onClick, true);
    doc.addEventListener("pointerdown", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".rf-cr-genresel") : null;
      if (t) fillGenreSelect(t, false);
    }, true);
    doc.addEventListener("focusin", function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains("rf-cr-genresel")) fillGenreSelect(t, false);
    }, true);
    doc.addEventListener("focusout", function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains("rf-cr-genresel")) setTimeout(function () { if (t.isConnected) fillGenreSelect(t, true); }, 0);
    }, true);
    doc.addEventListener("error", function (e) {
      var t = e.target;
      if (!t || t.tagName !== "IMG" || !t.closest) return;
      var st = t.closest(".rf-cr-stage");
      if (!st) return;
      st.classList.add("is-missing");
      if (!st.classList.contains("is-current")) return;
      st.classList.remove("is-current");
      var stages = st.parentNode ? st.parentNode.querySelectorAll(".rf-cr-stage") : [];
      for (var i = 0; i < stages.length; i++) {
        if (!stages[i].classList.contains("is-missing")) { stages[i].classList.add("is-current"); break; }
      }
    }, true);
    doc.addEventListener("change", onChange, true);
    doc.addEventListener("input", onChange, true);
    doc.addEventListener("keydown", function (e) {
      if (!e || e.key !== "Escape") return;
      if (railOpen()) {
        e.preventDefault();
        closeRail();
      }
      if (settingsMenuOpen) {
        e.preventDefault();
        settingsMenuOpen = false;
        paint();
      }
    }, true);
    sync();
    applyTouchNav(state());
    if (!active && communityTabFromHash()) {
      communityTab = communityTabFromHash();
      show("community");
    }
    if (!active && settingsSectionFromHash()) show("settings");
    fitButtons();
    if (global.addEventListener) global.addEventListener("hashchange", function () {
      var rawHash = String((global.location && global.location.hash) || "").replace(/^#\/?/, "").toLowerCase();
      var chs2 = crimeHashState();
      if (chs2.crime || chs2.record || rawHash === "crimes") {
        if (active === "crimes") {
          crimeOpen = chs2.crime || null;
          crimeTab = chs2.record ? "record" : "hub";
          crimeResult = null; crimeConfirm = null; crimeInquired = null;
          crimeBeginLoad((crimeByIdSafe(chs2.crime) || {}).id || null);
          paint();
        } else {
          show("crimes");
        }
        return;
      }
      var cc = communityTabFromHash();
      if (cc && active === "community") {
        communityTab = cc;
        paint();
        return;
      }
      var sec = settingsSectionFromHash();
      if (!sec) return;
      settingsSection = sec;
      settingsMenuOpen = false;
      if (active === "settings") paint();
      else if (!active) show("settings");
    });
    syncClientDrawer();
    /* The client's More drawer opens on its own state, not on a class this
       file writes, so its class is what the watch follows. */
    if (global.MutationObserver && doc.body) {
      new global.MutationObserver(syncClientDrawer).observe(doc.body, {
        attributes: true, attributeFilter: ["class"], subtree: true
      });
    }
    if (global.addEventListener) global.addEventListener("resize", function () {
      if (clientOpen()) fitDrawer(clientEl());
      syncNav();
      if (railOpen()) fitRail(railEl());
      scheduleBtnFit();
    });
    if (global.MutationObserver && doc.body) {
      new global.MutationObserver(function (records) {
        for (var bi = 0; bi < records.length; bi++) {
          if (btnFitRecordRelevant(records[bi])) { scheduleBtnFit(); break; }
        }
      }).observe(doc.body, {
        childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"]
      });
    }
    if (global.MutationObserver && doc.body) {
      var queued = false;
      new global.MutationObserver(function (records) {
        /* Issue #139: the shell knows which mutations it caused. Its own DOM
           writes never schedule another sync, so a repaint can never feed
           itself. */
        var any = false;
        for (var ri = 0; ri < records.length; ri++) {
          if (!shellOwnMutation(records[ri])) { any = true; break; }
        }
        if (!any || queued) return;
        queued = true;
        setTimeout(function () { queued = false; sync(); }, 50);
      }).observe(doc.body, { childList: true, subtree: true });
    }
    /* The badge repaints off RC.env's clock, so the file never reaches for the
       machine's own Date. The ticker runs on its own clock (issue #139). */
    if (global.setInterval) global.setInterval(function () {
      if (now() - lastBadgePaint < 1000) return;
      lastBadgePaint = now();
      paintBadges();
    }, 1000);
    if (global.setInterval) global.setInterval(function () {
      if (now() - lastTickerTick < 900) return;
      lastTickerTick = now();
      if (active === "crimes") updateCrimeTickers();
    }, 1000);
    return null;
  }

  function refresh() { paint(); }

  function unread() {
    var s = state();
    return s ? tryCall(function () { return RC.events.unreadCount(s); }, 0) : 0;
  }

  /* --------------------------------------------------------------- the styles */

  var SHELL_KEEP = [
    "@media(max-width:899px){",
    "  #rift-shell-page:has(#rift-shell-card-crimes){max-width:100%!important;width:100%!important;padding-left:2px;padding-right:2px}",
    "}",
    "@media(min-width:981px){",
    "  body:has(.rf-crimes) .sidebar{width:318px!important;flex:0 0 318px!important;padding-right:0!important}",
    "  body:has(.rf-crimes) .sidebar > .brand,body:has(.rf-crimes) .sidebar > .sb-player,body:has(.rf-crimes) .sidebar > .sb-nav,body:has(.rf-crimes) .sidebar > .sb-foot{width:229px!important;max-width:229px!important;flex-shrink:0}",
    "  body:has(.rf-crimes) .sidebar > .sb-meters{position:relative;left:auto;display:flex!important;flex-direction:column!important;gap:7px!important;width:152px!important;max-width:none!important;height:133px!important;flex:0 0 133px!important;margin:105px 0 0 141px!important;padding:0!important}",
    "  body.rf-shell-mode:has(.rf-crimes) .main{margin-left:318px!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter.meter-compact{display:block!important;position:relative!important;width:152px!important;height:28px!important;min-width:0!important;flex:0 0 28px!important;gap:0!important;margin:0!important;padding:0!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter .meter-top{position:relative!important;display:block!important;width:152px!important;height:16px!important;line-height:16px!important;gap:0!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter .meter-label{position:absolute!important;left:0!important;top:0!important;display:block!important;width:47px!important;height:16px!important;font-family:Archivo,system-ui,sans-serif!important;font-size:12px!important;font-weight:700!important;line-height:16px!important;letter-spacing:0!important;text-transform:none!important;color:#cfc4ad!important;white-space:nowrap!important;overflow:visible!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter .meter-value{position:absolute!important;left:47px!important;top:0!important;display:block!important;width:37px!important;height:16px!important;font-family:Archivo,system-ui,sans-serif!important;font-size:12px!important;font-weight:700!important;line-height:16px!important;color:#f7f2e6!important;white-space:nowrap!important;text-align:left!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter .meter-max{font-size:12px!important;font-weight:700!important;color:#f7f2e6!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter .rf-meter-counter{position:absolute!important;left:121px!important;top:0!important;display:block!important;width:30px!important;height:16px!important;font-family:Archivo,system-ui,sans-serif!important;font-size:12px!important;font-weight:700!important;line-height:16px!important;color:#f7f2e6!important;white-space:nowrap!important;text-align:left!important;overflow:visible!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter .meter-track{position:absolute!important;left:0!important;top:16px!important;display:block!important;width:152px!important;height:9px!important;border-radius:0!important;background:#1e142a!important;box-shadow:inset 0 0 0 1px #ffffff14!important;overflow:hidden!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter .meter-fill{height:5px!important;margin-top:2px!important;border-radius:0!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter .rf-meter-ticks{position:absolute!important;display:flex!important;left:0!important;top:25px!important;width:152px!important;height:3px!important;align-items:stretch!important;justify-content:space-between!important;pointer-events:none!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter .rf-meter-ticks i{display:block!important;height:3px!important;background:#9b8659!important;opacity:.75!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter[data-rf-meter=\"energy\"] .rf-meter-ticks i{width:38px!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter[data-rf-meter=\"nerve\"] .rf-meter-ticks i{width:38px!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter[data-rf-meter=\"happy\"] .rf-meter-ticks i{width:15px!important}",
    "  body:has(.rf-crimes) .sidebar .sb-meters .meter[data-rf-meter=\"life\"] .rf-meter-ticks i{width:8px!important}",
    "}",
    "@media(max-width:980px){",
    "  body:has(.rf-crimes) .mob-vitals{display:grid!important;width:100vw!important;max-width:100vw!important;height:60px!important;padding:0 7px 0 8px!important;gap:0!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;align-items:start!important;box-sizing:border-box!important}",
    "  body:has(.rf-crimes) .mob-vitals .meter.meter-compact{display:block!important;position:relative!important;width:auto!important;height:29px!important;min-width:0!important;margin:0!important;padding:0!important;gap:0!important}",
    "  body:has(.rf-crimes) .mob-vitals .meter .meter-top{position:absolute!important;display:block!important;left:37px!important;top:4px!important;width:35px!important;height:18px!important;line-height:18px!important;gap:0!important}",
    "  body:has(.rf-crimes) .mob-vitals .meter .meter-label{display:none!important}",
    "  body:has(.rf-crimes) .mob-vitals .meter .rf-meter-counter{display:none!important}",
    "  body:has(.rf-crimes) .mob-vitals .meter .meter-value{display:block!important;width:35px!important;height:18px!important;font-family:Archivo,system-ui,sans-serif!important;font-size:12px!important;font-weight:700!important;line-height:18px!important;white-space:nowrap!important;color:#f7f2e6!important;text-align:left!important}",
    "  body:has(.rf-crimes) .mob-vitals .meter .meter-max{font-size:12px!important;font-weight:700!important;color:#f7f2e6!important}",
    "  body:has(.rf-crimes) .mob-vitals .meter .meter-track{position:absolute!important;display:block!important;left:5px!important;top:21px!important;width:84px!important;height:4px!important;border-radius:99px!important;background:#1e142a!important;box-shadow:none!important;overflow:hidden!important}",
    "  body:has(.rf-crimes) .mob-vitals .meter .meter-fill{height:4px!important;margin-top:0!important;border-radius:99px!important}",
    "  body:has(.rf-crimes) .mob-vitals .meter .rf-meter-ticks{display:none!important}",
    "}",
    ".rf-bottomnav{display:none}",
    "@media(max-width:899px){",
    "  html,body{overflow-x:clip!important}",
    "  .topbar,.mob-vitals{position:static!important;top:auto!important;left:auto!important;right:auto!important;bottom:auto!important;width:100vw!important;max-width:100vw!important;box-sizing:border-box!important}",
    "  .topbar{height:54px!important;min-height:54px!important;max-height:54px!important}",
    "  .topbar-title{min-width:0!important;overflow:hidden!important}",
    "  .topbar-title h2{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;line-height:21px!important}",
    "  .mob-vitals{height:60px!important;min-height:60px!important;max-height:60px!important;overflow:hidden!important}",
    "  body{padding-bottom:43px!important;box-sizing:border-box!important}",
    "  #rift-shell-page,#rift-shell-page:has(#rift-shell-card-crimes){width:100vw!important;max-width:100vw!important;padding-left:0!important;padding-right:0!important}",
    "  .rf-frame,.rf-frame-body{width:100vw!important;max-width:100vw!important;margin-left:0!important;margin-right:0!important}",
    "  #rift-shell-nav{position:fixed!important;top:0!important;left:0!important;right:auto!important;bottom:0!important;width:133px!important;max-width:133px!important;height:auto!important;box-sizing:border-box!important;transform:translateX(-100%)!important;overflow-x:hidden!important;padding:4px 6px 10px!important;z-index:56!important}",
    "  #rift-shell-nav.is-open{transform:translateX(0)!important;visibility:visible!important;pointer-events:auto!important}",
    "  #rift-shell-nav .nav-item{font-size:11px!important;gap:6px!important;padding:8px 5px!important;min-height:40px!important}",
    "  #rift-shell-nav .nav-head{font-size:10px!important;padding:8px 4px!important;min-height:40px!important}",
    "  .rf-bottomnav{display:block!important;position:fixed!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;width:100vw!important;max-width:100vw!important;height:43px!important;min-height:43px!important;margin:0!important;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important;z-index:55!important;pointer-events:none!important;box-sizing:border-box!important}",
    "  .rf-bottomnav-pill{position:absolute!important;top:8px!important;left:calc(100vw - 218px)!important;width:196px!important;height:35px!important;display:flex!important;align-items:center!important;justify-content:space-evenly!important;padding:0 4px!important;margin:0!important;box-sizing:border-box!important;background:#1a1714!important;border-radius:8px!important;pointer-events:auto!important}",
    "  .rf-bottomnav-item{flex:0 0 32px!important;width:32px!important;height:35px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;padding:0!important;margin:0!important;border:0!important;background:transparent!important;color:#f7f2e6!important;cursor:pointer!important;appearance:none!important}",
    "  .rf-bottomnav-item svg{display:block!important;width:18px!important;height:18px!important}",
    "}"
  ].join("\n");
  var CRIMES_CSS_V2 = [
    "@font-face{font-family:\"Archivo\";src:url(\"/assets/fonts/archivo-latin.woff2\") format(\"woff2\");font-weight:100 900;font-display:block}",
    "@font-face{font-family:\"Courier Prime\";src:url(\"/assets/fonts/courier-prime-400.woff2\") format(\"woff2\");font-weight:400;font-display:block}",
    "@font-face{font-family:\"Courier Prime\";src:url(\"/assets/fonts/courier-prime-700.woff2\") format(\"woff2\");font-weight:700;font-display:block}",
    ".rf-crimes{--desk:#0a0908;--paper:#ece4d3;--paper-2:#e3d9c4;--paper-3:#d8ccb2;padding-top:7px;--ink:#1a1714;--ink-dim:#7a7062;--muted:#6b6355;--line-soft:#cdc1a8;--stamp:#a3201c;--ledger:#2c4a37;--ochre:#8a6a22;--cream:#f7f2e6;--form:\"Archivo\",system-ui,sans-serif;--entry:\"Courier Prime\",ui-monospace,Menlo,monospace}",
    ".rf-crimes *{box-sizing:border-box;margin:0;padding:0}",
    ".rf-crimes .rf-cr-screen{width:100%;max-width:784px;margin:0 auto;position:relative}",
    ".rf-crimes .rf-cr-listhead{display:flex;align-items:baseline;justify-content:space-between;width:100%;height:36px;padding:0}",
    ".rf-crimes .rf-cr-listtitle{font-family:var(--form);font-size:22px;font-weight:700;line-height:22px;color:var(--ink);text-transform:none;letter-spacing:0;margin:0;white-space:nowrap}",
    ".rf-crimes .rf-cr-listlinks{display:flex;align-items:baseline;gap:20px}",
    ".rf-crimes .rf-cr-listlink{display:inline-flex;align-items:center;gap:4px;font-family:var(--form);font-size:12px;font-weight:400;line-height:17px;color:#666;text-decoration:none;cursor:pointer;white-space:nowrap}",
    ".rf-crimes .rf-cr-listlink:hover{text-decoration:underline}",
    ".rf-crimes .rf-cr-listhead + .rf-cr-rule{margin-bottom:10px}",
    ".rf-crimes .rf-crime-hub{width:100%;max-width:784px;margin:0 auto}",
    ".rf-crimes .rf-crime-hub .grid{display:grid;grid-template-columns:repeat(4,188px);gap:10px;padding:0;justify-content:center;width:100%}",
    ".rf-crimes .crime{position:relative;display:block;text-decoration:none;color:inherit;background:var(--paper-2);border:0;border-radius:0;width:188px;height:134px;padding:0;cursor:pointer;overflow:hidden;box-shadow:inset 0 0 0 1px #1a17142e}",
    ".rf-crimes .rf-hubcard .rf-hubimg{position:absolute;left:0;top:0;display:block;width:188px;height:96px;overflow:hidden;background:#2b2622}",
    ".rf-crimes .rf-hubcard .rf-hubimg img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 45%;filter:sepia(.5) saturate(.6) contrast(1.06) brightness(1.04);opacity:.92}",
    ".rf-crimes .rf-hubcard .rf-hubimg:before{content:\"\";position:absolute;left:0;right:0;top:0;height:40px;background:linear-gradient(180deg,rgba(0,0,0,.3),transparent);z-index:1;pointer-events:none}",
    ".rf-crimes .rf-hubcard .rf-hubimg:after{content:\"\";position:absolute;inset:0;background:repeating-linear-gradient(115deg,#0000001a 0 1px,transparent 1px 9px);z-index:1;pointer-events:none}",
    ".rf-crimes .rf-hubdense{position:absolute;left:50%;top:50%;display:block;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:radial-gradient(circle,#00000000 55%,#1a17141f 56%);pointer-events:none}",
    ".rf-crimes .rf-hubtitlebar{position:absolute;left:0;bottom:0;display:block;width:188px;height:50px;background:linear-gradient(180deg,#eee,#ddd);border-top:1px solid #1a171426}",
    ".rf-crimes .rf-hubname{display:block;width:188px;height:41px;line-height:41px;padding:0 4px;text-align:center;font-family:var(--form);font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.02em;color:#333;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-hubstar{position:absolute;left:3px;top:88px;display:flex;align-items:center;justify-content:center;width:20px;height:20px;z-index:3}",
    ".rf-crimes .rf-hubstar svg{display:block;width:20px;height:20px}",
    ".rf-crimes .rf-hubexpbar{position:absolute;left:16px;top:96px;display:block;width:172px;height:4px;z-index:3}",
    ".rf-crimes .rf-hubtrack{position:absolute;left:1px;top:1px;display:block;width:170px;height:2px;background:linear-gradient(#bbb,#ddd);overflow:hidden}",
    ".rf-crimes .rf-hubtrack i{display:block;height:2px;background:linear-gradient(90deg,rgb(163,217,0),rgb(51,102,0))}",
    ".rf-crimes .rf-hubdiv{position:absolute;top:0;display:block;width:1px;height:4px;background:#1a171455}",
    ".rf-crimes .crime.is-locked{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:repeating-linear-gradient(45deg,#d8ccb2 0 7px,#d0c3a6 7px 14px);color:#7a6a55;box-shadow:inset 0 0 0 1px #1a17142e}",
    ".rf-crimes .crime.is-locked .padlock svg{width:24px;height:24px;stroke:#a89d86;fill:none;stroke-width:1.9}",
    ".rf-crimes .crime.is-locked .lockedword{font-size:9px;font-weight:700;letter-spacing:.08em}",
    ".rf-crimes .rf-crime-record{max-width:760px;margin:0 auto;padding:12px 0}",
    ".rf-crimes .rf-crime-record .rf-record-table{display:grid;grid-template-columns:minmax(0,1fr);border:1px solid #1a171426;background:#f7f2e6;margin:0 0 10px}",
    ".rf-crimes .rf-crime-record .rf-record-row{display:flex;justify-content:space-between;gap:10px;padding:8px 12px;border-bottom:1px solid #1a171417;font-family:var(--form);font-size:12px}",
    ".rf-crimes .rf-crime-record .rf-record-row.is-total{font-weight:800;border-bottom:none}",
    ".rf-crimes .rf-crime-record .rf-record-count{font-family:var(--entry);font-weight:700}",
    ".rf-crimes .rf-crime-record .rf-record-lines{display:flex;flex-direction:column;gap:4px;margin:8px 0;font-size:12px}",
    ".rf-crimes .rf-crime-record .rf-record-lines>div{display:flex;justify-content:space-between}",
    ".rf-crimes .rf-fingerprint-card{border:1px solid #1a171426;background:#f7f2e6;padding:10px}",
    ".rf-crimes .rf-fingerprint-title{font-size:13px;margin:0 0 8px;color:var(--ink)}",
    ".rf-crimes .rf-finger-hand{display:flex;flex-direction:column;gap:3px;margin-bottom:8px}",
    ".rf-crimes .rf-finger-handlabel{font-size:10px;font-weight:700;letter-spacing:.08em}",
    ".rf-crimes .rf-finger-row{display:flex;gap:6px}",
    ".rf-crimes .rf-finger-cell{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:8px}",
    ".rf-crimes .rf-finger-box{width:46px;height:54px;border:1px solid #1a171433;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#fff}",
    ".rf-crimes .rf-finger-box svg{width:20px;height:24px}",
    ".rf-crimes .rf-finger-id{font-size:6px}",
    ".rf-crimes .rf-cr-head{display:flex;align-items:center;justify-content:space-between;width:100%;height:36px;padding:0}",
    ".rf-crimes .rf-cr-back{display:inline-flex;align-items:center;gap:5px;border:0;background:transparent;padding:0;font-family:var(--form);font-size:12px;font-weight:400;line-height:17px;color:var(--ink-dim);text-decoration:none;cursor:pointer;flex:0 0 auto}",
    ".rf-crimes .rf-cr-back svg{display:block;flex:0 0 auto}",
    ".rf-crimes .rf-cr-rule{width:100%;height:2px;background:var(--line-soft);margin:0 0 36px}",
    ".rf-crimes .rf-cr-banner{position:relative;display:block;width:100%;height:150px;margin:44px 0 0;background:#2b2622;border:0;box-shadow:inset 0 0 0 1px #1a171433;overflow:visible}",
    ".rf-crimes .rf-cr-banner-toggle{position:absolute;inset:0;display:block;width:100%;height:100%;padding:0;border:0;background:#2b2622;color:var(--ink);text-align:left;cursor:pointer;overflow:visible;z-index:1}",
    ".rf-crimes .rf-cr-stages{position:absolute;inset:0;display:block;overflow:hidden}",
    ".rf-crimes .rf-cr-stage{position:absolute;inset:0;display:block;opacity:0;transition:opacity 400ms ease;overflow:hidden}",
    ".rf-crimes .rf-cr-stage.is-current{opacity:1}",
    ".rf-crimes .rf-cr-stage.is-missing{display:none}",
    ".rf-crimes .rf-cr-stage img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 50%;max-width:none;filter:none;transform:none}",
    ".rf-crimes .rf-cr-plate{position:absolute;left:10px;top:-8px;display:inline-flex;align-items:center;height:28px;max-width:calc(100% - 180px);padding:0 12px;background:linear-gradient(180deg,#f7f2e6,#ddd2bb);border:1px solid #1a171480;border-bottom:none;z-index:3;pointer-events:none;overflow:hidden}",
    ".rf-crimes .rf-cr-plate b{display:block;font-family:var(--form);font-size:12px;font-weight:800;letter-spacing:.06em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-counters{position:absolute;right:46px;top:4px;display:flex;align-items:center;gap:8px;padding:2px 6px;background:rgba(26,23,20,.62);border-radius:2px;z-index:4;pointer-events:none}",
    ".rf-crimes .rf-cr-counter{display:inline-flex;align-items:center;gap:3px;font-family:var(--entry);font-size:11px;font-weight:700;line-height:14px;color:#f7f2e6}",
    ".rf-crimes .rf-cr-counter i{display:inline-flex}",
    ".rf-crimes .rf-cr-counter i svg{display:block;width:11px;height:11px}",
    ".rf-crimes .rf-cr-counter.ok i{color:#7ac36a}",
    ".rf-crimes .rf-cr-counter.fail i{color:#c9c1b0}",
    ".rf-crimes .rf-cr-counter.crit i{color:#e0554a}",
    ".rf-crimes .rf-cr-arrow.l{left:0}",
    ".rf-crimes .rf-cr-arrow.r{right:0}",
    ".rf-crimes .rf-cr-btab{position:absolute;left:10px;bottom:0;display:block;width:36px;height:14px;background:rgba(26,23,20,.6);z-index:4;pointer-events:none}",
    ".rf-crimes .rf-cr-bexpand{position:absolute;right:10px;bottom:4px;display:flex;align-items:center;justify-content:center;width:20px;height:20px;color:#f7f2e6;background:rgba(26,23,20,.55);z-index:4;pointer-events:none}",
    ".rf-crimes .rf-cr-apps{position:absolute;right:20px;top:8px;display:grid;grid-template-columns:repeat(3,58px);grid-auto-rows:66px;width:174px;z-index:4}",
    ".rf-crimes .rf-cr-app{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;width:58px;height:66px;padding:0 0 3px;border:0;background:transparent;color:#f7f2e6;cursor:pointer;overflow:hidden}",
    ".rf-crimes .rf-cr-app i{display:flex;align-items:center;justify-content:center;height:46px;color:#f7f2e6}",
    ".rf-crimes .rf-cr-app b{display:block;width:58px;height:9px;line-height:9px;font-family:var(--form);font-size:7px;font-weight:700;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-app.is-on{background:rgba(247,242,230,.16)}",
    ".rf-crimes .rf-cr-statspanel{position:absolute;inset:0;display:none;overflow-y:auto;overflow-x:hidden;padding:6px 0 4px;background:linear-gradient(180deg,#f7f2e6,#e9dfca);border:0;box-shadow:inset 0 0 0 1px #1a171433;z-index:2;text-align:left}",
    ".rf-crimes .rf-cr-banner.is-stats .rf-cr-statspanel{display:block}",
    ".rf-crimes .rf-cr-banner.is-stats .rf-cr-stages{visibility:hidden}",
    ".rf-crimes .rf-cr-statrow{display:grid;grid-template-columns:186px 5px minmax(0,1fr);align-items:center;height:21px;line-height:21px;padding:0 10px;font-family:var(--form);font-size:11px;color:var(--ink);white-space:nowrap}",
    ".rf-crimes .rf-cr-statlabel,.rf-crimes .rf-cr-statvalue{overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-statvalue{font-weight:700}",
    ".rf-crimes .rf-cr-level{position:relative;display:block;width:100%;height:14px;margin:0}",
    ".rf-crimes .rf-cr-starslot{position:absolute;top:-11px;display:flex;align-items:flex-start;width:80px;height:40px;padding-top:3px;z-index:3;color:#b08a3a}",
    ".rf-crimes .rf-cr-starslot.l{left:-3px;padding-left:8px;justify-content:flex-start}",
    ".rf-crimes .rf-cr-starslot.r{right:-3px;padding-right:8px;justify-content:flex-end}",
    ".rf-crimes .rf-cr-star{display:flex;align-items:center;justify-content:center;width:25px;height:25px}",
    ".rf-crimes .rf-cr-star svg{display:block;width:25px;height:25px}",
    ".rf-crimes .rf-cr-track{position:absolute;left:2px;top:2px;width:738px;max-width:calc(100% - 4px);height:4px;background:linear-gradient(#bbb,#ddd);overflow:hidden;border-radius:2px}",
    ".rf-crimes .rf-cr-fill{position:absolute;left:0;top:0;display:block;width:0;height:4px;background:var(--cr-skill-color,#00ff2d);background-image:none;border-radius:2px}",
    ".rf-crimes .rf-cr-div{position:absolute;top:0;display:block;width:1px;height:10px;background:#fff;z-index:3}",
    ".rf-crimes .rf-cr-rows{position:relative;display:block;width:100%;margin:0}",
    ".rf-crimes .rf-crime-rowwrap{position:relative;display:block;width:100%}",
    ".rf-crimes .rf-crime-row.is-empty{display:block;height:51px}",
    ".rf-crimes .rf-cr-sec{display:flex;align-items:center;min-width:0;height:50px;flex:0 0 auto;width:var(--w);max-width:var(--w);overflow:hidden;position:relative}",
    ".rf-crimes .rf-crime-row > .rf-cr-sec{flex-shrink:1}",
    ".rf-crimes .rf-cr-sep{display:block;flex:0 0 1px;width:1px;max-width:1px;height:50px;background:var(--line-soft);opacity:.55}",
    ".rf-crimes .rf-cr-photo{display:flex;align-items:center;justify-content:center;background:#2b2622;overflow:hidden}",
    ".rf-crimes .rf-cr-photo img{display:block;width:100%;height:100%;object-fit:cover;filter:sepia(.45) saturate(.7) contrast(1.04)}",
    ".rf-crimes .rf-cr-title{font-family:var(--form);font-size:22px;font-weight:700;line-height:22px;color:var(--ink);text-align:left;text-transform:none;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0;justify-content:flex-start;padding:0 6px}",
    ".rf-crimes .rf-cr-titlebox{display:flex;flex-direction:column;justify-content:center;min-width:0;max-width:100%;gap:2px}",
    ".rf-crimes .rf-cr-name{display:block;font-family:var(--form);font-size:13px;font-weight:700;line-height:16px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-sub{display:block;font-family:var(--form);font-size:11px;line-height:13px;color:var(--ink-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-titlebox.is-dim .rf-cr-name,.rf-crimes .rf-crime-row.is-locked .rf-cr-name{opacity:.55}",
    ".rf-crimes .rf-cr-muted{font-size:11px;color:var(--ink-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-deskonly{display:flex}",
    ".rf-crimes .rf-cr-mobonly{display:none}",
    ".rf-crimes .rf-cr-select{display:block;height:34px;width:100%;max-width:100%;padding:0 22px 0 8px;border:1px solid #1a17144d;border-radius:2px;background:#f4efe2;color:var(--ink);font-family:var(--form);font-size:11px;line-height:32px;appearance:none;-webkit-appearance:none;text-overflow:ellipsis;overflow:hidden}",
    ".rf-crimes .rf-cr-itemcell{position:relative;display:flex;align-items:center;gap:3px;flex:0 0 60px;width:60px;height:30px;padding:0 4px;border:1px solid #1a171433;border-radius:2px;background:linear-gradient(180deg,#f8f3e7,#e2d8c3);box-shadow:0 1px 0 #ffffff9e inset;overflow:visible}",
    ".rf-crimes .rf-cr-itemcell.is-empty,.rf-crimes .rf-cr-itemcell.is-q{background:#0000000d;border:1px solid #1a171433;box-shadow:none;justify-content:center;color:var(--ink-dim);font-size:12px;font-weight:700}",
    ".rf-crimes .rf-cr-itemicon{display:inline-flex;flex:0 0 auto;color:#4b4234}",
    ".rf-crimes .rf-cr-itemicon svg{display:block;width:14px;height:14px}",
    ".rf-crimes .rf-cr-itemname{display:block;min-width:0;flex:1 1 auto;font-family:var(--form);font-size:8px;font-weight:700;line-height:9px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-itembadge{position:absolute;right:-4px;top:-5px;display:flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:var(--cream);border:1px solid #1a171466;color:var(--stamp);z-index:2}",
    ".rf-crimes .rf-cr-itembadge svg{display:block;width:10px;height:10px}",
    ".rf-crimes .rf-cr-item{justify-content:center;padding:0 10px}",
    ".rf-crimes .rf-cr-items{justify-content:center;gap:5px;padding:0 4px}",
    ".rf-crimes .rf-cr-action{justify-content:center;overflow:visible}",
    ".rf-crimes .rf-cr-btn{display:flex;align-items:center;justify-content:space-between;gap:4px;width:auto;max-width:100%;height:31px;padding:0 5px 0 9px;border:1px solid #1a17144d;border-radius:2px;background:linear-gradient(180deg,#f7f2e6,#ddd2bb);color:var(--ink);font-family:var(--form);font-size:12px;font-weight:700;line-height:29px;cursor:pointer;overflow:hidden;white-space:nowrap}",
    ".rf-crimes .rf-cr-btn:hover{background:linear-gradient(180deg,#fffaf0,#e6dcc7)}",
    ".rf-crimes .rf-cr-btn.is-off,.rf-crimes .rf-cr-btn:disabled{opacity:.5;cursor:not-allowed}",
    ".rf-crimes .rf-cr-btn-g{display:none;flex:0 0 auto;align-items:center;justify-content:center}",
    ".rf-crimes .rf-cr-btn-g svg{display:block;width:16px;height:16px}",
    ".rf-crimes .rf-cr-btn-t{display:block;min-width:0;flex:1 1 auto;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-btn-n{display:block;flex:0 0 auto;min-width:18px;font-family:var(--entry);font-size:12px;font-weight:700;line-height:1;text-align:right}",
    ".rf-crimes .rf-cr-lock{display:flex;align-items:center;justify-content:center;width:34px;height:31px;color:var(--ink-dim)}",
    ".rf-crimes .rf-cr-lock svg{display:block;width:16px;height:16px}",
    ".rf-crimes .rf-cr-valcell{font-family:var(--form);font-size:11px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}",
    ".rf-crimes .rf-cr-val{font-size:12px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-searchtitle{justify-content:space-between;gap:8px;padding:0 6px}",
    ".rf-crimes .rf-cr-searchname{display:flex;align-items:center;min-width:0;flex:0 0 273px;width:273px;height:50px;overflow:hidden}",
    ".rf-crimes .rf-cr-densitybox{display:flex;flex-direction:column;justify-content:center;gap:3px;width:198px;height:48px;flex:0 0 198px;overflow:hidden}",
    ".rf-crimes .rf-cr-densitybar{display:block;width:198px;height:10px;border-radius:5px;border:1px solid #1a171433;background:#f7f2e6;overflow:hidden}",
    ".rf-crimes .rf-cr-densitytrack{display:flex;width:196px;height:8px;padding:1px;gap:1px}",
    ".rf-crimes .rf-cr-dseg{display:block;flex:1 1 0;height:6px;background:#d8ccb2;border-radius:1px}",
    ".rf-crimes .rf-cr-dseg.is-on{background:#5aa02c}",
    ".rf-crimes .rf-cr-densitydays{display:flex;justify-content:space-between;width:198px;height:10px;font-size:8px;line-height:10px;color:var(--ink-dim);font-family:var(--entry)}",
    ".rf-crimes .rf-cr-densitydays b{font-weight:700;text-transform:lowercase}",
    ".rf-crimes .rf-cr-densitydays b.is-on{color:var(--ledger)}",
    ".rf-crimes .rf-cr-emptyrow{display:block;width:100%;height:51px;border-bottom:1px solid var(--line-soft)}",
    ".rf-crimes .rf-cr-bootcopy .rf-cr-title{padding:0 8px}",
    ".rf-crimes .rf-cr-name-full{display:block;font-family:var(--form);font-size:13px;font-weight:700;line-height:16px;color:var(--ink);white-space:nowrap}",
    ".rf-crimes .rf-cr-name-short{display:none}",
    ".rf-crimes .rf-cr-genre{justify-content:center;padding:0 2px}",
    ".rf-crimes .rf-cr-genrepick{position:relative;display:flex;align-items:center;justify-content:center;gap:4px;width:100%;height:50px;cursor:pointer;overflow:hidden}",
    ".rf-crimes .rf-cr-genresel{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}",
    ".rf-crimes .rf-cr-queue{justify-content:center}",
    ".rf-crimes .rf-cr-qbox{display:flex;align-items:center;justify-content:center;width:35px;height:14px;border:1px solid #1a17144d;border-radius:2px;background:#f7f2e6;font-family:var(--entry);font-size:9px;font-weight:700;line-height:12px;color:var(--ink);overflow:hidden;white-space:nowrap}",
    ".rf-crimes .rf-cr-bootitems{gap:1px;padding:0 10px;justify-content:center}",
    ".rf-crimes .rf-cr-bootitems .rf-cr-itemcell{flex:0 0 60px;width:60px;height:30px;padding:0;justify-content:center;gap:0}",
    ".rf-crimes .rf-cr-bootcell .rf-cr-itemicon{display:flex;align-items:center;justify-content:center}",
    ".rf-crimes .rf-cr-bootcell .rf-cr-itemicon svg{display:block;width:18px;height:18px}",
    ".rf-crimes .rf-cr-dvdcount{gap:2px;padding:0 2px}",
    ".rf-crimes .rf-cr-stocknum{display:block;font-family:var(--entry);font-size:10px;font-weight:700;line-height:1;color:var(--ink);white-space:nowrap}",
    ".rf-crimes .rf-cr-copying{display:block;font-family:var(--form);font-size:10px;font-weight:700;line-height:13px;color:var(--ink);white-space:nowrap}",
    ".rf-crimes .rf-cr-copyq{display:block;font-family:var(--form);font-size:7px;line-height:10px;color:var(--ink-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}",
    ".rf-crimes .rf-cr-grafftitle{justify-content:space-between;gap:4px;padding:0 8px}",
    ".rf-crimes .rf-cr-grafftext{display:flex;flex-direction:column;justify-content:center;min-width:0;flex:1 1 auto;gap:2px}",
    ".rf-crimes .rf-cr-tagline{display:block;font-family:var(--form);font-size:10px;line-height:13px;color:var(--ink-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-rep{display:flex;align-items:center;justify-content:center;width:56px;height:50px;flex:0 0 56px;color:#8a6a22}",
    ".rf-crimes .rf-cr-rep svg{display:block;width:40px;height:40px}",
    ".rf-crimes .rf-cr-spray{justify-content:center}",
    ".rf-crimes .rf-cr-spraybtn{display:flex;align-items:center;width:98px;height:30px;padding:0;border:1px solid #1a17144d;border-radius:2px;background:linear-gradient(180deg,#f7f2e6,#ddd2bb);overflow:hidden;cursor:pointer}",
    ".rf-crimes .rf-cr-cancell{position:relative;display:flex;align-items:center;justify-content:center;width:60px;height:30px;flex:0 0 60px;overflow:hidden;background:#e6dcc7;border-right:1px solid #1a171433}",
    ".rf-crimes .rf-cr-canfill{position:absolute;left:0;top:0;bottom:0;display:block;background:#8a6a22;opacity:.35}",
    ".rf-crimes .rf-cr-canicon{position:relative;display:inline-flex;z-index:1;color:var(--ink)}",
    ".rf-crimes .rf-cr-canicon svg{display:block;width:15px;height:15px}",
    ".rf-crimes .rf-cr-canpct{display:flex;align-items:center;justify-content:center;width:38px;height:30px;flex:0 0 38px;font-family:var(--entry);font-size:10px;font-weight:700;color:var(--ink)}",
    ".rf-crimes .rf-cr-shoptitle{padding:0 5px}",
    ".rf-crimes .rf-cr-noto{justify-content:center}",
    ".rf-crimes .rf-cr-notobar{position:relative;display:block;width:150px;height:40px;border:1px solid #1a17144d;border-radius:2px;background:linear-gradient(180deg,#f7f2e6,#e5dac4);overflow:hidden}",
    ".rf-crimes .rf-cr-notobar:before{content:\"\";position:absolute;left:0;right:0;top:19px;height:2px;background:#1a17141f}",
    ".rf-crimes .rf-cr-notofill{position:absolute;left:0;top:15px;height:10px;display:block;background:#8a6a22;opacity:.5}",
    ".rf-crimes .rf-cr-notomark{position:absolute;top:11px;width:9px;height:9px;margin-left:-4px;background:var(--ink);transform:rotate(45deg);display:block}",
    ".rf-crimes .rf-cr-notobar-m{display:none}",
    ".rf-crimes .rf-cr-security{justify-content:center;gap:4px}",
    ".rf-crimes .rf-cr-secicon{display:flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 34px;border:1px solid #1a17144d;border-radius:50%;background:#e6dcc7;color:#4b4234}",
    ".rf-crimes .rf-cr-secicon.is-green{background:#dbe6c8;color:var(--ledger);border-color:#5aa02c}",
    ".rf-crimes .rf-cr-secicon i{display:inline-flex}",
    ".rf-crimes .rf-cr-secicon svg{display:block;width:17px;height:17px}",
    ".rf-crimes .rf-cr-pkrow .rf-cr-photo{background:#2b2622}",
    ".rf-crimes .rf-cr-photo .rf-cr-portrait{display:block;width:100%;height:100%;max-width:100%;max-height:100%;flex:0 0 auto;border-radius:0;object-fit:cover;object-position:50% 30%;filter:sepia(.45) saturate(.7) contrast(1.04)}",
    ".rf-crimes .rf-cr-pkperson{justify-content:flex-start;gap:6px;padding:0 8px}",
    ".rf-crimes .rf-cr-pkmeta{display:flex;flex-direction:column;justify-content:center;min-width:0;flex:1 1 auto;gap:1px;overflow:hidden}",
    ".rf-crimes .rf-cr-pkname{display:block;width:auto;max-width:140px;font-family:var(--form);font-size:13px;font-weight:700;line-height:13px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-pkprops{display:block;font-family:var(--form);font-size:9px;line-height:12px;color:var(--ink-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-pkactivity{display:block;max-width:141px;font-family:var(--form);font-size:11px;line-height:14px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-pkring{position:relative;display:flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 34px;border-radius:50%;background:#d8ccb2;color:var(--ink)}",
    ".rf-crimes .rf-cr-pkring canvas{position:absolute;inset:0;display:block;width:34px;height:34px;z-index:1;border-radius:50%;pointer-events:none}",
    ".rf-crimes .rf-cr-pkring:before{content:\"\";position:absolute;inset:3px;border-radius:50%;background:var(--paper);z-index:2}",
    ".rf-crimes .rf-cr-pkring svg{position:relative;z-index:3;display:block;width:15px;height:15px}",
    ".rf-crimes .rf-cr-pkclock{position:relative;display:block;width:40px;height:13px;flex:0 0 40px;font-family:var(--entry);font-size:0;font-weight:700;line-height:13px;color:var(--ink);text-align:right;white-space:nowrap}",
    ".rf-crimes .rf-cr-pkclock canvas{position:absolute;inset:0;display:block;width:40px;height:13px;z-index:1;pointer-events:none}",
    ".rf-crimes .rf-cr-pkclocktxt{font-size:0}",
    ".rf-crimes .rf-cr-pkrow .rf-cr-action{flex-direction:column;gap:2px;justify-content:center}",
    ".rf-crimes .rf-cr-starstrip{display:flex;align-items:center;justify-content:center;gap:3px;width:115px;height:14px;flex:0 0 14px;overflow:hidden}",
    ".rf-crimes .rf-cr-starstrip i{display:block;width:9px;height:9px;background:#c9bda5;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}",
    ".rf-crimes .rf-cr-starstrip i.is-on,.rf-crimes .rf-cr-starstrip.is-seen i{background:#8a6a22}",
    ".rf-crimes .rf-cr-cardtitle{padding:0 5px}",
    ".rf-crimes .rf-cr-location{justify-content:flex-start;padding:0 8px}",
    ".rf-crimes .rf-cr-locsel{width:160px}",
    ".rf-crimes .rf-cr-select-m{width:155px;max-width:100%}",
    ".rf-crimes .rf-cr-projsel{width:240px}",
    ".rf-crimes .rf-cr-catsel{width:168px}",
    ".rf-crimes .rf-cr-scamsel{width:185px}",
    ".rf-crimes .rf-cr-mobselect{width:100%;max-width:100%}",
    ".rf-crimes .rf-cr-cats{justify-content:flex-start;gap:8px;padding:0 4px}",
    ".rf-crimes .rf-cr-catgroup{display:flex;align-items:center;gap:4px;width:110px;flex:0 0 110px;height:30px}",
    ".rf-crimes .rf-cr-catbtn{display:flex;align-items:center;justify-content:center;width:30px;height:30px;flex:0 0 30px;padding:0;border:1px solid #1a17144d;border-radius:2px;background:#e6dcc7;color:#4b4234;cursor:pointer}",
    ".rf-crimes .rf-cr-catbtn.is-on{background:#1a1714;color:#ece4d3}",
    ".rf-crimes .rf-cr-catbtn svg{display:block;width:15px;height:15px}",
    ".rf-crimes .rf-cr-burgmobiletitle,.rf-crimes .rf-cr-arson-desktop{display:none}",
    ".rf-crimes .rf-cr-value{justify-content:flex-start;padding:0 8px}",
    ".rf-crimes .rf-cr-methods{justify-content:center;gap:4px;padding:0}",
    ".rf-crimes .rf-cr-meth{position:relative;display:flex;align-items:center;justify-content:center;width:36px;height:36px;flex:0 0 36px;padding:0;border:0;background:transparent;cursor:pointer;color:var(--ink)}",
    ".rf-crimes .rf-cr-meth:before{content:\"\";position:absolute;width:30px;height:30px;left:3px;top:3px;border-radius:50%;background:#d8ccb2;border:1px solid #1a17144d}",
    ".rf-crimes .rf-cr-meth i{position:relative;z-index:1;display:inline-flex}",
    ".rf-crimes .rf-cr-meth svg{display:block;width:18px;height:18px}",
    ".rf-crimes .rf-cr-meth.na{opacity:.32;cursor:not-allowed}",
    ".rf-crimes .rf-cr-meth.is-on:before{background:#1a1714;border-color:#1a1714}",
    ".rf-crimes .rf-cr-meth.is-on i{color:#ece4d3}",
    ".rf-crimes .rf-cr-methodpick{display:none;align-items:center;justify-content:center;width:36px;height:30px;padding:0;border:1px solid #1a17144d;border-radius:2px;background:#e6dcc7;color:var(--ink);cursor:pointer}",
    ".rf-crimes .rf-cr-methodoverlay{display:none}",
    ".rf-crimes .rf-cr-skel{display:flex;align-items:center;justify-content:space-between;padding:0 6px;background:#efe7d6}",
    ".rf-crimes .rf-cr-crackskel{position:relative;display:flex;align-items:center;justify-content:space-between;width:100%;height:51px;padding:0 6px;border-bottom:1px solid var(--line-soft);background:#efe7d6}",
    ".rf-crimes .rf-cr-skphoto{display:block;width:50px;height:50px;flex:0 0 50px;background:#c9bda5;border-radius:2px}",
    ".rf-crimes .rf-cr-sktext{display:flex;flex-direction:column;gap:6px;width:110px;flex:0 0 110px}",
    ".rf-crimes .rf-cr-skbar{display:block;background:#c9bda5;border-radius:1px}",
    ".rf-crimes .rf-cr-skbar.a{width:99px;height:13px}",
    ".rf-crimes .rf-cr-skbar.b{width:18px;height:18px}",
    ".rf-crimes .rf-cr-skcell{display:block;width:38px;height:30px;flex:0 0 38px;border:1px solid #b8ab92;border-radius:2px;background:transparent}",
    ".rf-crimes .rf-cr-skbtn{display:block;width:60px;height:30px;flex:0 0 60px;border:1px solid #b8ab92;border-radius:2px;background:transparent}",
    ".rf-crimes .rf-cr-lockcard{position:absolute;left:50%;top:82px;transform:translateX(-50%);display:flex;flex-direction:column;width:332px;height:142px;background:linear-gradient(180deg,#f7f2e6,#e9dfca);border:0;box-shadow:0 0 0 1px #1a171466,0 6px 18px rgba(26,23,20,.22);z-index:6}",
    ".rf-crimes .rf-cr-lockrow{display:flex;align-items:center;gap:10px;width:100%;height:71px;padding:0 14px;border-bottom:1px solid #1a171426;font-family:var(--form);font-size:13px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden}",
    ".rf-crimes .rf-cr-lockrow:last-child{height:70px;border-bottom:0}",
    ".rf-crimes .rf-cr-lockrow i{display:inline-flex;flex:0 0 auto;color:#4b4234}",
    ".rf-crimes .rf-cr-lockrow svg{display:block;width:24px;height:24px}",
    ".rf-crimes .rf-cr-crackframe{display:block;position:relative;width:100%}",
    ".rf-crimes .rf-cr-crackrow{display:flex;align-items:center;justify-content:space-between;position:relative;width:100%;height:51px;border-bottom:1px solid var(--line-soft)}",
    ".rf-crimes .rf-cr-cracka{display:flex;align-items:center;justify-content:flex-start;gap:4px;width:298px;max-width:298px;height:50px;padding:0 5px;overflow:hidden;flex:0 0 auto}",
    ".rf-crimes .rf-cr-crackb{display:flex;align-items:center;justify-content:center;width:294px;max-width:294px;height:50px;padding:0 10px;overflow:hidden;flex:0 0 auto}",
    ".rf-crimes .rf-cr-crackact{display:flex;align-items:center;justify-content:center;width:140px;max-width:140px;height:50px;overflow:visible;flex:0 0 auto}",
    ".rf-crimes .rf-cr-sig{display:flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 34px;border-radius:50%;background:#d8ccb2;color:#1a1714}",
    ".rf-crimes .rf-cr-sig svg{display:block;width:20px;height:20px}",
    ".rf-crimes .rf-cr-cracktext{display:flex;flex-direction:column;justify-content:center;min-width:0;width:250px;max-width:100%;height:28px;gap:0;overflow:hidden}",
    ".rf-crimes .rf-cr-cracktext b{display:block;font-family:var(--form);font-size:11px;font-weight:700;line-height:13px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-cracktext>span{display:block;font-family:var(--entry);font-size:9px;line-height:11px;color:var(--ink-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-pwgrid{display:flex;align-items:center;justify-content:space-between;gap:0;width:274px;max-width:100%;height:34px;flex:0 0 auto}",
    ".rf-crimes .rf-cr-pwbox{display:flex;align-items:center;justify-content:center;width:24px;height:34px;flex:0 0 24px;border:1px solid #1a17144d;border-radius:2px;background:#f7f2e6;font-family:var(--entry);font-size:12px;font-weight:700;color:var(--ink)}",
    ".rf-crimes .rf-cr-pwbox.is-blank{opacity:.35}",
    ".rf-crimes .rf-cr-pwbox.is-on{background:#1a1714;color:#ece4d3}",
    ".rf-crimes .rf-cr-pwgridm,.rf-crimes .rf-cr-cracktext>span.rf-cr-mobonly.rf-cr-pwgridm{display:none}",
    ".rf-crimes .rf-cr-crackact .rf-cr-btn{width:120px;height:30px}",
    ".rf-crimes .rf-cr-crackact .rf-cr-btn-g{display:none}",
    ".rf-crimes .rf-cr-crackpanel{position:absolute;left:0;top:0;right:0;display:block;padding:10px 12px;background:linear-gradient(180deg,#f7f2e6,#e9dfca);border:0;box-shadow:0 0 0 1px #1a171466,0 8px 20px rgba(26,23,20,.22);z-index:8;font-family:var(--form);font-size:11px;color:var(--ink)}",
    ".rf-crimes .rf-cr-crackhead{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}",
    ".rf-crimes .rf-cr-crackhead b{font-size:13px;font-weight:800}",
    ".rf-crimes .rf-cr-crackclose{height:26px;padding:0 10px;border:1px solid #1a17144d;border-radius:2px;background:#e6dcc7;color:var(--ink);font-family:var(--form);font-size:10px;font-weight:700;cursor:pointer}",
    ".rf-crimes .rf-cr-paneltext{margin:0 0 5px;font-size:11px;line-height:15px}",
    ".rf-crimes .rf-cr-panellist{margin:0 0 6px 18px;padding:0;font-size:10px;line-height:14px}",
    ".rf-crimes .rf-cr-panelact{display:flex;gap:8px;margin-top:6px}",
    ".rf-crimes .rf-cr-crackbtn{width:auto;padding:0 12px}",
    ".rf-crimes .rf-cr-crackbtn .rf-cr-btn-g{display:none}",
    ".rf-crimes .rf-cr-crackpanel .rf-cr-pwgrid{width:274px;margin:4px 0}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"cracking\"] .rf-cr-counters{right:230px}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"cracking\"] .rf-cr-apps{right:49px;top:3px;grid-template-columns:repeat(3,58px);grid-auto-rows:66px;row-gap:0;column-gap:0;width:174px;height:132px}",
    ".rf-crimes .rf-cr-forgtitle{padding:0 5px}",
    ".rf-crimes .rf-cr-stepbox{display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0}",
    ".rf-crimes .rf-cr-stepbox b{font-size:12px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-stepbox span{font-size:11px;color:var(--ledger);font-weight:700}",
    ".rf-crimes .rf-cr-icon{justify-content:center}",
    ".rf-crimes .rf-cr-iconcirc{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:#d8ccb2;border:1px solid #1a17144d;color:#1a1714;overflow:hidden}",
    ".rf-crimes .rf-cr-iconcirc svg{display:block;width:30px;height:30px}",
    ".rf-crimes .rf-cr-count{justify-content:flex-start;padding:0 6px}",
    ".rf-crimes .rf-cr-countbox{display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;max-width:100%}",
    ".rf-crimes .rf-cr-counttxt{font-family:var(--form);font-size:11px;line-height:13px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-emailchip{display:flex;align-items:center;justify-content:center;width:100px;height:24px;border:1px solid #1a17144d;border-radius:2px;background:linear-gradient(180deg,#f7f2e6,#ddd2bb);font-family:var(--form);font-size:8px;font-weight:700;line-height:10px;color:var(--ink);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 3px}",
    ".rf-crimes .rf-cr-arsontitle{padding:0 5px}",
    ".rf-crimes .rf-cr-arson-desktop{display:flex;flex-direction:column;justify-content:center;width:95px;min-width:0;gap:2px}",
    ".rf-crimes .rf-cr-arson-mobile{display:none}",
    ".rf-crimes .rf-cr-arsonstate{justify-content:flex-start;gap:2px;padding:0 4px}",
    ".rf-crimes .rf-cr-responder{position:relative;display:flex;align-items:center;justify-content:center;width:36px;height:36px;flex:0 0 36px;border-radius:50%;background:#d8ccb2;color:#6b6355;opacity:.55}",
    ".rf-crimes .rf-cr-responder.is-on{opacity:1;color:#1a1714}",
    ".rf-crimes .rf-cr-rinner{position:absolute;left:0.5px;top:0.5px;width:35px;height:35px;border:1px solid #1a171466;border-radius:50%}",
    ".rf-crimes .rf-cr-responder svg{position:relative;display:block;width:14px;height:14px}",
    ".rf-crimes .rf-cr-damage{display:flex;align-items:center;gap:2px;width:60px;height:36px;flex:0 0 60px;overflow:hidden}",
    ".rf-crimes .rf-cr-damage i{display:inline-flex;flex:0 0 auto;color:#4b4234}",
    ".rf-crimes .rf-cr-damage svg{display:block;width:26px;height:26px}",
    ".rf-crimes .rf-cr-damage b{font-family:var(--entry);font-size:10px;font-weight:700;color:var(--ink);white-space:nowrap}",
    ".rf-crimes .rf-cr-dmgmeter{display:block;width:44px;height:12px;flex:0 0 44px;border:1px solid #1a17144d;background:#e6dcc7;overflow:hidden}",
    ".rf-crimes .rf-cr-dmgmeter i{display:block;height:100%;background:#8a6a22}",
    ".rf-crimes .rf-cr-firemeter{position:relative;display:block;width:74px;height:36px;flex:0 0 74px;overflow:hidden}",
    ".rf-crimes .rf-cr-firemeter>i{position:absolute;inset:0;display:block;border-radius:2px}",
    ".rf-crimes .rf-cr-firemeter .off{background:#d8ccb2}",
    ".rf-crimes .rf-cr-firemeter .out{background:linear-gradient(180deg,#e9dfca,#c9bda5);clip-path:polygon(0 100%,0 60%,25% 35%,50% 55%,75% 20%,100% 45%,100% 100%)}",
    ".rf-crimes .rf-cr-firemeter .on{background:linear-gradient(180deg,#de9400,#a3201c);opacity:.35}",
    ".rf-crimes .rf-cr-firemeter em{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:inline-flex;color:var(--stamp);z-index:1}",
    ".rf-crimes .rf-cr-firemeter svg{display:block;width:24px;height:26px}",
    ".rf-crimes .rf-cr-confirm{display:flex;gap:2px;width:100%;align-items:center;justify-content:center}",
    ".rf-crimes .rf-cr-confirm .rf-cr-btn{flex:1 1 0;width:auto;min-width:0;padding:0 3px;justify-content:center}",
    ".rf-crimes .rf-cr-confirm .rf-cr-btn-t{display:block;font-size:10px;text-align:center}",
    ".rf-crimes .rf-cr-notice{display:block;width:100%;height:26px;line-height:26px;text-align:center;font-family:var(--form);font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-crime-result{position:relative;display:block;padding:8px 28px 8px 12px;border-bottom:1px solid var(--line-soft);background:#f4ecdb;font-family:var(--form);font-size:12px;color:var(--ink)}",
    ".rf-crimes .rf-crime-result .rx{position:absolute;right:6px;top:6px;width:20px;height:20px;border:1px solid #1a17144d;border-radius:2px;background:#e6dcc7;color:var(--ink);cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center}",
    ".rf-crimes .rf-crime-result .story{margin:0 0 4px;line-height:15px}",
    ".rf-crimes .rf-crime-result .rrule{height:1px;background:var(--line-soft);margin:4px 0}",
    ".rf-crimes .rf-crime-result .rout{display:flex;font-weight:700}",
    ".rf-crimes .rf-crime-result .ok{color:var(--ledger)}",
    ".rf-crimes .rf-crime-result .ok.fail{color:var(--stamp)}",
    ".rf-crimes .rf-cr-outcome{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px 10px;margin-top:4px;font-family:var(--entry);font-size:10px}",
    ".rf-crimes .rf-cr-outcome span{display:flex;justify-content:space-between;gap:4px;white-space:nowrap;overflow:hidden}",
    ".rf-crimes .rf-cr-outcome b{font-weight:700}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"search_for_cash\"] .rf-cr-action .rf-cr-btn{width:90px}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"bootlegging\"] .rf-cr-action .rf-cr-btn, .rf-crimes .rf-cr-screen[data-crime-screen=\"graffiti\"] .rf-cr-action .rf-cr-btn, .rf-crimes .rf-cr-screen[data-crime-screen=\"shoplifting\"] .rf-cr-action .rf-cr-btn, .rf-crimes .rf-cr-screen[data-crime-screen=\"card_skimming\"] .rf-cr-action .rf-cr-btn{width:100px}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"pickpocketing\"] .rf-cr-action .rf-cr-btn{width:115px}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"burglary\"] .rf-cr-action .rf-cr-btn, .rf-crimes .rf-cr-screen[data-crime-screen=\"hustling\"] .rf-cr-action .rf-cr-btn{width:125px}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"disposal\"] .rf-cr-action .rf-cr-btn{width:105px}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"cracking\"] .rf-cr-action .rf-cr-btn{width:120px;height:30px}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"forgery\"] .rf-cr-action .rf-cr-btn{width:110px}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"scamming\"] .rf-cr-action .rf-cr-btn{width:96px}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"arson\"] .rf-cr-action .rf-cr-btn{width:95px}",
    ".rf-crimes .rf-cr-screen[data-crime-screen=\"cracking\"] .rf-cr-arrow~.rf-cr-apps{}",
    "@media(max-width:899px){",
    "  .rf-crimes .rf-cr-app{width:36px;height:40px;gap:0;padding-bottom:1px}",
    "  .rf-crimes .rf-cr-app i{height:28px}",
    "  .rf-crimes .rf-cr-app b{width:36px;height:6px}",
    "  .rf-crimes .rf-cr-screen[data-crime-screen=\"cracking\"] .rf-cr-counters{right:150px}",
    "  .rf-crimes .rf-cr-title{padding:0 4px}",
    "  .rf-crimes .rf-cr-densitybar{width:198px;height:10px}",
    "  .rf-crimes .rf-cr-densitytrack{width:196px;height:8px}",
    "  .rf-crimes .rf-cr-densitydays{height:10px}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-title{padding:0 3px}",
    "  .rf-crimes .rf-cr-pwgridm,.rf-crimes .rf-cr-cracktext>span.rf-cr-mobonly.rf-cr-pwgridm{display:block;width:240px;height:20px}",
    "  .rf-crimes .crime.is-locked .padlock svg{width:18px;height:18px}",
    "  .rf-crimes .rf-cr-listlinks{gap:8px;padding-right:10px;flex:0 0 auto}",
    "  .rf-crimes .rf-cr-listlink{flex:0 0 auto;width:auto;min-width:24px}",
    "  .rf-crimes .rf-hubtrack i{width:calc(var(--rf-hubfill,0) * 310px)!important}",
    "  .rf-crimes .rf-cr-titlebar{padding:0 8px}",
    "  .rf-crimes .rf-cr-titlebar .rf-cr-counters{right:auto;top:auto;gap:5px;padding:1px 4px}",
    "  .rf-crimes .rf-crime-hub .crime{width:100%!important;height:42px!important;display:block;position:relative;overflow:hidden}",
    "  .rf-crimes .rf-hubcard .rf-hubimg{flex:none;overflow:hidden;position:absolute!important;left:0!important;top:0!important;width:50px!important;height:42px!important}",
    "  .rf-crimes .rf-hubcard .rf-hubimg img{width:50px;height:42px}",
    "  .rf-crimes .rf-hubtitlebar{flex:1 1 auto;align-items:center;min-width:0;display:block;overflow:hidden;position:absolute!important;left:58px!important;right:0!important;top:0!important;width:auto!important;height:42px!important;padding:0!important}",
    "  .rf-crimes .rf-hubtitle-shape{width:100%!important;height:42px!important}",
    "  .rf-crimes .rf-hubtitlebar:after{width:100%!important;height:42px!important}",
    "  .rf-crimes .rf-hubname{flex:1 1 auto;overflow:hidden;position:relative!important;left:auto!important;top:auto!important;width:auto!important;height:42px!important;padding:0 16px 0 0!important}",
    "  .rf-crimes .rf-hubexpbar{position:absolute!important;left:62px!important;right:12px!important;top:19px!important;width:auto!important;height:4px!important;margin:0!important;display:block!important;flex:none!important}",
    "  .rf-crimes .rf-hubtrack{position:absolute!important;left:1px!important;right:1px!important;top:1px!important;width:auto!important;height:2px!important}",
    "  .rf-crimes .rf-hubdiv{display:block!important;top:0!important;height:4px!important}",
    "  .rf-crimes .crime.is-locked{width:100%!important;height:42px!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;gap:8px!important}",
    "  .rf-crimes .crime.is-locked .rf-locktop{position:static!important;width:auto!important;height:auto!important;display:inline-flex!important}",
    "  .rf-crimes .crime.is-locked .rf-lockbottom{position:static!important;width:auto!important;height:auto!important}",
    "  .rf-crimes .rf-crime-hub{margin-left:-7px;margin-right:0;width:100%!important;max-width:100%!important;margin:0!important}",
    "  .rf-crimes .rf-crime-hub .grid{padding:0;justify-content:stretch;grid-template-columns:minmax(0,1fr)!important;gap:10px!important;width:100%!important;max-width:100%!important}",
    "  .rf-crimes .rf-cr-hubhead{width:100%!important}",
    "  .rf-crimes .rf-cr-rechead{width:100%!important}",
    "  .rf-crimes{padding-top:8px;width:100%;max-width:100%;margin:0;padding-left:0;padding-right:0}",
    "  .rf-crimes .rf-frame-body{padding-left:0;width:100%;max-width:100%;padding-right:0}",
    "  .rf-crimes .rf-crime-col{width:100%;max-width:100%;margin:0;left:0;right:0}",
    "  .rf-crimes .rf-cr-screen{max-width:100%;width:100%;margin:0}",
    "  .rf-crimes .crime{width:100%;height:42px}",
    "  .rf-crimes .rf-crime-record{position:relative;display:block;width:100%;max-width:390px;height:500px;margin:3.90px 0 0;padding:0;overflow:hidden;box-sizing:border-box}",
    "  .rf-crimes .rf-crime-record .rf-record-table{position:absolute;left:10px;top:8px;width:calc(100% - 20px);height:86px;display:grid;grid-template-columns:180px 180px;grid-template-rows:repeat(4,14px);grid-auto-flow:column;column-gap:10px;row-gap:10px;margin:0;padding:0}",
    "  .rf-crimes .rf-crime-record .rf-record-row{display:block;position:relative;width:180px;height:14px;margin:0;padding:0}",
    "  .rf-crimes .rf-crime-record .rf-record-count{position:absolute;right:0;top:0;display:inline}",
    "  .rf-crimes .rf-crime-record .rf-record-lines{position:absolute;left:10px;top:112px;width:calc(100% - 20px);height:34px;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:4px;margin:0;padding:0}",
    "  .rf-crimes .rf-cr-rule{margin-bottom:36px}",
    "  .rf-crimes .rf-cr-banner{height:100px}",
    "  .rf-crimes .rf-cr-plate{height:24px;top:-7px}",
    "  .rf-crimes .rf-cr-counters{gap:5px;padding:0 6px;height:22px}",
    "  .rf-crimes .rf-cr-counter{gap:4px}",
    "  .rf-crimes .rf-cr-counter i{width:14px;height:14px}",
    "  .rf-crimes .rf-cr-counter i svg{width:14px;height:14px}",
    "  .rf-crimes .rf-cr-counter i svg{width:9px;height:9px}",
    "  .rf-crimes .rf-cr-arrow{width:32px;height:42px;margin-top:-21px}",
    "  .rf-crimes .rf-cr-apps{right:0;top:0}",
    "  .rf-crimes .rf-cr-statrow{grid-template-columns:186px 5px minmax(0,1fr);height:21px;padding:0 8px}",
    "  .rf-crimes .rf-cr-levelplate{display:none}",
    "  .rf-crimes .rf-cr-starslot{width:60px}",
    "  .rf-crimes .rf-cr-starslot.l{left:0}",
    "  .rf-crimes .rf-cr-starslot.r{right:0}",
    "  .rf-crimes .rf-cr-bar{left:20px;right:20px;width:auto;max-width:none;height:10px}",
    "  .rf-crimes .rf-cr-track{width:auto;left:3px;right:3px}",
    "  .rf-crimes .rf-cr-sec{width:var(--wm);max-width:var(--wm)}",
    "  .rf-crimes .rf-cr-sep{width:1px;max-width:1px;flex:0 0 1px}",
    "  .rf-crimes .rf-cr-photo{width:50px;max-width:50px;height:50px;flex:0 0 50px;align-self:center}",
    "  .rf-crimes .rf-cr-deskonly{display:none}",
    "  .rf-crimes .rf-cr-mobonly{display:flex}",
    "  .rf-crimes .rf-cr-select{height:34px}",
    "  .rf-crimes .rf-cr-itemcell{flex:0 0 38px;width:38px;padding:0 2px;gap:1px}",
    "  .rf-crimes .rf-cr-itemname{display:block;max-width:none}",
    "  .rf-crimes .rf-cr-itembadge{right:-3px;top:-4px;width:18px;height:18px}",
    "  .rf-crimes .rf-cr-itembadge svg{width:9px;height:9px}",
    "  .rf-crimes .rf-cr-item{padding:0 5px}",
    "  .rf-crimes .rf-cr-items{padding:0 3px;gap:3px}",
    "  .rf-crimes .rf-cr-btn{width:60px;max-width:60px;height:31px;padding:0 2px;gap:1px;justify-content:center}",
    "  .rf-crimes .rf-cr-forgbegin .rf-cr-btn{width:auto;max-width:none;padding:0 4px}",
    "  .rf-crimes .rf-cr-cardrow .rf-cr-btn{width:auto;max-width:none;padding:0 4px}",
    "  .rf-crimes .rf-cr-cardrow .rf-cr-btn-g{display:none}",
    "  .rf-crimes .rf-cr-hustrow .rf-cr-btn{width:auto;max-width:none;padding:0 4px}",
    "  .rf-crimes .rf-cr-hustrow .rf-cr-btn-g{display:none}",
    "  .rf-crimes .rf-cr-hustgame{flex-wrap:wrap;row-gap:0;padding:4px 6px 6px;align-items:center}",
    "  .rf-crimes .rf-cr-hustgame .rf-cr-photo{order:0;align-self:center}",
    "  .rf-crimes .rf-cr-hustgame .rf-cr-title{order:1;flex:1 1 auto;width:auto;max-width:none}",
    "  .rf-crimes .rf-cr-hustgame .rf-cr-money{order:2;width:auto;max-width:none;flex:0 0 auto}",
    "  .rf-crimes .rf-cr-hustgame .rf-cr-action{order:3}",
    "  .rf-crimes .rf-cr-hustgame .rf-cr-hustph{order:4;flex:0 0 calc(100% - 62px);width:auto;max-width:none;height:12px;margin-left:56px;margin-right:6px;display:flex;align-items:center}",
    "  .rf-crimes .rf-cr-hustgame .rf-cr-ph{height:12px}",
    "  .rf-crimes .rf-cr-tech{width:167px;height:12px}",
    "  .rf-crimes .rf-cr-tech-unf,.rf-crimes .rf-cr-tech-fill{height:12px}",
    "  .rf-crimes .rf-cr-tech-unf{width:167px}",
    "  .rf-crimes .rf-cr-name{overflow:visible}",
    "  .rf-crimes .rf-cr-pkrow .rf-cr-btn{width:100%;max-width:100%;padding:0 3px}",
    "  .rf-crimes .rf-cr-btn-g{display:none}",
    "  .rf-crimes .rf-cr-btn-t{display:block;min-width:0;flex:1 1 auto;overflow:hidden}",
    "  .rf-crimes .rf-cr-btn-t.rf-cr-deskonly{display:none}",
    "  .rf-crimes .rf-cr-btn-t.rf-cr-mobonly{display:block;flex:0 0 auto}",
    "  .rf-crimes .rf-cr-btn-n{min-width:16px;padding:0 4px}",
    "  .rf-crimes .rf-cr-searchtitle{flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;padding:0 4px;width:208px;max-width:208px;flex:0 0 208px}",
    "  .rf-crimes .rf-cr-searchname{flex:0 0 auto;width:100%;height:14px}",
    "  .rf-crimes .rf-cr-name-full{display:none}",
    "  .rf-crimes .rf-cr-name-short{display:block}",
    "  .rf-crimes .rf-cr-genrepick{justify-content:center}",
    "  .rf-crimes .rf-cr-genrename{display:none}",
    "  .rf-crimes .rf-cr-qbox{width:35px;height:14px}",
    "  .rf-crimes .rf-cr-bootitems{padding:0 3px;gap:2px}",
    "  .rf-crimes .rf-cr-bootitems .rf-cr-itemcell{flex:0 0 38px;width:38px;height:30px;padding:0}",
    "  .rf-crimes .rf-cr-bootcell .rf-cr-itemicon svg{width:14px;height:14px}",
    "  .rf-crimes .rf-cr-grafftitle{padding:0 4px;gap:2px}",
    "  .rf-crimes .rf-cr-grafftext{max-width:84px}",
    "  .rf-crimes .rf-cr-tagline{width:84px}",
    "  .rf-crimes .rf-cr-rep{width:50px;flex:0 0 50px;height:50px}",
    "  .rf-crimes .rf-cr-rep svg{width:36px;height:36px}",
    "  .rf-crimes .rf-cr-graffrep{gap:3px}",
    "  .rf-crimes .rf-cr-tagcount{display:block}",
    "  .rf-crimes .rf-cr-repcount{display:none}",
    "  .rf-crimes .rf-cr-repglyph{width:28px;height:28px}",
    "  .rf-crimes .rf-cr-can{width:32px;height:16px}",
    "  .rf-crimes .rf-cr-pkact{gap:2px}",
    "  .rf-crimes .rf-cr-btn-t.rf-cr-mobonly{display:inline}",
    "  .rf-crimes .rf-cr-btn-t.rf-cr-deskonly{display:none}",
    "  .rf-crimes .rf-cr-pkactword{max-width:48px;overflow:visible}",
    "  .rf-crimes .rf-cr-pkactglyph{width:12px;height:12px}",
    "  .rf-crimes .rf-cr-spraybtn{width:98px}",
    "  .rf-crimes .rf-cr-noto{display:none}",
    "  .rf-crimes .rf-cr-notobar-m{display:block;width:140px;height:18px}",
    "  .rf-crimes .rf-cr-security{gap:3px}",
    "  .rf-crimes .rf-cr-itemtile{width:46px;height:23px;flex:0 0 46px}",
    "  .rf-crimes .rf-cr-itemtile img{width:46px;height:23px}",
    "  .rf-crimes .rf-cr-items{gap:5px}",
    "  .rf-crimes .rf-cr-bootitems{gap:3px}",
    "  .rf-crimes .rf-cr-bootitems .rf-cr-itemtile{width:40px;height:20px;flex:0 0 40px}",
    "  .rf-crimes .rf-cr-bootitems .rf-cr-itemtile img{width:40px;height:20px}",
    "  .rf-crimes .rf-cr-secicon{width:36px;height:36px;flex:0 0 36px}",
    "  .rf-crimes .rf-cr-btn-mixed{justify-content:space-between;gap:0;padding:0 4px}",
    "  .rf-crimes .rf-cr-btn-mixed .rf-cr-btn-t{flex:1 1 auto}",
    "  .rf-crimes .rf-cr-pkperson{gap:3px;padding:0 4px}",
    "  .rf-crimes .rf-cr-pkname{max-width:104px}",
    "  .rf-crimes .rf-cr-pkprops{max-width:99px}",
    "  .rf-crimes .rf-cr-pkactivity{max-width:84px}",
    "  .rf-crimes .rf-cr-pkring{width:30px;height:30px;flex:0 0 30px}",
    "  .rf-crimes .rf-cr-pkring canvas{width:30px;height:30px}",
    "  .rf-crimes .rf-cr-pkring:before{inset:3px}",
    "  .rf-crimes .rf-cr-pkclock{width:36px;flex:0 0 36px}",
    "  .rf-crimes .rf-cr-starstrip{width:60px;height:14px;flex:0 0 14px;gap:2px}",
    "  .rf-crimes .rf-cr-starstrip i{width:8px;height:8px}",
    "  .rf-crimes .rf-cr-location{display:none}",
    "  .rf-crimes .rf-cr-select-m{width:155px}",
    "  .rf-crimes .rf-cr-catsel{width:141px}",
    "  .rf-crimes .rf-cr-scamsel{width:74px;padding:0 10px 0 3px}",
    "  .rf-crimes .rf-cr-cats{gap:3px;padding:0 2px}",
    "  .rf-crimes .rf-cr-catgroup{width:100px;flex:0 0 100px;gap:2px}",
    "  .rf-crimes .rf-cr-catbtn{width:30px;height:30px;flex:0 0 30px}",
    "  .rf-crimes .rf-cr-burgmobiletitle{display:none}",
    "  .rf-crimes .rf-cr-arson-desktop{display:none}",
    "  .rf-crimes .rf-cr-value{padding:0 4px}",
    "  .rf-crimes .rf-cr-methods{gap:0;justify-content:center}",
    "  .rf-crimes .rf-cr-methodpick{display:flex}",
    "  .rf-crimes .rf-cr-lockcard{left:20px;top:82px;width:332px}",
    "  .rf-crimes .rf-cr-lockrow{height:71px;gap:8px;padding:0 12px}",
    "  .rf-crimes .rf-cr-lockrow:last-child{height:70px}",
    "  .rf-crimes .rf-cr-crackrow{height:51px}",
    "  .rf-crimes .rf-cr-cracka{gap:4px;padding:0 4px;width:286px;max-width:286px}",
    "  .rf-crimes .rf-cr-crackb{display:none}",
    "  .rf-crimes .rf-cr-crackact{width:80px;max-width:80px}",
    "  .rf-crimes .rf-cr-cracktext{width:240px;height:35px;gap:0}",
    "  .rf-crimes .rf-cr-pwgridm{display:block;width:240px;height:20px}",
    "  .rf-crimes .rf-cr-cracktext>span.rf-cr-mobonly.rf-cr-pwgridm{display:block;width:240px;height:20px}",
    "  .rf-crimes .rf-cr-crackact .rf-cr-btn{width:60px;height:30px}",
    "  .rf-crimes .rf-cr-crackact .rf-cr-btn-g{display:inline-flex}",
    "  .rf-crimes .rf-cr-crackpanel .rf-cr-pwgrid{width:240px}",
    "  .rf-crimes .rf-cr-screen[data-crime-screen=\"cracking\"] .rf-cr-apps{right:0;top:0}",
    "  .rf-crimes .rf-cr-count{padding:0 3px}",
    "  .rf-crimes .rf-cr-counttxt{display:none}",
    "  .rf-crimes .rf-cr-emailchip{width:63px;height:33px;padding:0 1px}",
    "  .rf-crimes .rf-cr-arson-mobile{display:flex;align-items:center;width:100%;height:50px;min-width:0}",
    "  .rf-crimes .rf-cr-confirm .rf-cr-btn{width:auto;max-width:100%;height:31px}",
    "  .rf-crimes .rf-cr-confirm .rf-cr-btn-t{display:block}",
    "  .rf-crimes .rf-cr-notice{height:24px}",
    "  .rf-crimes .rf-crime-result{padding:6px 26px 6px 8px}",
    "  .rf-crimes .rf-cr-outcome{grid-template-columns:repeat(2,minmax(0,1fr))}",
    "  .rf-crimes:has(.rf-cr-searchforcash){padding-top:7px}",
    "  .rf-crimes .rf-cr-loss .rf-cr-btn-t{display:block;flex:1 1 auto;max-width:32px}",
    "  .rf-crimes .rf-cr-loss .rf-cr-btn-g{display:none}",
    "  .rf-crimes .rf-cr-notomtrack{display:block;width:140px;height:8px;margin-top:1px;overflow:hidden}",
    "  .rf-crimes .rf-cr-notomtrack i{display:block;height:100%}",
    "  .rf-crimes .rf-cr-shoptitle .rf-cr-name{width:95px;overflow:hidden}",
    "  .rf-crimes .rf-cr-project{display:none}",
    "  .rf-crimes .rf-cr-security~.rf-cr-deskonly{display:none}",
    "  .rf-crimes .rf-cr-methdesk{display:none}",
    "  .rf-crimes .rf-cr-disprow.is-method-open .rf-cr-methodoverlay{display:flex;position:absolute;right:3px;top:0;width:214px;height:50px;align-items:center;justify-content:center;gap:5px}",
    "  .rf-crimes .rf-cr-methodoverlay .rf-cr-meth{width:36px;height:36px;flex:0 0 36px}",
    "  .rf-crimes .rf-cr-pwgridm .rf-cr-pwgrid{width:240px;height:20px;gap:0}",
    "  .rf-crimes .rf-cr-pwgridm .rf-cr-pwbox{width:14px;height:20px;flex:0 0 14px}",
    "  .rf-crimes .rf-cr-crackpanel .rf-cr-pwbox{width:14px;height:20px;flex:0 0 14px}",
    "  .rf-crimes .rf-cr-ambuild{display:flex;align-items:center;justify-content:center;width:36px;height:36px;flex:0 0 36px}",
    "  .rf-crimes .rf-cr-ambuild svg{display:block;width:34px;height:34px}",
    "  .rf-crimes .rf-cr-amrow{gap:3px}",
    "  .rf-crimes .rf-cr-amname{flex:1 1 auto;min-width:74px;overflow:hidden}",
    "  .rf-crimes .rf-cr-amline{overflow:hidden;gap:4px}",
    "  .rf-crimes .rf-cr-amflames{width:66px;min-width:66px;height:34px;padding:0 4px}",
    "  .rf-crimes .rf-cr-amflames svg{height:30px}",
    "  .rf-crimes .rf-cr-fl2 svg{height:26px}",
    "  .rf-crimes .rf-cr-fl3 svg{height:20px}",
    "  .rf-crimes .rf-cr-amempty{display:block;width:42px;height:28px;flex:0 0 auto}",
    "  .rf-crimes .rf-cr-ampill{min-width:34px;height:18px}",
    "  .rf-crimes .rf-cr-badge{width:18px;height:18px;flex:0 0 18px}",
    "  .rf-crimes .rf-cr-badge svg{width:18px;height:18px}",
    "  .rf-crimes .rf-cr-amart{width:38px;height:38px;flex:0 0 38px;margin-right:-3px}",
    "  .rf-crimes .rf-cr-amart svg.rf-bldg{width:36px;height:36px}",
    "  .rf-crimes .rf-cr-amtext{display:flex;flex-direction:column;justify-content:center;width:92px;flex:0 0 92px;min-width:0;height:50px;gap:1px;overflow:hidden}",
    "  .rf-crimes .rf-cr-amtext b{overflow:hidden}",
    "  .rf-crimes .rf-cr-amtext span{overflow:hidden}",
    "  .rf-crimes .rf-cr-ammeter{display:block;width:38px;height:20px;flex:0 0 38px;overflow:hidden}",
    "  .rf-crimes .rf-cr-ammeter i{display:block;height:100%}",
    "  .rf-crimes .rf-cr-amfire{position:relative;display:block;width:52px;height:20px;flex:0 0 52px;overflow:hidden}",
    "  .rf-crimes .rf-cr-amfire i{position:absolute;display:block}",
    "  .rf-crimes .rf-cr-amfire .off{inset:0}",
    "  .rf-crimes .rf-cr-amfire .out{inset:0}",
    "  .rf-crimes .rf-cr-amfire .on{inset:0}",
    "  .rf-crimes .rf-cr-confirm .rf-cr-btn-g{display:none}",
    "  .rf-crimes .rf-cr-prevbanner{height:100px}",
    "  .rf-crimes .rf-cr-prevrow{height:51px;gap:8px;padding:0 8px}",
    "  .rf-crimes .rf-cr-prevcell{display:none}",
    "  .rf-crimes .rf-cr-genrestock{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:6px 4px}",
    "  .rf-crimes .rf-cr-grdisc{width:62px;height:62px}",
    "  .rf-crimes .rf-cr-genrecopy{height:58px}",
    "  .rf-crimes .rf-crime-col:has(>.rf-cr-screen){position:relative;left:0;width:100%;max-width:100%}",
    "  .rf-crimes .rf-crime-record .rf-record-cat{display:inline}",
    "  .rf-crimes .rf-crime-record .rf-record-line{display:block;margin:0;padding:0;width:auto;flex:none}",
    "  .rf-crimes .rf-crime-record .rf-record-warrant{width:auto;flex:none}",
    "  .rf-crimes .rf-crime-record .rf-hand-heading{position:absolute;left:2px;display:block;width:calc(100% - 4px);height:32px;margin:0;padding:0}",
    "  .rf-crimes .rf-crime-record .rf-hand-right{top:211.41px}",
    "  .rf-crimes .rf-crime-record .rf-hand-left{top:345.41px}",
    "  .rf-crimes .rf-crime-record .rf-finger-titles{display:none}",
    "  .rf-crimes .rf-crime-record .rf-finger-row{position:absolute;left:2px;right:2px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0;width:auto;height:100px;margin:0;padding:0}",
    "  .rf-crimes .rf-crime-record .rf-row-right{top:245.41px}",
    "  .rf-crimes .rf-crime-record .rf-row-left{top:379.41px}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell{position:relative;display:block;width:77px;height:100px;margin:0;padding:0;flex:none}",
    "  .rf-crimes .rf-crime-record .rf-finger-box{position:relative;display:block;width:77px;height:100px;margin:0;padding:0;overflow:hidden}",
    "  .rf-crimes .rf-crime-record .rf-finger-print{position:absolute;left:6.5px;top:0;display:block;width:64px;height:100px}",
    "  .rf-crimes .rf-crime-record .rf-finger-id{display:none;width:0;height:0}",
    "  .rf-crime-col{width:100%;max-width:100%;margin-left:0;margin-right:0}",
    "  .rf-crimes .rf-frame-body{padding:0}",
    "  .rf-crimes .rf-crime-col{width:100%;max-width:none;margin:0}",
    "  .rf-crimes .rf-crime-record{height:596px}",
    "  .rf-crimes .rf-cr-headingbar{left:6px;top:6px;width:calc(100% - 12px);height:22px;padding:0 6px}",
    "  .rf-crimes .rf-crime-record .rf-record-table{top:34px;width:calc(100% - 20px);grid-template-columns:1fr;grid-template-rows:repeat(8,14px);grid-auto-flow:row;column-gap:0;row-gap:10px}",
    "  .rf-crimes .rf-crime-record .rf-record-row{width:auto}",
    "  .rf-crimes .rf-crime-record .rf-record-lines{top:236px}",
    "  .rf-crimes .rf-crime-record .rf-finger-titles{display:grid;grid-template-columns:repeat(5,20%);position:absolute;left:2px;width:calc(100% - 4px);height:12px}",
    "  .rf-crimes .rf-crime-record .rf-finger-title{width:auto;overflow:hidden}",
    "  .rf-crimes .rf-crime-record .rf-titles-right{top:316px}",
    "  .rf-crimes .rf-crime-record .rf-titles-left{top:450px}",
    "  .rf-crimes .rf-crime-record .rf-hand-right{top:294px}",
    "  .rf-crimes .rf-crime-record .rf-hand-left{top:428px}",
    "  .rf-crimes .rf-crime-record .rf-row-right{top:328px;height:100px}",
    "  .rf-crimes .rf-crime-record .rf-row-left{top:462px;height:82px}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell,.rf-crimes .rf-crime-record .rf-finger-box{height:100px;width:100%}",
    "  .rf-crimes .rf-crime-record .rf-row-left .rf-finger-cell,.rf-crimes .rf-crime-record .rf-row-left .rf-finger-box{height:82px}",
    "  .rf-crimes .rf-crime-record .rf-finger-box{box-sizing:border-box}",
    "  .rf-crimes .rf-rec-mark{display:none}",
    "  .rf-crimes .rf-rec-stamp{display:none}",
    "  .rf-crimes .rf-crime-row[data-crime=\"shoplifting\"] .rf-cr-shoptitle .rf-cr-name{width:auto;max-width:none;overflow:visible}",
    "  .rf-crimes .rf-crime-row[data-crime=\"shoplifting\"] .rf-cr-titlebox{display:flex;align-items:center;gap:5px;flex-wrap:nowrap}",
    "  .rf-crimes .rf-crime-row[data-crime=\"shoplifting\"] .rf-cr-notomtrack{width:64px;flex:0 0 64px;margin-top:0}",
    "  .rf-crimes .rf-crime-row[data-crime=\"shoplifting\"] .rf-cr-security .rf-cr-secicon+.rf-cr-secicon{display:none}",
    "  .rf-crimes .rf-crime-row[data-crime=\"shoplifting\"] .rf-cr-btn-t{display:none}",
    "  .rf-crimes .rf-crime-row[data-crime=\"shoplifting\"] .rf-cr-btn-g{display:inline-flex!important;flex:0 0 auto!important}",
    "  .rf-crime-banner.rf-hdd{position:relative;overflow:hidden}",
    "  .rf-crime-banner.rf-hdd .rf-hdd-stage{position:absolute;left:50%;top:0;min-width:100%;min-height:100%;width:auto;height:auto}",
    "  .rf-crime-banner.rf-hdd .rf-hdd-stage > img{position:absolute;inset:0;width:100%;height:100%}",
    "  .rf-crime-banner.rf-hdd .rf-hdd-stage > img.rf-hdd-arm{inset:auto;left:36.7361%;top:2.2%;width:15.5556%;height:auto}",
    "  .rf-crimes .rf-cr-grdisc{display:block;width:44px;height:44px}",
    "  .rf-crimes .rf-cr-grdisc{width:62px;height:62px}",
    "  .rf-crimes .rf-cr-genrestock{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:6px 4px}",
    "  .rf-crimes .rf-cr-grdisc img{display:block;width:100%;height:100%}",
    "  .rf-crimes .rf-cr-headingbar{position:relative;left:auto;top:auto;width:100%;height:34px;margin:0}",
    "  .rf-cr-rechead{display:flex;align-items:center;justify-content:space-between;width:100%!important;height:36px;padding:0;margin:0}",
    "  .rf-crimes .rf-cr-headingbar{position:relative!important;left:auto!important;top:auto!important;width:100%!important;height:34px;margin:0!important}",
    "  .rf-crimes .rf-hubstar{position:absolute;left:3px;top:11px;width:20px;height:20px;display:block}",
    "  .rf-crimes .rf-hubstar-shadow,.rf-hubstar-graphic{position:absolute;left:0;top:0;width:20px;height:20px;display:block}",
    "  .rf-crimes .rf-hubstatuses{position:absolute;right:10px;top:50%;transform:translateY(-50%);display:flex;align-items:center;justify-content:flex-end;gap:2px;width:auto;height:24px;z-index:4;pointer-events:none}",
    "  .rf-crimes .rf-hubstar{position:absolute;left:3px;top:24px;width:20px;height:20px;display:block;z-index:6;pointer-events:none}",
    "  .rf-crimes .rf-hubstatuses{left:auto!important;right:10px!important;top:50%!important;transform:translateY(-50%)!important;width:auto!important;justify-content:flex-end!important;display:flex!important}",
    "  .rf-crimes .rf-hubname{text-align:left!important;justify-content:flex-start!important}",
    "  .rf-crimes .rf-hubstatus{background:transparent!important;border:0!important;box-shadow:none!important}",
    "  .rf-crimes .rf-hubstar-shadow{background:#000!important;opacity:.35!important;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)!important}",
    "  .rf-crimes .rf-hubstar-graphic{background:#b08a3a!important;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)!important}",
    "  .rf-crimes .rf-genrestock,.rf-crimes .rf-cr-genrestock{grid-template-columns:repeat(4,minmax(0,1fr))!important}",
    "  .rf-crimes .rf-cr-recordtitle{font-family:var(--form)!important;font-weight:700!important;letter-spacing:.04em!important;color:#1a1714!important}",
    "  .rf-crimes .rf-cr-backlink{color:#1a1714!important;text-decoration:none!important;font-family:var(--form)!important}",
    "  .rf-crimes .rf-hubstar{left:2px!important;top:30px!important;width:14px!important;height:14px!important}",
    "  .rf-crimes .rf-hubname{width:auto!important;max-width:none!important;flex:1 1 auto!important;min-width:0!important;text-align:left!important;overflow:visible!important}",
    "  .rf-crimes .rf-cr-bootcopy{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:2px 4px!important;width:100%!important;overflow:visible!important}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-sec{position:static!important;width:auto!important;min-width:var(--wm)!important;flex:0 1 auto!important;overflow:visible!important}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-genre{flex:0 0 auto!important;min-width:0!important}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-genrepick{overflow:visible!important;justify-content:flex-start!important}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-genrename{flex:0 0 auto!important;width:auto!important;white-space:nowrap!important}",
    "  .rf-crimes .rf-hubstar{z-index:6!important;top:auto!important;bottom:0!important;left:2px!important}",
    "  .rf-crimes .rf-hubstar-shadow,.rf-crimes .rf-hubstar-graphic{width:100%!important;height:100%!important;left:0!important;top:0!important}",
    "  .rf-crimes .crime.is-locked{background:#2b2622!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:8px!important;padding:0 10px!important;color:#d8ccb2!important}",
    "  .rf-crimes .crime.is-locked .rf-locktop img{width:16px!important;height:16px!important}",
    "  .rf-crimes .rf-cr-lockcard{position:static!important;transform:none!important;width:auto!important;height:auto!important;left:auto!important;top:auto!important;margin:8px 10px!important}",
    "  .rf-crimes .rf-cr-rows{height:auto!important}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-genre{min-width:52px!important}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-title b{white-space:nowrap!important}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-grsm{width:22px!important;height:22px!important;flex:0 0 auto!important;overflow:hidden!important}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-grsm img{width:22px!important;height:22px!important;object-fit:cover!important}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-items{min-width:0!important;flex:0 1 auto!important}",
    "  .rf-crimes.rf-frame{min-height:calc(100vh - 128px)!important;background:#f4efe2!important}",
    "  .rf-crimes .rf-cr-bootcopy .rf-cr-sep{position:static!important;flex:0 0 auto!important}",
    "  .rf-crimes .rf-cr-notomtrack{display:block;width:140px;height:8px;margin-top:1px;border:1px solid #1a17144d;border-radius:4px;background:#f7f2e6;overflow:hidden}",
    "  .rf-crimes .rf-cr-notomtrack i{display:block;height:100%;background:#8a6a22}",
    "  .rf-crimes .rf-cr-ammeter{display:block;width:38px;height:20px;flex:0 0 38px;border:1px solid #1a17144d;background:#e6dcc7;overflow:hidden}",
    "  .rf-crimes .rf-cr-ammeter i{display:block;height:100%;background:#8a6a22}",
    "  .rf-crimes .rf-cr-amfire{position:relative;display:block;width:52px;height:20px;flex:0 0 52px;overflow:hidden;background:linear-gradient(180deg,#de9400,#a3201c);opacity:.75}",
    "  .rf-crimes .rf-cr-amfire .off{inset:0;background:#d8ccb2}",
    "  .rf-crimes .rf-cr-amfire .out{inset:0;background:linear-gradient(180deg,#e9dfca,#c9bda5);clip-path:polygon(0 100%,0 60%,25% 35%,50% 55%,75% 20%,100% 45%,100% 100%)}",
    "  .rf-crimes .rf-cr-amfire .on{inset:0;background:linear-gradient(180deg,#de9400,#a3201c);opacity:.35}",
    "  .rf-crimes .rf-crime-record .rf-finger-box{position:relative!important;display:block!important;width:77px;height:100px;margin:0!important;padding:0!important;border:0!important;background:transparent!important;overflow:hidden!important}",
    "  .rf-crimes .rf-crime-record .rf-finger-print{position:absolute!important;left:6.5px!important;top:0!important;display:block!important;width:64px!important;height:100px!important;background-image:url('/assets/crimes/criminal-record/fingerprints.png')!important;background-repeat:no-repeat!important;background-size:320px 200px!important;background-position:0 0!important;background-image:image-set(url('/assets/crimes/criminal-record/fingerprints.png') 1x,url('/assets/crimes/criminal-record/fingerprints.webp') 1x,url('/assets/crimes/criminal-record/fingerprints@2x.png') 2x,url('/assets/crimes/criminal-record/fingerprints@2x.webp') 2x)!important;z-index:1!important}",
    "  .rf-crimes .rf-crime-record .rf-row-left .rf-finger-print{background-position-y:-100px!important}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell:nth-child(2) .rf-finger-print{background-position-x:-64px!important}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell:nth-child(3) .rf-finger-print{background-position-x:-128px!important}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell:nth-child(4) .rf-finger-print{background-position-x:-192px!important}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell:nth-child(5) .rf-finger-print{background-position-x:-256px!important}",
    "}",
    ".rf-crimes .rf-cr-pin{display:none}",
    ".rf-crimes .rf-cr-prevtitle{display:flex;align-items:center;justify-content:space-between;height:28px;padding:0 10px;border-bottom:1px solid #1a171426;background:rgba(26,23,20,.07)}",
    ".rf-crimes .rf-cr-prevname{display:block;min-width:0;font-family:var(--form);font-size:12px;font-weight:800;line-height:16px;letter-spacing:.06em;color:var(--ink);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".rf-crimes .rf-cr-prevcounters{display:flex;gap:6px;flex:0 0 auto}",
    ".rf-crimes .rf-cr-prevcounters i{display:block;width:24px;height:10px;border-radius:2px;background:#1a171438}",
    ".rf-crimes .rf-cr-prevbanner{position:relative;display:block;width:100%;height:150px;background:#2b2622;opacity:.75}",
    ".rf-crimes .rf-cr-prevart{position:absolute;inset:0;display:block;background:linear-gradient(110deg,#4a4036 0%,#2b2622 48%,#3b332b 100%)}",
    ".rf-crimes .rf-cr-prevarrow{position:absolute;top:50%;width:32px;height:42px;margin-top:-21px;background:rgba(247,242,230,.22)}",
    ".rf-crimes .rf-cr-prevarrow.l{left:0}",
    ".rf-crimes .rf-cr-prevarrow.r{right:0}",
    ".rf-crimes .rf-cr-prevlevel{position:relative;display:block;width:100%;height:14px;background:linear-gradient(180deg,#e9dfca,#c9bda5);border-top:1px solid #1a171426}",
    ".rf-crimes .rf-cr-prevlevel i{position:absolute;left:20px;top:4px;right:20px;height:4px;border-radius:2px;background:#1a17142e}",
    ".rf-crimes .rf-cr-prevrows{display:block;width:100%}",
    ".rf-crimes .rf-cr-prevrow{display:flex;align-items:center;gap:10px;width:100%;height:51px;padding:0 10px;border-bottom:1px solid #1a171426}",
    ".rf-crimes .rf-cr-prevphoto{display:block;flex:0 0 50px;width:50px;height:38px;background:#1a17142e}",
    ".rf-crimes .rf-cr-prevtype{display:flex;align-items:center;justify-content:center;flex:0 0 28px;width:28px;height:28px;color:#1a171466}",
    ".rf-crimes .rf-cr-prevtype svg{display:block;width:18px;height:18px}",
    ".rf-crimes .rf-cr-prevbars{display:flex;flex-direction:column;gap:6px;flex:1 1 auto;min-width:0}",
    ".rf-crimes .rf-cr-prevbars i{display:block;height:9px;background:#1a17142e}",
    ".rf-crimes .rf-cr-prevbars i:last-child{width:62%}",
    ".rf-crimes .rf-cr-prevcell{display:block;flex:0 0 60px;width:60px;height:26px;background:#1a171426}",
    ".rf-crimes .rf-cr-prevbtn{display:block;flex:0 0 60px;width:60px;height:31px;border:1px solid #1a17142e;background:#1a17141f}",
    "@media(min-width:900px){",
    "  .rf-crimes .rf-cr-listhead{align-items:center}",
    "  .rf-crimes .rf-cr-listlinks{height:36px;align-items:center}",
    "  .rf-crimes .rf-cr-listlink{align-items:center}",
    "  .rf-crimes .rf-cr-citylink{width:44px;height:18px;justify-content:flex-start;gap:4px}",
    "  .rf-crimes .rf-cr-pin{display:block;flex:0 0 12px;width:12px;height:12px}",
    "  .rf-crimes .rf-cr-genre{padding:0}",
    "  .rf-crimes .rf-cr-genrepick{gap:0;justify-content:flex-start}",
    "  .rf-crimes .rf-cr-genrename{width:auto;flex:1 1 auto;min-width:0;height:13px;line-height:13px;font-size:13px;overflow:visible;text-overflow:clip}",
    "  .rf-crimes .rf-crime-row, .rf-crimes .rf-crime-row *{font-size:13px!important}",
    "}",
    "@media(min-width:981px){",
    "  .rf-crimes .rf-frame-body{padding-left:4px!important}",
    "}",
    ".rf-crimes .rf-cr-preview{background:rgba(26,23,20,.035);pointer-events:none;user-select:none;display:none!important;width:0!important;height:0!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;opacity:1!important;filter:none!important}",
    ".rf-crimes .rf-crime-col{width:100%!important;max-width:784px!important;margin:0!important;box-sizing:border-box}",
    ".rf-crimes .rf-frame-body{padding:0 0 0 54px;padding-left:3.5px!important}",
    ".rf-crimes .rf-cr-screen>.rf-cr-rule{margin-bottom:10.41px}",
    ".rf-crimes .rf-cr-screen>.rf-cr-banner{margin-top:0}",
    ".rf-crimes .rf-cr-titlebar{background:linear-gradient(180deg,#efe6d4,#d9cdb5);border-bottom:1px solid #1a17142e;overflow:hidden;height:34px;padding:0 10px;width:100%;display:flex;align-items:center;justify-content:space-between;box-sizing:border-box}",
    ".rf-crimes .rf-cr-titlebar .rf-cr-counter{justify-content:center;gap:2px;font-size:11px;line-height:14px}",
    ".rf-crimes .rf-cr-genrename{display:block;height:13px;line-height:13px;font-family:var(--form);font-weight:700;color:var(--ink);white-space:nowrap;font-size:13px!important;width:auto!important;min-width:0;flex:1 1 auto;overflow:visible!important;text-overflow:clip!important}",
    "@media(min-width:900px){",
    "  .rf-crimes:has(.rf-crime-hub),.rf-crimes:has(.rf-crime-record){width:784px!important;max-width:784px!important;margin:0 0 0 4.5px!important;padding:8.41px 0 0!important;border:0!important;box-shadow:none!important;background:transparent!important}",
    "  .rf-crimes:has(.rf-crime-hub) .rf-frame-body,.rf-crimes:has(.rf-crime-record) .rf-frame-body{padding:0!important;width:784px!important;max-width:784px!important;background:transparent!important}",
    "  .rf-crimes:has(.rf-crime-hub) .rf-crime-col,.rf-crimes:has(.rf-crime-record) .rf-crime-col{width:784px!important;max-width:784px!important;margin:0!important;background:transparent!important}",
    "  .rf-crimes .rf-cr-hubhead{display:flex;align-items:center;justify-content:space-between;width:784px;height:36px;padding:0;margin:0}",
    "  .rf-crimes .rf-cr-hubhead .rf-cr-listtitle{font-size:22px;font-weight:700;line-height:22px;color:#333;margin:0}",
    "  .rf-crimes .rf-cr-hubhead .rf-cr-listlinks{display:flex;align-items:center;gap:20px;height:36px}",
    "  .rf-crimes .rf-cr-hubhead .rf-cr-listlink{display:inline-flex;align-items:center;gap:10px;font-size:12px;font-weight:700;line-height:17px;color:#666;white-space:nowrap;text-decoration:none}",
    "  .rf-crimes .rf-cr-reclist{display:block;width:16px;height:16px;flex:0 0 16px}",
    "  .rf-crimes .rf-cr-hubhead .rf-cr-recordlink{width:118.7px!important;flex:0 0 118.7px!important;overflow:visible}",
    "  .rf-crimes .rf-cr-hubhead .rf-cr-citylink{width:43.67px!important;flex:0 0 43.67px!important;height:18px;gap:8.21px;justify-content:flex-start;overflow:visible}",
    "  .rf-crimes .rf-cr-hubhead .rf-cr-pin{display:block;width:11px;height:18px;flex:0 0 11px}",
    "  .rf-crimes .rf-cr-hubhr,.rf-crimes .rf-cr-rechr{display:block;width:784px;height:2px;margin:0 0 10px;border:0;border-top:1px solid #999;border-bottom:1px solid #ebebeb;background:transparent;box-sizing:border-box}",
    "  .rf-crimes .rf-crime-hub{width:784px;max-width:784px;margin:0;background:transparent!important}",
    "  .rf-crimes .rf-crime-hub .grid{grid-template-columns:repeat(4,188.5px)!important;gap:10px!important;justify-content:start!important;width:784px!important;padding:0!important}",
    "  .rf-crimes .rf-crime-hub .crime{width:188px;height:134px;box-shadow:none!important;border:0;border-radius:0;background:transparent;overflow:visible;padding:0;display:block;position:relative;text-decoration:none;color:inherit}",
    "  .rf-crimes .rf-hubcard .rf-hubimg{position:absolute;left:0;top:0;width:188px;height:96px;border-radius:5px 5px 0 0;overflow:hidden;background:#2b2622;display:block;z-index:1}",
    "  .rf-crimes .rf-hubcard .rf-hubimg img{display:block;width:188px;height:96px;object-fit:cover;filter:sepia(.5) saturate(.6) contrast(1.06) brightness(1.04);opacity:.92}",
    "  .rf-crimes .rf-hubcard .rf-hubimg:before,.rf-crimes .rf-hubcard .rf-hubimg:after{display:none!important;content:none!important;background:none!important}",
    "  .rf-crimes .rf-hubgrad{position:absolute;left:0;top:0;width:188px;height:96px;display:block;background:linear-gradient(rgba(0,0,0,.3),rgba(0,0,0,0) 40px);z-index:2;pointer-events:none}",
    "  .rf-crimes .rf-hublines{position:absolute;left:0;top:0;width:188px;height:96px;display:block;background-image:url('/assets/crimes/hub-lines.svg');background-repeat:repeat;background-size:188px 96px;opacity:.35;z-index:3;pointer-events:none}",
    "  .rf-crimes .rf-hubtitlebar{position:absolute;left:0;top:84px;width:188px;height:50px;display:block;background:linear-gradient(#eee,#ddd);border-top:0;z-index:4;overflow:hidden}",
    "  .rf-crimes .rf-hubtitle-shape{position:absolute;left:0;top:0;width:188px;height:50px;display:block;background:linear-gradient(rgb(238,238,238),rgb(221,221,221));z-index:0}",
    "  .rf-crimes .rf-hubtitlebar:after{content:'';position:absolute;left:0;top:0;width:188px;height:50px;display:block;background:linear-gradient(rgba(255,255,255,.65),rgba(255,255,255,0) 55%);z-index:1;pointer-events:none}",
    "  .rf-crimes .rf-hubname{position:absolute;left:0;top:0;width:188px;height:41px;line-height:41px;padding:0 4px;text-align:center;font-family:var(--form);font-size:16px;font-weight:400;text-transform:none;letter-spacing:0;color:rgb(102,102,102);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:2;display:block}",
    "  .rf-crimes .rf-hubstatus:has(.rf-hubcount) .rf-hubglyph{top:1px;height:18px}",
    "  .rf-crimes .rf-hubcount{position:absolute;left:0;top:13px;width:24px;height:8px;line-height:8px;display:block;text-align:center;font-family:var(--form);font-size:8px;font-weight:400;color:rgb(102,102,102);z-index:3;background:transparent}",
    "  .rf-crimes .rf-hubstar{position:absolute;left:3px;top:88px;width:20px;height:20px;display:block;z-index:6;pointer-events:none}",
    "  .rf-crimes .rf-hubstar-shadow,.rf-crimes .rf-hubstar-graphic{position:absolute;left:0;top:0;width:20px;height:20px;display:block}",
    "  .rf-crimes .rf-hubstar-shadow{background:#000;opacity:.35;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);transform:translateY(1px)}",
    "  .rf-crimes .rf-hubstar-graphic{background:#b08a3a;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}",
    "  .rf-crimes .rf-hublevelnum{position:absolute;left:0;top:85px;width:25px;height:25px;display:flex;align-items:center;justify-content:center;z-index:7;pointer-events:none;font-size:0;line-height:0;background:transparent}",
    "  .rf-crimes .rf-hublevelnum:before{content:attr(data-n);display:flex;align-items:center;justify-content:center;width:25px;height:25px;font-family:var(--form);font-size:15px;font-weight:700;line-height:25px;color:#1a1714;text-shadow:0 1px 0 rgba(255,255,255,.35)}",
    "  .rf-crimes .rf-hubexpbar{position:absolute;left:16px;top:96px;width:172px;height:4px;display:block;background-color:rgb(255,255,255)!important;z-index:5;box-sizing:border-box}",
    "  .rf-crimes .rf-hubtrack{position:absolute;left:1px;top:1px;width:170px;height:2px;display:block;background:linear-gradient(#bbb,#ddd);overflow:hidden}",
    "  .rf-crimes .rf-hubtrack i{display:block;height:2px;max-width:170px;background:linear-gradient(90deg,rgb(163,217,0),rgb(51,102,0))}",
    "  .rf-crimes .rf-hubdiv{position:absolute;top:0;width:1px;height:4px;display:block;background-color:rgb(255,255,255)!important;z-index:2}",
    "  .rf-crimes .crime.is-locked{display:block;position:relative;width:188px;height:134px;background:transparent!important;background-image:none!important;box-shadow:none!important;border-radius:0;overflow:hidden;color:inherit}",
    "  .rf-crimes .crime.is-locked .rf-locktop{position:absolute;left:0;top:0;width:188px;height:98px;display:flex;align-items:center;justify-content:center;border-radius:5px 5px 0 0;background:transparent}",
    "  .rf-crimes .crime.is-locked .rf-locktop img{display:block;width:22.68px;height:22.68px}",
    "  .rf-crimes .crime.is-locked .rf-lockbottom{position:absolute;left:0;top:98px;width:188px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:0 0 5px 5px;background:linear-gradient(rgb(238,238,238),rgb(221,221,221));font-family:var(--form);font-size:16px;font-weight:400;line-height:36px;color:rgb(187,187,187);text-transform:none}",
    "  .rf-crimes .rf-cr-rechead{display:flex;align-items:center;justify-content:space-between;width:784px;height:36px;padding:0;margin:0}",
    "  .rf-crimes .rf-cr-recordtitle{font-family:var(--form);font-size:22px;font-weight:700;line-height:22px;color:#333;margin:0;padding:0;letter-spacing:0;text-transform:none}",
    "  .rf-crimes .rf-cr-backlink{display:inline-flex;align-items:center;gap:5px;font-family:var(--form);font-size:12px;font-weight:700;line-height:24px;color:#666;text-decoration:none;white-space:nowrap;height:24px;position:relative;top:2px}",
    "  .rf-crimes .rf-cr-backlink>span{display:block;width:87.38px;flex:0 0 87.38px;overflow:visible}",
    "  .rf-crimes .rf-cr-backarrow{display:block;width:15px;height:16px;flex:0 0 15px}",
    "  .rf-crimes .rf-cr-headingbar{position:relative;display:block;width:784px;height:34px;margin:0;background:linear-gradient(rgb(255,255,255),rgb(221,221,221));box-sizing:border-box}",
    "  .rf-crimes .rf-cr-sheetname{position:absolute;left:10px;top:10px;width:126px;height:14px;line-height:14px;margin:0;padding:0;font-family:var(--form);font-size:14px;font-weight:700;color:rgb(102,102,102);text-transform:uppercase;letter-spacing:0;overflow:visible}",
    "  .rf-crimes .rf-cr-headingtotal{position:absolute;right:10px;top:10px;height:14px;line-height:14px;font-family:var(--form);font-size:14px;font-weight:600;color:rgb(102,102,102);text-align:right;white-space:nowrap}",
    "  .rf-crimes .rf-crime-record{position:relative;display:block;width:784px;max-width:784px;height:553px;margin:0;padding:0;background:#f7f2e6;box-shadow:none;border:0;overflow:hidden;box-sizing:border-box}",
    "  .rf-crimes .rf-crime-record .rf-record-table{position:absolute;left:10px;top:8px;width:764px;height:86px;display:grid;grid-template-columns:372px 372px;grid-template-rows:repeat(4,14px);grid-auto-flow:column;column-gap:20px;row-gap:10px;margin:0;padding:0;border:0;background:transparent}",
    "  .rf-crimes .rf-crime-record .rf-record-row{display:block;position:relative;width:372px;height:14px;line-height:14px;margin:0;padding:0;border:0;font-family:var(--form);font-size:14px;font-weight:500;color:rgb(68,68,68);background:transparent}",
    "  .rf-crimes .rf-crime-record .rf-record-cat{display:inline;font-family:var(--form);font-size:14px;font-weight:500;line-height:14px;color:rgb(68,68,68)}",
    "  .rf-crimes .rf-crime-record .rf-record-count{position:absolute;right:0;top:0;display:inline;font-family:var(--form);font-size:14px;font-weight:500;line-height:14px;color:rgb(68,68,68);text-align:right}",
    "  .rf-crimes .rf-crime-record .rf-record-lines{position:absolute;left:10px;top:117px;width:764px;height:12px;display:flex;flex-direction:row!important;align-items:center;justify-content:space-between;gap:10px;margin:0;padding:0;font-family:var(--form);font-size:12px;font-weight:500;line-height:12px;color:rgb(102,102,102);white-space:nowrap}",
    "  .rf-crimes .rf-crime-record .rf-record-line{display:inline-block!important;font-family:var(--form);font-size:12px;font-weight:500;line-height:12px;color:rgb(102,102,102);white-space:nowrap;margin:0;padding:0}",
    "  .rf-crimes .rf-crime-record .rf-record-warrant{width:136.81px;flex:0 0 136.81px;text-align:right;overflow:visible}",
    "  .rf-crimes .rf-crime-record .rf-hand-heading{position:absolute;left:0;display:block;width:784px;height:32px;margin:0;padding:0;font-family:var(--form);font-size:12px;font-weight:700;line-height:32px;color:rgb(68,68,68);text-transform:none;white-space:nowrap}",
    "  .rf-crimes .rf-crime-record .rf-hand-right{top:140px}",
    "  .rf-crimes .rf-crime-record .rf-hand-left{top:347px}",
    "  .rf-crimes .rf-crime-record .rf-finger-titles{position:absolute;left:0;display:grid;grid-template-columns:repeat(5,156.8px);width:784px;height:14px;margin:0;padding:0}",
    "  .rf-crimes .rf-crime-record .rf-titles-right{top:173px}",
    "  .rf-crimes .rf-crime-record .rf-titles-left{top:380px}",
    "  .rf-crimes .rf-crime-record .rf-finger-title{display:block;width:156.8px;height:14px;line-height:14px;margin:0;padding:0;font-family:var(--form);font-size:12px;font-weight:500;color:rgb(102,102,102);white-space:nowrap}",
    "  .rf-crimes .rf-crime-record .rf-finger-row{position:absolute;left:0;display:grid;grid-template-columns:repeat(5,157px);gap:0!important;width:785px;height:150px;margin:0;padding:0}",
    "  .rf-crimes .rf-crime-record .rf-row-right{top:196px}",
    "  .rf-crimes .rf-crime-record .rf-row-left{top:403px}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell{position:relative;display:block;width:157px;height:150px;margin:0;padding:0}",
    "  .rf-crimes .rf-crime-record .rf-finger-box{position:relative;display:block;width:157px;height:150px;margin:0;padding:0;border:0;background:transparent;overflow:hidden}",
    "  .rf-crimes .rf-crime-record .rf-finger-print{position:absolute;left:0;top:0;display:block;width:156px;height:176px;background-image:url('/assets/crimes/criminal-record/fingerprints.png');background-repeat:no-repeat;background-size:780px 352px;background-position:0 0;background-image:image-set(url('/assets/crimes/criminal-record/fingerprints.png') 1x,url('/assets/crimes/criminal-record/fingerprints.webp') 1x,url('/assets/crimes/criminal-record/fingerprints@2x.png') 2x,url('/assets/crimes/criminal-record/fingerprints@2x.webp') 2x);z-index:1}",
    "  .rf-crimes .rf-crime-record .rf-row-left .rf-finger-print{background-position-y:-176px}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell:nth-child(2) .rf-finger-print{background-position-x:-156px}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell:nth-child(3) .rf-finger-print{background-position-x:-312px}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell:nth-child(4) .rf-finger-print{background-position-x:-468px}",
    "  .rf-crimes .rf-crime-record .rf-finger-cell:nth-child(5) .rf-finger-print{background-position-x:-624px}",
    "  .rf-crimes .rf-crime-record .rf-finger-id{position:absolute;left:156px;top:-32px;display:flex;align-items:center;justify-content:center;width:150px;height:32px;font-family:var(--form);font-size:24px;font-weight:500;line-height:32px;color:rgb(0,0,0);white-space:nowrap;transform:matrix(0,1,-1,0,0,32);transform-origin:0 0;z-index:2}",
    "}",
    ".rf-crimes .rf-cr-arrow{position:absolute;top:50%;display:flex;align-items:center;justify-content:center;padding:0;border:0;background:rgba(26,23,20,.45);color:#f7f2e6;cursor:pointer;z-index:5;width:50px!important;height:63px!important;margin-top:-31.5px!important}",
    ".rf-crimes .rf-crime-row{display:flex;align-items:center;justify-content:space-between;position:relative;width:100%;height:51px;border-bottom:1px solid var(--line-soft);padding:0;background:rgb(242,242,242)!important}",
    ".rf-crimes .rf-cr-bar{position:absolute;left:20px;top:2px;width:744px;max-width:calc(100% - 40px);height:10px;border-radius:5px;overflow:hidden;z-index:2;background:#fff!important;border:1px solid rgb(204,204,204)!important}",
    ".rf-crimes .rf-cr-levelplate{position:absolute;left:0;right:0;top:-11px;height:40px;background:linear-gradient(180deg,#e9dfca,#c9bda5);pointer-events:none;z-index:0;border:0!important;border-radius:0!important}",
    ".rf-crimes .rf-cr-titlename{display:block;min-width:0;font-family:var(--form);white-space:nowrap;color:#1a1714;height:15px!important;line-height:15px!important;position:relative!important;top:2px!important;transform:scaleX(.9389);transform-origin:left center;overflow:visible!important;text-overflow:clip!important;letter-spacing:0!important;font-size:15px!important;font-weight:400!important;text-transform:none!important}",
    ".rf-crimes .rf-cr-titlebar .rf-cr-counters{right:auto;background:rgba(26,23,20,.62);box-sizing:border-box;gap:0!important;justify-content:space-between!important;align-items:center;width:105.78px!important;min-width:105.78px!important;max-width:105.78px!important;flex:0 0 105.78px!important;height:14px!important;padding:0 5px!important;position:relative!important;top:1px!important}",
    ".rf-crime-banner.rf-hdd{position:relative;overflow:hidden;background:#241f1c;isolation:isolate}",
    ".rf-crime-banner.rf-hdd .rf-hdd-stage{position:absolute;left:50%;top:0;transform:translateX(-50%);aspect-ratio:1440/500;min-width:100%;min-height:100%;width:auto;height:auto}",
    ".rf-crime-banner.rf-hdd .rf-hdd-stage > img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;user-select:none}",
    ".rf-crime-banner.rf-hdd .rf-hdd-base{z-index:0}",
    ".rf-crime-banner.rf-hdd .rf-hdd-platter{z-index:1;transform-origin:27.6389% -2.4%}",
    ".rf-crime-banner.rf-hdd .rf-hdd-stage > img.rf-hdd-arm{z-index:1;inset:auto;left:36.7361%;top:2.2%;width:15.5556%;height:auto;object-fit:fill;transform-origin:50.8929% 92.8425%;transform:rotate(9deg)}",
    ".rf-crime-banner.rf-hdd .rf-hdd-glint{z-index:1;opacity:0;mix-blend-mode:screen;filter:brightness(2.1) contrast(1.15);transform-origin:27.6389% -2.4%;-webkit-mask-image:conic-gradient(from -16deg at 27.6389% -2.4%,transparent 0deg,rgba(0,0,0,.85) 11deg,rgba(0,0,0,.85) 19deg,transparent 34deg,transparent 360deg);mask-image:conic-gradient(from -16deg at 27.6389% -2.4%,transparent 0deg,rgba(0,0,0,.85) 11deg,rgba(0,0,0,.85) 19deg,transparent 34deg,transparent 360deg)}",
    ".rf-crime-banner.rf-hdd .rf-hdd-platter, .rf-crime-banner.rf-hdd .rf-hdd-arm, .rf-crime-banner.rf-hdd .rf-hdd-glint{animation:none}",
    ".rf-crime-banner.rf-hdd .rf-hdd-platter.spinStart{animation:rf-hdd-spinStart 2s cubic-bezier(.85,0,1,1) forwards}",
    ".rf-crime-banner.rf-hdd .rf-hdd-platter.spinning{animation:rf-hdd-spin .64s linear infinite}",
    ".rf-crime-banner.rf-hdd .rf-hdd-platter.spinStop{animation:rf-hdd-spinStop 4s cubic-bezier(0,0,.15,1) forwards}",
    ".rf-crime-banner.rf-hdd .rf-hdd-arm.movingIntoPosition{animation:rf-hdd-arm-into 1s cubic-bezier(.2,.7,.3,1) forwards}",
    ".rf-crime-banner.rf-hdd .rf-hdd-arm.writing{animation:rf-hdd-arm-writing 3s linear infinite}",
    ".rf-crime-banner.rf-hdd .rf-hdd-arm.returningToIdle{animation:rf-hdd-arm-return 1s cubic-bezier(.4,0,.7,1) forwards}",
    ".rf-crime-banner.rf-hdd .rf-hdd-glint.reflection{opacity:.85;animation:rf-hdd-reflection .8s linear infinite}",
    "@keyframes rf-hdd-spinStart{from{transform:scaleY(.7909) rotate(0turn) scaleY(1.26438)} to {transform:scaleY(.7909) rotate(-4turn) scaleY(1.26438)}}",
    "@keyframes rf-hdd-spin{from{transform:scaleY(.7909) rotate(0turn) scaleY(1.26438)} to {transform:scaleY(.7909) rotate(-4turn) scaleY(1.26438)}}",
    "@keyframes rf-hdd-spinStop{from{transform:scaleY(.7909) rotate(0turn) scaleY(1.26438)} to {transform:scaleY(.7909) rotate(-4turn) scaleY(1.26438)}}",
    "@keyframes rf-hdd-arm-writing{0% {transform:rotate(9deg)} 7% {transform:rotate(14.6deg)} 12% {transform:rotate(15.9deg)} 17% {transform:rotate(14.9deg)} 24% {transform:rotate(16deg)} 31% {transform:rotate(15.1deg)} 36% {transform:rotate(15.8deg)} 44% {transform:rotate(10.2deg)} 49% {transform:rotate(9.4deg)} 55% {transform:rotate(9deg)} 61% {transform:rotate(13.8deg)} 67% {transform:rotate(15.6deg)} 73% {transform:rotate(14.7deg)} 80% {transform:rotate(16deg)} 86% {transform:rotate(14.4deg)} 93% {transform:rotate(9.9deg)} 100%{transform:rotate(9deg)}}",
    "@keyframes rf-hdd-arm-into{from{transform:rotate(9.9deg)} to {transform:rotate(9deg)}}",
    "@keyframes rf-hdd-arm-return{from{transform:rotate(9.9deg)} to {transform:rotate(9deg)}}",
    "@keyframes rf-hdd-reflection{from{transform:scaleY(.7909) rotate(0turn) scaleY(1.26438)} to {transform:scaleY(.7909) rotate(1turn) scaleY(1.26438)}}",
    "@media (prefers-reduced-motion: reduce){",
    "  .rf-crime-banner.rf-hdd .rf-hdd-platter, .rf-crime-banner.rf-hdd .rf-hdd-arm, .rf-crime-banner.rf-hdd .rf-hdd-glint{animation:none!important}",
    "  .rf-crime-banner.rf-hdd .rf-hdd-platter{transform:none}",
    "  .rf-crime-banner.rf-hdd .rf-hdd-arm{transform:rotate(9deg)}",
    "  .rf-crime-banner.rf-hdd .rf-hdd-glint{opacity:0}",
    "}",
    ".rf-crimes .rf-hubstatuses{position:absolute;left:0;top:10px;display:flex;align-items:center;justify-content:center;width:188px;height:24px;z-index:4;pointer-events:none}",
    ".rf-crimes .rf-hubstatus{position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;flex:0 0 24px;margin-right:-2px;border-radius:12px;padding:1px;overflow:hidden;background:#fff;border:0;box-shadow:none;color:#666}",
    ".rf-crimes .rf-hubstatus:last-child{margin-right:0}",
    ".rf-crimes .rf-hubstatus.rf-hubstate-red{box-shadow:rgba(250,82,82,.5) 0 0 5px}",
    ".rf-crimes .rf-hubstatus.rf-hubstate-green{box-shadow:rgba(148,216,45,.5) 0 0 2px}",
    ".rf-crimes .rf-hubstatus.rf-hubstate-gray{box-shadow:rgba(0,0,0,.25) 0 0 2px}",
    ".rf-crimes .rf-hubring{position:absolute;left:1px;top:1px;display:block;width:22px;height:22px;z-index:1}",
    ".rf-crimes .rf-hubring circle{fill:none}",
    ".rf-crimes .rf-hubring-trail{stroke:transparent}",
    ".rf-crimes .rf-hubring-path{stroke:#7a7062;transform:rotate(-90deg);transform-origin:11px 11px;stroke-linecap:butt}",
    ".rf-crimes .rf-hubstatus.rf-hubstate-green .rf-hubring-path{stroke:#4c7f14}",
    ".rf-crimes .rf-hubstatus.rf-hubstate-red .rf-hubring-path{stroke:#b5342a}",
    ".rf-crimes .rf-hubstatus.rf-hubstate-gray .rf-hubring-path{stroke:#8a847c}",
    ".rf-crimes .rf-hubstatus.rf-hubstate-plain .rf-hubring-path{stroke:transparent}",
    ".rf-crimes .rf-hubglyph{position:absolute;left:2px;top:2px;display:flex;align-items:center;justify-content:center;width:20px;height:20px;color:#3b3630;z-index:2}",
    ".rf-crimes .rf-hubglyph svg{display:block;width:24px;height:24px;transform:scale(.6);transform-origin:50% 50%}",
    ".rf-crimes .rf-hubico{display:block;width:24px;height:24px;transform:scale(.6);transform-origin:50% 50%;background-color:#1a1714;-webkit-mask-image:var(--sheet);mask-image:var(--sheet);-webkit-mask-position:var(--fx) 0;mask-position:var(--fx) 0;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}",
    ".rf-crimes .rf-hubico.rf-hubtint-green{background-color:#4c7f14}",
    ".rf-crimes .rf-hubico.rf-hubtint-red{background-color:#b5342a}",
    ".rf-crimes .rf-hubico.rf-hubtint-amber{background-color:#b07a10}",
    ".rf-crimes .rf-hubico.rf-hubtint-gray{background-color:#6f6a63}",
    ".rf-crimes .rf-hubico.rf-hubtint-plain{background-color:#1a1714}",
    ".rf-crimes .rf-hubletter{position:absolute;left:5px;top:5px;width:14px;height:14px;font-family:var(--form);font-size:12px;font-weight:700;line-height:12px;text-align:center;background:#fff;border:1px solid #ccc;color:#9b9b9b;border-radius:2px;box-sizing:border-box}",
    ".rf-crimes .rf-cr-genrestock{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px;padding:8px;border-top:1px solid var(--line-soft);background:rgba(26,23,20,.035)}",
    ".rf-crimes .rf-cr-gr{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px;flex:1 1 0;min-width:0;padding:8px 2px 6px;border:0}",
    ".rf-crimes .rf-cr-grname{font-family:var(--form);font-size:11px;font-weight:700;line-height:12px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}",
    ".rf-crimes .rf-cr-gr.is-on .rf-cr-grname{color:#4b8a2b}",
    ".rf-crimes .rf-cr-grdisc{display:block;width:44px;height:44px}",
    ".rf-crimes .rf-gdisc{background-image:url(/assets/crimes/art/bootlegging-genres.png);background-repeat:no-repeat;background-size:900% 100%;background-position:calc(var(--g,1) * 12.5%) 50%;border-radius:50%}",
    ".rf-crimes .rf-cr-grdisc img{display:block;width:100%;height:100%;object-fit:contain}",
    ".rf-crimes .rf-cr-grq{font-family:var(--form);font-size:9px;line-height:10px;color:#8a8578;white-space:nowrap}",
    ".rf-crimes .rf-cr-grbar{display:block;width:40px;height:4px;border-radius:2px;background:#ddd6c6;overflow:hidden}",
    ".rf-crimes .rf-cr-grbar i{display:block;height:100%;background:#4b8a2b}",
    ".rf-crimes .rf-cr-grnum{font-family:var(--form);font-size:13px;font-weight:700;line-height:14px;color:var(--ink)}",
    ".rf-crimes .rf-cr-grsm{display:block;width:37px;height:37px;flex:0 0 37px}",
  ].join("\n");
  function style() {
    if (!doc || doc.getElementById("rift-shell-style")) return;
    var el = doc.createElement("style");
    el.id = "rift-shell-style";
    el.textContent = [
      "#rift-shell-page{position:relative;z-index:1;box-sizing:border-box;min-width:0;max-width:100%;}",
      "#rift-shell-page[data-rf-mode=\"page\"]{padding:14px 14px 96px;}",
      /* The frame lives beside the client's page, so hiding .content never
         hides it. The client's own page is the only thing that goes away. */
      "body.rf-shell-mode .content{display:none !important;}",
      "body.rf-rebuilt-page .content{display:none !important;}",
      /* The side rail stays on the city pages, as it does on Torn. It leaves
         the flex row and the column keeps its width, so the frame starts under
         the header and beside the rail instead of a screen below it. */
      "body.rf-shell-mode .app,body.rf-card-mode .app{min-height:0;height:auto;}",
      "body.rf-shell-mode .sidebar,body.rf-card-mode .sidebar{position:fixed;left:0;top:0;bottom:0;height:100vh;}",
      "@media(min-width:901px){body.rf-shell-mode .main,body.rf-card-mode .main{margin-left:var(--sidebar-w,268px);}}",
      "body.rf-shell-mode #rift-shell-page{display:block;}",
      /* The action card sits in the page's own column, under its content, so it
         never covers a row and never floats in a corner. */
      "#rift-shell-page[data-rf-mode=\"card\"]{padding:0 0 40px;}",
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
      "@media(min-width:901px){body.rf-rail-open #rift-shell-page{padding-right:210px;}}",
      /* Issue #61: on a desk the client's sidebar is the only sidebar, so the
         off-screen Modules rail and its tab are gone. Their screens live in
         that sidebar's groups. */
      "@media(min-width:981px){#rift-shell-tab,#rift-shell-nav{display:none !important;}}",
      "@media(max-width:900px){body.rf-rail-open #rift-shell-page{padding-bottom:52vh;}}",
      "#rift-shell-nav .nav-title{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;",
      "  color:#8d7a52;padding:4px 8px;}",
      "#rift-shell-nav .nav-item{display:flex;align-items:center;gap:9px;padding:7px 9px;",
      "  background:none;border:0;color:#cfc7b8;font:inherit;font-size:13px;text-align:left;cursor:pointer;}",
      /* Issue #72: a gated row carries hidden and must leave the screen. */
      "#rift-shell-nav .nav-item[hidden]{display:none !important;}",
      "#rift-shell-nav .nav-item:hover{background:rgba(138,106,34,.12);color:#f1e9d8;}",
      "#rift-shell-nav .nav-item.active{background:rgba(138,106,34,.22);color:#ffd79a;}",
      /* Issue #56: on a phone the header's hamburger is the one key, so the
         floating Modules tab is gone and the one list slides in from the left
         edge. It takes the whole screen height, because the bottom bar it used
         to stop above is gone too, and its width is the owner's 300 or 86vw. */
      "@media(max-width:980px){#rift-shell-tab{display:none;}",
      "  #rift-shell-nav{top:0;left:0;right:auto;bottom:0;height:auto;width:min(300px,86vw);",
      "  transform:translateX(-103%);max-height:none;background:#0b0d12;z-index:46;",
      "  display:flex;flex-direction:column;border-left:0;border-right:1px solid rgba(138,106,34,.28);",
      "  overflow:hidden;scroll-behavior:auto;",
      "  padding:6px 8px 12px;}",
      "  #rift-shell-nav.is-open{transform:translateX(0);visibility:visible;pointer-events:auto;}",
      "  #rift-shell-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;",
      "  overscroll-behavior:contain;touch-action:pan-y;scroll-behavior:auto;scroll-snap-type:none;}",
      "  #rift-shell-nav .nav-item{min-height:44px;padding:10px 9px;}",
      "  #rift-shell-nav .nav-head{display:flex;align-items:center;justify-content:space-between;width:100%;",
      "    min-height:44px;padding:10px 8px;background:none;border:0;border-bottom:1px solid rgba(138,106,34,.35);",
      "    color:#d9cdb4;font:inherit;font-size:12.5px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;}",
      "  #rift-shell-nav .nav-head .nav-chev{transition:transform .15s ease;color:#8d7a52;}",
      "  #rift-shell-nav .nav-group.is-open .nav-head .nav-chev{transform:rotate(180deg);}",
      "  #rift-shell-nav .nav-list{display:none;flex-direction:column;gap:1px;padding:2px 0 6px;}",
      "  #rift-shell-nav .nav-group.is-open .nav-list{display:flex;}",
      "  #rift-shell-nav .nav-group + .nav-group{margin-top:4px;border-top:0;padding-top:0;}",
      "  #rift-shell-nav .nav-foot{display:flex;flex-direction:column;gap:8px;margin-top:10px;",
      "    padding:10px 2px 2px;border-top:1px solid rgba(138,106,34,.35);}",
      "  #rift-shell-nav .nav-foot-label{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#8d7a52;}",
      "  #rift-shell-nav .nav-theme{display:flex;flex-wrap:wrap;gap:6px;}",
      "  #rift-shell-nav .nav-theme button{flex:1 1 44%;min-height:40px;padding:6px 8px;background:none;",
      "    border:1px solid rgba(138,106,34,.45);color:#cfc7b8;font:inherit;font-size:11.5px;",
      "    letter-spacing:.08em;text-transform:uppercase;cursor:pointer;}",
      "  #rift-shell-nav .nav-theme button.is-on{background:rgba(138,106,34,.28);color:#ffd79a;border-color:#ffd79a;}",
      "  #rift-shell-nav .nav-signout{margin:0;}",
      "  #rift-shell-nav .nav-signout button{width:100%;min-height:44px;padding:10px;background:none;",
      "    border:1px solid rgba(138,106,34,.45);color:#ffd79a;font:inherit;font-size:13px;",
      "    letter-spacing:.1em;text-transform:uppercase;cursor:pointer;}",
      /* The row stays put: it is a sibling of the list, not a part of it. */
      "  #rift-shell-head{display:flex;align-items:center;justify-content:space-between;gap:8px;",
      "    flex:0 0 auto;position:relative;z-index:2;background:#0b0d12;",
      "    padding:2px 2px 8px;margin-bottom:4px;border-bottom:1px solid rgba(138,106,34,.28);}",
      "  #rift-shell-head span{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#8d7a52;}",
      "  #rift-shell-close{display:inline-flex;align-items:center;justify-content:center;min-width:44px;",
      "    min-height:44px;padding:0 10px;background:none;border:1px solid rgba(138,106,34,.45);",
      "    color:#ffd79a;font:inherit;font-size:20px;line-height:1;cursor:pointer;}}",
      /* The client's More drawer is a second phone list, drawn by the bundle:
         the pages under LIFE and the rest. It wears the same room between the
         bars, the same opaque ground and the same own scroll as the rail
         above, from one set of rules, so the two lists never drift apart. */
      "@media(max-width:980px){",
      /* A fixed box is placed from the nearest ancestor that has a transform, a
         filter or a will-change. The phone drawers must be placed from the
         screen, so no ancestor keeps any of them. */
      "  body .app,body #root{transform:none !important;filter:none !important;",
      "    -webkit-backdrop-filter:none !important;backdrop-filter:none !important;",
      "    will-change:auto !important;perspective:none !important;contain:none !important;}",
      /* One list on a phone: the client's own drawer, its bottom bar and its
         scrim are all off. The head of that drawer holds Sign out and the skin
         buttons, and both are carried by the one list now. */
      "  body .app>.sidebar,body .mobile-nav,body .scrim{display:none !important;}",
      "  body.rf-client-rail-open{overflow:hidden;}}",
      ".rf-shell-h{font-family:'Barlow Condensed',sans-serif;font-size:15px;letter-spacing:.08em;",
      "  text-transform:uppercase;margin:16px 0 8px;color:var(--ochre-text,#c8a24a);}",
      ".rf-actions{display:flex;flex-wrap:wrap;gap:8px 10px;max-width:100%;}",
      ".rf-actions>[data-form]{display:flex;flex-wrap:wrap;gap:6px;align-items:center;max-width:100%;min-width:0;}",
      ".rf-actions select,.rf-actions input{max-width:100%;min-width:0;}",
      ".rf-actions [data-form]{display:inline-flex;align-items:center;gap:4px;padding:4px;",
      "  border:1px solid rgba(138,106,34,.28);border-radius:0;background:rgba(138,106,34,.05);}",
      ".rf-actions input,.rf-actions select{height:26px;min-width:84px;max-width:140px;padding:0 6px;",
      "  font-size:12px;background:#12100c;color:#f1e9d8;border:1px solid rgba(138,106,34,.35);border-radius:0;}",
      ".rf-actions .btn{white-space:nowrap;}",
      ".rf-actions.btn-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:var(--btn-gap);}",
      ".rf-actions.btn-row>[data-form]{display:flex;width:100%;}",
      "@media(min-width:900px){.rf-actions.btn-row>[data-form] .btn{flex:0 0 25%;min-width:112px;margin-left:auto;}}",
      /* Issue #89: the answer sits at the top of the card body, in flow, with
         a small bottom margin. It never floats over a control. */
      "#rift-shell-result{position:static;box-sizing:border-box;display:block;width:100%;max-width:100%;",
      "  margin:0 0 10px;padding:10px 14px;background:#1a1714;color:#f1e9d8;border:1px solid #c8a24a;",
      "  font-size:13px;line-height:1.35;white-space:pre-line;text-align:left;overflow-wrap:anywhere;}",
      "#rift-shell-result[data-bad=\"1\"]{border-color:#a3201c;background:#3a1210;color:#ffd7d2;}",
      "#rift-shell-result[hidden]{display:none;}",
      /* Issue #58: the Job Centre table wraps its own cells, so every column
         (Job special included) is whole inside the card at a desk width.
         Issue #59: the PAY figure never breaks mid-number. At desk width every
         cell stays on one line and only the Job special column wraps, so the
         table still sits whole inside the card. */
      "#rift-shell-card-jobs .rf-frame-table thead th{white-space:normal;}",
      "@media(min-width:561px){",
      "  #rift-shell-card-jobs .rf-frame-table tbody td{white-space:nowrap;overflow-wrap:normal;}",
      "}",
      "#rift-shell-card-jobs .rf-frame-table tbody td[data-th=\"Job special\"]{white-space:normal;overflow-wrap:anywhere;text-align:left;}",
      "#rift-shell-card-jobs .rf-frame-table td.rf-frame-acts{white-space:normal;text-align:left;}",
      ".rf-shell-stats{display:flex;flex-wrap:wrap;gap:4px 12px;padding:7px 9px;margin:10px 0 0;",
      "  align-items:center;box-sizing:border-box;width:100%;border:1px solid rgba(26,23,20,.22);",
      "  background:rgba(26,23,20,.05);font-size:12px;color:#4b4234;}",
      ".rf-shell-stats .kv{display:flex;gap:4px;align-items:baseline;}",
      ".rf-shell-stats .kv strong{color:#1a1714;font-variant-numeric:tabular-nums;font-size:13px;}",
      ".rf-shell-stats .small{color:#5c5343;}",
      ".rf-shell-stats .rf-shell-xp{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 100%;}",
      ".rf-shell-stats .meter-track{flex:1 1 40px;}",
      ".rf-toolbar{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;}",
      "#rift-shell-nav .nav-group{display:flex;flex-direction:column;gap:2px;}",
      "#rift-shell-nav .nav-group + .nav-group{margin-top:6px;border-top:1px solid rgba(138,106,34,.25);padding-top:6px;}",
      /* The one frame the seven city pages share. */
      ".rf-frame{border:1px solid rgba(138,106,34,.3);background:#f4efe2;color:#1a1714;",
      "  max-width:100%;min-width:0;",
      "  box-shadow:0 10px 26px rgba(0,0,0,.35);}",
      ".rf-frame-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;",
      "  padding:12px 14px;background:rgba(26,23,20,.06);border-bottom:1px solid rgba(138,106,34,.25);}",
      ".rf-frame-title{font-family:'Barlow Condensed',sans-serif;font-size:20px;letter-spacing:.06em;",
      "  text-transform:uppercase;margin:0;color:#1a1714;}",
      ".rf-frame-sub{margin:2px 0 0;font-size:12px;color:#5c5343;}",
      ".rf-frame-links{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;}",
      ".rf-frame-link{background:none;border:0;border-bottom:1px solid rgba(138,106,34,.5);color:#7A5C1C;",
      "  font:inherit;font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:2px 0;cursor:pointer;}",
      ".rf-frame-link:hover{color:#1a1714;}",
      ".rf-frame-guide{display:flex;gap:8px;align-items:flex-start;padding:8px 14px;",
      "  background:#f4efe2;border-bottom:1px solid rgba(26,23,20,.16);color:#4b4234;font-size:12.5px;}",
      ".rf-frame-guide p{margin:0;}",
      ".rf-frame-i{flex:0 0 auto;width:16px;height:16px;border-radius:50%;background:#1a1714;color:#f4efe2;",
      "  font-size:11px;line-height:16px;text-align:center;font-style:normal;}",
      ".rf-frame-body{padding:12px 14px;}",
      ".rf-frame-tablewrap{overflow-x:auto;margin:0 0 10px;max-width:100%;}",
      ".rf-frame-table{width:100%;border-collapse:collapse;font-size:12.5px;}",
      ".rf-frame-table thead th{background:#1a1714;color:#f1e9d8;text-align:left;padding:7px 9px;",
      "  font-family:'Barlow Condensed',sans-serif;letter-spacing:.08em;text-transform:uppercase;",
      "  font-size:11.5px;white-space:nowrap;}",
      ".rf-frame-table tbody td{padding:6px 9px;border-bottom:1px solid rgba(26,23,20,.14);vertical-align:middle;}",
      ".rf-frame-table tbody tr:nth-child(even){background:rgba(26,23,20,.05);}",
      ".rf-frame-table .rf-frame-acts{text-align:right;white-space:nowrap;}",
      ".rf-frame-table .btn{max-width:100%;white-space:normal;}",
      /* A phone shows each row as a card, so no column is cut and every
         action button stays whole and inside the window. */
      "@media(max-width:560px){",
      "  .rf-frame-tablewrap{overflow-x:visible;}",
      "  .rf-frame-table,.rf-frame-table tbody,.rf-frame-table tr,.rf-frame-table td{display:block;width:auto;}",
      "  .rf-frame-table thead{display:none;}",
      "  .rf-frame-table tr{margin:0 0 10px;border:1px solid rgba(26,23,20,.22);background:rgba(26,23,20,.04);}",
      "  .rf-frame-table tbody td{padding:7px 10px;border-bottom:1px dashed rgba(26,23,20,.16);word-break:break-word;}",
      "  .rf-frame-table tbody td:last-child{border-bottom:0;}",
      "  .rf-frame-table tbody td::before{content:attr(data-th);display:block;font-size:10.5px;",
      "    letter-spacing:.08em;text-transform:uppercase;color:#7A5C1C;margin-bottom:1px;}",
      "  .rf-frame-table tbody td:empty{display:none;}",
            ".rf-frame-table .rf-frame-acts{text-align:left;white-space:normal;}",
      "}",
      /* Long rows wrap instead of pushing their buttons out of the window. */
      ".row{flex-wrap:wrap;}",
      ".row-main{min-width:0;}",
      ".row-side{flex:0 0 auto;max-width:100%;}",
      /* Issue #61: one grid cell per pin, so no two touch boxes overlap at
         any width and every name wraps whole instead of being cut. */
      /* Issue #62: city tabs, Quick Links list, map zoom and Key of Symbols. */
      ".rf-city-sort{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:12px;color:#4b4234;}",
      ".rf-city-sort select{font:inherit;font-size:12px;padding:4px 6px;border:1px solid rgba(138,106,34,.45);",
      "  background:#f4efe2;color:#1a1714;max-width:100%;}",
      ".rf-qgroup{margin:0 0 12px;}",
      ".rf-qgroup-head{display:flex;align-items:center;gap:6px;margin:0 0 5px;font-family:'Barlow Condensed',sans-serif;",
      "  font-size:15px;letter-spacing:.05em;text-transform:uppercase;color:#1a1714;}",
      ".rf-qlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:4px;}",
      ".rf-qitem{display:flex;align-items:center;gap:6px;min-width:0;width:100%;box-sizing:border-box;",
      "  background:rgba(26,23,20,.04);border:1px solid rgba(26,23,20,.16);color:#1a1714;font:inherit;",
      "  font-size:12px;padding:6px 8px;text-align:left;cursor:pointer;}",
      ".rf-qitem:hover{background:rgba(138,106,34,.16);}",
      ".rf-qitem.is-off{opacity:.55;cursor:pointer;}",
      ".rf-qitem.is-off:hover{background:rgba(163,32,28,.08);}",
      ".rf-qname{min-width:0;overflow-wrap:anywhere;}",
      ".rf-qtag{margin-left:auto;flex:0 0 auto;font-size:10px;text-transform:uppercase;letter-spacing:.04em;color:#7A5C1C;}",
      ".rf-cat-dot{flex:0 0 auto;display:inline-block;width:10px;height:10px;border-radius:50%;}",
      ".rf-map-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:8px;}",
      ".rf-zoom{display:flex;align-items:center;gap:4px;}",
      ".rf-zoom-level{min-width:44px;text-align:center;font-size:11.5px;color:#4b4234;font-variant-numeric:tabular-nums;}",
      ".rf-map-viewport{overflow:auto;max-width:100%;max-height:70vh;box-sizing:border-box;",
      "  border:1px solid rgba(26,23,20,.2);margin-bottom:10px;background:#e2d8c0;}",
      ".rf-map-stage{zoom:var(--rf-zoom,1);padding:4px;}",
      ".rf-key{display:flex;flex-wrap:wrap;gap:4px 12px;list-style:none;padding:0;margin:0 0 10px;}",
      ".rf-key-item{display:flex;align-items:center;gap:4px;font-size:11.5px;color:#1a1714;}",
      ".rf-key-dot{display:inline-block;width:10px;height:10px;border-radius:50%;}",
      ".rf-key-count{color:#5c5343;font-variant-numeric:tabular-nums;}",
      /* Issue #62 phase 2: territory layer, five views and the block panel. */
      ".rf-terr-toggle{display:flex;align-items:center;gap:5px;font-size:12px;color:#4b4234;cursor:pointer;}",
      ".rf-blocks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:8px;}",
      "@media(max-width:560px){.rf-blocks{grid-template-columns:repeat(2,minmax(0,1fr));}}",
      ".rf-block{display:flex;flex-direction:column;align-items:flex-start;gap:1px;min-width:0;box-sizing:border-box;",
      "  border:2px solid transparent;padding:6px;color:#fff;font:inherit;font-size:11px;text-align:left;cursor:pointer;",
      "  text-shadow:0 1px 1px rgba(0,0,0,.45);overflow-wrap:anywhere;}",
      ".rf-block.is-on{border-color:#1a1714;box-shadow:0 0 0 2px #f4efe2;}",
      ".rf-block-name{font-weight:600;}",
      ".rf-block-val{font-size:10px;opacity:.95;}",
      ".rf-block-panel{margin:0 0 10px;}",
      ".rf-war-info{margin:4px 0 0;padding:6px 8px;border-left:3px solid #a3201c;background:rgba(163,32,28,.08);color:#5c1a18;}",
      ".rf-war-rules{margin:0 0 10px;padding-left:18px;font-size:12px;line-height:1.5;color:#4b4234;}",
      ".rf-citymap{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));",
      "  gap:4px;padding:8px;margin-bottom:12px;box-sizing:border-box;border:1px solid rgba(26,23,20,.2);",
      "  background:radial-gradient(circle at 50% 45%,#efe7d4,#e2d8c0);}",
      ".rf-pin{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;",
      "  width:100%;min-width:0;min-height:38px;box-sizing:border-box;background:rgba(244,239,226,.55);",
      "  border:1px solid rgba(26,23,20,.14);padding:4px 2px;cursor:pointer;font:inherit;border-radius:0;}",
      ".rf-pin-dot{flex:0 0 auto;width:10px;height:10px;border-radius:50%;background:#a3201c;box-shadow:0 0 0 3px rgba(163,32,28,.18);}",
      ".rf-pin-name{display:block;max-width:100%;font-size:10px;line-height:1.15;letter-spacing:.02em;",
      "  color:#1a1714;padding:0;white-space:normal;overflow-wrap:anywhere;word-break:normal;text-align:center;}",
      ".rf-pin:hover{background:rgba(138,106,34,.16);}",
      ".rf-pin:hover .rf-pin-dot{background:#8a6a22;}",
      "@media(min-width:901px){.rf-citymap{grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;}}",
      ".rf-find{position:absolute;width:24px;height:24px;margin:-12px 0 0 -12px;padding:0;border:0;background:transparent;cursor:pointer;z-index:3;}",
      ".rf-find-dot{display:block;width:14px;height:14px;margin:5px;border-radius:50%;background:#8a6a22;box-shadow:0 0 0 3px rgba(138,106,34,.25),0 0 0 1px #1a1714;}",
      ".rf-books-panel{display:flex;flex-direction:column;gap:6px;margin-bottom:8px;}",
      ".rf-book-row{border:1px solid rgba(26,23,20,.14);background:rgba(244,239,226,.55);padding:7px 9px;min-width:0;overflow-wrap:anywhere;}",
      ".rf-book-row.is-off{opacity:.62;}",
      ".rf-book-act{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:4px;}",
      ".rf-book-badge{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;padding:2px 6px;border:1px solid rgba(138,106,34,.45);color:#4b4234;}",
      ".rf-book-running{padding:6px 8px;border-left:3px solid #8a6a22;background:rgba(138,106,34,.1);}",
      ".rf-prize-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border:1px solid rgba(26,23,20,.14);background:rgba(244,239,226,.55);margin-bottom:6px;min-width:0;overflow-wrap:anywhere;}",
      ".rf-profile-ribbons{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px;}",
      ".rf-profile-ribbon{display:inline-flex;align-items:center;min-height:28px;padding:4px 10px;",
      "  border:1px solid rgba(138,106,34,.45);background:#fff;color:#4b4234;",
      "  font-family:'Barlow Condensed',sans-serif;font-size:14px;letter-spacing:.06em;}",
      ".rf-profile-actions{margin:0 0 10px;padding:8px 10px;border:1px solid rgba(26,23,20,.18);",
      "  background:rgba(26,23,20,.03);}",
      ".rf-profile-history{margin:0;font-size:12.5px;color:#4b4234;}",
      ".rf-profile-status{margin:8px 0 0;padding:6px 9px;border:1px solid rgba(26,23,20,.22);",
      "  background:rgba(26,23,20,.05);font-size:12.5px;color:#1a1714;}",
      ".rf-profile-info{width:100%;border-collapse:collapse;font-size:12.5px;}",
      ".rf-profile-info td{padding:6px 9px;border-bottom:1px solid rgba(26,23,20,.14);",
      "  vertical-align:top;overflow-wrap:anywhere;}",
      ".rf-profile-info td:first-child{width:36%;color:#5c5343;white-space:nowrap;}",
      ".rf-profile-info tr:nth-child(even){background:rgba(26,23,20,.05);}",
      ".rf-profile-top{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;}",
      ".rf-profile-top>div{flex:1 1 320px;min-width:0;}",
      ".rf-profile-picks{display:flex;flex-wrap:wrap;gap:6px;}",
      ".rf-museum-lock{padding:8px 10px;border-left:3px solid #a3201c;background:rgba(163,32,28,.08);",
      "  color:#5c1a18;font-size:12.5px;}",
      ".rf-invite{display:flex;flex-direction:column;gap:4px;padding:8px 10px;margin:0 0 10px;",
      "  border:1px solid rgba(26,23,20,.2);background:rgba(26,23,20,.04);}",
      ".rf-invite-link{font-size:12.5px;color:#1a1714;overflow-wrap:anywhere;}",
      ".rf-story{border-left:3px solid #a3201c;padding:6px 12px;margin:0 0 10px;background:rgba(163,32,28,.04);}",
      ".rf-story h3{margin:0 0 4px;font-family:'Barlow Condensed',sans-serif;font-size:18px;letter-spacing:.03em;}",
      ".rf-story p{margin:0 0 6px;font-size:13px;line-height:1.5;}",
      ".rf-story-meta{margin:0 0 6px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#7A5C1C;}",
      ".rf-cartoon{margin:0;padding:10px;border:1px solid rgba(26,23,20,.2);background:#f4efe2;}",
      ".rf-cartoon svg{display:block;width:100%;max-width:360px;height:auto;margin:0 auto 6px;}",
      ".rf-cartoon figcaption{font-size:12.5px;color:#4b4234;text-align:center;}",
      "#rift-shell-card-awards .rf-frame-link{display:inline-flex;align-items:center;min-height:44px;}",
      "@media(max-width:900px){.rf-frame-head{flex-direction:column;}.rf-frame-links{justify-content:flex-start;}}",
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
      "body.rf-jail-open #rift-shell-page{position:relative;z-index:2;}",
      /* Issue #79: the old bundled/sidebar skin picker is gone; anything the
         client still paints as .sb-theme stays off the screen. The page keeps
         the Record skin and nothing writes data-theme. */
      ".sb-theme{display:none !important;}",
      /* Issue #79/#80: preferences shell, measured from Torn's preferences.php.
         The section list is a permanent column beside the panel; a phone gets
         the trigger and opens the list in the page flow above the panel. */
      "#rift-shell-card-settings{max-width:818px;}",
      "#rift-shell-card-settings .rf-frame-body{padding:10px 11px 12px;}",
      ".pref-shell{display:flex;align-items:flex-start;gap:10px;}",
      ".pref-panels{flex:1 1 auto;min-width:0;}",
      ".pref-menu-wrap{position:relative;z-index:6;flex:0 0 150px;width:150px;margin:0;}",
      ".pref-current{display:none;align-items:center;box-sizing:border-box;height:34px;max-width:100%;padding:0 12px;",
      "  border:1px solid #AAAAAA;border-radius:5px;background:#fff;color:#555555;font:400 14px/32px 'Archivo',sans-serif;cursor:pointer;}",
      ".pref-current:hover{border-color:#666666;color:#1a1714;}",
      ".pref-menu[hidden],.pref-panel[hidden]{display:none !important;}",
      ".pref-menu{display:block;width:150px;min-height:606px;box-sizing:border-box;padding:0;",
      "  background:#fff;border:1px solid #CCCCCC;border-left:0;}",
      ".pref-menu-item{display:block;width:100%;height:36px;box-sizing:border-box;margin:0;padding:10px;",
      "  border:0;border-bottom:1px solid #CCCCCC;background:transparent;color:#666666;",
      "  font:700 12px/14px 'Archivo',sans-serif;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;}",
      ".pref-menu-item:last-child{border-bottom:0;}",
      ".pref-menu-item:hover{background:#F2F2F2;}",
      ".pref-menu-item.is-on{background:#FFFFFF;color:#999999;}",
      ".pref-menu-item.is-security{background:rgba(228,74,27,.15);color:#666666;}",
      ".pref-menu-item.is-security.is-on{background:rgba(228,74,27,.15);color:#666666;}",
      ".pref-menu-space{height:10px;background:#fff;}",
      ".pref-panel{width:100%;max-width:634px;min-height:606px;box-sizing:border-box;padding:5px 11px 10px;",
      "  background:#F2F2F2;border-radius:5px;color:#444444;font-family:'Archivo',sans-serif;}",
      ".pref-heading{height:30px;margin:0 0 5px;color:#666666;font:700 12px/29px 'Archivo',sans-serif;}",
      ".pref-block + .pref-block{margin-top:11px;}",
      ".pref-sub{margin:0;color:#444444;font:400 12px/28px 'Archivo',sans-serif;}",
      ".pref-line,.pref-question{margin:0;color:#444444;font:400 12px/28px 'Archivo',sans-serif;}",
      ".pref-options{display:flex;flex-direction:column;width:295px;max-width:100%;}",
      ".pref-options-wide{width:100%;max-width:613px;}",
      ".pref-option{display:flex;align-items:center;width:100%;height:28px;box-sizing:border-box;margin:0;padding:0;",
      "  border:0;border-radius:0;background:transparent;color:#444444;font:400 12px/28px 'Archivo',sans-serif;",
      "  text-align:left;cursor:pointer;}",
      ".pref-option:hover{background:rgba(0,0,0,.04);}",
      ".pref-radio{flex:0 0 auto;display:inline-block;width:13px;height:13px;box-sizing:border-box;",
      "  border:1px solid #666666;border-radius:50%;background:#fff;}",
      ".pref-option.is-on .pref-radio{box-shadow:inset 0 0 0 3px #fff;background:#444444;}",
      ".pref-option-label{padding-left:5px;}",
      ".pref-weight{display:flex;align-items:center;justify-content:space-between;gap:10px;width:295px;max-width:100%;",
      "  height:28px;box-sizing:border-box;color:#444444;font:400 12px/28px 'Archivo',sans-serif;}",
      ".pref-weight input{width:64px;height:24px;box-sizing:border-box;padding:0 6px;border:1px solid #AAAAAA;",
      "  border-radius:3px;background:#fff;color:#444444;font:400 12px/22px 'Archivo',sans-serif;}",
      ".pref-sex-change .pref-btn{margin-top:10px;}",
      ".rf-profile-honor{color:#7A5C1C;font-weight:700;letter-spacing:.04em;}",
      ".rf-profile-honourbar{position:relative;display:block;width:200px;max-width:100%;height:19px;margin:2px 0 8px;overflow:visible;}",
      ".rf-profile-honour-img{display:block;width:200px;max-width:100%;height:19px;object-fit:fill;}",
      ".rf-profile-honour-name{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;font-family:'Archivo',sans-serif;font-size:9.5px;font-weight:800;line-height:1;letter-spacing:.04em;color:#fff;text-align:center;white-space:nowrap;overflow:visible;text-shadow:1px 0 0 rgba(18,15,12,.9),-1px 0 0 rgba(18,15,12,.9),0 1px 0 rgba(18,15,12,.9),0 -1px 0 rgba(18,15,12,.9),0 1px 2px rgba(0,0,0,.7);pointer-events:none;}",
      ".rf-profile-honourbar.is-default{display:inline-flex;align-items:center;justify-content:center;width:200px;max-width:100%;box-sizing:border-box;border:1px solid rgba(138,106,34,.55);background:linear-gradient(180deg,#3a2f1c,#1b1810);font-weight:700;letter-spacing:.04em;}",
      ".rf-profile-honour-default{font-family:'Archivo',sans-serif;font-size:10px;font-weight:800;color:#f7eedb;white-space:nowrap;}",
      ".rf-profile-medals{display:flex;flex-wrap:nowrap;gap:10px;margin:4px 0 10px;overflow-x:auto;overflow-y:hidden;padding:2px 2px 6px;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity;}",
      ".rf-profile-medal{position:relative;flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:4px;width:62px;box-sizing:border-box;margin:0;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:center;cursor:pointer;scroll-snap-align:start;}",
      ".rf-profile-medal-img{display:block;width:33px;height:65px;object-fit:contain;}",
      ".rf-profile-medal-cap{display:none;flex-direction:column;align-items:center;gap:1px;width:62px;font-size:10px;line-height:1.2;}",
      ".rf-profile-medal:hover .rf-profile-medal-cap,.rf-profile-medal:focus-visible .rf-profile-medal-cap,.rf-profile-medal.is-open .rf-profile-medal-cap{display:flex;}",
      ".rf-profile-medal-name{color:#1a1714;font-weight:700;overflow-wrap:anywhere;}",
      ".rf-profile-medal-date{color:#5c5343;font-size:9.5px;white-space:nowrap;}",
      ".award-lock{display:inline-block;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#7a6a55;flex:0 0 auto;}",
      ".award-drop{display:flex;margin:0 0 10px;}",
      ".award-select{width:100%;max-width:320px;min-height:34px;box-sizing:border-box;padding:5px 8px;border:1px solid rgba(138,106,34,.45);background:#f4efe2;color:#1a1714;font-family:'Archivo',sans-serif;font-size:12.5px;}",
      ".award-select:focus-visible{outline:2px solid #a3201c;outline-offset:2px;}",
      ".award-hlist{display:flex;flex-direction:column;gap:6px;}",
      ".award-hrow{border:1px solid rgba(26,23,20,.16);background:rgba(244,239,226,.55);}",
      ".award-hrow.is-earned{display:flex;align-items:center;justify-content:center;min-height:35px;padding:8px 10px;box-sizing:border-box;}",
      ".award-hrow.is-locked{display:flex;align-items:flex-start;gap:9px;padding:8px 10px;box-sizing:border-box;}",
      ".award-hrow.is-chosen{border-color:#7A5C1C;box-shadow:inset 0 0 0 2px #8a6a22;}",
      ".award-hlock{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;margin-top:1px;color:#7a6a55;}",
      ".award-hlock svg{display:block;}",
      ".award-hmain{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px;}",
      ".award-hname{font-size:12.5px;font-weight:700;color:#1a1714;overflow-wrap:anywhere;}",
      ".award-prog{position:relative;height:14px;box-sizing:border-box;border:1px solid rgba(26,23,20,.22);background:rgba(26,23,20,.08);overflow:hidden;}",
      ".award-prog-fill{position:absolute;left:0;top:0;bottom:0;background:rgba(138,106,34,.45);}",
      ".award-prog-text{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);font-size:9.5px;font-weight:700;line-height:1;letter-spacing:.02em;text-align:center;color:#1a1714;font-variant-numeric:tabular-nums;white-space:nowrap;text-shadow:0 0 2px #f4efe2,0 0 2px #f4efe2;}",
      "#rift-shell-card-awards .award-req{margin:0;max-width:none;color:#4b4234;font-family:'Archivo',sans-serif;font-size:11px;line-height:1.4;text-align:left;overflow-wrap:anywhere;}",
      "#rift-shell-card-awards .award-plate{position:relative;display:block;width:200px;max-width:100%;height:auto;aspect-ratio:200/19;margin:0 auto;padding:0;border:0;background:transparent;color:inherit;font-family:inherit;line-height:0;text-align:center;cursor:pointer;}",
      "#rift-shell-card-awards .award-plate-art{display:block;width:200px;max-width:100%;height:auto;aspect-ratio:200/19;}",
      ".award-plate-name{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:calc(100% - 14px);color:#fff;font-family:'Archivo',sans-serif;font-weight:800;line-height:1;letter-spacing:.05em;text-align:center;white-space:nowrap;overflow:visible;text-shadow:1.2px 0 0 rgba(18,15,12,.92),-1.2px 0 0 rgba(18,15,12,.92),0 1.2px 0 rgba(18,15,12,.92),0 -1.2px 0 rgba(18,15,12,.92),1.2px 1.2px 0 rgba(18,15,12,.92),-1.2px 1.2px 0 rgba(18,15,12,.92),1.2px -1.2px 0 rgba(18,15,12,.92),-1.2px -1.2px 0 rgba(18,15,12,.92),0 1.4px 2px rgba(0,0,0,.65);}",
      ".award-plate:focus-visible,.award-famrow:focus-visible,.award-meritrow:focus-visible,.rf-profile-medal:focus-visible{outline:2px solid #a3201c;outline-offset:2px;}",
      ".award-famlist{display:flex;flex-direction:column;gap:8px;}",
      ".award-family{border:1px solid rgba(26,23,20,.16);background:rgba(244,239,226,.55);}",
      ".award-famrow{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;box-sizing:border-box;margin:0;padding:8px 10px;border:0;background:transparent;color:#1a1714;font:inherit;text-align:left;cursor:pointer;}",
      ".award-famrow:hover{background:rgba(138,106,34,.12);}",
      ".award-famname{flex:1 1 auto;min-width:0;font-family:'Barlow Condensed',sans-serif;font-size:16px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;overflow-wrap:anywhere;}",
      ".award-famcount{flex:0 0 auto;font-size:12px;font-weight:700;color:#4b4234;font-variant-numeric:tabular-nums;white-space:nowrap;}",
      ".award-famchev{flex:0 0 auto;display:inline-flex;color:#7A5C1C;transition:transform .15s ease;}",
      ".award-family.is-open .award-famchev{transform:rotate(90deg);}",
      ".award-fambar{height:4px;background:rgba(26,23,20,.12);overflow:hidden;}",
      ".award-fambar-fill{display:block;height:100%;background:#8a6a22;}",
      ".award-fammedals{display:flex;flex-direction:column;gap:6px;padding:8px;border-top:1px solid rgba(26,23,20,.14);}",
      ".award-medalrow{display:flex;align-items:flex-start;gap:10px;min-width:0;padding:6px 8px;border:1px solid rgba(26,23,20,.12);background:#f4efe2;}",
      ".award-medalrow.is-locked{background:rgba(244,239,226,.6);}",
      ".award-medal-art{position:relative;flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:33px;height:65px;line-height:0;}",
      ".award-medal-img{display:block;width:33px;height:65px;object-fit:contain;}",
      ".award-medal-fallback{display:none;align-items:center;justify-content:center;width:33px;height:65px;color:#9a9284;}",
      ".award-medal-art.is-locked .award-medal-fallback,.award-medal-art.is-missing .award-medal-fallback{display:flex;}",
      ".award-medal-art.is-missing .award-medal-img{display:none;}",
      ".award-medal-fallback svg{display:block;width:28px;height:28px;}",
      ".award-medalmain{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:3px;}",
      ".award-medalhead{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;}",
      ".award-medalname{font-size:12.5px;font-weight:700;color:#1a1714;overflow-wrap:anywhere;}",
      ".award-merits{display:flex;flex-direction:column;gap:6px;}",
      ".award-meritrow{display:flex;align-items:flex-start;gap:10px;width:100%;min-width:0;min-height:44px;box-sizing:border-box;margin:0;padding:9px 10px;border:1px solid rgba(26,23,20,.16);background:rgba(244,239,226,.55);color:#1a1714;font-family:'Archivo',sans-serif;text-align:left;cursor:pointer;}",
      ".award-meritrow:hover{background:rgba(138,106,34,.12);}",
      ".award-meritrow.is-off,.award-meritrow:disabled{cursor:default;opacity:.62;}",
      ".award-meritmain{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}",
      ".award-meritline{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-width:0;}",
      ".award-meritname{min-width:0;font-size:12.5px;font-weight:700;overflow-wrap:anywhere;}",
      ".award-count{flex:0 0 auto;white-space:nowrap;color:#5c5343;font-size:11px;font-variant-numeric:tabular-nums;}",
      ".award-count b{color:#1a1714;font-weight:700;}",
      ".award-meriteffect{color:#4b4234;font-size:11px;line-height:1.4;overflow-wrap:anywhere;}",
      ".award-meritcost{color:#7A5C1C;font-size:10.5px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;}",
      ".award-ring{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;box-sizing:border-box;border-radius:50%;background:#fff;color:#8a6a22;font-family:'Courier Prime',monospace;font-size:12px;line-height:1;}",
      ".award-ring.is-dashed{border:1px dashed #8a6a22;}",
      ".award-ring svg{display:block;width:17px;height:17px;}",
      "@media(max-width:760px){",
      "  #rift-shell-card-settings{max-width:100%;}",
      "  .pref-shell{display:block;}",
      "  .pref-menu-wrap{width:100%;flex:none;margin:0 0 10px;}",
      "  .pref-current{display:inline-flex;}",
      /* Issue #81/#82/#83: the open phone list hangs below the trigger as an
         overlay. The card grows while it is open so the whole list sits on
         the card's paper with the card's padding below it. The list keeps its
         width, rows, colours, edge and shadow and does not scroll inside. */
      "  .pref-menu{display:none;position:absolute;left:0;top:100%;z-index:20;width:150px;max-width:100%;min-height:0;margin:5px 0 0;",
      "    background:#f4efe2;",
      "    border:1px solid #8a6a22;border-left:1px solid #8a6a22;box-shadow:0 10px 26px rgba(0,0,0,.45);}",
      "  .pref-menu.is-open{display:block;}",
      /* Trigger 34px + 5px gap + fifteen rows of 32px and three 8px gaps
         (506px with its two edges) + 1px so the 12px card padding stays under it. */
      "  .pref-shell.is-menu-open{min-height:546px;}",
      "  .pref-menu-item{height:32px;padding:8px 10px;background:#fff;}",
      "  .pref-menu-item.is-security,.pref-menu-item.is-security.is-on{background:#FBE4DD;}",
      "  .pref-menu-space{height:8px;background:#f4efe2;}",
      "  .pref-shell.is-menu-open .pref-panels{visibility:hidden;}",
      "  .pref-panel{min-height:0;padding:5px 8px 10px;}",
      "}",
      /* At 360 the settings guide wraps to a third line and pushes the open list
         below the screen; 2px less side padding keeps it to two lines. */
      "@media(max-width:380px){",
      "  #rift-shell-card-settings .rf-frame-guide{padding-left:12px;padding-right:12px;}",
      "}",
      /* Issue #79: Topbar (legacy) pins the same nav as a horizontal bar at the
         top of a phone page, with the same rows, order, tab and own scroll. */
      "@media(max-width:980px){",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-tab{display:block;position:fixed;left:0;top:0;right:auto;bottom:auto;",
      "    transform:none;z-index:48;writing-mode:horizontal-tb;height:44px;min-height:44px;padding:0 12px;",
      "    border:0;border-right:1px solid rgba(138,106,34,.45);border-bottom:1px solid rgba(138,106,34,.45);",
      "    background:#1b1810;color:#ffd79a;font-size:11px;line-height:44px;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav{top:0;left:0;right:0;bottom:auto;width:100%;height:44px;",
      "    max-height:44px;box-sizing:border-box;padding:0 8px 0 84px;transform:translateY(-103%);",
      "    flex-direction:row;align-items:center;overflow-x:auto;overflow-y:hidden;border-left:0;border-right:0;",
      "    border-bottom:1px solid rgba(138,106,34,.45);z-index:47;-webkit-overflow-scrolling:touch;scrollbar-width:none;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav::-webkit-scrollbar{display:none;height:0;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav.is-open{transform:translateY(0);visibility:visible;pointer-events:auto;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-head,",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav .nav-head,",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav .nav-title,",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav .nav-foot-label{display:none !important;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-scroll{flex:0 0 auto;display:flex;flex-direction:row;align-items:center;",
      "    gap:0;width:max-content;min-width:0;height:44px;overflow:visible;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav .nav-group{display:flex;flex-direction:row;align-items:center;",
      "    flex:0 0 auto;width:auto;gap:0;margin:0;padding:0;border:0;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav .nav-list{display:flex !important;flex-direction:row;align-items:center;",
      "    flex:0 0 auto;width:auto;gap:0;padding:0;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav .nav-item{flex:0 0 auto;width:auto;height:44px;min-height:44px;padding:0 12px;white-space:nowrap;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav .nav-foot{display:flex;flex-direction:row;align-items:center;",
      "    flex:0 0 auto;margin:0;padding:0;border:0;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav .nav-signout{margin:0;flex:0 0 auto;}",
      "  html[data-rf-touchnav=\"topbar\"] #rift-shell-nav .nav-signout button{height:44px;min-height:44px;",
      "    padding:0 12px;white-space:nowrap;border-top:0;border-bottom:0;border-right:0;}",
      "  html[data-rf-touchnav=\"topbar\"] body.rf-rail-open #rift-shell-page{padding-bottom:56px;}",
      "}",
      /* Issue #114: the Home screen's own frame, cash card and figure block. */
      ".rf-frame.rf-home{background:transparent !important;border:0 !important;box-shadow:none !important;}",
      ".rf-home-body{padding:0 !important;}",
      ".rf-home-open .topbar .chip-money{display:none !important;}",
      "@media(min-width:601px){.hero.rf-home-hero{grid-template-columns:96px minmax(0,1fr) !important;}}",
      ".rf-home-hero .rf-stamp{right:12px !important;}",
      ".rf-home-cash-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;}",
      ".rf-home-cash-value{font-family:var(--font-entry,'Barlow Condensed',sans-serif);font-weight:800;font-size:34px;line-height:1;color:var(--ink,#1a1714);font-variant-numeric:tabular-nums;}",
      ".rf-home-cash-net{font-family:var(--font-entry,'Barlow Condensed',sans-serif);font-weight:700;font-size:13px;color:var(--ledger,#3d6b4a);font-variant-numeric:tabular-nums;}",
      ".rf-home-rowactions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}",
      ".rf-home .panel-body{padding:12px 14px 14px;}",
      ".rf-item-filters,.rf-market-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px;}",
      ".rf-item-filter,.rf-market-tab{min-height:44px;box-sizing:border-box;padding:8px 12px;border:1px solid rgba(138,106,34,.45);background:rgba(244,239,226,.8);color:#1a1714;font:inherit;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;}",
      ".rf-item-filter.is-on,.rf-market-tab.is-on{background:#1a1714;color:#f4efe2;border-color:#1a1714;}",
      ".rf-item-row{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid rgba(26,23,20,.14);}",
      ".rf-item-main{flex:1 1 220px;min-width:0;}",
      ".rf-item-link{border:0;background:none;padding:0;margin:0;font:inherit;font-size:15px;font-weight:700;color:#1a1714;text-decoration:underline;cursor:pointer;text-align:left;}",
      ".rf-item-meta{font-size:12px;color:#4b4234;overflow-wrap:anywhere;}",
      ".rf-item-prices{font-size:12px;color:#1a1714;margin-top:3px;}",
      ".rf-item-acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;}",
      ".rf-buy-form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px;}",
      ".rf-buy-form select,.rf-buy-form input{min-height:44px;max-width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid rgba(138,106,34,.45);background:#fff;color:#1a1714;font:inherit;font-size:12.5px;}",
      ".rf-item-scrim{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,9,8,.55);}",
      ".rf-item-card{width:min(360px,100%);box-sizing:border-box;padding:18px 20px;border-radius:18px;border:1px solid rgba(138,106,34,.45);background:#f4efe2;color:#1a1714;box-shadow:0 14px 34px rgba(0,0,0,.45);overflow:hidden;text-align:center;}",
      ".rf-item-card-name{margin:0 0 8px;font-family:'Barlow Condensed',sans-serif;font-size:22px;letter-spacing:.04em;}",
      ".rf-item-card-effect{margin:0 0 8px;font-size:13px;line-height:1.45;overflow-wrap:anywhere;}",
      ".rf-item-card-price{margin:0;font-size:13px;font-weight:700;}",
      ".rf-market-cheapest,.rf-market-count{font-weight:700;margin:0 0 8px;}",
      ".rf-market-shops,.rf-counter-panel{display:flex;flex-direction:column;gap:8px;margin:0 0 12px;}",
      ".rf-counter-card,.rf-counter-panel,.rf-listing-card{padding:10px 12px;border:1px solid rgba(26,23,20,.16);background:rgba(244,239,226,.7);min-width:0;overflow-wrap:anywhere;}",
      ".rf-counter-head,.rf-listing-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px;}",
      ".rf-counter-meta,.rf-listing-meta{font-size:12px;color:#4b4234;margin:3px 0;}",
      ".rf-counter-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding:6px 0;border-bottom:1px solid rgba(26,23,20,.12);}",
      ".rf-counter-name{font-weight:700;flex:1 1 140px;min-width:0;}",
      ".rf-counter-stock,.rf-counter-price{font-size:12px;}",
      /* Issue #109 / #127: Gym screen, scoped to its own card. */
      ".rf-gym{box-sizing:border-box;}",
      ".rf-gym .rf-frame-body{color:#1a1714;padding:12px 14px;}",
      ".rf-gym-head .rf-frame-titles{min-width:0;}",
      ".rf-gym-eyebrow{display:block;font-family:'Barlow Condensed',sans-serif;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#7A5C1C;font-weight:700;}",
      ".rf-gym-title{overflow-wrap:anywhere;}",
      ".rf-gym-tutorialbtn{border:1px solid rgba(138,106,34,.45);padding:4px 8px;background:rgba(244,239,226,.8);}",
      ".rf-gym-tutorialbtn[aria-pressed='false']{opacity:.65;}",
      ".rf-gym-welcome{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 10px;padding:10px 12px;border:1px solid rgba(26,23,20,.2);background:rgba(244,239,226,.72);}",
      ".rf-gym-welcometext{flex:1 1 auto;min-width:0;}",
      ".rf-gym-welcomeline{margin:0 0 4px;font-size:13px;line-height:1.4;overflow-wrap:anywhere;}",
      ".rf-gym-welcomeline:last-child{margin-bottom:0;}",
      ".rf-gym-welcomeimg{position:relative;flex:0 0 auto;display:block;box-sizing:border-box;width:320px;max-width:100%;height:auto;aspect-ratio:320/90;overflow:hidden;border:1px solid #ff6b2c52;background:linear-gradient(150deg,#ff6b2c42,#ff6b2c12);}",
      ".rf-gym-welcomeimg img{display:block;width:100%;height:100%;object-fit:cover;}",
      ".rf-gym-meters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px;margin:0 0 10px;}",
      ".rf-gym-meter{min-width:0;}",
      ".rf-gym-meterhead{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 0 3px;}",
      ".rf-gym-meterlabel{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#5c5343;}",
      ".rf-gym-meternum{font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:#1a1714;}",
      ".rf-gym-meterbar{height:8px;border:1px solid rgba(26,23,20,.25);background:rgba(26,23,20,.08);overflow:hidden;}",
      ".rf-gym-meterfill{height:100%;}",
      ".rf-gym-panels{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 0 10px;}",
      ".rf-gym-stat{display:flex;flex-direction:column;align-items:stretch;gap:5px;min-width:0;box-sizing:border-box;padding:9px 10px;border:1px solid rgba(26,23,20,.22);background:rgba(244,239,226,.8);}",
      ".rf-gym-stathead{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;column-gap:4px;width:100%;min-width:0;}",
      ".rf-gym-statname{margin:0;min-width:0;font-family:'Barlow Condensed',sans-serif;font-size:15px;line-height:1.1;letter-spacing:.03em;text-transform:uppercase;color:#1a1714;white-space:nowrap;}",
      ".rf-gym-statvalue{justify-self:end;text-align:right;font-family:'Barlow Condensed',sans-serif;font-size:13px;font-weight:700;line-height:1;color:#1a1714;font-variant-numeric:tabular-nums;white-space:nowrap;}",
      ".rf-gym-statdesc{flex:1 1 auto;margin:0;font-size:11.5px;line-height:1.35;color:#4b4234;overflow-wrap:anywhere;}",
      ".rf-gym-statenergy{margin:0;font-size:10.5px;letter-spacing:.07em;font-weight:700;color:#7A5C1C;}",
      ".rf-gym-trainrow{display:flex;flex-wrap:nowrap;align-items:stretch;gap:4px;min-width:0;}",
      ".rf-gym .rf-gym-countbox{display:grid;grid-template-columns:28px minmax(40px,1fr) 28px;gap:4px;align-items:stretch;flex:1 1 auto;min-width:0;}",
      ".rf-gym .rf-gym-step{display:inline-flex;align-items:center;justify-content:center;width:100%;height:32px;min-height:32px;box-sizing:border-box;margin:0;padding:0;border:1px solid rgba(138,106,34,.45);background:#fff;color:#1a1714;font:inherit;font-size:17px;line-height:1;cursor:pointer;}",
      ".rf-gym .rf-gym-count{width:100%;min-width:40px;height:32px;min-height:32px;box-sizing:border-box;margin:0;padding:3px 4px;border:1px solid rgba(138,106,34,.45);background:#fff;color:#1a1714;font:inherit;font-size:13px;line-height:1.2;text-align:center;}",
      ".rf-gym .rf-gym-train{flex:0 0 auto;width:auto;max-width:none;min-width:0;height:32px;min-height:32px;box-sizing:border-box;margin:0;padding:0 10px;justify-content:center;font-size:12px;line-height:1;letter-spacing:.08em;white-space:nowrap;}",
      ".rf-gym-last{margin:0 0 10px;padding:9px 12px;border-top:1px solid rgba(26,23,20,.18);border-bottom:1px solid rgba(26,23,20,.18);background:rgba(26,23,20,.04);text-align:center;}",
      ".rf-gym-last-line{margin:0;font-size:13px;line-height:1.45;color:#1a1714;}",
      ".rf-gym-last-gain{font-weight:700;}",
      ".rf-gym-gridwrap{max-width:100%;overflow:visible;}",
      ".rf-gym-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;width:100%;max-width:404px;margin:0 auto;}",
      ".rf-gym-tier{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;width:100%;min-width:0;}",
      ".rf-gym-tier[data-gym-tier=\"Middleweight\"]{border-top:2px solid #C9A96A;}",
      ".rf-gym-tier[data-gym-tier=\"Heavyweight\"]{border-top:2px solid #A8A86A;}",
      ".rf-gym-tier[data-gym-tier=\"Specialist\"]{border-top:2px solid #C08A72;}",
      ".rf-gym-cell{position:relative;display:block;width:100%;min-width:0;max-width:none;height:auto;aspect-ratio:1/1;box-sizing:border-box;margin:0;padding:0;border:2px solid rgba(26,23,20,.28);border-radius:0;background:#e2d8c0;color:#1a1714;font:inherit;overflow:hidden;cursor:pointer;}",
      ".rf-gym-cell[data-gym-tier=\"Lightweight\"]{border-color:#CFC4A6;}",
      ".rf-gym-cell[data-gym-tier=\"Middleweight\"]{border-color:#C9A96A;}",
      ".rf-gym-cell[data-gym-tier=\"Heavyweight\"]{border-color:#A8A86A;}",
      ".rf-gym-cell[data-gym-tier=\"Specialist\"]{border-color:#C08A72;}",
      ".rf-gym-cellimg{position:absolute;inset:0;display:block;width:100%;height:100%;background:linear-gradient(150deg,#ff6b2c42,#ff6b2c12);}",
      ".rf-gym-cellimg img{display:block;width:100%;height:100%;object-fit:cover;}",
      ".rf-gym-cell.is-current{outline:2px solid #8a6a22;outline-offset:-2px;z-index:1;}",
      ".rf-gym-cell.is-locked{display:flex;align-items:center;justify-content:center;padding:0;background:rgba(26,23,20,.62);color:#F7F3E7;cursor:default;pointer-events:none;}",
      ".rf-gym-lockwrap{position:relative;display:flex;align-items:center;justify-content:center;}",
      ".rf-gym-cell.is-locked svg{display:block;width:20px;height:20px;}",
      ".rf-gym-cell.is-next .rf-gym-lockwrap svg{width:24px;height:24px;}",
      ".rf-gym-cellpct{position:absolute;left:50%;top:64%;transform:translate(-50%,-50%);padding:0 1px;border-radius:2px;background:rgba(26,23,20,.85);font-size:7px;font-weight:700;line-height:1.15;text-align:center;color:#F7F3E7;font-variant-numeric:tabular-nums;white-space:nowrap;}",
      ".rf-gym-cellbar{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(244,239,226,.25);}",
      ".rf-gym-cellbarfill{display:block;height:100%;background:#F7F3E7;}",
      ".rf-gym-celllock{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;background:rgba(26,23,20,.42);color:#F7F3E7;pointer-events:none;}",
      ".rf-gym-celllock svg{display:block;width:20px;height:20px;}",
      ".rf-gym-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin:8px 0 0;font-size:11px;line-height:1.2;color:#4b4234;}",
      ".rf-gym-legenditem{display:inline-flex;align-items:center;gap:5px;}",
      ".rf-gym-legendbox{display:block;width:12px;height:12px;box-sizing:border-box;border:2px solid #1a1714;}",
      ".rf-gym-legenditem[data-gym-legend-tier=\"Lightweight\"] .rf-gym-legendbox{border-color:#CFC4A6;}",
      ".rf-gym-legenditem[data-gym-legend-tier=\"Middleweight\"] .rf-gym-legendbox{border-color:#C9A96A;}",
      ".rf-gym-legenditem[data-gym-legend-tier=\"Heavyweight\"] .rf-gym-legendbox{border-color:#A8A86A;}",
      ".rf-gym-legenditem[data-gym-legend-tier=\"Specialist\"] .rf-gym-legendbox{border-color:#C08A72;}",
      "@media(max-width:900px){.rf-gym-panels{grid-template-columns:repeat(2,minmax(0,1fr));}.rf-gym-stat{padding:9px 7px;}.rf-gym-trainrow{gap:2px;}.rf-gym .rf-gym-countbox{grid-template-columns:20px minmax(40px,1fr) 20px;gap:2px;}.rf-gym .rf-gym-train{padding:0 4px;font-size:11px;letter-spacing:.04em;}.rf-gym-grid{gap:0;max-width:376px;margin:0 auto;}.rf-gym-tier{gap:0;}}",
      "@media(max-width:380px){.rf-gym-stat{padding:9px 6px;}.rf-gym .rf-gym-countbox{grid-template-columns:18px minmax(40px,1fr) 18px;gap:2px;}.rf-gym .rf-gym-train{padding:0 3px;font-size:10.5px;}}",
      "@media(max-width:600px){.rf-gym .rf-frame-body{padding:10px 6px 12px;}.rf-gym-gridwrap{max-width:none;margin:0 -24px;}.rf-gym-grid{max-width:none;margin:0;}.rf-gym-welcome{flex-direction:column;align-items:stretch;}.rf-gym-welcomeimg{margin-left:auto;}.rf-gym-meters{grid-template-columns:minmax(0,1fr);}}",
      "@media(max-width:600px){.rf-item-row{flex-direction:column;}.rf-item-acts{justify-content:flex-start;width:100%;}}",
    ].join("\n") + "\n" + CRIMES_CSS_V2 + "\n" + SHELL_KEEP;
    doc.head.appendChild(el);
  }

  /* ------------------------------------------------------------------ public */

  RC.shell = {
    SCREENS: SCREENS,
    PHONE_NAV: PHONE_NAV,
    ACTIONS: ACTIONS,
    PAGES: PAGES,
    show: show,
    hide: hide,
    current: current,
    glyph: communityGlyph,
    render: screenHtml,
    refresh: refresh,
    now: now,
    unread: unread,
    perform: perform,
    lastResult: function () { return lastResult; },
    navAllowed: navAllowed,
    fitButtons: fitButtons,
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
