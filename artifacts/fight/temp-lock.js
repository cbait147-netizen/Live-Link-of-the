/* === Temp use lock ===
   The temp slot holds one item until a fight spends it. While it does, the Use
   button for every temp item on the Items page is disabled, so a second grenade
   cannot be popped over the top of the one already loaded and quietly wasted.
   The action layer refuses the same thing, so the lock is only the visible half.

   The app owns that button and re-renders it whenever it refetches state, so the
   lock is repainted on every DOM change instead of being set once. Buttons are
   marked as ours while locked, which is what lets the lock come back off when
   the slot empties. */
(function () {
  "use strict";

  function api() { return window.__rift; }

  function loaded() {
    var r = api();
    return !!(r && r.state && r.state.player && (r.state.player.smoke || 0) > 0);
  }

  function tempNames() {
    var r = api(), ids = [], out = [], i;
    if (!r || !r.fight || !r.fight.temps) return out;
    ids = r.fight.temps();
    for (i = 0; i < ids.length; i++) out.push(r.fight.itemName(ids[i]));
    return out;
  }

  function paint() {
    var on = loaded(), names = on ? tempNames() : [], rows = document.querySelectorAll(".row");
    var i, j, k;
    for (i = 0; i < rows.length; i++) {
      var row = rows[i], txt = row.textContent || "", hit = false;
      for (j = 0; j < names.length; j++) {
        if (names[j] && txt.indexOf(names[j]) !== -1) { hit = true; break; }
      }
      var buttons = row.querySelectorAll("button");
      for (k = 0; k < buttons.length; k++) {
        var b = buttons[k];
        if ((b.textContent || "").trim() !== "Use") continue;
        if (hit) {
          if (!b.disabled) b.disabled = true;
          if (b.getAttribute("data-rift-lock") !== "1") b.setAttribute("data-rift-lock", "1");
          var why = "This temp item is already loaded. Throw it in a fight first.";
          if (b.getAttribute("title") !== why) b.title = why;
        } else if (b.getAttribute("data-rift-lock") === "1") {
          b.disabled = false;
          b.removeAttribute("data-rift-lock");
          b.removeAttribute("title");
        }
      }
    }
  }

  function boot() {
    paint();
    if (typeof MutationObserver === "undefined") return;
    var queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      setTimeout(function () { queued = false; paint(); }, 40);
    }).observe(document.body, {
      childList: true, subtree: true,
      // A re-render can keep the same button node and only flip it back on.
      attributes: true, attributeFilter: ["disabled"]
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
