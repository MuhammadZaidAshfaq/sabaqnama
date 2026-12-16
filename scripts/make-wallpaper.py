"""Sabaqnama wallpaper: glossy, layered colour ribbons in the manner of an iOS wallpaper.
Each ribbon is a thick curved band with a soft shadow beneath it, shading across its width and a
bright highlight along its upper edge, so glass tiles above it have depth and colour to bend.
Usage: python3 wallpaper.py day|night out.webp"""
import sys, math
import numpy as np, cv2, cairocffi as cairo

W, H = 2400, 1500
mode, out = sys.argv[1], sys.argv[2]

def hexrgb(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

def bez(p, t):
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p
    u = 1 - t
    return (u**3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t**3 * x3,
            u**3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t**3 * y3)

def band(ctrl, w0, w1, bulge=0.0, n=240):
    """Outline (top edge, bottom edge) of a ribbon around a cubic centre line."""
    pts = [bez(ctrl, i / n) for i in range(n + 1)]
    top, bot = [], []
    for i, (x, y) in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(n, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1
        nx, ny = -dy / l, dx / l
        t = i / n
        w = (w0 + (w1 - w0) * t) * (1 + bulge * math.sin(math.pi * t))
        top.append((x - nx * w / 2, y - ny * w / 2)); bot.append((x + nx * w / 2, y + ny * w / 2))
    return top, bot

def surface():
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); return s, cairo.Context(s)

def to_np(s):
    a = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4).astype(np.float32) / 255
    return a  # BGRA, premultiplied

def over(dst, src):
    a = src[..., 3:4]; dst[...] = src + dst * (1 - a)

def path(ctx, top, bot):
    ctx.move_to(*top[0])
    for p in top[1:]: ctx.line_to(*p)
    for p in reversed(bot): ctx.line_to(*p)
    ctx.close_path()

def ribbon(canvas, ctrl, w0, w1, c_from, c_to, shade=0.18, gloss=0.55, shadow=0.22, bulge=0.15):
    top, bot = band(ctrl, w0, w1, bulge)
    # 1. soft shadow under the ribbon (depth)
    s, c = surface(); path(c, top, bot); c.set_source_rgba(0, 0, 0, 1); c.fill()
    sh = to_np(s); sh = cv2.GaussianBlur(sh, (0, 0), 38)
    M = np.float32([[1, 0, 0], [0, 1, 26]]); sh = cv2.warpAffine(sh, M, (W, H))
    over(canvas, sh * shadow)
    # 2. body: colour along the ribbon, then light-to-dark across its width
    s, c = surface(); path(c, top, bot); c.clip()
    (x0, y0), (x3, y3) = ctrl[0], ctrl[3]
    g = cairo.LinearGradient(x0, y0, x3, y3)
    g.add_color_stop_rgb(0, *c_from); g.add_color_stop_rgb(1, c_to[0], c_to[1], c_to[2])
    c.set_source(g); c.paint()
    mx, my = bez(ctrl, 0.5); i = len(top) // 2
    across = cairo.LinearGradient(top[i][0], top[i][1], bot[i][0], bot[i][1])
    across.add_color_stop_rgba(0, 1, 1, 1, 0.32); across.add_color_stop_rgba(0.45, 1, 1, 1, 0.0)
    across.add_color_stop_rgba(1, 0, 0, 0, shade)
    c.set_source(across); c.paint()
    body = to_np(s)
    # 3. gloss along the top edge, blurred so it reads as light on a curved surface
    s, c = surface(); c.set_line_width(10)
    c.move_to(*top[0]); [c.line_to(*p) for p in top[1:]]
    c.set_source_rgba(1, 1, 1, 1); c.stroke()
    gl = cv2.GaussianBlur(to_np(s), (0, 0), 7) * gloss
    gl *= (body[..., 3:4] > 0.5)            # keep the gloss on the ribbon
    over(canvas, body); over(canvas, gl)

canvas = np.zeros((H, W, 4), np.float32)
if mode == "day":
    base_top, base_bot = hexrgb("#f6faf7"), hexrgb("#e6f0eb")
    ribbons = [
        (((-200, 1120), (600, 760), (1300, 1500), (2700, 900)), 520, 760, "#bfead6", "#6fcfa5", 0.12, 0.6, 0.16),
        (((-300, 1500), (700, 1050), (1500, 1650), (2700, 1250)), 420, 520, "#2fae7f", "#0f6a4c", 0.22, 0.5, 0.24),
        (((1500, -250), (1850, 250), (2250, 150), (2700, 520)), 300, 520, "#ffd6c2", "#ff8a65", 0.14, 0.6, 0.18),
        (((-300, 80), (300, -60), (700, 260), (1150, -120)), 260, 200, "#e3f4ec", "#bfe7d6", 0.08, 0.7, 0.1),
    ]
else:
    base_top, base_bot = hexrgb("#08140f"), hexrgb("#0c1f18")
    ribbons = [
        (((-200, 1120), (600, 760), (1300, 1500), (2700, 900)), 520, 760, "#134d3a", "#1f8a64", 0.3, 0.32, 0.5),
        (((-300, 1500), (700, 1050), (1500, 1650), (2700, 1250)), 420, 520, "#0f3a2c", "#0a6b4b", 0.35, 0.28, 0.55),
        (((1500, -250), (1850, 250), (2250, 150), (2700, 520)), 300, 520, "#5a2d2a", "#c8573c", 0.3, 0.3, 0.5),
        (((-300, 80), (300, -60), (700, 260), (1150, -120)), 260, 200, "#123427", "#1b4a39", 0.3, 0.25, 0.4),
    ]
# background gradient
yy = np.linspace(0, 1, H)[:, None]
for k in range(3):
    canvas[..., 2 - k] = base_top[k] * (1 - yy) + base_bot[k] * yy
canvas[..., 3] = 1
for ctrl, w0, w1, a, b, shade, gloss, shadow in ribbons:
    ribbon(canvas, ctrl, w0, w1, hexrgb(a), hexrgb(b), shade, gloss, shadow)
# a whisper of noise prevents banding in the smooth gradients
canvas[..., :3] += (np.random.default_rng(3).random((H, W, 1)) - 0.5) / 255 * 2.2
img = (np.clip(canvas[..., :3], 0, 1) * 255).astype(np.uint8)
img = cv2.resize(img, (1920, 1200), interpolation=cv2.INTER_AREA)
cv2.imwrite(out, img, [cv2.IMWRITE_WEBP_QUALITY, 82])
