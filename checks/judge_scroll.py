"""Judge the three sheets of the whole scroll, made by steps/layers.py, against pass marks set before the step was run.
usage: judge_scroll.py <folder holding whole.png, silk.png, ink.png, colour.png, stacked.png> [<folder of the bridge's own sheets, to compare>]
It measures ten stretches along the scroll, the four places where the picture's parts join, and the bridge against the bridge's own run.
It saves colour20.png: the 20 strongest patches of the colour sheet beside the painting, to be judged by eye."""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None
d = sys.argv[1]; here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
whole = np.asarray(Image.open(d + '/whole.png').convert('RGB')).astype(np.float32)
silk = np.asarray(Image.open(d + '/silk.png').convert('RGB')).astype(np.float32)
ink = np.asarray(Image.open(d + '/ink.png'))[..., 3].astype(np.float32) / 255
colour = np.asarray(Image.open(d + '/colour.png'))[..., 3].astype(np.float32) / 255
stacked = np.asarray(Image.open(d + '/stacked.png').convert('RGB')).astype(np.float32)
H, W = ink.shape
def blur(a, r):
    p = np.pad(a.astype(np.float64), r, mode='edge'); c = np.pad(p, ((1, 0), (1, 0))).cumsum(0).cumsum(1); n = 2 * r + 1
    return (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / (n * n)
print(f'the whole scroll at {W} x {H}: ink covers {100 * ink.mean():.1f}%, colour {100 * colour.mean():.2f}%')
print('\nten stretches, from the right-hand end (1) to the left (10):')
print('      ink %   colour %   silk detail %   silk follows drawing   stacked again')
ok = True; lw, lg = whole.mean(2), silk.mean(2); diff = np.abs(stacked - whole).mean(2)
for i in range(10):
    x1 = W - round(i * W / 10); x0 = W - round((i + 1) * W / 10); s = (slice(None), slice(x0, x1))
    a, c = 100 * ink[s].mean(), 100 * colour[s].mean(); det = 100 * (lg[s] - blur(lg[s], 4)).var() / (lw[s] - blur(lw[s], 4)).var()
    foll = np.corrcoef(blur(lg[s], 12).ravel(), blur(ink[s], 12).ravel())[0, 1]; st = diff[s].mean()
    good = 5 <= a <= 35 and det < 5 and st < 8; ok &= good
    print(f'  {i + 1:2d}   {a:5.1f}   {c:7.2f}   {det:11.3f}   {foll:17.2f}   {st:13.2f}   {"pass" if good else "FAIL"}')
print('marks: ink 5 to 35; silk detail under 5; stacked again under 8.', 'All ten pass.' if ok else 'NOT all pass.')
# the joins between the picture's parts: is there a step in tone there that is not there elsewhere?
about = json.load(open(os.path.join(here, 'content', 'painting.json'), encoding='utf-8'))['picture']; k = W / (about['painted_silk_in_this_picture']['right'] - about['painted_silk_in_this_picture']['left'])
joins = [round((n * about['parts']['each_dots'][0] - about['painted_silk_in_this_picture']['left']) * k) for n in range(1, 5)]
def step(a, x, n=20): return abs(float(a[:, x:x + n].mean() - a[:, x - n:x].mean()))
rng = np.random.default_rng(7); places = rng.integers(200, W - 200, 2000)
print('\nthe four joins: the step in tone across each, against steps at 2,000 other places (their usual size, and the size only 1 in 100 exceed)')
seam_ok = True
for name, a in (('silk', lg), ('ink', ink * 255), ('colour', colour * 255)):
    usual = np.array([step(a, int(x)) for x in places]); p50, p99 = np.percentile(usual, [50, 99]); here_ = [step(a, x) for x in joins]; good = all(v <= p99 for v in here_); seam_ok &= good
    print(f'  {name:6s}: joins ' + ', '.join(f'{v:.2f}' for v in here_) + f'   elsewhere usually {p50:.2f}, 1 in 100 above {p99:.2f}   {"pass" if good else "FAIL"}')
# the bridge: the same place cut from this run, against the bridge's own run
if len(sys.argv) > 2:
    b = sys.argv[2]; scene = json.load(open(os.path.join(here, 'content', 'bridge.json'), encoding='utf-8'))['picture_box_dots']; sl = about['painted_silk_in_this_picture']
    bi = np.asarray(Image.open(b + '/ink.png'))[..., 3].astype(np.float32); bc = np.asarray(Image.open(b + '/colour.png'))[..., 3].astype(np.float32); bs = np.asarray(Image.open(b + '/silk.png').convert('RGB')).astype(np.float32)
    bh, bw = bi.shape; x0 = round((scene['left'] - sl['left']) * k); y0 = round((scene['top'] - sl['top']) * H / (sl['bottom'] - sl['top']))
    cut = lambda a: a[y0:y0 + bh, x0:x0 + bw]
    di = np.abs(cut(ink) * 255 - bi).mean(); dc = np.abs(cut(colour) * 255 - bc).mean(); ds = np.abs(cut(silk) - bs).mean()
    print(f'\nthe bridge, cut from this run, against the bridge\'s own run: ink differs by {di:.2f} in 255 on average (pass under 4), colour by {dc:.2f}, silk by {ds:.2f}')
    print(f'   ink covers {100 * cut(ink).mean():.1f}% of the bridge here, {100 * bi.mean() / 255:.1f}% in its own run; colour {100 * cut(colour).mean():.2f}% here, {100 * bc.mean() / 255:.2f}% in its own run')
# the 20 strongest patches of colour, for the eye
m = colour > 0.6; seen = np.zeros(m.shape, bool); blobs = []
for y0_, x0_ in zip(*np.nonzero(m)):
    if seen[y0_, x0_]: continue
    stack = [(y0_, x0_)]; seen[y0_, x0_] = True; pts = []
    while stack:
        y, x = stack.pop(); pts.append((y, x))
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; stack.append((yy, xx))
    pts = np.array(pts); blobs.append((float(colour[pts[:, 0], pts[:, 1]].sum()), pts[:, 0].min(), pts[:, 0].max(), pts[:, 1].min(), pts[:, 1].max(), len(pts)))
blobs.sort(key=lambda b_: -b_[0])
print(f'\ncolour patches above the 0.6 level: {len(blobs)}; the 20 strongest hold {100 * sum(b_[0] for b_ in blobs[:20]) / max(1e-9, sum(b_[0] for b_ in blobs)):.0f}% of their weight')
wi = Image.open(d + '/whole.png').convert('RGB'); card = Image.new('RGB', wi.size, (244, 244, 240)); cs = Image.open(d + '/colour.png'); cv = card.copy(); cv.paste(cs, (0, 0), cs)
sheet = Image.new('RGB', (470 * 4 + 30, 250 * 5 + 40), 'white')
for i, b_ in enumerate(blobs[:20]):
    y0_, y1_, x0_, x1_ = [int(v) for v in b_[1:5]]; cx, cy = (x0_ + x1_) // 2, (y0_ + y1_) // 2; r = max(36, int(max(x1_ - x0_, y1_ - y0_) * 0.9))
    bx = (max(0, cx - r), max(0, cy - r), min(W, cx + r), min(H, cy + r))
    cell = Image.new('RGB', (470, 250), 'white'); cell.paste(wi.crop(bx).resize((230, 230), Image.LANCZOS), (0, 20)); cell.paste(cv.crop(bx).resize((230, 230), Image.LANCZOS), (240, 20))
    ImageDraw.Draw(cell).text((4, 4), f'{i + 1}   {b_[5]} dots, {100 * (1 - cx / W):.0f} in 100 along from the right', fill=(0, 0, 0)); sheet.paste(cell, ((i % 4) * 480, (i // 4) * 258))
sheet.save(d + '/colour20.png')
