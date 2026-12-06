"""Search Commons for one real photo per shop suit/coat, cut it, and score it.

  python3 sim/fetch_suits.py fetch 20     # download thumbs (resumable)
  python3 sim/fetch_suits.py cut 60       # cut and score what is downloaded
  python3 sim/fetch_suits.py sheet        # contact sheet, best six per suit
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
RAW = "artifacts/suit-raw"
OUT = "artifacts/suit-cut"
SCORES = os.path.join(OUT, "scores.json")

SUITS = {
    "denim": ["denim jacket", "trucker jacket", "jean jacket denim"],
    "bomber": ["bomber jacket", "MA-1 flight jacket", "flight jacket"],
    "windbreaker": ["windbreaker jacket", "anorak jacket", "rain jacket hood"],
    "motoleather": ["leather motorcycle jacket", "Perfecto jacket", "black leather jacket"],
    "fieldjacket": ["M-65 field jacket", "military field jacket"],
    "peacoat": ["pea coat", "peacoat wool", "pea jacket", "navy peacoat", "double-breasted wool coat"],
    "trench": ["trench coat", "trenchcoat", "Burberry trench coat", "raincoat", "double-breasted raincoat"],
    "duster": ["duster coat", "western duster coat", "long canvas coat", "oilskin coat", "stockman coat", "riding coat"],
    "greatcoat": ["greatcoat", "wool greatcoat military"],
    "threepiece": ["three-piece suit", "waistcoat suit", "lounge suit", "suit on mannequin", "mens suit jacket trousers", "suit museum display"],
    "tuxedo": ["tuxedo jacket", "dinner jacket black tie", "dress suit museum", "tuxedo mannequin", "smoking jacket"],
    "frockcoat": ["frock coat", "redingote", "frock coat museum", "morning coat"],
    "bespoke": ["bespoke suit", "tailor suit jacket", "suit jacket"],
    "tailcoat": ["tailcoat", "evening tailcoat", "dress coat museum", "tail coat 19th century"],
    "overcoat": ["camel overcoat", "overcoat wool"],
    "parka": ["parka jacket", "winter parka", "fishtail parka"],
    "puffer": ["puffer jacket", "down jacket", "quilted jacket"],
    "chorecoat": ["chore coat", "work jacket", "French work jacket"],
    "varsity": ["varsity jacket", "letterman jacket", "college jacket"],
    "blazer": ["blazer jacket", "sport coat", "suit jacket blue"],
}


def api(params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception:  # noqa: BLE001 - network flake, retry with backoff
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


def fetch(per_term=10):
    os.makedirs(RAW, exist_ok=True)
    for slug, terms in SUITS.items():
        for ti, term in enumerate(terms):
            for i, (title, url) in enumerate(search(term, per_term)):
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
    sys.path.insert(0, "sim")
    from cutout import _lift

    session = new_session("u2net")
    os.makedirs(OUT, exist_ok=True)
    scores = json.load(open(SCORES)) if os.path.exists(SCORES) else {}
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
        # A coat is a wide, solid shape: favour a clean edge, a filled silhouette
        # and a footprint that is broader than it is tall.
        score = 100 - edge * 120 - (0 if 0.15 < cover < 0.95 else 45) - (0 if aspect < 4 else 30) + main * 20
        if bh > bw * 1.15:
            score -= 10
        scores[key] = {"score": round(score, 1), "edge": round(edge, 3), "cover": round(cover, 3),
                       "aspect": round(aspect, 1), "main": round(main, 2),
                       "title": json.load(open(os.path.join(RAW, key + ".img.json")))["title"]}
        json.dump(scores, open(SCORES, "w"), indent=1)
    # A run that is killed part way still leaves its finished cuts behind, so
    # score whatever landed on disk without cutting it a second time.
    for name in sorted(os.listdir(OUT)):
        if not name.endswith(".png"):
            continue
        key = name[:-4]
        if key in scores or not os.path.exists(os.path.join(RAW, key + ".img.json")):
            continue
        arr = np.asarray(Image.open(os.path.join(OUT, name)).convert("RGBA"))
        a = arr[:, :, 3]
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
        main = float(mask.sum()) / float(bw * bh)
        score = 100 - edge * 120 - (0 if 0.15 < cover < 0.95 else 45) - (0 if aspect < 4 else 30) + main * 20
        if bh > bw * 1.15:
            score -= 10
        scores[key] = {"score": round(score, 1), "edge": round(edge, 3), "cover": round(cover, 3),
                       "aspect": round(aspect, 1), "main": round(main, 2),
                       "title": json.load(open(os.path.join(RAW, key + ".img.json")))["title"]}
    json.dump(scores, open(SCORES, "w"), indent=1)
    print("scored", len(scores), "new", n)


def sheet(lo=0, hi=6):
    scores = json.load(open(SCORES))
    rows = []
    for slug in SUITS:
        keys = [k for k in scores if k.split("-", 1)[0] == slug and scores[k].get("score", 0) > 20]
        keys.sort(key=lambda k: -scores[k]["score"])
        rows.append((slug, keys[lo:hi]))
    cell, label = 150, 18
    cols = max(1, hi - lo)
    sheet_img = Image.new("RGB", (cols * cell, len(rows) * (cell + label)), (18, 20, 26))
    d = ImageDraw.Draw(sheet_img)
    for r, (slug, keys) in enumerate(rows):
        for c, k in enumerate(keys):
            im = Image.open(os.path.join(OUT, k + ".png")).convert("RGBA")
            im.thumbnail((cell - 8, cell - 8), Image.LANCZOS)
            x, y = c * cell, r * (cell + label)
            sheet_img.paste(im, (x + (cell - im.width) // 2, y + (cell - im.height) // 2), im)
            d.text((x + 3, y + cell), (slug if c == 0 else "") + " " + k.split("-")[-1][:10] + " " + str(scores[k]["score"]),
                   fill=(220, 190, 120) if c == 0 else (170, 170, 170))
    out = "artifacts/suit-sheet-%d-%d.png" % (lo, hi)
    sheet_img.save(out)
    print(out, len(rows), "rows")


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "fetch":
        fetch(int(sys.argv[2]) if len(sys.argv) > 2 else 10)
    elif cmd == "cut":
        cut_all(int(sys.argv[2]) if len(sys.argv) > 2 else 60)
    else:
        sheet(int(sys.argv[2]) if len(sys.argv) > 2 else 0,
              int(sys.argv[3]) if len(sys.argv) > 3 else 6)
