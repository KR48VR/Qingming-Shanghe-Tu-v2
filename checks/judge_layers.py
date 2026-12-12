"""Judge the three sheets made by steps/layers.py against pass marks set before the step is run.
usage: judge_layers.py <folder holding whole.png, silk.png, ink.png, colour.png, stacked.png>
It prints the numbers for the marks that can be measured, and saves colour20.png: the 20 strongest patches of the
colour sheet beside the painting, to be judged by eye. The patch of plain water is set for the bridge scene
(3,920 dots wide before shrinking). Change it for another scene."""
import sys, numpy as np
from PIL import Image, ImageDraw
d = sys.argv[1]
whole = np.asarray(Image.open(d + '/whole.png').convert('RGB')).astype(np.float32)
silk = np.asarray(Image.open(d + '/silk.png').convert('RGB')).astype(np.float32)
ink = np.asarray(Image.open(d + '/ink.png')).astype(np.float32)[..., 3] / 255
colour = np.asarray(Image.open(d + '/colour.png')).astype(np.float32)[..., 3] / 255
stacked = np.asarray(Image.open(d + '/stacked.png').convert('RGB')).astype(np.float32)
H, W = ink.shape; k = W / 3920.0
box = lambda x0, y0, x1, y1: (slice(int(y0 * k), int(y1 * k)), slice(int(x0 * k), int(x1 * k)))
water = box(740, 430, 1540, 620)
print('2. ink covers %.1f%% of the scene (pass 5 to 35); %.1f%% of the plain water (pass under 12)' % (100 * ink.mean(), 100 * ink[water].mean()))
print('3b. colour covers %.2f%% of the scene; %.2f%% of the plain water (pass under 3)' % (100 * colour.mean(), 100 * colour[water].mean()))
def blur(a, r):
    p = np.pad(a.astype(np.float64), r, mode='edge'); c = np.pad(p, ((1, 0), (1, 0))).cumsum(0).cumsum(1); n = 2 * r + 1
    return (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / (n * n)
lw, lg = whole.mean(2), silk.mean(2)
print('4. fine detail of the silk sheet is %.3f%% of the picture\'s (pass under 5)' % (100 * (lg - blur(lg, 4)).var() / (lw - blur(lw, 4)).var()))
big = lambda a: blur(a, 12)
print('   and its broad light-and-dark follows the drawing\'s by %.2f (0 is none, 1 is a full shadow of the drawing)' % np.corrcoef(big(lg).ravel(), big(ink).ravel())[0, 1])
diff = np.abs(stacked - whole)
print('5. stacked again: average difference %.2f in 255 (pass under 8); worst 1%% of places differ by %.1f' % (diff.mean(), np.percentile(diff.mean(2), 99)))
m = colour > 0.6; seen = np.zeros(m.shape, bool); blobs = []
for y0, x0 in zip(*np.nonzero(m)):
    if seen[y0, x0]: continue
    stack = [(y0, x0)]; seen[y0, x0] = True; pts = []
    while stack:
        y, x = stack.pop(); pts.append((y, x))
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; stack.append((yy, xx))
    pts = np.array(pts); blobs.append((float(colour[pts[:, 0], pts[:, 1]].sum()), pts[:, 0].min(), pts[:, 0].max(), pts[:, 1].min(), pts[:, 1].max(), len(pts)))
blobs.sort(key=lambda b: -b[0])
print('colour patches above the 0.6 level: %d; the 20 strongest hold %.0f%% of their weight' % (len(blobs), 100 * sum(b[0] for b in blobs[:20]) / max(1e-9, sum(b[0] for b in blobs))))
wi = Image.open(d + '/whole.png').convert('RGB'); card = Image.new('RGB', wi.size, (244, 244, 240)); cs = Image.open(d + '/colour.png'); cv = card.copy(); cv.paste(cs, (0, 0), cs)
sheet = Image.new('RGB', (470 * 4 + 30, 250 * 5 + 40), 'white')
for i, b in enumerate(blobs[:20]):
    y0, y1, x0, x1 = [int(v) for v in b[1:5]]; cx, cy = (x0 + x1) // 2, (y0 + y1) // 2; r = max(36, int(max(x1 - x0, y1 - y0) * 0.9))
    bx = (max(0, cx - r), max(0, cy - r), min(W, cx + r), min(H, cy + r))
    cell = Image.new('RGB', (470, 250), 'white'); cell.paste(wi.crop(bx).resize((230, 230), Image.LANCZOS), (0, 20)); cell.paste(cv.crop(bx).resize((230, 230), Image.LANCZOS), (240, 20))
    ImageDraw.Draw(cell).text((4, 4), f'{i + 1}   {b[5]} dots at x {x0} y {y0}', fill=(0, 0, 0)); sheet.paste(cell, ((i % 4) * 480, (i // 4) * 258))
sheet.save(d + '/colour20.png')
