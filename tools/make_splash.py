#!/usr/bin/env python3
"""make_splash.py - the start screen's logo (shared/eva.js "evsplash") from a picture of it on a transparent ground.

    python3 tools/make_splash.py "tools/logo/sparner_logo_white.png"

Writes apps/sparner_cluster_themes/hud/pics/splash.json: one byte a pixel, the white parts over the red ones.
"""
import base64, json, os, sys, zlib
from PIL import Image, ImageChops
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W = 1040
im = Image.open(sys.argv[1]).convert('RGBA')
im = im.crop(im.getchannel('A').getbbox())
r, g, b, a = im.split()
white = ImageChops.multiply(a, b.point(lambda v: 255 if v > 128 else 0))      # the red (247, 55, 24) has no blue to speak of
red = ImageChops.multiply(a, b.point(lambda v: 0 if v > 128 else 255))
h = round(W * im.height / im.width)
out = Image.new('L', (W, 2 * h))
for i, m in enumerate((white, red)):
    out.paste(m.resize((W, h), Image.LANCZOS), (0, i * h))
d = os.path.join(ROOT, 'apps/sparner_cluster_themes/hud/pics')
os.makedirs(d, exist_ok=True)
json.dump({'w': W, 'h': 2 * h, 'z': base64.b64encode(zlib.compress(out.tobytes(), 9)).decode()}, open(os.path.join(d, 'splash.json'), 'w'))
print('splash %dx%d' % out.size)
