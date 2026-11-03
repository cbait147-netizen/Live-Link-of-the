"""Restyle the reference attack screen into the game's palette.

Two passes:

1. Everything neutral (panels, frames, borders, baked labels, the metallic
   weapon renders) goes through a backwards luminance ramp. The reference is a
   light UI, so the ramp runs light-panel -> dark plate and dark-ink -> light
   ink: the guns turn to bright metal on a dark card, the small print turns
   white, and every anti-aliased edge survives because only brightness moved.
2. Anything with real chroma (the pale green header strips, the green HIT bar,
   the red banner) keeps its lightness and has its hue pulled to the game's
   orange, in LAB, so gradients and shading stay intact.

The two avatar panels are cleared to plate colour: those are replaced by the
game's own fighters, so nothing of the photographed mannequin is left behind.

Run:  python3 artifacts/premium-src/recolor-ref.py
"""
import os
import numpy as np
import cv2
from PIL import Image, ImageFilter, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.dirname(HERE)
SRC = os.path.join(ART, "pvp-ref.jpg")
OUT = os.path.join(ART, "ref-theme.png")
PREVIEW = os.path.join(ART, "ref-theme-preview.png")

SCALE = 2

# x0, y0, x1, y1 in reference coordinates (1224x612)
BODY_PANELS = [
    (7, 31, 401, 489),      # our fighter
    (617, 31, 1017, 489),   # theirs
]
PLATE = np.array([0x12, 0x16, 0x1c], dtype=np.float32)


def ramp(stops):
    pos = np.array([s[0] for s in stops]) * 255.0
    cols = np.array([s[1] for s in stops], dtype=np.float64)
    x = np.arange(256)
    return np.stack([np.interp(x, pos, cols[:, c]) for c in range(3)], axis=1)


# Source luminance -> output. Runs backwards: 0 is ink, 1 is panel.
CHROME = ramp([
    (0.00, (0xf4, 0xf1, 0xe9)),   # black text -> warm white
    (0.12, (0xe6, 0xd8, 0xc2)),   # small print
    (0.34, (0x8d, 0x92, 0x9c)),   # metal midtone (gun body)
    (0.58, (0x33, 0x3a, 0x46)),   # recess
    (0.78, (0x18, 0x1d, 0x25)),   # card face
    (1.00, (0x0f, 0x13, 0x19)),   # panel field / highlights
])


def luma(rgb):
    a = rgb.astype(np.float32) / 255.0
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    y = 0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2]
    y = np.where(y <= 0.0031308, y * 12.92, 1.055 * np.power(y, 1 / 2.4) - 0.055)
    return np.clip((y - 0.015) / 0.97, 0, 1)


def main():
    bgr = cv2.imread(SRC, cv2.IMREAD_COLOR)
    bgr = cv2.resize(bgr, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_LANCZOS4)
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32)

    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    a0 = lab[..., 1] - 128.0
    b0 = lab[..., 2] - 128.0
    chroma = np.hypot(a0, b0)

    # neutral chrome -> dark theme
    idx = (luma(rgb) * 255).round().astype(np.uint8)
    graded = CHROME[idx].astype(np.float32)

    # chroma keeps its lightness, moves to the game orange / green
    warm = chroma >= 26.0
    m = np.clip((chroma - 20.0) / 22.0, 0, 1)
    m = cv2.GaussianBlur(m.astype(np.float32), (7, 7), 0)[..., None]
    hue = ((b0 * 0.83 - a0 * 0.55) / (chroma + 1e-6))  # +1 pure yellow/green
    to_orange = np.clip((hue - 0.10) / 0.5, 0, 1)[..., None]

    alab = lab.copy()
    scale = chroma / 110.0
    or_a = np.clip((52.0 * scale) + 128.0, 0, 255)
    or_b = np.clip((66.0 * scale) + 128.0, 0, 255)
    alab[..., 1] = alab[..., 1] * (1 - to_orange[..., 0]) + or_a * to_orange[..., 0]
    alab[..., 2] = alab[..., 2] * (1 - to_orange[..., 0]) + or_b * to_orange[..., 0]
    accent = cv2.cvtColor(np.clip(alab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB).astype(np.float32)
    accent = np.clip(accent * 0.94 + 6, 0, 255)

    out = graded * (1 - m) + accent * m

    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    img = img.filter(ImageFilter.UnsharpMask(radius=1.1, percent=40, threshold=2))

    # --- clear the fighter panels so the live paper doll has somewhere to stand
    canvas = img.convert("RGBA")
    for x0, y0, x1, y1 in BODY_PANELS:
        box = (x0 * SCALE, y0 * SCALE, x1 * SCALE, y1 * SCALE)
        plate = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        ImageDraw.Draw(plate).rectangle(
            box, fill=(int(PLATE[0]), int(PLATE[1]), int(PLATE[2]), 255))
        canvas = Image.alpha_composite(canvas, plate)

        # a soft floor glow so an empty panel still reads as a stage
        cx, cy = (box[0] + box[2]) // 2, box[3] - 24 * SCALE
        rx, ry = 150 * SCALE, 48 * SCALE
        yy, xx = np.mgrid[0:canvas.height, 0:canvas.width]
        r = np.clip(np.hypot((xx - cx) / rx, (yy - cy) / ry), 0, 1)
        glow = np.zeros((canvas.height, canvas.width, 4), dtype=np.uint8)
        glow[..., 0], glow[..., 1], glow[..., 2] = 0xff, 0x8c, 0x3c
        glow[..., 3] = ((1 - r) ** 1.8 * 34).astype(np.uint8)
        canvas = Image.alpha_composite(canvas, Image.fromarray(glow))
    img = canvas.convert("RGB")

    img.save(OUT, optimize=True)
    small = img.resize((img.width // 2, img.height // 2), Image.LANCZOS)
    small.save(PREVIEW, optimize=True)
    print("wrote", OUT, img.size)


if __name__ == "__main__":
    main()
