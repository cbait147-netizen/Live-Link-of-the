/* Walks the twelve screens named in issue #14 and audits each one with
   tools/contrast-audit.js. Injected beside it on the live page. */
(function () {
  if (window.__riftWalk) return;

  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  function clickText(sel, name) {
    var nodes = document.querySelectorAll(sel), i, el;
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      if (String(el.textContent || "").replace(/\s+/g, " ").trim() === name) { el.click(); return true; }
    }
    return false;
  }

  window.__riftWalk = async function (names) {
    var out = [], i, name, opened = false;
    for (i = 0; i < names.length; i++) {
      name = names[i];
      if (name === "Drawer") {
        if (!opened) { clickText(".mnav-item, button", "More"); await wait(500); opened = true; }
        await wait(700);
        out.push(window.__riftAudit("Drawer"));
        continue;
      }
      if (!clickText(".sb-nav .nav-item", name)) clickText(".mnav-item, button", name === "Deed Market" ? "Properties" : name);
      await wait(700);
      if (name === "Deed Market") {
        var btn = Array.prototype.find.call(document.querySelectorAll("button"), function (b) {
          return /deed market/i.test(b.textContent || "");
        });
        if (btn) { btn.click(); await wait(800); }
      }
      out.push(window.__riftAudit(name));
    }
    return out;
  };
})();
