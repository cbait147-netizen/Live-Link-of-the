/* Issue #97: one fresh-save path. RC.save.newGame() builds the save and every
   module's onInit hook runs; the live first-boot state and a direct newGame
   call must hold the same field paths, and a new player must be able to train
   at Premier Fitness from the first tap. */
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true
});
const w = dom.window;
w.Response = w.Response || Response;
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
w.scrollTo = () => {};

require(path.join(__dirname, "load"))(w);

const RC = w.RC;
const results = [];
const expect = (label, ok, extra) => results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

/* The live city may seed content into list/map containers (market rows, rivals,
   listings, stock shelves). Fields mean the shape: a container is one leaf here,
   while every fixed object and player field is walked key by key. */
const CONTENT = new Set(["market", "destStock", "destShops", "hof", "news", "events",
  "listings", "rivals", "prisoners", "targets", "marketOffers"]);
function shape(value, at, out) {
  out = out || {};
  at = at || "";
  if (value && typeof value === "object" && !Array.isArray(value)) {
    if (CONTENT.has(at)) { out[at] = "container"; return out; }
    const keys = Object.keys(value).sort();
    if (!keys.length) { out[at] = "object"; return out; }
    for (const key of keys) shape(value[key], at ? at + "." + key : key, out);
    return out;
  }
  out[at] = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  return out;
}
function getAt(obj, dotted) {
  return dotted.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

(async () => {
  const live = RC.save.state();
  const fresh = RC.save.newGame();

  expect("first boot opens a live save", !!live && !!live.player);
  expect("first boot runs the one new-game builder", live && live.saveVersion === RC.save.SAVE_VERSION,
    live && String(live.saveVersion));
  expect("a fresh player belongs to Premier Fitness",
    Array.isArray(live.player.gyms) && live.player.gyms.indexOf("premier") >= 0 &&
    Array.isArray(fresh.player.gyms) && fresh.player.gyms.indexOf("premier") >= 0,
    JSON.stringify(live.player.gyms));
  expect("the gym says the player owns Premier", RC.gym.owned(live, RC.gym.byId("premier")) === true);

  const livePaths = Object.keys(shape(live)).sort();
  const freshPaths = Object.keys(shape(fresh)).sort();
  const onlyLive = livePaths.filter((p) => freshPaths.indexOf(p) < 0);
  const onlyFresh = freshPaths.filter((p) => livePaths.indexOf(p) < 0);
  expect("the live first boot and RC.save.newGame() hold the same field paths",
    onlyLive.length === 0 && onlyFresh.length === 0,
    "only live: " + onlyLive.slice(0, 6).join(", ") + " | only newGame: " + onlyFresh.slice(0, 6).join(", "));

  /* Every module-owned field issue #97 found missing from the live city. */
  const moduleFields = [
    "player.gyms", "player.gymExp", "player.mission", "player.missionsUnlocked",
    "player.jobPoints", "player.jobAcc", "player.jobInterview",
    "merc.equipped.long", "merc.equipped.short", "merc.equipped.melee",
    "merc.equipped.coat", "merc.equipped.helmet", "merc.equipped.chest",
    "merc.equipped.gloves", "merc.equipped.boots", "merc.equipped.trousers",
    "racing.license", "racing.points", "racing.held", "racing.skill", "racing.wins",
    "racing.races", "racing.crashes", "racing.cars", "racing.winsByCar",
    "racing.enlisted", "racing.race", "racing.cooldownUntil", "racing.cheques",
    "racing.customs", "eventSeen", "eventSlot", "city.war.lostAt",
    /* Issue #97 third pass: the fields modules used to make on first read. */
    "_prevTick", "shopStock", "shopView", "shopAt", "places.east.day", "places.loan.principal",
    "places.dump", "places.notes", "settings.honorNames", "settings.touchscreenNav",
    "prices", "auction.seq", "auction.listings", "friendsBook.friends", "friendsBook.enemies",
    "bountyBoard", "destShops", "destShopsAt", "bank.feeAt",
    "player.lifeCap", "player.costAcc", "player.eduCut", "player.cayman.balance"
  ];
  const missingLive = moduleFields.filter((p) => getAt(live, p) === undefined);
  const missingFresh = moduleFields.filter((p) => getAt(fresh, p) === undefined);
  expect("every module field read by the city is in the fresh save (live and newGame)",
    missingLive.length === 0 && missingFresh.length === 0,
    "live missing: " + missingLive.join(", ") + " | newGame missing: " + missingFresh.join(", "));
  expect("the racing block is a real object on a first boot",
    !!live.racing && Array.isArray(live.racing.cars) && live.racing.license === false,
    JSON.stringify({ license: live.racing && live.racing.license, cars: live.racing && live.racing.cars }));
  /* Issue #97 second pass: the live city's seeded faces and news come from the
     one builder too, and a normal load keeps jobPoints and jobAcc. */
  expect("newGame seeds the city the same way first boot does",
    Array.isArray(fresh.rivals) && fresh.rivals.length === live.rivals.length && fresh.rivals.length > 0 &&
      Array.isArray(fresh.prisoners) && fresh.prisoners.length === live.prisoners.length && fresh.prisoners.length > 0 &&
      Array.isArray(fresh.listings) && fresh.listings.length > 0 &&
      Array.isArray(fresh.hof) && fresh.hof.length > 0 &&
      Array.isArray(fresh.news) && fresh.news.length > 0 &&
      fresh.events && fresh.events.length > 0,
    JSON.stringify({ rivals: fresh.rivals && fresh.rivals.length, prisoners: fresh.prisoners && fresh.prisoners.length,
      listings: fresh.listings && fresh.listings.length, hof: fresh.hof && fresh.hof.length,
      news: fresh.news && fresh.news.length, events: fresh.events && fresh.events.length }));
  RC.save.save(fresh);
  const reloaded = RC.save.load();
  expect("a normal load keeps player.jobPoints and player.jobAcc",
    reloaded && typeof reloaded.player.jobPoints === "number" && typeof reloaded.player.jobAcc === "number",
    reloaded && JSON.stringify({ jobPoints: reloaded.player.jobPoints, jobAcc: reloaded.player.jobAcc }));

  /* A new player trains at Premier straight away, with no purchase. */
  const before = {
    energy: live.player.energy,
    happiness: live.player.happiness,
    strength: live.player.battle.strength
  };
  const buy = await (await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "buyGym", gym: "premier" })
  })).json();
  expect("the Premier membership control refuses a gym the player already holds",
    !!buy.error && /already hold that membership/i.test(buy.error) &&
    live.player.cash === 2500,
    buy.error || "no refusal");

  const res = await (await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "train", stat: "strength" })
  })).json();
  const st = res.state || live;
  expect("a new player can train at Premier from the first tap",
    !res.error && res.result && res.result.gym === "premier" &&
    res.result.stat === "strength" && res.result.gain > 0 &&
    st.player.energy === before.energy - 5 &&
    st.player.battle.strength === before.strength + res.result.gain,
    res.error || JSON.stringify({ gym: res.result && res.result.gym, gain: res.result && res.result.gain,
      energy: st.player.energy, happy: st.player.happiness, strength: st.player.battle.strength }));
  expect("the training answer names the gym, the gain and the energy",
    res.result && Array.isArray(res.result.lines) && res.result.lines.length > 0 &&
    /Premier Fitness/.test(res.result.lines[0]) && /Strength \+1/.test(res.result.lines[0]) &&
    /Energy -5/.test(res.result.lines[0]) && /happiness/.test(res.result.lines[0]),
    res.result && res.result.lines && res.result.lines[0]);

  const freshTrain = RC.actions.apply(fresh, { a: "train", stat: "strength" });
  expect("the direct RC.save.newGame() player can train at Premier too",
    freshTrain && freshTrain.ok === true && freshTrain.gym === "premier" &&
    fresh.player.battle.strength > 10 && fresh.player.energy === 95,
    JSON.stringify(freshTrain));

  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " fresh save checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error("fresh-save test crashed:", e);
  process.exit(2);
});
