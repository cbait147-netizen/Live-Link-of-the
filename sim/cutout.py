"""Cut a product photo out of a plain-ish background and square it for a card.

The pipeline is the one the weapon walls use: flood fill the border colour,
keep the largest connected blob, feathered alpha edge, 6% padding, 256x256.
"""
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def cut(src_path, size=256, thresh=140, pad=0.06, brighten=True):
    im = Image.open(src_path).convert("RGB")
    w, h = im.size
    # Work on a copy the flood fill can paint, then read alpha off it.
    work = im.copy()
    seeds = []
    step = max(4, min(w, h) // 12)
    for x in range(0, w, step):
        seeds += [(x, 0), (x, h - 1)]
    for y in range(0, h, step):
        seeds += [(0, y), (w - 1, y)]
    sentinel = (255, 0, 255)
    for s in seeds:
        px = work.getpixel(s)
        if abs(px[0] - 255) < 6 and abs(px[1] - 0) < 6 and abs(px[2] - 255) < 6:
            continue
        ImageDraw.floodfill(work, s, sentinel, thresh=thresh)
    arr = np.asarray(work).astype(np.int16)
    mask_bg = (arr[:, :, 0] == 255) & (arr[:, :, 1] == 0) & (arr[:, :, 2] == 255)
    rgb = np.asarray(im).astype(np.int16)
    # Nearly-white pixels are background even when the fill could not reach them.
    mask_bg |= rgb.min(axis=2) >= 246
    alpha = np.where(mask_bg, 0, 255).astype(np.uint8)

    # Keep only the largest connected blob, so stray background specks go.
    alpha = _largest_blob(alpha)

    # One pixel of feather: soften the hard cut so it does not read as a sticker.
    a = Image.fromarray(alpha)
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    alpha = np.asarray(a).copy()
    alpha[alpha < 12] = 0

    out = Image.fromarray(np.dstack([np.asarray(im), alpha]).astype(np.uint8), "RGBA")
    bbox = out.getbbox()
    if not bbox:
        raise ValueError("nothing left after cut")
    out = out.crop(bbox)
    ow, oh = out.size
    side = int(max(ow, oh) * (1 + pad * 2))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(out, ((side - ow) // 2, (side - oh) // 2), out)
    canvas = canvas.resize((size, size), Image.LANCZOS)
    if brighten:
        canvas = _lift(canvas)
    return canvas


def _lift(img):
    """Nudge dark product shots so they read on a near-black card panel."""
    arr = np.asarray(img).astype(np.float32) / 255.0
    rgb = np.power(arr[:, :, :3], 0.82) * 1.10
    arr[:, :, :3] = np.clip(rgb, 0.0, 1.0)
    return Image.fromarray((arr * 255).astype(np.uint8), "RGBA")


def _largest_blob(alpha):
    from scipy import ndimage

    labels, n = ndimage.label(alpha > 0)
    if n <= 1:
        return alpha
    sizes = ndimage.sum(alpha > 0, labels, range(1, n + 1))
    keep = int(np.argmax(sizes)) + 1
    return np.where(labels == keep, alpha, 0).astype(np.uint8)


if __name__ == "__main__":
    src = sys.argv[1]
    dst = sys.argv[2]
    cut(src).save(dst)
    print("wrote", dst)
