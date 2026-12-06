"""Search Commons for one real photo per melee weapon, cut it, and score the result.

  python3 sim/melee_search.py fetch Ka-Bar "kabar knife"
  python3 sim/melee_search.py sheet
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

UA = "RiftCityBot/1.0 (contact: riftcity@example.com)"
RAW = "artifacts/melee-raw"
OUT = "artifacts/melee-cut"

WEAPONS = {
    "fs": ["Fairbairn-Sykes fighting knife", "combat knife dagger"],
    "knuckles": ["brass knuckles"],
    "bat": ["baseball bat aluminium", "baseball bat", "Louisville Slugger bat", "cricket bat", "baseball bat white background", "Softball bat"],
    "kabar": ["KA-BAR knife"],
    "machete": ["machete"],
    "bayonet": ["bayonet", "M9 bayonet"],
    "crowbar": ["crowbar tool"],
    "kukri": ["kukri"],
    "tomahawk": ["tomahawk axe", "hatchet"],
    "nunchaku": ["nunchaku"],
    "fireaxe": ["fire axe", "axe head"],
    "katana": ["katana"],
    "wakizashi": ["wakizashi"],
    "sledge": ["sledgehammer", "sledge hammer", "hammer tool isolated", "sledgehammer white background", "mallet", "war hammer"],
    "longsword": ["longsword"],
}


def api(params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception:  # noqa: BLE001
            if attempt == 3:
                return {}
            time.sleep(1.5 * (attempt + 1))
    return {}


def search(term, limit=10):
    d = api({"action": "query", "generator": "search", "gsrsearch": term + " filemime:image/jpeg",
             "gsrnamespace": 6, "gsrlimit": limit, "prop": "imageinfo",
             "iiprop": "url|size", "iiurlwidth": 900, "format": "json"})
    out = []
    for page in d.get("query", {}).get("pages", {}).values():
        ii = (page.get("imageinfo") or [{}])[0]
        if ii.get("thumburl"):
            out.append((page["title"], ii["thumburl"]))
    return out


def fetch(only):
    os.makedirs(RAW, exist_ok=True)
    for slug, terms in WEAPONS.items():
        if only and slug != only:
            continue
        for ti, term in enumerate(terms):
            for i, (title, url) in enumerate(search(term)):
                path = os.path.join(RAW, "%s-%d%d.img" % (slug, ti, i))
                if os.path.exists(path):
                    continue
                req = urllib.request.Request(url, headers={"User-Agent": UA})
                try:
                    with urllib.request.urlopen(req, timeout=45) as r:
                        data = r.read()
                except Exception as e:  # noqa: BLE001
                    print("skip", title, e)
                    continue
                open(path, "wb").write(data)
                json.dump({"title": title}, open(path + ".json", "w"))
                time.sleep(0.1)
            print(slug, term, "done")


def cut_all(budget=60):
    from rembg import new_session, remove
    from cutout import _lift

    session = new_session("u2net")
    os.makedirs(OUT, exist_ok=True)
    scores = json.load(open(os.path.join(OUT, "scores2.json"))) if os.path.exists(os.path.join(OUT, "scores2.json")) else {}
    n = 0
    for name in sorted(os.listdir(RAW)):
        if not name.endswith(".img"):
            continue
        key = name[:-4]
        if key in scores or n >= budget:
            continue
        n += 1
        try:
            im = Image.open(os.path.join(RAW, name)).convert("RGB")
        except Exception as e:  # noqa: BLE001
            scores[key] = {"score": 0, "why": "open " + str(e)[:40]}
            continue
        out = remove(im, session=session)
        arr = np.asarray(out)
        a = arr[:, :, 3]
        labels, cnt = ndimage.label(a > 40)
        if cnt > 1:
            sizes = ndimage.sum(a > 40, labels, range(1, cnt + 1))
            keep = int(np.argmax(sizes)) + 1
            a = np.where(labels == keep, a, 0)
        h, w = a.shape
        mask = a > 40
        border = np.concatenate([mask[0:2, :].ravel(), mask[-2:, :].ravel(), mask[:, 0:2].ravel(), mask[:, -2:].ravel()])
        edge = float(border.mean())
        ys, xs = np.where(mask)
        if not len(ys):
            scores[key] = {"score": 0, "why": "empty"}
            continue
        bw, bh = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
        cover = bw * bh / float(w * h)
        aspect = max(bw, bh) / float(min(bw, bh))
        areas = ndimage.sum(mask, labels, range(1, cnt + 1)) if cnt else [0]
        main = float(np.max(areas)) / float(mask.sum()) if cnt else 0
        rgba = Image.fromarray(np.dstack([np.asarray(im), a]).astype(np.uint8), "RGBA")
        bbox = rgba.getbbox()
        piece = rgba.crop(bbox)
        side = int(max(piece.size) * 1.12)
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        canvas.paste(piece, ((side - piece.width) // 2, (side - piece.height) // 2), piece)
        canvas = _lift(canvas.resize((256, 256), Image.LANCZOS))
        canvas.save(os.path.join(OUT, key + ".png"))
        score = 100 - edge * 120 - (0 if 0.15 < cover < 0.95 else 45) - (0 if aspect < 7 else 30) + main * 20
        scores[key] = {"score": round(score, 1), "edge": round(edge, 3), "cover": round(cover, 3),
                       "aspect": round(aspect, 1), "main": round(main, 2),
                       "title": json.load(open(os.path.join(RAW, key + ".img.json")))["title"]}
    json.dump(scores, open(os.path.join(OUT, "scores2.json"), "w"), indent=1)
    print("scored", len(scores))


def sheet():
    scores = json.load(open(os.path.join(OUT, "scores2.json")))
    rows = []
    for slug in WEAPONS:
        keys = [k for k in scores if k.split("-", 1)[0] == slug and scores[k].get("score", 0) > 20]
        keys.sort(key=lambda k: -scores[k]["score"])
        if keys:
            rows.append((slug, keys[:6]))
    cell, label = 120, 16
    cols = 6
    sheet = Image.new("RGB", (cols * cell, len(rows) * (cell + label)), (18, 20, 26))
    d = ImageDraw.Draw(sheet)
    for r, (slug, keys) in enumerate(rows):
        for c, k in enumerate(keys):
            im = Image.open(os.path.join(OUT, k + ".png")).convert("RGBA")
            im.thumbnail((cell - 6, cell - 6), Image.LANCZOS)
            x, y = c * cell, r * (cell + label)
            sheet.paste(im, (x + (cell - im.width) // 2, y + (cell - im.height) // 2), im)
            if c == 0:
                d.text((x + 2, y + cell), slug, fill=(255, 200, 120))
            else:
                d.text((x + 2, y + cell), k, fill=(180, 180, 180))
    sheet.save("artifacts/melee-sheet2.png")
    print("artifacts/melee-sheet2.png", len(rows), "weapons")


if __name__ == "__main__":
    if sys.argv[1] == "fetch":
        fetch(sys.argv[2] if len(sys.argv) > 2 else "")
    elif sys.argv[1] == "cut":
        cut_all(int(sys.argv[2]) if len(sys.argv) > 2 else 60)
    else:
        sheet()
