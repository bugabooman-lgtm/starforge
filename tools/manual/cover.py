"""Puts the version on the manual's cover: python3 cover.py <cover-base.png> <version> <out.png>.
cover-base.png is the cover art (rendered from the game's title screen) with the version line
blank; the line is drawn here in Inter, the title screen's font, centred where it was."""
import sys
from PIL import Image, ImageDraw, ImageFont
import numpy as np

FONT = "/usr/share/fonts/opentype/inter/Inter-Regular.otf"
SIZE, TRACK, Y, CX = 37, 4.6, 1095, 1223   # px at 288 dpi; TRACK = extra space between letters
COLOR = (123, 136, 168)


def draw(base, version):
    im = Image.open(base).convert("RGB")
    a = np.array(im).astype(float)
    f = ImageFont.truetype(FONT, SIZE)
    text = f"Version {version} · Beta"
    widths = [f.getlength(c) for c in text]
    total = sum(widths) + TRACK * (len(text) - 1)
    layer = Image.new("L", im.size, 0)
    d = ImageDraw.Draw(layer)
    x = CX - total / 2
    top = f.getbbox("V")[1]
    for c, w in zip(text, widths):
        d.text((x, Y - top), c, font=f, fill=255)
        x += w + TRACK
    al = (np.array(layer) / 255.0)[..., None]
    a = a * (1 - al) + np.array(COLOR) * al
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def blank(src, out):
    """Makes cover-base.png from a finished cover: the version line painted out."""
    a = np.array(Image.open(src).convert("RGB")).astype(float)
    y0, y1 = 1084, 1136
    for y in range(y0 + 1, y1):
        t = (y - y0) / (y1 - y0)
        a[y, 990:1460] = a[y0, 990:1460] * (1 - t) + a[y1, 990:1460] * t
    Image.fromarray(a.astype(np.uint8)).save(out)


if __name__ == "__main__":
    if sys.argv[1] == "--blank":
        blank(sys.argv[2], sys.argv[3])
    else:
        draw(sys.argv[1], sys.argv[2]).save(sys.argv[3])
