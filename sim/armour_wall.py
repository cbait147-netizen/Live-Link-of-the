"""Source, cut and score a real photo for every piece on the five armour walls.

  python3 sim/armour_wall.py fetch helmets      # or gloves/chest/boots/trousers/all
  python3 sim/armour_wall.py cut 45             # cut and score what is downloaded
  python3 sim/armour_wall.py sheet helmets      # contact sheet, best six per piece

ROSTER is the single source of truth for the wall: slug, name, price, grade,
displayed armour rating, card tag, description and the Commons search terms.
`python3 sim/armour_wall.py code` prints the shim block, the bundle mirrors,
the art map entries and the shop goods array for every slot.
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
RAW = "artifacts/armour-raw"
OUT = "artifacts/armour-cut"
SCORES = os.path.join(OUT, "scores.json")

QUALITY = [("scrap", 0.8), ("standard", 1.0), ("tuned", 1.15), ("custom", 1.3), ("masterwork", 1.5)]
SHARE = {"helmet": 0.15, "gloves": 0.10, "chest": 0.25, "boots": 0.10, "trousers": 0.15}
GREEN_TIER = 30  # the green armory suit is 30 armour, so green per slot = 30 * share


def slot_ceiling(slot):
    return round(GREEN_TIER * SHARE[slot], 2)


# (slug, name, tag, grade index, displayed armour, price, description, search terms)
ROSTER = {
    "helmet": [
        ("bikehelmet", "Bicycle Helmet", "Helmet", 0, 0.8, 400, "Moulded foam and vents, good for one bad decision.", ["bicycle helmet", "bike helmet"]),
        ("skatehelmet", "Skate Helmet", "Helmet", 0, 1.0, 520, "Hard ABS shell with a strap across the ears.", ["skateboard helmet", "skating helmet"]),
        ("climbhelmet", "Climbing Helmet", "Helmet", 0, 1.2, 700, "Cracked-egg shell that shrugs off rockfall.", ["climbing helmet", "mountaineering helmet"]),
        ("hardhat", "Hard Hat", "Helmet", 1, 1.6, 1400, "High-vis site helmet with a ratchet band.", ["hard hat construction", "safety helmet"]),
        ("openface", "Open-Face Helmet", "Helmet", 1, 1.8, 2000, "Three-quarter lid with a snap-on visor.", ["open face motorcycle helmet", "retro motorcycle helmet"]),
        ("footballhelmet", "Football Helmet", "Helmet", 1, 2.0, 2800, "Face cage, ear holes and a chipped paint job.", ["american football helmet", "gridiron helmet"]),
        ("hockeyhelmet", "Hockey Helmet", "Helmet", 2, 2.6, 4600, "Caged hockey lid, built to take a stick.", ["ice hockey helmet"]),
        ("motohelmet", "Motorcycle Helmet", "Helmet", 2, 2.8, 5800, "Full-face shell with a pinlock visor.", ["motorcycle helmet", "full face helmet"]),
        ("riothelmet", "Riot Helmet", "Helmet", 2, 3.0, 7200, "Police riot lid with a full face shield.", ["riot helmet police", "riot police helmet"]),
        ("combathelmet", "Combat Helmet", "Helmet", 3, 3.6, 11000, "Ballistic shell with a night-vision mount.", ["combat helmet soldier", "ACH helmet"]),
        ("steelhelmet", "Steel Helmet", "Helmet", 3, 3.9, 13500, "Pressed steel pot with a chin strap.", ["M1 helmet", "steel helmet world war"]),
        ("fencingmask", "Fencing Mask", "Helmet", 3, 4.1, 15000, "Steel mesh mask, near-proof to a point.", ["fencing mask"]),
        ("weldinghelmet", "Welding Helmet", "Helmet", 4, 4.2, 18000, "Auto-darkening shield with a leather bib.", ["welding helmet"]),
        ("firehelmet", "Fire Helmet", "Helmet", 4, 4.3, 20000, "Leather fire helmet with a long rear brim.", ["firefighter helmet"]),
        ("kendomen", "Kendo Men", "Helmet", 4, 4.4, 22000, "Lacquered kendo helmet, steel bars and a throat flap.", ["kendo men helmet", "kendo helmet"]),
    ],
    "gloves": [
        ("workgloves", "Work Gloves", "Gloves", 0, 0.5, 180, "Canvas gloves with a leather palm.", ["work gloves", "canvas work gloves"]),
        ("gardengloves", "Garden Gloves", "Gloves", 0, 0.6, 220, "Rubber-dipped cotton, thorn proof.", ["garden gloves"]),
        ("dressgloves", "Dress Gloves", "Gloves", 0, 0.7, 300, "White cotton gloves, cuffed and clean.", ["white gloves formal", "dress gloves"]),
        ("leathergloves", "Leather Gloves", "Gloves", 1, 1.2, 900, "Thin kidskin, stitched at the back of the hand.", ["leather gloves"]),
        ("knitgloves", "Knit Gloves", "Gloves", 1, 1.3, 1100, "Wool gloves with a folded cuff.", ["knitted gloves", "wool gloves"]),
        ("cyclinggloves", "Cycling Gloves", "Gloves", 1, 1.4, 1300, "Fingerless mitts with gel palms.", ["cycling gloves"]),
        ("motogloves", "Motorcycle Gloves", "Gloves", 2, 1.9, 3400, "Knuckle-armoured leather gauntlets.", ["motorcycle gloves"]),
        ("ridinggloves", "Riding Gloves", "Gloves", 2, 2.0, 3900, "Reinforced equestrian gloves with a long cuff.", ["riding gloves equestrian", "equestrian gloves"]),
        ("motocrossgloves", "Motocross Gloves", "Gloves", 2, 2.1, 4300, "Padded off-road gloves with a hard knuckle.", ["motocross gloves"]),
        ("weldinggloves", "Welding Gloves", "Gloves", 3, 2.5, 6800, "Heavy leather gauntlets, stitched with kevlar thread.", ["welding gloves"]),
        ("firegloves", "Firefighter Gloves", "Gloves", 3, 2.6, 7900, "Heat-resistant gloves with a reflective cuff.", ["firefighter gloves"]),
        ("tacticalgloves", "Tactical Gloves", "Gloves", 3, 2.7, 9200, "Hard-knuckle gloves with a cut-resistant palm.", ["tactical gloves", "combat gloves"]),
        ("gauntlets", "Gauntlets", "Gloves", 4, 2.8, 11500, "Plate gauntlets, articulated across the fingers.", ["gauntlet armour", "plate gauntlet"]),
        ("fencingglove", "Fencing Glove", "Gloves", 4, 2.85, 13000, "Long-cuffed fencing glove with a padded back.", ["fencing glove"]),
        ("riotgloves", "Riot Gloves", "Gloves", 4, 2.9, 14500, "Police riot gloves with a hard knuckle guard.", ["riot police gloves", "police gloves"]),
    ],
    "chest": [
        ("windvest", "Wind Vest", "Vest", 0, 1.2, 380, "Thin cycling gilet, windproof and loud.", ["cycling gilet", "gilet vest"]),
        ("paddedshirt", "Padded Shirt", "Shirt", 0, 1.5, 620, "Quilted shirt, stitched in squares.", ["quilted shirt", "padded shirt"]),
        ("denimvest", "Denim Vest", "Vest", 0, 1.8, 900, "Sleeveless denim cut with a frayed hem.", ["denim vest", "denim waistcoat"]),
        ("leathervest", "Leather Vest", "Vest", 1, 2.4, 2500, "Thick hide vest, laced at the sides.", ["leather vest"]),
        ("quiltedgilet", "Quilted Gilet", "Vest", 1, 2.6, 3100, "Padded gilet with a high collar.", ["quilted vest", "padded gilet"]),
        ("motoguard", "Moto Chest Guard", "Guard", 1, 2.9, 3800, "Moulded plastic chest protector on a mesh vest.", ["motorcycle chest protector", "body armour motorcycle"]),
        ("flakjacket", "Flak Jacket", "Vest", 2, 3.8, 6800, "Canvas flak jacket with a frag collar.", ["flak jacket"]),
        ("platecarrier", "Plate Carrier", "Vest", 2, 4.1, 8200, "Plate carrier with three mag pouches.", ["plate carrier vest", "body armor vest"]),
        ("stabvest", "Stab Vest", "Vest", 2, 4.4, 9600, "Chain-mail lined vest, made for knives.", ["stab vest", "stab proof vest"]),
        ("riotcuirass", "Riot Cuirass", "Armour", 3, 5.5, 14000, "Hard riot shell over foam padding.", ["riot armour", "riot suit police"]),
        ("ballisticvest", "Ballistic Vest", "Vest", 3, 5.8, 16000, "Ballistic vest with ceramic inserts.", ["ballistic vest", "kevlar vest police"]),
        ("bombsuit", "Bomb Suit", "Armour", 3, 6.1, 18500, "EOD suit chest piece, thick and heavy.", ["bomb suit EOD", "explosive ordnance disposal suit"]),
        ("aramidvest", "Aramid Bodysuit", "Armour", 4, 6.6, 23000, "Full aramid bodysuit, cut to the wearer.", ["aramid body armour", "kevlar suit"]),
        ("hardplate", "Hard Plate Rig", "Armour", 4, 6.9, 26000, "Hard plate rig with side plates and a collar.", ["hard armour plate carrier", "ceramic plate carrier"]),
        ("ceramicrig", "Ceramic Plate Rig", "Armour", 4, 7.2, 29000, "Ceramic plate rig, rated for a rifle round.", ["body armour plate", "armour plate ceramic"]),
    ],
    "boots": [
        ("sneakers", "Sneakers", "Boots", 0, 0.5, 150, "Canvas trainers with a rubber toe cap.", ["sneakers shoes", "canvas trainers"]),
        ("canvasboots", "Canvas Boots", "Boots", 0, 0.7, 260, "Jungle boots in olive canvas and rubber.", ["jungle boots", "canvas boots"]),
        ("workboots", "Work Boots", "Boots", 0, 0.9, 420, "Brown leather work boots, scuffed toes.", ["work boots"]),
        ("hikingboots", "Hiking Boots", "Boots", 1, 1.4, 1200, "Suede hiking boots with a lugged sole.", ["hiking boots"]),
        ("cowboyboots", "Cowboy Boots", "Boots", 1, 1.6, 1800, "Tooled leather boots with a stacked heel.", ["cowboy boots"]),
        ("combatboots", "Combat Boots", "Boots", 1, 1.8, 2600, "Black combat boots, speed-laced and sturdy.", ["combat boots military", "army boots"]),
        ("steeltoe", "Steel-Toe Boots", "Boots", 2, 2.2, 4200, "Steel caps under oiled leather.", ["steel toe boots", "safety boots"]),
        ("engineerboots", "Engineer Boots", "Boots", 2, 2.4, 5400, "Engineer boots with a buckled strap.", ["engineer boots"]),
        ("motoboots", "Motorcycle Boots", "Boots", 2, 2.5, 6300, "Armoured road boots with a shift pad.", ["motorcycle boots"]),
        ("jumpboots", "Jump Boots", "Boots", 3, 2.7, 9000, "Paratrooper boots, laced to the knee.", ["jump boots", "paratrooper boots"]),
        ("riotboots", "Riot Boots", "Boots", 3, 2.75, 10500, "Tall police boots with a steel shank.", ["police boots", "riot boots"]),
        ("tacticalboots", "Tactical Boots", "Boots", 3, 2.8, 12000, "Tactical boots with a side zip and a hard toe.", ["tactical boots"]),
        ("mountainboots", "Mountaineering Boots", "Boots", 4, 2.85, 15000, "Crampon-ready boots, rigid and warm.", ["mountaineering boots"]),
        ("fireboots", "Firefighter Boots", "Boots", 4, 2.88, 17000, "Rubber fire boots with a steel midsole.", ["firefighter boots"]),
        ("racingboots", "Racing Boots", "Boots", 4, 2.9, 19000, "Track boots with sliders on the toe and heel.", ["motorcycle racing boots", "racing boots"]),
    ],
    "trousers": [
        ("jeans", "Jeans", "Trousers", 0, 0.8, 300, "Blue jeans, worn at the knee.", ["jeans", "blue jeans"]),
        ("cargopants", "Cargo Pants", "Trousers", 0, 1.0, 450, "Cargo pants with six pockets.", ["cargo pants"]),
        ("workpants", "Work Pants", "Trousers", 0, 1.2, 600, "Heavy cotton work trousers.", ["work trousers", "work pants"]),
        ("chinos", "Chinos", "Trousers", 1, 1.6, 1200, "Cotton chinos with a crease.", ["chinos trousers", "khaki trousers"]),
        ("bikerjeans", "Biker Jeans", "Trousers", 1, 1.8, 1800, "Denim with aramid panels at the knee.", ["motorcycle jeans", "armoured jeans"]),
        ("trackpants", "Track Pants", "Trousers", 1, 1.9, 2100, "Tracksuit trousers with taped seams.", ["tracksuit trousers", "jogging trousers"]),
        ("breeches", "Riding Breeches", "Trousers", 2, 2.4, 3600, "Leather-seated riding breeches.", ["riding breeches", "jodhpurs"]),
        ("motopants", "Motorcycle Pants", "Trousers", 2, 2.6, 4600, "Textile riding trousers with knee armour.", ["motorcycle trousers", "motorcycle pants"]),
        ("skipants", "Ski Pants", "Trousers", 2, 2.8, 5600, "Insulated ski trousers with reinforced hems.", ["ski pants"]),
        ("riottrousers", "Riot Trousers", "Trousers", 3, 3.4, 9000, "Police riot trousers with shin guards.", ["police trousers", "riot trousers"]),
        ("tacticalpants", "Tactical Pants", "Trousers", 3, 3.6, 10500, "Tactical trousers with knee pads.", ["tactical pants", "combat trousers"]),
        ("firetrousers", "Firefighter Trousers", "Trousers", 3, 3.8, 12000, "Turnout trousers with reflective trim.", ["firefighter trousers", "firefighter pants"]),
        ("kevlartrousers", "Kevlar Trousers", "Trousers", 4, 4.0, 16000, "Kevlar-lined trousers, cut for the street.", ["kevlar trousers", "protective trousers"]),
        ("racingleathers", "Racing Leathers", "Trousers", 4, 4.2, 19000, "Leather racing trousers with knee sliders.", ["motorcycle racing leathers", "leather racing trousers"]),
        ("bombtrousers", "Bomb Suit Trousers", "Trousers", 4, 4.4, 22000, "EOD trousers, padded and impossibly heavy.", ["EOD suit", "bomb disposal suit"]),
    ],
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


def search(term, limit=6):
    d = api({"action": "query", "generator": "search", "gsrsearch": term + " filemime:image/jpeg",
             "gsrnamespace": 6, "gsrlimit": limit, "prop": "imageinfo",
             "iiprop": "url|size", "iiurlwidth": 900, "format": "json"})
    out = []
    for page in d.get("query", {}).get("pages", {}).values():
        ii = (page.get("imageinfo") or [{}])[0]
        if ii.get("thumburl"):
            out.append((page["title"], ii["thumburl"]))
    return out


def fetch(slots, limit=6):
    os.makedirs(RAW, exist_ok=True)
    for slot in slots:
        for slug, name, tag, grade, armour, price, desc, terms in ROSTER[slot]:
            for ti, term in enumerate(terms):
                for i, (title, url) in enumerate(search(term, limit)):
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
                    time.sleep(0.08)
            print(slot, slug, "done")


def cut_all(budget=45):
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
            # 900px thumbs are far more than a 256px card needs, and a smaller
            # source cuts in a third of the time.
            im.thumbnail((512, 512), Image.LANCZOS)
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
        main = float(mask.sum()) / float(bw * bh)
        rgba = Image.fromarray(np.dstack([np.asarray(im), a]).astype(np.uint8), "RGBA")
        piece = rgba.crop(rgba.getbbox())
        side = int(max(piece.size) * 1.12)
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        canvas.paste(piece, ((side - piece.width) // 2, (side - piece.height) // 2), piece)
        canvas = _lift(canvas.resize((256, 256), Image.LANCZOS))
        canvas.save(os.path.join(OUT, key + ".png"))
        score = 100 - edge * 120 - (0 if 0.15 < cover < 0.95 else 45) - (0 if aspect < 4 else 30) + main * 20
        scores[key] = {"score": round(score, 1), "edge": round(edge, 3), "cover": round(cover, 3),
                       "aspect": round(aspect, 1), "main": round(main, 2),
                       "title": json.load(open(os.path.join(RAW, key + ".img.json")))["title"]}
        json.dump(scores, open(SCORES, "w"), indent=1)
    # score anything a killed run already cut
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
        scores[key] = {"score": round(score, 1), "edge": round(edge, 3), "cover": round(cover, 3),
                       "aspect": round(aspect, 1), "main": round(main, 2),
                       "title": json.load(open(os.path.join(RAW, key + ".img.json")))["title"]}
    json.dump(scores, open(SCORES, "w"), indent=1)
    print("scored", len(scores), "new", n)


def sheet(slot, per=6):
    scores = json.load(open(SCORES))
    rows = []
    for slug, name, tag, grade, armour, price, desc, terms in ROSTER[slot]:
        keys = [k for k in scores if k.split("-", 1)[0] == slug and scores[k].get("score", 0) > 15]
        keys.sort(key=lambda k: -scores[k]["score"])
        rows.append((slug, keys[:per]))
    cell, label = 150, 18
    img = Image.new("RGB", (per * cell, len(rows) * (cell + label)), (18, 20, 26))
    d = ImageDraw.Draw(img)
    for r, (slug, keys) in enumerate(rows):
        for c, k in enumerate(keys):
            p = os.path.join(OUT, k + ".png")
            if not os.path.exists(p):
                continue
            im = Image.open(p).convert("RGBA")
            im.thumbnail((cell - 8, cell - 8), Image.LANCZOS)
            x, y = c * cell, r * (cell + label)
            img.paste(im, (x + (cell - im.width) // 2, y + (cell - im.height) // 2), im)
            d.text((x + 3, y + cell), (slug if c == 0 else "") + " " + k.split("-")[1] + " " + str(scores[k]["score"]),
                   fill=(220, 190, 120) if c == 0 else (170, 170, 170))
    out = "artifacts/armour-sheet-%s.png" % slot
    img.save(out)
    missing = [slug for slug, keys in rows if not keys]
    print(out, "| missing:", ", ".join(missing) or "none")


def code():
    """Print the four snippets the shim and bundle need, straight from ROSTER."""
    lines = []
    for slot in ["helmet", "gloves", "chest", "boots", "trousers"]:
        for slug, name, tag, grade, armour, price, desc, terms in ROSTER[slot]:
            q, mult = QUALITY[grade]
            stored = round(armour / mult, 5)
            lines.append((slot, slug, name, tag, q, stored, price, desc))
    print("SHIM")
    for slot, slug, name, tag, q, stored, price, desc in lines:
        print('    %s: { id: "%s", name: "%s", cat: "armor", price: %d, quality: "%s",' % (slug, slug, name, price, q))
        print('      armor: %s, desc: "%s" },' % (stored, desc))
    print("BUNDLE ITEMS")
    print("".join('%s:{id:"%s",name:"%s",cat:"armor",price:%d,quality:"%s",armor:%s,desc:"%s"},'
                  % (slug, slug, name, price, q, stored, desc) for slot, slug, name, tag, q, stored, price, desc in lines))
    print("ART")
    print("".join('%s:"art:/assets/items/%s.png",' % (slug, slug) for slot, slug, name, tag, q, stored, price, desc in lines))
    print("GOODS")
    for slot in ["helmet", "gloves", "chest", "boots", "trousers"]:
        print(slot, ",".join('{id:"%s",tag:"%s"}' % (slug, tag) for slug, name, tag, grade, armour, price, desc, terms in ROSTER[slot]))




# A second pass for the pieces the first search buried under photos of people
# wearing the thing: product-style keywords, indexed at 9x so nothing collides.
EXTRA = {
    "skatehelmet": ["skate helmet", "black skate helmet"],
    "hockeyhelmet": ["hockey helmet", "ice hockey equipment helmet"],
    "fencingmask": ["fencing mask equipment", "fencing equipment mask"],
    "kendomen": ["kendo armour", "kendo bogu"],
    "steelhelmet": ["steel helmet object", "helmet world war two"],
    "dressgloves": ["white cotton gloves", "long white gloves"],
    "knitgloves": ["wool mittens", "knitted mittens"],
    "ridinggloves": ["leather riding gloves", "horse riding glove"],
    "motocrossgloves": ["motocross glove", "mx gloves"],
    "fencingglove": ["fencing glove white", "fencing equipment glove"],
    "riotgloves": ["kevlar gloves", "protective gloves police"],
    "paddedshirt": ["quilted jacket", "padded overshirt"],
    "motoguard": ["motocross chest protector", "chest protector armour"],
    "platecarrier": ["plate carrier", "tactical vest"],
    "aramidvest": ["kevlar vest", "body armour vest"],
    "hardplate": ["ballistic plate carrier", "armour carrier vest"],
    "ceramicrig": ["ballistic plate", "ceramic armour plate"],
    "engineerboots": ["engineer boots", "harness boots"],
    "jumpboots": ["paratrooper boots", "jump boots"],
    "riotboots": ["tall police boots", "uniform boots leather"],
    "racingboots": ["motorcycle racing boot", "leather racing boots"],
    "motopants": ["motorcycle leather trousers", "riding trousers leather"],
    "skipants": ["ski trousers", "snowboard trousers"],
    "riottrousers": ["uniform trousers", "police uniform trousers"],
    "tacticalpants": ["combat trousers", "BDU trousers"],
    "firetrousers": ["turnout trousers", "fireman trousers"],
    "kevlartrousers": ["protective trousers", "chainsaw chaps"],
    "racingleathers": ["motorcycle leather trousers", "leather riding trousers"],
    "bombtrousers": ["bomb disposal suit", "EOD trousers"],
    "skatehelmet": ["skateboard helmet", "roller derby helmet"],
    "fencingmask": ["fencing mask mesh", "mask fencing equipment"],
    "ridinggloves": ["gloves equestrian leather", "horse riding gloves"],
    "motocrossgloves": ["motocross rider gloves", "enduro gloves"],
    "hardplate": ["soldier body armour plate", "ballistic vest plate"],
    "boxinggloves": ["boxing gloves pair", "boxing glove"],
    "weldinggloves": ["welding glove leather", "welder glove"],
    "motogloves": ["leather motorcycle gloves", "motorbike glove"],
}


def fetch_extra(limit=4):
    os.makedirs(RAW, exist_ok=True)
    for slug, terms in EXTRA.items():
        for ti, term in enumerate(terms):
            for i, (title, url) in enumerate(search(term, limit)):
                path = os.path.join(RAW, "%s-9%d%d.img" % (slug, ti, i))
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
                time.sleep(0.08)
        print(slug, "extra done")


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "fetch":
        want = sys.argv[2] if len(sys.argv) > 2 else "all"
        fetch(list(ROSTER) if want == "all" else [want], int(sys.argv[3]) if len(sys.argv) > 3 else 6)
    elif cmd == "cut":
        cut_all(int(sys.argv[2]) if len(sys.argv) > 2 else 45)
    elif cmd == "extra":
        fetch_extra(int(sys.argv[2]) if len(sys.argv) > 2 else 4)
    elif cmd == "sheet":
        sheet(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 6)
    else:
        code()
