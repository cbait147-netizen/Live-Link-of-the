/* Issue #75: the fight page, built to Torn's own screens.
 *
 * One overlay in two steps. ATTACK opens the pre-fight page - our fighter on
 * the left, the target on the right, hits / damage / life over a life bar, the
 * four weapon slots with their damage and accuracy, five modifier boxes and
 * the Action | Time table under a START FIGHT button. START FIGHT spends 25
 * energy once and opens the same page as a live fight: round counter N/25, a
 * running clock, an "Attack with <weapon>" control and an Escape link, with
 * every exchange written into the table. A win ends with LEAVE / MUG /
 * HOSPITALIZE and a green WON banner; the loser's panel tints red. XP is never
 * printed. A stale target opens the red WRONG USER ID panel.
 *
 * Exposes: window.__riftFight75.open(id). Runs on RC.fight and /api/action.
 */
(function () {
  "use strict";

  var backdrop = null, shell = null, mode = "pre", preview = null, live = null, result = null;
  var targetId = null, startedAt = 0, running = false, timer = null, chosen = false;
  var rows = [], stats = { me: { hits: 0, damage: 0 }, them: { hits: 0, damage: 0 } };
  var solo = [], figs = [];

  function api() { return window.__rift && window.__rift.fight; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function clockText(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
  }
  function nowMs() { return (window.RC && RC.env && typeof RC.env.now === "function") ? RC.env.now() : 0; }
  function secs() { return ((nowMs() - startedAt) / 1000).toFixed(1) + "s"; }

  function css() {
    if (document.getElementById("rift-f75-style")) return;
    var st = document.createElement("style");
    st.id = "rift-f75-style";
    st.textContent = [
      ".t75-backdrop{position:fixed;top:0;right:0;bottom:0;left:0;z-index:130;overflow:auto;background:#0c0e13;color:#e8e6e1;}",
      ".t75-page{box-sizing:border-box;width:100%;max-width:1180px;margin:0 auto;padding:14px 14px 28px;}",
      ".t75-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;flex-wrap:wrap;}",
      ".t75-top h1{margin:0;font-family:'Barlow Condensed',sans-serif;font-size:26px;letter-spacing:.06em;text-transform:uppercase;color:#f2efe8;}",
      ".t75-back,.t75-topright a{color:#e8b26a;font-size:13px;text-decoration:underline;cursor:pointer;}",
      ".t75-topright{display:flex;align-items:center;gap:12px;font-family:'Barlow Condensed',sans-serif;font-size:15px;letter-spacing:.05em;}",
      ".t75-topright b{color:#f2efe8;font-size:16px;}",
      ".t75-wrong{margin:0 0 10px;padding:10px 12px;border:2px solid #c0392b;background:#3a1210;color:#ff8d78;font-family:'Barlow Condensed',sans-serif;font-size:20px;letter-spacing:.12em;text-align:center;}",
      ".t75-fighters{display:grid;grid-template-columns:minmax(0,1fr) 170px minmax(0,1fr);gap:10px;align-items:stretch;}",
      ".t75-panel{display:flex;flex-direction:column;min-width:0;background:#11141a;border:1px solid #262a34;border-radius:8px;overflow:hidden;}",
      ".t75-panel.is-me{border-color:rgba(63,168,103,.5);}",
      ".t75-panel.is-them{border-color:rgba(214,68,58,.55);}",
      ".t75-panel.is-lost{background:#3a1210;border-color:#c0392b;}",
      ".t75-panel.is-lost .t75-pbody{background:rgba(192,57,43,.22);}",
      ".t75-phead{padding:8px 10px;background:linear-gradient(100deg,rgba(52,148,92,.45),rgba(52,148,92,.08));}",
      ".t75-panel.is-them .t75-phead{background:linear-gradient(100deg,rgba(178,52,42,.5),rgba(178,52,42,.08));}",
      ".t75-name{margin:0 0 6px;font-family:'Barlow Condensed',sans-serif;font-size:19px;letter-spacing:.03em;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".t75-counts{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;}",
      ".t75-count{display:flex;align-items:baseline;gap:4px;padding:2px 7px;border-radius:5px;background:rgba(0,0,0,.35);}",
      ".t75-count i{font-style:normal;font-size:11px;color:#cfc4b8;}",
      ".t75-count b{font-family:'Barlow Condensed',sans-serif;font-size:14px;color:#fff;}",
      ".t75-count em{font-style:normal;font-size:8.5px;letter-spacing:.1em;text-transform:uppercase;color:#b9b3a8;}",
      ".t75-bar{height:9px;border-radius:5px;background:rgba(0,0,0,.6);overflow:hidden;}",
      ".t75-bar i{display:block;height:100%;border-radius:5px;transition:width .3s ease;}",
      ".t75-bar i.is-me{background:linear-gradient(90deg,#3fa867,#8fd6a4);}",
      ".t75-bar i.is-them{background:linear-gradient(90deg,#c2503f,#e8895e);}",
      ".t75-pbody{display:grid;grid-template-columns:110px minmax(0,1fr);gap:8px;padding:8px;flex:1 1 auto;}",
      ".t75-figure{position:relative;min-height:190px;border:1px solid #2d323d;border-radius:7px;background:radial-gradient(120% 70% at 50% 0%,#1a1e26,#0c0e13 70%);overflow:hidden;display:flex;}",
      ".t75-figure > *{flex:1 1 auto;min-height:0;display:block;}",
      ".t75-figure svg{display:block;width:100%;height:100%;}",
      ".t75-panel.is-them .t75-figure{transform:scaleX(-1);}",
      ".t75-slots{display:grid;grid-template-rows:repeat(4,minmax(0,1fr));gap:5px;min-width:0;}",
      ".t75-slot{display:flex;flex-direction:column;justify-content:center;gap:1px;min-width:0;padding:4px 8px;background:#101319;border:1px solid #2d323d;border-radius:6px;}",
      ".t75-slabel{font-family:'Barlow Condensed',sans-serif;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#8f95a3;}",
      ".t75-sname{font-size:12.5px;font-weight:600;color:#e7e3db;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".t75-sstats{font-size:10px;color:#9aa3b2;}",
      ".t75-mods{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;padding:0 8px 8px;}",
      ".t75-mod{display:flex;flex-direction:column;align-items:center;gap:1px;padding:3px 2px;background:#12161d;border:1px solid #222732;border-radius:5px;min-width:0;}",
      ".t75-mod span{font-size:7.5px;letter-spacing:.06em;text-transform:uppercase;color:#8f95a3;white-space:nowrap;overflow:hidden;max-width:100%;}",
      ".t75-mod b{font-family:'Barlow Condensed',sans-serif;font-size:13px;color:#8fd6a4;}",
      ".t75-centre{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;min-width:0;}",
      ".t75-centre .btn{width:100%;}",
      ".t75-cost{margin:0;font-size:11px;color:#cfc4b8;}",
      ".t75-reason{margin:0;padding:6px 8px;border-radius:6px;font-size:11px;line-height:1.35;background:rgba(220,90,90,.14);border:1px solid rgba(220,90,90,.45);color:#f0c9c9;}",
      ".t75-reason[hidden]{display:none;}",
      ".t75-banner{padding:8px 10px;border-radius:6px;font-family:'Barlow Condensed',sans-serif;font-size:24px;letter-spacing:.1em;font-weight:800;}",
      ".t75-banner.is-win{background:#1d5c36;border:2px solid #8fd6a4;color:#e9fff2;}",
      ".t75-banner.is-loss{background:#4a1712;border:2px solid #ff8d78;color:#fff1ed;}",
      ".t75-actions{display:flex;flex-direction:column;gap:6px;width:100%;}",
      ".t75-actions .btn{width:100%;}",
      ".t75-lower{display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:10px;margin-top:10px;align-items:start;}",
      ".t75-table{border:1px solid #262a34;border-radius:8px;overflow:hidden;background:#0e1015;}",
      ".t75-thead,.t75-rows li{display:grid;grid-template-columns:1fr 64px;gap:8px;padding:5px 10px;}",
      ".t75-thead{background:#171a21;border-bottom:1px solid #262a34;font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:#a9adb8;}",
      ".t75-thead span:last-child,.t75-rows time{text-align:right;}",
      ".t75-rows{list-style:none;margin:0;padding:0;min-height:120px;max-height:260px;overflow:auto;}",
      ".t75-rows li{border-top:1px solid rgba(255,255,255,.05);font-size:12px;color:#d7d3cb;}",
      ".t75-rows li:nth-child(odd){background:rgba(255,255,255,.02);}",
      ".t75-rows li.is-me span{color:#a9e7bf;}",
      ".t75-rows li.is-them span{color:#f0b3a6;}",
      ".t75-rows time{font-variant-numeric:tabular-nums;font-size:10.5px;color:#7e8290;}",
      ".t75-solo{border:1px solid #262a34;border-radius:8px;background:#0e1015;padding:8px 10px;}",
      ".t75-solo > b{display:block;font-family:'Barlow Condensed',sans-serif;font-size:16px;letter-spacing:.05em;color:#ffd9a1;margin-bottom:6px;}",
      ".t75-solo ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;}",
      ".t75-solo li{font-size:11.5px;line-height:1.35;color:#d7d3cb;}",
      ".t75-solo li b{color:#fff;}",
      "@media (max-width:820px){",
      "  .t75-fighters{grid-template-columns:minmax(0,1fr);}",
      "  .t75-centre{order:-1;}",
      "  .t75-lower{grid-template-columns:minmax(0,1fr);}",
      "  .t75-pbody{grid-template-columns:84px minmax(0,1fr);}",
      "  .t75-figure{min-height:150px;}",
      "  .t75-page{padding:10px 8px 22px;}",
      "  .t75-top h1{font-size:22px;}",
      "}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function nameOf(side) {
    if (!preview) return side === "me" ? "You" : "Unknown";
    return side === "me" ? preview.me.name : preview.them.name;
  }
  function hpOf(side) {
    if (!preview) return { hp: 0, max: 0 };
    if (side === "me") {
      return live ? { hp: Math.max(0, live.hp), max: live.maxHp } : { hp: preview.me.hp, max: preview.me.maxHp };
    }
    return live ? { hp: Math.max(0, live.theirHp), max: live.theirMaxHp } : { hp: preview.them.hp, max: preview.them.maxHp };
  }
  function slotsHtml(side) {
    var src = preview ? (side === "me" ? preview.me.slots : preview.them.slots) || [] : [];
    var order = [["long", "Primary"], ["short", "Secondary"], ["melee", "Melee"], ["temp", "Temporary"]];
    return order.map(function (o) {
      var found = null, i;
      for (i = 0; i < src.length; i++) if (src[i] && src[i].slot === o[0]) found = src[i];
      var filled = !!(found && found.filled && found.name && found.name !== "Empty");
      var nm = filled ? found.name : "Unknown";
      var note = filled ? String(found.note || "") : "";
      var dm = /DMG\s+([\d.]+)/.exec(note), ac = /ACC\s+([\d.]+)/.exec(note);
      return '<div class="t75-slot" data-t75-slot="' + o[0] + '">' +
        '<span class="t75-slabel">' + o[1] + '</span>' +
        '<b class="t75-sname">' + esc(nm) + '</b>' +
        (filled ? '<span class="t75-sstats">Damage ' + (dm ? dm[1] : "0") + ' \u00b7 Accuracy ' + (ac ? ac[1] : "0") + '</span>' : "") +
        '</div>';
    }).join("");
  }
  function modHtml(label, key, mods) {
    var v = mods && typeof mods[key] === "number" ? mods[key] : 0;
    var p = Math.round(v * 1000) / 10;
    return '<div class="t75-mod"><span>' + label + '</span><b>' + (p >= 0 ? "+" : "") + p + '%</b></div>';
  }
  function panelHtml(side) {
    var life = hpOf(side), st = stats[side];
    var pct = life.max > 0 ? Math.max(0, Math.min(100, Math.round(life.hp / life.max * 100))) : 0;
    var mods = preview ? (side === "me" ? preview.me.bonus : preview.them.bonus) : null;
    var lost = mode === "over" && result && ((result.win && side === "them") || (!result.win && side === "me"));
    return '<article class="t75-panel is-' + side + (lost ? " is-lost" : "") + '" data-t75-side="' + side + '">' +
      '<header class="t75-phead">' +
        '<h2 class="t75-name">' + esc(nameOf(side)) + '</h2>' +
        '<div class="t75-counts">' +
          '<span class="t75-count" title="Hits"><i>\u2694</i><b data-t75-stat="' + side + '-hits">' + st.hits + '</b><em>Hits</em></span>' +
          '<span class="t75-count" title="Damage"><i>\u2726</i><b data-t75-stat="' + side + '-damage">' + st.damage + '</b><em>Damage</em></span>' +
          '<span class="t75-count" title="Life"><i>\u2665</i><b data-t75-stat="' + side + '-life">' + life.hp + ' / ' + life.max + '</b><em>Life</em></span>' +
        '</div>' +
        '<div class="t75-bar"><i class="is-' + side + '" style="width:' + pct + '%"></i></div>' +
      '</header>' +
      '<div class="t75-pbody">' +
        '<div class="t75-figure" data-t75-fig="' + side + '"></div>' +
        '<div class="t75-slots">' + slotsHtml(side) + '</div>' +
      '</div>' +
      '<div class="t75-mods">' +
        modHtml("STRENGTH", "strength", mods) + modHtml("SPEED", "speed", mods) +
        modHtml("DEXTERITY", "dexterity", mods) + modHtml("DEFENSE", "defense", mods) +
        modHtml("DAMAGE", "damage", mods) +
      '</div>' +
    '</article>';
  }
  function lanePick() {
    var lanes = (live && live.lanes) || [], i;
    var w = { primary: 100, secondary: 100, melee: 100, temporary: 0 };
    try {
      if (window.RC && RC.settings && RC.settings.weights && window.__rift) w = RC.settings.weights(window.__rift.state);
    } catch (e) { /* defaults */ }
    var ready = [], total = 0;
    for (i = 0; i < lanes.length; i++) {
      var lane = lanes[i];
      if (!lane || !lane.ready) continue;
      var weight = lane.lane === "long" ? w.primary
        : lane.lane === "short" ? w.secondary
          : lane.lane === "melee" ? w.melee
            : lane.lane === "temp" ? w.temporary : 0;
      if (!(weight > 0)) continue;
      ready.push({ lane: lane.lane, weight: weight, info: lane });
      total += weight;
    }
    if (!ready.length) return null;
    var rnd = (window.RC && RC.env && RC.env.rnd) ? RC.env.rnd() : 0.5;
    var roll = rnd * total, pick = ready[ready.length - 1];
    for (i = 0; i < ready.length; i++) {
      roll -= ready[i].weight;
      if (roll < 0) { pick = ready[i]; break; }
    }
    return pick.info;
  }
  function centreHtml() {
    if (mode === "wrong") return "";
    if (mode === "pre") {
      var ok = preview && preview.ready;
      return '<button class="btn btn-primary btn-lg" type="button" data-t75="start"' + (ok ? "" : " disabled") + '>START FIGHT</button>' +
        '<p class="t75-cost">' + (preview ? preview.cost : 25) + ' energy per attack</p>' +
        (preview && !ok && preview.reason ? '<p class="t75-reason" data-t75="reason">' + esc(preview.reason) + '</p>' : "");
    }
    if (mode === "live") {
      var lane = lanePick();
      var btn = lane
        ? '<button class="btn btn-primary btn-lg" type="button" data-t75="attack"' + (running ? " disabled" : "") + '>Attack with ' + esc(lane.name) + '</button>'
        : '<button class="btn btn-primary btn-lg" type="button" data-t75="attack" disabled>No weapon ready</button>';
      return btn + '<p class="t75-cost">Solo attack \u00b7 25 energy per attack</p>';
    }
    if (mode === "over") {
      var win = !!(result && result.win);
      var banner = win ? "WON " + stats.me.damage : (result && (result.fled || result.escaped)) ? "GOT AWAY" : "LOST " + stats.them.damage;
      return '<div class="t75-banner ' + (win ? "is-win" : "is-loss") + '" data-t75="banner">' + banner + '</div>' +
        '<div class="t75-actions">' +
          '<button class="btn btn-primary" type="button" data-t75="leave">LEAVE</button>' +
          (win
            ? '<button class="btn" type="button" data-t75="mug">MUG</button>' +
              '<button class="btn" type="button" data-t75="hospitalize">HOSPITALIZE</button>'
            : "") +
        '</div>';
    }
    return "";
  }
  function rowsHtml() {
    return rows.map(function (r) {
      return '<li class="' + (r.who ? "is-" + r.who : "") + '"><span>' + esc(r.text) + '</span><time>' + esc(r.time) + '</time></li>';
    }).join("");
  }
  function soloHtml() {
    // The stale-target page is an empty record: no attacks, no names. The live
    // and ended pages carry the day's list.
    if (mode === "wrong") return '<aside class="t75-solo" aria-label="Solo attack"><b>Solo attack 0</b></aside>';
    return '<aside class="t75-solo" aria-label="Solo attack"><b>Solo attack ' + solo.length + '</b>' +
      (solo.length ? '<ul>' + solo.map(function (e) {
        return '<li><b>' + esc(e.name) + '</b> \u2014 Life ' + e.life + ' / ' + e.max +
          ' \u00b7 Hits ' + e.hits + ' \u00b7 Damage ' + e.damage + '</li>';
      }).join("") + '</ul>' : "") + '</aside>';
  }

  function destroyFigs() {
    for (var i = 0; i < figs.length; i++) { try { figs[i].destroy(); } catch (e) {} }
    figs = [];
  }
  function mountFigs() {
    destroyFigs();
    if (!window.RiftFigure || !shell) return;
    var nodes = shell.querySelectorAll("[data-t75-fig]"), i;
    for (i = 0; i < nodes.length; i++) {
      try { figs.push(window.RiftFigure.create(nodes[i], { label: nodes[i].getAttribute("data-t75-fig") === "me" ? "You" : "Target" })); } catch (e) {}
    }
  }

  function paint() {
    if (!backdrop) return;
    var right;
    if (mode === "live" || mode === "over") {
      right = '<div class="t75-topright">' +
        '<span>Round <b data-t75="round">' + (live ? Math.max(0, live.round) : 0) + '/25</b></span>' +
        '<span><b data-t75="clock">' + clockText(startedAt ? nowMs() - startedAt : 0) + '</b></span>' +
        '<a href="#" data-t75="escape">Escape</a></div>';
    } else {
      right = '<a href="#" class="t75-back" data-t75="back">Back to profile</a>';
    }
    backdrop.innerHTML = '<div class="t75-page">' +
      '<header class="t75-top"><h1>Attacking</h1>' + right + '</header>' +
      (mode === "wrong" ? '<div class="t75-wrong" role="alert">WRONG USER ID</div>' : "") +
      '<div class="t75-fighters">' + panelHtml("me") + '<div class="t75-centre">' + centreHtml() + '</div>' + panelHtml("them") + '</div>' +
      '<div class="t75-lower">' +
        '<section class="t75-table" aria-label="Action log"><div class="t75-thead"><span>Action</span><span>Time</span></div>' +
          '<ol class="t75-rows">' + rowsHtml() + '</ol></section>' +
        soloHtml() +
      '</div>' +
    '</div>';
    shell = backdrop.firstChild;
    mountFigs();
  }

  function clockTick() {
    if (!shell || (mode !== "live" && mode !== "over")) return;
    var box = shell.querySelector('[data-t75="clock"]');
    if (box) box.textContent = clockText(startedAt ? nowMs() - startedAt : 0);
  }

  function rowText(line) {
    var me = nameOf("me"), them = nameOf("them"), m;
    if ((m = /^You swing the (.+?) into (?:the |an |a )?(.+?) for (\d+)(.*)$/.exec(line))) {
      return me + " hit " + them + " with the " + m[1] + " in the " + m[2] + " for " + m[3] + m[4];
    }
    if ((m = /^You swing the (.+?) and miss (.+?)\.$/.exec(line))) {
      return me + " missed " + them + " with the " + m[1];
    }
    if ((m = /^(.+?) swings the (.+?) into (?:the |an |a )?(.+?) for (\d+)(.*)$/.exec(line))) {
      return m[1] + " hit " + me + " with the " + m[2] + " in the " + m[3] + " for " + m[4] + m[5];
    }
    if ((m = /^(.+?) swings the (.+?) and misses you\.$/.exec(line))) {
      return m[1] + " missed " + me + " with the " + m[2];
    }
    return line;
  }
  function takeLines(view) {
    var lines = (view && view.lines) || [], i;
    for (i = 0; i < lines.length; i++) {
      var raw = String(lines[i] || "");
      if (!raw) continue;
      var who = "";
      var m = / for (\d+)/.exec(raw);
      if (m) {
        if (/^You .* for \d+/.test(raw) && !/miss/i.test(raw)) { who = "me"; stats.me.hits += 1; stats.me.damage += Number(m[1]); }
        else if (!/^You /.test(raw)) { who = "them"; stats.them.hits += 1; stats.them.damage += Number(m[1]); }
      }
      rows.push({ text: rowText(raw), time: secs(), who: who });
    }
    if (solo.length && live) {
      var cur = solo[solo.length - 1];
      cur.life = Math.max(0, live.theirHp);
      cur.max = live.theirMaxHp;
      cur.hits = stats.them.hits;
      cur.damage = stats.them.damage;
    }
  }

  function send(action, extra, done) {
    var body = { action: action };
    for (var k in extra || {}) body[k] = extra[k];
    window.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(done).catch(function () {
      done({ error: "That did not go through." });
    });
  }

  function showError(message) {
    if (!shell) return;
    var box = shell.querySelector(".t75-reason");
    if (!box) {
      box = document.createElement("p");
      box.className = "t75-reason";
      var centre = shell.querySelector(".t75-centre");
      if (centre) centre.appendChild(box); else return;
    }
    box.textContent = message || "That did not work.";
    box.hidden = false;
  }

  function stopClock() { if (timer) { clearInterval(timer); timer = null; } }
  function startClock() {
    stopClock();
    timer = setInterval(function () { clockTick(); if (mode === "live" && live && shell) {
      var r = shell.querySelector('[data-t75="round"]');
      if (r) r.textContent = Math.max(0, live.round) + "/25";
    } }, 250);
  }

  function endFight(res) {
    mode = "over";
    result = res || { win: false };
    stopClock();
    paint();
  }

  function start() {
    if (running || mode !== "pre" || !preview || !preview.ready) return;
    running = true;
    paint();
    send("fightStart", { targetId: targetId }, function (res) {
      running = false;
      if (!res || res.error) { paint(); showError((res && res.error) || "That did not work."); return; }
      live = res.result;
      mode = "live";
      startedAt = nowMs();
      rows = []; stats = { me: { hits: 0, damage: 0 }, them: { hits: 0, damage: 0 } };
      solo.push({ name: nameOf("them"), life: Math.max(0, live.theirHp), max: live.theirMaxHp, hits: 0, damage: 0 });
      takeLines(live);
      if (live.over) { endFight(live.result); return; }
      startClock();
      paint();
    });
  }

  function attack() {
    if (running || mode !== "live" || !live || live.over) return;
    var lane = lanePick();
    if (!lane) { showError("No weapon is ready to swing."); return; }
    running = true;
    paint();
    send("fightTurn", { lane: lane.lane }, function (res) {
      running = false;
      if (!res || res.error) { paint(); showError((res && res.error) || "That did not work."); return; }
      live = res.result;
      takeLines(live);
      if (live.over) { endFight(live.result); return; }
      paint();
    });
  }

  function escape() {
    if (mode === "pre" || mode === "wrong") { close(); return; }
    if (running || mode !== "live" || !live) return;
    running = true;
    paint();
    send("fightFlee", {}, function (res) {
      running = false;
      if (!res || res.error) { paint(); showError((res && res.error) || "That did not work."); return; }
      live = res.result;
      takeLines(live);
      if (live.over) { endFight(live.result); return; }
      paint();
    });
  }

  function choose(choice) {
    if (running || mode !== "over") return;
    running = true;
    var isWin = !!(result && result.win);
    if (!isWin) { running = false; close(true); return; }
    chosen = true;
    send("fightChoice", { choice: choice }, function (res) {
      running = false;
      if (res && !res.error) {
        try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
      }
      close(true);
    });
  }

  function close(fromChoice) {
    if (!fromChoice && mode === "over" && result && result.win && !chosen) {
      chosen = true;
      send("fightChoice", { choice: "leave" }, function () {
        try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
      });
    }
    stopClock();
    destroyFigs();
    if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    document.removeEventListener("keydown", onKey, true);
    backdrop = null; shell = null; preview = null; live = null; result = null;
    mode = "pre"; running = false; chosen = false; rows = []; stats = { me: { hits: 0, damage: 0 }, them: { hits: 0, damage: 0 } };
  }

  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-t75]") : null;
    if (!t) return;
    e.preventDefault();
    var what = t.getAttribute("data-t75");
    if (what === "back") close();
    else if (what === "start") start();
    else if (what === "attack") attack();
    else if (what === "escape") escape();
    else if (what === "leave") choose("leave");
    else if (what === "mug") choose("mug");
    else if (what === "hospitalize") choose("hospitalize");
  }
  function onKey(e) {
    if (!backdrop) return;
    if (e.key === "Escape" || e.keyCode === 27) {
      e.preventDefault();
      if (mode === "live") escape(); else if (mode === "pre" || mode === "wrong") close();
    }
  }

  function open(id) {
    var a = api();
    if (!a) return false;
    if (backdrop) close(true);
    chosen = false; running = false; live = null; result = null; rows = [];
    stats = { me: { hits: 0, damage: 0 }, them: { hits: 0, damage: 0 } };
    targetId = id;
    preview = id ? a.preview(id) : null;
    mode = preview && preview.them && preview.them.id ? "pre" : "wrong";
    css();
    backdrop = document.createElement("div");
    backdrop.className = "rf-backdrop t75-backdrop";
    backdrop.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(backdrop);
    paint();
    return true;
  }

  window.__riftFight75 = { open: open, close: function () { close(true); }, state: function () { return mode; } };
})();
