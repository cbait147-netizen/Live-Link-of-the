/* === Group fight ===
   A fight with a friend in it cannot be run by either phone: two people looking
   at the same fight need one copy of it, so the server keeps the bars and the
   log (see room-core.mjs) and this file is the screen the whole side looks at.

   It is not a second screen. A group fight is the fight screen the game already
   has - the same frame, the same two cards, the same Action/Time table - with
   one more thing in it: the friend's life bar sits directly under yours, and
   the table is the room's table, so both phones read the same lines in the same
   order. From the moment the fight starts until it is settled, this screen is
   the whole game: closing the tab does not leave the fight, reopening puts you
   straight back in it.

   Two ways in. The first friend presses Backup on a live fight: the link is
   made and copied in the same press. The second friend opens that link and
   their own body walks into the same room - no account, no save to merge, just
   a seat at the table. */
(function () {
  var LOCK = "rift.group";
  var POLL = 1500;
  var TICK = 250;

  var backdrop = null, shell = null, state = null, lock = null, busy = false;
  var poller = null, ticker = null, offerBtn = null, context = null, appliedFor = "";
  var copiedFor = "";
  var offset = 0;                       // serverNow - local clock, so the fight's
                                        // clock reads the same on both phones

  function stateOf() { return (window.__rift && window.__rift.state) || null; }
  function fightApi() { return (window.__rift && window.__rift.fight) || null; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }
  function pct(a, b) { return Math.max(0, Math.min(100, Math.round((a / Math.max(1, b)) * 100))); }
  function clock(ms) {
    var left = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(left / 60), s = left % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function stamp(t) {
    var secs = Math.max(0, Math.round(t || 0));
    var m = Math.floor(secs / 60), s = secs % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  function el(sel, scope) { return (scope || shell || document).querySelector(sel); }

  function readLock() {
    try { return JSON.parse(localStorage.getItem(LOCK) || "null"); } catch (e) { return null; }
  }
  function writeLock(v) {
    try { localStorage.setItem(LOCK, JSON.stringify(v)); } catch (e) {}
  }
  function clearLock() {
    try { localStorage.removeItem(LOCK); } catch (e) {}
  }

  function api(path, opts) {
    opts = opts || {};
    return window.fetch(path, {
      method: opts.method || "GET",
      headers: { "content-type": "application/json" },
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return { error: "The server answered with something odd." }; });
    }).catch(function () {
      return { error: "The link server is not answering on this preview." };
    });
  }

  function linkFor(code) {
    return location.origin + "/?join=" + code;
  }

  /* Copying is the point of the button, so it is attempted twice: the clipboard
     API where the page is allowed to use it, and a hidden selection where it is
     not. Either way the link is on the screen to be copied by hand. */
  function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {}
    try {
      var box = document.createElement("textarea");
      box.value = text;
      box.setAttribute("readonly", "");
      box.style.position = "fixed";
      box.style.top = "-40px";
      box.style.left = "-9999px";
      document.body.appendChild(box);
      box.select();
      var done = document.execCommand ? document.execCommand("copy") : false;
      document.body.removeChild(box);
      return !!done;
    } catch (e) {
      return false;
    }
  }

  /* The body that walks into the room: this player, as they are right now. */
  function myFighter(hp, maxHp) {
    var s = stateOf(), a = fightApi();
    if (!s || !a || !s.player) return null;
    var p = s.player;
    return {
      name: p.name || "Player",
      level: p.level || 1,
      hp: Math.max(1, Math.round(hp == null ? p.life : hp)),
      maxHp: Math.max(1, Math.round(maxHp == null ? a.maxLife() : maxHp)),
      stats: {
        strength: p.battle.strength, defense: p.battle.defense,
        speed: p.battle.speed, dexterity: p.battle.dexterity
      },
      armor: a.armor(),
      lanes: a.lanes().map(function (l) {
        return { lane: l.lane, label: l.label, name: l.name, damage: l.damage, strength: l.strength, speed: l.speed, ready: l.ready, throw: l.throw };
      })
    };
  }

  function rivalPayload(id, hp) {
    var s = stateOf(), a = fightApi();
    if (!s || !a || !s.rivals) return null;
    var r = null, i;
    for (i = 0; i < s.rivals.length; i++) if (s.rivals[i].id === id) r = s.rivals[i];
    if (!r) return null;
    var weapon = a.item(r.weapon) || { name: "Bare hands", damage: 0 };
    var armor = a.item(r.armor) || { name: "No armour", armor: 0 };
    return {
      name: r.name, style: r.style, level: r.level, cash: r.cash,
      hp: Math.max(1, Math.round(hp == null ? r.hp : hp)),
      stats: { strength: r.stats.strength, defense: r.stats.defense, speed: r.stats.speed, dexterity: r.stats.dexterity },
      weapon: { name: weapon.name, damage: weapon.damage },
      armor: { name: armor.name, armor: armor.armor }
    };
  }

  /* Waits for the save to be on the page: the share link is read before the
     game has finished booting, and a body cannot walk into a room without one. */
  function whenReady(fn, tries) {
    if (myFighter()) { fn(); return; }
    var left = tries == null ? 40 : tries;
    if (left <= 0) return;
    setTimeout(function () { whenReady(fn, left - 1); }, 250);
  }

  /* ------------------------------------------------------------- the offer */
  /* The view is a getter, not a copy: a fight that has been running for five
     rounds has to hand the room the bars as they are now, not as they opened. */
  function offer(rivalId, view) {
    context = { rivalId: rivalId, view: view };
    withdraw();
    var head = document.querySelector(".rf-head");
    if (!head || !view) return;
    offerBtn = document.createElement("button");
    offerBtn.type = "button";
    offerBtn.className = "btn btn-sm btn-gold rg-backup";
    offerBtn.textContent = "Backup";
    offerBtn.title = "Call someone in: the link is made and copied, and they join this fight";
    offerBtn.addEventListener("click", host);
    var x = head.querySelector(".rf-x");
    if (x) head.insertBefore(offerBtn, x); else head.appendChild(offerBtn);
  }

  function withdraw() {
    if (offerBtn && offerBtn.parentNode) offerBtn.parentNode.removeChild(offerBtn);
    offerBtn = null;
  }

  function host() {
    var now = null;
    if (context) now = typeof context.view === "function" ? context.view() : context.view;
    if (busy || !context || !now) return;
    var me = myFighter(now.hp, now.maxHp);
    var rival = rivalPayload(context.rivalId, now.theirHp);
    if (!me || !rival) return;
    busy = true;
    if (offerBtn) { offerBtn.disabled = true; offerBtn.textContent = "Calling\u2026"; }
    var left = now.endsAt ? Math.max(60000, now.endsAt - Date.now()) : 0;
    api("/api/room/create", { method: "POST", body: { me: me, rival: rival, remainingMs: left } })
      .then(function (res) {
        busy = false;
        if (!res || res.error) {
          if (offerBtn) { offerBtn.disabled = false; offerBtn.textContent = "Backup"; }
          window.alert(res && res.error ? res.error : "That did not go through.");
          return;
        }
        lock = { code: res.code, seat: res.seat, token: res.token, rivalId: context.rivalId, applied: "" };
        writeLock(lock);
        // Copied on the same press that made it, with no second tap to ask for.
        copiedFor = copyText(linkFor(res.code)) ? res.code : "";
        withdraw();
        mount(res.state);
      });
  }

  /* ---------------------------------------------------------------- the join */
  function joinCode(code) {
    whenReady(function () {
      var me = myFighter();
      if (!me) return;
      var s = stateOf();
      if (s && s.player.hospitalUntil > Date.now()) {
        window.alert("You are in no state to answer a call. Get out of hospital first.");
        return;
      }
      busy = true;
      api("/api/room/join", { method: "POST", body: { code: code, me: me } }).then(function (res) {
        busy = false;
        if (!res || res.error) {
          window.alert(res && res.error ? res.error : "That link has expired.");
          return;
        }
        lock = { code: res.code, seat: res.seat, token: res.token, rivalId: "", applied: "" };
        writeLock(lock);
        mount(res.state);
      });
    });
  }

  function resume() {
    whenReady(function () { poll(); });
  }

  /* ---------------------------------------------------------------- the screen */
  function css() {
    if (document.getElementById("rift-group-style")) return;
    var st = document.createElement("style");
    st.id = "rift-group-style";
    st.textContent = [
      ".rg-backup{flex:0 0 auto;}",
      // The fight frame hides what it is not using; a display rule of its own
      // would otherwise beat the hidden attribute.
      ".rf-shell [hidden]{display:none !important;}",
      // The friend's bar lives under yours, inside the same card: one side, one
      // stack of lives.
      ".rg-mates{display:flex;flex-direction:column;gap:5px;}",
      ".rg-mate{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 8px;",
      "  padding:4px 6px;border-radius:7px;border:1px solid rgba(126,199,227,.24);background:rgba(126,199,227,.07);}",
      ".rg-mate b{min-width:0;font-family:'Barlow Condensed',sans-serif;font-size:12.5px;letter-spacing:.02em;",
      "  color:#dbeef8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".rg-mate em{font-style:normal;font-size:10.5px;color:#9fb8c6;font-variant-numeric:tabular-nums;}",
      ".rg-mate .rf-track{grid-column:1 / -1;height:6px;}",
      ".rg-mate .rf-fill{background:linear-gradient(90deg,#3f8fbf,#7ec7e3);}",
      ".rg-mate.is-out b,.rg-mate.is-out em{opacity:.45;text-decoration:line-through;}",
      ".rg-lanes{display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:4px;}",
      ".rg-lanes .rf-gearbox{appearance:none;font:inherit;text-align:left;cursor:default;}",
      ".rg-lanes .rf-gearbox.is-live{cursor:pointer;}",
      ".rg-lanes .rf-gearbox[disabled]{opacity:.5;}",
      // The link line sits in the same column as Flee: it is part of the fight,
      // not a second window over it.
      ".rg-share-note{margin:0;padding:7px 9px;border-radius:8px;font-size:11.5px;line-height:1.35;",
      "  border:1px solid rgba(255,107,44,.4);background:rgba(255,107,44,.1);color:#ffd9a1;}",
      ".rg-share-note p{margin:0 0 5px;}",
      ".rg-link{display:flex;gap:6px;}",
      ".rg-link input{flex:1 1 auto;min-width:0;padding:5px 7px;border-radius:6px;background:#0a0c11;",
      "  border:1px solid rgba(255,107,44,.4);color:#ffd9a1;font-size:11.5px;}",
      ".rg-taken{color:#a9e7bf;font-weight:600;}",
      ".rg-log .rf-rows li.is-down span,.rg-log .rf-rows li.is-end span{color:#ff8f7a;font-weight:600;}",
      ".rg-log .rf-rows li.is-hit span{color:#ffd9a1;}",
      ".rg-log .rf-rows li.is-meet span{color:#9fc6e8;}",
      ".rg-log .rf-rows li.is-flee span{color:#c9c0b4;font-style:italic;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  /* The frame is the fight screen's own frame: the group fight replaces the solo
     one that was on the page, and a guest who came in on a link gets the same
     one built for them. Nothing floats over the game. */
  function mount(view) {
    css();
    var a = fightApi();
    if (a && a.css) a.css();
    state = view || state;
    var old = document.querySelector(".rf-backdrop");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    backdrop = document.createElement("div");
    backdrop.className = "rf-backdrop";
    backdrop.innerHTML =
      '<div class="rf-shell" role="dialog" aria-modal="true" aria-label="Group fight">' +
        '<header class="rf-head"><div><span class="rf-eyebrow">Group fight \u00b7 shared</span>' +
          '<h2 class="rg-name"></h2></div><div class="rf-grow"></div>' +
          '<div class="rf-clock"><span>Time left</span><b></b></div>' +
          '<button class="rf-x" type="button" data-rg="flee" aria-label="Flee">\u2715</button></header>' +
        '<div class="rf-duel">' +
          '<article class="rf-side is-me">' +
            '<div class="rf-namebar"><span class="rf-tag">You</span>' +
              '<strong class="rg-you-name"></strong></div>' +
            '<div class="rf-body">' +
              '<div class="rf-vitals"><span class="rf-track"><i class="rf-fill rg-you-fill"></i></span>' +
                '<b class="rg-you-hp"></b></div>' +
              '<div class="rg-mates"></div>' +
              '<div class="rg-lanes rf-gear"></div>' +
            "</div></article>" +
          '<div class="rf-mid"><span class="rf-vs">VS</span>' +
            '<div class="rf-odds"><b class="rg-share-me"></b><span>your side</span></div>' +
            '<div class="rf-odds"><b class="rg-share-them"></b><span>theirs</span></div>' +
            '<div class="rf-smoke rg-cover" hidden><b></b><span>cover</span></div></div>' +
          '<article class="rf-side is-them">' +
            '<div class="rf-namebar"><span class="rf-tag">Target</span>' +
              '<strong class="rg-them-name"></strong></div>' +
            '<div class="rf-body"><div class="rf-vitals"><span class="rf-track">' +
              '<i class="rf-fill rg-them-fill"></i></span><b class="rg-them-hp"></b></div></div></article>' +
        "</div>" +
        '<div class="rf-foot">' +
          '<section class="rf-log" aria-label="Fight log">' +
            '<header class="rf-log-head"><span>Action</span><span>Time</span></header>' +
            '<ol class="rf-rows"><li class="rf-empty">Waiting on the room\u2026</li></ol>' +
          "</section>" +
          '<section class="rf-call">' +
            '<div class="rg-share-note" hidden></div>' +
            '<p class="rf-turn"></p>' +
            '<div class="rg-outcome" hidden></div>' +
            '<button class="btn btn-primary btn-lg btn-full" type="button" data-rg="flee">Flee</button>' +
            '<button class="btn btn-primary btn-lg btn-full" type="button" data-rg="leave" hidden>Leave the street</button>' +
          "</section>" +
        "</div>" +
      "</div>";
    document.body.appendChild(backdrop);
    shell = backdrop.firstChild;
    backdrop.addEventListener("click", onClick);
    render();
    startPolling();
  }

  function close() {
    stopPolling();
    if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    backdrop = null;
    shell = null;
    state = null;
    appliedFor = "";
    copiedFor = "";
  }

  function startPolling() {
    stopPolling();
    poller = setInterval(poll, POLL);
    ticker = setInterval(paintClock, TICK);
  }
  function stopPolling() {
    if (poller) { clearInterval(poller); poller = null; }
    if (ticker) { clearInterval(ticker); ticker = null; }
  }

  function poll() {
    if (!lock || !lock.code) return;
    api("/api/room/state?code=" + encodeURIComponent(lock.code) + "&token=" + encodeURIComponent(lock.token))
      .then(function (res) {
        if (!res || res.error) {
          // The room is gone (expired, or settled on another device). The lock
          // goes with it, because there is no fight left to hold anyone in.
          clearLock();
          lock = null;
          close();
          return;
        }
        state = res.state;
        if (!shell) mount(state);
        else render();
        if (state && state.result) settle();
      });
  }

  /* ---------------------------------------------------------------- the paint */
  function laneBox(lane, v) {
    var on = !!lane.ready && !v.you.pick && v.you.hp > 0 && !v.you.down && !v.result;
    return '<button class="rf-gearbox' + (on ? " is-live" : "") + (lane.throw ? " is-hand" : " is-empty") +
      '" type="button" data-lane="' + esc(lane.lane) + '"' + (on ? "" : " disabled") + ">" +
      '<span class="rf-gearbox-label">' + esc(lane.label) + "</span>" +
      '<span class="rf-gearbox-foot"><span class="rf-gearbox-name">' + esc(lane.name) + "</span></span>" +
      "</button>";
  }

  function mateBar(o) {
    return '<div class="rg-mate' + (o.down || o.fled || o.hp <= 0 ? " is-out" : "") + '">' +
      "<b>" + esc(o.name) + (o.fled ? " (ran)" : o.down ? " (down)" : "") + "</b>" +
      "<em>" + Math.round(o.hp) + " / " + Math.round(o.maxHp) + "</em>" +
      '<span class="rf-track"><i class="rf-fill" style="width:' + pct(o.hp, o.maxHp) + '%"></i></span>' +
      "</div>";
  }

  function paintClock() {
    if (!shell || !state) return;
    var box = el(".rf-clock");
    if (!box) return;
    var left = Math.max(0, (state.endsAt || 0) - (Date.now() + offset));
    var b = box.querySelector("b");
    if (b) b.textContent = clock(left);
    box.className = "rf-clock" + (left <= 60000 ? " is-low" : "");
  }

  function render() {
    if (!shell || !state) return;
    var v = state;
    if (v.serverNow) offset = v.serverNow - Date.now();
    if (el(".rg-name")) el(".rg-name").textContent = v.enemy ? v.enemy.name : "The street";
    if (el(".rg-you-name")) el(".rg-you-name").textContent = (v.you && v.you.name) || "You";
    if (el(".rg-them-name")) el(".rg-them-name").textContent = (v.enemy && v.enemy.name) || "Target";

    var you = v.you || { hp: 0, maxHp: 1, lanes: [] };
    if (el(".rg-you-hp")) el(".rg-you-hp").textContent = Math.round(you.hp) + " / " + Math.round(you.maxHp);
    if (el(".rg-you-fill")) el(".rg-you-fill").style.width = pct(you.hp, you.maxHp) + "%";
    if (v.enemy) {
      if (el(".rg-them-hp")) el(".rg-them-hp").textContent = Math.round(v.enemy.hp) + " / " + Math.round(v.enemy.maxHp);
      if (el(".rg-them-fill")) el(".rg-them-fill").style.width = pct(v.enemy.hp, v.enemy.maxHp) + "%";
    }

    // Your friend's bar, right under yours.
    var mates = el(".rg-mates");
    if (mates) {
      mates.innerHTML = (v.others || []).map(mateBar).join("");
      mates.hidden = !(v.others && v.others.length);
    }

    var lanes = el(".rg-lanes");
    if (lanes) lanes.innerHTML = (you.lanes || []).map(function (l) { return laneBox(l, v); }).join("");

    var side = Math.round(you.hp || 0), sideMax = Math.round(you.maxHp || 1);
    (v.others || []).forEach(function (o) { side += o.hp; sideMax += o.maxHp; });
    if (el(".rg-share-me")) el(".rg-share-me").textContent = pct(side, sideMax) + "%";
    if (el(".rg-share-them") && v.enemy) el(".rg-share-them").textContent = pct(v.enemy.hp, v.enemy.maxHp) + "%";

    var cover = el(".rg-cover");
    if (cover) {
      cover.hidden = !(v.cover > 0);
      var c = cover.querySelector("b");
      if (c) c.textContent = v.cover > 0 ? v.cover : "";
    }

    // The room's table, not this seat's copy of it: the same lines, in the same
    // order, on every phone in the fight.
    var rows = el(".rf-rows");
    if (rows) {
      var log = v.log || [];
      rows.innerHTML = log.length
        ? log.map(function (l) {
            return '<li class="is-' + esc(l.kind) + '"><span>' + esc(l.text) + "</span><time>" +
              (l.t == null ? "" : stamp(l.t)) + "</time></li>";
          }).join("")
        : '<li class="rf-empty">Nothing thrown yet. Both of you swing, then the target answers.</li>';
      rows.scrollTop = rows.scrollHeight;
    }

    paintShare(v);
    paintCall(v);
    paintClock();
  }

  /* The link is made and copied on the press, so this is the receipt, not a
     second step: it stays up while the fight is still waiting for a backup. */
  function paintShare(v) {
    var note = el(".rg-share-note");
    if (!note) return;
    var open = v.status === "open" && !v.result && v.code;
    note.hidden = !open;
    if (!open) return;
    var link = linkFor(v.code);
    var fresh = copiedFor === v.code;
    note.innerHTML = "<p>" + (fresh ? "Link copied." : "Send this link.") +
      " The fight is already running and it will still be running when they open it.</p>" +
      '<div class="rg-link"><input readonly value="' + esc(link) + '" aria-label="Join link">' +
      '<button class="btn btn-sm" type="button" data-rg="copy">' + (fresh ? "Copied" : "Copy") + "</button></div>";
  }

  function paintCall(v) {
    var turn = el(".rf-turn");
    var out = el(".rg-outcome");
    var flee = el('.rf-call [data-rg="flee"]');
    var stay = el('.rf-call [data-rg="leave"]');
    var done = !!v.result;
    if (flee) flee.hidden = done;
    if (stay) stay.hidden = !done;
    if (out) {
      out.hidden = !done;
      if (done) {
        var win = won(v.result);
        out.className = "rg-outcome" + (win ? "" : " is-bad");
        out.innerHTML = outcome(v);
      }
    }
    if (!turn) return;
    turn.hidden = false;
    if (done) {
      turn.textContent = "The fight is settled. Leaving puts you back on the street with the result already in your save.";
      return;
    }
    if (v.you && v.you.down) { turn.textContent = "You are down. Your side fights on without you."; return; }
    if (v.you && v.you.pick) {
      turn.textContent = "You have swung. Waiting for " + ((v.others && v.others[0] && v.others[0].name) || "your backup") + "\u2026";
      return;
    }
    turn.textContent = v.status === "open"
      ? "No one has taken the other side yet. You can keep swinging while you wait."
      : "Pick a box. Everyone in the fight swings before the target answers.";
  }

  function won(res) {
    return res.kind === "win" || (res.kind === "timeout" && !!res.win);
  }

  function outcome(v) {
    var res = v.result;
    var win = won(res);
    var facts = [];
    if (res.mug > 0) facts.push(["Mugged", money(res.mug) + (res.mugSeat === (v.you && v.you.seat) ? " (yours)" : " (theirs)")]);
    if (res.kind === "timeout") facts.push(["Called", win ? "on the clock, your side ahead" : "on the clock, their side ahead"]);
    if (v.enemy) facts.push(["Target", res.enemy && res.enemy.taken ? "hospital, " + res.enemy.taken + " taken" : "still standing"]);
    return "<strong>" + (win ? "Victory" : "Defeat") + "</strong><dl>" +
      facts.map(function (f) { return "<dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd>"; }).join("") +
      "</dl>";
  }

  /* ------------------------------------------------------------------ the clicks */
  function onClick(e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-lane],[data-rg]") : null;
    if (!b || !shell) return;
    e.preventDefault();
    var lane = b.getAttribute("data-lane");
    if (lane) { pick(lane); return; }
    var what = b.getAttribute("data-rg");
    if (what === "flee") fleeOrLeave();
    else if (what === "copy") {
      if (!state || !state.code) return;
      copiedFor = copyText(linkFor(state.code)) ? state.code : "";
      render();
    } else if (what === "leave") leave();
  }

  function onKey(e) {
    if (!shell) return;
    if (e.key === "Escape" || e.keyCode === 27) fleeOrLeave();
  }

  function pick(lane) {
    if (busy || !lock || !state || state.result) return;
    busy = true;
    api("/api/room/pick", { method: "POST", body: { code: lock.code, token: lock.token, lane: lane } })
      .then(function (res) {
        busy = false;
        if (res && res.error) {
          var turn = el(".rf-turn");
          if (turn) turn.textContent = res.error;
          return;
        }
        if (res.state) { state = res.state; render(); }
      });
  }

  function fleeOrLeave() {
    if (!state) return;
    if (state.result) { leave(); return; }
    if (busy || !lock) return;
    busy = true;
    api("/api/room/flee", { method: "POST", body: { code: lock.code, token: lock.token } })
      .then(function (res) {
        busy = false;
        if (res && res.error) return;
        if (res.state) { state = res.state; render(); }
      });
  }

  /* The server has already decided. What is left is putting this seat's share
     into this save, once, and then letting the lock go. */
  function settle() {
    if (!state || !state.result || !lock) return;
    var res = state.result;
    if (appliedFor === lock.code) return;
    appliedFor = lock.code;
    var mine = null;
    (res.seats || []).forEach(function (s) { if (s.seat === lock.seat) mine = s; });
    var friend = ((state.others || [])[0] || {}).name || "";
    var win = res.kind === "win" || (res.kind === "timeout" && res.win);
    var payload = {
      action: "groupOutcome",
      rivalId: lock.rivalId || "",
      seat: lock.seat,
      win: win,
      hospital: !win && !!(mine && (mine.hospital || mine.down)),
      hp: mine ? mine.hp : 0,
      taken: mine ? mine.taken : 0,
      mug: res.mug || 0,
      mugSeat: res.mugSeat == null ? null : res.mugSeat,
      enemyTaken: res.enemy ? res.enemy.taken : 0,
      friend: friend
    };
    window.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (out) {
      if (out && out.result) lock.result = out.result;
      lock.applied = lock.code;
      writeLock(lock);
      try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
    }).catch(function () {});
  }

  function leave() {
    clearLock();
    lock = null;
    close();
    var a = fightApi();
    if (a && a.close) a.close();
    try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
  }

  /* ------------------------------------------------------------------- boot */
  function boot() {
    var join = /[?&]join=([A-Za-z0-9]{4,12})/.exec(location.search || "");
    var saved = readLock();
    if (join) {
      if (saved && saved.code === join[1].toUpperCase()) { lock = saved; resume(); return; }
      joinCode(join[1].toUpperCase());
      return;
    }
    if (saved && saved.code && saved.token) {
      lock = saved;
      resume();
    }
  }

  document.addEventListener("keydown", onKey, true);

  window.__riftGroup = {
    offer: offer,
    withdraw: withdraw,
    joinCode: joinCode,
    state: function () { return state; },
    // True from the moment the room owns the fight: the solo screen stands down
    // and this one is the whole game.
    active: function () { return !!(lock && shell); },
    pick: pick,
    flee: fleeOrLeave,
    leave: leave
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
