/* The gate: asks the server who is playing before the game starts.
   Signed out -> sign-in card. No row -> handle card. A row -> the game.
   The bundle's /api/me is held until a player is known, so the game cannot
   draw behind the card. */
(function (window) {
  "use strict";

  var inner = window.fetch;
  var release = null;
  var ready = new Promise(function (res) { release = res; });

  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    if (url.indexOf("/api/me") !== -1 && !window.__riftPlayer) {
      return ready.then(function () { return inner(input, init); });
    }
    return inner(input, init);
  };

  function ask() {
    return inner("/api/whoami", {
      credentials: "same-origin",
      cache: "no-store",
      headers: { accept: "application/json" },
    });
  }

  var CSS = `
#rift-gate{position:fixed;inset:0;z-index:80;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px;background:var(--bg);background-image:var(--body-bg)}
#rift-gate[hidden]{display:none}
.rift-gate-card{width:min(640px,100%);margin:40px auto;padding:32px 36px 28px;background:var(--panel-grad);border:2px solid var(--ink);box-shadow:4px 4px 0 #00000080;color:var(--panel-ink);font-family:var(--font-entry)}
.rift-gate-card[hidden]{display:none}
.rift-gate-stamp{display:inline-block;margin-bottom:18px;padding:6px 10px;border:2px solid var(--stamp);color:var(--stamp);font-family:var(--font-form);font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;transform:rotate(-2deg)}
.rift-gate-title{margin:0 0 14px;font-family:var(--font-form);font-size:44px;font-weight:700;line-height:1.02;letter-spacing:.005em;text-transform:uppercase;color:var(--panel-ink)}
.rift-gate-warn{margin:0 0 14px;padding-left:12px;border-left:3px solid var(--stamp);font-size:15px;line-height:1.5;color:var(--stamp)}
.rift-gate-body{margin:0 0 18px;font-size:14.5px;line-height:1.6}
.rift-gate-label{margin:0 0 8px;font-family:var(--font-form);font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--ink-dim)}
.rift-gate-fine{margin:12px 0 0;font-size:11.5px;line-height:1.5;color:var(--ink-dim)}
.rift-gate-say{margin:12px 0 0;min-height:18px;font-size:12.5px;line-height:1.45;color:var(--ink-dim)}
.rift-gate-say.is-bad{color:var(--stamp)}
.rift-gate-say.is-ok{color:var(--ledger)}
.rift-gate-foot{margin:22px 0 0;padding-top:12px;border-top:1px dashed var(--line-soft);font-family:var(--font-form);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-dim)}
.rift-gate-form{display:flex;flex-direction:column;gap:8px}
.rift-gate-form .input{width:100%;font-size:15px}
.rift-gate-enter{margin-top:6px}
@media (max-width:600px){
  #rift-gate{padding:12px}
  .rift-gate-card{margin:12px 0 24px;padding:20px 16px 18px;box-shadow:3px 3px 0 #00000080}
  .rift-gate-stamp{margin-bottom:14px}
  .rift-gate-title{font-size:30px;line-height:1.05}
  .rift-gate-warn{font-size:14px}
  .rift-gate-body{font-size:13.5px}
  .rift-gate-fine{font-size:11px}
  .rift-gate-enter{width:100%}
}
`;

  var MARKUP = `
<div id="rift-gate" hidden>
  <section class="rift-gate-card" id="rift-gate-check" hidden>
    <span class="rift-gate-stamp">INTAKE</span>
    <h1 class="rift-gate-title">Rift City</h1>
    <p class="rift-gate-say" id="rift-gate-check-say" aria-live="polite">Checking your file…</p>
    <div class="rift-gate-actions btn-row" id="rift-gate-check-actions"></div>
  </section>

  <section class="rift-gate-card" id="rift-gate-signin" hidden>
    <span class="rift-gate-stamp">INTAKE</span>
    <h1 class="rift-gate-title">Nobody starts clean.</h1>
    <p class="rift-gate-warn">This is a shared city. Other players can attack you, and you can attack them.</p>
    <p class="rift-gate-body">One sign-in, one name, one life. The name you take here is the name the city knows you by.</p>
    <p class="rift-gate-label">Sign in</p>
    <div class="rift-gate-actions btn-row">
      <a class="btn" href="/auth/freebuff/signin?returnTo=/">Continue with Google</a>
      <a class="btn" href="/auth/freebuff/signin?returnTo=/">Continue with GitHub</a>
      <a class="btn" href="/auth/freebuff/signin?returnTo=/">Continue with Apple</a>
    </div>
    <p class="rift-gate-fine">All three go through Freebuff, our sign-in provider. It asks which account you want on the next screen, then brings you back here.</p>
    <p class="rift-gate-say" id="rift-gate-signin-say" aria-live="polite"></p>
    <p class="rift-gate-foot">No passwords. Your session lives in a secure cookie, not in this browser's storage.</p>
  </section>

  <section class="rift-gate-card" id="rift-gate-handle" hidden>
    <span class="rift-gate-stamp">NAME</span>
    <h1 class="rift-gate-title">What do they call you?</h1>
    <p class="rift-gate-body">This is the name other players see on the target list and the leaderboard. There is one, so pick it like it matters.</p>
    <form class="rift-gate-form" id="rift-gate-form">
      <label class="rift-gate-label" for="rift-gate-name">Street name</label>
      <input class="input" id="rift-gate-name" maxlength="18" autocomplete="off" spellcheck="false" placeholder="e.g. Vex Marlow" />
      <p class="rift-gate-say" id="rift-gate-say" aria-live="polite">Three to eighteen characters. Letters, numbers, spaces, and _ . - ' only.</p>
      <button class="btn btn-primary rift-gate-enter" id="rift-gate-submit" type="submit">Enter the city</button>
    </form>
    <p class="rift-gate-foot">You start with $2,500 and a switchblade. The rest you take.</p>
  </section>
</div>
`;

  var HINT_EMPTY = "Three to eighteen characters. Letters, numbers, spaces, and _ . - ' only.";
  var HINT_SHORT = "At least three characters.";
  var HINT_OK = "That name will do.";

  var gate, checkCard, signinCard, handleCard;
  var checkSay, checkActions, signinSay, handleSay;
  var field, form, submit;
  var inflight = false;
  var timer = null;

  function setSay(el, text, kind) {
    el.textContent = text;
    el.className = "rift-gate-say" + (kind ? " is-" + kind : "");
  }

  function showCard(id) {
    gate.hidden = false;
    checkCard.hidden = id !== "rift-gate-check";
    signinCard.hidden = id !== "rift-gate-signin";
    handleCard.hidden = id !== "rift-gate-handle";
    if (window.RC && window.RC.shell && window.RC.shell.fitButtons) window.RC.shell.fitButtons();
  }

  function hide() {
    gate.hidden = true;
    checkCard.hidden = true;
    signinCard.hidden = true;
    handleCard.hidden = true;
  }

  function updateHint() {
    var v = field.value;
    if (!v.length) setSay(handleSay, HINT_EMPTY, "");
    else if (v.length < 3) setSay(handleSay, HINT_SHORT, "bad");
    else setSay(handleSay, HINT_OK, "ok");
    if (!inflight) submit.disabled = v.length < 3;
  }

  function showChecking() {
    setSay(checkSay, "Checking your file…", "");
    checkActions.innerHTML = "";
    showCard("rift-gate-check");
  }

  function showError() {
    setSay(checkSay, "The city did not answer. Try again.", "bad");
    checkActions.innerHTML = "";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-primary";
    btn.textContent = "Try again";
    btn.addEventListener("click", function () {
      showChecking();
      runAsk(false);
    });
    checkActions.appendChild(btn);
    showCard("rift-gate-check");
  }

  function showSignin(say) {
    setSay(signinSay, say || "", say ? "bad" : "");
    showCard("rift-gate-signin");
  }

  function showHandle(suggested) {
    inflight = false;
    field.value = typeof suggested === "string" ? suggested : "";
    submit.textContent = "Enter the city";
    submit.disabled = field.value.length < 3;
    setSay(handleSay, HINT_EMPTY, "");
    updateHint();
    showCard("rift-gate-handle");
  }

  function start(player) {
    window.__riftPlayer = player;
    try {
      var s = RC.save.load() || RC.save.newGame();
      if (s && s.player && s.player.name !== player.handle) {
        s.player.name = player.handle;
        RC.save.save(s);
      }
      // The shim warms its state before this script boots, so the live copy
      // needs the same name or its next /api/me write would put the empty one back.
      var live = RC.save.state && RC.save.state();
      if (live && live.player && live.player.name !== player.handle) {
        live.player.name = player.handle;
      }
    } catch (err) {
      /* A save that cannot be read is the game's problem, not the gate's:
         the game opens and the bundle's own name screen asks again. */
    }
    hide();
    release();
  }

  function handleWhoami(status, data) {
    if (status === 200 && data && data.needs_handle === false && data.player) {
      start(data.player);
      return;
    }
    if (status === 200 && data && data.needs_handle === true) {
      showHandle(data.suggested);
      return;
    }
    if (status === 401) {
      showSignin("");
      return;
    }
    showError();
  }

  function runAsk(withDelay) {
    if (timer) { clearTimeout(timer); timer = null; }
    if (withDelay) {
      timer = setTimeout(function () {
        timer = null;
        showChecking();
      }, 250);
    }
    ask().then(function (res) {
      if (timer) { clearTimeout(timer); timer = null; }
      return res.json().catch(function () { return null; }).then(function (data) {
        handleWhoami(res.status, data);
      });
    }).catch(function () {
      if (timer) { clearTimeout(timer); timer = null; }
      showError();
    });
  }

  function finishPost(status, data) {
    if (status === 200 && data && data.player) {
      setSay(handleSay, "Welcome to the city, " + data.player.handle + ".", "ok");
      submit.textContent = "Enter the city";
      submit.disabled = true;
      setTimeout(function () { start(data.player); }, 1200);
      return;
    }
    if (status === 409) {
      setSay(handleSay, (data && data.error) || "That name is taken. Pick another.", "bad");
      inflight = false;
      submit.textContent = "Enter the city";
      submit.disabled = field.value.length < 3;
      field.focus();
      field.select();
      return;
    }
    if (status === 400) {
      setSay(handleSay, (data && data.error) || "Pick a name with at least three characters.", "bad");
      inflight = false;
      submit.textContent = "Enter the city";
      submit.disabled = field.value.length < 3;
      field.focus();
      return;
    }
    if (status === 401) {
      inflight = false;
      submit.textContent = "Enter the city";
      showSignin("Your sign-in expired. Sign in again.");
      return;
    }
    setSay(handleSay, "The city did not answer. Try again.", "bad");
    inflight = false;
    submit.textContent = "Enter the city";
    submit.disabled = field.value.length < 3;
  }

  function onSubmit(ev) {
    ev.preventDefault();
    if (inflight) return;
    var handle = field.value;
    if (handle.length < 3) return;
    inflight = true;
    submit.disabled = true;
    submit.textContent = "Entering…";
    inner("/api/player/handle", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ handle: handle }),
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        finishPost(res.status, data);
      });
    }).catch(function () {
      setSay(handleSay, "The city did not answer. Try again.", "bad");
      inflight = false;
      submit.textContent = "Enter the city";
      submit.disabled = field.value.length < 3;
    });
  }

  function boot() {
    if (!document.getElementById("rift-gate-style")) {
      var st = document.createElement("style");
      st.id = "rift-gate-style";
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    var wrap = document.createElement("div");
    wrap.innerHTML = MARKUP;
    gate = wrap.firstElementChild;
    document.body.appendChild(gate);
    var actionRows = gate.querySelectorAll(".rift-gate-actions");
    for (var ai = 0; ai < actionRows.length; ai++) actionRows[ai].classList.add("btn-row");

    checkCard = document.getElementById("rift-gate-check");
    signinCard = document.getElementById("rift-gate-signin");
    handleCard = document.getElementById("rift-gate-handle");
    checkSay = document.getElementById("rift-gate-check-say");
    checkActions = document.getElementById("rift-gate-check-actions");
    signinSay = document.getElementById("rift-gate-signin-say");
    handleSay = document.getElementById("rift-gate-say");
    field = document.getElementById("rift-gate-name");
    form = document.getElementById("rift-gate-form");
    submit = document.getElementById("rift-gate-submit");

    field.addEventListener("input", function () {
      field.value = field.value.replace(/[^A-Za-z0-9 _.\-']/g, "").trim().slice(0, 18);
      updateHint();
    });
    form.addEventListener("submit", onSubmit);

    runAsk(true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
