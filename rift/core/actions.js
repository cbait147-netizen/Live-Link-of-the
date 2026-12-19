/* M4 - core/actions.js
 *
 * The one door every button in the city knocks on. A screen never calls a
 * system directly: it posts { a: "train" } and reads the answer, so the
 * hospital gate, a save and a refusal all happen in one place.
 *
 * Owns:  register, has, list, hospitalBlocked, apply.
 * Needs: RC.util, RC.env, RC.save.
 * Exposes: RC.actions. Each system registers its own verbs, so this file
 *          never names a system and stays small as the city grows.
 *
 * The hospital rule (issue #64, Torn's list; issue #69 part 8): while
 * player.hospitalUntil is in the future Bank, Points Market, Properties, Job,
 * Museum, Gym and Bazaar refuse with "This area is unavailable while you're in
 * hospital.", and Racing and the Travel Agency refuse with "This page is not
 * available while in hospital.". Casino has no verbs left after #65. Items,
 * Item Market, Education, Newspaper and the Hospital list stay open. There is
 * no busy gate: this build has no persistent live fight or timed job/crime
 * state to lock the city with, so the dead gate and its exception list were
 * removed issue #64.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var verbs = {};

  var HOSPITAL_MESSAGE = "This area is unavailable while you're in hospital.";
  var HOSPITAL_PAGE_MESSAGE = "This page is not available while in hospital.";
  var HOSPITAL_AREAS = {
    gym: ["train", "trainMax", "buyGym"],
    bank: ["bankDeposit", "bankWithdraw", "bankTransfer", "bankInvest", "bankDivest"],
    pointsMarket: ["pointsPost", "pointsFill", "pointsCancel"],
    properties: ["buyProperty", "sellProperty", "moveIn", "rentOffer", "rentAccept",
      "rentFromBot", "rentToBot", "rentCancel"],
    job: ["interview", "jobInterview", "takeJob", "quitJob", "promote", "jobSpecial"],
    museum: ["museumExchange", "museumSet"],
    racing: ["raceLicense", "buyRacingLicense", "raceBuyCar", "raceNameCar", "raceEnlist",
      "raceUnenlist", "raceTune", "raceStartOfficial", "raceResolve", "raceStartCustom",
      "raceJoinCustom", "raceStartCustomRun", "raceWithdrawCustom", "raceCancelCustom",
      "raceClaimCheque", "raceBuyPoints", "raceRandomCar", "race"],
    travelAgency: ["fly", "travelReturn", "buyBusinessTicket", "setPilot"]
  };
  var HOSPITAL_BLOCKED = {};
  Object.keys(HOSPITAL_AREAS).forEach(function (area) {
    HOSPITAL_AREAS[area].forEach(function (name) { HOSPITAL_BLOCKED[name] = area; });
  });

  function register(name, fn) {
    if (typeof fn !== "function") throw new util.Fail("action " + name + " needs a function");
    verbs[name] = fn;
    return fn;
  }

  function has(name) { return !!verbs[name]; }

  function list() {
    var out = [], k;
    for (k in verbs) if (Object.prototype.hasOwnProperty.call(verbs, k)) out.push(k);
    return out.sort();
  }

  /* Returns Torn's sentence when the action belongs to a closed area and the
     player is still in hospital, otherwise null. */
  function hospitalBlocked(s, name) {
    var area = HOSPITAL_BLOCKED[name];
    if (!area || !s || !s.player) return null;
    if (!((s.player.hospitalUntil || 0) > RC.env.now())) return null;
    return area === "racing" || area === "travelAgency" ? HOSPITAL_PAGE_MESSAGE : HOSPITAL_MESSAGE;
  }

  /* apply(s, body) -> { ok, ... }
     A refusal is a value, not a thrown error, so a card can print it. A thrown
     Fail is caught and turned into the same shape with its message kept. */
  /* The screen sends a row id in `id`; a system names the same field after
     what it accepts. This is the one place the two names meet. */
  var ID_ALIAS = { enroll: "course", buyProperty: "property" };

  /* Issue #95: every successful verb answers with the sentence a player reads
     in the card. The figures are the fields the verb already returned; when a
     verb keeps its own lines (crime, targets, staff review) those are kept. */
  function money(n) { return "$" + Math.round(Number(n) || 0).toLocaleString("en-US"); }
  function cap(v) { v = String(v == null ? "" : v); return v.charAt(0).toUpperCase() + v.slice(1); }
  function statName(v) { return cap(v || "stat"); }
  function itemName(id) {
    var key = String(id == null ? "" : id);
    try {
      if (RC.items && RC.items.itemById) { var it = RC.items.itemById(key); if (it && it.name) return it.name; }
    } catch (e) {}
    try {
      if (RC.shops && RC.shops.source && RC.shops.source[key] && RC.shops.source[key].name) return RC.shops.source[key].name;
    } catch (e2) {}
    try {
      if (RC.gear) {
        var w = RC.gear.weaponById && RC.gear.weaponById(key); if (w && w.name) return w.name;
        var a = RC.gear.armorById && RC.gear.armorById(key); if (a && a.name) return a.name;
      }
    } catch (e3) {}
    return key.replace(/_/g, " ");
  }
  function destName(id) {
    try {
      var list = (RC.travel && RC.travel.DESTS) || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
    } catch (e) {}
    return cap(String(id || "destination").replace(/_/g, " "));
  }
  function propName(id) {
    try {
      var row = RC.property && RC.property.propertyById && RC.property.propertyById(id);
      if (row && row.name) return row.name;
    } catch (e) {}
    return cap(String(id || "house").replace(/_/g, " "));
  }
  function gymNameOf(out, s) {
    if (out && out.gymName) return out.gymName;
    try {
      if (out && out.gym && RC.gym && RC.gym.byId) { var g = RC.gym.byId(out.gym); if (g && g.name) return g.name; }
      if (RC.gym && RC.gym.gymFor) { var g2 = RC.gym.gymFor(s, out && out.stat || "strength"); if (g2 && g2.name) return g2.name; }
    } catch (e) {}
    return "your gym";
  }
  function courseName(id) {
    try { if (RC.education && RC.education.courseById) { var c = RC.education.courseById(id); if (c && c.name) return c.name; } } catch (e) {}
    return String(id || "the course").toUpperCase();
  }
  function ladderName(id) {
    try {
      var list = (RC.jobs && RC.jobs.JOB_LADDERS) || [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
    } catch (e) {}
    return cap(String(id || "job").replace(/_/g, " "));
  }
  function stockName(id) {
    try {
      if (RC.exchange && RC.exchange.STOCKS) {
        var list = RC.exchange.STOCKS, i;
        if (!Array.isArray(list)) list = Object.keys(list).map(function (k) { return list[k]; });
        for (i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i].ticker || list[i].name || id;
      }
    } catch (e) {}
    return cap(String(id || "stock"));
  }
  function useLine(out, body) {
    var name = (out && out.name) || itemName(out && (out.item || body && (body.item || body.id)));
    if (!out) out = {};
    if (out.heal != null) {
      return "You used a " + name + " and restored " + out.heal + " life" +
        (out.hospitalCleared ? ". You are out of hospital." : ".");
    }
    if (out.energy != null || out.nerve != null || out.happy != null) {
      var bits = [];
      if (out.energy != null) bits.push("+" + Math.round(Number(out.energy) || 0) + " energy");
      if (out.nerve != null) bits.push("+" + Math.round(Number(out.nerve) || 0) + " nerve");
      if (out.happy != null) bits.push("+" + Math.round(Number(out.happy) || 0) + " happiness");
      return "You used a " + name + ". " + bits.join(", ") + ".";
    }
    if (out.book) return "You started reading " + itemName(out.book) + ".";
    if (out.pack) {
      var items = out.items ? Object.keys(out.items) : [];
      return "You opened " + itemName(out.pack) + (items.length ? " and found " + items.map(function (k) { return out.items[k] + " × " + itemName(k); }).join(", ") : "") + ".";
    }
    if (out.equipped || out.slot) return "You equipped the " + name + ".";
    if (out.smoke) return "You loaded the " + name + ".";
    return "You used the " + name + ".";
  }
  function jobSpecialLine(o) {
    var kind = o.kind || "";
    var base = "You used " + (kind || "a job") + " special";
    if (o.cost) base += " for " + o.cost + " job points";
    if (o.money != null) return base + " and received " + money(o.money) + ". You have " + (o.points || 0) + " job points left.";
    if (o.stat && o.amount != null) return base + ". " + statName(o.stat) + " +" + o.amount + ". You have " + (o.points || 0) + " job points left.";
    if (o.item) return base + " and received " + (o.qty || 1) + " × " + itemName(o.item) + ". You have " + (o.points || 0) + " job points left.";
    if (o.weapon) return base + " and received a " + itemName(o.weapon) + ". You have " + (o.points || 0) + " job points left.";
    if (o.nerve != null) return base + ". Nerve +" + o.nerve + ". You have " + (o.points || 0) + " job points left.";
    if (o.skill) return base + ". " + cap(o.skill) + " skill +1. You have " + (o.points || 0) + " job points left.";
    return base + ". You have " + (o.points || 0) + " job points left.";
  }
  function shopLine(o, body) {
    return "You bought " + (o.qty || 1) + " × " + itemName(o.item || body && (body.item || body.id)) +
      (o.total != null ? " for " + money(o.total) : o.cost != null ? " for " + money(o.cost) : "") + ".";
  }
  var REPLIES = {
    /* --- core and city shops --- */
    buy: function (o, b) { return shopLine(o, b); },
    buyAbroad: function (o) { return "You bought " + (o.qty || 1) + " × " + itemName(o.item || o.name) + " in " + destName(o.dest) + " for " + money(o.total) + ". Your bag holds " + (o.slots || 0) + "."; },
    sellAbroad: function (o) { return "You sold " + (o.qty || 1) + " × " + itemName(o.item || o.name) + " in " + destName(o.dest) + " for " + money(o.gross) + "."; },
    pawn: function (o) { return "You sold " + (o.qty || 1) + " " + itemName(o.item) + " to the pawn shop for " + money(o.gross) + "."; },
    list: function (o) { return "You listed " + (o.qty || 1) + " × " + itemName(o.item) + " at " + money(o.unitPrice) + " each."; },
    listItem: function (o, b) { return "You listed " + (b.qty || 1) + " × " + itemName(b.id) + " at " + money(b.price) + " each."; },
    cancelListing: function () { return "You cancelled the listing and the items went back to your bag."; },
    buyListing: function (o) { return "You bought " + (o.qty || 1) + " × " + itemName(o.item) + " from the market for " + money(o.cost || o.total) + "."; },
    placeBuy: function (o, b) { return "You bought " + (o.qty || 1) + " × " + itemName(o.item) + (o.place ? " at " + cap(String(o.place).replace(/_/g, " ")) : "") + " for " + money(o.total) + "."; },
    placeSell: function (o) { return "You sold " + (o.qty || 1) + " × " + itemName(o.item) + " for " + money(o.gross) + "."; },
    placeNote: function (o, b) { return "You read the notice at " + cap(String(b.place || "the place").replace(/_/g, " ")) + "."; },
    sell: function (o, b) { return "You sold " + (b.qty || 1) + " × " + itemName(b.id) + " for " + money(o.cash) + "."; },
    buyGym: function (o) { return "You bought the " + gymNameOf(o) + " membership for " + money(o.cost) + "."; },
    buyProperty: function (o) { return "You bought the " + propName(o.property) + " for " + money(o.cost) + ". You own " + (o.owned || 1) + " house" + (o.owned === 1 ? "" : "s") + "."; },
    sellProperty: function (o) { return "You sold the " + propName(o.sold) + " for " + money(o.value) + (o.deducted ? " after " + money(o.deducted) + " of unpaid upkeep" : "") + "."; },
    moveIn: function (o) { return o.moved === false ? "You already live in the " + propName(o.residence) + "." : "You moved into the " + propName(o.residence) + "."; },
    enroll: function (o) { return "You enrolled in " + courseName(o.course) + " for " + o.days + " days."; },
    rentOffer: function (o) { var r = o.offer || {}; return "You offered to rent the " + propName(r.propertyId) + " for " + money(r.price) + " over " + (r.days || 0) + " days."; },
    rentAccept: function (o) { var c = o.contract || {}; return "You signed the lease on the " + propName(c.propertyId) + " for " + money(c.price) + "."; },
    rentFromBot: function (o) { var c = o.contract || {}; return "You rented the " + propName(c.propertyId) + " for " + money(c.price) + " over the lease term."; },
    rentToBot: function (o) { var c = o.contract || {}; return "You let the " + propName(c.propertyId) + " for " + money(c.price) + "."; },

    /* --- bars, points and items --- */
    train: function (o, b, s) {
      var sessions = Math.max(1, o.sessions || 1);
      var happy = o.happinessSpent != null ? o.happinessSpent : (o.happy || 0);
      return "You trained " + (sessions > 1 ? sessions + " sessions " : "") + "at " + gymNameOf(o, s) + ". " +
        statName(o.stat) + " +" + o.gain + ". Energy -" + ((o.energy || 0) * sessions) + ", happiness -" + happy + ".";
    },
    trainMax: function (o, b, s) {
      var sessions = Math.max(1, o.sessions || 1);
      return "You trained " + sessions + " sessions at " + gymNameOf(o, s) + ". " +
        statName(o.stat) + " +" + o.gain + ". Energy -" + ((o.energy || 0) * sessions) +
        ", happiness -" + (o.happinessSpent != null ? o.happinessSpent : 0) + ".";
    },
    use: function (o, b) { return useLine(o, b); },
    useItem: function (o, b) { return useLine(o, b); },
    hospitalUse: function (o, b) { return useLine(o, b); },
    equipItem: function (o, b) { return "You equipped the " + itemName(b.id) + "."; },
    hospitalEarlyDischarge: function () { return "You left the hospital early. There is no medicine and no cooldown."; },
    hospitalRevive: function (o) { return "You revived " + (o.target || "the patient") + " for " + (o.energy || 0) + " energy."; },
    refill: function (o) {
      var cost = (RC.points && RC.points.POINT_COST && RC.points.POINT_COST["refill" + cap(o.which || "energy")]) || 0;
      return "You refilled your " + (o.which || "energy") + " bar for " + cost + " points. You have " + (o.points || 0) + " points left.";
    },
    buyMerit: function (o) {
      var cost = (RC.points && RC.points.POINT_COST && RC.points.POINT_COST.merit) || 300;
      return "You bought one merit for " + cost + " points. You have " + (o.merits || 0) + " merit" + (o.merits === 1 ? "" : "s") + ".";
    },
    resetMerits: function (o) {
      return (o.free ? "You reset your merits for free." : "You reset your merits for " + (o.cost || 0) + " points.") +
        " You have " + (o.merits || 0) + " merits to spend; the next reset costs " + (o.nextCost || 0) + " points.";
    },
    spendMerit: function (o) { return "You upgraded " + cap(String(o.merit || "").replace(/_/g, " ")) + " to rank " + (o.level || 1) + " for " + (o.cost || 0) + " merit" + (o.cost === 1 ? "" : "s") + "."; },
    buyMeritUpgrade: function (o) { return "You upgraded " + cap(String(o.merit || "").replace(/_/g, " ")) + " to rank " + (o.level || 1) + " for " + (o.cost || 0) + " merit" + (o.cost === 1 ? "" : "s") + "."; },
    meritResetStep: function (o) { return o.confirmAgain ? "Your merit reset is armed. Press again within one minute to confirm." : (o.free ? "You reset your merits for free. You have " + (o.merits || 0) + " merits." : "You reset your merits for " + (o.cost || 0) + " points. You have " + (o.merits || 0) + " merits."); },
    pointsPost: function (o) { return "You posted a " + o.side + " order for " + (o.qty || 0) + " points at " + money(o.price) + " each."; },
    pointsFill: function (o) { return "You filled " + (o.qty || 0) + " points at " + money(o.price) + " each for " + money(o.cost) + "."; },
    pointsCancel: function (o) { return "You cancelled your order for " + (o.qty || 0) + " points."; },

    /* --- travel and abroad --- */
    fly: function (o) {
      var line = "You flew to " + destName(o.to) + " for " + (o.cost ? money(o.cost) : "free") + ". You land in " + (o.minutes || 0) + " minutes.";
      return line;
    },
    travelReturn: function (o) { return "You flew home from " + destName(o.from) + " for " + (o.cost ? money(o.cost) : "free") + ". You land in " + (o.minutes || 0) + " minutes."; },
    buyBusinessTicket: function (o) { return "You bought a Business Class Ticket for " + (o.cost || 1) + " job point. You have " + (o.points || 0) + " job points left."; },
    caymanDeposit: function (o, b) { return "You deposited " + money(b.amount) + " in Cayman. Your account holds " + money(o.balance) + "."; },
    caymanWithdraw: function (o, b) { return "You withdrew " + money(b.amount) + " from Cayman. Your account holds " + money(o.balance) + "."; },
    rehab: function (o) { return "You paid " + money(o.cost) + " for rehabilitation. Addiction fell by " + (o.removed || 0) + "; happiness is " + Math.round(o.happiness || 0) + "."; },
    fortuneTeller: function (o) { return "You paid " + money(o.cost) + " to the fortune teller. Level " + (o.level || 1) + " progress is " + (o.percent || 0) + "%."; },
    hunt: function (o) { return "You hunted for " + (o.energy || 0) + " energy and " + money(o.cost) + ". You earned " + money(o.earned) + " and skinning skill is " + (o.skill != null ? o.skill : 0) + "."; },
    setPilot: function (o) { return o.pilot === false ? "You dismissed the pilot." : "You hired the pilot; airstrip flights are now free."; },
    openPackAbroad: function (o) { return o.abroad === false ? "You are not abroad, so the pack stayed shut." : "You opened " + itemName(o.pack) + " abroad."; },
    reviveAbroad: function () { return "You paid for a revive abroad and left the hospital."; },
    useMedicineAbroad: function (o) { return "You used " + itemName(o.item) + " abroad and cut " + Math.round((o.cutMs || 0) / 60000) + " minutes from your hospital stay."; },
    sendMedicine: function (o) { return "You sent " + itemName(o.item) + " to " + (o.to || "the patient") + ", cutting " + Math.round((o.cutMs || 0) / 60000) + " minutes from their stay."; },
    sendAbroad: function (o) { var bits = []; if (o.cash) bits.push(money(o.cash)); if (o.item) bits.push((o.qty || 1) + " × " + itemName(o.item)); return "You sent " + (bits.join(" and ") || "nothing") + " abroad."; },
    sendFruitcake: function (o) { return "You sent a Special Fruitcake to " + (o.to || "the prisoner") + ". " + (o.success ? "They escaped from jail." : "They stayed in their cell."); },
    craftSpecialFruitcake: function (o) { return "You crafted " + (o.made || 1) + " Special Fruitcake."; },

    /* --- jail --- */
    jailBail: function (o) { return "You paid " + money(o.cost) + " bail and walked out of jail."; },
    jailBust: function (o, b) { return o.success ? "You busted " + (b.who || "the prisoner") + " out of jail. " + (RC.jail ? RC.jail.BUST_NERVE : 5) + " nerve spent." : "You failed to bust " + (b.who || "the prisoner") + " out and went to jail for " + Math.round((o.jailedMs || 0) / 60000) + " minutes."; },
    jailSelfBust: function (o) { return o.success ? "You busted yourself out of jail for " + (o.cost || 0) + " nerve." : "Your self bust failed; " + Math.round((o.extraMs || 0) / 60000) + " minutes were added to your sentence."; },
    lawyerCard: function () { return "You used a Lawyer's Business Card and walked out of jail. Booster cooldown rose by 60 minutes."; },
    trialLawyer: function (o) { return "You used your Trial Lawyer special and walked out of jail. You have " + (o.points || 0) + " job points left."; },

    /* --- loans, dump, docks --- */
    dumpSearch: function (o) { return "You searched the dump for 5 energy and found " + itemName(o.name || o.item) + ". Energy is now " + Math.round(o.energy || 0) + "."; },
    dumpTrash: function (o) { return "You trashed " + (o.qty || 1) + " × " + itemName(o.item) + " in the dump."; },
    loanBorrow: function (o, b) { return "You borrowed " + money(b.amount) + " from Duke. Your balance is " + money(o.principal) + " and cash is " + money(o.cash) + "."; },
    loanRepay: function (o) { return "You paid Duke " + money(o.paid) + ". You still owe " + money((o.principal || 0) + (o.fees || 0)) + "."; },
    dockBuy: function (o) { return "You bought the " + (o.car && o.car.name || "car") + " at the Docks for " + money(o.cost) + "."; },
    dockSell: function (o) { return "You sold the car at the Docks for " + money(o.gross) + "."; },

    /* --- jobs and education --- */
    interview: function (o) { return "You passed the " + ladderName(o.ladder) + " interview."; },
    jobInterview: function (o) { return "You passed the " + ladderName(o.ladder) + " interview."; },
    takeJob: function (o) { return "You took the " + (o.position || "new") + " job at " + ladderName(o.ladder) + ". You have " + (o.points || 0) + " job points."; },
    quitJob: function (o) { return "You left your job" + (o.left ? " as " + o.left : "") + "."; },
    promote: function (o) { return "You were promoted to " + (o.position || "the next rank") + ". You have " + (o.points || 0) + " job points left."; },
    jobSpecial: jobSpecialLine,

    /* --- companies --- */
    companyReport: function () { return "You opened today's company report."; },
    companyTrain: function (o) { return "You trained " + (o.employee || "the employee") + ": " + statName(o.primary) + " +" + ((o.gave && o.gave[0]) || 0) + ", " + statName(o.secondary) + " +" + ((o.gave && o.gave[1]) || 0) + "."; },
    companyWage: function (o) { return "You set the wage to " + money(o.wage) + "."; },
    companySpecial: function (o) { return "You used " + (o.special || "the company special") + " for " + (o.cost || 0) + " company points. " + cap(o.granted || "effect") + " " + (o.gained != null ? o.gained : "") + ". You have " + (o.points || 0) + " company points left."; },
    companyUpgrade: function (o) { return "You upgraded the " + cap(String(o.kind || "company").replace(/_/g, " ")) + " to stage " + (o.stage || 1) + " for " + money(o.price) + ". The company holds " + money(o.balance) + "."; },
    companyApply: function (o) { return "You applied for " + (o.position || "a position") + " at " + (o.company || "the company") + "."; },
    companyAccept: function (o) { return "You hired " + (o.name || "the applicant") + " as " + (o.position || "staff") + "."; },
    companyDecline: function (o) { return "You declined the application from " + (o.declined || "the applicant") + "."; },
    companyQuit: function (o) { return (o.name || "The employee") + " left the company. " + (o.seats != null ? o.seats : 0) + " seats remain."; },
    companyDeposit: function (o) { return "You deposited " + money(o.deposited) + " into the company. The vault holds " + money(o.balance) + "."; },
    companyWithdraw: function (o) { return "You withdrew " + money(o.withdrawn) + " from the company. The vault holds " + money(o.balance) + "."; },
    companyOrderStock: function (o) { return "You ordered " + (o.qty || 0) + " × " + itemName(o.item) + " for " + money(o.paid) + ". Stock is now " + (o.stock || 0) + "."; },
    companySetPrice: function (o) { return "You set the price of " + itemName(o.item) + " to " + money(o.price) + " (recommended " + money(o.rrp) + ")."; },
    companyFound: function (o) { return "You founded " + (o.name || "the company") + " for " + money(o.cost) + "."; },
    companySellToSystem: function (o) { return "You sold the company for " + money(o.amount) + ". Your cash is " + money(o.cash) + "."; },

    /* --- factions --- */
    factionCreate: function (o) { return "You founded " + (o.name || "the faction") + " for " + money(o.cost) + " and " + (o.respect || 0) + " respect."; },
    factionUpgrade: function (o) { return "You bought the " + cap(String(o.upgrade || "faction upgrade").replace(/_/g, " ")) + ". You have " + (o.respect || 0) + " respect left."; },
    factionApply: function (o) { return "You applied to the faction. You have " + (o.pending || 1) + " pending application" + (o.pending === 1 ? "" : "s") + "."; },
    factionAccept: function (o) { return "You accepted " + (o.name || "the applicant") + " into the faction. " + (o.seats || 0) + " seats are filled."; },
    factionDecline: function (o) { return "You declined the application from " + (o.declined || "the applicant") + "."; },
    factionWithdraw: function (o) { return "You withdrew your faction application."; },
    factionLeave: function (o) { return "You left the faction. " + (o.members != null ? o.members : 0) + " members remain."; },
    factionDelete: function (o) { return "You deleted the faction."; },
    factionBranch: function (o) { return "You opened branch slot " + (o.slot || 0) + " for " + (o.cost || 0) + " respect. You have " + (o.respect || 0) + " respect left."; },
    factionBranchUnset: function (o) { return "You cleared branch slot " + (o.slot || 0) + ". " + (o.branches != null ? o.branches : 0) + " branches remain."; },
    factionArmoryAdd: function (o) { return "You added " + itemName(o.item) + " to the armory; it holds " + (o.qty || 0) + " of that item and " + (o.total || 0) + " items in total."; },
    factionArmoryPoints: function (o) { return "You deposited " + (o.deposited || 0) + " points into the armory. It holds " + (o.points || 0) + " points; you have " + (o.held || 0) + " left."; },
    factionHit: function (o) { return "You completed the faction hit for " + (o.respect != null ? o.respect : 0) + " respect and " + money(o.cash != null ? o.cash : 0) + "."; },
    factionOcGenerate: function (o) { return "Your faction planned an organized crime for " + (o.members || 0) + " members. You have " + (o.scope || 0) + " scope left."; },
    factionOcJoin: function (o) { return "You took the " + cap(o.role || "role") + " role in the organized crime. " + (o.filled || 0) + " roles are filled."; },
    factionOcLeave: function (o) { return "You left your role in the organized crime" + (o.effect === "lost" ? "; the plan is paused." : o.to ? "; the plan moved to the " + cap(o.to) + " role." : "."); },
    factionOcExecute: function (o) { return "The organized crime " + (o.success ? "succeeded" : "failed") + " with a " + (o.chance || 0) + "% chance." + (o.reward && o.reward.money ? " The faction received " + money(o.reward.money) + "." : ""); },
    factionOcSplit: function (o) { return "You set the faction cut to " + (o.split || 0) + "%."; },

    /* --- stocks, racing, auctions, bazaar, museum --- */
    marketTicker: function (o) { return "You bought the Stock Ticker for " + (o.cost || 50) + " points. You have " + (o.points || 0) + " points left."; },
    marketBuy: function (o) { return "You bought block " + (o.block || 1) + " of " + stockName(o.stock) + ": " + (o.shares || 0) + " shares at " + money(o.price) + " for " + money(o.cost) + "."; },
    marketSell: function (o) { return "You sold " + (o.qty || 0) + " shares of " + stockName(o.stock) + " at " + money(o.price) + " for " + money(o.proceeds) + ". " + (o.pl >= 0 ? "Profit " : "Loss ") + money(Math.abs(o.pl || 0)) + "."; },
    marketCollect: function (o) { return "You collected the payout for " + stockName(o.stock) + " from " + (o.blocks || 0) + " block" + (o.blocks === 1 ? "" : "s") + "."; },
    stock: function (o, b) { return b && (b.qty != null || b.side === "sell") ? REPLIES.marketSell(o, b) : REPLIES.marketBuy(o, b); },
    stockBuy: function (o) { return "You bought " + (o.qty || 0) + " " + String(o.id || "").toUpperCase() + " at " + money(o.price) + ". Cost " + money(o.total) + ", fee " + money(o.fee) + "."; },
    stockSell: function (o) { return "You sold " + (o.qty || 0) + " " + String(o.id || "").toUpperCase() + " at " + money(o.price) + " and banked " + money(o.net) + "."; },
    raceLicense: function (o) { return "You bought the racing licence for " + (o.cost || 50) + " points. You have " + (o.points || 0) + " points left."; },
    buyRacingLicense: function (o) { return "You bought the racing licence for " + (o.cost || 50) + " points. You have " + (o.points || 0) + " points left."; },
    raceBuyCar: function (o) { return "You bought the " + (o.car && o.car.name || "car") + " for " + money(o.cost) + "."; },
    raceNameCar: function (o) { return "You named your car " + (o.name || "") + "."; },
    raceEnlist: function (o) { return "You enlisted " + (o.name || "your car") + " in class " + (o.class || o.cls || "") + "."; },
    raceUnenlist: function (o) { return "You unenlisted your car and removed " + (o.count || 0) + " tuning part" + (o.count === 1 ? "" : "s") + "."; },
    raceTune: function (o) { return "You fitted " + (o.name || "the tuning part") + " for " + money(o.cash) + " and " + (o.points || 0) + " racing points."; },
    raceStartOfficial: function (o) { var r = o.race || {}; return "You entered the race at " + (r.trackName || "the track") + " in class " + (r.cls || "") + "."; },
    race: function (o) { return REPLIES.raceStartOfficial(o); },
    raceResolve: function (o) { return "You finished " + (o.place ? "place " + o.place : "the race") + " and earned " + (o.points || 0) + " racing points."; },
    raceStartCustom: function (o) { return "You created a custom race for " + money(o.bet) + " with " + ((o.race && o.race.entries) || 1) + " entrant" + (((o.race && o.race.entries) || 1) === 1 ? "" : "s") + "."; },
    raceJoinCustom: function (o) { return "You joined the custom race. " + (o.entries || 0) + " of " + (o.drivers || 0) + " drivers are in."; },
    raceStartCustomRun: function (o) { return "You started the custom race with " + (o.entries || 0) + " drivers."; },
    raceWithdrawCustom: function (o) { return "You withdrew from the custom race; your " + money((o.cheque && o.cheque.amount) || 0) + " bet is a cheque."; },
    raceCancelCustom: function (o) { return "You cancelled the custom race and refunded " + (o.refunded || 0) + " entrants for " + money(o.total) + " total."; },
    raceClaimCheque: function (o) { return "You cashed the cheque for " + money(o.amount) + ". Your cash is " + money(o.cash) + "."; },
    raceBuyPoints: function (o) { return "You bought " + (o.points || 0) + " racing points. You hold " + (o.held || 0) + "."; },
    raceRandomCar: function (o) { return "You received the " + (o.name || "car") + " for 10 job points."; },
    auctionList: function (o) { return "You listed " + (o.qty || 1) + " × " + itemName(o.item) + " in the auction."; },
    auctionBid: function (o) { return "You bid " + money(o.topBid) + " on the auction."; },
    bazaarOpenStall: function (o) { return "You opened your bazaar for " + (o.cost || 250) + " points."; },
    bazaarClose: function () { return "You closed your bazaar."; },
    bazaarReopen: function () { return "You reopened your bazaar."; },
    bazaarList: function (o) { return "You listed " + (o.qty || 1) + " × " + itemName(o.item) + " at " + money(o.price) + " each."; },
    bazaarRemove: function (o) { return "You removed " + (o.qty || 1) + " × " + itemName(o.item) + " from your bazaar."; },
    bazaarBuy: function (o) { return "You bought " + (o.qty || 1) + " × " + itemName(o.item) + " for " + money(o.cost) + "."; },
    museumExchange: function (o) { return "The museum bought " + (o.sets || 1) + " set" + (o.sets === 1 ? "" : "s") + " for " + (o.points || 0) + " points."; },
    bountyPost: function (o) { return "You posted a " + money(o.amount) + " bounty on " + (o.target || "the target") + " with a " + money(o.fee) + " fee."; },
    bountyClaim: function (o) { return "You claimed the " + money(o.amount) + " bounty on " + (o.target || "the target") + "."; },

    /* --- missions, books, messages, community --- */
    accept: function (o) { return "You accepted the contract" + (o.contract ? " " + o.contract : "") + " with " + (o.agent || "the agent") + "."; },
    completeMission: function (o) { return o.left ? "You finished the last contract available." : "You completed the contract and received " + (o.credits || 0) + " credits and " + money(o.money) + "."; },
    decline: function (o) { return "You declined the contract."; },
    buyReward: function (o) { return "You bought " + (o.qty || 1) + " × " + itemName(o.item) + " for " + (o.price || 0) + " credits. You have " + (o.credits || 0) + " credits left."; },
    collectFind: function (o) { return "You collected " + itemName(o.item || o.book || o.special) + " from the city map."; },
    claimPrize: function (o) { return o.line || "You claimed your prize."; },
    profileMessage: function (o) { return "You sent a message to " + (o.to || "the player") + "."; },
    profileBounty: function (o) { return "You posted a " + money(o.amount) + " bounty on " + (o.target || "the player") + "."; },
    forumReply: function () { return "You posted your reply on the forum thread."; },
    forumVote: function (o) { return "You voted on the thread. Its karma is now " + (o.karma || 0) + "."; },
    forumNewThread: function (o, b) { return "You started the thread \"" + String(b.title || "new thread").slice(0, 80) + "\"."; },
    friendAdd: function (o) { return "You added " + (o.name || "the player") + " to your friends list."; },
    friendRemove: function (o) { return "You removed " + (o.name || "the player") + " from your friends list."; },
    enemyAdd: function (o) { return "You added " + (o.name || "the player") + " to your enemies list."; },
    enemyRemove: function (o) { return "You removed " + (o.name || "the player") + " from your enemies list."; },
    inviteClaim: function (o) { return "You claimed the invite reward from " + (o.name || "your invite") + ": " + (o.points || 0) + " points."; },
    mailSend: function (o) { return "You sent a letter to " + (o.to || "the player") + "."; },
    mailRead: function () { return "You opened the letter."; },
    rulesAccept: function () { return "You accepted the city rules."; },
    staffReview: function (o) { return (o.lines && o.lines[0]) || "You saved the staff review."; },
    chronicleRead: function (o) { return "You read the chronicle" + (o.first ? " for the first time." : " again."); },
    crime: function (o) { return (o.lines && o.lines[0]) || "You committed the crime."; },
    rentCancel: function () { return "A lease cannot be cancelled after it is accepted."; },
    targetAdd: function (o) { return (o.lines && o.lines[0]) || "Target added."; },
    targetRemove: function (o) { return (o.lines && o.lines[0]) || "Target removed."; },
    settingsGeneral: function () { return "You saved your general settings."; },
    settingsAttack: function () { return "You saved your attack settings."; },
    settingsGender: function (o) { return "You set your gender to " + (o.label || o.gender || "the chosen option") + "."; },

    /* --- shim-owned actions --- */
    rename: function (o, b) { return "Your name is now " + (b.name || "changed") + "."; },
    grantLevel: function () { return "Your level went up. You gained one merit."; },
    grantCash: function () { return "You received $100,000,000."; },
    pointsRefill: function (o) { return "You refilled your energy bar for 30 points. You have " + (o.points || 0) + " points left."; },
    museumSet: function (o) { return "The museum bought a five-piece set for " + (o.points || 0) + " points."; },
    storeBuy: function (o) { return "You bought " + itemName(o.item) + (o.qty ? " × " + o.qty : "") + " from the points store."; },
    buyBazaar: function () { return "You bought a bazaar for 250 points."; },
    finishCourse: function (o) { return "You finished " + courseName(o.id) + "."; },
    grantBust: function (o) { return "Your bust skill is now level " + (o.level || 1) + "."; },
    grantRevive: function (o) { return "Your revive skill is now level " + (o.level || 1) + "."; },
    grantMerc: function (o) { return "You received 100 Mercenary Coins. Your balance is " + (o.balance || 0) + "."; },
    refresh: function () { return "You refreshed the target list."; },
    search: function () { return "You searched the street for a target."; },
    exchangeSet: function (o) { return "You exchanged a full manifest for " + (o.coins || 0) + " Mercenary Coins. Your balance is " + (o.balance || 0) + "."; },
    buyGear: function (o) { return "You commissioned a piece for " + ((o.piece && o.piece.paid) || 0) + " Mercenary Coins. Your balance is " + (o.coins || 0) + "."; },
    sellGear: function (o) { return "You traded the piece back for " + (o.coins || 0) + " Mercenary Coins. Your balance is " + (o.balance || 0) + "."; },
    equipGear: function () { return "You changed your equipped gear."; },
    joinFaction: function (o, b) { return "You joined the faction " + (b.id || "") + "."; },
    leaveFaction: function () { return "You left your faction."; },
    bail: function () { return "You paid bail and walked out of jail."; },
    bailOut: function (o) { return "You paid " + money(o.cash) + " bail for " + (o.name || "the prisoner") + "."; },
    bust: function (o) { return o.success ? "You busted the prisoner out and earned " + money(o.cash) + "." : "Your bust failed and you went to jail for " + Math.round((o.jailedMs || 0) / 60000) + " minutes."; },
    revive: function (o) { return o.success ? "You revived " + (o.name || "the patient") + "." : "You could not revive " + (o.name || "the patient") + "; 50 energy spent."; },
    takeContract: function (o) { var c = o.contract || {}; return "You took the contract \"" + (c.name || "new contract") + "\" for " + money(c.cash) + "."; },
    claimContract: function () { return "You completed your contract."; },
    claimMission: function () { return "You claimed the mission reward."; },
    stockShort: function (o) { return "You opened a short position for " + (o.qty || 0) + " shares at " + money(o.price) + "."; },
    stockCover: function (o) { return "You bought back " + (o.qty || 0) + " shares at " + money(o.price) + "."; },
    stockCloseProfitLong: function (o) { return "You closed " + (o.closed || 0) + " long position" + (o.closed === 1 ? "" : "s") + " for " + money(o.pl) + " profit."; },
    stockCloseProfitShort: function (o) { return "You closed " + (o.closed || 0) + " short position" + (o.closed === 1 ? "" : "s") + " for " + money(o.pl) + " profit."; },
    stockOrder: function (o) { var ord = o.order || {}; return "You placed a " + String(ord.type || "stock").replace(/_/g, " ") + " order for " + (ord.qty || 0) + " shares at " + money(ord.price) + "."; },
    stockOrderCancel: function () { return "You pulled the working order."; },
    stockBot: function (o) { return o.on ? "You switched the auto-desk on." : "You switched the auto-desk off and closed its positions."; },
    bankDeposit: function (o) { return "You deposited cash. Your bank balance is " + money(o.balance) + "."; },
    bankWithdraw: function (o) { return "You withdrew cash. You now carry " + money(o.cash) + "."; },
    bankTransfer: function (o) { return "You sent " + money(o.amount) + " to " + (o.to || "the player") + " for a " + money(o.fee) + " fee."; },
    bankInvest: function (o, b) { return "You locked " + money(b.amount) + " in a deposit; it pays " + money(o.payout) + " at maturity."; },
    bankDivest: function (o) { return "You closed the holding; your bank balance is " + money(o.balance) + "."; },
    startTravel: function (o, b) { return "You booked a flight to " + destinationFallback(b.id) + "."; },
    returnHome: function () { return "You booked a flight home."; },
    attack: function (o) { return o.win ? "You won the fight and took " + money(o.cash || 0) + "." : "You lost the fight" + (o.mugged ? " and lost " + money(o.mugged) + " from your pocket." : "."); },
    fightStart: function () { return "You started a fight. Pick a lane to swing."; },
    fightTurn: function () { return "You took your turn in the fight."; },
    fightFlee: function () { return "You tried to break away from the fight."; },
    fightChoice: function (o) { return o.choice === "mug" ? "You chose to mug the target for " + money(o.cash || 0) + "." : o.choice === "hospitalize" ? "You put the target in hospital for " + Math.round((o.hospitalMs || 0) / 60000) + " minutes." : "You left the target on the street."; },
    groupOutcome: function (o) { return "Your group fight finished" + (o.win ? " in a win" : "") + "."; }
  };
  function destinationFallback(id) {
    try { var list = (RC.travel && RC.travel.DESTS) || []; for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name; } catch (e) {}
    return cap(String(id || "destination").replace(/_/g, " "));
  }
  function moneyMoved(beforeCash, s) {
    if (beforeCash == null || !s || !s.player || typeof s.player.cash !== "number") return false;
    return Math.round(beforeCash * 100) !== Math.round(s.player.cash * 100);
  }
  /* Issue #95 follow-up: a line for an action that changed the wallet names
     the balance the save now holds, not a figure computed from the action. */
  function withBalance(line, s) {
    if (!line || !s || !s.player || typeof s.player.cash !== "number") return line;
    if (/\bYou now have\b|\bYou now carry\b|\bYour cash is\b|\bcash is \$/i.test(line)) return line;
    if (!/[.!?]$/.test(line)) line += ".";
    return line + " You now have " + money(s.player.cash) + ".";
  }
  /* Issue #95 follow-up: a reply can hold several lines (a crime with a skill
     up, for one). The wallet balance still lands on the reply: the last
     non-empty line carries it, no matter how many lines came before. */
  function balanceLines(lines, s, beforeCash) {
    if (!Array.isArray(lines) || !moneyMoved(beforeCash, s)) return lines;
    for (var i = lines.length - 1; i >= 0; i--) {
      var text = String(lines[i] == null ? "" : lines[i]).trim();
      if (!text) continue;
      lines[i] = withBalance(text, s);
      break;
    }
    return lines;
  }
  function replyLines(name, out, body, s, beforeCash) {
    var f = REPLIES[name];
    if (!f) return [];
    try {
      var line = f(out || {}, body || {}, s || {});
      if (Array.isArray(line)) {
        var list = line.filter(function (x) { return String(x || "").trim() !== ""; });
        return balanceLines(list, s, beforeCash);
      }
      line = String(line == null ? "" : line).trim();
      if (!line) return [];
      if (moneyMoved(beforeCash, s)) line = withBalance(line, s);
      return [line];
    } catch (err) {
      return [];
    }
  }

  function apply(s, body) {
    var name = body && body.a;
    if (!name) return { ok: false, why: "no-action" };
    if (!has(name)) return { ok: false, why: "unknown-action", action: name };
    var alias = ID_ALIAS[name];
    if (alias && body[alias] === undefined && body.id !== undefined) body[alias] = body.id;
    var blocked = hospitalBlocked(s, name);
    if (blocked) return { ok: false, why: "hospital", message: blocked };

    var beforeCash = s && s.player && typeof s.player.cash === "number" ? s.player.cash : null;
    var out;
    try {
      out = verbs[name](s, body);
    } catch (err) {
      if (err instanceof util.Fail) return { ok: false, why: "refused", message: err.message };
      return { ok: false, why: "error", message: String(err && err.message || err) };
    }
    if (!out) out = {};
    if (out.ok === undefined) out.ok = true;
    if (out.ok) RC.save.save(s);
    out.action = name;
    var hasLines = Array.isArray(out.lines) && out.lines.some(function (x) { return String(x == null ? "" : x).trim() !== ""; });
    if (out.ok !== false) {
      if (hasLines) out.lines = balanceLines(out.lines.slice(), s, beforeCash);
      else {
        var lines = replyLines(name, out, body, s, beforeCash);
        if (lines.length) out.lines = lines;
      }
    }
    return out;
  }

  RC.actions = { register: register, has: has, list: list, hospitalBlocked: hospitalBlocked,
    HOSPITAL_MESSAGE: HOSPITAL_MESSAGE, HOSPITAL_PAGE_MESSAGE: HOSPITAL_PAGE_MESSAGE,
    HOSPITAL_AREAS: HOSPITAL_AREAS, apply: apply, replyLines: replyLines, balanceLines: balanceLines };
})(typeof window !== "undefined" ? window : globalThis);
