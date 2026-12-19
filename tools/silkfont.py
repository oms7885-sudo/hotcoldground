"""HCG Silk: PCB silkscreen-style monoline font generator.

Each glyph is drawn as center-line strokes on a 440 x 700 box, then the
strokes are expanded with round caps/joins (shapely) and written as a TTF/WOFF2.

    python tools/silkfont.py      -> assets/HCGSilk-Regular.woff2 (+ .ttf)
"""
import math
import os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.geometry import LineString, Point
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

UPM = 1000
ADV = 600          # monospaced advance
LSB = 80           # left offset of the 440-wide drawing box
W, H = 440, 700    # drawing box (cap height 700)
SW = 108          # stroke weight


def arc(cx, cy, rx, ry, a0, a1, n=None):
    """Points along an ellipse arc, angles in degrees (a1 may be < a0)."""
    n = n or max(6, int(abs(a1 - a0) / 6))
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def stadium(x0=0, x1=W, y0=0, y1=H):
    r = (x1 - x0) / 2
    cx = (x0 + x1) / 2
    pts = arc(cx, y1 - r, r, r, 0, 180) + arc(cx, y0 + r, r, r, 180, 360)
    return pts + [pts[0]]


R = W / 2
G = {}
G['A'] = [[(0, 0), (R, H), (W, 0)], [(75, 240), (W - 75, 240)]]
G['B'] = [[(0, 370), (0, H), (250, H)] + arc(250, 535, 165, 165, 90, -90) + [(0, 370), (270, 370)]
          + arc(270, 185, 170, 185, 90, -90) + [(0, 0), (0, 370)]]
G['C'] = [arc(R, H - R, R, R, 25, 180) + arc(R, R, R, R, 180, 335)]
G['D'] = [[(0, 0), (0, H), (R, H)] + arc(R, H - R, R, R, 90, 0) + arc(R, R, R, R, 0, -90) + [(0, 0)]]
G['E'] = [[(W, H), (0, H), (0, 0), (W, 0)], [(0, 370), (320, 370)]]
G['F'] = [[(W, H), (0, H), (0, 0)], [(0, 370), (320, 370)]]
G['G'] = [arc(R, H - R, R, R, 25, 180) + arc(R, R, R, R, 180, 360) + [(W, 300), (250, 300)]]
G['H'] = [[(0, 0), (0, H)], [(W, 0), (W, H)], [(0, 370), (W, 370)]]
G['I'] = [[(R, 0), (R, H)], [(90, 0), (W - 90, 0)], [(90, H), (W - 90, H)]]
G['J'] = [[(120, H), (W, H), (W, R)] + arc(R, R, R, R, 0, -180) + [(0, 250)]]
G['K'] = [[(0, 0), (0, H)], [(W, H), (0, 250)], [(150, 390), (W, 0)]]
G['L'] = [[(0, H), (0, 0), (W, 0)]]
G['M'] = [[(0, 0), (0, H), (R, 280), (W, H), (W, 0)]]
G['N'] = [[(0, 0), (0, H), (W, 0), (W, H)]]
G['O'] = [stadium()]
G['P'] = [[(0, 0), (0, H), (255, H)] + arc(255, 520, 180, 180, 90, -90) + [(0, 340)]]
G['Q'] = [stadium(), [(270, 190), (W + 10, -20)]]
G['R'] = G['P'] + [[(230, 340), (W, 0)]]
G['S'] = [arc(R, 530, 205, 170, 15, 270) + arc(R, 185, R, 185, 90, -150)]
G['T'] = [[(0, H), (W, H)], [(R, H), (R, 0)]]
G['U'] = [[(0, H), (0, R)] + arc(R, R, R, R, 180, 360) + [(W, H)]]
G['V'] = [[(0, H), (R, 0), (W, 0 + H)]]
G['W'] = [[(0, H), (100, 0), (R, 480), (W - 100, 0), (W, H)]]
G['X'] = [[(0, 0), (W, H)], [(0, H), (W, 0)]]
G['Y'] = [[(0, H), (R, 340), (W, H)], [(R, 340), (R, 0)]]
G['Z'] = [[(0, H), (W, H), (0, 0), (W, 0)]]

G['0'] = [stadium(), [(330, 560), (110, 140)]]
G['1'] = [[(90, 540), (250, H), (250, 0)], [(80, 0), (W - 40, 0)]]
G['2'] = [arc(R, H - R, R, R, 160, -5) + [(0, 0), (W, 0)]]
G['3'] = [[(20, H), (W - 20, H), (190, 430)] + arc(R, 215, R, 215, 97, -150)]
G['4'] = [[(330, 0), (330, H), (0, 210), (W, 210)]]
G['5'] = [[(W - 20, H), (40, H), (20, 380)] + arc(R, 235, R, 235, 140, -150)]
G['6'] = [arc(R, R, R, R, 0, 360), [(0, R), (0, 430)] + arc(R, 430, R, 270, 180, 75)]
G['7'] = [[(0, H), (W, H), (140, 0)]]
G['8'] = [arc(R, 535, 185, 165, 0, 360), arc(R, 185, R, 185, 0, 360)]
G['9'] = [arc(R, H - R, R, R, 0, 360), [(W, H - R), (W, 270)] + arc(R, 270, R, 270, 0, -105)]

G['.'] = [[(R, 0), (R, 0.5)]]
G[','] = [[(R + 20, 20), (150, -120)]]
G[':'] = [[(R, 0), (R, 0.5)], [(R, 470), (R, 470.5)]]
G[';'] = [[(R + 20, 20), (150, -120)], [(R, 470), (R, 470.5)]]
G['-'] = [[(70, 350), (W - 70, 350)]]
G['\u2013'] = [[(0, 350), (W, 350)]]                       # en dash
G['\u2014'] = [[(-LSB, 350), (ADV - LSB, 350)]]            # em dash joins neighbours
G['\u2500'] = G['\u2014']                                  # box-drawing horizontal
G['_'] = [[(-LSB, -90), (ADV - LSB, -90)]]
G['\u00b7'] = [[(R, 350), (R, 350.5)]]                      # middle dot
G['/'] = [[(40, -40), (W - 40, H + 40)]]
G['\\'] = [[(40, H + 40), (W - 40, -40)]]
G['|'] = [[(R, -100), (R, H + 100)]]
G['('] = [arc(470, 350, 260, 450, 130, 230)]
G[')'] = [arc(-30, 350, 260, 450, 50, -50)]
G['['] = [[(320, H + 60), (130, H + 60), (130, -60), (320, -60)]]
G[']'] = [[(120, H + 60), (310, H + 60), (310, -60), (120, -60)]]
G['+'] = [[(R, 130), (R, 570)], [(0, 350), (W, 350)]]
G['='] = [[(20, 240), (W - 20, 240)], [(20, 460), (W - 20, 460)]]
G['<'] = [[(W - 20, 600), (20, 350), (W - 20, 100)]]
G['>'] = [[(20, 600), (W - 20, 350), (20, 100)]]
G['\u00d7'] = [[(50, 180), (W - 50, 520)], [(50, 520), (W - 50, 180)]]
G['*'] = [[(R, 160), (R, 560)], [(50, 460), (W - 50, 260)], [(50, 260), (W - 50, 460)]]
G['#'] = [[(140, 0), (170, H)], [(290, 0), (320, H)], [(0, 230), (W, 230)], [(0, 470), (W, 470)]]
G['%'] = [[(20, 0), (W - 20, H)], arc(100, 580, 90, 110, 0, 360), arc(W - 100, 120, 90, 110, 0, 360)]
G["'"] = [[(R, H), (R, 480)]]
G['"'] = [[(130, H), (130, 480)], [(310, H), (310, 480)]]
G['!'] = [[(R, H), (R, 230)], [(R, 0), (R, 0.5)]]
G['?'] = [arc(R, 520, R, 180, 160, -40) + [(R, 300), (R, 220)], [(R, 0), (R, 0.5)]]
G['&'] = [[(W, 0), (60, 470)] + arc(190, 560, 120, 130, 210, 0) + [(80, 200)]
          + arc(190, 170, 160, 170, 160, 300) + [(W, 300)]]
G['@'] = [arc(R, 350, 100, 150, 0, 360), [(320, 470), (320, 260)] + arc(380, 260, 60, 80, 180, 360)
          + arc(R, 350, R, 350, 15, 330)]
G['\u00a9'] = [arc(R, 350, R + 20, 370, 0, 360), arc(R, 350, 110, 150, 40, 320)]
G['\u2192'] = [[(0, 350), (W, 350)], [(260, 500), (W, 350), (260, 200)]]
G['\u00b0'] = [arc(R, 600, 90, 100, 0, 360)]
G['~'] = [arc(120, 330, 110, 80, 180, 0) + arc(320, 330, 110, 80, 180, 360)]


def outline(strokes):
    shapes = []
    for s in strokes:
        pts = [(x + LSB, y) for x, y in s]
        geom = LineString(pts) if len(pts) > 1 and LineString(pts).length > 1 else Point(pts[0])
        shapes.append(geom.buffer(SW / 2, quad_segs=8, cap_style='round', join_style='round'))
    u = unary_union(shapes).simplify(0.6)
    return list(u.geoms) if hasattr(u, 'geoms') else [u]


def draw(polys):
    pen = TTGlyphPen(None)
    for poly in polys:
        poly = orient(poly, sign=-1.0)   # TrueType: outer contours clockwise
        for ring in [poly.exterior, *poly.interiors]:
            pts = [(round(x), round(y)) for x, y in ring.coords[:-1]]
            dedup = [p for i, p in enumerate(pts) if p != pts[i - 1]]
            pen.moveTo(dedup[0])
            for p in dedup[1:]:
                pen.lineTo(p)
            pen.closePath()
    return pen.glyph()


def build(out_dir):
    names = {'.notdef': None, 'space': None}
    cmap = {32: 'space', 0xA0: 'space'}
    for ch in G:
        names[f'uni{ord(ch):04X}'] = ch
        cmap[ord(ch)] = f'uni{ord(ch):04X}'
        if 'A' <= ch <= 'Z':               # silkscreen is all caps
            cmap[ord(ch.lower())] = f'uni{ord(ch):04X}'
    order = list(names)
    glyphs, metrics = {}, {}
    for gn in order:
        ch = names[gn]
        if ch is None:
            pen = TTGlyphPen(None)
            if gn == '.notdef':
                for r in [[(LSB, 0), (LSB, H), (LSB + W, H), (LSB + W, 0)],
                          [(LSB + 60, 60), (LSB + W - 60, 60), (LSB + W - 60, H - 60), (LSB + 60, H - 60)]]:
                    pen.moveTo(r[0]); [pen.lineTo(p) for p in r[1:]]; pen.closePath()
            glyphs[gn] = pen.glyph()
        else:
            glyphs[gn] = draw(outline(G[ch]))
        metrics[gn] = (ADV, 0)

    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    for gn in order:   # real left side bearings
        g = fb.font['glyf'][gn]
        metrics[gn] = (ADV, getattr(g, 'xMin', 0) if g.numberOfContours else 0)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=900, descent=-250)
    fb.setupNameTable({'familyName': 'HCG Silk', 'styleName': 'Regular',
                       'uniqueFontIdentifier': 'HCGSilk-Regular', 'fullName': 'HCG Silk Regular',
                       'psName': 'HCGSilk-Regular', 'version': 'Version 1.000',
                       'copyright': 'hot cold ground, 2026'})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-250, sTypoLineGap=0, usWinAscent=1000, usWinDescent=300,
                sxHeight=700, sCapHeight=700, achVendID='HCG ', fsType=0)
    fb.setupPost(isFixedPitch=1)
    ttf = os.path.join(out_dir, 'HCGSilk-Regular.ttf')
    fb.save(ttf)
    fb.font.flavor = 'woff2'
    fb.save(os.path.join(out_dir, 'HCGSilk-Regular.woff2'))
    return len(order)


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    n = build(os.path.join(root, 'assets'))
    print(f'{n} glyphs written to assets/HCGSilk-Regular.(ttf|woff2)')
