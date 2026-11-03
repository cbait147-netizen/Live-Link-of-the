/* === Group fight ===
   A fight with a friend in it cannot be run by either phone: two people looking
   at the same fight need one copy of it, so the server keeps the bars and the log
   (see room-core.mjs) and this screen is only a window onto that. It also gives
   the fight its one unbreakable rule - from the moment you call backup until the
   room is settled, this screen is the whole game. Closing the tab does not leave
   the fight: reopening puts you straight back in it.

   Two ways in. The first friend presses Backup on a live solo fight and gets a
   short link. The second friend opens that link, and their own body walks into
   the same room - no account, no save to merge, just a seat at the table. */
(function () {
  var LOCK = "rift.group";
  var POLL = 1500;

  var shell = null, timer = null, state = null, lock = null, busy = false;
  var offerBtn = null, context = null, appliedFor = "";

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
    var left = Math.max(0, Math.floor(ms / 1000));
    var m = Math.floor(left / 60), s = left % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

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

  /* The body that walks into the room: this player, as they are right now. */
  function myFighter(hp, maxHp) {
    var s = stateOf(), a = fightApi();
    if (!s || !a) return null;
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
    if (!s) return null;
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
    offerBtn.title = "Call someone in: they join this fight from a link";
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
    api("/api/room/create", { method: "POST", body: { me: me, rival: rival } }).then(function (res) {
      busy = false;
      if (!res || res.error) {
        if (offerBtn) { offerBtn.disabled = false; offerBtn.textContent = "Backup"; }
        window.alert(res && res.error ? res.error : "That did not go through.");
        return;
      }
      lock = { code: res.code, seat: res.seat, token: res.token, rivalId: context.rivalId, applied: "" };
      writeLock(lock);
      withdraw();
      open(res.state);
    });
  }

  /* ---------------------------------------------------------------- the join */
  function joinCode(code) {
    var me = myFighter();
    if (!me) return;
    var s = stateOf();
    if (s && s.player.hospitalUntil > Date.now()) {
      showBoot("You are in no state to answer a call.", "Get out of hospital first.");
      return;
    }
    busy = true;
    api("/api/room/join", { method: "POST", body: { code: code, me: me } }).then(function (res) {
      busy = false;
      if (!res || res.error) {
        showBoot("That call went to nothing.", res && res.error ? res.error : "Try the link again.");
        return;
      }
      lock = { code: res.code, seat: res.seat, token: res.token, rivalId: "", applied: "" };
      writeLock(lock);
      open(res.state);
    });
  }

  function resume() {
    poll();
  }

  /* ---------------------------------------------------------------- the screen */
  function css() {
    if (document.getElementById("rift-group-style")) return;
    var st = document.createElement("style");
    st.id = "rift-group-style";
    st.textContent = [
      ".rg-backdrop{position:fixed;top:0;right:0;bottom:0;left:0;z-index:190;display:flex;align-items:flex-start;",
      "  justify-content:center;padding:clamp(6px,2vw,26px);background:rgba(4,5,8,.92);overflow:auto;}",
      ".rg-shell{width:100%;max-width:860px;margin:auto;background:linear-gradient(180deg,#12141a,#0b0d12);",
      "  border:1px solid var(--line,#262a34);border-radius:14px;box-shadow:0 30px 90px rgba(0,0,0,.8);}",
      ".rg-head{display:flex;align-items:center;gap:12px;padding:11px 14px;border-bottom:1px solid rgba(255,107,44,.45);",
      "  background:linear-gradient(100deg,rgba(255,107,44,.4),rgba(255,95,95,.16) 48%,rgba(23,26,33,0) 90%);",
      "  border-radius:13px 13px 0 0;box-shadow:inset 3px 0 0 var(--accent,#ff6b2c);}",
      ".rg-head h2{margin:0;font-family:'Barlow Condensed',sans-serif;font-size:20px;letter-spacing:.04em;",
      "  text-transform:uppercase;color:var(--accent-2,#ffb347);line-height:1.05;}",
      ".rg-eyebrow{display:block;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#cfc4b8;}",
      ".rg-grow{flex:1 1 auto;}",
      ".rg-clock{display:flex;flex-direction:column;align-items:flex-end;line-height:1.05;}",
      ".rg-clock span{font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:#cfc4b8;}",
      ".rg-clock b{font-family:'Barlow Condensed',sans-serif;font-size:21px;color:#ffd9a1;letter-spacing:.04em;}",
      ".rg-clock.is-low b{color:#ff6b6b;}",
      ".rg-share{padding:10px 14px;border-bottom:1px solid rgba(255,107,44,.22);background:rgba(255,107,44,.06);}",
      ".rg-share p{margin:0 0 6px;font-size:12.5px;color:#e3d9cd;}",
      ".rg-link{display:flex;gap:8px;}",
      ".rg-link input{flex:1 1 auto;min-width:0;padding:8px 10px;border-radius:8px;background:#0a0c11;",
      "  border:1px solid var(--line,#262a34);color:#ffd9a1;font-size:12.5px;}",
      ".rg-bars{display:flex;flex-direction:column;gap:7px;padding:12px 14px 4px;}",
      ".rg-bar{display:grid;grid-template-columns:minmax(84px,auto) 1fr auto;align-items:center;gap:9px;",
      "  font-size:12.5px;color:#d8d2c8;}",
      ".rg-bar b{font-family:'Barlow Condensed',sans-serif;font-size:15px;color:#fff;letter-spacing:.02em;",
      "  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".rg-bar em{font-style:normal;font-size:11.5px;color:#bdb6ab;}",
      ".rg-track{position:relative;height:9px;border-radius:6px;background:rgba(255,255,255,.09);overflow:hidden;}",
      ".rg-fill{position:absolute;top:0;bottom:0;left:0;border-radius:6px;background:linear-gradient(90deg,#3fbf6b,#7ee39b);",
      "  transition:width .3s ease;}",
      ".rg-bar.is-them .rg-fill{background:linear-gradient(90deg,#c2503f,#e8895e);}",
      ".rg-bar.is-friend .rg-fill{background:linear-gradient(90deg,#3f8fbf,#7ec7e3);}",
      ".rg-bar.is-out b,.rg-bar.is-out em{opacity:.45;text-decoration:line-through;}",
      ".rg-log{margin:8px 14px 0;border:1px solid var(--line,#262a34);border-radius:10px;background:#0a0c11;}",
      ".rg-log ol{list-style:none;margin:0;padding:8px 10px;max-height:min(38vh,300px);overflow:auto;",
      "  display:flex;flex-direction:column;gap:4px;}",
      ".rg-log li{font-size:12.5px;line-height:1.35;color:#d8d2c8;}",
      ".rg-log li.is-hit{color:#ffd9a1;}",
      ".rg-log li.is-down,.rg-log li.is-end{color:#ff8f7a;font-weight:600;}",
      ".rg-log li.is-meet{color:#9fc6e8;}",
      ".rg-log li.is-flee{color:#c9c0b4;font-style:italic;}",
      ".rg-actions{display:flex;flex-wrap:wrap;gap:8px;padding:12px 14px;}",
      ".rg-actions .btn{flex:0 1 auto;}",
      ".rg-actions .btn.is-throw{border-color:rgba(255,107,44,.5);}",
      ".rg-turn{flex:1 1 100%;margin:0;font-size:12px;color:#cfc4b8;min-height:16px;}",
      ".rg-outcome{margin:0 14px 12px;padding:11px 13px;border-radius:10px;border:1px solid rgba(126,227,155,.4);",
      "  background:linear-gradient(180deg,rgba(63,191,107,.16),rgba(63,191,107,.03));}",
      ".rg-outcome.is-bad{border-color:rgba(255,95,95,.4);background:linear-gradient(180deg,rgba(255,95,95,.15),rgba(255,95,95,.03));}",
      ".rg-outcome strong{display:block;font-family:'Barlow Condensed',sans-serif;font-size:19px;letter-spacing:.05em;",
      "  text-transform:uppercase;color:#ffe6c9;margin-bottom:6px;}",
      ".rg-outcome dl{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;margin:0;font-size:12.5px;}",
      ".rg-outcome dt{color:#bdb6ab;}",
      ".rg-outcome dd{margin:0;color:#fff;}",
      ".rg-backup{flex:0 0 auto;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function showBoot(title, sub) {
    css();
    var back = document.createElement("div");
    back.className = "rg-backdrop";
    back.innerHTML = '<div class="rg-shell"><header class="rg-head"><div><span class="rg-eyebrow">Group fight</span>' +
      '<h2>' + esc(title) + '</h2></div></header><div class="rg-actions"><p class="rg-turn">' + esc(sub) + "</p></div></div>";
    document.body.appendChild(back);
  }

  function open(view) {
    css();
    state = view;
    if (shell) {
      render();
      return;
    }
    var back = document.createElement("div");
    back.className = "rg-backdrop";
    back.innerHTML = '<div class="rg-shell" role="dialog" aria-modal="true" aria-label="Group fight">' +
      '<header class="rg-head"><div><span class="rg-eyebrow">Group fight \u00b7 shared</span><h2 class="rg-name"></h2></div>' +
      '<div class="rg-grow"></div><div class="rg-clock"><span>Time left</span><b>10:00</b></div></header>' +
      '<div class="rg-share" hidden></div>' +
      '<div class="rg-bars"></div>' +
      '<div class="rg-log"><ol></ol></div>' +
      '<div class="rg-foot-slot"></div>' +
      "</div>";
    document.body.appendChild(back);
    shell = back;
    render();
    startPolling();
  }

  function close() {
    stopPolling();
    if (shell && shell.parentNode) shell.parentNode.removeChild(shell);
    shell = null;
    state = null;
    appliedFor = "";
  }

  function startPolling() {
    stopPolling();
    timer = setInterval(poll, POLL);
  }
  function stopPolling() {
    if (timer) { clearInterval(timer); timer = null; }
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
          if (shell) close();
          return;
        }
        if (!shell) open(res.state); else { state = res.state; render(); }
        if (state && state.result) settle();
      });
  }

  /* ---------------------------------------------------------------- the paint */
  function bar(name, hp, maxHp, cls, note) {
    return '<div class="rg-bar ' + cls + (hp <= 0 ? " is-out" : "") + '">' +
      "<b>" + esc(name) + "</b>" +
      '<div class="rg-track"><i class="rg-fill" style="width:' + pct(hp, maxHp) + '%"></i></div>' +
      "<em>" + esc(note || (hp + " / " + maxHp)) + "</em></div>";
  }

  function render() {
    if (!shell || !state) return;
    var v = state;
    var nameEl = shell.querySelector(".rg-name");
    if (nameEl) nameEl.textContent = v.enemy ? v.enemy.name : "The street";
    var left = (v.endsAt || 0) - ((v.serverNow || Date.now()) + (Date.now() - (v.serverNow || Date.now())));
    left = (v.endsAt || 0) - Date.now();
    var clockEl = shell.querySelector(".rg-clock");
    if (clockEl) {
      clockEl.querySelector("b").textContent = clock(left);
      clockEl.className = "rg-clock" + (left < 60000 ? " is-low" : "");
    }

    var bars = "";
    if (v.you) bars += bar(v.you.name + " (you)", v.you.hp, v.you.maxHp, "", v.you.down ? "down" : null);
    (v.others || []).forEach(function (o) {
      bars += bar(o.name, o.hp, o.maxHp, "is-friend", o.down ? "down" : o.fled ? "ran" : null);
    });
    if (v.enemy) bars += bar(v.enemy.name, v.enemy.hp, v.enemy.maxHp, "is-them");
    var box = shell.querySelector(".rg-bars");
    if (box) box.innerHTML = bars;

    var ol = shell.querySelector(".rg-log ol");
    if (ol) {
      ol.innerHTML = (v.log || []).map(function (l) {
        return '<li class="is-' + esc(l.kind) + '">' + esc(l.text) + "</li>";
      }).join("");
      ol.scrollTop = ol.scrollHeight;
    }

    var share = shell.querySelector(".rg-share");
    if (share) {
      var alone = v.status === "open";
      share.hidden = !alone;
      if (alone && v.code) {
        var link = location.origin + "/?join=" + v.code;
        share.innerHTML = "<p>Backup called. Send this to whoever is coming \u2014 the fight is already running, and it will still be running when they open it.</p>" +
          '<div class="rg-link"><input readonly value="' + esc(link) + '" aria-label="Join link">' +
          '<button class="btn btn-sm btn-gold" type="button" data-rg="copy">Copy</button></div>';
      }
    }

    var foot = shell.querySelector(".rg-foot-slot");
    if (!foot) return;
    foot.innerHTML = footFor(v);
    wire(foot);
  }

  function footFor(v) {
    if (v.result) {
      var res = v.result;
      var win = res.kind === "win" || (res.kind === "timeout" && res.win);
      var facts = [];
      if (res.mug > 0) facts.push(["Mugged", money(res.mug) + (res.mugSeat === (v.you && v.you.seat) ? " (yours)" : " (theirs)")]);
      if (res.kind === "timeout") facts.push(["Called", win ? "on the clock, your side ahead" : "on the clock, their side ahead"]);
      if (v.enemy) facts.push(["Target", res.enemy && res.enemy.taken ? "hospital, " + res.enemy.taken + " taken" : "still standing"]);
      return '<div class="rg-outcome' + (win ? "" : " is-bad") + '"><strong>' + (win ? "Victory" : "Defeat") + "</strong><dl>" +
        facts.map(function (f) { return "<dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd>"; }).join("") +
        "</dl></div>" +
        '<div class="rg-actions"><button class="btn btn-primary" type="button" data-rg="leave">Leave the street</button>' +
        '<p class="rg-turn">The fight is settled. Leaving puts you back on the street with the result already in your save.</p></div>';
    }
    var lanes = (v.you && v.you.lanes) || [];
    var btns = lanes.map(function (l) {
      return '<button class="btn btn-sm' + (l.throw ? " is-throw" : "") + '" type="button" data-lane="' + esc(l.lane) + '"' +
        (l.ready && !v.you.pick && v.you.hp > 0 && !v.you.down ? "" : " disabled") + ">" +
        esc(l.label) + ": " + esc(l.name) + "</button>";
    }).join("");
    var waiting = v.you && v.you.pick
      ? "You have swung. Waiting for " + ((v.others && v.others[0] && v.others[0].name) || "your backup") + "\u2026"
      : v.status === "open"
        ? "No one has taken the other side yet. You can keep swinging while you wait."
        : "Pick a box. Both friends swing before the target answers.";
    return '<div class="rg-actions">' + btns +
      '<button class="btn btn-sm" type="button" data-rg="flee">Flee</button>' +
      '<p class="rg-turn">' + esc(waiting) + "</p></div>";
  }

  function wire(foot) {
    var lanes = foot.querySelectorAll("[data-lane]");
    for (var i = 0; i < lanes.length; i++) {
      lanes[i].addEventListener("click", function () { pick(this.getAttribute("data-lane")); });
    }
    foot.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-rg]") : null;
      if (!b || busy) return;
      var what = b.getAttribute("data-rg");
      if (what === "leave") leave();
      else if (what === "flee") fleeRoom();
    });
    var copy = shell && shell.querySelector('[data-rg="copy"]');
    if (copy) copy.addEventListener("click", function () {
      var input = shell.querySelector(".rg-link input");
      if (!input) return;
      input.select();
      try {
        if (navigator.clipboard) navigator.clipboard.writeText(input.value);
        else document.execCommand("copy");
        copy.textContent = "Copied";
      } catch (e) { copy.textContent = "Select it"; }
    });
  }

  function pick(lane) {
    if (busy || !lock) return;
    busy = true;
    api("/api/room/pick", { method: "POST", body: { code: lock.code, token: lock.token, lane: lane } })
      .then(function (res) {
        busy = false;
        if (res && res.error) {
          var turn = shell && shell.querySelector(".rg-turn");
          if (turn) turn.textContent = res.error;
          return;
        }
        if (res.state) { state = res.state; render(); }
      });
  }

  function fleeRoom() {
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
      writeLock(lock);
      lock.applied = lock.code;
      writeLock(lock);
      try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
    }).catch(function () {});
  }

  function leave() {
    clearLock();
    lock = null;
    close();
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

  window.__riftGroup = {
    offer: offer,
    withdraw: withdraw,
    // Used by tests and by the join link.
    joinCode: joinCode,
    state: function () { return state; }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
