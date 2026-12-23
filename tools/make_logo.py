#!/usr/bin/env python3
"""make_logo.py - the app's tile: the octagon rev band round an S, purple to green. Our own drawing, no BMW or NERV marks."""
import math, os
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
S, N = 4, 140
im = Image.new('RGBA', (N * S, N * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = N * S / 2
octa = lambda ap: [(c + ap / math.cos(math.pi / 8) * math.cos(math.radians(22.5 + 45 * i)), c + ap / math.cos(math.pi / 8) * math.sin(math.radians(22.5 + 45 * i))) for i in range(8)]
d.polygon(octa(66 * S), fill=(12, 8, 22, 255))
for i in range(28):                                         # the band, seven sides, the last ones unlit
    a0 = 112.5 + 315 * i / 28; a1 = a0 + 315 / 28 - 2.6; t = i / 27
    col = tuple(round(a + (b - a) * t) for a, b in zip((140, 84, 250), (142, 250, 84))) if i < 22 else (52, 34, 84)
    r = lambda a, ap: ap / math.cos(math.radians((a + 22.5) % 45 - 22.5))
    pt = lambda a, ap: (c + r(a, ap) * math.cos(math.radians(a)), c + r(a, ap) * math.sin(math.radians(a)))
    d.polygon([pt(a0, 62 * S), pt((a0 + a1) / 2, 62 * S), pt(a1, 62 * S), pt(a1, 49 * S), pt(a0, 49 * S)], fill=col + (255,))
f = ImageFont.truetype(os.path.join(ROOT, 'tools/fonts-src/BarlowCondensed-Bold.ttf'), 84 * S)
d.text((c, c), 'S', font=f, fill=(206, 255, 150, 255), anchor='mm')
im.resize((N, N), Image.LANCZOS).save(os.path.join(ROOT, 'apps/sparner_cluster_themes/icon.png'))
