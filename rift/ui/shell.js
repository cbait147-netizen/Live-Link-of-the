/* M25 - ui/shell.js
 *
 * The frame the player sees: the hash router, the nav, and every Arabic string
 * the city prints.
 *
 * Owns:  COPY, t, ROUTES, register, go, current, render, mount, unmount.
 * Needs: RC.util.
 * Exposes: RC.shell.
 *
 * This file holds no numbers. Every figure a screen prints comes from the
 * system that calculated it, handed in as a value when the string is built, so
 * a change in a module can never leave a stale number sitting in a label.
 *
 * The router is a hash router on purpose: the React bundle owns its own routing
 * for the screens it renders, and a hash route never touches the path, so the
 * two cannot fight over the address bar.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var COPY = {
    app: { title: "ريفت سيتي" },
    nav: {
      city: "المدينة", gym: "الجيم", items: "شنطتي", shops: "المحلات",
      crimes: "الجرايم", jobs: "الشغل", property: "بيتي", travel: "السفر",
      race: "السباق", exchange: "البورصة", faction: "الفاكشن",
      merits: "الميرتس", points: "البوينتس", education: "التعليم",
      missions: "المهمات", companies: "الشركة", profile: "بروفايلي"
    },
    bars: {
      energy: "الطاقة", nerve: "الأعصاب", happy: "السعادة", life: "الحياة",
      cash: "الكاش", points: "بوينت", credits: "كريت", respect: "رسبكت",
      gymExp: "خبرة الجيم", level: "المستوى"
    },
    gym: {
      title: "الجيمات", train: "اتمرن", cost: "الجلسة بتاخد {energy} طاقة",
      gain: "هتكسب {gain}", locked: "مقفول", needExp: "محتاج {exp} خبرة جيم",
      owned: "معاك عضوية", buy: "اشتري العضوية", happy: "هتفقد {happy} سعادة",
      noDex: "الجيم ده مش بيتمرن فيه دكستريتي"
    },
    items: {
      title: "شنطتي", use: "استخدم", empty: "مفيش حاجة في الشنطة",
      cooldown: "البوستر شغال، فاضل {left}", stack: "أقصى عدد {cap}"
    },
    shops: {
      title: "المحلات", buy: "اشتري", shelf: "فاضل {left} في الرف",
      price: "بـ {price}", pawn: "بيعه للبازار", market: "اعرضه في السوق",
      fee: "السوق بياخد {pct} في المية", level: "المحل ده لليفل {level}"
    },
    crimes: {
      title: "الجرايم", attempt: "اعملها", success: "نجحت: {cash} كاش",
      fail: "فشلت، مفيش خسارة", critFail: "فشل كبير: {jail} دقيقة حبس",
      chain: "السلسلة {chain}", difficulty: "الصعوبة: {level}"
    },
    jobs: {
      title: "الشغل", pay: "الراتب {pay}",
      points: "نقاط الشغل {points}", promote: "اترقى", next: "محتاج {points} نقطة",
      interview: "قابلة الشغل", apply: "قدم", special: "السبشيال",
      quit: "سيب الشغل", clock: "الوردية بتمشي مع اليوم، من غير زرار"
    },
    travel: {
      title: "السفر", fly: "اطير", minutes: "الرحلة {minutes} دقيقة",
      cost: "التذكرة {cost}", inAir: "انت في الهوا، بتنزل {left}"
    },
    race: {
      title: "السباق", race: "سابق", track: "التراك {name}",
      length: "طوله {miles} ميل", needClass: "محتاج {class}"
    },
    exchange: {
      title: "البورصة", buy: "اشتري", sell: "بيع", price: "{ticker} بـ {price}",
      fee: "العمولة {fee}", value: "قيمة محفظتك {value}"
    },
    faction: {
      title: "الفاكشن", respect: "الرسبكت {respect}", chain: "السلسلة {chain}",
      upgrade: "طوّر", needRespect: "محتاج {respect} رسبكت"
    },
    merits: {
      title: "الميرتس", buy: "زوّد", level: "{level} من {max}",
      cost: "اللفل ده بـ {cost} ميرت", points: "معاك {merits} ميرت"
    },
    points: {
      title: "البوينتس", refill: "املأ", cost: "{cost} بوينت",
      once: "مرة واحدة في اليوم", merit: "اشتري ميرت", reset: "صفّر الميرتس"
    },
    education: {
      title: "التعليم", enroll: "سجّل", days: "{days} يوم",
      reduction: "التخفيض {pct} في المية", pending: "الكورس ده مستني البيانات"
    },
    missions: {
      title: "المهمات", accept: "اقبل", complete: "استلم", decline: "ارفض",
      credits: "{credits} كريت", standing: "الستاندنج {standing}"
    },
    companies: {
      title: "الشركة", report: "تقرير اليوم", gross: "الدخل {gross}",
      popularity: "الشعبية {pct} في المية", trains: "تريننج {trains}"
    },
    common: {
      back: "رجوع", close: "اقفل", yes: "أيوه", no: "لأ",
      save: "اتحفظ", cancel: "إلغاء", busy: "مشغول لحد {left}",
      noCash: "الكاش مش كفاية", hospital: "انت في المستشفى، فاضل {left}",
      jail: "انت محبوس، فاضل {left}", level: "محتاج ليفل {level}"
    }
  };

  /* t("gym.gain", { gain: 12 }) -> the sentence with the system's own number. */
  function t(key, vars) {
    var parts = String(key).split("."), node = COPY, i;
    for (i = 0; i < parts.length; i++) {
      if (!node || typeof node !== "object") return key;
      node = node[parts[i]];
    }
    if (typeof node !== "string") return key;
    return node.replace(/\{(\w+)\}/g, function (m, name) {
      return vars && vars[name] != null ? String(vars[name]) : m;
    });
  }

  var ROUTES = {};
  var listeners = [];

  function register(route, view) { ROUTES[route] = view; return view; }

  function parse() {
    var raw = (global.location && global.location.hash) || "";
    var clean = raw.replace(/^#\/?/, "");
    var bits = clean.split("/");
    return { route: bits[0] || "city", param: bits[1] || null };
  }

  function current() { return parse(); }

  function go(route, param) {
    var next = "#/" + route + (param ? "/" + param : "");
    if (global.location) global.location.hash = next;
    else render();
    return next;
  }

  /* Every screen is drawn into one host element. A view returns a string of
     HTML; the shell never builds a number of its own. */
  function render(host) {
    var at = parse();
    var view = ROUTES[at.route];
    var el = host || (global.document && global.document.getElementById("rc-screen"));
    var html = view ? view(at.param) : t("common.back");
    if (el) el.innerHTML = html;
    for (var i = 0; i < listeners.length; i++) listeners[i](at, html);
    return html;
  }

  function mount(host) {
    if (!global.addEventListener) return;
    global.addEventListener("hashchange", function () { render(host); });
    render(host);
  }

  function unmount() { listeners.length = 0; }

  function onChange(fn) { listeners.push(fn); return fn; }

  RC.shell = {
    COPY: COPY,
    t: t,
    ROUTES: ROUTES,
    register: register,
    go: go,
    current: current,
    render: render,
    mount: mount,
    unmount: unmount,
    onChange: onChange
  };
})(typeof window !== "undefined" ? window : globalThis);
