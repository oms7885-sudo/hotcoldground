"""Striped serif capitals for the logo (HOT COLD GROUND).

    python tools/serifcaps.py   -> redraws the w-hot / w-cold / w-ground symbols in index.html

Contrast serif: thick verticals, thin horizontals, bracketed slab serifs.
Scanlines are placed on the 0..700 cap grid (8 lines, pitch 91, line 63) so the
thin top and bottom strokes and the serifs each sit on a line.
"""
import os
import re
import sys

from shapely.affinity import translate
from shapely.geometry import Polygon, box
from shapely.ops import unary_union

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from serif_shapes import GLYPHS  # noqa: E402

CAP = 700
PITCH, LINE = 91, 63          # 7 * 91 + 63 = 700
GAP = 46                      # letter spacing (ink to ink)
SLANT = {'ground': 10}        # degrees of rightward lean per word


def stripes(g):
    bands = unary_union([box(-2000, k * PITCH, 6000, k * PITCH + LINE) for k in range(-2, 8)])
    return g.intersection(bands)


def path_d(geom):
    polys = list(geom.geoms) if hasattr(geom, 'geoms') else [geom]
    out = []
    for p in polys:
        if p.is_empty:
            continue
        p = p.simplify(0.5)
        for r in [p.exterior, *p.interiors]:
            out.append('M' + 'L'.join(f'{x:.0f} {-y:.0f}' for x, y in list(r.coords)[:-1]) + 'Z')
    return ''.join(out)


def word(text):
    x, parts = 0, []
    for k, ch in enumerate(text):
        g = GLYPHS[ch]()
        x0, _, x1, _ = g.bounds
        if k:
            x += GAP
        parts.append(translate(g, x - x0, 0))
        x += x1 - x0
    g = stripes(unary_union(parts))
    ang = SLANT.get(text.lower(), 0)
    if ang:
        from shapely.affinity import skew
        g = skew(g, xs=ang, origin=(0, 0))
        x0, _, x1, _ = g.bounds
        g = translate(g, -x0, 0)
        x = x1 - x0
    return g, x


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    p = os.path.join(root, 'index.html')
    html = open(p, encoding='utf-8').read()
    top, bottom = 760, 200
    sizes = {}
    for name in ['hot', 'cold', 'ground']:
        geom, w = word(name)
        h = top + bottom
        sym = (f'<symbol id="w-{name}" viewBox="0 {-top} {w:.0f} {h}"><path fill="currentColor" fill-rule="evenodd" '
               f'd="{path_d(geom)}"/></symbol>')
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
    open(p, 'w', encoding='utf-8', newline='\n').write(html)
    print({k: round(v, 3) for k, v in sizes.items()}, 'total em', round(total, 2))
