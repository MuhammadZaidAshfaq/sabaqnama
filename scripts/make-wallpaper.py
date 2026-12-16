"""Sabaqnama study wallpaper: graph paper, soft light washes and hand-drawn study doodles
(formulas, an atom, a DNA helix, a sine wave, a benzene ring, a lightbulb, a book and pencil,
a compass construction, a paper plane). Kept faint and clear in the middle, so content on top
stays easy to read and glass panes have lines to bend.
Usage: python3 study_wall.py day|night out.webp"""
import sys, math
import numpy as np, cv2, cairocffi as cairo

W, H = 2560, 1600
mode, out = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(11)
day = mode == "day"

surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)

def rgb(h, a=1.0):
    h = h.lstrip("#"); return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)

# ---- base and light washes ------------------------------------------------------------------
if day:
    c.set_source_rgb(*rgb("#f8faf6")[:3]); c.paint()
    washes = [((0.08, 0.05), 0.42, "#cdeedd", 0.75), ((0.95, 0.06), 0.34, "#ffe1d2", 0.7),
              ((0.9, 0.98), 0.4, "#d8e8f6", 0.65), ((0.05, 0.95), 0.36, "#f7efcf", 0.6),
              ((0.5, 0.5), 0.5, "#ffffff", 0.55)]
    INK, ACCENT, GRID = "#0f5c46", "#ff6a45", "#3c8f72"
    ink_a, acc_a, grid_a, major_a = 0.26, 0.34, 0.075, 0.12
else:
    c.set_source_rgb(*rgb("#0b1813")[:3]); c.paint()
    washes = [((0.08, 0.05), 0.45, "#16493a", 0.55), ((0.95, 0.06), 0.34, "#4a2620", 0.45),
              ((0.9, 0.98), 0.4, "#13324a", 0.45), ((0.05, 0.95), 0.36, "#2e3a1c", 0.35)]
    INK, ACCENT, GRID = "#e8f4ee", "#ff8a6a", "#9fe0c4"
    ink_a, acc_a, grid_a, major_a = 0.2, 0.32, 0.04, 0.07
for (x, y), r, col, a in washes:
    g = cairo.RadialGradient(x * W, y * H, 0, x * W, y * H, r * W)
    cr, cg, cb, _ = rgb(col)
    g.add_color_stop_rgba(0, cr, cg, cb, a); g.add_color_stop_rgba(1, cr, cg, cb, 0)
    c.set_source(g); c.paint()

# ---- graph paper ------------------------------------------------------------------------------
step = 32
c.set_line_width(1)
for i, x in enumerate(range(0, W + 1, step)):
    c.set_source_rgba(*rgb(GRID, major_a if i % 5 == 0 else grid_a)[:3], major_a if i % 5 == 0 else grid_a)
    c.move_to(x + 0.5, 0); c.line_to(x + 0.5, H); c.stroke()
for i, y in enumerate(range(0, H + 1, step)):
    c.set_source_rgba(*rgb(GRID)[:3], major_a if i % 5 == 0 else grid_a)
    c.move_to(0, y + 0.5); c.line_to(W, y + 0.5); c.stroke()

# ---- hand-drawn helpers ---------------------------------------------------------------------
def wobble(pts, amp=1.4):
    """Jitter a polyline gently so it reads as drawn by hand."""
    out = []; ph = rng.uniform(0, 6.28)
    for k, (x, y) in enumerate(pts):
        n = math.sin(k * 0.35 + ph) * amp + rng.normal(0, amp * 0.25)
        out.append((x + n * 0.6, y + n))
    return out

def poly(pts, col=None, a=None, w=2.2, close=False, passes=2):
    col = col or INK; a = ink_a if a is None else a
    for p in range(passes):
        q = wobble(pts, 1.1 + p * 0.4)
        c.move_to(*q[0]); [c.line_to(*pt) for pt in q[1:]]
        if close: c.close_path()
        c.set_source_rgba(*rgb(col)[:3], a * (1 if p == 0 else 0.45)); c.set_line_width(w if p == 0 else w * 0.6)
        c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()

def arc_pts(cx, cy, rx, ry, a0, a1, n=80, rot=0):
    pts = []
    for i in range(n + 1):
        t = a0 + (a1 - a0) * i / n
        x, y = rx * math.cos(t), ry * math.sin(t)
        pts.append((cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot)))
    return pts

def line(x0, y0, x1, y1, **k):
    n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 12))
    poly([(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n + 1)], **k)

def text(s, x, y, size, col=None, a=None, font="DejaVu Serif", italic=True, rot=0):
    col = col or INK; a = ink_a if a is None else a
    c.save(); c.translate(x, y); c.rotate(rot)
    c.select_font_face(font, cairo.FONT_SLANT_ITALIC if italic else cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); c.set_source_rgba(*rgb(col)[:3], a); c.move_to(0, 0); c.show_text(s); c.restore()

def arrow(x0, y0, x1, y1, **k):
    line(x0, y0, x1, y1, **k)
    ang = math.atan2(y1 - y0, x1 - x0)
    for s in (2.6, -2.6):
        line(x1, y1, x1 - 16 * math.cos(ang + s * 0.18), y1 - 16 * math.sin(ang + s * 0.18), **k)

def sparkle(x, y, r, **k):
    line(x - r, y, x + r, y, **k); line(x, y - r, x, y + r, **k)

# ---- doodles: kept to the edges, the middle stays calm ------------------------------------
# Top left: a compass construction and a right triangle
poly(arc_pts(250, 250, 150, 150, 0, 2 * math.pi), close=True)
poly(arc_pts(250, 250, 4, 4, 0, 2 * math.pi, 12), close=True)
line(250, 250, 385, 182)
poly([(140, 520), (430, 520), (140, 330)], close=True)
poly(arc_pts(140, 520, 40, 40, -math.pi / 2, -math.pi * 0.31, 20))
poly([(140, 498), (162, 498), (162, 520)], w=1.8)
text("a² + b² = c²", 470, 430, 46, rot=-0.05)
text("θ", 186, 488, 30)
# Top centre-left: E = mc² with a little underline
text("E = mc²", 760, 150, 64, col=ACCENT, a=acc_a, rot=-0.04)
poly([(760, 172), (820, 168), (900, 170), (990, 162)], col=ACCENT, a=acc_a * 0.8, w=2.4)
# Top right: an atom and the uncertainty principle
ax, ay = 2240, 260
for k in range(3):
    poly(arc_pts(ax, ay, 170, 58, 0, 2 * math.pi, 120, rot=k * math.pi / 3), close=True)
poly(arc_pts(ax, ay, 14, 14, 0, 2 * math.pi, 20), close=True, col=ACCENT, a=acc_a)
text("Δx · Δp ≥ ħ/2", 1650, 140, 40, rot=0.03)
sparkle(1960, 420, 16); sparkle(2470, 520, 11, col=ACCENT, a=acc_a)
# Right middle: axes with a sine wave, and a DNA helix down the edge
line(1960, 900, 2460, 900); line(1980, 760, 1980, 1040)
poly([(1980 + x, 900 - 90 * math.sin(x / 60)) for x in range(0, 470, 6)], col=ACCENT, a=acc_a)
text("sin²θ + cos²θ = 1", 1990, 720, 38)
for side in (0, math.pi):
    poly([(2500 + 34 * math.sin(y / 34 + side), 560 + y) for y in range(0, 900, 6)], w=2)
for y in range(0, 900, 34):
    x1, x2 = 2500 + 34 * math.sin(y / 34), 2500 + 34 * math.sin(y / 34 + math.pi)
    line(x1, 560 + y, x2, 560 + y, w=1.4, a=ink_a * 0.7)
# Bottom right: benzene ring, H₂O and a small bar chart
bx, by, br = 1850, 1330, 80
hexp = [(bx + br * math.cos(math.pi / 6 + k * math.pi / 3), by + br * math.sin(math.pi / 6 + k * math.pi / 3)) for k in range(6)]
poly(hexp, close=True); poly(arc_pts(bx, by, 48, 48, 0, 2 * math.pi), close=True)
text("H₂O", 2010, 1260, 44)
for i, hgt in enumerate([90, 150, 120, 210, 170]):
    poly([(2120 + i * 56, 1520), (2120 + i * 56, 1520 - hgt), (2160 + i * 56, 1520 - hgt), (2160 + i * 56, 1520)],
         col=ACCENT if i == 3 else INK, a=acc_a if i == 3 else ink_a)
line(2100, 1520, 2420, 1520)
# Bottom centre: open book, pencil and an integral
ox, oy = 1120, 1420
poly([(ox - 170, oy), (ox - 170, oy - 120), (ox, oy - 100), (ox + 170, oy - 120), (ox + 170, oy), (ox, oy + 18), (ox - 170, oy)], close=True)
line(ox, oy - 100, ox, oy + 18)
for k in range(4):
    line(ox - 140, oy - 86 + k * 22, ox - 30, oy - 76 + k * 22, w=1.4, a=ink_a * 0.6)
    line(ox + 30, oy - 76 + k * 22, ox + 140, oy - 86 + k * 22, w=1.4, a=ink_a * 0.6)
poly([(1380, 1500), (1560, 1360), (1580, 1384), (1400, 1524), (1380, 1500)], close=True)
poly([(1380, 1500), (1366, 1536), (1400, 1524)], col=ACCENT, a=acc_a)
text("∫₀¹ x² dx = ⅓", 640, 1250, 50, rot=0.03)
# Bottom left: a parabola on axes, a lightbulb and a line of code
line(120, 1480, 560, 1480); line(340, 1560, 340, 1160)
poly([(340 + x, 1480 - (x * x) / 260) for x in range(-200, 201, 6)], col=ACCENT, a=acc_a)
text("f(x) = ax² + bx + c", 120, 1120, 40)
lx, ly = 720, 980
poly(arc_pts(lx, ly, 62, 62, math.pi * 0.78, math.pi * 2.22, 60))
poly([(lx - 36, ly + 48), (lx - 30, ly + 92), (lx + 30, ly + 92), (lx + 36, ly + 48)])
line(lx - 28, ly + 106, lx + 28, ly + 106)
for k in range(5):
    t = -math.pi / 2 + (k - 2) * 0.5
    line(lx + 84 * math.cos(t), ly + 84 * math.sin(t), lx + 108 * math.cos(t), ly + 108 * math.sin(t), col=ACCENT, a=acc_a)
text("if (study) { pass(); }", 80, 860, 34, font="DejaVu Sans Mono", italic=False)
# Left middle: the quadratic formula and a sum, and a paper plane with its dashed trail
text("x = (−b ± √(b² − 4ac)) / 2a", 70, 690, 38)
text("Σ k = n(n+1)/2", 330, 790, 40, col=ACCENT, a=acc_a)
px, py = 1450, 330
poly([(px, py), (px + 140, py - 50), (px + 40, py + 50), (px, py)], close=True)
line(px + 140, py - 50, px + 60, py + 12)
for k in range(7):
    line(px - 40 - k * 46, py + 28 + k * 16, px - 66 - k * 46, py + 38 + k * 16, w=1.8, a=ink_a * 0.7)
sparkle(1240, 230, 12, col=ACCENT, a=acc_a); sparkle(80, 120, 10)
text("π ≈ 3.14159", 1180, 1560, 34, a=ink_a * 0.85)
text("F = ma", 2300, 1100, 44, rot=-0.06)
text("λ", 1720, 560, 56, col=ACCENT, a=acc_a)
text("P(A | B)", 1620, 1520, 36)

# ---- keep the middle calm: a soft veil of the base colour --------------------------------------
img = np.frombuffer(surf.get_data(), np.uint8).reshape(H, W, 4)[..., :3].astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
veil = np.exp(-(((xx / W - 0.5) / 0.3) ** 2 + ((yy / H - 0.5) / 0.32) ** 2))[..., None]
base = np.array(rgb("#f8faf6" if day else "#0b1813")[:3][::-1], np.float32) * 255
img = img * (1 - 0.55 * veil) + base * 0.55 * veil
img += (rng.random((H, W, 1)) - 0.5) * 2.0   # a whisper of grain against banding
cv2.imwrite(out, np.clip(img, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])
