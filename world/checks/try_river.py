"""V3: his water lines in the bridge stretch, found again in the painting by a simpler rule than make_river.py's (a dot darker than the silk
above and below it by 9 of 255, in a run of 14 dots or more along), and how far the nearest drawn stroke lies at the painted moment.   python3 world/checks/try_river.py"""
import glob, json, os
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); j = json.load(open(ROOT + '/world/data/river.json')); X0, W, H = j['x0'], j['size'][0] * 2, j['size'][1]
m = np.fromfile(HERE + '/river-mask.bin', np.uint8).reshape(440, -1); im = Image.new('RGB', (W, 1760))
for c in range(X0 // 512, (X0 + W) // 512 + 1):
    for r in range(4):
        for f in glob.glob(f'{ROOT}/site/tiles/painting/0/{c}_{r}.*'): im.paste(Image.open(f).convert('RGB'), (c * 512 - X0, r * 512))
L = np.asarray(im, np.float32) @ np.array([.35, .5, .15], np.float32); c = np.cumsum(np.pad(L, ((0, 0), (4, 3)), 'edge'), 1); S = (c[:, 7:] - np.pad(c, ((0, 0), (1, 0)))[:, 0:-8] if False else (c[:, 7:] - c[:, :-7])) / 7; S = S[:, :W]
dark = np.zeros(S.shape, bool); dark[5:-5] = (S[5:-5] < S[:-10] - 9) & (S[5:-5] < S[10:] - 9) & (S[5:-5] <= S[4:-6]) & (S[5:-5] <= S[6:-4])
near = dark | np.roll(dark, 1, 0) | np.roll(dark, -1, 0); run = near.copy()
for k in range(1, 14): run[:, k:] &= near[:, :-k]
full = run.copy()
for k in range(1, 14): full[:, :-k] |= run[:, k:]
open_ = np.repeat(np.repeat(m == 1, 4, 0), 4, 1)[:H, :W]; e = open_.copy()
for a, b in ((8, 0), (-8, 0), (0, 8), (0, -8)): e &= np.roll(open_, (a, b), (0, 1))
his = full[:H] & dark[:H] & e; his[:, :15926 - X0] = False; his[:, 19846 - X0:] = False
r = np.asarray(Image.open(ROOT + '/world/data/river.png'))[:, :, 0].astype(np.float32) / 252; drawn = np.repeat((1 - r) * j['reach'] < 2, 2, 1); ys, xs = np.nonzero(his); hit = {}
for R in (4, 15):
    ok = np.zeros(len(ys), bool)
    for a in range(-R, R + 1):
        for b in range(-R, R + 1):
            if a * a + b * b <= R * R: ok |= drawn[np.clip(ys + a, 0, H - 1), np.clip(xs + b, 0, W - 1)]
    hit[R] = ok.mean()
rng = np.random.default_rng(7); wy, wx = np.nonzero(e & (np.arange(W) > 15926 - X0) & (np.arange(W) < 19846 - X0)); k = rng.integers(len(wy), size=20000); by = np.zeros(20000, bool)
for a in range(-4, 5):
    for b in range(-4, 5):
        if a * a + b * b <= 16: by |= drawn[np.clip(wy[k] + a, 0, H - 1), np.clip(wx[k] + b, 0, W - 1)]
print(f"{'pass' if hit[15] >= .8 else 'FAIL'}  V3  {len(ys)} dots of his water lines found in the open water of the stretch: {hit[15]*100:.1f} in 100 have a drawn stroke within 15 dots (wanted 80), {hit[4]*100:.1f} within 4; a dot taken anywhere on the water has one within 4 in {by.mean()*100:.1f} of 100: the strokes lie so close that 15 dots is an easy mark, and the 4 is the one to read")
raise SystemExit(0 if hit[15] >= .8 else 1)
