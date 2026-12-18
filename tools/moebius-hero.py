"""Turns assets/me.jpg into the ligne-claire hero: flat posterized color plus a separate ink layer.
   py -3.12 tools/moebius-hero.py
Writes assets/hero/color.webp (flat fills) and assets/hero/ink.webp (ink lines and shadow hatching on transparent),
so the page can draw the ink in over the color. Palette is the photo's own colors, flattened."""
import os
import cv2
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(ROOT, "assets", "me.jpg")
OUT = os.path.join(ROOT, "assets", "hero")
SCALE = 2           # work at 2x so the lines stay crisp on large screens
K = 14              # color regions before they are snapped to the palette

# Sampled from me.jpg, then flattened the way a colorist would: one light and one shadow per material.
PALETTE = {
    "sky": "#4776CA", "sky_hi": "#5C88D4",
    "white": "#EDEFF4", "white_sh": "#B9C0D0",
    "cap": "#1E1E1E", "cap_sh": "#2A2E3A",
    "maroon": "#6B1E2A", "maroon_sh": "#431826",
    "khaki": "#CFC3A6", "khaki_sh": "#A39A86",
    "earth": "#72655D", "earth_hi": "#8C7A68", "brown": "#473A37",
    "stone": "#8E94A5", "grass": "#9C8E6E",
}
INK = (17, 20, 30)  # the cap's black, a touch of navy


def hex2rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def to_lab(rgb):
    return cv2.cvtColor(rgb.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)


def main():
    os.makedirs(OUT, exist_ok=True)
    img = np.asarray(Image.open(SRC).convert("RGB"))
    h, w = img.shape[:2]
    img = cv2.resize(img, (w * SCALE, h * SCALE), interpolation=cv2.INTER_LANCZOS4)

    # 1. Flatten: mean shift then a bilateral pass keeps edges and drops texture.
    flat = cv2.pyrMeanShiftFiltering(img, sp=14, sr=26)
    flat = cv2.bilateralFilter(flat, 9, 40, 9)

    # 2. Posterize: k-means in Lab, then each region takes the nearest palette color.
    lab = cv2.cvtColor(flat, cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5)
    _, labels, centers = cv2.kmeans(lab, K, None, crit, 3, cv2.KMEANS_PP_CENTERS)
    names = list(PALETTE)
    pal_rgb = np.stack([hex2rgb(PALETTE[n]) for n in names])
    pal_lab = to_lab(pal_rgb)
    snap = np.argmin(((centers[:, None, :] - pal_lab[None]) ** 2).sum(-1), axis=1)
    label_map = snap[labels.ravel()].reshape(flat.shape[:2]).astype(np.uint8)
    # The hoodie is the only maroon in the picture; dark dirt that snapped to it goes back to brown.
    H, W = label_map.shape
    hood = np.zeros_like(label_map, bool)
    hood[int(H * .50):int(H * .80), int(W * .11):int(W * .33)] = True
    for m in ("maroon", "maroon_sh"):
        label_map[(label_map == names.index(m)) & ~hood] = names.index("brown")
    # Clean up specks so every shape is one flat fill, much harder on the busy ground.
    label_map = cv2.medianBlur(label_map, 7)
    label_map = cv2.medianBlur(label_map, 5)
    ground = np.zeros_like(label_map, bool)
    ground[int(H * .76):, :] = True
    ground &= ~hood
    rough = cv2.medianBlur(cv2.medianBlur(label_map, 21), 15)
    label_map = np.where(ground, rough, label_map).astype(np.uint8)
    color = pal_rgb[label_map].astype(np.uint8)

    # 3. Ink: boundaries between flat regions give the even ligne-claire contour.
    edges = np.zeros(label_map.shape, np.uint8)
    edges[:, 1:] |= (label_map[:, 1:] != label_map[:, :-1]).astype(np.uint8)
    edges[1:, :] |= (label_map[1:, :] != label_map[:-1, :]).astype(np.uint8)
    # Interior detail (folds, rocks, grass) from the luminance, kept only where it is strong.
    gray = cv2.cvtColor(cv2.GaussianBlur(img, (0, 0), 1.6), cv2.COLOR_RGB2GRAY)
    detail = cv2.Canny(gray, 70, 150) > 0
    sky = np.isin(label_map, [names.index("sky"), names.index("sky_hi")])
    detail &= ~cv2.dilate(sky.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)  # no texture lines in the sky
    detail &= ~ground                                                                     # the ground gets hatching instead
    lines = (edges > 0) | detail
    lines = cv2.dilate(lines.astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    # Drop tiny isolated marks so the line reads as drawn, not traced noise. The ground keeps only big shapes.
    n, comp, stats, _ = cv2.connectedComponentsWithStats(lines, 8)
    area = stats[:, cv2.CC_STAT_AREA]
    top = stats[:, cv2.CC_STAT_TOP] + stats[:, cv2.CC_STAT_HEIGHT]
    keep = (area >= 40) & ((top < H * .76) | (area >= 260))
    keep[0] = False
    lines = keep[comp]

    # 4. Hatching on the shadow side, diagonal like Moebius rock and cloth.
    shadow_names = ["white_sh", "maroon_sh", "khaki_sh", "brown", "cap_sh", "earth"]
    shadow = np.isin(label_map, [names.index(n) for n in shadow_names])
    yy, xx = np.mgrid[0:label_map.shape[0], 0:label_map.shape[1]]
    hatch = ((xx + yy) % 11) < 2
    hatch &= cv2.erode(shadow.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)

    ink = np.zeros((*label_map.shape, 4), np.uint8)
    ink[..., :3] = INK
    ink[..., 3] = np.where(lines, 255, np.where(hatch, 150, 0)).astype(np.uint8)

    Image.fromarray(color).save(os.path.join(OUT, "color.webp"), quality=86, method=6)
    Image.fromarray(ink, "RGBA").save(os.path.join(OUT, "ink.webp"), quality=90, method=6)
    # A flattened copy for link previews and as the no-JS fallback.
    both = Image.fromarray(color).convert("RGBA")
    both.alpha_composite(Image.fromarray(ink, "RGBA"))
    both.convert("RGB").save(os.path.join(OUT, "lighthouse.jpg"), quality=86)
    used = sorted({names[i] for i in np.unique(label_map)})
    print("palette used:", ", ".join(used))
    print("size", color.shape[1], "x", color.shape[0])


if __name__ == "__main__":
    main()
