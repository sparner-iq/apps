#!/usr/bin/env python3
"""gen_eva.py - writes the Evangelion-inspired layouts (magi, unit01, unit00, unit02): one geometry, four colour sets.

Move or resize things HERE and run it again; never edit the JSON. Colours and status words: shared/eva_words.js.

    python3 tools/gen_eva.py
"""
import json
import math
import os

APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'apps', 'sparner_cluster_themes', 'hud')
NAMES = {'magi': 'MAGI', 'unit01': 'Unit-01', 'unit00': 'Unit-00', 'unit02': 'Unit-02'}

W, H = 1920, 660                    # BMW's own strip is under 660
CX, CY, R = 960, 336, 262           # the rev counter: centre, the octagon's apothem
LEFT = (150, 150, 620, 590)         # the panels: x0, y0, x1, y1 (the hood hides the top corners)
RIGHT = (1300, 150, 1770, 590)
PAD = 34
ROW0, ROW = 378, 74                 # the right panel's readings: the first one's middle, the step
WORD = (398, 104)                   # the status word's size

font = {f[:-5]: json.load(open(os.path.join(APP, 'fonts', f))) for f in os.listdir(os.path.join(APP, 'fonts'))}


def build(name):
    ws = []

    def text(id_, x, y, w, t, f, color='fg', align='left', **kw):
        """x: the text's left end, right end or middle (align); y: its middle."""
        h = font[f]['cellHeight']
        x0 = {'left': x, 'right': x - w, 'center': x - w / 2}[align]
        d = dict(id=id_, type='text', z=5, x=round(x0), y=round(y - h / 2), w=w, h=h, text=t, font=f, color=color, align=align)
        d.update(kw)
        ws.append(d)

    lx0, lx1, rx0, rx1 = LEFT[0] + PAD, LEFT[2] - PAD, RIGHT[0] + PAD, RIGHT[2] - PAD
    ws.append(dict(id='base', type='evbase', z=0, demoAt=[960, 632], x=0, y=0, w=W, h=H, left=LEFT, right=RIGHT,
                   fuel=[lx0, lx1, 438], rows=[rx0, rx1, ROW0 + 28, ROW],
                   bars=[dict(signal='oil', min=40, max=150), dict(signal='coolant', min=40, max=130),
                         dict(signal='boost', min=0, max=2)]))
    B = R + 16
    ws.append(dict(id='tach', type='evtach', z=1, x=CX - B, y=CY - B, w=2 * B, h=2 * B, tach=[CX, CY, R]))
    ws.append(dict(id='word', type='evword', z=2, x=round((rx0 + rx1 - WORD[0]) / 2), y=190, w=WORD[0], h=WORD[1], font='ev_word'))

    # the rev counter's numbers, for each scale end the "revMax" setting offers
    for top in (6, 7, 8, 9):
        for k in range(top + 1):
            s = k / top * 7                                   # sides of the octagon from the bottom left corner
            side = min(int(s), 6)
            a = math.radians(-157.5 + 45 * side + 22.5)       # that side's outward direction, clockwise from the top
            d, off = R + 34, (s - side - 0.5) * 2 * 0.41421 * (R + 34)
            text('n%d_%d' % (top, k), CX + d * math.sin(a) + off * math.cos(a), CY - d * math.cos(a) + off * math.sin(a), 30,
                 str(k), 'ev_num', 'dim', 'center', toggle='revMax=%d' % top, rate=60000)
    # inside it: the gear, the engine's load as the synchro rate, the drive mode in the ring's gap
    text('gear', CX, CY - 28, 250, '{{gearnum}}', 'ev_gear', 'gear', 'center', rate=45, own=True, hotWhen='now')
    text('sync_l', CX - 6, CY + 138, 190, 'シンクロ率', 'ev_jp', 'dim', 'right', rate=60000)
    text('sync_v', CX + 78, CY + 138, 76, '{{torquePct}}', 'ev_val', 'fg', 'right')
    text('sync_u', CX + 84, CY + 142, 24, '%', 'ev_lab', 'dim', rate=60000)
    text('mode', CX, CY + R - 16, 210, '{{mode}}', 'ev_lab', 'accent', 'center')

    # the left panel: the speed; the fuel as the internal power, the range as the activity limit
    text('spd_l', lx0, 186, 70, '速度', 'ev_jp', 'dim', rate=60000)
    text('spd_e', lx0 + 66, 187, 90, 'SPEED', 'ev_lab', 'dim', rate=60000)
    text('speed', lx1 - 78, 292, 310, '{{speed}}', 'ev_speed', 'fg', 'right', rate=45, own=True)
    text('spd_u', lx1, 349, 70, '{{u:speed}}', 'ev_lab', 'dim', 'right')
    text('pwr_l', lx0, 404, 130, '内部電源', 'ev_jp', 'dim', rate=60000)
    text('pwr_e', lx0 + 124, 405, 80, 'FUEL', 'ev_lab', 'dim', rate=60000)
    text('pwr_v', lx1, 405, 80, '{{fuelPct}}%', 'ev_lab', 'fg', 'right')
    text('rng_l', lx0, 494, 130, '活動限界', 'ev_jp', 'dim', rate=60000)
    text('rng_e', lx0, 528, 100, 'RANGE', 'ev_lab', 'dim', rate=60000)
    text('range_g', lx1 - 46, 512, 230, '888', 'ev_range', 'ghost', 'right', rate=60000)       # the unlit segments
    text('range', lx1 - 46, 512, 230, '{{range}}', 'ev_range', 'fg', 'right')
    text('rng_u', lx1, 532, 40, '{{u:dist}}', 'ev_lab', 'dim', 'right')

    # the right panel: the word's English line, three readings
    text('word_e', (rx0 + rx1) / 2, 318, 402, '{{evaWord}}', 'ev_lab', 'dim', 'center')
    for i, (k, jp, en, wjp, unit) in enumerate((('oil', '油温', 'OIL', 66, '{{u:temp}}'), ('coolant', '水温', 'WATER', 66, '{{u:temp}}'),
                                                ('boost', '増圧', 'BOOST', 66, '{{u:boost}}'))):
        y = ROW0 + i * ROW
        text(k + '_l', rx0, y, 70, jp, 'ev_jp', 'dim', rate=60000)
        text(k + '_e', rx0 + wjp, y + 1, 90, en, 'ev_lab', 'dim', rate=60000)
        text(k + '_v', rx1 - 50, y - 1, 130, '{{%s}}' % k, 'ev_val', 'fg', 'right', warnFlash=False)
        text(k + '_u', rx1, y + 3, 44, unit, 'ev_lab', 'dim', 'right')

    # under the panels: the clock and the outside temperature
    text('clk_l', lx0, 626, 130, '現在時刻', 'ev_jp', 'dim', rate=60000)
    text('clock', lx0 + 126, 625, 130, '{{time}}', 'ev_val', 'fg', rate=1000)
    text('amb_l', rx0, 626, 100, '外気温', 'ev_jp', 'dim', rate=60000)
    text('amb', rx0 + 160, 625, 70, '{{ambientN}}', 'ev_val', 'fg', 'right', rate=1000)
    text('amb_u', rx0 + 166, 628, 44, '{{u:temp}}', 'ev_lab', 'dim')

    # BMW's strip is covered but for its gear and programme block (covering that makes BMW draw black boxes)
    ws.append(dict(id='strip_l', type='fill', z=0, x=0, y=660, w=1214, h=60, color='bg', stripRow='l'))
    ws.append(dict(id='strip_r', type='fill', z=0, x=1525, y=660, w=395, h=60, color='bg', stripRow='r'))
    # cluster-render takes 8 layers a connection: the middle on the first, each panel's words on its own
    for w in ws:
        if w['type'] == 'text' and w['x'] < 680:
            w['conn'] = 1
        elif w['x'] > 1260 and w['type'] in ('text', 'evword'):
            w['conn'] = 2
    return {'schemaVersion': 2, 'name': NAMES[name], 'theme': name, '_about': 'made by tools/gen_eva.py: edit that', 'widgets': ws}


for n in NAMES:
    p = os.path.join(APP, 'layouts', n + '.json')
    json.dump(build(n), open(p, 'w', encoding='utf-8', newline='\n'), indent=1, ensure_ascii=False)
print('wrote', ', '.join(NAMES))
