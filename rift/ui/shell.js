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
    { id: "settings", label: "Settings", icon: "robot", group: "city" },
    { id: "newspaper", label: "Newspaper", icon: "newspaper", group: "city" },
    { id: "bounty", label: "Bounty Board", icon: "attack", group: "city" },
    { id: "auction", label: "Auction", icon: "market", group: "city" },
    { id: "pointsmarket", label: "Points Market", icon: "bank", group: "city" },
    { id: "messages", label: "Messages", icon: "more", group: "city" },
    { id: "forum", label: "Forum", icon: "newspaper", group: "community" },
    { id: "friends", label: "Friends & Enemies", icon: "coat", group: "community" },
    { id: "invites", label: "Invite Players", icon: "tower", group: "community" }
  ];

  /* The rail draws two groups: the seven module pages it always had, and the
     seven city pages this round adds. Both are the same rail and the same
     panel; only the heading above them changes. */
  var GROUPS = [
    { id: "modules", label: "Modules" },
    { id: "city", label: "City" },
    { id: "community", label: "Community" }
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
      { label: "My Faction", screen: "faction", icon: "faction" },
      { label: "Recruit Citizens", screen: "invites", icon: "tower" },
      { label: "Competitions", screen: "contests", icon: "awards" }
    ] },
    { id: "lists", label: "Lists", items: [
      { label: "Friends & Enemies", screen: "friends", icon: "coat" }
    ] },
    { id: "account", label: "Account", items: [
      { label: "Profile", screen: "profile", icon: "coat" },
      { label: "Settings", screen: "settings", icon: "robot" },
      { label: "Messages", screen: "messages", icon: "more" },
      { label: "Points", page: "Points", icon: "points" },
      { label: "Awards & Merits", page: "Awards & Merits", icon: "awards" },
      { label: "Events", screen: "events", icon: "events" },
      { label: "Fight Club", page: "Fight Club", icon: "attack" },
      { label: "Marketplace", page: "Marketplace", icon: "market" },
      { label: "Bank", page: "Bank", icon: "bank" },
      { label: "Travel Agency", page: "Travel Agency", icon: "travel" },
      { label: "Mercenary", page: "Mercenary", icon: "armory" },
      { label: "Bazaar", screen: "bazaar", icon: "market" },
      { label: "Museum", screen: "museum", icon: "hof" },
      { label: "Hunting", screen: "hunting", icon: "saw" },
      { label: "Auction", screen: "auction", icon: "market" },
      { label: "Bounty Board", screen: "bounty", icon: "attack" },
      { label: "Points Market", screen: "pointsmarket", icon: "bank" },
      { label: "Organized Crime", screen: "oc", icon: "wolf" },
      { label: "Stock Exchange", screen: "exchange", icon: "market" },
      { label: "Racing", screen: "racing", icon: "car" },
      { label: "Company", screen: "company", icon: "tower" },
      { label: "Travel Shops", screen: "travel", icon: "travel" }
    ] }
  ];

  /* The skin's four buttons, in the owner's order. The skin itself is kept by
     the theme layer in shim.js, so this file presses that layer's own control
     and never writes the choice a second time. */
  var SKINS = [["heist", "Record"], ["neon", "Neon"], ["mint", "Mint"], ["arcade", "Arcade"]];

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
      { a: "refill", label: "Refill", fields: [{ k: "which", opts: function () {
        return ["energy", "nerve", "life"].map(function (k) { return opt(k, cap(k)); });
      } }] },
      { a: "buyMerit", label: "Buy a merit" },
      { a: "resetMerits", label: "Reset merits" }
    ],
    merits: [
      { a: "spendMerit", label: "Spend merit", fields: [{ k: "id", ph: "Merit id" }] },
      { a: "buyMeritUpgrade", label: "Buy upgrade", fields: [{ k: "merit", ph: "Merit id" }] }
    ],
    gym: [
      { a: "train", label: "Session", fields: [
        { k: "gym", opts: gymChoices },
        { k: "stat", opts: function () { return RC.gym.STAT_KEYS.map(function (k) { return opt(k, cap(k)); }); } }
      ] },
      { a: "buyGym", label: "Membership", fields: [{ k: "gym", opts: gymChoices }] }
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
    ],
    citymap: [],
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
    auction: [
      { a: "auctionList", label: "List", fields: [
        { k: "item", opts: bagItems }, { k: "qty", ph: "1", n: 1 }
      ] },
      { a: "auctionBid", label: "Bid", fields: [
        { k: "id", opts: auctionRows }, { k: "amount", ph: "100", n: 1 }
      ] }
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
      ] }
    ],
    friends: [
      { a: "friendAdd", label: "Add friend", fields: [{ k: "name", opts: friendCandidates }] },
      { a: "friendRemove", label: "Remove friend", fields: [{ k: "name", opts: friendNames }] },
      { a: "enemyAdd", label: "Add enemy", fields: [{ k: "name", opts: friendCandidates }] },
      { a: "enemyRemove", label: "Remove enemy", fields: [{ k: "name", opts: enemyNames }] }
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
      { a: "settingsSet", label: "Save a setting", fields: [
        { k: "key", opts: function () {
          return [opt("theme", "Theme"), opt("notifications", "Notifications"), opt("language", "Language")];
        } },
        { k: "value", ph: "value" }
      ] },
      { a: "settingsBlock", label: "Block", fields: [{ k: "name", ph: "Name" }] },
      { a: "settingsUnblock", label: "Unblock", fields: [{ k: "name", ph: "Name" }] }
    ]
  };

  /* ------------------------------------------------------- option builders */
  /* Every list in the city is a list of names. A row carries the value the
     action reads and the name the reader sees. */
  function opt(v, l) { return { v: v, l: l == null ? v : l }; }
  function cap(s) { return String(s || "").charAt(0).toUpperCase() + String(s || "").slice(1); }
  function itemName(id) {
    var own = (RC.items && RC.items.ITEMS) || {};
    var city = (RC.shops && RC.shops.source) || {};
    var it = own[id] || city[id];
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
      var list = RC.gym.gymList ? RC.gym.gymList(s) : Object.keys(RC.gym.GYMS || {}).map(function (id) { return { id: id, name: id }; });
      return list.map(function (g) { return opt(g.id, g.name || g.id); });
    }, []);
  }
  /* The bazaar's boxes are lists of what the save already holds, not typed ids. */
  function bagItems(s) {
    return ((s && s.player && s.player.inventory) || [])
      .filter(function (r) { return r && r.qty > 0; })
      .map(function (r) { return opt(r.id, itemName(r.id) + " × " + r.qty); });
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
  function auctionRows(s) {
    return tryCall(function () {
      return RC.auction.active(s).map(function (l) { return opt(l.id, l.name + " × " + l.qty); });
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
  function inviteClaimable(s) {
    return tryCall(function () {
      return RC.invites.claimable(s).map(function (r) { return opt(r.name, r.name + " — level " + r.level); });
    }, []);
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

  /* ------------------------------------------------------------ the frame
     One frame for the seven city pages. A page gives it a title, a line of
     guide, a short link strip on the right and its body; the frame draws the
     header, the guide bar with its i, and the box the body sits in. Every
     table on every page wears the same dark head and the same alternating
     rows, and every row's buttons sit in its own right-hand column. */
  var cityView = "territory";
  var profileWho = null;

  function frame(spec, body) {
    var links = (spec.links || []).map(function (l) {
      return '<button type="button" class="rf-frame-link" data-rift-route="' + esc(l.route) + '">' +
        esc(l.label) + "</button>";
    }).join("");
    return '<section class="rf-frame" id="rift-shell-card-' + esc(spec.id) + '">' +
      '<header class="rf-frame-head"><div class="rf-frame-titles">' +
      '<h2 class="rf-frame-title">' + esc(spec.title) + "</h2>" +
      (spec.sub ? '<p class="rf-frame-sub">' + esc(spec.sub) + "</p>" : "") + "</div>" +
      '<nav class="rf-frame-links" aria-label="' + esc(spec.title) + ' links">' + links + "</nav></header>" +
      '<div class="rf-frame-guide"><span class="rf-frame-i" aria-hidden="true">i</span>' +
      '<p>' + esc(spec.guide || "") + "</p></div>" +
      '<div class="rf-frame-body">' + body + "</div></section>";
  }

  /* A table: a dark head, alternating rows, and the last cell of every row as
     the action column on the right. A cell is HTML the caller already built. */
  function table(head, rows) {
    /* An empty table still wears the frame: one row that says so, so a page
       never loses its shape when the city has nothing to print yet. */
    if (!rows.length) {
      rows = [head.map(function (h, i) {
        return i === 0 ? '<span class="muted small">Nothing here yet.</span>' : "";
      })];
    }
    return '<div class="rf-frame-tablewrap"><table class="rf-frame-table"><thead><tr>' +
      head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr>" + r.map(function (c, i) {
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

  function citymapScreen(s) {
    var pins = RC.city.PLACES.map(function (p) {
      return '<button type="button" class="rf-pin" data-place="' + esc(p.id) + '" style="left:' +
        Number(p.x) + "%;top:" + Number(p.y) + '%" title="' + esc(p.name) + " · " + esc(p.zone) + '">' +
        '<span class="rf-pin-dot"></span><span class="rf-pin-name">' + esc(p.name) + "</span></button>";
    }).join("");
    var views = RC.city.VIEWS.map(function (v) {
      return '<button type="button" class="rf-view' + (v.id === cityView ? " is-on" : "") +
        '" data-city-view="' + esc(v.id) + '" title="' + esc(v.note) + '">' + esc(v.name) + "</button>";
    }).join("");
    var rows = RC.city.view(cityView, s).map(function (t) {
      return [esc(t.name), esc(t.value), "Sector " + t.sector, "Size " + t.size,
        num(t.respect), t.held ? "Held" : "Unclaimed"];
    });
    var held = RC.city.TERRITORIES.filter(function (t) { return RC.city.held(s)[t.id]; }).length;
    var body = '<div class="rf-citymap" role="group" aria-label="City map">' + pins + "</div>" +
      '<h3 class="rf-shell-h">Map views</h3><div class="rf-views">' + views + "</div>" +
      table(["Block", "View", "Sector", "Size", "Respect a day", "Owner"], rows) +
      '<p class="small muted">A block pays ' + num(RC.city.BLOCK_RESPECT) + " respect a day before the sector and size ladders. " +
      "Your crew holds " + num(held) + " blocks for " + num(RC.city.respectOf(s)) + " respect a day.</p>";
    return frame({ id: "citymap", title: "City Map", sub: "Every place in the rail, and every block on the map.",
      guide: "Click a pin to open the place. The five views under the map show the same blocks by owner, racket, sector, density and size, as the Torn map does.",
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
    var summary = [
      ["Name", esc(p.name)], ["Level", p.level == null ? "not published" : num(p.level)],
      ["Experience", p.xp == null ? "not published" : num(p.xp)],
      ["Faction", p.faction ? esc(p.faction) : "none"],
      ["Job", p.job ? esc(typeof p.job === "string" ? p.job : (p.job.name || p.job.id)) : "none"],
      ["Attacks", p.record.attacks == null ? "not published" : num(p.record.attacks)],
      ["Won / lost", (p.record.won == null ? "not published" : num(p.record.won)) + " / " +
        (p.record.lost == null ? "not published" : num(p.record.lost))],
      ["Crimes", p.record.crimes == null ? "not published" : num(p.record.crimes)],
      ["Work sessions", p.record.work == null ? "not published" : num(p.record.work)]
    ];
    var options = '<div class="rf-profile-picks">' + (s.rivals || []).map(function (r) {
      return '<button type="button" class="rf-view' + (r.name === p.name ? " is-on" : "") +
        '" data-profile="' + esc(r.name) + '">' + esc(r.name) + "</button>";
    }).join("") + "</div>";
    var body = '<div class="rf-profile-top">' + table(["Figure", "Value"], summary) +
      '<div class="rf-profile-side"><h3 class="rf-shell-h">Act</h3><div class="rf-actions">' +
      '<button type="button" class="btn btn-sm" data-open-page="Fight Club">Attack</button>' + wrap("profile")(s) +
      "</div></div></div>" +
      '<h3 class="rf-shell-h">Combat</h3>' + table(["Stat", "Value"], battle) +
      '<h3 class="rf-shell-h">Work</h3>' + table(["Stat", "Value"], work) +
      (skills.length ? '<h3 class="rf-shell-h">Skills</h3>' + table(["Skill", "Value"], skills) : "") +
      '<h3 class="rf-shell-h">Awards</h3>' + table(["Award"], awards) +
      '<h3 class="rf-shell-h">Bazaar</h3>' + table(["Item", "Qty", "Price"], bazaar) +
      '<h3 class="rf-shell-h">Other players</h3>' + options;
    return frame({ id: "profile", title: p.name || "Profile", sub: (p.mine ? "Your own page" : "A player on the street") +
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
      guide: "The dates come from the event calendar. A prize row that Torn does not publish reads as not published, and the multipliers are the ones the systems already read.",
      links: [{ route: "events", label: "Event log" }, { route: "citymap", label: "City map" }] }, body);
  }

  function settingsScreen(s) {
    var S = RC.settings, cfg = S.get(s);
    var themes = S.THEMES.map(function (t) {
      return '<button type="button" class="rf-view' + (t.id === cfg.theme ? " is-on" : "") +
        '" data-theme-set="' + esc(t.id) + '" title="' + esc(t.note) + '">' + esc(t.label) + "</button>";
    }).join("");
    var langs = S.LANGUAGES.map(function (l) {
      return '<button type="button" class="rf-view' + (l.id === cfg.language ? " is-on" : "") +
        '" data-set-lang="' + esc(l.id) + '">' + esc(l.label) + "</button>";
    }).join("");
    var blocked = cfg.blocked.length ? cfg.blocked.map(function (name) {
      return [esc(name), actButton("settingsUnblock", "Unblock", { name: name })];
    }) : [["<span class='muted small'>Nobody is blocked.</span>", ""]];
    var body = '<h3 class="rf-shell-h">Theme</h3><div class="rf-views">' + themes + "</div>" +
      '<h3 class="rf-shell-h">Notifications</h3><div class="rf-toolbar"><span class="small muted">The unread badge on the Events tab.</span>' +
      actButton("settingsSet", cfg.notifications ? "Turn off" : "Turn on",
        { key: "notifications", value: cfg.notifications ? "off" : "on" }) + "</div>" +
      '<h3 class="rf-shell-h">Interface language</h3><div class="rf-views">' + langs + "</div>" +
      '<p class="small muted">The choice is saved. The screens in this build are English and this line says so.</p>' +
      '<h3 class="rf-shell-h">Blocked players</h3>' + table(["Name", ""], blocked) +
      '<div class="rf-actions">' + wrap("settings")(s) + "</div>";
    return frame({ id: "settings", title: "Settings", sub: "Skin, notifications, blocked names and language.",
      guide: "The four skins are the ones the page already carries: Record, Neon, Mint and Arcade. The notification switch only hides the unread badge; no line ever leaves the log.",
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

  function auctionScreen(s) {
    var A = RC.auction, live = A.active(s);
    var body = table(["Item", "Top bid", "Time left", ""], live.map(function (l) {
      var next = l.topBid == null ? 50 : l.topBid + 50;
      return [esc(l.name) + " × " + num(l.qty), l.topBid == null ? "no bid" : money(l.topBid) +
        (l.topBidder ? " — " + esc(l.topBidder) : ""), leftText(l.until - now()),
        actButton("auctionBid", "Bid " + money(next), { id: l.id, amount: next })];
    })) +
      '<p class="small muted">A seller holds ' + num(A.SLOTS) + " listings at once and a listing runs " +
      num(Math.round(A.DURATION / 3600000)) + " hours. There is no starting price: the first bid may be any amount from $1.</p>" +
      '<h3 class="rf-shell-h">List an item</h3><div class="rf-actions">' + wrap("auction")(s) + "</div>";
    return frame({ id: "auction", title: "Auction", sub: "Live listings, the top bid and the clock.",
      guide: "List an item with no starting price and let the bids find it. A rival may bid too, so the top bid can move while you watch.",
      links: [{ route: "bazaar", label: "Bazaar" }, { route: "items", label: "Items" }] }, body);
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
      '<p class="small muted">The inbox is filled from the rivals on this save, because there are no human players yet. A blocked name cannot be written to.</p>';
    return frame({ id: "messages", title: "Messages", sub: "Inbox, sent, and the four kinds of letter.",
      guide: "Write a normal letter, a faction newsletter, a company newsletter or an anonymous one. A newsletter needs the faction or the company it speaks for, and an anonymous letter hides the sender.",
      links: [{ route: "settings", label: "Settings" }, { route: "profile", label: "Profile" }] }, body);
  }

  var forumSection = null;
  var forumThread = null;

  function forumScreen(s) {
    var F = RC.forum;
    F.seed(s);
    var links = [{ route: "friends", label: "Friends" }, { route: "invites", label: "Invites" }];
    if (forumThread) {
      var th = F.thread(s, forumThread);
      if (th) {
        var rep = F.replies(th);
        var sec = F.sectionById(th.section);
        var threadBody = '<div class="rf-toolbar"><span class="small muted">' + esc(sec ? sec.name : "") +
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
          '<div class="rf-actions">' + wrap("forum")(s) + "</div>";
        return frame({ id: "forum", title: "Forum", sub: th.title,
          guide: "A reply lands on the thread at once. One vote moves the thread and its author by one karma point, and a reader may vote a thread up again.",
          links: links }, threadBody);
      }
      forumThread = null;
    }
    if (forumSection) {
      var list = F.threadsOf(s, forumSection);
      var name = (F.sectionById(forumSection) || {}).name || "";
      var rows = list.map(function (t) {
        var last = F.replies(t);
        return [esc(t.title), esc(t.author), num((t.replies || []).length), num(t.karma),
          esc(RC.events.stamp(last.length ? last[last.length - 1].at : t.at)),
          '<button type="button" class="btn btn-sm" data-forum-thread="' + esc(t.id) + '">Open</button>'];
      });
      var sectBody = '<div class="rf-toolbar"><span class="small muted">' + esc(name) + " · " + num(list.length) +
        ' threads</span><button type="button" class="btn btn-sm" data-forum-back="1">Sections</button></div>' +
        table(["Thread", "Author", "Replies", "Karma", "Last reply", ""], rows);
      return frame({ id: "forum", title: "Forum", sub: name,
        guide: "Every thread here prints its reply count, its karma and the stamp of its last reply. Open a thread to read it and answer.",
        links: links }, sectBody);
    }
    var sections = F.sections(s).map(function (sec) {
      var last = sec.last ? esc(sec.last.author) + " · " + esc(RC.events.stamp(sec.last.at)) : "No thread yet";
      return [esc(sec.name) + '<div class="row-meta">' + esc(sec.note) + "</div>", num(sec.threads), last,
        '<button type="button" class="btn btn-sm" data-forum-section="' + esc(sec.id) + '">Open</button>'];
    });
    return frame({ id: "forum", title: "Forum", sub: "Sections, threads, replies and karma.",
      guide: "A section prints its thread count and the last reply in it. A thread opens on its own page with every reply, and the karma a reader can move.",
      links: links },
      table(["Section", "Threads", "Last reply", ""], sections) +
      '<h3 class="rf-shell-h">Write</h3><div class="rf-actions">' + wrap("forum")(s) + "</div>" +
      '<p class="small muted">The forum is filled from the rivals on this save, because there are no human players yet.</p>');
  }

  function friendsScreen(s) {
    var B = RC.friends;
    B.seed(s);
    var L = B.lists(s);
    var listTable = function (rows, verb) {
      return table(["Player", "Level", "State", ""], rows.map(function (r) {
        return [esc(r.name), r.level == null ? "not published" : num(r.level), esc(r.status),
          actButton(verb, "Remove", { name: r.name })];
      }));
    };
    var body = '<h3 class="rf-shell-h">Friends · ' + num(L.friends.length) + "</h3>" + listTable(L.friends, "friendRemove") +
      '<h3 class="rf-shell-h">Enemies · ' + num(L.enemies.length) + "</h3>" + listTable(L.enemies, "enemyRemove") +
      '<h3 class="rf-shell-h">Add a name</h3><div class="rf-actions">' + wrap("friends")(s) + "</div>" +
      '<p class="small muted">A name sits on one list at a time. The level and the state come from that player\'s own row on this save: Free, Hospital or Jail. The lists are filled from the rivals here, because there are no human players yet.</p>';
    return frame({ id: "friends", title: "Friends & Enemies", sub: "Two lists, the add and the remove.",
      guide: "A friend and an enemy are rows on this save, not people. A name on one list cannot sit on the other, and removing a name leaves the player on the street.",
      links: [{ route: "profile", label: "Profile" }, { route: "forum", label: "Forum" }] }, body);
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
      num(I.LEVEL) + ". The link and the reward are ours; Torn publishes no referral page this build can copy. " +
      "The sign-ups are the rivals on this save, because there are no human players yet.</p>";
    return frame({ id: "invites", title: "Invite Players", sub: "One link, its sign-ups and the reward.",
      guide: "Send the link and the page counts every player who signed up with it. When one of them reaches the reward level, the claim pays the points once.",
      links: [{ route: "friends", label: "Friends" }, { route: "forum", label: "Forum" }] }, body);
  }

  var RENDER = {
    forum: forumScreen,
    friends: friendsScreen,
    invites: inviteScreen,
    newspaper: newspaperScreen,
    bounty: bountyScreen,
    auction: auctionScreen,
    pointsmarket: pointsMarketScreen,
    messages: messagesScreen,
    citymap: citymapScreen,
    profile: profileScreen,
    hunting: huntingScreen,
    bazaar: bazaarScreen,
    museum: museumScreen,
    contests: contestsScreen,
    settings: settingsScreen,
    faction: factionScreen,
    oc: ocScreen,
    exchange: exchangeScreen,
    racing: racingScreen,
    company: companyScreen,
    travel: travelScreen,
    events: eventsScreen
  };

  var TITLES = {
    forum: ["Forum", "Sections, threads, replies and karma."],
    friends: ["Friends & Enemies", "Two lists, the add and the remove."],
    invites: ["Invite Players", "One link, its sign-ups and the reward."],
    newspaper: ["Newspaper", "The lead story, the archive, and the five tabs."],
    bounty: ["Bounty Board", "The open list, the fee, and the claim."],
    auction: ["Auction", "Live listings, the top bid and the clock."],
    pointsmarket: ["Points Market", "Buy and sell points with cash."],
    messages: ["Messages", "Inbox, sent, and the four kinds of letter."],
    citymap: ["City Map", "Every place in the rail, and every block on the map."],
    profile: ["Profile", "A player's figures, awards, bazaar and three buttons."],
    hunting: ["Hunting", "South Africa, three sessions, ten energy each."],
    bazaar: ["Bazaar", "Your stall and every player stall in the city."],
    museum: ["Museum", "Plushies, flowers and antiques for points."],
    contests: ["Contests & Events", "What is running, when, and what it pays."],
    settings: ["Settings", "Skin, notifications, blocked names and language."],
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
    if (/^<section class="rf-frame"/.test(html)) return html;
    var t = TITLES[id] || [id, ""];
    return card(t[0], t[1], html, "rift-shell-card-" + id);
  }

  /* ---------------------------------------------------------------- the mount */

  var active = null;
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
    paintHost();
    paintHeader();
    paintTitle();
    paintBadges();
    paintSkin();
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
    if (doc.body && doc.body.classList) doc.body.classList.toggle("rf-card-mode", !active && hasCard);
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
    var mark = stamp() + "|" + pageId;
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
      b.innerHTML = icon(it.icon) + "<span>" + esc(it.label) + "</span>";
      list.appendChild(b);
    });
    group.appendChild(list);
    scroll.appendChild(group);
  }

  function phoneFoot(scroll) {
    var foot = doc.createElement("div");
    foot.className = "nav-foot";
    var label = doc.createElement("span");
    label.className = "nav-foot-label";
    label.textContent = "Theme";
    foot.appendChild(label);
    var box = doc.createElement("div");
    box.className = "nav-theme";
    SKINS.forEach(function (t) {
      var b = doc.createElement("button");
      b.type = "button";
      b.setAttribute("data-sb-theme", t[0]);
      b.setAttribute("aria-pressed", "false");
      b.textContent = t[1];
      box.appendChild(b);
    });
    foot.appendChild(box);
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
    paintSkin();
  }

  /* The skin marker on the foot's four buttons follows the root's own choice. */
  function paintSkin() {
    if (!doc || !doc.documentElement) return;
    var cur = doc.documentElement.getAttribute("data-theme") || "heist";
    var btns = doc.querySelectorAll("#rift-shell-nav [data-sb-theme]");
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute("data-sb-theme") === cur;
      btns[i].className = on ? "is-on" : "";
      btns[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  /* One width, one list. A desk keeps the three groups it always had; a phone
     gets every page in the owner's three groups. A change of width rebuilds
     the list and leaves the head and the foot in place. */
  function narrowNav() {
    var w = (doc && doc.documentElement && doc.documentElement.clientWidth) || global.innerWidth || 0;
    return w <= 980;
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
    var list = doc.querySelectorAll("#rift-shell-nav .nav-item");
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
    if (!label) return;
    if (el.textContent !== label) el.textContent = label;
  }

  /* The count on the Events tab, drawn by the client, and on the Event Log tab. */
  var lastBadgePaint = -Infinity;
  function paintBadges() {
    if (!doc) return;
    lastBadgePaint = now();
    var s = state();
    if (!s) return;
    var n = tryCall(function () { return RC.events.unreadCount(s); }, 0);
    /* The notification switch hides the badge and never hides a line. */
    if (!tryCall(function () { return RC.settings.notifications(s); }, true)) n = 0;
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

    /* The foot's skin buttons press the skin layer's own control. */
    var skinBtn = t.closest("#rift-shell-nav [data-sb-theme]");
    if (skinBtn) {
      e.preventDefault();
      var pick = doc.querySelector('.sb-theme [data-theme-pick="' + skinBtn.getAttribute("data-sb-theme") + '"]');
      if (pick && pick.click) pick.click();
      paintSkin();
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
      var dest = tryCall(function () { return RC.city.openPlace(placeBtn.getAttribute("data-place")); }, null);
      if (dest && dest.screen) show(dest.screen);
      else if (dest && dest.page) openPageLabel(dest.page);
      return;
    }

    var viewBtn = t.closest("[data-city-view]");
    if (viewBtn) { e.preventDefault(); cityView = viewBtn.getAttribute("data-city-view"); paint(); return; }

    var profBtn = t.closest("[data-profile]");
    if (profBtn) {
      e.preventDefault();
      profileWho = profBtn.getAttribute("data-profile");
      if (active !== "profile") show("profile");
      else paint();
      return;
    }

    var themeBtn = t.closest("[data-theme-set]");
    if (themeBtn) {
      e.preventDefault();
      var save1 = state();
      if (save1) { tryCall(function () { RC.settings.set(save1, "theme", themeBtn.getAttribute("data-theme-set")); RC.save.save(save1); }, null); }
      lastResult = { text: "Skin saved." };
      paint();
      return;
    }

    var langBtn = t.closest("[data-set-lang]");
    if (langBtn) {
      e.preventDefault();
      var save2 = state();
      if (save2) { tryCall(function () { RC.settings.set(save2, "language", langBtn.getAttribute("data-set-lang")); RC.save.save(save2); }, null); }
      lastResult = { text: "Language saved." };
      paint();
      return;
    }

    var forumSec = t.closest("[data-forum-section]");
    if (forumSec) {
      e.preventDefault();
      forumSection = forumSec.getAttribute("data-forum-section");
      forumThread = null;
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
      forumThread = null;
      paint();
      return;
    }

    var newsBtn = t.closest("[data-news-tab]");
    if (newsBtn) { e.preventDefault(); newsTab = newsBtn.getAttribute("data-news-tab"); paint(); return; }

    var mailBtn = t.closest("[data-mail-open]");
    if (mailBtn) {
      e.preventDefault();
      mailOpen = mailBtn.getAttribute("data-mail-open");
      var box = state();
      if (box) tryCall(function () { RC.messages.read(box, mailOpen); }, null);
      paint();
      return;
    }

    var pageBtn = t.closest("[data-open-page]");
    if (pageBtn) { e.preventDefault(); openPageLabel(pageBtn.getAttribute("data-open-page")); return; }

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
  }

  function mount() {
    if (mounted || !doc) return null;
    mounted = true;
    doc.addEventListener("click", onClick, true);
    var boot = state();
    if (boot && boot.settings) tryCall(function () { RC.settings.apply(boot); }, null);
    doc.addEventListener("keydown", function (e) {
      if (!e || e.key !== "Escape" || !railOpen()) return;
      e.preventDefault();
      closeRail();
    }, true);
    sync();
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
    });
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
      "#rift-shell-page{position:relative;z-index:1;box-sizing:border-box;min-width:0;max-width:100%;}",
      "#rift-shell-page[data-rf-mode=\"page\"]{padding:14px 14px 96px;}",
      /* The frame lives beside the client's page, so hiding .content never
         hides it. The client's own page is the only thing that goes away. */
      "body.rf-shell-mode .content{display:none !important;}",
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
      "@media(max-width:900px){body.rf-rail-open #rift-shell-page{padding-bottom:52vh;}}",
      "#rift-shell-nav .nav-title{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;",
      "  color:#8d7a52;padding:4px 8px;}",
      "#rift-shell-nav .nav-item{display:flex;align-items:center;gap:9px;padding:7px 9px;",
      "  background:none;border:0;color:#cfc7b8;font:inherit;font-size:13px;text-align:left;cursor:pointer;}",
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
      ".rf-frame-link{background:none;border:0;border-bottom:1px solid rgba(138,106,34,.5);color:#8a6a22;",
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
      "    letter-spacing:.08em;text-transform:uppercase;color:#8a6a22;margin-bottom:1px;}",
      "  .rf-frame-table tbody td:empty{display:none;}",
      "  .rf-frame-table .rf-frame-acts{text-align:left;white-space:normal;}",
      "  .rf-frame-table .rf-frame-acts .btn{width:100%;}",
      "}",
      /* Long rows wrap instead of pushing their buttons out of the window. */
      ".row{flex-wrap:wrap;}",
      ".row-main{min-width:0;}",
      ".row-side{flex:0 0 auto;max-width:100%;}",
      ".rf-citymap{position:relative;height:360px;margin-bottom:12px;border:1px solid rgba(26,23,20,.2);",
      "  background:radial-gradient(circle at 50% 45%,#efe7d4,#e2d8c0);overflow:hidden;}",
      ".rf-pin{position:absolute;transform:translate(-50%,-50%);background:none;border:0;padding:0;",
      "  cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;font:inherit;}",
      ".rf-pin-dot{width:10px;height:10px;border-radius:50%;background:#a3201c;box-shadow:0 0 0 3px rgba(163,32,28,.18);}",
      ".rf-pin-name{font-size:10px;letter-spacing:.04em;color:#1a1714;background:rgba(244,239,226,.85);",
      "  padding:0 3px;white-space:nowrap;}",
      ".rf-pin:hover .rf-pin-dot{background:#8a6a22;}",
      ".rf-views{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;}",
      ".rf-view{border:1px solid rgba(138,106,34,.4);background:transparent;color:#4b4234;font:inherit;",
      "  font-size:11.5px;letter-spacing:.05em;text-transform:uppercase;padding:5px 9px;cursor:pointer;}",
      ".rf-view.is-on{background:#1a1714;color:#f1e9d8;border-color:#1a1714;}",
      ".rf-profile-top{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;}",
      ".rf-profile-top>div{flex:1 1 320px;min-width:0;}",
      ".rf-profile-picks{display:flex;flex-wrap:wrap;gap:6px;}",
      ".rf-museum-lock{padding:8px 10px;border-left:3px solid #a3201c;background:rgba(163,32,28,.08);",
      "  color:#5c1a18;font-size:12.5px;}",
      ".rf-invite{display:flex;flex-direction:column;gap:4px;padding:8px 10px;margin:0 0 10px;",
      "  border:1px solid rgba(26,23,20,.2);background:rgba(26,23,20,.04);}",
      ".rf-invite-link{font-size:12.5px;color:#1a1714;word-break:break-all;}",
      ".rf-story{border-left:3px solid #a3201c;padding:6px 12px;margin:0 0 10px;background:rgba(163,32,28,.04);}",
      ".rf-story h3{margin:0 0 4px;font-family:'Barlow Condensed',sans-serif;font-size:18px;letter-spacing:.03em;}",
      ".rf-story p{margin:0 0 6px;font-size:13px;line-height:1.5;}",
      ".rf-story-meta{margin:0 0 6px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#8a6a22;}",
      ".rf-cartoon{margin:0;padding:10px;border:1px solid rgba(26,23,20,.2);background:#f4efe2;}",
      ".rf-cartoon svg{display:block;width:100%;max-width:360px;height:auto;margin:0 auto 6px;}",
      ".rf-cartoon figcaption{font-size:12.5px;color:#4b4234;text-align:center;}",
      "@media(max-width:900px){.rf-frame-head{flex-direction:column;}.rf-frame-links{justify-content:flex-start;}",
      "  .rf-citymap{height:280px;}}",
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
