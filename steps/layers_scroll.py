"""The whole scroll taken apart into silk, ink and colour, a stretch at a time.
usage: layers_scroll.py <the whole scroll, from join.py> <out dir> <width to work at>

steps/layers.py sets every cut-off from the grain of the picture it is given. A scroll's silk is not the same from end to end:
some stretches are more worn than others. Given the whole scroll at once, the step judges every stretch by the average grain,
and the calmer stretches lose ink and colour. So the scroll is cut into stretches the shape of one scene, each overlapping the
next by half. layers.py is run on each, so each is judged by its own grain. Across every overlap the two results are blended,
the weight passing smoothly from one to the other, so no edge shows where one stretch ends.

One more rule. Where the silk is badly worn, its stains and cracks swell the grain, and a stretch judged by that grain alone
loses its pale washes. So the step is run twice. The first run only reads each stretch's grain. In the second, no stretch may
count more grain than the scroll's usual grain (the middle value of all the stretches). A worn stretch then keeps its washes.
It also shows some of its stains as ink: by darkness alone the two cannot be told apart."""
import sys, os, re, subprocess, shutil, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, out, WIDTH = sys.argv[1], sys.argv[2], int(sys.argv[3]); os.makedirs(out, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))
full = Image.open(src); FW, FH = full.size; k = FW / WIDTH; H = round(WIDTH * FH / FW)
win = 2 * round(H * 1960 / 872 / 2); step = win // 2                     # one scene's width at this height, and half of it
starts = list(range(0, WIDTH - win, step)) + [WIDTH - win]
acc = {n: np.zeros((H, WIDTH, 3), np.float32) for n in ('silk', 'ink', 'colour')}; alpha = {n: np.zeros((H, WIDTH), np.float32) for n in ('ink', 'colour')}; total = np.zeros(WIDTH, np.float32)
tmp = os.path.join(out, 'stretch'); told = []
def run(x0, cap=None):
    box = [round(x0 * k), 0, round((x0 + win) * k), FH]; env = dict(os.environ); env.pop('LAYERS_GRAIN_CAP', None)
    if cap: env['LAYERS_GRAIN_CAP'] = str(cap)
    r = subprocess.run([sys.executable, '-I', os.path.join(here, 'layers.py'), src, tmp] + [str(v) for v in box] + [str(win)], capture_output=True, text=True, env=env)
    if r.returncode: sys.exit(r.stderr[-2000:])
    return r.stdout
grains = [float(re.search(r'grain of bare silk ([0-9.]+)', run(x0)).group(1)) for x0 in starts]; usual = float(np.median(grains))
for i, x0 in enumerate(starts):
    r = type('r', (), {'stdout': run(x0, usual) if grains[i] > usual else run(x0)})
    told.append(r.stdout.strip().replace('\n', '; '))
    w = 1 - np.abs(np.arange(win) + 0.5 - win / 2) / (win / 2)             # most weight in the middle of a stretch, none at its edges
    if i == 0: w[:win // 2] = 1                                           # except at the two ends of the scroll, where there is no neighbour
    if i == len(starts) - 1: w[win // 2:] = 1
    w = w.astype(np.float32); s = slice(x0, x0 + win)
    silk = np.asarray(Image.open(tmp + '/silk.png').convert('RGB'), np.float32) / 255; ink = np.asarray(Image.open(tmp + '/ink.png'), np.float32) / 255; col = np.asarray(Image.open(tmp + '/colour.png'), np.float32) / 255
    assert silk.shape[:2] == (H, win), (silk.shape, H, win)
    acc['silk'][:, s] += silk * w[None, :, None]; total[s] += w
    for n, a in (('ink', ink), ('colour', col)):
        wa = a[..., 3] * w[None, :]; acc[n][:, s] += a[..., :3] * wa[..., None]; alpha[n][:, s] += wa       # a sheet's tone counts only where the sheet has something
shutil.rmtree(tmp)
silk = acc['silk'] / total[None, :, None]; A = alpha['ink'] / total[None, :]; M = alpha['colour'] / total[None, :]
ink_rgb = acc['ink'] / np.maximum(alpha['ink'], 1e-6)[..., None]; col = acc['colour'] / np.maximum(alpha['colour'], 1e-6)[..., None]
stacked = (silk * (1 - M[..., None]) + col * M[..., None]) * (1 - A[..., None]) + ink_rgb * A[..., None]
u8 = lambda a: (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
full.convert('RGB').resize((WIDTH, H), Image.LANCZOS).save(os.path.join(out, 'whole.png'))
Image.fromarray(u8(silk)).save(os.path.join(out, 'silk.png'))
Image.fromarray(np.dstack([u8(ink_rgb), u8(A)]), 'RGBA').save(os.path.join(out, 'ink.png'))
Image.fromarray(np.dstack([u8(col), u8(M)]), 'RGBA').save(os.path.join(out, 'colour.png'))
Image.fromarray(u8(stacked)).save(os.path.join(out, 'stacked.png'))
open(os.path.join(out, 'stretches.txt'), 'w').write('\n'.join(f'{i + 1:2d} from {x0}: {t}' for i, (x0, t) in enumerate(zip(starts, told))) + '\n')
print(f'the scroll\'s usual grain is {usual:.1f} in 255; {sum(g > usual for g in grains)} of {len(starts)} stretches were held to it')
print(f'{len(starts)} stretches of {win} dots, each overlapping the next by half; size ({WIDTH}, {H}); ink covers {A.mean():.1%} of the scroll, colour {M.mean():.2%}')
