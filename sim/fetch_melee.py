"""Fetch melee-weapon photos from Wikimedia Commons, cut them, and report scores.

Usage:
  python3 sim/fetch_melee.py fetch 300     # download thumbs (resumable)
  python3 sim/fetch_melee.py cut 300       # cut everything downloaded
  python3 sim/fetch_melee.py sheet 1 40    # contact sheet of cut results
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

from PIL import Image, ImageDraw

UA = "RiftCityBot/1.0 (contact: riftcity@example.com)"
SRC = "artifacts/melee-src"
CUT = "artifacts/melee-cut"
INDEX = "artifacts/melee-src/index.json"

CATS = [
    ("Knives", 60), ("Machetes", 25), ("Kukri", 20), ("Bowie_knives", 20),
    ("Tomahawks", 20), ("Sledgehammers", 20), ("Crowbars", 20), ("Nunchaku", 20),
    ("Brass_knuckles", 20), ("Baseball_bats", 20), ("Katana", 30), ("Axes", 25),
    ("Bayonets", 20), ("Hatchets", 20), ("Baton_(law_enforcement)", 10), ("Spears", 10),
]


def api(params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001 - network flake, retry with backoff
            if attempt == 3:
                raise
            time.sleep(1.5 * (attempt + 1))
    return {}


def titles_for(cat, limit):
    out, cont = [], None
    while len(out) < limit:
        p = {"action": "query", "list": "categorymembers", "cmtitle": "Category:" + cat,
             "cmtype": "file", "cmlimit": 100, "format": "json"}
        if cont:
            p["cmcontinue"] = cont
        d = api(p)
        for m in d.get("query", {}).get("categorymembers", []):
            t = m["title"]
            if t.lower().endswith((".jpg", ".jpeg", ".png")):
                out.append(t)
        cont = d.get("continue", {}).get("cmcontinue")
        if not cont:
            break
        time.sleep(0.3)
    return out[:limit]


def thumbs(titles):
    out = {}
    for i in range(0, len(titles), 40):
        chunk = titles[i:i + 40]
        d = api({"action": "query", "titles": "|".join(chunk), "prop": "imageinfo",
                 "iiprop": "url|size", "iiurlwidth": 700, "format": "json"})
        for page in d.get("query", {}).get("pages", {}).values():
            ii = (page.get("imageinfo") or [{}])[0]
            if ii.get("thumburl"):
                out[page["title"]] = {"thumb": ii["thumburl"], "w": ii.get("width"), "h": ii.get("height")}
        time.sleep(0.3)
    return out


def slug(title):
    base = title.split(":", 1)[-1].rsplit(".", 1)[0]
    keep = [c if (c.isalnum() or c in "-_") else "_" for c in base]
    return "".join(keep)[:80]


def cmd_fetch(budget):
    os.makedirs(SRC, exist_ok=True)
    index = json.load(open(INDEX)) if os.path.exists(INDEX) else {}
    todo = []
    for cat, limit in CATS:
        got = [t for t in titles_for(cat, limit) if not any(v["cat"] == cat for v in index.values() if v)]
        todo += [(cat, t) for t in got]
    print("candidates to resolve:", len(todo))
    meta = thumbs([t for _, t in todo])
    started = time.time()
    done = 0
    for cat, title in todo:
        if done >= budget or time.time() - started > 240:
            break
        m = meta.get(title)
        if not m:
            continue
        s = slug(title)
        if not s or s in index:
            continue
        path = os.path.join(SRC, s + ".img")
        if not os.path.exists(path):
            req = urllib.request.Request(m["thumb"], headers={"User-Agent": UA})
            try:
                with urllib.request.urlopen(req, timeout=45) as r:
                    data = r.read()
            except Exception as e:  # noqa: BLE001
                print("skip", title, e)
                time.sleep(1.0)
                continue
            open(path, "wb").write(data)
        index[s] = {"cat": cat, "title": title, "w": m["w"], "h": m["h"]}
        done += 1
        time.sleep(0.15)
    json.dump(index, open(INDEX, "w"), indent=1)
    print("index size", len(index))


def cmd_cut(budget):
    sys.path.insert(0, "sim")
    from cutout import cut
    import numpy as np

    os.makedirs(CUT, exist_ok=True)
    index = json.load(open(INDEX))
    scores = json.load(open("artifacts/melee-cut/scores.json")) if os.path.exists("artifacts/melee-cut/scores.json") else {}
    n = 0
    for s, info in index.items():
        if s in scores:
            continue
        if n >= budget:
            break
        n += 1
        src = os.path.join(SRC, s + ".img")
        try:
            im = cut(src)
        except Exception as e:  # noqa: BLE001 - unusable photo, record and move on
            scores[s] = {"score": 0, "why": str(e)[:60]}
            continue
        im.save(os.path.join(CUT, s + ".png"))
        arr = np.asarray(im)[:, :, 3]
        h, w = arr.shape
        border = np.concatenate([arr[0:2, :].ravel(), arr[-2:, :].ravel(), arr[:, 0:2].ravel(), arr[:, -2:].ravel()])
        clear = float((border < 8).mean())
        mask = arr > 8
        ys, xs = np.where(mask)
        cover = 0.0
        if len(ys):
            bw = xs.max() - xs.min() + 1
            bh = ys.max() - ys.min() + 1
            fill = mask.sum() / float(bw * bh)
            cover = (bw * bh) / float(w * h)
        else:
            fill = 0
        score = clear * 60 + min(1.0, fill) * 30 + (10 if 0.30 < cover < 0.98 else 0)
        scores[s] = {"score": round(score, 2), "clear": round(clear, 3), "fill": round(fill, 3),
                     "cover": round(cover, 3), "cat": info["cat"], "title": info["title"]}
    json.dump(scores, open("artifacts/melee-cut/scores.json", "w"), indent=1)
    print("scored", len(scores))


def cmd_sheet(lo, hi):
    scores = json.load(open("artifacts/melee-cut/scores.json"))
    ranked = [k for k in sorted(scores, key=lambda k: -scores[k]["score"]) if scores[k].get("score", 0) > 40]
    print("candidates above 40:", len(ranked))
    picks = ranked[lo:hi]
    cols, cell, label = 8, 150, 18
    rows = (len(picks) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * (cell + label)), (20, 22, 28))
    d = ImageDraw.Draw(sheet)
    for i, s in enumerate(picks):
        try:
            im = Image.open(os.path.join(CUT, s + ".png")).convert("RGBA")
        except Exception:  # noqa: BLE001
            continue
        im.thumbnail((cell - 8, cell - 8), Image.LANCZOS)
        x = (i % cols) * cell
        y = (i // cols) * (cell + label)
        sheet.paste(im, (x + (cell - im.width) // 2, y + (cell - im.height) // 2), im)
        d.text((x + 3, y + cell), "%d %s" % (lo + i, s[:18]), fill=(210, 210, 210))
    out = "artifacts/melee-sheet-%d-%d.png" % (lo, hi)
    sheet.save(out)
    print(out)


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "fetch":
        cmd_fetch(int(sys.argv[2]))
    elif cmd == "cut":
        cmd_cut(int(sys.argv[2]))
    elif cmd == "sheet":
        cmd_sheet(int(sys.argv[2]), int(sys.argv[3]))
