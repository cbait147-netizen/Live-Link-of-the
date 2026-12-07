"""Fetches the 37 item photographs and writes them on paper.

One row per item: the id, the target file and the source page. Commons pages are
resolved through the API (by page id or by file name), the two Rawpixel pages and
the Museums Victoria record through their og:image. Each picture is fitted into a
256 square, given the 12% cream tint the set shares, and faded into the paper at
its edges so it has no hard border on the page.

Usage: .venv/bin/python tools/item-art.py [id ...]
"""

import io
import json
import os
import sys
import urllib.parse
import urllib.request

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "items")
PAPER = (236, 228, 211)
SIZE = 256
TINT = 0.12
UA = {"User-Agent": "RiftCityItemArt/1.0 (contact: repo owner)"}

# id, commons page id (curid) or "File:Name", source page for the fallback
ITEMS = [
    ("knife", 69504310, "https://commons.wikimedia.org/w/index.php?curid=69504310"),
    ("bat", 131106763, "https://commons.wikimedia.org/w/index.php?curid=131106763"),
    ("pistol", 82534411, "https://commons.wikimedia.org/w/index.php?curid=82534411"),
    ("smg", 116916509, "https://commons.wikimedia.org/w/index.php?curid=116916509"),
    ("rifle", "File:AK-47 and Type 56 DD-ST-85-01269.jpg", "https://commons.wikimedia.org/wiki/File:AK-47_and_Type_56_DD-ST-85-01269.jpg"),
    ("chainsaw", 7722547, "https://commons.wikimedia.org/w/index.php?curid=7722547"),
    ("jacket", 80506678, "https://commons.wikimedia.org/w/index.php?curid=80506678"),
    ("vest", 16242962, "https://commons.wikimedia.org/w/index.php?curid=16242962"),
    ("riot", 90999696, "https://commons.wikimedia.org/w/index.php?curid=90999696"),
    ("exo", "File:Human Universal Load Carrier.jpg", "https://commons.wikimedia.org/wiki/File:Human_Universal_Load_Carrier.jpg"),
    ("sfak", 16565805, "https://commons.wikimedia.org/w/index.php?curid=16565805"),
    ("fak", 45688175, "https://commons.wikimedia.org/w/index.php?curid=45688175"),
    ("morphine", "File:Morphine Ampoule For Veterinary Use.jpg", "https://commons.wikimedia.org/wiki/File:Morphine_Ampoule_For_Veterinary_Use.jpg"),
    ("blood", "File:Blood transfusion.gif", "https://commons.wikimedia.org/wiki/File:Blood_transfusion.gif"),
    ("beer", "File:Beer and pizza on display in a restaurant on a rustic table with focus on the glass of beer.jpg", "https://commons.wikimedia.org/wiki/File:Beer_and_pizza_on_display_in_a_restaurant_on_a_rustic_table_with_focus_on_the_glass_of_beer.jpg"),
    ("weed", 46098598, "https://commons.wikimedia.org/w/index.php?curid=46098598"),
    ("lsd", "File:1cP-LSD blotter.jpg", "https://commons.wikimedia.org/wiki/File:1cP-LSD_blotter.jpg"),
    ("xanax", "File:Alprazolam ODT.jpg", "https://commons.wikimedia.org/wiki/File:Alprazolam_ODT.jpg"),
    ("speed", "File:Amphetamine (Drug).jpg", "https://commons.wikimedia.org/wiki/File:Amphetamine_(Drug).jpg"),
    ("edrink", "File:202601 A Coffee beverage can with French marigolds garden of orange.jpg", "https://commons.wikimedia.org/wiki/File:202601_A_Coffee_beverage_can_with_French_marigolds_garden_of_orange.jpg"),
    ("smoke-grenade", 45683632, "https://commons.wikimedia.org/w/index.php?curid=45683632"),
    # Issue #22: the British Museum scan is CC BY-NC-SA, which forbids the
    # commercial use this game may see. The coupon is now a CC BY-SA 4.0 photo.
    ("fhc", "File:Hotel Cozzi The Lounge coupon from Cathay United Bank ATM 20151212.jpg", "https://commons.wikimedia.org/wiki/File:Hotel_Cozzi_The_Lounge_coupon_from_Cathay_United_Bank_ATM_20151212.jpg"),
    ("uk_plush", "File:2023 Pluszowy miś.jpg", "https://commons.wikimedia.org/wiki/File:2023_Pluszowy_mi%C5%9B.jpg"),
    ("uk_watch", 95021402, "https://commons.wikimedia.org/w/index.php?curid=95021402"),
    ("mx_figurine", 76994465, "https://commons.wikimedia.org/w/index.php?curid=76994465"),
    ("mx_bracelet", 50573685, "https://commons.wikimedia.org/w/index.php?curid=50573685"),
    ("ca_syrup", "File:Maple syrup.jpg", "https://commons.wikimedia.org/wiki/File:Maple_syrup.jpg"),
    # Issue #25: both replaced. Rawpixel's own page was the only licence record
    # for the old pair, which is not verifiable enough for a game that may be
    # sold. These two carry a Commons record: public domain and CC0 1.0.
    ("ca_moose", "File:Moose standing.jpg", "https://commons.wikimedia.org/wiki/File:Moose_standing.jpg"),
    ("jp_sword", "File:Katana 1 - Tula State Museum of Weapons.jpg", "https://commons.wikimedia.org/wiki/File:Katana_1_-_Tula_State_Museum_of_Weapons.jpg"),
    ("jp_neon", 1123808, "https://commons.wikimedia.org/w/index.php?curid=1123808"),
    ("ch_gold", 70003226, "https://commons.wikimedia.org/w/index.php?curid=70003226"),
    ("za_diamond", "File:Diamond-249289.jpg", "https://commons.wikimedia.org/wiki/File:Diamond-249289.jpg"),
    ("mx_sombrero", "File:Mexican Sombrero 00 (8).JPG", "https://commons.wikimedia.org/wiki/File:Mexican_Sombrero_00_(8).JPG"),
    ("jp_lacquer", 96046626, "https://commons.wikimedia.org/w/index.php?curid=96046626"),
    ("za_beads", 83533778, "https://commons.wikimedia.org/w/index.php?curid=83533778"),
    # Museums Victoria refused the fetch (403 on the page and the image), so the
    # row is filled from Commons instead: same subject, same licence family.
    ("za_wine", "File:2008 Simonsig Stellenbosch Pinotage Redhill from South Africa (5027222064).jpg", "https://commons.wikimedia.org/wiki/File:2008_Simonsig_Stellenbosch_Pinotage_Redhill_from_South_Africa_(5027222064).jpg"),
    ("ch_watch", 13261906, "https://commons.wikimedia.org/w/index.php?curid=13261906"),
]


def get(url, headers=None):
    req = urllib.request.Request(url, headers=headers or UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def commons_url(pid):
    if isinstance(pid, int):
        api = ("https://commons.wikimedia.org/w/api.php?action=query&format=json"
               "&prop=imageinfo&iiprop=url&iiurlwidth=800&curid=%d" % pid)
    else:
        api = ("https://commons.wikimedia.org/w/api.php?action=query&format=json"
               "&prop=imageinfo&iiprop=url&iiurlwidth=800&titles=" + urllib.parse.quote(pid))
    data = json.loads(get(api))
    pages = data.get("query", {}).get("pages", {})
    for page in pages.values():
        info = page.get("imageinfo")
        if info:
            return info[0].get("thumburl") or info[0].get("url")
    return None


def og_image(page):
    html = get(page).decode("utf-8", "ignore")
    for key in ('property="og:image" content="', 'name="og:image" content="'):
        i = html.find(key)
        if i >= 0:
            start = i + len(key)
            return html[start:html.find('"', start)].replace("&amp;", "&")
    return None


def on_paper(path):
    im = Image.open(io.BytesIO(path))
    if getattr(im, "is_animated", False):
        im.seek(0)
    im = im.convert("RGBA")
    # The subject, whole, inside the frame with a margin so the fade has room.
    box = SIZE - 26
    im.thumbnail((box, box), Image.LANCZOS)
    canvas = Image.new("RGBA", (SIZE, SIZE), PAPER + (0,))
    canvas.paste(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2))

    # 12% warm cream over everything, colour kept.
    wash = Image.new("RGBA", (SIZE, SIZE), PAPER + (255,))
    canvas = Image.blend(canvas, wash, TINT)

    # Soft vignette: opaque in the middle, gone at the edge, so nothing has a
    # hard rectangle against the paper.
    mask = Image.new("L", (SIZE * 2, SIZE * 2), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse((8, 8, SIZE * 2 - 8, SIZE * 2 - 8), fill=255)
    mask = mask.resize((SIZE, SIZE), Image.LANCZOS)
    alpha = canvas.getchannel("A").point(lambda v: v)
    from PIL import ImageChops
    canvas.putalpha(ImageChops.multiply(alpha, mask))
    return canvas


def main():
    want = set(sys.argv[1:])
    os.makedirs(OUT, exist_ok=True)
    fails = []
    for item_id, pid, page in ITEMS:
        if want and item_id not in want:
            continue
        target = os.path.join(OUT, item_id + ".png")
        try:
            url = og_image(page)
            if not url:
                raise RuntimeError("no image url")
            url = url.split("?")[0]
            raw = get(url, dict(UA, Referer=page))
            img = on_paper(raw)
            img.save(target, "PNG", optimize=True)
            print("ok   %-14s %5d B  %s" % (item_id, os.path.getsize(target), url[:70]))
        except Exception as e:  # report and carry on with the rest of the set
            fails.append((item_id, str(e)))
            print("FAIL %-14s %s" % (item_id, e))
    if fails:
        print("\n%d failed" % len(fails))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
