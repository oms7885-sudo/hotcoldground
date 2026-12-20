"""HCG Stripe: a wide display face sliced into horizontal scanlines.

    python tools/stripefont.py          -> assets/HCGStripe-Regular.woff2 (+ .ttf)
    python tools/stripefont.py --logo   -> also redraws the logo words in index.html (wide lowercase)
    python tools/stripefont.py --logo --caps   -> logo in condensed capitals instead

Reuses the HCG Silk skeletons (tools/silkfont.py), widens them, strokes them
heavy and keeps only horizontal bands, so every letter reads as a stack of lines.
"""
import os
import sys

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.affinity import scale
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import silkfont as sf  # noqa: E402

XS = 1.45            # horizontal stretch of the skeleton
SW = 150             # stroke weight before slicing
PERIOD, BAR = 114, 44  # scanline pitch and line thickness: 8 lines from -75 up
LSB = 60
ADV = round(sf.W * XS + SW + 2 * LSB - 40)


def outline(strokes, xs=XS, sw=SW, cap='flat'):
    shapes = []
    for s in strokes:
        pts = [(x * xs + LSB + sw / 2, y) for x, y in s]
        g = LineString(pts) if len(pts) > 1 and LineString(pts).length > 1 else Point(pts[0])
        shapes.append(g.buffer(sw / 2, quad_segs=8, cap_style=cap if len(pts) > 1 else 'round',
                               join_style='mitre', mitre_limit=3))
    solid = unary_union(shapes)
    y0 = -SW / 2       # first band starts at the bottom edge of the stroked letter
    bands = unary_union([box(-400, y0 + k * PERIOD, ADV + 400, y0 + k * PERIOD + BAR) for k in range(-3, 12)])
    sliced = solid.intersection(bands).simplify(0.5)
    return list(sliced.geoms) if hasattr(sliced, 'geoms') else ([sliced] if not sliced.is_empty else [])


# ---------------------------------------------------------------- lowercase
# x-height 472 and descender -228 put the letter edges exactly on scanline edges
XH, DS = 472, -228
arc = sf.arc


def _bowl(cx=200):
    return arc(cx, XH / 2, 200, XH / 2, 0, 360)


L = {}
L['a'] = [_bowl(), [(400, XH), (400, 0)]]
L['b'] = [[(0, 700), (0, 0)], _bowl()]
L['c'] = [arc(200, XH / 2, 200, XH / 2, 35, 325)]
L['d'] = [_bowl(), [(400, 700), (400, 0)]]
L['e'] = [[(0, XH / 2), (400, XH / 2)] + arc(200, XH / 2, 200, XH / 2, 0, 320)]
L['f'] = [[(130, 0), (130, 560)] + arc(270, 560, 140, 140, 180, 60), [(0, XH), (300, XH)]]
L['g'] = [_bowl(), [(400, XH), (400, -60)] + arc(200, -60, 200, 168, 0, -160)]
L['h'] = [[(0, 700), (0, 0)], [(0, 272)] + arc(200, 272, 200, 200, 180, 0) + [(400, 0)]]
L['i'] = [[(200, XH), (200, 0)], [(200, 650), (200, 650.5)]]
L['j'] = [[(260, XH), (260, -80)] + arc(110, -80, 150, 148, 0, -150), [(260, 650), (260, 650.5)]]
L['k'] = [[(0, 700), (0, 0)], [(360, XH), (0, 170)], [(130, 280), (390, 0)]]
L['l'] = [[(200, 700), (200, 0)]]
L['m'] = [[(0, XH), (0, 0)], [(0, 332)] + arc(100, 332, 100, 140, 180, 0) + [(200, 0)],
          [(200, 332)] + arc(300, 332, 100, 140, 180, 0) + [(400, 0)]]
L['n'] = [[(0, XH), (0, 0)], [(0, 272)] + arc(200, 272, 200, 200, 180, 0) + [(400, 0)]]
L['o'] = [_bowl()]
L['p'] = [[(0, XH), (0, DS)], _bowl()]
L['q'] = [_bowl(), [(400, XH), (400, DS)]]
L['r'] = [[(0, XH), (0, 0)], [(0, 272)] + arc(230, 272, 230, 200, 180, 65)]
L['s'] = [arc(200, 355, 185, 117, 15, 270) + arc(200, 117, 200, 117, 90, -150)]
L['t'] = [[(150, 640), (150, 130)] + arc(290, 130, 140, 130, 180, 300), [(0, XH), (330, XH)]]
L['u'] = [[(0, XH), (0, 200)] + arc(200, 200, 200, 200, 180, 360), [(400, XH), (400, 0)]]
L['v'] = [[(0, XH), (200, 0), (400, XH)]]
L['w'] = [[(0, XH), (100, 0), (200, 340), (300, 0), (400, XH)]]
L['x'] = [[(0, 0), (400, XH)], [(0, XH), (400, 0)]]
L['y'] = [[(0, XH), (200, 40)], [(400, XH), (120, DS)]]
L['z'] = [[(0, XH), (400, XH), (0, 0), (400, 0)]]


# ---------------------------------------------------------------- condensed capitals
# Narrow, heavy grotesk capitals: straight-sided bowls (stadium ends), flat cuts.
CSW = 150            # cap stroke weight
CW = 320             # standard cap width (stroke centres)
r = CW / 2
_top = lambda a0, a1, cx=r: arc(cx, 700 - r, r, r, a0, a1)
_bot = lambda a0, a1, cx=r: arc(cx, r, r, r, a0, a1)
CAPS = {}
CAPS['A'] = [[(0, -1), (0, 700 - r)] + _top(180, 0) + [(CW, -1)], [(0, 330), (CW, 330)]]
CAPS['B'] = [[(0, -1), (0, 701)], [(0, 700), (140, 700)] + arc(140, 545, 150, 155, 90, -90) + [(0, 390)],
             [(0, 390), (150, 390)] + arc(150, 195, 150, 195, 90, -90) + [(0, 0)]]
CAPS['C'] = [_top(25, 180) + _bot(180, 335)]
CAPS['D'] = [[(0, -1), (0, 701)], [(0, 700), (r, 700)] + _top(90, 0) + _bot(0, -90) + [(0, 0)]]
CAPS['E'] = [[(0, -1), (0, 701)], [(0, 700), (CW - 10, 700)], [(0, 370), (CW - 40, 370)], [(0, 0), (CW - 10, 0)]]
CAPS['F'] = [[(0, -1), (0, 701)], [(0, 700), (CW - 10, 700)], [(0, 360), (CW - 40, 360)]]
CAPS['G'] = [_top(25, 180) + _bot(180, 360) + [(CW, 340), (170, 340)]]
CAPS['H'] = [[(0, -1), (0, 701)], [(CW, -1), (CW, 701)], [(0, 370), (CW, 370)]]
CAPS['I'] = [[(0, -1), (0, 701)]]
CAPS['J'] = [[(CW, 701), (CW, r)] + _bot(0, -180)]
CAPS['K'] = [[(0, -1), (0, 701)], [(CW + 10, 701), (60, 330)], [(110, 400), (CW + 20, -1)]]
CAPS['L'] = [[(0, 701), (0, 0), (CW - 10, 0)]]
CAPS['M'] = [[(0, -1), (0, 701), (200, 260), (400, 701), (400, -1)]]
CAPS['N'] = [[(0, -1), (0, 701), (CW, -1), (CW, 701)]]
CAPS['O'] = [sf.stadium(0, CW, 0, 700)]
CAPS['P'] = [[(0, -1), (0, 701)], [(0, 700), (150, 700)] + arc(150, 530, 150, 170, 90, -90) + [(0, 360)]]
CAPS['Q'] = [sf.stadium(0, CW, 0, 700), [(190, 120), (CW + 30, -60)]]
CAPS['R'] = CAPS['P'] + [[(170, 360), (CW, -1)]]
CAPS['S'] = [arc(r, 530, 140, 170, 20, 270) + arc(r, 190, r, 190, 90, -160)]
CAPS['T'] = [[(-30, 700), (CW + 30, 700)], [(r, 700), (r, -1)]]
CAPS['U'] = [[(0, 701), (0, r)] + _bot(180, 360) + [(CW, 701)]]
CAPS['V'] = [[(0, 701), (r, 0), (CW, 701)]]
CAPS['W'] = [[(0, 701), (90, 0), (200, 520), (310, 0), (400, 701)]]
CAPS['X'] = [[(0, -1), (CW, 701)], [(0, 701), (CW, -1)]]
CAPS['Y'] = [[(0, 701), (r, 360), (CW, 701)], [(r, 360), (r, -1)]]
CAPS['Z'] = [[(0, 700), (CW, 700), (0, 0), (CW, 0)]]


def build(out_dir):
    names = {'.notdef': None, 'space': None}
    cmap = {32: 'space', 0xA0: 'space'}
    for ch in sf.G:
        names[f'uni{ord(ch):04X}'] = ch
        cmap[ord(ch)] = f'uni{ord(ch):04X}'
    for ch in L:
        names[f'uni{ord(ch):04X}'] = ch
        cmap[ord(ch)] = f'uni{ord(ch):04X}'
    order = list(names)
    glyphs = {}
    for gn in order:
        ch = names[gn]
        if ch is None:
            glyphs[gn] = TTGlyphPen(None).glyph()
        else:
            glyphs[gn] = sf.draw(outline(CAPS[ch], 1, CSW) if ch in CAPS else outline(L[ch] if ch in L else sf.G[ch]))
    fb = FontBuilder(sf.UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    metrics = {}
    for gn in order:
        g = fb.font['glyf'][gn]
        if (names[gn] in L or names[gn] in CAPS) and g.numberOfContours:   # proportional letters
            g.recalcBounds(fb.font['glyf'])
            metrics[gn] = (g.xMax - g.xMin + 2 * LSB, LSB)
            for c in range(len(g.coordinates)):
                x, y = g.coordinates[c]
                g.coordinates[c] = (x - g.xMin + LSB, y)
            g.recalcBounds(fb.font['glyf'])
            continue
        metrics[gn] = (ADV if gn != 'space' else round(ADV * 0.6), getattr(g, 'xMin', 0) if g.numberOfContours else 0)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=900, descent=-250)
    fb.setupNameTable({'familyName': 'HCG Stripe', 'styleName': 'Regular', 'uniqueFontIdentifier': 'HCGStripe-Regular',
                       'fullName': 'HCG Stripe Regular', 'psName': 'HCGStripe-Regular', 'version': 'Version 1.000',
                       'copyright': 'hot cold ground, 2026'})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-250, sTypoLineGap=0, usWinAscent=1000, usWinDescent=300,
                sxHeight=700, sCapHeight=700, achVendID='HCG ', fsType=0)
    fb.setupPost()
    fb.save(os.path.join(out_dir, 'HCGStripe-Regular.ttf'))
    fb.font.flavor = 'woff2'
    fb.save(os.path.join(out_dir, 'HCGStripe-Regular.woff2'))
    return len(order)


# ---------------------------------------------------------------- logo words
def logo(html, caps=False):
    """Swap the w-hot / w-cold / w-ground symbols in index.html for HCG Stripe lettering."""
    import re
    from shapely.affinity import translate
    # wide lowercase (default) or condensed capitals; box = stroke top .. descender / baseline
    top, bottom, gap = (790, 110, 56) if caps else (790, 310, 70)
    sizes = {}
    for name in ['hot', 'cold', 'ground']:
        parts, x = [], 0
        for ch in (name.upper() if caps else name):
            polys = outline(CAPS[ch], 1, CSW) if caps else outline(L[ch], cap='square')
            g = unary_union(polys)
            x0, _, x1, _ = g.bounds
            parts.append(translate(g, x - x0, 0))
            x += (x1 - x0) + gap                # letter gap
        w = x - gap
        geom = unary_union(parts)
        d = ''
        for p in (geom.geoms if hasattr(geom, 'geoms') else [geom]):
            for r in [p.exterior, *p.interiors]:
                d += 'M' + 'L'.join(f'{px:.0f} {-py:.0f}' for px, py in list(r.coords)[:-1]) + 'Z'
        h = top + bottom
        sym = f'<symbol id="w-{name}" viewBox="0 {-top} {w:.0f} {h}"><path fill="currentColor" fill-rule="evenodd" d="{d}"/></symbol>'
        html, n = re.subn(rf'<symbol id="w-{name}".*?</symbol>', lambda m: sym, html, count=1, flags=re.S); assert n == 1
        em = w / h
        sizes[name] = em
        html, n = re.subn(rf'<svg class="wd" viewBox="[^"]*" style="width:[0-9.]+em" aria-hidden="true"><use href="#w-{name}"/>',
                          f'<svg class="wd" viewBox="0 0 {w:.0f} {h}" style="width:{em:.3f}em" aria-hidden="true"><use href="#w-{name}"/>',
                          html, count=1); assert n == 1
    for cls, name in [('c-hot', 'hot'), ('c-cold', 'cold'), ('c-ground', 'ground')]:
        html, n = re.subn(rf'<span class="cell {cls}" style="flex-grow:[0-9.]+">',
                          f'<span class="cell {cls}" style="flex-grow:{sizes[name] + 0.68:.2f}">', html, count=1); assert n == 1
    total = sum(sizes.values()) + 3 * 0.68
    html, n = re.subn(r'font-size:calc\(min\(100vw,440px\) / [0-9.]+\)', f'font-size:calc(min(100vw,440px) / {total:.2f})', html, count=1)
    assert n == 1
    return html, sizes, total


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    print(build(os.path.join(root, 'assets')), 'glyphs -> assets/HCGStripe-Regular.(ttf|woff2)')
    if "--logo" in sys.argv:
        p = os.path.join(root, "index.html")
        html, _, _ = logo(open(p, encoding="utf-8").read(), caps="--caps" in sys.argv)
        open(p, "w", encoding="utf-8", newline="\n").write(html)
        print("logo words updated in index.html")
