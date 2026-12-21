"""Generate the hero PCB drawing (art1) and splice it into index.html.

    python tools/pcbart.py [seed]

Board width is 400 units = 100cqw, so x here lines up with the CSS pin strips
(column centres 15/27/39 and 361/373/385, pitch 12 = 3cqw).

The fixed parts (headers, edge pins, SMD footprints, labels) are placed by hand.
The traces are grown by seeded random walkers on a 6-unit octilinear grid:
they run straight for a while, turn by 45 degrees now and then, never cross or
touch another trace, and end in a via when they are blocked or long enough.
"""
import os
import random
import re
import sys

# look taken from the white board reference photo
INK = '#1B2430'      # silkscreen: blue-black
FACE, SHADE = '#E7E7EC', '#B9BBC4'   # traces under white mask: pale raised band, shaded on the lower right
WALL, BORE = '#6F6656', '#17191D'    # drilled hole: board edge showing on the upper left, dark bore
SMD = '#4A4D51'      # bare solder pads, speckled
TW = 1.7             # trace width
BOLD, SILK = 1.5, 0.85   # header outlines / pin 1 boxes and part outlines
PAD, EP, VIA = 4.6, 3.45, 1.6   # hole radii: header, edge pin, via
FONT = "HCG Board, monospace"
TXS = 0.92           # lettering scale
W, H = 400, 470
G, GX0, GY0 = 6, 4, 4          # routing grid: x = 4 + 6i, y = 4 + 6j
DIRS = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]  # E SE S SW W NW N NE
E, SE, S, SW, Wd, NW, N, NE = range(8)


class Art:
    def __init__(self, cls, w, h):
        self.cls, self.w, self.h = cls, w, h
        self.traces, self.holes, self.vias, self.smd, self.silk, self.bold, self.text = [], [], [], [], [], [], []
        self.board = None

    def trace(self, *pts):
        self.traces.append('M' + ' L'.join(f'{x:g} {y:g}' for x, y in pts))

    def pad(self, x, y, r=PAD):
        self.holes.append((x, y, r))

    def rect(self, x, y, w, h):
        self.smd.append(f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" rx=".3"/>')

    def via(self, x, y):
        self.vias.append((x, y, VIA))

    def box(self, x, y, w, h, bold=False):
        (self.bold if bold else self.silk).append(f'M{x:g} {y:g}h{w:g}v{h:g}h{-w:g}Z')

    def label(self, x, y, s, size=10, anchor='start', rot=0):
        if self.board is not None:
            w, h = len(s) * size * 0.6, size * 0.7
            x0 = x - (w / 2 if anchor == 'middle' else w if anchor == 'end' else 0)
            if rot:
                self.board.block_rect(x - h, y - w / 2 - 2, x + 2, y + w / 2 + 2)
            else:
                self.board.block_rect(x0 - 2, y - h - 2, x0 + w + 2, y + 2)
        t = f' transform="rotate({rot} {x:g} {y:g})"' if rot else ''
        a = '' if anchor == 'start' else f' text-anchor="{anchor}"'
        self.text.append(f'<text x="{x:g}" y="{y:g}" font-size="{size * TXS:.3g}"{a}{t}>{s}</text>')

    def svg(self):
        dots = lambda pts, k=1, o=0: ''.join(f'<circle cx="{x + o * r:.4g}" cy="{y + o * r:.4g}" r="{r * k:.3g}"/>' for x, y, r in pts)
        rng = random.Random(3)
        specks = ''.join(f'M{rng.uniform(0, 5):.1f} {rng.uniform(0, 5):.1f}l{rng.uniform(.3, .9):.1f} {rng.uniform(-.6, .6):.1f}' for _ in range(16))
        d = ' '.join(self.traces)
        return ''.join([
            f'<svg class="art {self.cls}" viewBox="0 0 {self.w} {self.h}" aria-hidden="true">',
            f'<defs><pattern id="smd" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0h5v5H0z" fill="{SMD}"/>'
            f'<path d="{specks}" stroke="#85888C" stroke-width=".28"/></pattern><path id="tr" d="{d}"/></defs>',
            f'<g fill="none" stroke-width="{TW}" stroke-linecap="round" stroke-linejoin="round">'
            f'<use href="#tr" x=".3" y=".3" stroke="{SHADE}"/><use href="#tr" stroke="{FACE}"/></g>',
            f'<g fill="none" stroke="{INK}" stroke-linecap="round" stroke-linejoin="round"><path d="{" ".join(self.silk)}" stroke-width="{SILK}"/>'
            f'<path d="{" ".join(self.bold)}" stroke-width="{BOLD}"/></g>',
            f'<g fill="url(#smd)" stroke="#fff" stroke-width=".9" paint-order="stroke">{"".join(self.smd)}</g>',
            f'<g fill="#fff" stroke="#8B8D8F" stroke-width=".45">{dots(self.vias, 1.6)}</g>',
            f'<g fill="{WALL}" stroke="#fff" stroke-width=".8" paint-order="stroke">{dots(self.holes)}</g>',
            f'<g fill="{BORE}">{dots(self.vias)}{dots(self.holes, .87, .1)}</g>',
            f'<g fill="{INK}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke" font-family="{FONT}">{"".join(self.text)}</g>',
            '</svg>'])


# ---------------------------------------------------------------- router grid
def gx(i): return GX0 + G * i
def gy(j): return GY0 + G * j
def gi(x): return round((x - GX0) / G)
def gj(y): return round((y - GY0) / G)


NI, NJ = gi(W) + 1, gj(H) + 1


class Board:
    def __init__(self):
        self.blocked = set()     # grid points no trace may enter
        self.used = set()        # grid points taken by traces / vias
        self.diag = set()        # diagonal segments, to forbid X crossings
        self.vias = set()

    def via_ok(self, p):
        return not any((p[0] + dx, p[1] + dy) in self.vias for dx in (-1, 0, 1) for dy in (-1, 0, 1))

    def block_rect(self, x0, y0, x1, y1):
        for i in range(gi(x0) - 1, gi(x1) + 2):
            for j in range(gj(y0) - 1, gj(y1) + 2):
                if x0 - 1 <= gx(i) <= x1 + 1 and y0 - 1 <= gy(j) <= y1 + 1:
                    self.blocked.add((i, j))

    def free(self, p):
        i, j = p
        return 1 <= i < NI - 1 and 1 <= j < NJ - 1 and p not in self.blocked and p not in self.used

    def can_step(self, p, d):
        dx, dy = DIRS[d]
        q = (p[0] + dx, p[1] + dy)
        if not self.free(q):
            return False
        if dx and dy and frozenset(((p[0] + dx, p[1]), (p[0], p[1] + dy))) in self.diag:
            return False      # would cross a diagonal of another trace
        return True

    def step(self, path, d):
        dx, dy = DIRS[d]
        p = path[-1]
        q = (p[0] + dx, p[1] + dy)
        self.used.add(q)
        if dx and dy:
            self.diag.add(frozenset((p, q)))
        path.append(q)


def choices(rng, d, main, run, wide):
    """Direction preference for the next step: mostly straight, 45 degree turns now and then."""
    opts = []
    if run >= 2 and rng.random() < (0.45 if d != main else 0.2):
        turns = [main] if d != main else [(main + 1) % 8, (main - 1) % 8]
        if wide and d == main and rng.random() < 0.3:
            turns = [(main + 2) % 8, (main - 2) % 8]
        rng.shuffle(turns)
        opts += turns
    opts += [d, main, (main + 1) % 8, (main - 1) % 8]
    return [o for o in dict.fromkeys(opts) if abs(((o - main + 4) % 8) - 4) <= 2]


def group_walk(board, rng, starts, main, lead=0, min_len=6, max_len=40, wide=False, drift=0.07):
    """Grow several traces side by side; they share every turn, so they stay a parallel bundle."""
    paths = [[p] for p in starts]
    for p in starts:
        board.used.add(p)
    for _ in range(lead):
        for path in paths:
            dx, dy = DIRS[main]
            q = (path[-1][0] + dx, path[-1][1] + dy)
            if q in board.used:
                return paths
            board.step(path, main)
    d, run, length = main, 0, rng.randint(min_len, max_len)
    while len(paths[0]) < length:
        if drift and run >= 5 and rng.random() < drift:
            nm = (main + rng.choice([-2, -1, 1, 2])) % 8
            if abs(((nm - d + 4) % 8) - 4) <= 2:
                main = nm
        for nd in choices(rng, d, main, run, wide):
            if all(board.can_step(path[-1], nd) for path in paths):
                run = 0 if nd != d else run
                d = nd
                for path in paths:
                    board.step(path, d)
                run += 1
                break
        else:
            break
    return paths


def walk(board, rng, start, main, lead=0, min_len=6, max_len=40, wide=False, drift=0.07):
    return group_walk(board, rng, [start], main, lead, min_len, max_len, wide, drift)[0]


def simplify(path):
    pts = [path[0]]
    for k in range(1, len(path) - 1):
        a, b, c = path[k - 1], path[k], path[k + 1]
        if (b[0] - a[0], b[1] - a[1]) != (c[0] - b[0], c[1] - b[1]):
            pts.append(b)
    pts.append(path[-1])
    return [(gx(i), gy(j)) for i, j in pts]


# ---------------------------------------------------------------- drawing
def art1(seed=5):
    rng = random.Random(seed)
    a, b = Art('art1', W, H), Board()
    a.board = b
    b.block_rect(0, 0, 46, H); b.block_rect(354, 0, W, H)      # edge pin columns
    b.block_rect(46, 0, 354, 40); b.block_rect(46, 450, 354, H)  # keep clear of the top/bottom silk

    def header(xs, ys, box=True):
        for j, y in enumerate(ys):
            for i, x in enumerate(xs):
                a.pad(x, y)
        m = 10
        if box:
            a.box(xs[0] - m, ys[0] - m, xs[-1] - xs[0] + 2 * m, ys[-1] - ys[0] + 2 * m, bold=True)
            if len(ys) == 1:                       # pin 1: thin box sticking out past the outline
                a.box(xs[0] - 13.5, ys[0] - 13.5, 23.5, 27)
            else:                                  # 2x3: pin 1 boxed, with a corner bracket outside
                s, px = (1, xs[-1]) if xs[0] < W / 2 else (-1, xs[0])
                a.silk.append(f'M{px - 9 * s:g} {ys[0] - m:g}v19h{19 * s:g}M{px - 9 * s:g} {ys[0] - 14:g}h{23 * s:g}v23')
        b.block_rect(xs[0] - m, ys[0] - m, xs[-1] + m, ys[-1] + m)

    def edge(xs, y0, y1):
        for c, x in enumerate(xs):
            for k, y in enumerate(range(y0, y1 + 1, 12)):
                a.pad(x, y, EP)

    # edge pin clusters
    edge([15, 27], 10, 458); edge([385, 373], 10, 458)
    edge([39], 106, 382); edge([361], 106, 382)
    a.label(6, 13, '1', 6, 'middle'); a.label(394, 13, '12', 6, 'middle')

    # headers + silkscreen
    p2 = [112 + 18 * i for i in range(10)]
    header(p2, [28])
    a.label(95, 32, 'PORTC', 10, 'end'); a.label(291, 33, 'P2', 13); b.block_rect(52, 18, 306, 38)
    for x, s in [(112, '1'), (202, '6'), (274, '10')]:
        a.label(x, 12, s, 7, 'middle')
    lh, rh, p1 = [70, 88, 106], [292, 310, 328], [154 + 18 * i for i in range(6)]
    header(lh, [64, 82]); a.label(60, 50, '5V', 9); a.label(52, 73, 'ICS-3.1', 7, 'middle', -90)
    header(p1, [124]); a.label(136, 127, 'FTBI', 8, 'end'); a.label(259, 128, 'P1', 10)
    header(rh, [64, 82]); a.label(338, 50, 'RST', 9, 'end'); a.label(349, 73, 'ICSP', 7, 'middle', 90)
    p3 = [112 + 18 * i for i in range(10)]
    header(p3, [442])
    a.label(95, 446, 'PORTD', 10, 'end'); a.label(291, 447, 'P3', 13); b.block_rect(52, 432, 306, 466)
    for x, s in [(112, '1'), (202, '6'), (274, '10')]:
        a.label(x, 463, s, 7, 'middle')
    # fixed short links P2 -> side headers
    a.trace((112, 28), (112, 46), (106, 52), (106, 64)); a.trace((274, 28), (274, 44), (292, 62), (292, 64))

    # push buttons between the 2x3 headers, above P1
    def button(cx, cy, top, name):
        for sx in (-18, 18):
            for sy in (-18, 18):
                a.pad(cx + sx, cy + sy, 3.6)
            a.bold.append(f'M{cx + sx * 1.05:g} {cy - 11:g}v22')
        for sy in (-21.5, 21.5):
            a.bold.append(f'M{cx - 14:g} {cy + sy:g}h28')
        a.bold.append(f'M{cx - 10:g} {cy:g}a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z')
        b.block_rect(cx - 22, cy - 24, cx + 22, cy + 24)
        a.label(cx, cy - 25, top, 9, 'middle'); a.label(cx, cy + 32, name, 9, 'middle')

    button(172, 76, '5V', 'SW2'); button(226, 76, 'RST', 'SW1')

    groups = []   # ([grid points], main dir, lead): each group grows as one parallel bundle
    groups.append(([(gi(154), gj(94))], Wd, 4)); groups.append(([(gi(244), gj(94))], E, 4))
    groups.append(([(gi(x), gj(82)) for x in lh], S, 2))
    groups.append(([(gi(x), gj(82)) for x in rh], S, 2))
    groups.append(([(gi(x), gj(124)) for x in p1[:3]], S, 2))
    groups.append(([(gi(x), gj(124)) for x in p1[3:]], S, 2))
    for chunk in (p3[:3], p3[3:7], p3[7:]):
        groups.append(([(gi(x), gj(442)) for x in chunk], N, 2))

    # SMD footprints (QFN-ish: centre pad, pads on four sides) and resistor pairs
    def qfn(cx, cy, n=3, label=None):
        a.rect(cx - 6, cy - 6, 12, 12)
        for k in range(n):
            o = (k - (n - 1) / 2) * 6
            a.rect(cx + o - 1.6, cy - 15, 3.2, 5); a.rect(cx + o - 1.6, cy + 10, 3.2, 5)
            a.rect(cx - 15, cy + o - 1.6, 5, 3.2); a.rect(cx + 10, cy + o - 1.6, 5, 3.2)
        a.box(cx - 18, cy - 18, 36, 36)
        a.bold.append(f'M{cx - 22:g} {cy - 22:g}h.01')
        if label:
            a.label(cx + 18, cy - 22, label, 7, 'end')
        b.block_rect(cx - 22, cy - 26, cx + 22, cy + 22)
        offs = [round(k - (n - 1) / 2) for k in range(n)]
        groups.append(([(gi(cx) + o, gj(cy - 15)) for o in offs], N, 3))
        groups.append(([(gi(cx) + o, gj(cy + 15)) for o in offs], S, 2))
        groups.append(([(gi(cx - 15), gj(cy) + o) for o in offs], Wd, 2))
        groups.append(([(gi(cx + 15), gj(cy) + o) for o in offs], E, 2))

    def res(x, y, vertical=True, label=None):
        dx, dy = (0, 8) if vertical else (8, 0)
        a.rect(x - dx - 4, y - dy - 4, 8, 8); a.rect(x + dx - 4, y + dy - 4, 8, 8)
        a.box(x - dx - 7, y - dy - 7, 2 * dx + 14, 2 * dy + 14)
        if label:
            a.label(x + dx + 10, y + 3, label, 7)
        b.block_rect(x - dx - 8, y - dy - 8, x + dx + 8, y + dy + 8)
        if vertical:
            groups.append(([(gi(x), gj(y - 12))], N, 1)); groups.append(([(gi(x), gj(y + 12))], S, 1))
        else:
            groups.append(([(gi(x - 12), gj(y))], Wd, 1)); groups.append(([(gi(x + 12), gj(y))], E, 1))

    qfn(gx(19), gy(38), label='U2')      # (118, 232)
    qfn(gx(46), gy(27), label='U3')      # (280, 166)
    res(gx(33), gy(55), True, 'R1')      # (202, 334)
    res(gx(14), gy(61), False, 'R2')     # (88, 370)
    res(gx(52), gy(46), True, 'R3')      # (316, 280)
    a.label(200, 418, 'HCG-01', 9, 'middle'); b.block_rect(176, 408, 224, 420)
    # extra voltage marks scattered over the board (silk only; traces route around them)
    for x, y, v, size in [(300, 132, '3V3', 9), (60, 200, '1V8', 8), (178, 200, '2V5', 8), (288, 240, '12V', 9),
                          (98, 300, '24V', 9), (236, 404, '-5V', 8), (318, 418, '9V', 9), (256, 109, 'VIN', 8)]:
        a.label(x, y, v, size)

    def quad(i, j):
        cx, cy = gx(i), gy(j)
        for sx in (-1, 1):
            for sy in (-1, 1):
                a.rect(cx + sx * 4.5 - 3, cy + sy * 4.5 - 3, 6, 6)
        b.block_rect(cx - 9, cy - 9, cx + 9, cy + 9)
        for (di, dj), d in [((0, -2), N), ((2, 0), E), ((0, 2), S), ((-2, 0), Wd)]:
            if rng.random() < 0.8:
                groups.append(([(i + di, j + dj)], d, 0))

    for i, j in [(31, 28), (13, 26), (40, 42), (49, 62), (24, 52), (55, 34), (44, 56)]:
        quad(i, j)

    # stubs from the inner edge columns into the board, as runs of parallel traces
    for side, x_pin, x_in, i_in, main in [(-1, 39, 43, 8, E), (1, 361, 357, 59, Wd)]:
        run = []
        for y in range(106, 383, 12):
            if rng.random() < 0.55:
                j = gj(y + 2)
                a.trace((x_pin, y), (x_in, gy(j)), (gx(i_in), gy(j)))
                run.append((i_in, j))
            elif run:
                groups.append((run, main, 0)); run = []
        if run:
            groups.append((run, main, 0))

    def draw(path, lead, both=False):
        if len(path) <= max(lead + 1, 2):
            return
        pts = simplify(path)
        a.trace(*pts)
        for q, want in ((path[-1], True), (path[0], both)):
            if want and b.via_ok(q):
                b.vias.add(q); a.via(gx(q[0]), gy(q[1]))

    # grow the bundles; afterwards each trace may wander on alone for a while
    rng.shuffle(groups)
    for pts, main, lead in groups:
        if any(p in b.used for p in pts):
            continue
        for path in group_walk(b, rng, pts, main, lead, 8, 42, wide=True):
            if rng.random() < 0.55 and len(path) > lead + 2:
                d = next(k for k, v in enumerate(DIRS) if v == (path[-1][0] - path[-2][0], path[-1][1] - path[-2][1]))
                path = path + walk(b, rng, path[-1], d, 0, 6, 24, wide=True)[1:]
            draw(path, lead)

    # loose bundles until the board is full
    cells = [(i, j) for i in range(9, 59) for j in range(8, 74)]
    rng.shuffle(cells)
    for i, j in cells:
        main = rng.choice([S, N, E, Wd, S, N, SE, SW])
        n = rng.choice([1, 1, 2, 2, 3, 3, 4, 5])
        step = (1, 0) if main in (S, N) else (0, 1) if main in (E, Wd) else (1, 0)
        pts = [(i + step[0] * k, j + step[1] * k) for k in range(n)]
        if not all(b.free(p) for p in pts) or not b.via_ok(pts[0]):
            continue
        made = group_walk(b, rng, pts, main, 0, 8, 60, wide=True)
        for path in made:
            if len(path) >= 5:
                draw(path, 0, both=True)
    return a.svg()


if __name__ == '__main__':
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 5
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    path = os.path.join(root, 'index.html')
    html = open(path, encoding='utf-8').read()
    html, n = re.subn(r'<svg class="art art1".*?</svg>', lambda m: art1(seed), html, count=1, flags=re.S)
    assert n == 1
    open(path, 'w', encoding='utf-8', newline='\n').write(html)
    print(f'art1 (seed {seed}) written into index.html')
