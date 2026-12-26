#!/usr/bin/env python3
"""Bake the HUD's bitmap font atlases from the TTFs in tools/fonts-src/ (Barlow, DSEG7, Noto Serif JP).

    UV_CACHE_DIR=... uv run --no-project --with pillow python tools/bake_fonts.py [app_id ...]

Runs on the Mac only (needs Pillow). The car never rasterizes fonts: it blits
these pre-drawn glyphs (shared/hud_text.js). Each app has its own set (FONTS below); output per
font, in apps/<app_id>/hud/fonts/<name>.json: the metrics plus the atlas as
one alpha byte per pixel (coverage), base64 in "alpha". JSON because the kit's
build packs the app's data folders into hud.pack, which holds JSON only, and
because then the car needs no PNG decoder. Barlow is SIL OFL 1.1; the licence
ships in each app's NOTICE.

Metrics: every glyph cell is the same height, from the highest ink to the lowest
ink across the font's glyph set, so a widget's y is the top of its tallest
character. `ox` shifts a cell from the pen position (ink overhang), `advance`
moves the pen. Digits get one shared advance (tabular), so a changing number
doesn't shift sideways.
"""
import base64, json, os
from PIL import Image, ImageChops, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'fonts-src')
APPS = os.path.join(HERE, '..', 'apps')

UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
DIGITS = '0123456789'
LOWER = 'abcdefghijklmnopqrstuvwxyz'
# Sparner Cluster Themes. The status word's characters are baked under ASCII letters (shared/eva_words.js), the engine's atlas
# holds nothing else. NotoSerifJP-Eva.ttf is Noto Serif JP at its heaviest, cut to the characters used here:
# run with --subset NotoSerifJP[wght].ttf (Google Fonts, SIL OFL) after adding a character.
import subprocess
JP_LABELS = '速度内部電源活動限界油温水増圧現在時刻外気シンクロ率吸出力ルト空平均走行旋回加計減 '
WORD_MAP = json.loads(subprocess.check_output(['node', os.path.join(HERE, '..', 'shared', 'eva_words.js')]))['map']
JP = 'NotoSerifJP-Eva.ttf'
EVA_FONTS = [
    ('ev_word', JP, 112, ''.join(sorted(WORD_MAP)), 0, None, WORD_MAP),
    ('ev_gear', JP, 270, DIGITS + 'PRN-'),
    ('ev_jp', JP, 27, JP_LABELS),
    ('ev_speed', 'BarlowCondensed-Bold.ttf', 190, DIGITS + '-'),
    ('ev_range', 'DSEG7Classic-Bold.ttf', 62, DIGITS + '-'),
    ('ev_val', 'BarlowCondensed-Bold.ttf', 50, DIGITS + '.-+:PRN'),
    ('ev_num', 'BarlowCondensed-Bold.ttf', 32, DIGITS),
    ('ev_lab', 'BarlowCondensed-SemiBold.ttf', 25, UPPER + DIGITS + ' :%/.,-\u00b0'),
]
# Takumi's texts. Its dial's characters are one picture: tools/gen_takumi.py
SAIRA = 'Saira.ttf'
TAKUMI_FONTS = [
    ('tk_val', SAIRA, 50, DIGITS + '.-+:', 0, [600, 80]),
    ('tk_mid', SAIRA, 31, DIGITS + '.-+:', 0, [600, 80]),
    ('tk_lab', SAIRA, 22, UPPER + DIGITS + ' :%/.,-\u00b0', 0, [500, 84]),
    ('tk_msg', SAIRA, 27, UPPER + DIGITS + ' :%/.,-\u00b0', 0, [600, 85]),
]
FONTS = {'sparner_cluster_themes': EVA_FONTS + TAKUMI_FONTS}
PAD = 2
ATLAS_W = 1024


def bake(out, name, file, size, chars, stroke=0, weight=None, subs=None, tuck='', slant=0.0, outline=0, prop=False):
    """stroke: px of extra weight round every glyph (Michroma has one weight). weight: a named instance of a
    variable font (Orbitron: Regular .. Black), for the M theme's squared BMW-style gear, speed and numbers; or a list
    of axis values in the font's own order (Saira Italic: [weight, width], Hexa).
    subs: {char: glyph drawn for it} (Orbitron's zero is slashed; the M8's is plain, so its O stands in).
    tuck: characters added to a font after layouts were built on its cell height (° on value / y_val, Nov 7 2026):
    they don't count towards the cell, and one that rises above it is drawn lower so its top meets the cell's.
    slant: an italic made by shearing (x shift per px above the baseline, 0.2 = about 11 degrees; the fonts have no italics).
    outline: px; the glyph drawn hollow, only a ring that wide round its outline (Apex's gear).
    prop: the digits keep their own widths (a narrow 1), not one shared advance (Notte's speed)."""
    font = ImageFont.truetype(os.path.join(SRC, file), size)
    if isinstance(weight, (list, tuple)): font.set_variation_by_axes(list(weight))   # axis values, in the font's order
    elif weight: font.set_variation_by_name(weight)
    subs = subs or {}
    glyph = lambda c: subs.get(c, c)
    ink = [c for c in chars if c != ' ']
    stroke = stroke + outline
    boxes = {c: font.getbbox(glyph(c), anchor='ls', stroke_width=stroke) for c in ink}
    top = min(b[1] for c, b in boxes.items() if c not in tuck)
    bottom = max(b[3] for c, b in boxes.items() if c not in tuck)
    drop = {c: max(0, top - boxes[c][1]) for c in tuck if c in boxes}
    height = bottom - top + 2 * PAD
    tab = (max(font.getlength(glyph(d)) for d in DIGITS if d in chars) + 2 * stroke) if any(d in chars for d in DIGITS) else 0

    cells = []
    for c in chars:
        adv = font.getlength(glyph(c)) + (2 * stroke if c != ' ' else 0)
        if c == ' ':
            cells.append((c, None, 0, round(adv if adv else size * 0.25)))
            continue
        l, _, r, _ = boxes[c]
        lean = int(round(slant * (PAD - top))) if slant else 0      # the sheared top's extra width
        w = r - l + 2 * PAD + lean
        img = Image.new('L', (w, height), 0)
        at = (PAD - l, PAD - top + drop.get(c, 0))
        ImageDraw.Draw(img).text(at, glyph(c), font=font, fill=255, anchor='ls', stroke_width=stroke, stroke_fill=255)
        if outline:
            inner = Image.new('L', (w, height), 0)
            ImageDraw.Draw(inner).text(at, glyph(c), font=font, fill=255, anchor='ls', stroke_width=stroke - outline, stroke_fill=255)
            img = ImageChops.subtract(img, inner)
        if slant:
            base = PAD - top
            img = img.transform(img.size, Image.AFFINE, (1, slant, -slant * base, 0, 1, 0), resample=Image.BICUBIC)
        fixed = c in DIGITS and not prop
        shift = (tab - adv) / 2 if fixed else 0
        cells.append((c, img, round(l - PAD + shift), round(tab if fixed else adv)))

    # simple row packing
    x = y = 0
    placed = {}
    for c, img, ox, adv in cells:
        if img is None:
            continue
        if x + img.width > ATLAS_W:
            x, y = 0, y + height
        placed[c] = (x, y)
        x += img.width
    atlas_h = y + height
    atlas = Image.new('L', (ATLAS_W, atlas_h), 0)
    glyphs = {}
    for c, img, ox, adv in cells:
        if img is None:
            glyphs[c] = {'x': 0, 'y': 0, 'w': 0, 'h': 0, 'ox': 0, 'advance': adv}
            continue
        gx, gy = placed[c]
        atlas.paste(img, (gx, gy))
        glyphs[c] = {'x': gx, 'y': gy, 'w': img.width, 'h': img.height, 'ox': ox, 'advance': adv}
    meta = {'source': file, 'size': size, 'cellHeight': height, 'baseline': PAD - top, 'glyphs': glyphs,
            'width': ATLAS_W, 'height': atlas_h, 'alpha': base64.b64encode(atlas.tobytes()).decode('ascii')}
    with open(os.path.join(out, name + '.json'), 'w') as f:
        json.dump(meta, f, separators=(',', ':'), ensure_ascii=False)
    print('%-6s %3dpx  cell height %3d  atlas %dx%d  %d glyphs' % (name, size, height, ATLAS_W, atlas_h, len(glyphs)))


if __name__ == '__main__':
    import sys
    if '--subset' in sys.argv:
        from fontTools import subset
        from fontTools.ttLib import TTFont
        from fontTools.varLib.instancer import instantiateVariableFont
        f = instantiateVariableFont(TTFont(sys.argv[sys.argv.index('--subset') + 1]), {'wght': 900})
        o = subset.Options(); o.layout_features = []
        s = subset.Subsetter(o); s.populate(text=''.join(WORD_MAP.values()) + JP_LABELS + DIGITS + 'PRN-'); s.subset(f)
        f.save(os.path.join(SRC, JP)); sys.argv = sys.argv[:1]
    for app in sys.argv[1:] or sorted(FONTS):
        out = os.path.join(APPS, app, 'hud', 'fonts')
        os.makedirs(out, exist_ok=True)
        print(app)
        for spec in FONTS[app]:
            bake(out, *spec)
