/* M34 - systems/newspaper.js
 *
 * The paper: a lead story, six older ones, the archive, and the five tabs the
 * city prints beside the news.
 *
 * Owns:  TABS, articles, main, older, archive, classifieds, jobs, property,
 *        bounties, cartoon.
 * Needs: RC.util, RC.events, RC.bazaar, RC.jobs, RC.property, RC.bounty.
 * Exposes: RC.newspaper.
 *
 * Torn numbers: none. Torn publishes no rule for how its paper lays out a
 * story, so the layout here is ours.
 *
 * Ours, not Torn's:
 *   - Every story is written from the event log. The headline is the log
 *     line's own text and the body is the line plus its type and its time, so
 *     the paper can never print a story the city did not write.
 *   - The five tabs read the modules that own their rows: classifieds from the
 *     bazaars, jobs from the job ladders, property from the property table,
 *     bounties from the bounty board.
 *   - The cartoon is a drawn panel with a caption taken from the newest log
 *     line. Torn's cartoon is an artist's drawing; this one is ours.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var TABS = [
    { id: "news", name: "News" },
    { id: "classifieds", name: "Classifieds" },
    { id: "jobs", name: "Jobs" },
    { id: "property", name: "Property" },
    { id: "bounty", name: "Bounties" },
    { id: "cartoon", name: "Cartoon" }
  ];

  function typeLabel(type) {
    var def = RC.events && RC.events.TYPES && RC.events.TYPES[type];
    return (def && def.label) || "Note";
  }

  function headlineOf(text) {
    var line = String(text || "").replace(/\s+/g, " ").trim();
    if (line.length <= 74) return line;
    return line.slice(0, 71).replace(/[,;:\s]+\S*$/, "") + "…";
  }

  /* One story a log line. Nothing is invented: the body is the line, its type
     and its time. */
  function articles(s, limit) {
    var page = RC.events.entries(s, { limit: limit || 200 });
    return (page.rows || []).map(function (e) {
      return {
        id: e.id,
        headline: headlineOf(e.text),
        body: e.text,
        type: e.type,
        typeLabel: typeLabel(e.type),
        at: e.at,
        stamp: RC.events.stamp(e.at),
        from: e.from || null
      };
    });
  }

  function main(s) {
    var list = articles(s, 1);
    return list[0] || null;
  }

  function older(s, n) {
    return articles(s, (n || 6) + 1).slice(1, (n || 6) + 1);
  }

  function archive(s) { return articles(s, 500); }

  /* Classifieds: one row a bazaar row that is open for sale. */
  function classifieds(s) {
    var out = [];
    if (!RC.bazaar || !RC.bazaar.directory) return out;
    RC.bazaar.directory(s).forEach(function (stall) {
      if (!stall.open) return;
      stall.rows.forEach(function (r) {
        out.push({ stall: stall.name, mine: !!stall.mine, item: r.name, qty: r.qty, price: r.price });
      });
    });
    return out;
  }

  function jobs(s) {
    var ladders = (RC.jobs && RC.jobs.JOB_LADDERS) || [];
    return ladders.map(function (l) {
      var top = (l.positions || [])[l.positions.length - 1] || {};
      return { id: l.id, name: l.name, positions: (l.positions || []).length, topPay: top.pay == null ? null : top.pay };
    });
  }

  function property(s) {
    var list = (RC.property && RC.property.PROPERTIES) || [];
    return list.filter(function (p) { return p.cost > 0; }).map(function (p) {
      return { id: p.id, name: p.name, cost: p.cost, upkeep: p.upkeep == null ? null : p.upkeep };
    });
  }

  function bounties(s) {
    if (!RC.bounty || !RC.bounty.open) return [];
    /* Ours: the board starts with the rivals this save carries, so the tab is
       never empty. A real player is a rival row too, so the same list takes
       their bounties as soon as there are players. */
    if (RC.bounty.seed) RC.bounty.seed(s);
    return RC.bounty.open(s);
  }

  /* Ours: the caption comes from the newest line and the panel is chosen from
     the save, so a new story draws a new panel instead of the same one. */
  function cartoon(s) {
    var top = main(s);
    var seq = (s && typeof s.eventSeq === "number") ? s.eventSeq : 0;
    return {
      caption: top ? top.headline : "A quiet day in the city.",
      at: top ? top.at : null,
      stamp: top ? top.stamp : "",
      scene: Math.abs(seq) % 3
    };
  }

  RC.newspaper = {
    TABS: TABS,
    articles: articles,
    main: main,
    older: older,
    archive: archive,
    classifieds: classifieds,
    jobs: jobs,
    property: property,
    bounties: bounties,
    cartoon: cartoon
  };
})(typeof window !== "undefined" ? window : globalThis);
