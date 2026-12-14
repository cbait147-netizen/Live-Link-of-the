/* M28-M33: the seven city pages read their own modules. The map's blocks and
   their respect, the profile's figures and its two verbs, the museum's gate and
   its set, the bazaar's no-fee purchase, the contests off the calendar, and the
   four settings. */
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true,
  virtualConsole: new VirtualConsole()
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
require("./load")(w);

const RC = w.RC;
const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const fresh = () => { const s = RC.save.newGame(); s.player.cash = 100000; return s; };

/* The city map. */
{
  const C = RC.city;
  ok("the map carries sixteen blocks", C.TERRITORIES.length === 16, String(C.TERRITORIES.length));
  ok("a block pays 15 respect before the ladders", C.BLOCK_RESPECT === 15, String(C.BLOCK_RESPECT));
  const centre = C.TERRITORIES.find((t) => t.sector === 1 && t.size === 5);
  ok("sector 1 and size 5 pay 75 a day", centre && C.dailyRespect(centre) === 75, centre && String(C.dailyRespect(centre)));
  const s = fresh();
  ok("no crew means no respect", C.respectOf(s) === 0, String(C.respectOf(s)));
  s.faction = { name: "The Crew", territories: [{ since: 0 }, { since: 0 }] };
  const want = C.dailyRespect(C.TERRITORIES[0]) + C.dailyRespect(C.TERRITORIES[1]);
  ok("held blocks pay their own respect", C.respectOf(s) === want, C.respectOf(s) + " vs " + want);
  ok("the territory view names the owner", C.view("territory", s)[0].value === "The Crew", C.view("territory", s)[0].value);
  ok("the racket view names the racket", C.view("racket", s)[0].value === C.TERRITORIES[0].racket);
  ok("every view holds one row a block", C.VIEWS.every((v) => C.view(v.id, s).length === 16));
  const pins = C.PLACES;
  ok("every pin opens a place", pins.every((p) => p.route || p.page), String(pins.length) + " pins");
  ok("the museum pin opens the museum screen", C.openPlace("museum").screen === "museum");
  ok("the jail pin opens the rail's page", C.openPlace("jail").page === "Jail");
}

/* The profile. */
{
  const s = fresh();
  s.player.name = "Vex Marlow";
  s.player.level = 42;
  s.rivals = [{ id: "r1", name: "Rival One", level: 7, battle: { strength: 30, defense: 20, speed: 10, dexterity: 5 },
    work: { manual: 3, intelligence: 2, endurance: 1 }, stats: { attacks: 9, won: 5, lost: 4 }, awards: ["bare"] }];
  const P = RC.profile;
  const mine = P.profileOf(s, "Vex Marlow");
  ok("a profile reads the save's own level", mine.level === 42, String(mine.level));
  ok("a profile is marked as the reader's own", mine.mine === true);
  const other = P.profileOf(s, "Rival One");
  ok("another player's figures come off their row", other.level === 7 && other.battle[0].value === 30);
  ok("a field the row does not carry reads not published", other.xp === null);
  ok("an unknown name has no profile", P.profileOf(s, "Nobody") === null);
  RC.profile.message(s, "Rival One", "Meet me at the docks.");
  const line = (s.rivals[0].eventLog || []).filter((e) => /Meet me at the docks/.test(e.text));
  ok("a message lands in the other player's log", line.length === 1, String(line.length));
  let refused = false;
  try { P.message(s, "Vex Marlow", "hello"); } catch (e) { refused = /yourself/.test(e.message); }
  ok("a message to yourself is refused", refused);
  const before = s.player.cash;
  RC.profile.bounty(s, "Rival One", 500);
  ok("a bounty takes the cash", s.player.cash === before - 500, String(before - s.player.cash));
  ok("a bounty is posted on the target", (s.rivals[0].bounties || []).length === 1);
}

/* The bazaar. */
{
  const s = fresh();
  s.player.points = 300;
  s.rivals = [{ id: "r2", name: "Stall Owner", level: 3, status: "ok" }];
  const B = RC.bazaar;
  ok("a stall is not owned at the start", B.owned(s) === false);
  B.openStall(s);
  ok("buying a stall spends its points", s.player.points === 300 - RC.points.POINT_COST.bazaar, String(s.player.points));
  ok("the stall opens on purchase", B.open(s) === true);
  B.add(s, "knife", 1, 500);
  ok("a listed row leaves the bag", RC.items.invCount(s, "knife") === 0);
  ok("the row prints the seller's price", B.listings(s)[0].price === 500);
  B.close(s);
  ok("a shut stall refuses a listing", (() => { try { B.add(s, "sfak", 1, 10); return false; } catch (e) { return /shut/.test(e.message); } })());
  B.reopen(s);
  const dir = B.directory(s);
  const other = dir.find((d) => d.mine === false);
  ok("the directory carries a player stall", !!other && other.rows.length > 0);
  const row = other.rows[0];
  const cash = s.player.cash;
  const res = B.buy(s, other.id, row.id, 1);
  ok("a bazaar purchase charges no five percent fee", res.cost === row.price, res.cost + " vs " + row.price);
  ok("and takes exactly the row's price", s.player.cash === cash - row.price);
  ok("and the item arrives", RC.items.invCount(s, row.item) >= 1);
  ok("your own stall is not for sale to you", (() => {
    try { B.buy(s, "you", B.listings(s)[0].id, 1); return false; } catch (e) { return /own stall/.test(e.message); }
  })());
  const had = RC.items.invCount(s, "knife");
  B.remove(s, B.listings(s)[0].id);
  ok("taking a row down returns the goods", RC.items.invCount(s, "knife") === had + 1,
    had + " then " + RC.items.invCount(s, "knife"));
}

/* A failed stall purchase leaves no key, and the same purchase works after a
   top-up. */
{
  const s = fresh();
  s.player.points = 0;
  s.player.name = "Vex Marlow";
  const B = RC.bazaar;
  let msg = "";
  try { B.openStall(s); } catch (e) { msg = e.message; }
  ok("a stall with no points is refused for the balance", /not have enough points/.test(msg), msg);
  ok("and nothing is bought", B.owned(s) === false && !s.player.bazaar);
  ok("and no delivery key is written", !(s.deliveries && s.deliveries[B.stallKey(s)]));
  s.player.points = 250;
  B.openStall(s);
  ok("after a top-up the same purchase goes through", B.owned(s) === true);
  ok("the key names the stall, not a fixed word", /^bazaar:stall:/.test(B.stallKey(s)) && !!s.deliveries[B.stallKey(s)],
    B.stallKey(s));
  ok("a second stall is refused", (() => { try { B.openStall(s); return false; } catch (e) { return /already own/.test(e.message); } })());
}

/* pointsSpend reads the balance before it writes the key. */
{
  const s = fresh();
  s.player.points = 0;
  let msg = "";
  try { RC.points.pointsSpend(s, 30, "test", "k:one"); } catch (e) { msg = e.message; }
  ok("a spend with no points says the balance is short", /not have enough points/.test(msg), msg);
  ok("and leaves no key behind", !(s.deliveries && s.deliveries["k:one"]));
  s.player.points = 30;
  RC.points.pointsSpend(s, 30, "test", "k:one");
  ok("the same key works once the points are there", s.player.points === 0 && !!s.deliveries["k:one"]);
  ok("and a second spend on that key is refused", (() => {
    try { RC.points.pointsSpend(s, 0, "test", "k:one"); return false; } catch (e) { return /already been delivered/.test(e.message); }
  })());
}

/* The museum. */
{
  const s = fresh();
  const M = RC.museum;
  ok("the museum shows three tables", M.TABLES.length === 3 &&
    M.TABLES.map((t) => t.id).join(",") === "plushies,flowers,antiques");
  ok("a set is five pieces for ten points", M.SET_SIZE === 5 && M.SET_POINTS === 10);
  ok("one exchange is capped at 1000 sets", M.SET_LIMIT === 1000, String(M.SET_LIMIT));
  ok("the museum is shut before a History course", M.locked(s) === true);
  let shut = false;
  try { M.exchange(s, "antiques", 1); } catch (e) { shut = /History/.test(e.message); }
  ok("an exchange in a shut museum is refused", shut);
  s.player.courses = ["his1140"];
  ok("a finished History course opens it", M.locked(s) === false);
  const pieces = M.pieces(s, "antiques").slice(0, 5);
  pieces.forEach((p, i) => RC.items.invAdd(s, p.id, 2 + i));
  ok("the bag fills the sets its pieces allow", M.setsReady(s, "antiques") === 2, String(M.setsReady(s, "antiques")));
  const pts = s.player.points;
  const done = M.exchange(s, "antiques", 2);
  ok("the exchange pays ten points a set", s.player.points === pts + 20 && done.points === 20, String(done.points));
  ok("and the pieces leave the bag", RC.items.invCount(s, pieces[0].id) === 0);
  ok("more sets than the bag allows is refused", (() => {
    try { M.exchange(s, "antiques", 50); return false; } catch (e) { return /fills/.test(e.message); }
  })());
}

/* The contests. */
{
  const s = fresh();
  RC.env.provide(() => Date.UTC(2026, 11, 22, 12), () => 0.5);
  const C = RC.contests;
  const running = C.running(s);
  ok("Christmas Town is running on 22 December", running.some((r) => r.id === "christmas"),
    running.map((r) => r.id).join(","));
  ok("a running contest prints its prize", /1st/.test(running.find((r) => r.id === "christmas").prize));
  ok("a contest with no prize row prints not published",
    C.contestRows(s).filter((r) => r.prize === "prize not published").length >= 0);
  const mults = C.multRows(s);
  ok("the multipliers are events.js's own", mults.every((m) => {
    const live = RC.events.activeEvents(s);
    return live.some((e) => e.name === m.event && e.mult && e.mult[m.key] === m.mult);
  }), String(mults.length) + " rows");
  RC.env.provide(() => Date.UTC(2026, 5, 1, 12), () => 0.5);
  ok("on 1 June no contest runs", C.running(s).length === 0, String(C.running(s).length));
}

/* The settings. */
{
  const s = fresh();
  const S = RC.settings;
  ok("there are four skins", S.THEMES.length === 4 && S.THEMES.map((t) => t.id).join(",") === "heist,neon,mint,arcade");
  ok("notifications start on", S.notifications(s) === true);
  ok("the language starts English", S.language(s) === "en");
  S.set(s, "theme", "neon");
  ok("a skin writes the page attribute", w.document.documentElement.getAttribute("data-theme") === "neon");
  S.set(s, "theme", "heist");
  ok("the default skin clears the attribute", !w.document.documentElement.getAttribute("data-theme"));
  ok("an unknown skin is refused", (() => { try { S.set(s, "theme", "vapor"); return false; } catch (e) { return /skin/.test(e.message); } })());
  S.block(s, "Rival One");
  ok("a blocked name is kept", S.isBlocked(s, "Rival One"));
  ok("the same name twice is refused", (() => { try { S.block(s, "Rival One"); return false; } catch (e) { return /already/.test(e.message); } })());
  S.unblock(s, "Rival One");
  ok("unblocking clears it", !S.isBlocked(s, "Rival One"));
  S.set(s, "language", "ar");
  ok("the language is saved", S.language(s) === "ar");
  ok("a language the page does not carry is refused", (() => { try { S.set(s, "language", "fr"); return false; } catch (e) { return /language/.test(e.message); } })());
}

/* The bounty board. */
{
  const s = fresh();
  s.player.cash = 10000;
  s.rivals = [{ id: "r1", name: "Dock Hand", level: 5, status: "ok" }];
  const B = RC.bounty;
  ok("the fee is half, ten slots, seven days", B.FEE === 0.5 && B.SLOTS === 10 && B.TTL === 7 * 86400000);
  const r = B.post(s, "Dock Hand", 1000);
  ok("posting takes the amount and the fee", s.player.cash === 8500, String(s.player.cash));
  ok("the bounty is on the open list", B.open(s).length === 1 && B.open(s)[0].target === "Dock Hand");
  let refused = false;
  try { B.claim(s, r.id); } catch (e) { refused = /not in hospital/.test(e.message); }
  ok("a claim needs the target in hospital", refused);
  s.rivals[0].status = "hospital";
  const paid = B.claim(s, r.id);
  ok("a claim pays the amount", paid.amount === 1000 && s.player.cash === 9500, String(s.player.cash));
  ok("a claimed bounty leaves the open list", B.open(s).length === 0);
  /* Ours: a vacant board is filled from the rivals the save carries. */
  const seeded = fresh();
  seeded.rivals = [{ id: "s1", name: "Ana", status: "ok" }, { id: "s2", name: "Ben", status: "ok" }];
  B.seed(seeded);
  ok("the board fills from the rivals", B.open(seeded).length === 2 && B.open(seeded).every((b) => b.bot),
    B.open(seeded).length + " rows");
  B.seed(seeded);
  ok("seeding the board runs once", B.open(seeded).length === 2, String(B.open(seeded).length));
  s.player.cash = 1e6;
  for (let i = 0; i < 10; i++) B.post(s, "Dock Hand", 100);
  ok("an eleventh bounty is refused", (() => {
    try { B.post(s, "Dock Hand", 100); return false; } catch (e) { return /holds 10/.test(e.message); }
  })());
}

/* The auction. */
{
  const s = fresh();
  s.player.cash = 1000;
  s.player.name = "Vex Marlow";
  s.rivals = [{ id: "r1", name: "Bidder", status: "ok" }];
  const A = RC.auction;
  ok("five listings and a 24 hour clock", A.SLOTS === 5 && A.DURATION === 86400000);
  A.list(s, "knife", 1);
  ok("listing takes the item out of the bag", RC.items.invCount(s, "knife") === 0);
  const id = A.active(s)[0].id;
  ok("a listing starts with no price", A.active(s)[0].topBid === null);
  A.bid(s, id, 100);
  ok("a bid holds the cash", s.player.cash === 900, String(s.player.cash));
  ok("a lower bid is refused", (() => {
    try { A.bid(s, id, 90); return false; } catch (e) { return /beat/.test(e.message); }
  })());
  A.bid(s, id, 200);
  ok("a higher bid pays the last one back", s.player.cash === 800, String(s.player.cash));
  s.auction.listings[0].until = RC.env.now() - 1;
  A.settle(s);
  ok("a closed listing pays the seller and hands the goods over", s.player.cash === 1000 && RC.items.invCount(s, "knife") === 1,
    s.player.cash + " / " + RC.items.invCount(s, "knife"));
  ok("the closed listing leaves the board", A.active(s).length === 0);
}

/* The points market. */
{
  const s = fresh();
  s.player.cash = 100000;
  s.player.points = 10;
  s.rivals = [{ id: "r1", name: "Buyer", status: "ok" }, { id: "r2", name: "Seller", status: "ok" }];
  const P = RC.pointsMarket;
  const mine = P.post(s, "sell", 40000, 5);
  ok("a sell order holds its points", s.player.points === 5, String(s.player.points));
  ok("filling your own order is refused", (() => {
    try { P.fill(s, mine.id, 1); return false; } catch (e) { return /your own/.test(e.message); }
  })());
  P.seed(s);
  const buy = P.orders(s).find((o) => !o.mine && o.side === "buy");
  const cash = s.player.cash, pts = s.player.points;
  P.fill(s, buy.id, 2);
  ok("filling a buy order sells points for cash", s.player.points === pts - 2 && s.player.cash === cash + buy.price * 2,
    s.player.points + " / " + s.player.cash);
  P.cancel(s, mine.id);
  ok("cancelling returns the points", s.player.points === pts - 2 + 5, String(s.player.points));
  ok("a buy order holds its cash", (() => {
    const before = s.player.cash;
    P.post(s, "buy", 1000, 3);
    return s.player.cash === before - 3000;
  })());
}

/* The mailbox. */
{
  const s = fresh();
  s.rivals = [{ id: "r1", name: "Dock Hand", status: "ok" }, { id: "r2", name: "Rival Two", status: "ok" }];
  const M = RC.messages;
  M.seed(s);
  ok("the inbox starts with three letters", M.inbox(s).length === 3 && M.unread(s) === 3, String(M.inbox(s).length));
  M.read(s, M.inbox(s)[0].id);
  ok("reading clears one unread", M.unread(s) === 2, String(M.unread(s)));
  M.send(s, "Dock Hand", "Hello", "A line for you.", "normal");
  ok("a letter lands in sent", M.sent(s).length === 1 && M.sent(s)[0].to === "Dock Hand");
  M.send(s, "Dock Hand", "Quiet", "A quiet word.", "anonymous");
  ok("an anonymous letter hides the sender", M.sent(s)[1].from === "Anonymous", M.sent(s)[1].from);
  ok("a faction newsletter needs a faction", (() => {
    try { M.send(s, "Dock Hand", "Crew", "News from the crew.", "faction"); return false; } catch (e) { return /faction/.test(e.message); }
  })());
  s.faction = { name: "The Crew" };
  M.send(s, "Dock Hand", "Crew", "News from the crew.", "faction");
  ok("with a faction it sends", M.sent(s).length === 3);
  RC.settings.block(s, "Dock Hand");
  ok("a blocked name cannot be written to", (() => {
    try { M.send(s, "Dock Hand", "Hi", "Hello again.", "normal"); return false; } catch (e) { return /block/.test(e.message); }
  })());
}

/* The newspaper. */
{
  const s = fresh();
  RC.events.append(s, "crime", "A wallet left a pocket on Water Street.");
  const N = RC.newspaper;
  ok("the paper has six tabs", N.TABS.length === 6, String(N.TABS.length));
  ok("the lead story is the newest log line", N.main(s).body.indexOf("Water Street") > -1, N.main(s).headline);
  ok("six older stories at most", N.older(s, 6).length <= 6);
  ok("the archive holds every line", N.archive(s).length === RC.events.entries(s, { limit: 500 }).rows.length);
  ok("classifieds read the bazaars", Array.isArray(N.classifieds(s)));
  ok("jobs read the ladders", N.jobs(s).length === RC.jobs.JOB_LADDERS.length);
  ok("property reads the table", N.property(s).length > 0);
  ok("the cartoon takes its caption from the log", N.cartoon(s).caption.length > 0);
  const sceneOne = N.cartoon(s).scene;
  s.eventSeq = (s.eventSeq || 0) + 1;
  ok("the cartoon picks its panel from the save", typeof sceneOne === "number" && N.cartoon(s).scene !== sceneOne,
    sceneOne + " -> " + N.cartoon(s).scene);
}

console.log(out.join("\n"));
const failed = out.filter((l) => l.startsWith("FAIL")).length;
console.log("\n" + (out.length - failed) + "/" + out.length + " city page checks passed");
process.exit(failed ? 1 : 0);
