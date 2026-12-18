"""Every crop of the lighthouse photo, from the full-resolution original assets/me.jpg (935x924, the largest version in
the repo or its history). Lanczos downscaling only, never upscaling; a light sharpen at the small sizes.

    py -3.12 web/tools/make_photos.py

hero-560.jpg and hero-924.jpg   the square hero photo, 1x and the full-resolution 2x for the srcset
pfp-square.jpg                  512px square, the top bar avatar
pfp-180.png, pfp-32.png, pfp-16.png   tab and home-screen icons, corners rounded at 22% and baked in
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

A = Path(__file__).resolve().parents[2] / "assets"
src = Image.open(A / "me.jpg").convert("RGB")
s = min(src.size)
x = (src.width - s) // 2
square = src.crop((x, 0, x + s, s))
tight = square.crop((int(.06 * s), int(.10 * s), int(.96 * s), s))  # a little closer on Josh and the lighthouse


def down(img, n, sharpen=0):
    assert n <= img.width, "never upscale"
    out = img.resize((n, n), Image.LANCZOS)
    return out.filter(ImageFilter.UnsharpMask(radius=0.6, percent=sharpen, threshold=1)) if sharpen else out


def rounded(img, n, sharpen):
    ss = 4
    big = down(img, min(n * ss, img.width)).resize((n * ss, n * ss), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", big.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, big.width - 1, big.height - 1), radius=int(.22 * big.width), fill=255)
    big.putalpha(mask)
    out = big.resize((n, n), Image.LANCZOS)
    rgb = out.convert("RGB").filter(ImageFilter.UnsharpMask(radius=0.6, percent=sharpen, threshold=1))
    rgb.putalpha(out.getchannel("A"))
    return rgb


square.save(A / "hero-924.jpg", quality=92, subsampling=0)
down(square, 560).save(A / "hero-560.jpg", quality=90, subsampling=0)
down(square, 512, 40).save(A / "pfp-square.jpg", quality=90, subsampling=0)
rounded(square, 180, 40).save(A / "pfp-180.png", optimize=True)
rounded(tight, 32, 60).save(A / "pfp-32.png", optimize=True)
rounded(tight, 16, 60).save(A / "pfp-16.png", optimize=True)
print(f"source assets/me.jpg {src.width}x{src.height}, square {s}x{s}")
