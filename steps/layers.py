"""A painting on silk, taken apart by how it was made: the silk, the ink (lines and washes), the colour.
usage: layers.py <image> <out dir> <x0> <y0> <x1> <y1> [width]

How it works, in plain words:
  silk   - the tone of the bare silk, worked out from the bare places and carried smoothly under the drawing.
  ink    - whatever is darker than the silk without changing its hue. Lines and grey washes.
  colour - whatever shifts the hue away from silk-with-ink, or is paler than the bare silk (white pigment).
Every cut-off is measured from the picture's own grain, so a picture with no colour gives an empty colour sheet.
Stacked again (silk, then colour, then ink on top) the three sheets give the picture back."""
import sys, os, numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1:3]; box = [int(v) for v in sys.argv[3:7]]; WIDTH = int(sys.argv[7]) if len(sys.argv) > 7 else 2000
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGB').crop(box)
if im.width != WIDTH: im = im.resize((WIDTH, round(WIDTH * im.height / im.width)), Image.LANCZOS)
W, H = im.size; rgb = np.asarray(im).astype(np.float32) / 255
lum = lambda a: a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
# Every size below is measured against the picture's height, since a handscroll can be any length. S is the width a picture of this height
# would have if it were shaped like the bridge scene (1,960 across by 872 high), which is the shape the step was first tuned on.
S = round(H * 1960 / 872)
G = max(1, round(S / 2000))                                 # how many dots here make one dot of a picture 2000 wide: small radii grow with it
Y = lum(rgb)

def box_blur(a, r):
    if a.ndim == 3: return np.dstack([box_blur(a[..., i], r) for i in range(a.shape[2])])
    p = np.pad(a.astype(np.float64), r, mode='edge'); c = np.pad(p, ((1, 0), (1, 0))).cumsum(0).cumsum(1); k = 2 * r + 1
    return ((c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)).astype(np.float32)
def windows(a, r):                                   # every spot's neighbourhood, as one more axis
    p = np.pad(a, r, mode='edge'); v = np.lib.stride_tricks.sliding_window_view(p, (2 * r + 1, 2 * r + 1))
    return v.reshape(a.shape[0], a.shape[1], -1)
def run_max(a, r, axis):                             # the brightest value within r steps along one direction
    p = np.pad(a, [(r, r) if i == axis else (0, 0) for i in range(2)], mode='edge')
    return np.lib.stride_tricks.sliding_window_view(p, 2 * r + 1, axis=axis).max(-1)
def run_min(a, r, axis):
    p = np.pad(a, [(r, r) if i == axis else (0, 0) for i in range(2)], mode='edge')
    return np.lib.stride_tricks.sliding_window_view(p, 2 * r + 1, axis=axis).min(-1)
def up(a):                                           # a small map enlarged smoothly to the picture's size
    if a.ndim == 3: return np.dstack([up(a[..., i]) for i in range(a.shape[2])])
    return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((W, H), Image.BICUBIC))

# ---- the silk: in each small square take the lighter dots; in each wide neighbourhood keep the lightest squares
c = max(8, S // 125); Hc, Wc = H // c, W // c
sq = rgb[:Hc * c, :Wc * c].reshape(Hc, c, Wc, c, 3).transpose(0, 2, 1, 3, 4).reshape(Hc, Wc, c * c, 3)
sqY = lum(sq); lo, hi = np.percentile(sqY, [60, 95], axis=2)
keep = (sqY >= lo[..., None]) & (sqY <= hi[..., None])
cand = (sq * keep[..., None]).sum(2) / keep.sum(2)[..., None]; candY = lum(cand)
R = 20; wY = windows(candY, R); p70, p97 = np.percentile(wY, [70, 97], axis=2)
sel = (wY >= p70[..., None]) & (wY <= p97[..., None])
silk_small = np.dstack([(windows(cand[..., i], R) * sel).sum(2) / sel.sum(2) for i in range(3)])
silk = np.clip(box_blur(up(silk_small), c), 0, 1); Ys = lum(silk)

# ---- the picture's own grain: how much bare silk wanders about its tone
d = Ys - Y
hist, edges = np.histogram(d, bins=400, range=(-0.2, 0.4)); mode = float(edges[hist.argmax()] + (edges[1] - edges[0]) / 2)
below = d[d < mode]; sigma = float(np.sqrt(((below - mode) ** 2).mean())); own_grain = sigma
cap = float(os.environ.get('LAYERS_GRAIN_CAP', 0)) / 255                                        # a worn stretch may not count its wear as grain beyond this: see layers_scroll.py
if cap and sigma > cap: sigma = cap
dark = np.sort(Y.ravel())[:max(50, Y.size // 300)]; ink_colour = rgb.reshape(-1, 3)[np.argsort(Y.ravel())[:max(50, Y.size // 300)]].mean(0); Yk = float(lum(ink_colour))
silk = silk * ((Ys - mode) / Ys)[..., None]; Ys = lum(silk); d = Ys - Y                          # bare silk now sits at its usual tone, not at its lightest
t0 = 2.0 * sigma
a_total = np.clip((d - t0) / np.maximum(Ys - Yk - t0, 1e-3), 0, 1)                           # all darkening, as a share of full ink
r = max(3, S // 500)
closed = lambda a: run_min(run_min(run_max(run_max(a, r, 0), r, 1), r, 0), r, 1)                  # the tone just round each spot, with thin lines closed over
Yloc = np.minimum(box_blur(closed(Y), G), Ys)
a_line = np.clip((Yloc - Y - t0) / np.maximum(Yloc - Yk - t0, 1e-3), 0, 1)                   # darkening by thin lines only
# faint lines, such as ripples on the water: a line carries on along its length and the silk's grain does not,
# so the darkness is averaged along short strokes in twelve directions and the strongest direction is kept
D = box_blur(d, G); L = max(7, S // 180); P = L + 3 * G + 2; Dp = np.pad(D, P, mode='reflect'); along = np.full(D.shape, -1.0, np.float32); across = np.zeros(D.shape, np.float32)
def stroke(ang, off):
    acc = np.zeros(D.shape, np.float32); ca, sa = np.cos(ang), np.sin(ang)
    for k in range(-L, L + 1):
        dy, dx = int(round(k * sa - off * ca)), int(round(k * ca + off * sa)); acc += Dp[P + dy:P + dy + H, P + dx:P + dx + W]
    return acc / (2 * L + 1)
for i in range(12):
    ang = np.pi * i / 12; mid = stroke(ang, 0); side = (stroke(ang, 3 * G) + stroke(ang, -3 * G)) / 2      # a line is darker than the strips on either side of it
    better = (mid - side) > along; along = np.where(better, mid - side, along)
quiet = along[a_total == 0]; t1 = float(np.median(quiet) + 4.0 * 1.4826 * np.median(np.abs(quiet - np.median(quiet))))
if os.environ.get('LAYERS_DEBUG'): Image.fromarray((np.clip(along / t1 / 3, 0, 1) * 255).astype(np.uint8)).save(os.path.join(out, 'debug-along.png')); print('faint-line gate t1 = %.2f in 255; share of bare silk over the gate %.1f%%' % (t1 * 255, 100 * (quiet > t1).mean()))
gate = np.clip(along / t1 - 1, 0, 1)                                                           # is there a line here at all
a_faint = np.clip(gate * np.clip(D, 0, None) / np.maximum(Ys - Yk, 1e-3), 0, 0.5)               # if so, it is as dark as it is: no darker
a_total = np.clip(np.maximum(a_total, a_faint), 0, 1); a_line = np.clip(np.maximum(a_line, a_faint), 0, 1)

# ---- the colour: what is left when silk-with-ink is taken away
pred = silk * (1 - a_total[..., None]) + ink_colour * a_total[..., None]
res = box_blur(rgb - pred, 2 * G)
rg = res[..., 0] - res[..., 1]; by = res[..., 2] - (res[..., 0] + res[..., 1]) / 2
bins = np.clip((a_total * 20).astype(int), 0, 19)                                            # plain ink bends the tone a little as it darkens: measure that bend and take it away
for ch in (rg, by):
    trend = np.array([np.median(ch[bins == b]) if (bins == b).sum() > 200 else 0 for b in range(20)], np.float32)
    ch -= trend[bins]
bare = a_total == 0
mad = lambda v: float(1.4826 * np.median(np.abs(v - np.median(v))))
s_rg, s_by = mad(rg[bare]), mad(by[bare])
hue = np.hypot(rg / s_rg, by / s_by)
light = box_blur(-d, 2 * G); s_light = mad(light[bare])
m = np.maximum(np.clip((hue - 4.0) / 4.0, 0, 1), np.clip((light / s_light - 4.0) / 4.0, 0, 1))  # a clear hue shift, or clearly paler than bare silk
m = m * np.clip((0.92 - a_total) / 0.15, 0, 1)                                                # no colour can be read through solid ink
m = np.clip(box_blur(m, G) * 1.15, 0, 1)

# ---- three sheets
a_ink = a_total * (1 - m) + a_line * m                                                         # under colour only the lines count as ink: the rest of the darkness is the pigment's
col = np.clip((rgb - ink_colour * a_ink[..., None]) / np.maximum(1 - a_ink[..., None], 0.15), 0, 1)   # the colour with its ink lines lifted off
A = a_ink[..., None]; M = m[..., None]
own = np.clip((rgb - silk * (1 - A)) / np.maximum(A, 0.2), 0, 1)                                 # what tone the ink must be, at each spot, to give the picture back
faint_tone = np.median(own[(a_ink > 0.2) & (a_ink < 0.35) & (m == 0)], axis=0)                 # where there is too little ink to tell, use the usual tone of thin ink
own = np.where(A >= 0.2, own, faint_tone)
ink_rgb = own * (1 - M) + ink_colour * M
base = silk * (1 - M) + col * M
stacked = base * (1 - A) + ink_rgb * A
show = (1 - A) * (1 - M)                                                                        # how much of the silk shows through at each spot
weave = np.where(show > 0.5, (rgb - stacked) / np.maximum(show * (1 - A), 0.25), 0)             # the silk's own grain, kept only where the silk can be seen
silk_weave = np.clip(silk + weave, 0, 1)
stacked_weave = (silk_weave * (1 - M) + col * M) * (1 - A) + ink_rgb * A
u8 = lambda a: (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
im.save(os.path.join(out, 'whole.png'))
Image.fromarray(u8(silk)).save(os.path.join(out, 'silk.png'))
Image.fromarray(np.dstack([u8(ink_rgb), u8(a_ink)]), 'RGBA').save(os.path.join(out, 'ink.png'))
Image.fromarray(u8(silk_weave)).save(os.path.join(out, 'silk-weave.png')); Image.fromarray(u8(stacked_weave)).save(os.path.join(out, 'stacked-weave.png'))
Image.fromarray(np.dstack([u8(col), u8(m)]), 'RGBA').save(os.path.join(out, 'colour.png'))
Image.fromarray(u8(stacked)).save(os.path.join(out, 'stacked.png'))
print(f'size {im.size}; grain of bare silk {own_grain * 255:.1f} in 255' + (f' (held to {sigma * 255:.1f})' if sigma != own_grain else '') + f'; ink tone {tuple(int(v * 255) for v in ink_colour)}')
print(f'ink covers {a_ink.mean():.1%} of the picture, colour {m.mean():.1%}; hue grain {s_rg * 255:.2f} and {s_by * 255:.2f} in 255')
