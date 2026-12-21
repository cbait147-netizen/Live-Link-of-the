import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const REF = process.argv[2] || "bce9d108";
const src = execSync("git show " + REF + ":rift/ui/shell.js", { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const slice = src.split("\n").slice(8255, 8569).join("\n");
const B = new Function(slice + "\nreturn [CRIMES_CSS, CRIMES_CSS_143, CRIMES_CSS_145, CRIMES_CSS_146_147, CRIMES_CSS_147_FIX];")();
const banner = execSync("git show " + REF + ":assets/crimes/hdd-banner.css", { encoding: "utf8" });
const all = (B.join("\n") + "\n" + banner).replace(/\/\*[\s\S]*?\*\//g, "");

const DROP = [
  ".rf-crimes .rf-hubstatuses", ".rf-crimes .rf-hubstatus", ".rf-crimes .rf-hubstatus.is-open",
  ".rf-crimes .rf-hubstatus:last-child", ".rf-crimes .rf-hubstatus.rf-hubstate-red",
  ".rf-crimes .rf-hubstatus.rf-hubstate-green", ".rf-crimes .rf-hubstatus.rf-hubstate-gray",
  ".rf-crimes .rf-hubring", ".rf-crimes .rf-hubring circle", ".rf-crimes .rf-hubring-trail",
  ".rf-crimes .rf-hubring-path", ".rf-crimes .rf-hubstate-green .rf-hubring-path",
  ".rf-crimes .rf-hubstate-red .rf-hubring-path", ".rf-crimes .rf-hubstate-gray .rf-hubring-path",
  ".rf-crimes .rf-hubglyph", ".rf-crimes .rf-hubglyph svg",
  ".rf-crimes .rf-cr-genrestock", ".rf-crimes .rf-cr-genrecopy", ".rf-crimes .rf-cr-genrecopy:hover",
  ".rf-crimes .rf-cr-genrecopy.is-off,.rf-crimes .rf-cr-genrecopy:disabled",
  ".rf-crimes .rf-cr-genrecopy .rf-genre-disc", ".rf-crimes .rf-cr-genrecopy-name",
  ".rf-crimes .rf-cr-genrecopy-count", ".rf-crimes .rf-cr-genrecopy-act",
  ".rf-crimes .rf-genre-disc", ".rf-crimes .rf-genre-disc img"
];
const APPROVED_TOP = [
  ".rf-crimes .rf-hubstatuses{position:absolute;left:0;top:10px;display:flex;align-items:center;justify-content:center;width:188px;height:24px;z-index:4;pointer-events:none}",
  ".rf-crimes .rf-hubstatus{position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;flex:0 0 24px;margin-right:-2px;border-radius:12px;padding:1px;overflow:hidden;background:#fff;border:0;box-shadow:none;color:#666}",
  ".rf-crimes .rf-hubstatus:last-child{margin-right:0}",
  ".rf-crimes .rf-hubstatus.rf-hubstate-red{box-shadow:rgba(250,82,82,.5) 0 0 5px}",
  ".rf-crimes .rf-hubstatus.rf-hubstate-green{box-shadow:rgba(148,216,45,.5) 0 0 2px}",
  ".rf-crimes .rf-hubstatus.rf-hubstate-gray{box-shadow:rgba(0,0,0,.25) 0 0 2px}",
  ".rf-crimes .rf-hubring{position:absolute;left:1px;top:1px;display:block;width:22px;height:22px;z-index:1}",
  ".rf-crimes .rf-hubring circle{fill:none}",
  ".rf-crimes .rf-hubring-trail{stroke:transparent}",
  ".rf-crimes .rf-hubring-path{stroke:#7a7062;transform:rotate(-90deg);transform-origin:11px 11px;stroke-linecap:butt}",
  ".rf-crimes .rf-hubstatus.rf-hubstate-green .rf-hubring-path{stroke:#4c7f14}",
  ".rf-crimes .rf-hubstatus.rf-hubstate-red .rf-hubring-path{stroke:#b5342a}",
  ".rf-crimes .rf-hubstatus.rf-hubstate-gray .rf-hubring-path{stroke:#8a847c}",
  ".rf-crimes .rf-hubstatus.rf-hubstate-plain .rf-hubring-path{stroke:transparent}",
  ".rf-crimes .rf-hubglyph{position:absolute;left:2px;top:2px;display:flex;align-items:center;justify-content:center;width:20px;height:20px;color:#3b3630;z-index:2}",
  ".rf-crimes .rf-hubglyph svg{display:block;width:24px;height:24px;transform:scale(.6);transform-origin:50% 50%}",
  ".rf-crimes .rf-hubico{display:block;width:24px;height:24px;transform:scale(.6);transform-origin:50% 50%;background-color:#1a1714;-webkit-mask-image:var(--sheet);mask-image:var(--sheet);-webkit-mask-position:var(--fx) 0;mask-position:var(--fx) 0;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}",
  ".rf-crimes .rf-hubico.rf-hubtint-green{background-color:#4c7f14}",
  ".rf-crimes .rf-hubico.rf-hubtint-red{background-color:#b5342a}",
  ".rf-crimes .rf-hubico.rf-hubtint-amber{background-color:#b07a10}",
  ".rf-crimes .rf-hubico.rf-hubtint-gray{background-color:#6f6a63}",
  ".rf-crimes .rf-hubico.rf-hubtint-plain{background-color:#1a1714}",
  ".rf-crimes .rf-hubletter{position:absolute;left:5px;top:5px;width:14px;height:14px;font-family:var(--form);font-size:12px;font-weight:700;line-height:12px;text-align:center;background:#fff;border:1px solid #ccc;color:#9b9b9b;border-radius:2px;box-sizing:border-box}",
  ".rf-crimes .rf-cr-genrestock{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px;padding:8px;border-top:1px solid var(--line-soft);background:rgba(26,23,20,.035)}",
  ".rf-crimes .rf-cr-gr{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px;flex:1 1 0;min-width:0;padding:8px 2px 6px;border:0}",
  ".rf-crimes .rf-cr-grname{font-family:var(--form);font-size:11px;font-weight:700;line-height:12px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}",
  ".rf-crimes .rf-cr-gr.is-on .rf-cr-grname{color:#4b8a2b}",
  ".rf-crimes .rf-cr-grdisc{display:block;width:44px;height:44px}",
  ".rf-crimes .rf-gdisc{background-image:url(/assets/crimes/art/bootlegging-genres.png);background-repeat:no-repeat;background-size:900% 100%;background-position:calc(var(--g,1) * 12.5%) 50%;border-radius:50%}",
  ".rf-crimes .rf-cr-grdisc img{display:block;width:100%;height:100%;object-fit:contain}",
  ".rf-crimes .rf-cr-grq{font-family:var(--form);font-size:9px;line-height:10px;color:#8a8578;white-space:nowrap}",
  ".rf-crimes .rf-cr-grbar{display:block;width:40px;height:4px;border-radius:2px;background:#ddd6c6;overflow:hidden}",
  ".rf-crimes .rf-cr-grbar i{display:block;height:100%;background:#4b8a2b}",
  ".rf-crimes .rf-cr-grnum{font-family:var(--form);font-size:13px;font-weight:700;line-height:14px;color:var(--ink)}",
  ".rf-crimes .rf-cr-grsm{display:block;width:37px;height:37px;flex:0 0 37px}"
];
const APPROVED_899 = [
  ".rf-crimes .rf-cr-genrestock{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:6px 4px}",
  ".rf-crimes .rf-cr-grdisc{width:62px;height:62px}"
];
const M899 = "@media(max-width:899px)";

const norm = (s) => s.replace(/\s+/g, " ").trim();
const items = [];
let i = 0, ctx = "", buf = "";
while (i < all.length) {
  const ch = all[i];
  if (ch === "{") {
    const head = norm(buf); buf = "";
    if (head.startsWith("@media") || head.startsWith("@supports")) { ctx = head; i++; continue; }
    let depth = 1, j = i + 1;
    while (j < all.length && depth > 0) { if (all[j] === "{") depth++; else if (all[j] === "}") depth--; j++; }
    const body = all.slice(i + 1, j - 1);
    items.push({ kind: head.startsWith("@") ? "at" : "rule", ctx: head.startsWith("@") ? "" : ctx, head, body, idx: items.length });
    i = j; continue;
  }
  if (ch === "}") { ctx = ""; buf = ""; i++; continue; }
  buf += ch; i++;
}

const parseDecls = (body) => body.split(";").map((d) => d.trim()).filter(Boolean).map((d) => {
  const k = d.indexOf(":");
  return { prop: norm(d.slice(0, k)).toLowerCase(), text: norm(d) };
});

const SHELL = [/^body:has\(\.rf-crimes\)/, /^body\.rf-shell-mode:has\(\.rf-crimes\)/, /^#rift-shell-page/, /^#rift-shell-nav/, /^\.topbar/, /^\.mob-vitals/, /^html,body$/, /^body$/, /^\.rf-bottomnav/];
const MIXED = ".rf-frame,.rf-frame-body,.rf-crime-col";
const drop = new Set(DROP);
const KEEP_PHONE = [".rf-crimes .rf-hubstatuses"];

function side(head) {
  if (head === MIXED) return "mixed";
  return SHELL.some((re) => re.test(head)) ? "shell" : "crimes";
}

function splitMixed(it) {
  if (it.kind !== "rule" || it.head !== MIXED) return [it];
  return [
    { ...it, head: ".rf-frame,.rf-frame-body", side: "shell" },
    { ...it, head: ".rf-crime-col", side: "crimes" }
  ];
}

const flat = items.flatMap(splitMixed).map((it) => ({ ...it, side: it.side || side(it.head) }));
const headParts = (h) => h.split(",").map((x) => x.trim()).filter(Boolean);
const dropped = (it) => it.kind === "rule" && (drop.has(it.head) || headParts(it.head).every((x) => drop.has(x))) && !(it.ctx === M899 && KEEP_PHONE.indexOf(it.head) >= 0);

const groups = new Map();
for (const it of flat) {
  if (it.kind === "at" || dropped(it) || it.side === "shell") continue;
  const key = it.ctx + "||" + it.head;
  if (!groups.has(key)) groups.set(key, { ctx: it.ctx, head: it.head, side: it.side, decls: [], idx: it.idx });
  const g = groups.get(key);
  const rn = g.ruleCount = (g.ruleCount || 0) + 1;
  for (const d of parseDecls(it.body)) g.decls.push({ prop: d.prop, text: d.text, pos: g.decls.length, rule: rn, imp: /!important/.test(d.text) });
  g.idx = it.idx;
}

function bodyOf(g) {
  const winner = new Map();
  for (const d of g.decls) {
    const prev = winner.get(d.prop);
    if (!prev || d.imp || !prev.imp) winner.set(d.prop, d);
  }
  // the winning rule keeps every declaration it makes for that property, so a
  // deliberate fallback pair inside one rule survives; only rules compete
  const keep = new Set();
  for (const d of g.decls) if (winner.get(d.prop).rule === d.rule) keep.add(d);
  return g.decls.filter((d) => keep.has(d)).sort((a, b) => a.pos - b.pos).map((d) => d.text).join(";");
}

const atSeen = new Set();
const seq = [];
for (const it of flat) if (it.kind === "rule" && it.side === "shell") seq.push({ kind: "rule", ctx: it.ctx, head: it.head, body: it.body, idx: it.idx, side: "shell" });
for (const g of groups.values()) seq.push({ kind: "rule", ctx: g.ctx, head: g.head, body: bodyOf(g), idx: g.idx, side: g.side });
for (const it of flat) {
  if (it.kind !== "at") continue;
  if (it.head === "@font-face") { if (atSeen.has(it.body)) continue; atSeen.add(it.body); }
  seq.push({ kind: "at", ctx: "", head: it.head, body: it.body, idx: it.idx, side: "crimes" });
}
seq.sort((a, b) => a.idx - b.idx);

function emit(want) {
  const lines = [];
  let open = "";
  const push = (c, text) => {
    if (c !== open) { if (open) lines.push("}"); if (c) lines.push(c + "{"); open = c; }
    lines.push((c ? "  " : "") + text);
  };
  for (const it of seq) {
    if (it.side !== want) continue;
    push(it.ctx, it.head + "{" + (it.kind === "at" ? norm(it.body) : it.body) + "}");
  }
  if (want === "crimes") {
    for (const x of APPROVED_TOP) push("", x);
    for (const x of APPROVED_899) push(M899, x);
  }
  if (open) lines.push("}");
  return lines;
}

const shell = emit("shell");
const crimes = emit("crimes");
const decl = (name, lines) => "  var " + name + " = [\n" + lines.map((l) => "    " + JSON.stringify(l)).join(",\n") + "\n  ].join(\"\\n\");\n";
writeFileSync("/tmp/crimes-css-blocks.js", decl("SHELL_KEEP", shell) + decl("CRIMES_CSS_V2", crimes));

const approvedParts = APPROVED_TOP.concat(APPROVED_899).map((a) => a.split("{")[0]).join(",").split(",").map((x) => x.trim());
const approvedCovers = (d) => approvedParts.some((p) => p === d || p.indexOf(d) === 0);
const stillThere = DROP.filter((d) => !approvedCovers(d) && crimes.some((l) => l.trim().split("{")[0].indexOf(d) >= 0));
console.log("rules in:", items.filter((x) => x.kind === "rule").length, "| at-rules:", items.filter((x) => x.kind === "at").length, "| groups:", groups.size);
console.log("SHELL_KEEP lines:", shell.length, "| CRIMES_CSS_V2 lines:", crimes.length, "| !important:", crimes.filter((l) => /!important/.test(l)).length);
console.log("dropped selectors still present:", stillThere.length);
console.log("keyframes carried:", crimes.filter((l) => /@keyframes/.test(l)).length);
// the same two numbers read back from the working file, so they describe the
// build on disk and not just this merge: these are the ones that can fail
const shipped = readFileSync("rift/ui/shell.js", "utf8");
const liveAt = shipped.indexOf("var CRIMES_CSS_V2 = [");
const liveText = liveAt < 0 ? "" : shipped.slice(liveAt, shipped.indexOf("].join", liveAt));
console.log("in shell.js -> keyframes:", (liveText.match(/@keyframes/g) || []).length, "| dropped selectors still present:", DROP.filter((d) => !approvedCovers(d) && liveText.indexOf(d) >= 0).length);
