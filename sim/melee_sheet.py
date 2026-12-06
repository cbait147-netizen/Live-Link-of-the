"""Contact sheet of the best cut-outs for a handful of weapons."""
import json
import os
import sys

from PIL import Image, ImageDraw

OUT = "artifacts/melee-cut"
scores = json.load(open(os.path.join(OUT, "scores2.json")))


def best(slug, n=8):
    keys = [k for k in scores if k.split("-", 1)[0] == slug and scores[k].get("score", 0) > 30]
    keys.sort(key=lambda k: -scores[k]["score"])
    return keys[:n]


def build(slugs, name, cell=170):
    rows = [(s, best(s)) for s in slugs]
    cols = 8
    label = 16
    sheet = Image.new("RGB", (cols * cell, len(rows) * (cell + label)), (18, 20, 26))
    d = ImageDraw.Draw(sheet)
    for r, (slug, keys) in enumerate(rows):
        for c, k in enumerate(keys):
            try:
                im = Image.open(os.path.join(OUT, k + ".png")).convert("RGBA")
            except Exception:  # noqa: BLE001
                continue
            im.thumbnail((cell - 8, cell - 8), Image.LANCZOS)
            x, y = c * cell, r * (cell + label)
            sheet.paste(im, (x + (cell - im.width) // 2, y + (cell - im.height) // 2), im)
            d.text((x + 2, y + cell), k, fill=(200, 200, 200))
        d.text((4, r * (cell + label) + 2), slug, fill=(255, 190, 100))
    sheet.save(name)
    print(name)


if __name__ == "__main__":
    part = sys.argv[1]
    groups = {
        "a": ["fs", "knuckles", "bat", "kabar", "machete"],
        "b": ["bayonet", "crowbar", "kukri", "tomahawk", "nunchaku"],
        "c": ["fireaxe", "katana", "wakizashi", "longsword", "sledge"],
    }
    build(groups[part], "artifacts/melee-pick-%s.png" % part)
