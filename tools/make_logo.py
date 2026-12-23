#!/usr/bin/env python3
"""make_logo.py - the app's tile: the S of the Sparner logo in a cluster dial, in the logo's white, red and black.

    python3 tools/make_logo.py

It stands for the whole app, so it takes nothing from any one set of themes. Needs Pillow.
"""
import math
import os

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
N, S = 140, 8                       # the tile's size on the car, drawn S times larger
RED, WHITE, BLACK = (247, 55, 24), (255, 255, 255), (10, 10, 12)
START, SWEEP, TICKS, REDLINE = 140, 260, 27, 20    # the dial: degrees clockwise from the right, its marks, the first red one
LETTER, MIDDLE, GAP = 82, 9, 2.5     # the S with its stroke: its height, how far its body's middle sits under the dial's, the black round it

c = N * S / 2
im = Image.new('RGBA', (N * S, N * S), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
d.ellipse([c - 68 * S, c - 68 * S, c + 68 * S, c + 68 * S], fill=BLACK + (255,))


def at(deg, r):
    return (c + r * S * math.cos(math.radians(deg)), c + r * S * math.sin(math.radians(deg)))


for i in range(TICKS):
    a, w = START + SWEEP * i / (TICKS - 1), 3.3
    d.polygon([at(a - w, 65), at(a + w, 65), at(a + w, 53), at(a - w, 53)], fill=(RED if i >= REDLINE else WHITE) + (255,))

# the S: the logo's first letter, its long stroke the needle, cut along the gap to the P (in pixels of a 1500 wide logo)
logo = Image.open(os.path.join(ROOT, 'tools/logo/sparner_logo_white.png')).convert('RGBA')
logo = logo.crop(logo.getchannel('A').getbbox())
k = logo.width / 1500
_, _, b, alpha = logo.split()
white = ImageChops.multiply(alpha, b.point(lambda v: 255 if v > 128 else 0))
cut = Image.new('L', logo.size, 0)
ImageDraw.Draw(cut).polygon([(x * k, y * k) for x, y in ((0, 0), (500, 0), (345, 150), (345, 200), (243, 390), (0, 390))], fill=255)
letter = ImageChops.multiply(white, cut)
letter = letter.crop(letter.getbbox())
h = LETTER * S
letter = letter.resize((round(letter.width * h / letter.height), h), Image.LANCZOS)
# the S itself stands in the middle, 0..330 across and 207..387 down in the logo; its stroke is the needle and runs over the marks
u = h / 387
x, y = round(c - 165 * u), round(c + MIDDLE * S - 297 * u)
layer = Image.new('L', im.size, 0)
layer.paste(letter, (x, y))
dial = Image.new('L', im.size, 0)
ImageDraw.Draw(dial).ellipse([c - 65 * S, c - 65 * S, c + 65 * S, c + 65 * S], fill=255)
layer = ImageChops.multiply(layer, dial)
im.paste(BLACK + (255,), (0, 0), layer.filter(ImageFilter.MaxFilter(2 * round(GAP * S) + 1)))
im.paste(WHITE + (255,), (0, 0), layer)
# the logo's red bar closes the dial at the bottom, in line with its two ends
top, half = 47, 27
d.polygon([(c - half * S, c + top * S), (c + half * S, c + top * S), (c + (half - 5) * S, c + (top + 7) * S), (c - (half - 5) * S, c + (top + 7) * S)], fill=RED + (255,))
im.resize((N, N), Image.LANCZOS).save(os.path.join(ROOT, 'apps/sparner_cluster_themes/icon.png'))
