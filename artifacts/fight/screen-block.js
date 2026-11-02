/* === Solo attack ===
   Find Targets used to resolve a fight the moment you pressed Attack: the page
   flashed and a verdict appeared, with no sight of who you were hitting. This
   puts the attack screen in between - the two fighters side by side, what each
   is carrying, the odds, and the fight itself written into an Action/Time
   table - and only spends the energy when you press Solo attack.

   It hangs off a click, not the fetch layer: the app treats any 200 from
   /api/action as a resolved fight and would open its own Victory box behind
   ours. A capture-phase listener on the row stops that handler and opens this
   one instead, so a fight is still fought exactly once, by the button here. */
(function () {
  var backdrop = null, shell = null, rivalId = null, preview = null, running = false, timer = null;
  // The fight on the screen: "ready" before it starts, "live" while the player
  // is choosing swings, "over" once one of them is on the floor.
  var phase = "ready", live = null, startedAt = 0;

  function el(sel, scope) { return (scope || document).querySelector(sel); }
  function state() { return (window.__rift && window.__rift.state) || null; }
  function fightApi() { return window.__rift && window.__rift.fight; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }
  function num(n) { return Math.round(n || 0).toLocaleString("en-US"); }
  function width(v) { return Math.max(0, Math.min(100, Math.round(v * 100))) + "%"; }

  function css() {
    if (el("#rift-fight-style")) return;
    var s = document.createElement("style");
    s.id = "rift-fight-style";
    s.textContent = [
      ".rf-backdrop{position:fixed;top:0;right:0;bottom:0;left:0;z-index:130;display:flex;align-items:flex-start;",
      "  justify-content:center;padding:clamp(8px,2vw,28px);background:rgba(5,6,9,.84);overflow:auto;}",
      ".rf-shell{width:100%;max-width:1020px;margin:auto;background:linear-gradient(180deg,#12141a,#0c0e13);",
      "  border:1px solid var(--line,#262a34);border-radius:14px;box-shadow:0 30px 90px rgba(0,0,0,.75);}",
      ".rf-head{display:flex;align-items:center;gap:12px;padding:11px 14px;border-bottom:1px solid rgba(255,107,44,.45);",
      "  background:linear-gradient(100deg,rgba(255,107,44,.42) 0%,rgba(255,95,95,.18) 46%,rgba(23,26,33,0) 88%);",
      "  box-shadow:inset 3px 0 0 var(--accent,#ff6b2c);border-radius:13px 13px 0 0;}",
      ".rf-head h2{margin:0;font-family:'Barlow Condensed',sans-serif;font-size:21px;letter-spacing:.04em;",
      "  text-transform:uppercase;color:var(--accent-2,#ffb347);line-height:1.05;}",
      ".rf-eyebrow{display:block;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#cfc4b8;}",
      ".rf-grow{flex:1 1 auto;}",
      ".rf-cost{display:flex;flex-direction:column;align-items:flex-end;line-height:1.1;}",
      ".rf-cost span{font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:#cfc4b8;}",
      ".rf-cost b{font-family:'Barlow Condensed',sans-serif;font-size:19px;color:#ffd9a1;}",
      ".rf-x{width:30px;height:30px;border-radius:8px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.18);",
      "  color:#e9e7e3;font-size:14px;line-height:1;}",
      ".rf-x:hover{background:rgba(255,255,255,.1);}",
      ".rf-duel{display:grid;grid-template-columns:1fr 78px 1fr;gap:10px;padding:14px;}",
      ".rf-side{display:flex;flex-direction:column;min-width:0;border:1px solid var(--line,#262a34);",
      "  border-radius:11px;overflow:hidden;background:#12141a;}",
      ".rf-namebar{display:flex;align-items:center;gap:7px;padding:6px 10px;font-family:'Barlow Condensed',sans-serif;",
      "  font-size:16px;font-weight:700;letter-spacing:.03em;background:linear-gradient(90deg,rgba(255,107,44,.6),rgba(255,107,44,.13));}",
      ".rf-side.is-them .rf-namebar{background:linear-gradient(90deg,rgba(90,116,158,.6),rgba(90,116,158,.13));}",
      ".rf-tag{flex:0 0 auto;padding:2px 5px;border-radius:4px;background:rgba(0,0,0,.34);font-size:9.5px;",
      "  letter-spacing:.14em;text-transform:uppercase;color:#ffd9a1;}",
      ".rf-side.is-them .rf-tag{color:#cfe0f5;}",
      ".rf-namebar strong{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff;}",
      ".rf-namebar em{font-style:normal;flex:0 0 auto;font-size:11.5px;letter-spacing:.08em;color:#ffe6c9;opacity:.85;}",
      ".rf-banner{padding:8px 10px;font-family:'Barlow Condensed',sans-serif;font-size:13px;letter-spacing:.05em;",
      "  line-height:1.3;text-transform:uppercase;color:#ffd9a1;border-top:1px solid rgba(255,107,44,.3);",
      "  border-bottom:1px solid rgba(255,107,44,.3);background:linear-gradient(100deg,rgba(255,107,44,.26),rgba(255,107,44,.06));}",
      ".rf-side.is-them .rf-banner{color:#dbe6f5;border-color:rgba(90,116,158,.45);",
      "  background:linear-gradient(100deg,rgba(90,116,158,.3),rgba(90,116,158,.07));}",
      ".rf-body{display:flex;flex-direction:column;gap:8px;padding:10px;}",
      ".rf-vitals{display:flex;align-items:center;gap:8px;font-size:11.5px;color:#c8c2b8;}",
      ".rf-track{position:relative;flex:1 1 auto;height:8px;border-radius:5px;background:rgba(255,255,255,.09);overflow:hidden;}",
      ".rf-fill{position:absolute;top:0;bottom:0;left:0;border-radius:5px;background:linear-gradient(90deg,#3fbf6b,#7ee39b);",
      "  transition:width .26s ease;}",
      ".rf-side.is-them .rf-fill{background:linear-gradient(90deg,#c2503f,#e8895e);}",
      ".rf-vitals b{font-family:'Barlow Condensed',sans-serif;font-size:13px;color:#fff;}",
      ".rf-gear{display:flex;flex-direction:column;gap:5px;}",
      ".rf-gearbox{position:relative;display:grid;grid-template-rows:auto 1fr auto;gap:2px;padding:4px 6px 5px;",
      "  border:1px solid #1f232c;border-radius:7px;background:linear-gradient(180deg,#1b1f27,#12151b);}",
      ".rf-gearbox-label{justify-self:start;padding:1px 6px;border-radius:3px;background:#2a2f39;font-size:8.5px;",
      "  letter-spacing:.13em;text-transform:uppercase;color:#c2cbd6;font-weight:600;}",
      ".rf-gearbox-art{display:flex;align-items:center;justify-content:center;height:42px;}",
      ".rf-gearbox-art svg{width:42px;height:42px;display:block;}",
      ".rf-gearbox.is-gear{box-shadow:inset 0 0 0 1px var(--gc,rgba(255,255,255,.22));}",
      ".rf-gearbox.is-gear .rf-gearbox-art{filter:drop-shadow(0 0 7px var(--gc,rgba(255,255,255,.25)));}",
      ".rf-gearbox.is-gear .rf-gearbox-label{color:var(--gc,#e6e2da);}",
      ".rf-gearbox-with{font-size:8.5px;letter-spacing:.02em;color:#9aa3b2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".rf-gearbox-foot{display:flex;align-items:baseline;gap:6px;min-width:0;}",
      ".rf-gearbox-name{min-width:0;font-size:11.5px;color:#e6e2da;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".rf-gearbox-note{margin-left:auto;flex:0 0 auto;font-family:'Barlow Condensed',sans-serif;font-size:10.5px;color:#ffb347;}",
      ".rf-side.is-them .rf-gearbox-note{color:#9fc0e8;}",
      ".rf-gearbox.is-empty{opacity:.44;}",
      ".rf-gearbox.is-hand{border-color:rgba(255,107,44,.6);box-shadow:inset 0 0 0 1px rgba(255,107,44,.16);}",
      ".rf-gearbox.is-hand .rf-gearbox-label{background:linear-gradient(90deg,#ff6b2c,#ff9a3d);color:#1c1206;}",
      // A lane you can swing: it reads as a button on your turn and shows the
      // lane is live rather than furniture.
      ".rf-gearbox.is-live{cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,107,44,.75);}",
      ".rf-gearbox.is-live:hover,.rf-gearbox.is-live:focus-visible{background:rgba(255,107,44,.16);outline:none;}",
      ".rf-gearbox.is-live .rf-gearbox-label{background:linear-gradient(90deg,#ff6b2c,#ff9a3d);color:#1c1206;}",
      ".rf-gearbox.is-live .rf-gearbox-note{color:#ffd9a1;}",
      ".rf-turn{margin:6px 0 0;padding:5px 8px;border-radius:6px;background:rgba(255,107,44,.14);",
      "  border:1px solid rgba(255,107,44,.45);font-family:'Barlow Condensed',sans-serif;font-size:12.5px;",
      "  letter-spacing:.08em;text-transform:uppercase;color:#ffd9a1;text-align:center;}",
      ".rf-gearbox.is-empty .rf-gearbox-with{display:none;}",
      ".rf-armour-set{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;}",
      ".rf-gearbox.is-compact{padding:2px 3px 3px;gap:1px;justify-items:center;text-align:center;}",
      ".rf-gearbox.is-compact .rf-gearbox-art{height:30px;}",
      ".rf-gearbox.is-compact .rf-gearbox-art svg{width:30px;height:30px;}",
      ".rf-gearbox.is-compact .rf-gearbox-label{font-size:7px;padding:0 3px;letter-spacing:.06em;}",
      ".rf-gearbox.is-compact .rf-gearbox-foot{flex-direction:column;align-items:center;gap:0;width:100%;}",
      ".rf-gearbox.is-compact .rf-gearbox-name{font-size:9.5px;max-width:100%;text-align:center;}",
      ".rf-gearbox.is-compact .rf-gearbox-note{margin-left:0;font-size:8.5px;line-height:1.15;text-align:center;}",
      ".rf-armour{display:flex;align-items:baseline;gap:6px;padding:4px 8px;border:1px solid #1f232c;",
      "  border-radius:7px;background:rgba(255,255,255,.03);font-size:11px;color:#a9a49b;}",
      ".rf-armour b{color:#e6e2da;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".rf-armour em{margin-left:auto;flex:0 0 auto;font-style:normal;font-family:'Barlow Condensed',sans-serif;color:#ffb347;}",
      ".rf-side.is-them .rf-armour em{color:#9fc0e8;}",
      ".rf-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;}",
      ".rf-stat{min-width:0;padding:5px 2px;border-radius:6px;background:rgba(255,255,255,.03);text-align:center;}",
      ".rf-stat b{display:block;font-size:8.5px;letter-spacing:.06em;text-transform:uppercase;color:#8b8f9a;font-weight:600;",
      "  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".rf-stat span{display:block;font-family:'Barlow Condensed',sans-serif;font-size:14px;line-height:1.15;color:#fff;}",
      ".rf-stat i{display:block;font-style:normal;font-size:9.5px;color:#7ee39b;}",
      ".rf-side.is-them .rf-stat i{color:#9fc0e8;}",
      ".rf-stat i.rf-eff{font-weight:700;}",
      ".rf-stat i.rf-eff.is-up{color:#59d98a;}",
      ".rf-stat i.rf-eff.is-down{color:#ff6b6b;}",
      ".rf-side.is-them .rf-stat i.rf-eff.is-down{color:#ff6b6b;}",
      ".rf-eff-note{margin:5px 0 0;font-family:'Barlow Condensed',sans-serif;font-size:11px;",
      "  letter-spacing:.05em;text-transform:uppercase;color:#8b8f9a;}",
      ".rf-eff-note.is-up{color:#59d98a;}",
      ".rf-eff-note.is-down{color:#ff6b6b;}",
      ".rf-item-art{display:block;width:42px;height:42px;object-fit:contain;",
      "  filter:drop-shadow(0 3px 5px rgba(0,0,0,.55));}",
      ".rf-gearbox.is-compact .rf-item-art{width:30px;height:30px;}",
      ".rf-mid{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-width:0;}",
      ".rf-vs{font-family:'Barlow Condensed',sans-serif;font-size:19px;letter-spacing:.14em;color:#5d6270;}",
      ".rf-odds{text-align:center;}",
      ".rf-odds b{display:block;font-family:'Barlow Condensed',sans-serif;font-size:22px;line-height:1;color:#ffb347;}",
      ".rf-odds span{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:#8b8f9a;}",
      ".rf-smoke{padding:2px 7px;border-radius:5px;background:rgba(200,210,225,.14);text-align:center;}",
      ".rf-smoke b{display:block;font-family:'Barlow Condensed',sans-serif;font-size:15px;line-height:1;color:#e9eef6;}",
      ".rf-smoke span{font-size:8.5px;letter-spacing:.14em;text-transform:uppercase;color:#9aa3b2;}",
      ".rf-foot{display:grid;grid-template-columns:1fr 78px 1fr;gap:10px;padding:0 14px 14px;align-items:stretch;}",
      ".rf-foot .rf-log{grid-column:1;}",
      ".rf-foot .rf-call{grid-column:3;}",
      ".rf-log{border:1px solid var(--line,#262a34);border-radius:10px;overflow:hidden;background:#0e1015;}",
      ".rf-log-head{display:grid;grid-template-columns:1fr auto;gap:8px;padding:6px 10px;background:#171a21;",
      "  border-bottom:1px solid var(--line,#262a34);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#a9adb8;}",
      ".rf-rows{list-style:none;margin:0;padding:0;min-height:126px;max-height:196px;overflow:auto;font-size:12.5px;}",
      ".rf-rows li{display:grid;grid-template-columns:1fr auto;gap:8px;padding:5px 10px;color:#d7d3cb;",
      "  border-top:1px solid rgba(255,255,255,.045);}",
      ".rf-rows li:nth-child(odd){background:rgba(255,255,255,.022);}",
      ".rf-rows li.is-you span{color:#a9e7bf;}",
      ".rf-rows li.is-them span{color:#f0b3a6;}",
      ".rf-rows time{font-variant-numeric:tabular-nums;font-size:11px;color:#7e8290;}",
      ".rf-rows li.rf-empty{display:block;border-top:0;color:#7e8290;font-style:italic;}",
      ".rf-call{display:flex;flex-direction:column;gap:8px;min-width:0;height:100%;",
      "  box-sizing:border-box;padding:8px;border:1px solid var(--line,#262a34);border-radius:10px;background:#0e1015;}",
      ".rf-call .btn{width:100%;}",
      ".rf-call .rf-hint{margin-top:auto;}",
      ".rf-hint{margin:0;font-size:11.5px;line-height:1.4;color:#9a9ea9;}",
      ".rf-reason{margin:0;padding:7px 9px;border-radius:8px;font-size:12px;line-height:1.35;",
      "  background:rgba(220,90,90,.12);border:1px solid rgba(220,90,90,.4);color:#f0c9c9;}",
      ".rf-outcome{margin:0;padding:8px 10px;border-radius:9px;border:1px solid rgba(122,214,142,.35);",
      "  background:rgba(122,214,142,.08);font-size:12px;}",
      ".rf-outcome.is-bad{border-color:rgba(220,90,90,.4);background:rgba(220,90,90,.1);}",
      ".rf-outcome strong{display:block;margin-bottom:4px;font-family:'Barlow Condensed',sans-serif;font-size:17px;",
      "  letter-spacing:.05em;text-transform:uppercase;color:#a9e7bf;}",
      ".rf-outcome.is-bad strong{color:#f0b3a6;}",
      ".rf-outcome dl{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:0;}",
      ".rf-outcome dt{color:#b3b7c2;}",
      ".rf-outcome dd{margin:0;text-align:right;color:#fff;}",
      "@media(max-width:760px){",
      "  .rf-duel{grid-template-columns:1fr;}",
      "  .rf-mid{flex-direction:row;gap:10px;}",
      "  .rf-foot{grid-template-columns:1fr;}",
      "  .rf-foot .rf-log,.rf-foot .rf-call{grid-column:1;}",
      "  .rf-stats{grid-template-columns:repeat(3,minmax(0,1fr));}",
      "  .rf-x{width:34px;height:34px;}",
      "}"
    ].join("\n");
    document.head.appendChild(s);
  }

  var STAT_LABEL = { strength: "Str", defense: "Def", speed: "Spd", dexterity: "Dex" };

  /* A temp item's trade belongs in the same box as the number it moves: the plus
     in green on your card, the cut in red on theirs, next to the figure it lands
     on. The armour bonus keeps its own quiet marker so the two never read as the
     same thing. */
  function stat(side, key, label) {
    var b = side.bonus[key] || 0, e = (side.effects && side.effects[key]) || 0;
    return '<div class="rf-stat" data-stat="' + key + '"><b>' + label + "</b><span>" + num(side.stats[key]) + "</span>" +
      (b ? "<i>+" + Math.round(b * 100) + "%</i>" : "") +
      (e ? '<i class="rf-eff ' + (e > 0 ? "is-up" : "is-down") + '">' +
        (e > 0 ? "+" : "") + Math.round(e * 100) + "%</i>" : "") + "</div>";
  }

  function effectText(eff, key) {
    var v = Math.round(eff[key] * 100);
    return (STAT_LABEL[key] || key) + " " + (v > 0 ? "+" : "") + v + "%";
  }
  function effectLine(side) {
    var eff = side.effects || {}, keys = [], k, i;
    for (k in eff) if (eff[k]) keys.push(k);
    if (!keys.length) return "";
    var parts = [];
    for (i = 0; i < keys.length; i++) parts.push(effectText(eff, keys[i]));
    return '<p class="rf-eff-note ' + (eff[keys[0]] > 0 ? "is-up" : "is-down") + '">' +
      esc(side.effect || "Temp item") + ": " + esc(parts.join(" \u00b7 ")) + "</p>";
  }

  /* Torn's strip: four boxes, one under the other, each a label plate over a
     silhouette over the name. Empty boxes stay visible - a bare lane is
     information, and "Unknown" told the player nothing. */
  function gearBox(b) {
    var cls = "rf-gearbox" + (b.filled ? "" : " is-empty") + (b.hand ? " is-hand" : "") +
      (b.compact ? " is-compact" : "") + (b.kind ? " is-" + b.kind : "");
    // A premium piece is drawn as the thing itself, tinted by its tier; a shop
    // weapon keeps the game's icon language, because it has no portrait.
    return '<div class="' + cls + '" data-lane="' + esc(b.slot) + '"' +
      (b.color ? ' style="--gc:' + b.color + '"' : "") + ">" +
      '<span class="rf-gearbox-label">' + esc(b.label) + "</span>" +
      '<span class="rf-gearbox-art">' + (b.art || glyph(b.icon)) + "</span>" +
      '<span class="rf-gearbox-foot"><span class="rf-gearbox-name">' + esc(b.name) + "</span>" +
        (b.note ? '<span class="rf-gearbox-note">' + esc(b.note) + "</span>" : "") + "</span>" +
      (b.extra ? '<span class="rf-gearbox-with">' + esc(b.extra) + "</span>" : "") + "</div>";
  }

  function glyph(key) {
    var fn = window.__rift && window.__rift.icon;
    return fn ? fn(key, 46) : "";
  }

  function card(side, kind) {
    var banner = preview.blockSide === kind && preview.reason
      ? '<div class="rf-banner">' + esc(preview.reason) + "</div>" : "";
    var second = kind === "me"
      ? '<div class="rf-vitals"><span>Energy</span><b>' + num(side.energy) + " / " + num(side.maxEnergy) + "</b></div>"
      : '<div class="rf-vitals"><span>Carrying</span><b>' + money(side.cash) + "</b>" +
        (side.holds > 0 ? "<span>of it yours</span>" : "") + "</div>";
    return '<article class="rf-side is-' + kind + '">' +
      '<div class="rf-namebar"><span class="rf-tag">' + (kind === "me" ? "You" : "Target") + "</span>" +
        "<strong>" + esc(side.name) + "</strong><em>Lv " + side.level + "</em></div>" +
      banner +
      '<div class="rf-body">' +
        '<div class="rf-vitals" data-rf="hp"><span class="rf-track"><i class="rf-fill" style="width:' +
          width(side.hp / Math.max(1, side.maxHp)) + '"></i></span><b>' +
          num(side.hp) + " / " + num(side.maxHp) + "</b></div>" +
        second +
        '<div class="rf-gear">' + side.slots.map(gearBox).join("") + "</div>" +
        '<div class="rf-armour"><span>Armour</span><b>' + esc(side.armour || "None") + "</b>" +
          (side.armourValue ? "<em>ARM " + side.armourValue + "</em>" : "") + "</div>" +
        '<div class="rf-armour-set">' + (side.armourSlots || []).map(gearBox).join("") + "</div>" +
        '<div class="rf-stats">' +
          stat(side, "strength", "Str") + stat(side, "defense", "Def") +
          stat(side, "speed", "Spd") + stat(side, "dexterity", "Dex") +
          '<div class="rf-stat"><b>Power</b><span>' + num(side.power) + "</span></div>" +
        "</div>" + effectLine(side) +
      "</div></article>";
  }

  function open(id) {
    var a = fightApi();
    if (!a || !state()) return false;
    preview = a.preview(id);
    if (!preview) return false;
    rivalId = id;
    running = false;
    phase = "ready";
    live = null;
    startedAt = 0;
    css();
    if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    backdrop = document.createElement("div");
    backdrop.className = "rf-backdrop";
    backdrop.innerHTML = '<div class="rf-shell" role="dialog" aria-modal="true" aria-labelledby="rf-title">' +
      '<header class="rf-head"><div><span class="rf-eyebrow">Find targets \u00b7 solo attack</span>' +
        '<h2 id="rf-title">' + esc(preview.them.name) + "</h2></div>" +
      '<div class="rf-grow"></div>' +
      '<div class="rf-cost"><span>Energy</span><b>' + preview.cost + "</b></div>" +
      '<button class="rf-x" type="button" data-rf="close" aria-label="Close">\u2715</button></header>' +
      '<div class="rf-duel">' +
        card(preview.me, "me") +
        '<div class="rf-mid"><span class="rf-vs">VS</span>' +
          '<div class="rf-odds"><b>' + preview.odds + "%</b><span>odds</span></div>" +
          (preview.smoke && preview.smoke.left > 0
            ? '<div class="rf-smoke"><b>' + preview.smoke.left + "</b><span>turns</span></div>" : "") +
        "</div>" +
        card(preview.them, "them") +
      "</div>" +
      '<div class="rf-foot">' +
        '<section class="rf-log" aria-label="Fight log">' +
          '<header class="rf-log-head"><span>Action</span><span>Time</span></header>' +
          '<ol class="rf-rows"><li class="rf-empty">Nothing thrown yet. Press Solo attack.</li></ol>' +
        "</section>" +
        '<section class="rf-call">' +
          '<button class="btn btn-primary btn-lg btn-full" type="button" data-rf="fight"' +
            (preview.ready ? "" : " disabled") + ">Solo attack</button>" +
          '<p class="rf-reason"' + (preview.ready ? " hidden" : "") + ">" + esc(preview.reason) + "</p>" +
          '<p class="rf-turn" hidden></p>' +
          '<p class="rf-hint">Each lane shows what you have equipped in it, and the orange edge marks the one that deals the damage. The five smaller boxes are the armour set, one per piece. Arm a grenade from your Items page and the trade it makes lands in the stat boxes - green for what it gives you, red for what it takes off them - covering your first five swings. Win and you take what they are carrying; lose and you wake up in hospital with a lighter pocket.</p>' +
        "</section>" +
      "</div></div>";
    document.body.appendChild(backdrop);
    shell = backdrop.firstChild;
    backdrop.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey, true);
    var focus = el(preview.ready ? '[data-rf="fight"]' : '[data-rf="close"]', shell);
    if (focus && focus.focus) focus.focus();
    return true;
  }

  function close() {
    if (timer) { clearTimeout(timer); timer = null; }
    document.removeEventListener("keydown", onKey, true);
    if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    backdrop = null; shell = null; rivalId = null; preview = null; running = false;
    phase = "ready"; live = null;
  }

  function onKey(e) {
    if (e.key === "Escape" || e.keyCode === 27) close();
  }

  function onClick(e) {
    if (e.target === backdrop) { close(); return; }
    // A weapon box is a button while it is your turn: clicking it swings it.
    var pick = e.target && e.target.closest ? e.target.closest("[data-pick]") : null;
    if (pick) { choose(pick.getAttribute("data-pick")); return; }
    var b = e.target && e.target.closest ? e.target.closest("[data-rf]") : null;
    if (!b) return;
    var what = b.getAttribute("data-rf");
    if (what === "close") close();
    else if (what === "fight") fight();
  }

  function say(message) {
    if (!shell) return;
    var box = el(".rf-reason", shell);
    if (!box) return;
    box.textContent = message;
    box.hidden = false;
  }

  function row(list, text, when, tone) {
    var empty = el(".rf-empty", list);
    if (empty) list.removeChild(empty);
    var li = document.createElement("li");
    if (tone) li.className = "is-" + tone;
    var line = document.createElement("span");
    line.textContent = text;
    var time = document.createElement("time");
    time.textContent = when;
    li.appendChild(line);
    li.appendChild(time);
    list.appendChild(li);
    list.scrollTop = list.scrollHeight;
  }

  /* The fight on this screen is a live session, not one finished call: pressing
     Solo attack opens it and then every click on a weapon box resolves that
     swing and the target's reply. send() is the whole API surface it needs. */
  function send(action, body, done) {
    window.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: action,
        targetId: body && body.targetId,
        lane: body && body.lane
      })
    }).then(function (r) { return r.json(); }).then(done).catch(function () {
      done({ error: "That did not go through." });
    });
  }

  function fight() {
    if (running || phase !== "ready" || !rivalId || !preview || !preview.ready) return;
    running = true;
    var btn = el(".rf-call .btn", shell);
    if (btn) { btn.disabled = true; btn.textContent = "Stepping up\u2026"; }
    startedAt = Date.now();
    send("fightStart", { targetId: rivalId }, function (res) {
      if (!res || res.error) {
        running = false;
        if (btn) { btn.disabled = false; btn.textContent = "Solo attack"; }
        say((res && res.error) || "That did not work.");
        return;
      }
      beginLive(res.result);
    });
  }

  /* From here the call box is a Flee button: walking away spends the attack but
     settles nothing, exactly like leaving a street mid-scrap. */
  function beginLive(view) {
    if (!view) { running = false; return; }
    phase = "live";
    var btn = el(".rf-call .btn", shell);
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Flee";
      btn.setAttribute("data-rf", "close");
    }
    var hint = el(".rf-hint", shell);
    if (hint) {
      hint.textContent = "Your turn: click a weapon box to swing it, and the target answers every swing. " +
        "The temp box throws whatever you loaded from the Items page instead of swinging. " +
        "The fight ends when one of you goes down.";
    }
    applyView(view);
  }

  function choose(lane) {
    if (running || phase !== "live" || !lane) return;
    running = true;
    markLanes({ lanes: [] });           // no second swing until this one lands
    setTurn("The exchange\u2026");
    send("fightTurn", { lane: lane }, function (res) {
      if (!res || res.error) {
        running = false;
        say((res && res.error) || "That did not go through.");
        if (live) { markLanes(live); setTurn(); }
        return;
      }
      applyView(res.result);
    });
  }

  /* Only the lanes that can actually swing are clickable, and only on your turn:
     an empty lane has nothing to hit with, so it stays a read-out. */
  function markLanes(view) {
    if (!shell) return;
    var ready = {}, lanes = (view && view.lanes) || [], i;
    for (i = 0; i < lanes.length; i++) if (lanes[i].ready) ready[lanes[i].lane] = true;
    var boxes = shell.querySelectorAll(".rf-side.is-me .rf-gear > .rf-gearbox");
    for (i = 0; i < boxes.length; i++) {
      var box = boxes[i], lane = box.getAttribute("data-lane");
      var on = phase === "live" && !!ready[lane];
      if (on) {
        box.classList.add("is-live");
        box.setAttribute("data-pick", lane);
        box.setAttribute("role", "button");
        box.setAttribute("tabindex", "0");
        box.setAttribute("title", "Swing the " + (lane === "temp" ? "temp item" : "weapon in this lane"));
      } else {
        box.classList.remove("is-live");
        box.removeAttribute("data-pick");
        box.removeAttribute("role");
        box.removeAttribute("tabindex");
        box.removeAttribute("title");
      }
    }
  }

  function setTurn(text) {
    var line = el(".rf-turn", shell);
    if (!line) return;
    if (text) { line.textContent = text; line.hidden = false; return; }
    if (phase !== "live" || !live) { line.hidden = true; return; }
    line.hidden = false;
    line.textContent = "Round " + Math.max(1, live.round) + " \u00b7 your turn" +
      (live.cover > 0 ? " \u00b7 " + live.cover + " smoke turn" + (live.cover === 1 ? "" : "s") + " left" : "");
  }

  function paintCover(n) {
    var mid = el(".rf-mid", shell);
    if (!mid) return;
    var badge = el(".rf-smoke", shell);
    if (!(n > 0)) {
      if (badge && badge.parentNode) badge.parentNode.removeChild(badge);
      return;
    }
    if (!badge) {
      badge = document.createElement("div");
      badge.className = "rf-smoke";
      mid.appendChild(badge);
    }
    badge.innerHTML = "<b>" + n + "</b><span>turns</span>";
  }

  /* The life bar walks down with the log. The fight arrives a round at a time,
     but a bar that only moves once the round is over reads as a freeze, so every
     line lands with the life totals it left behind. */
  function life(side, hp, max) {
    var box = el('.rf-side.is-' + side + ' [data-rf="hp"]', shell);
    if (!box) return;
    var fill = box.querySelector(".rf-fill"), figure = box.querySelector("b");
    var capped = Math.max(0, Math.min(max, hp));
    if (fill) fill.style.width = width(capped / Math.max(1, max));
    if (figure) figure.textContent = num(capped) + " / " + num(max);
  }

  function playLines(lines, trace, view, done) {
    var list = el(".rf-rows", shell), i = 0;
    if (!list) { done(); return; }
    (function step() {
      if (!shell || !list) return;
      if (i >= lines.length) { done(); return; }
      var at = trace && trace[i], line = lines[i];
      i++;
      if (at) {
        life("me", at.you, view.maxHp);
        life("them", at.them, view.theirMaxHp);
      }
      row(list, line, ((Date.now() - startedAt) / 1000).toFixed(1) + "s", /^You /.test(line) ? "you" : "them");
      timer = setTimeout(step, 90);
    })();
  }

  /* The buff lasts exactly as long as the cover does, so the green and the red
     are repainted from the round that just landed instead of left saying what
     was true when the card was drawn. */
  function paintEffects(view) {
    if (!shell || !view) return;
    var sides = ["me", "them"], i, k;
    for (i = 0; i < sides.length; i++) {
      var side = sides[i], cardEl = el(".rf-side.is-" + side, shell);
      if (!cardEl) continue;
      var eff = (view.effects && view.effects[side]) || {};
      var cells = cardEl.querySelectorAll(".rf-stat[data-stat]");
      for (var c = 0; c < cells.length; c++) {
        var key = cells[c].getAttribute("data-stat");
        var mark = cells[c].querySelector(".rf-eff"), value = eff[key] || 0;
        if (!value) {
          if (mark && mark.parentNode) mark.parentNode.removeChild(mark);
          continue;
        }
        if (!mark) {
          mark = document.createElement("i");
          cells[c].appendChild(mark);
        }
        mark.className = "rf-eff " + (value > 0 ? "is-up" : "is-down");
        mark.textContent = (value > 0 ? "+" : "") + Math.round(value * 100) + "%";
      }
      var keys = [];
      for (k in eff) if (eff[k]) keys.push(k);
      var note = el(".rf-eff-note", cardEl);
      if (!keys.length) {
        if (note && note.parentNode) note.parentNode.removeChild(note);
        continue;
      }
      if (!note) {
        var stats = el(".rf-stats", cardEl);
        if (!stats || !stats.parentNode) continue;
        note = document.createElement("p");
        stats.parentNode.insertBefore(note, stats.nextSibling);
      }
      var parts = [];
      for (c = 0; c < keys.length; c++) parts.push(effectText(eff, keys[c]));
      note.className = "rf-eff-note " + (eff[keys[0]] > 0 ? "is-up" : "is-down");
      note.textContent = (view.effect || "Temp item") + ": " + parts.join(" \u00b7 ");
    }
  }

  /* The bars land on the totals the round ended with, whatever the log skipped. */
  function settleView(view) {
    live = view;
    life("me", view.hp, view.maxHp);
    life("them", view.theirHp, view.theirMaxHp);
    paintCover(view.cover);
    paintEffects(view);
    if (view.over) {
      phase = "over";
      markLanes(view);
      setTurn();
      finish(view.result);
      return;
    }
    phase = "live";
    markLanes(view);
    setTurn();
  }

  function applyView(view) {
    if (!view) { running = false; return; }
    if (!view.lines || !view.lines.length) {
      settleView(view);
      running = false;
      return;
    }
    playLines(view.lines, view.trace, view, function () {
      settleView(view);
      running = false;
    });
  }

  function finish(result) {
    running = false;
    timer = null;
    var btn = el(".rf-call .btn", shell);
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Close";
      btn.setAttribute("data-rf", "close");
    }
    if (!result) return;
    var call = el(".rf-call", shell);
    var facts = [["Energy", "-" + preview.cost]];
    if (result.cash) facts.push(["Mugged", money(result.cash)]);
    if (result.mugged) facts.push(["Dropped", money(result.mugged)]);
    if (result.xp) facts.push(["XP", "+" + num(result.xp)]);
    if (result.respect) facts.push(["Respect", "+" + num(result.respect)]);
    if (result.item) facts.push(["Loot", fightApi().itemName(result.item)]);
    if (result.hospitalMs) facts.push(["Hospital", Math.max(1, Math.round(result.hospitalMs / 60000)) + "m"]);
    var box = document.createElement("div");
    box.className = "rf-outcome" + (result.win ? "" : " is-bad");
    box.innerHTML = "<strong>" + (result.win ? "Victory" : "Defeat") + "</strong><dl>" +
      facts.map(function (f) {
        return "<dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd>";
      }).join("") + "</dl>";
    if (call) call.insertBefore(box, el(".rf-hint", call));
    // The page behind the overlay still shows the old energy and a target who is
    // now in hospital, so let the app refetch.
    try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
  }

  function rivalRow(node) {
    var row = node && node.closest ? node.closest(".row") : null;
    if (!row) return null;
    var buttons = row.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      if ((buttons[i].textContent || "").trim() === "Attack") return row;
    }
    return null;
  }

  function rivalIn(row) {
    var s = state();
    if (!s || !s.rivals) return null;
    var text = row.textContent || "", found = null;
    for (var i = 0; i < s.rivals.length; i++) {
      var r = s.rivals[i];
      if (!r || !r.name || text.indexOf(r.name) === -1) continue;
      if (found) return null;   // an ancestor listing several targets
      found = r;
    }
    return found;
  }

  document.addEventListener("click", function (e) {
    var row = rivalRow(e.target);
    if (!row) return;
    var rival = rivalIn(row);
    if (!rival) return;
    // Only swallow the click once the screen is actually up: if it cannot open,
    // the app's own handler still gets its fight.
    if (!open(rival.id)) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
})();
