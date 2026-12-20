"""Outlines of the serif capitals used by tools/serifcaps.py (units: cap height 700)."""
import math

from shapely.geometry import Polygon, box
from shapely.ops import unary_union

S, HT = 104, 52        # thick vertical stem, thin horizontal
SF, SH = 62, 46        # serif overhang beyond the stem, serif height
BR = 22                # bracket radius (fillet where serif meets stem)


def ell(cx, cy, a, b, n=120):
    return Polygon([(cx + a * math.cos(2 * math.pi * k / n), cy + b * math.sin(2 * math.pi * k / n)) for k in range(n)])


def ring(cx, cy, a, b):
    """Elliptic ring with vertical stress: thick sides, thin top/bottom."""
    return ell(cx, cy, a, b).difference(ell(cx, cy, a - S * 1.02, b - HT))


def bracket(g):
    """Fillet the inside corners (stem/serif joins) without rounding the outside."""
    return g.buffer(BR, join_style='round').buffer(-BR, join_style='round')


def stem(x, y0=0, y1=700, top=True, bottom=True, w=S):
    parts = [box(x, y0, x + w, y1)]
    if top:
        parts.append(box(x - SF, y1 - SH, x + w + SF, y1))
    if bottom:
        parts.append(box(x - SF, y0, x + w + SF, y0 + SH))
    return unary_union(parts)


def H():
    w = 580
    return bracket(unary_union([stem(0), stem(w - S), box(0, 364, w, 364 + HT)]))


def O():
    return ring(305, 350, 305, 360)


def C():
    """Ring opened on the right; flat horizontal terminals cut from the thick sides."""
    return ring(295, 350, 295, 360).difference(box(400, 215, 700, 490))


def D():
    w = 610
    a = w - 250
    bowl = ring(250, 350, a, 350).intersection(box(250, -10, w + 10, 710))
    bars = unary_union([box(0, 700 - HT, 250, 700), box(0, 0, 250, HT)])
    return bracket(unary_union([stem(0, top=True, bottom=True), bowl, bars])).intersection(box(-SF - 1, 0, w + 1, 700))


def G():
    """C whose lower terminal rises into a short stem, capped by a crossbar."""
    g = ring(295, 350, 295, 360).difference(box(400, 330, 700, 490))
    bar = box(330, 330 - SH, 610, 330)
    return bracket(unary_union([g, bar]))


def L():
    w = 520
    return bracket(unary_union([stem(0, bottom=False), box(-SF, 0, w, HT), box(w - 50, 0, w, 190)]))


def N():
    w = 600
    thin = 50
    diag = Polygon([(0, 700), (S + 20, 700), (w, 0), (w - S - 20, 0)])
    left = unary_union([box(0, 0, thin, 700), box(-SF, 0, thin + SF, SH)])
    right = unary_union([box(w - thin, 0, w, 700), box(w - thin - SF, 700 - SH, w + SF, 700)])
    tl = box(-SF, 700 - SH, S + 40, 700)
    return bracket(unary_union([diag, left, right, tl]))


def R():
    bowl = ring(300, 532, 250, 168).intersection(box(300, 300, 700, 710))
    bars = unary_union([box(0, 700 - HT, 300, 700), box(0, 364, 300, 364 + HT)])
    leg = Polygon([(230, 380), (230 + S + 20, 380), (590, 0), (590 - S - 20, 0)])
    foot = box(590 - S - 70, 0, 590 + 40, SH)
    return bracket(unary_union([stem(0), bowl, bars, leg, foot]))


def T():
    w = 620
    return bracket(unary_union([box(0, 700 - HT, w, 700), stem(w / 2 - S / 2, top=False),
                                box(0, 520, 46, 700), box(w - 46, 520, w, 700)]))


def U():
    w = 600
    cx = w / 2
    cup = ring(cx, 250, cx, 250).intersection(box(-10, -10, w + 10, 250))
    left = stem(0, 250, 700, bottom=False)
    right = stem(w - S, 250, 700, bottom=False)
    return bracket(unary_union([cup, left, right]))


GLYPHS = {'H': H, 'O': O, 'T': T, 'C': C, 'L': L, 'D': D, 'G': G, 'R': R, 'U': U, 'N': N}


# ---------------------------------------------------------------- lowercase
# x-height 518 = top of the 6th scanline, descender -182 = bottom of the 2nd line below the baseline
XH, DSC = 518, -182


def flag(x, y):
    """Top-left serif of a lowercase stem (left side only)."""
    return box(x - SF - 10, y - SH, x + S, y)


def foot(x, w=S):
    return box(x - SF, 0, x + w + SF, SH)


def arch(x0, w, yc):
    """Shoulder of n / h: upper half of an elliptic ring spanning x0..x0+w."""
    cx = x0 + w / 2
    return ring(cx, yc, w / 2, XH - yc).intersection(box(x0 - 1, yc, x0 + w + 1, XH + 1))


def l_n():
    w = 540
    return bracket(unary_union([box(0, 0, S, XH), flag(0, XH), foot(0), arch(0, w, 260),
                                box(w - S, 0, w, 262), foot(w - S)]))


def l_h():
    w = 540
    return bracket(unary_union([box(0, 0, S, 700), flag(0, 700), foot(0), arch(0, w, 260),
                                box(w - S, 0, w, 262), foot(w - S)]))


def l_o():
    return ring(265, XH / 2, 265, XH / 2)


def l_c():
    return ring(250, XH / 2, 250, XH / 2).difference(box(330, 150, 600, 360))


def l_l():
    return bracket(unary_union([box(0, 0, S, 700), flag(0, 700), foot(0)]))


def l_d():
    w = 560
    bowl = ring(250, XH / 2, 250, XH / 2)
    stem = box(w - S, 0, w, 700)
    return bracket(unary_union([bowl, stem, flag(w - S, 700), box(w - S, 0, w + SF, SH)]))


def l_u():
    w = 540
    cup = ring(w / 2, 260, w / 2, 260).intersection(box(-1, -1, w + 1, 260))
    return bracket(unary_union([cup, box(0, 258, S, XH), flag(0, XH), box(w - S, 0, w, XH), flag(w - S, XH),
                                box(w - S, 0, w + SF, SH)]))


def l_t():
    x0, sw = 70, S * 0.92
    stem = box(x0, 150, x0 + sw, 650)
    hook = ring(x0 + 125, 150, 125, 150).intersection(box(x0 - 1, -1, x0 + 230, 150))
    bar = box(0, XH - HT, 300, XH)
    return bracket(unary_union([stem, hook, bar]))


def l_r():
    cx, cy = S + 125, XH * 0.5
    arm = ring(cx, cy, 150, XH - cy).intersection(box(S - 10, cy + 40, cx + 70, XH + 1))
    ball = ell(cx + 75, XH - 95, 62, 70)
    return bracket(unary_union([box(0, 0, S, XH), flag(0, XH), box(-SF, 0, S + SF + 60, SH), arm, ball]))


def l_g():
    w = 540
    bowl = ring(250, XH / 2 + 20, 250, XH / 2 - 20)
    stem = box(w - S, -40, w, XH)
    ear = box(w - S, XH - SH, w + 50, XH)
    tail = ring(w / 2, -40, w / 2, -40 - DSC).intersection(box(60, DSC - 1, w + 1, -40))
    return bracket(unary_union([bowl, stem, ear, tail]))


GLYPHS.update({'h': l_h, 'o': l_o, 't': l_t, 'c': l_c, 'l': l_l, 'd': l_d, 'g': l_g, 'r': l_r, 'u': l_u, 'n': l_n})
