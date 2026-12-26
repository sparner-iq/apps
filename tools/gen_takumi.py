#!/usr/bin/env python3
"""gen_takumi.py - writes Takumi's layout and the picture its dial's characters come from (hud/pics/tk_face.json).

Move or resize things HERE and run it again; never edit the JSON. The dial's places and motion: shared/takumi.js; its
shapes: shared/takumi_shaders.js. Needs Pillow, and tools/bake_fonts.py run before it.

    python3 tools/gen_takumi.py
"""
import base64
import json
import os
import subprocess
import zlib

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, '..', 'apps', 'sparner_cluster_themes', 'hud')
W, H = 1920, 720
LEFT, RIGHT = (150, 360), (1562, 1772)      # the outer columns, clear of the dial at each of its places
LIGHTS, GEAR = (503, 692), (1388, 1456)     # BMW's warning lights and gear letter in its strip (see gen_eva.py)
ROW0, ROW = 262, 118                        # the left column's bars: the first one's y, the step
STAGE = (370, 150, 1180, 508)               # what the dial's layer covers: its places and the stage
# the map's window beside the dial and a little under it: the car's arrow in it (0..1), the turn card's middle. Left of the
# dial (Sport), then right of it (Comfort, Eco)
MAP = [dict(hole=(390, 184, 740, 410), holeAim=[0.42, 0.55], card=dict(x=545, top=204, w=230, bottom=560)),
       dict(hole=(790, 184, 740, 410), holeAim=[0.58, 0.55], card=dict(x=1375, top=204, w=230, bottom=560))]
face = json.loads(subprocess.check_output(['node', os.path.join(HERE, '..', 'shared', 'takumi.js')]))


def picture():
    """The dial's characters, one byte a pixel: big digits in 84 x 120 cells, the scale's in 56 x 64, words in 341 x 36."""
    im = Image.new('L', (1024, 328), 0)
    dr = ImageDraw.Draw(im)

    def f(size, weight, width):
        t = ImageFont.truetype(os.path.join(HERE, 'fonts-src', 'Saira.ttf'), size)
        t.set_variation_by_axes([weight, width])
        return t
    big, num, word = f(138, 600, 78), f(62, 600, 82), f(31, 600, 96)
    mid = lambda t, s='0': (t.getbbox(s, anchor='ls')[1] + t.getbbox(s, anchor='ls')[3]) / 2
    for i, ch in enumerate('0123456789-'):
        dr.text((i * 84 + 42, 60 - mid(big)), ch, font=big, fill=255, anchor='ms')
    for i, ch in enumerate(face['face']):
        dr.text((i * 56 + 28, 152 - mid(num)), ch, font=num, fill=255, anchor='ms')
    for i, s in enumerate(face['words']):
        t, w = word, 31
        while t.getlength(s) > 262:         # a long one still fits the dial's middle
            w -= 1
            t = f(w, 600, 82)
        dr.text((i % 3 * 341 + 170, 202 + i // 3 * 36 - mid(t, 'H')), s, font=t, fill=255, anchor='ms')
    json.dump({'w': im.width, 'h': im.height, 'z': base64.b64encode(zlib.compress(im.tobytes(), 9)).decode()},
              open(os.path.join(APP, 'pics', 'tk_face.json'), 'w'))


def layout():
    font = {n: json.load(open(os.path.join(APP, 'fonts', n + '.json'))) for n in ('tk_val', 'tk_mid', 'tk_lab', 'tk_msg')}
    ws = []

    def text(id_, x, y, w, t, f, color='fg', align='left', **kw):
        """x: the text's left end, right end or middle (align); y: its middle."""
        h = font[f]['cellHeight']
        x0 = {'left': x, 'right': x - w, 'center': x - w / 2}[align]
        ws.append(dict(dict(id=id_, type='text', z=5, x=round(x0), y=round(y - h / 2), w=w, h=h, text=t, font=f, color=color, align=align), **kw))

    logo = json.load(open(os.path.join(APP, 'pics', 'splash.json')))
    bw = 1000
    bh = round(bw * logo['h'] / 2 / logo['w'])
    ws.append(dict(id='splash', type='tksplash', **{'class': 'alert'}, z=20, x=0, y=0, w=W, h=H, pic='splash', toggle='splashDue',
                   box=[(W - bw) // 2, 408 - bh // 2, bw, bh]))
    ws.append(dict(id='base', type='tkbase', z=0, demoAt=[700, 632], x=0, y=0, w=W, h=H, cols=LEFT + RIGHT, rows=[ROW0, ROW, ROW0], lights=LIGHTS, gear=GEAR,
                   holeInset=0, holeWhen='mapUp', sides=MAP, **MAP[1]))
    x, y, w, h = STAGE
    ws.append(dict(id='stage', type='tkstage', z=1, x=x + 10, y=184, w=w - 20, h=412))
    ws.append(dict(id='tach', type='tktach', z=8, x=x, y=y, w=w, h=h, pic='tk_face'))

    def reading(id_, x0, x1, y, label, value, unit, uw=40, lw=76, vw=104, **kw):
        """A reading over its bar at y: the label on the left, the value and its unit on the right."""
        text(id_ + '_l', x0, y - 24, lw, label, 'tk_lab', 'dim', rate=1000, **kw)
        text(id_, x1 - uw - 4, y - 30, vw, value, 'tk_val', 'fg', 'right', warnFlash=False, **kw)
        text(id_ + '_u', x1, y - 24, uw, unit, 'tk_lab', 'dim', 'right', rate=1000, **kw)

    # the outer columns stay in every mode
    l0, l1 = LEFT
    r0, r1 = RIGHT
    reading('water', l0, l1, ROW0, 'WATER', '{{coolant}}', '{{u:temp}}', 26, conn=1)
    reading('oil', l0, l1, ROW0 + ROW, 'OIL', '{{oil}}', '{{u:temp}}', 26, conn=1)
    reading('volt', l0, l1, ROW0 + 2 * ROW, 'BATT', '{{evaVolt}}', 'V', 26, conn=1)
    reading('fuel', r0, r1, ROW0, 'FUEL', '{{fuelPct}}', '%', 26, conn=2)
    reading('range', r0, r1, ROW0 + ROW, 'RANGE', '{{range}}', '{{u:dist}}', 34, conn=2)
    reading('trip', r0, r1, ROW0 + 2 * ROW, 'TRIP', '{{evaTrip}}', '{{u:dist}}', 34, conn=2)
    # the message: warnings, the cold start, hazard lights
    text('msg', l0, 632, 334, '{{tkMsg}}', 'tk_msg', 'fg', colorBy='message', conn=1)

    # the stage in Sport: the G ball's figure, and four readings over their bars
    k = dict(showWhen='tk=sport', conn=1)
    text('g', 540, 540, 100, '{{tkG}}', 'tk_val', 'fg', 'center', **k)
    text('g_u', 598, 549, 24, 'G', 'tk_lab', 'dim', rate=1000, **k)
    for i, (id_, l, v, u, uw) in enumerate((('boost', 'BOOST', '{{boost}}', '{{u:boost}}', 40), ('pow', 'POWER', '{{power}}', '{{evaPow}}', 40),
                                            ('tq', 'TORQUE', '{{torque}}', 'NM', 40), ('run', '{{runLabel}}', '{{run}}', 'S', 40))):
        reading('s_' + id_, 720, 1000, 264 + i * 96, l, v, u, uw, 118, 118, **k)
    # and in Eco: what your foot does now, the score, the way coasted, the fuel use
    k = dict(showWhen='tk=eco', conn=2)
    text('e_word', 1250, 262, 262, '{{tkEco}}', 'tk_msg', 'good', colorBy='eco', **k)
    reading('e_score', 1250, 1512, 360, 'ECO SCORE', '{{tkScore}}', '/100', 54, 108, **k)
    reading('e_coast', 1250, 1512, 446, 'COASTED', '{{tkCoast}}', '{{u:dist}}', 54, 108, **k)
    reading('e_use', 1250, 1512, 522, 'AVG USE', '{{tkUse}}', '{{tkUseU}}', 54, 108, **k)

    # over BMW's strip, clear of its warning lights and gear letter
    def strip(id_, x, w, t, f, color='fg', align='left', **kw):
        text(id_, x, 690, w, t, f, color, align, stripRow='l' if x < GEAR[0] else 'r', **kw)
    strip('clk', l0, 90, '{{time}}', 'tk_mid', rate=1000)
    strip('amb', l0 + 186, 60, '{{ambientN}}', 'tk_mid', 'fg', 'right', rate=1000)
    strip('amb_u', l0 + 192, 30, '{{u:temp}}', 'tk_lab', 'dim', rate=1000)
    strip('ty_l', 730, 64, 'TYRES', 'tk_lab', 'dim', rate=60000)
    for i, n in enumerate(('FL', 'FR', 'RL', 'RR')):
        strip('ty%d_l' % i, 812 + i * 104, 28, n, 'tk_lab', 'dim', rate=60000)
        strip('ty%d' % i, 843 + i * 104, 56, '{{tyreP:%s}}' % n, 'tk_mid', rate=1000)
    strip('avg_l', r0 - 14, 86, 'AVG', 'tk_lab', 'dim', rate=60000)
    strip('avg', r1 - 58, 60, '{{avgSpeed}}', 'tk_mid', 'fg', 'right', rate=1000)
    strip('avg_u', r1, 52, '{{u:speed}}', 'tk_lab', 'dim', 'right', rate=1000)
    return {'schemaVersion': 2, 'name': 'Takumi', 'theme': 'takumi', 'bcPages': 2, 'mapLive': True, '_about': 'made by tools/gen_takumi.py: edit that', 'widgets': ws}


picture()
json.dump(layout(), open(os.path.join(APP, 'layouts', 'takumi.json'), 'w', encoding='utf-8', newline='\n'), indent=1, ensure_ascii=False)
print('wrote takumi')
