"""HCG Board: heavier, rounder silkscreen lettering for the PCB, after the white board reference.

Same stroke skeletons as HCG Silk, widened, with oval rounds, a plain 0 and a footless 1.

    python tools/boardfont.py      -> assets/HCGBoard-Regular.woff2 (+ .ttf)
"""
import math
import os
import shutil
import tempfile
from fontTools.ttLib import TTFont
import silkfont as sf

W, H, R = sf.W, sf.H, sf.R
WIDEN, SW, ADV = 1.12, 116, 664


def oval(a0, a1, n=2.5, steps=60):
    pts = []
    for i in range(steps + 1):
        a = math.radians(a0 + (a1 - a0) * i / steps)
        c, s = math.cos(a), math.sin(a)
        pts.append((R + R * math.copysign(abs(c) ** (2 / n), c), H / 2 + H / 2 * math.copysign(abs(s) ** (2 / n), s)))
    return pts


G = sf.G
G['O'] = G['0'] = [oval(0, 360)]
G['Q'] = [oval(0, 360), G['Q'][1]]
G['C'] = [oval(42, 318)]
G['G'] = [oval(42, 350) + [(W, 320), (260, 320)]]
G['D'] = [[(0, 0), (0, H), (190, H)] + sf.arc(190, H - 250, 250, 250, 90, 0) + sf.arc(190, 250, 250, 250, 0, -90) + [(0, 0)]]
G['1'] = [[(110, 560), (270, H), (270, 0)]]

if __name__ == '__main__':
    for k in G:
        G[k] = [[(x * WIDEN, y) for x, y in s] for s in G[k]]
    sf.SW, sf.ADV = SW, ADV
    assets = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets')
    with tempfile.TemporaryDirectory() as tmp:
        n = sf.build(tmp)
        for ext in ('ttf', 'woff2'):
            f = TTFont(os.path.join(tmp, f'HCGSilk-Regular.{ext}'))
            for rec in f['name'].names:
                rec.string = str(rec).replace('HCG Silk', 'HCG Board').replace('HCGSilk', 'HCGBoard')
            f.save(os.path.join(tmp, f'b.{ext}')); f.close()
            shutil.copy(os.path.join(tmp, f'b.{ext}'), os.path.join(assets, f'HCGBoard-Regular.{ext}'))
    print(n, 'glyphs written to assets/HCGBoard-Regular.(ttf|woff2)')
